import { randomUUID } from 'node:crypto';
import { open, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { loadEnvConfig } from '@next/env';
import { z } from 'zod';
import { detect, safeCitationUrl, type LessonData } from '../src/lib/detectors';

const fixedWeek = '2026-12-20';
const targets = [
  { id: 'historical', slug: 'historical-best-general' },
  { id: 'art', slug: 'arts-best-general' },
  { id: 'animals', slug: 'endangered-species-critical-protect-ko' },
  { id: 'museum', slug: 'museums-world-ko' },
];
const panel = ['ChatGPT', 'Claude', 'Gemini', '구글 AI 개요', '네이버 AI 브리핑', '네이버 AI탭'];
// The reviewed Claude transcript mentions the Louvre before the other two rank-1 entities.
const reviewedMuseumFirst = 'e544de3f-c834-4fc6-a140-97ff6cf73236';
const reviewedMuseumTie = new Set([
  reviewedMuseumFirst,
  '4b8be069-cc7a-4071-b069-adaeaf921c7e',
  '8220c179-8858-44b5-97f2-5db4f58a6838',
]);
const label = z.string().trim().min(1);
const week = z.iso.date().refine((date) => new Date(date).getUTCDay() === 0);
const entity = z.object({ id: label, name: label });
const reply = z.object({
  question: z.object({ slug: label, text: label }),
  week_start: week,
  methodology_version: label,
  models: z.array(z.object({ model_id: label, name: label })),
  responses: z.array(
    z.object({
      model_id: label,
      week_start: week,
      status: z.enum(['ok', 'empty', 'failed']),
      entities: z.array(entity.extend({ role: label, rank: z.int().positive() })),
      citations: z.array(z.object({ url: z.string() })),
    }),
  ),
  entities: z.array(entity),
  cells_4w: z
    .object({
      from_week: week,
      to_week: week,
      cells: z.array(
        z
          .object({
            entity_id: label,
            model_id: label,
            mentions: z.int().nonnegative(),
            trials: z.int().nonnegative(),
          })
          .refine((cell) => cell.mentions <= cell.trials),
      ),
    })
    .nullish(),
});

class SyncError extends Error {}
class CandidateRejected extends SyncError {}

export function latestCompletedWeek(raw: unknown): string {
  const parsed = z
    .object({
      runs: z.array(
        z.object({
          week_start: week,
          scope: z.enum(['national', 'regional']),
          language: z.enum(['ko', 'en', 'ja']).nullable(),
          status: z.enum(['running', 'completed', 'failed']),
        }),
      ),
    })
    .safeParse(raw);
  if (!parsed.success) throw new SyncError('GenRank 주차 실행 정보의 형식이 예상과 다릅니다.');
  const completed = parsed.data.runs
    .filter(
      (run) =>
        run.status === 'completed' &&
        run.scope === 'national' &&
        (run.language === 'ko' || run.language === null),
    )
    .map((run) => run.week_start)
    .sort();
  const latest = completed.at(-1);
  if (!latest) throw new SyncError('완료된 한국 전국 측정 주차를 찾지 못했습니다.');
  return latest;
}

function serviceName(value: string): string | undefined {
  const name = value.toLowerCase().replace(/[\s_-]/g, '');
  if (/^(chatgpt|gpt)/.test(name)) return panel[0];
  if (name.startsWith('claude')) return panel[1];
  if (name.startsWith('gemini')) return panel[2];
  if (/^(googleaioverviews?|구글ai개요)$/.test(name)) return panel[3];
  if (/^(naveraibriefing|네이버ai브리핑)$/.test(name)) return panel[4];
  if (/^(naveraitab|네이버ai탭)$/.test(name)) return panel[5];
}

function fourWeekRates(
  data: z.infer<typeof reply>,
  labels: Map<string, string>,
  active: Set<string>,
): LessonData['rates'] {
  const period = data.cells_4w;
  if (
    !period ||
    period.to_week !== data.week_start ||
    Date.parse(period.to_week) - Date.parse(period.from_week) !== 21 * 86_400_000
  )
    return [];

  const totals = new Map<
    string,
    { name: string; mentions: number; trials: number; models: Set<string> }
  >();
  for (const cell of period.cells) {
    if (!active.has(cell.model_id)) continue;
    const name = labels.get(cell.entity_id);
    if (!name) return [];
    const total = totals.get(cell.entity_id) ?? {
      name,
      mentions: 0,
      trials: 0,
      models: new Set<string>(),
    };
    if (total.models.has(cell.model_id)) return [];
    total.models.add(cell.model_id);
    total.mentions += cell.mentions;
    total.trials += cell.trials;
    totals.set(cell.entity_id, total);
  }
  // Sparse cell rows cannot establish a common active panel denominator.
  if ([...totals.values()].some(({ trials, models }) => !trials || models.size !== active.size))
    return [];
  return [...totals.values()]
    .map(({ name, mentions, trials }) => ({ name, mentions, trials }))
    .sort(
      (a, b) => b.mentions / b.trials - a.mentions / a.trials || a.name.localeCompare(b.name, 'ko'),
    );
}

export function mapCandidate(
  raw: unknown,
  target: (typeof targets)[number],
  expectedWeek?: string,
): LessonData {
  const fail = (reason: string): never => {
    throw new SyncError(`${target.id} · ${reason}`);
  };
  const reject = (reason: string): never => {
    throw new CandidateRejected(`${target.id} · ${reason}`);
  };
  const parsed = reply.safeParse(raw);
  if (!parsed.success)
    return fail(
      `GenRank 응답 형식을 확인해 주세요 (${parsed.error.issues[0]?.path.join('.') || 'root'}).`,
    );
  const data = parsed.data;
  if (data.question.slug !== target.slug || (expectedWeek && data.week_start !== expectedWeek)) {
    return fail('질문 또는 측정 주차가 요청과 다릅니다.');
  }

  const models = new Map<string, string>();
  for (const { model_id: id, name } of data.models) {
    const service = serviceName(name) ?? serviceName(id);
    if (service && !models.has(id)) models.set(id, service);
    else return fail('서비스 이름 또는 식별자가 중복되거나 확인되지 않았습니다.');
  }
  const responses = data.responses.filter((response) => response.week_start === data.week_start);
  if (
    models.size !== panel.length ||
    new Set(models.values()).size !== panel.length ||
    responses.length !== panel.length ||
    new Set(responses.map(({ model_id }) => model_id)).size !== panel.length ||
    responses.some((response) => response.status !== 'ok' || !models.has(response.model_id))
  ) {
    return reject('같은 주의 여섯 서비스에서 각각 성공 응답 하나가 필요합니다.');
  }

  const labels = new Map<string, string>();
  for (const { id, name } of [
    ...data.entities,
    ...responses.flatMap((answer) => answer.entities.filter(({ role }) => role === 'answer')),
  ]) {
    const previous = labels.get(id);
    if (!previous || (!/[가-힣]/.test(previous) && /[가-힣]/.test(name))) labels.set(id, name);
  }
  if (new Set(labels.values()).size !== labels.size)
    return reject('서로 다른 대상의 대표 이름이 중복됩니다.');

  const answers = responses
    .map((response) => {
      const ranked = response.entities
        .filter(({ role }) => role === 'answer')
        .sort((a, b) => a.rank - b.rank);
      const model = models.get(response.model_id)!;
      if (ranked.length === 0 || new Set(ranked.map(({ id }) => id)).size !== ranked.length) {
        return reject(`${model}의 첫 언급 대상이 빠졌거나 식별자가 중복됩니다.`);
      }
      const tied = ranked.filter(({ rank }) => rank === ranked[0].rank);
      let firstId = ranked[0].id;
      if (tied.length > 1) {
        if (
          data.question.slug !== 'museums-world-ko' ||
          data.week_start !== fixedWeek ||
          response.model_id !== 'anthropic/claude-haiku-5.5' ||
          tied[0].rank !== 1 ||
          tied.length !== reviewedMuseumTie.size ||
          tied.some(({ id }) => !reviewedMuseumTie.has(id))
        ) {
          return reject(`${model}의 첫 언급 순서가 동률입니다.`);
        }
        firstId = reviewedMuseumFirst;
      }
      return {
        model,
        first: labels.get(firstId)!,
        other: ranked.filter(({ id }) => id !== firstId).map(({ id }) => labels.get(id)!),
        urls: [...new Set(response.citations.map(({ url }) => url).filter(safeCitationUrl))],
      };
    })
    .sort((a, b) => panel.indexOf(a.model) - panel.indexOf(b.model));

  return {
    ...target,
    week: data.week_start,
    question: data.question.text,
    method: data.methodology_version,
    source: 'api',
    answers,
    rates: fourWeekRates(data, labels, new Set(models.keys())),
  };
}

async function readOptional(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

async function fetchRaw(path: string, query: URLSearchParams, key: string): Promise<unknown> {
  try {
    const response = await fetch(`https://www.genrank.com/api/v2/${path}?${query}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new SyncError(`${path} · 요청 실패 (HTTP ${response.status}).`);
    if (response.headers.has('X-GenRank-Stale'))
      throw new SyncError(`${path} · 오래된 캐시 응답입니다.`);
    const body = await response.text();
    if (body.includes(key)) throw new SyncError(`${path} · 응답을 안전하게 저장할 수 없습니다.`);
    return JSON.parse(body) as unknown;
  } catch (error) {
    if (error instanceof SyncError) throw error;
    throw new SyncError(
      `${path} · 응답을 받거나 해석하지 못했습니다. 연결 상태와 시간 제한을 확인해 주세요.`,
    );
  }
}

async function collect(root: string, args: string[]): Promise<number> {
  const local = args.includes('--local');
  const latest = args.includes('--latest');
  if (args.length > 1 || args.some((arg) => !['--local', '--latest'].includes(arg))) {
    throw new SyncError('사용법: npm run sync -- [--local | --latest]');
  }
  if (!local) loadEnvConfig(root, false, { info() {}, error() {} });
  const key = local ? '' : process.env.GENRANK_API_KEY?.trim();
  if (!local && !key) throw new SyncError('GENRANK_API_KEY를 설정해 주세요.');
  const outputDirectory = (latest && process.env.GENRANK_CANDIDATES_DIR) || join(root, 'data');
  const output = join(outputDirectory, 'candidates.json');
  const lockPath = `${output}.lock`;
  const lock = await open(lockPath, 'wx').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'EEXIST')
      throw new SyncError('다른 후보 동기화가 진행 중이거나 잠금 파일이 남았습니다.');
    throw error;
  });
  const temporary = `${output}.${randomUUID()}.tmp`;
  try {
    const candidates: LessonData[] = [];
    let nextRequest = 0;
    const request = async (path: string, query: URLSearchParams) => {
      const delay = nextRequest - Date.now();
      if (delay > 0) await sleep(delay);
      nextRequest = Date.now() + 6_200;
      return fetchRaw(path, query, key!);
    };
    const expectedWeek = latest
      ? latestCompletedWeek(await request('runs', new URLSearchParams({ language: 'ko' })))
      : fixedWeek;
    for (const target of targets) {
      let raw: unknown;
      if (local) {
        const body = await readOptional(join(root, 'tmp', 'input', `${target.id}.json`));
        if (body === null) continue;
        raw = JSON.parse(body.replace(/^\uFEFF/, '')) as unknown;
      } else {
        raw = await request(
          `questions/${encodeURIComponent(target.slug)}/results`,
          new URLSearchParams({ language: 'ko', week: expectedWeek }),
        );
      }
      try {
        candidates.push(mapCandidate(raw, target, expectedWeek));
      } catch (error) {
        if (!(error instanceof CandidateRejected)) throw error;
        console.warn(error.message);
      }
    }

    const candidateWeek = candidates[0]?.week;
    if (!candidateWeek) {
      throw new SyncError('같은 측정 주차의 후보를 수집하지 못했습니다.');
    }
    const previous = await readOptional(output);
    if (previous !== null) {
      const saved = z
        .array(z.object({ id: label, week }))
        .min(1)
        .parse(JSON.parse(previous));
      if (
        saved.some(
          (entry) => entry.week > candidateWeek || !candidates.some(({ id }) => id === entry.id),
        )
      ) {
        throw new SyncError('기존 후보가 더 최신이거나 새 수집에서 기존 질문이 빠졌습니다.');
      }
    }
    const serialized = `${JSON.stringify(candidates, null, 2)}\n`;
    if (key && serialized.includes(key)) throw new SyncError('후보를 안전하게 저장할 수 없습니다.');
    // Only derived counts go to CI logs. The artifact retains the evidence for review.
    for (const candidate of candidates) {
      const report = detect(candidate);
      const counts = Object.values(report.counts)
        .sort((a, b) => b - a)
        .join(' 대 ');
      const reversal = candidate.rates.length
        ? report.reversal
          ? '다름'
          : '차이 미확인'
        : '자료 부족';
      console.log(
        [
          candidate.id,
          candidate.week,
          '첫 언급 ' + counts,
          '각 모둠 첫 이름 일치 ' + report.unanimousSplits + '/' + report.totalSplits + '개 조합',
          '이번 주 첫 언급과 4주 언급률 선두 ' + reversal,
          '세 곳 이상이 인용한 동일 URL ' + report.sharedUrls.length + '개',
        ].join(' · '),
      );
    }
    await writeFile(temporary, serialized, { flag: 'wx', encoding: 'utf8' });
    await rename(temporary, output);
    return candidates.length;
  } finally {
    await unlink(temporary).catch(() => undefined);
    await lock.close().catch(() => undefined);
    await unlink(lockPath).catch(() => undefined);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void collect(process.cwd(), process.argv.slice(2))
    .then((count) => {
      console.log(`candidates.json에 검토 후보 ${count}개를 저장했습니다.`);
    })
    .catch((error: unknown) => {
      console.error(
        error instanceof SyncError
          ? error.message
          : '후보를 읽거나 검증하거나 저장하지 못했습니다.',
      );
      process.exitCode = 1;
    });
}
