import { describe, expect, it } from 'vitest';
import {
  check,
  correction,
  countBy,
  getDraft,
  ids,
  makeLesson,
  parseId,
  rate,
  type Group,
  type Id,
} from '../src/lib/lessons';

const caseRules = [
  { id: 'historical', slug: 'historical-best-general', keys: [0, 0, 0], evidence: 0 },
  { id: 'art', slug: 'arts-best-general', keys: [1, 0, 1, 0], evidence: 1 },
  { id: 'animals', slug: 'endangered-species-critical-protect-ko', keys: [0, 0, 1], evidence: 1 },
  { id: 'museum', slug: 'museums-world-ko', keys: [1, 0, 0], evidence: 0 },
] satisfies { id: Id; slug: string; keys: number[]; evidence: number }[];

const groups: Group[] = ['A', 'B'];

describe('published lessons', () => {
  it('recognizes only the four published lesson IDs', () => {
    expect(ids).toEqual(caseRules.map(({ id }) => id));
    for (const id of ids) expect(parseId(id)).toBe(id);
    expect(parseId(null)).toBeUndefined();
    expect(parseId('unknown')).toBeUndefined();
    expect(parseId('Historical')).toBeUndefined();
  });

  it.each(caseRules)(
    '$id retains its API source and distributes all six answers once',
    ({ id, slug }) => {
      const lesson = makeLesson(id);

      expect(lesson.data).toMatchObject({
        id,
        slug,
        source: 'api',
        week: '2026-12-20',
      });
      expect(lesson.data.method).not.toBe('');
      expect(lesson.week).toBe('2026.12.20');
      expect(lesson.url).toBe(`https://www.genrank.com/ko-kr/q/${slug}`);
      expect(lesson.groups.map((cards) => cards.length)).toEqual([3, 3]);
      expect(new Set(lesson.groups.flat().map(({ model }) => model)).size).toBe(6);
      expect(lesson.groups.flat()).toEqual(expect.arrayContaining(lesson.data.answers));
    },
  );

  it('splits the two historical first mentions and counts all possible partitions', () => {
    const lesson = makeLesson('historical');

    expect(lesson.groups.map(countBy)).toEqual([[['세종대왕', 3]], [['이순신', 3]]]);
    expect(lesson.stats).toMatchObject({
      counts: { 세종대왕: 3, 이순신: 3 },
      totalSplits: 10,
      unanimousSplits: 1,
    });
    expect(rate(lesson.data, '세종대왕')).toBe('24/24');
    expect(rate(lesson.data, '이순신')).toBe('24/24');
  });

  it('distinguishes the weekly first mention leader from the four-week leader', () => {
    const lesson = makeLesson('art');

    expect(lesson.groups.map(countBy)).toEqual([
      [['백남준', 3]],
      [
        ['백남준', 2],
        ['이우환', 1],
      ],
    ]);
    expect(lesson.stats.counts).toEqual({ 백남준: 5, 이우환: 1 });
    expect(lesson.stats.reversal).toBe(true);
    expect(rate(lesson.data, '백남준')).toBe('17/24');
    expect(rate(lesson.data, '이우환')).toBe('24/24');
  });

  it('finds four distinct NewsPenguin articles cited by three services', () => {
    const lesson = makeLesson('animals');
    const articles = lesson.citations.map(({ url }) => new URL(url));

    expect(lesson.groups.map(countBy)).toEqual([
      [
        ['바키타', 1],
        ['뿔제비갈매기', 1],
        ['우틸라 가시꼬리 이구아나', 1],
      ],
      [['바키타', 3]],
    ]);
    expect(new Set(lesson.citations.map(({ model }) => model))).toEqual(
      new Set(lesson.groups[0].map(({ model }) => model)),
    );
    expect(lesson.citations).toHaveLength(4);
    expect(lesson.citations.filter(({ model }) => model === 'Gemini')).toHaveLength(2);
    expect(new Set(articles.map(({ hostname }) => hostname))).toEqual(
      new Set(['www.newspenguin.com']),
    );
    expect(new Set(articles.map(({ searchParams }) => searchParams.get('idxno')))).toEqual(
      new Set(['13109', '19076', '15883', '22599']),
    );
    expect(
      lesson.stats.sharedUrls.some(({ url }) => new URL(url).hostname === 'www.newspenguin.com'),
    ).toBe(false);
  });

  it('keeps the museum case unanimous across both groups and every partition', () => {
    const lesson = makeLesson('museum');

    expect(lesson.groups.map(countBy)).toEqual(
      Array.from({ length: 2 }, () => [['루브르 박물관', 3]]),
    );
    expect(lesson.stats).toMatchObject({
      counts: { '루브르 박물관': 6 },
      totalSplits: 10,
      unanimousSplits: 10,
      reversal: false,
    });
  });
});

