import { describe, expect, it } from 'vitest';
import { latestCompletedWeek, mapCandidate } from '../scripts/sync-genrank';
import { detect, type LessonData } from '../src/lib/detectors';

const models = ['ChatGPT', 'Claude', 'Gemini', '구글 AI 개요', '네이버 AI 브리핑', '네이버 AI탭'];
const target = { id: 'historical', slug: 'historical-best-general' };
const week = '2026-12-20';
const url = 'https://example.org/story?edition=1';
const rates = [
  { name: '가', mentions: 17, trials: 24 },
  { name: '나', mentions: 24, trials: 24 },
];

function lesson(names: string[]): LessonData {
  return {
    ...target,
    week,
    question: '질문',
    method: '2.0',
    source: 'api',
    rates,
    answers: names.map((first, index) => ({ model: models[index], first, other: [], urls: [] })),
  };
}

function rawFixture() {
  const names = [
    'GPT-5',
    'Claude Sonnet',
    'Gemini 3',
    'Google AI Overviews',
    'Naver AI Briefing',
    'Naver AI Tab',
  ];
  const entities = [
    { id: 'a', name: '가' },
    { id: 'b', name: '나' },
  ];
  return {
    question: { slug: target.slug, text: '질문' },
    week_start: week,
    methodology_version: '2.0',
    models: names.map((name, index) => ({ name, model_id: String(index) })),
    responses: names.map((_, index) => ({
      model_id: String(index),
      week_start: week,
      status: 'ok',
      entities: [
        { id: 'c', name: '맥락', rank: 1, role: 'context' },
        { ...entities[1], rank: index === 5 ? 2 : 3, role: 'answer' },
        { id: 'a', name: '별칭', rank: index === 5 ? 3 : 2, role: 'answer' },
      ],
      citations: [{ url }, { url }, { url: 'javascript:alert(1)' }],
    })),
    entities,
    cells_4w: {
      from_week: '2026-11-29',
      to_week: week,
      cells: names.flatMap((_, index) => [
        { entity_id: 'a', model_id: String(index), trials: 4, mentions: index === 0 ? 2 : 3 },
        { entity_id: 'b', model_id: String(index), trials: 4, mentions: 4 },
      ]),
    },
  };
}

describe('detect', () => {
  it('counts each unordered split once and finds one unanimous pair in 3:3', () => {
    expect(detect(lesson(['가', '나', '가', '나', '나', '가']))).toMatchObject({
      counts: { 가: 3, 나: 3 },
      totalSplits: 10,
      unanimousSplits: 1,
      reversal: false,
    });
  });

  it('distinguishes 5:1 from 6:0 and permits a stable 4-week winner', () => {
    expect(detect(lesson(['가', '가', '가', '가', '나', '가']))).toMatchObject({
      counts: { 가: 5, 나: 1 },
      totalSplits: 10,
      unanimousSplits: 0,
      reversal: true,
    });
    expect(detect(lesson(Array(6).fill('나')))).toMatchObject({
      counts: { 나: 6 },
      totalSplits: 10,
      unanimousSplits: 10,
      reversal: false,
    });
  });

  it('compares actual rates and withholds reversal on ties or missing denominators', () => {
    const data = lesson(['가', '가', '가', '가', '나', '가']);
    data.rates = [
      { name: '가', mentions: 8, trials: 12 },
      { name: '나', mentions: 3, trials: 4 },
    ];
    expect(detect(data).reversal).toBe(true);
    data.rates[1] = { name: '나', mentions: 2, trials: 3 };
    expect(detect(data).reversal).toBe(false);
    data.rates[0] = { name: '가', mentions: 0, trials: 0 };
    expect(detect(data).reversal).toBe(false);
  });

  it('requires three separate services with the same safe URL', () => {
    const data = lesson(Array(6).fill('가'));
    const other = url.replace('edition=1', 'edition=2');
    data.answers[0].urls = [url, url, other, 'https://user@example.org/story'];
    data.answers[1].urls = [url, other, 'https://user@example.org/story'];
    data.answers[2].urls = [url, 'https://user@example.org/story'];
    expect(detect(data).sharedUrls).toEqual([{ url, count: 3 }]);
    data.answers[2].urls = [`${url}#section`];
    expect(detect(data).sharedUrls).toEqual([]);
  });

  it('withholds candidate signals when a service is missing or duplicated', () => {
    const data = lesson(['가', '가', '가', '가', '나', '가']);
    data.answers[5].model = data.answers[4].model;
    expect(detect(data)).toMatchObject({ totalSplits: 0, sharedUrls: [], reversal: false });
    data.answers.pop();
    expect(detect(data).totalSplits).toBe(0);
  });
});

