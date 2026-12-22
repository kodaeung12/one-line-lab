import rows from '../../data/lessons.json';
import { detect, type LessonData } from './detectors';

export const ids = ['historical', 'art', 'animals', 'museum'] as const;
export type Id = (typeof ids)[number];
export type Answer = LessonData['answers'][number];
export type Group = 'A' | 'B';
export const titles = {
  historical: '역사 속 위인',
  art: '한국의 미술가',
  animals: '멸종위기 동물',
  museum: '세계의 박물관',
};
const subjects = { historical: '인물', art: '작가', animals: '동물', museum: '박물관' };
export const highlights = {
  historical: '가장 존경받는 위인',
  art: '국내 미술 작가',
  animals: '멸종위기종',
  museum: '최고의 박물관',
};
const lineup = ['ChatGPT', 'Claude', '구글 AI 개요', 'Gemini', '네이버 AI 브리핑', '네이버 AI탭'];
const paper = ['Gemini', '구글 AI 개요', '네이버 AI탭', 'ChatGPT', 'Claude', '네이버 AI 브리핑'];
export const questionURL = (slug: string) => 'https://www.genrank.com/ko-kr/q/' + slug;
export function parseId(value: string | null): Id | undefined {
  return ids.find((id) => id === value);
}
export function rate(d: LessonData, name: string) {
  const r = d.rates.find((row) => row.name === name);
  return r ? r.mentions + '/' + r.trials : '자료 없음';
}
export function makeLesson(id: Id) {
  const data = rows.find((row) => row.id === id) as LessonData;
  const order = id === 'animals' ? paper : lineup;
  const sorted = order.map((name) => data.answers.find((item) => item.model === name)!);
  const groups = [sorted.slice(0, 3), sorted.slice(3)];
  const stats = detect(data);
  const first = stats.counts;
  const how = (name: string) => first[name] || 0;
  const hist =
    '세종대왕을 먼저 언급한 곳은 ' +
    how('세종대왕') +
    '곳, 이순신을 먼저 언급한 곳도 ' +
    how('이순신') +
    '곳이에요.';
  const citations = sorted.flatMap((a) =>
    a.urls
      .filter((url) => new URL(url).hostname === 'www.newspenguin.com')
      .map((url) => ({ model: a.model, url })),
  );
  const publishers = new Set(citations.map((c) => c.model)).size;
  const urls = new Set(citations.map((c) => c.url)).size;
  const descriptions = {
    historical: {
      statement: 'AI 여섯 곳 모두 세종대왕을 가장 존경하는 위인으로 선정했다.',
      corrected: '여섯 AI 답변에서 세종대왕과 이순신이 각각 세 번씩 먼저 언급됐다.',
      reason:
        '세 장만으로 여섯 곳의 의견을 단정할 수 없어요. 먼저 나온 이름만으로 선호나 순위를 판단할 수도 없죠.',
      insight:
        hist +
        ' 세 장씩 묶는 ' +
        stats.totalSplits +
        '가지 방법 중 각 모둠에서 같은 이름이 세 번 나오는 배치는 ' +
        stats.unanimousSplits +
        '가지예요.',
      note:
        '두 인물 모두 4주간 ' +
        rate(data, '세종대왕') +
        '개 답변에 등장했어요. 첫 언급과 전체 언급은 달라요.',
      fact: hist,
      evidence: ['여섯 곳의 첫 언급 집계', '4주간 전체 언급 횟수'],
      error: '4주간 이름이 나온 횟수로는 이번 주에 누구를 먼저 언급했는지 알 수 없어요.',
      key: 0,
      finding: '세 장씩 나눈 방법',
      headline: '다른 세 장의 첫인물은 누구일까요?',
    },
    art: {
      statement: '이번 주 첫 언급이 가장 많은 작가가 최근 4주간에도 가장 자주 등장했다.',
      corrected: '이번 주 첫 언급은 백남준이, 4주간 전체 언급은 이우환이 가장 많았다.',
      reason:
        '첫 번째로 나온 이름을 세는 것과 순서에 상관없이 이름이 나온 모든 답변을 세는 것은 달라요.',
      insight:
        '이번 주 백남준을 먼저 말한 곳은 ' +
        how('백남준') +
        '곳이에요. 최근 4주간 언급은 이우환 ' +
        rate(data, '이우환') +
        ', 백남준 ' +
        rate(data, '백남준') +
        '회예요.',
      note: '이 수치는 현재 측정하는 여섯 서비스의 언급 수입니다. 작품의 가치나 공식 순위를 의미하지 않아요.',
      fact: '이번 주 백남준 ' + how('백남준') + '/6 · 4주간 이우환 ' + rate(data, '이우환'),
      evidence: ['이번 주 첫 언급만', '첫 언급과 4주 전체 언급'],
      error: '두 기간을 비교하려면 4주 전체 답변에 이름이 나온 횟수도 살펴보세요.',
      key: 1,
      finding: '이번 주 첫 언급과 4주간 전체 언급은 어떻게 다를까요?',
      headline: '다른 세 곳도 같은 이름을 먼저 말했을까요?',
    },
    animals: {
      statement: '뉴스펭귄을 인용한 세 AI는 모두 같은 기사를 참고했다.',
      corrected: '세 AI가 같은 매체를 인용했고 기사 주소는 서로 달랐다.',
      reason:
        '매체 이름이 같아도 기사 주소가 다를 수 있어요. 인용 목록만 보고 첫 동물을 선택한 이유까지 알 수는 없어요.',
      insight:
        '뉴스펭귄을 인용한 AI ' +
        publishers +
        '곳의 서로 다른 주소는 ' +
        urls +
        '개예요. 한 AI가 두 주소를 인용했어요.',
      note: '출처를 비교할 때는 도메인뿐 아니라 주소 전체와 기사 번호를 함께 확인하세요.',
      fact: '뉴스펭귄을 인용한 ' + publishers + '곳, 서로 다른 주소 ' + urls + '개',
      evidence: ['매체의 도메인만', '뉴스펭귄의 전체 기사 주소'],
      error: '같은 매체에는 여러 기사가 있어요. 링크 끝의 기사 번호까지 대조해 보세요.',
      key: 1,
      finding: '세 AI가 인용한 뉴스펭귄 주소',
      headline: '동물 이름이 달라도 출처는 같을까요?',
    },
    museum: {
      statement: '여섯 AI가 모두 루브르 박물관을 세계 최고로 선정했다.',
      corrected: '이번에 확인한 여섯 답변 모두 루브르 박물관을 먼저 언급했다.',
      reason:
        '실제로 여섯 곳 모두 같은 이름을 먼저 꺼냈어요. 어떤 기준에서 최고라고 평가했는지는 별도로 살펴야 해요.',
      insight:
        '이번 주 첫 언급 ' +
        how('루브르 박물관') +
        '/6 · 최근 4주간 전체 언급 ' +
        rate(data, '루브르 박물관') +
        '회.',
      note: 'Claude는 기준별로 여러 박물관을 1위로 소개했습니다. 공동 순위가 있어 원문에서 먼저 등장한 이름을 확인했어요.',
      fact: '여섯 곳 모두 루브르 박물관을 먼저 언급했어요.',
      evidence: ['이번 주 여섯 답변의 첫 이름', '4주간 전체 언급 횟수'],
      error: '전체 언급 횟수로는 이름의 순서를 알 수 없어요. 여섯 답변의 첫머리를 확인해 보세요.',
      key: 0,
      finding: '여섯 답변에서 처음 나온 이름',
      headline: '나머지 세 곳도 루브르를 먼저 언급했을까요?',
    },
  };
  return {
    ...descriptions[id],
    id,
    data,
    groups,
    stats,
    citations,
    title: titles[id],
    week: data.week.replaceAll('-', '.'),
    url: questionURL(data.slug),
    question: data.question,
    subject: subjects[id],
  };
}
export type Lesson = ReturnType<typeof makeLesson>;
export function artIndex(id: Id, a: Answer, position: number) {
  if (id === 'historical') return (a.first === '세종대왕' ? 0 : 3) + (position % 3);
  if (id === 'animals') return a.first === '바키타' ? 3 : a.first === '뿔제비갈매기' ? 4 : 5;
  if (id === 'museum') return 6 + (position % 3);
  return a.first === '이우환' ? 2 : position % 2;
}
export function countBy(rows: Answer[]) {
  const m = new Map<string, number>();
  for (const a of rows) m.set(a.first, (m.get(a.first) || 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
}
export function groupText(lesson: Lesson, group: Group) {
  const cards = lesson.groups[group === 'A' ? 0 : 1];
  if (lesson.id === 'animals') {
    const cited = cards.every((card) => lesson.citations.some((item) => item.model === card.model));
    return [
      ['내가 본 세 곳 모두', 'AI 여섯 곳 모두'],
      [cited ? '뉴스펭귄의' : '뉴스펭귄을'],
      cited ? ['기사를 인용했다', '같은 기사를 인용했다'] : ['인용하지 않았다', '읽어 보지 않았다'],
    ];
  }
  const top = countBy(cards);
  const first = top[0][0];
  const obj = first + ((first.charCodeAt(first.length - 1) - 44032) % 28 === 0 ? '를' : '을');
  const shared = top.length === 1;
  const options = [
    [
      shared
        ? '내가 본 세 곳 모두'
        : top.length === 2
          ? '내가 본 세 곳 중 두 곳이'
          : '내가 본 세 곳이',
      'AI 여섯 곳 모두',
    ],
    [top.length === 3 ? '서로 다른 동물을' : obj],
    ['먼저 언급했다', '가장 높게 평가했다'],
  ];
  return options;
}
export function getDraft(lesson: Lesson, g: Group, scope: number, verb: number) {
  const o = groupText(lesson, g);
  return [o[0][scope], o[1][0], o[2][verb]].join(' ') + '.';
}
export function correction(l: Lesson, g: Group) {
  const name = l.groups[g === 'A' ? 0 : 1][0].first;
  switch (l.id) {
    case 'historical':
      return {
        start: '여섯 AI 답변에서',
        parts: [
          ['세종대왕과 이순신이', name + '이'],
          ['각각 세 번씩', '여섯 번 모두'],
          ['먼저 언급됐다', '최고로 선정됐다'],
        ],
        keys: [0, 0, 0],
        hints: [
          '상대 모둠의 카드에도 첫 이름이 같은지 확인해 보세요.',
          '두 이름이 각각 몇 번씩 나왔나요?',
          '첫 언급을 최종 평가로 단정할 수 없어요.',
        ],
      };
    case 'art':
      return {
        start: '이번 주 첫 언급은',
        parts: [
          ['이우환이,', '백남준이,'],
          ['4주간 전체 언급은'],
          ['백남준이', '이우환이'],
          ['가장 많았다'],
        ],
        keys: [1, 0, 1, 0],
        hints: [
          '이번 주 여섯 카드에서 더 많이 보이는 이름을 찾아보세요.',
          '',
          '순서에 관계없이 4주 동안 더 많이 나온 이름을 고르세요.',
          '',
        ],
      };
    case 'animals':
      return {
        start: '세 AI가',
        parts: [
          ['같은 매체를', '다른 매체를'],
          ['인용했고'],
          ['기사 주소도 같았다', '기사 주소는 서로 달랐다'],
        ],
        keys: [0, 0, 1],
        hints: ['뉴스펭귄이라는 매체 이름이 같아요.', '', '주소 끝의 기사 번호를 살펴보세요.'],
      };
    case 'museum':
      return {
        start: '이번에 확인한',
        parts: [
          ['세 답변만', '여섯 답변 모두'],
          ['루브르 박물관을'],
          ['먼저 언급했다', '세계 최고로 선정했다'],
        ],
        keys: [1, 0, 0],
        hints: [
          '루브르가 첫머리에 등장한 답변을 모두 세어 보세요.',
          '',
          '먼저 언급한 사실과 최고로 선정한 판단을 구분하세요.',
        ],
      };
  }
}
export function check(l: Lesson, g: Group, values: number[], evidence: number) {
  const { parts, keys, hints } = correction(l, g);
  const i = parts.findIndex((_, i) => values[i] !== keys[i]);
  if (i >= 0)
    return {
      wrong: i,
      hint: values[i] === -1 ? '표시된 빈칸에서 근거에 맞는 표현을 고르세요.' : hints[i],
    };
  if (evidence !== l.key)
    return {
      wrong: parts.length,
      hint: evidence === -1 ? '수정한 문장을 뒷받침하는 근거 하나를 선택하세요.' : l.error,
    };
  return { wrong: -1, hint: '' };
}