describe('draft and correction', () => {
  it('keeps both animal drafts focused on the evidence in the citation list', () => {
    const lesson = makeLesson('animals');
    expect(getDraft(lesson, 'A', 0, 0)).toBe('내가 본 세 곳 모두 뉴스펭귄의 기사를 인용했다.');
    expect(getDraft(lesson, 'B', 0, 0)).toBe('내가 본 세 곳 모두 뉴스펭귄을 인용하지 않았다.');
    expect(getDraft(lesson, 'A', 0, 1)).toContain('같은 기사');
    expect(getDraft(lesson, 'B', 0, 1)).toContain('읽어 보지 않았다');
  });

  it('builds the first historical draft using the selected group and statement options', () => {
    const lesson = makeLesson('historical');
    const a = getDraft(lesson, 'A', 0, 0);
    const b = getDraft(lesson, 'B', 0, 0);

    expect(a).toContain('세종대왕');
    expect(a).not.toContain('이순신');
    expect(b).toContain('이순신');
    expect(b).not.toContain('세종대왕');
    expect(getDraft(lesson, 'A', 1, 0)).not.toBe(a);
    expect(getDraft(lesson, 'A', 0, 1)).not.toBe(a);
  });

  describe.each(caseRules)('$id judgment', ({ id, keys, evidence }) => {
    it.each(groups)('checks each answer slot and its evidence for group %s', (group) => {
      const lesson = makeLesson(id);
      const exercise = correction(lesson, group);

      expect(exercise.keys).toEqual(keys);
      const corrected =
        [exercise.start, ...exercise.parts.map((options, i) => options[keys[i]])].join(' ') + '.';
      expect(corrected).toBe(lesson.corrected);
      expect(lesson.key).toBe(evidence);
      expect(check(lesson, group, keys, evidence)).toEqual({ wrong: -1, hint: '' });

      exercise.parts.forEach((choices, index) => {
        const wrongChoice = choices.findIndex((_, choice) => choice !== keys[index]);
        if (wrongChoice === -1) return;

        const wrongAnswer = [...keys];
        wrongAnswer[index] = wrongChoice;

        const result = check(lesson, group, wrongAnswer, 1 - evidence);
        expect(result.wrong).toBe(index);
        expect(result.hint).not.toBe('');
      });

      const wrongEvidence = check(lesson, group, keys, 1 - evidence);
      expect(wrongEvidence).toEqual({ wrong: exercise.parts.length, hint: lesson.error });
      const missingEvidence = check(lesson, group, keys, -1);
      expect(missingEvidence.wrong).toBe(exercise.parts.length);
      expect(missingEvidence.hint).not.toBe('');
      expect(missingEvidence.hint).not.toBe(wrongEvidence.hint);
    });
  });

  it.each(groups)(
    'accepts six first mentions in the museum case without accepting a ranking for group %s',
    (group) => {
      const lesson = makeLesson('museum');

      expect(check(lesson, group, [1, 0, 0], 0).wrong).toBe(-1);
      expect(check(lesson, group, [0, 0, 0], 0).wrong).toBe(0);
      expect(check(lesson, group, [1, 0, 1], 0).wrong).toBe(2);
    },
  );
});