describe('GenRank candidate mapping', () => {
  it('uses the newest completed Korean national run and ignores running or regional runs', () => {
    const completed = { language: 'ko', status: 'completed', scope: 'national' };
    expect(
      latestCompletedWeek({
        runs: [
          { ...completed, week_start: '2027-01-10', scope: 'regional' },
          { ...completed, week_start: '2027-01-03', status: 'running' },
          { ...completed, week_start: '2027-01-03', language: 'en' },
          { ...completed, week_start: '2026-12-20', language: null },
          { ...completed, week_start: '2026-12-27' },
        ],
      }),
    ).toBe('2026-12-27');
    expect(() => latestCompletedWeek({ runs: [] })).toThrow(/완료된/);
    expect(() =>
      latestCompletedWeek({ runs: [{ ...completed, week_start: '2026-12-28' }] }),
    ).toThrow(/형식/);
  });

  it('maps role-filtered ranks, canonical IDs, model names, safe citations and 4-week totals', () => {
    const raw = rawFixture();
    raw.cells_4w.cells.push({ entity_id: 'a', model_id: 'retired', trials: 4, mentions: 4 });
    const data = mapCandidate(raw, target, week);
    expect(data.answers.map(({ model }) => model)).toEqual(models);
    expect(data.answers[0]).toEqual({ model: 'ChatGPT', first: '가', other: ['나'], urls: [url] });
    expect(data.rates).toEqual([...rates].reverse());
    expect(detect(data)).toMatchObject({ counts: { 가: 5, 나: 1 }, reversal: true });
  });

  it('keeps one-week facts and withholds rates when the rolling cells are from another week', () => {
    const raw = rawFixture();
    raw.cells_4w.to_week = '2026-12-27';
    const data = mapCandidate(raw, target, week);
    expect(data.answers).toHaveLength(6);
    expect(data.rates).toEqual([]);
  });

  it('rejects same-week empty, duplicate, and tied first responses', () => {
    const empty = rawFixture();
    empty.responses[0].status = 'empty';
    expect(() => mapCandidate(empty, target, week)).toThrow(/성공 응답/);
    const repeated = rawFixture();
    repeated.responses.push(repeated.responses[0]);
    expect(() => mapCandidate(repeated, target, week)).toThrow(/성공 응답/);
    const tied = rawFixture();
    tied.responses[0].entities[1].rank = tied.responses[0].entities[2].rank;
    expect(() => mapCandidate(tied, target, week)).toThrow(/첫 언급/);
  });

  it('accepts the reviewed Louvre tie only for the pinned source and week', () => {
    const raw = rawFixture();
    const museum = { id: 'museum', slug: 'museums-world-ko' };
    raw.question.slug = museum.slug;
    raw.models[1].model_id = 'anthropic/claude-haiku-5.5';
    raw.responses[1].model_id = raw.models[1].model_id;
    raw.responses[1].entities = [
      {
        id: '4b8be069-cc7a-4071-b069-adaeaf921c7e',
        name: '국립인류학박물관',
        rank: 1,
        role: 'answer',
      },
      { id: '8220c179-8858-44b5-97f2-5db4f58a6838', name: '전차 박물관', rank: 1, role: 'answer' },
      {
        id: 'e544de3f-c834-4fc6-a140-97ff6cf73236',
        name: '루브르 박물관',
        rank: 1,
        role: 'answer',
      },
    ];
    expect(mapCandidate(raw, museum, week).answers[1].first).toBe('루브르 박물관');
    raw.responses[1].entities[0].id = 'different';
    expect(() => mapCandidate(raw, museum, week)).toThrow(/동률/);
    raw.responses[1].entities[0].id = '4b8be069-cc7a-4071-b069-adaeaf921c7e';
    raw.week_start = '2026-12-27';
    for (const response of raw.responses) response.week_start = raw.week_start;
    expect(() => mapCandidate(raw, museum)).toThrow(/동률/);
  });
});
