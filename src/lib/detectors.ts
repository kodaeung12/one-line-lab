export type LessonData = {
  id: string;
  slug: string;
  week: string;
  question: string;
  method: string;
  source: 'api' | 'public';
  answers: { model: string; first: string; other: string[]; urls: string[] }[];
  rates: { name: string; mentions: number; trials: number }[];
};

export function safeCitationUrl(value: string): boolean {
  if (!/^https?:\/\//i.test(value) || /[\s\u0000-\u001f\u007f\\]/.test(value)) return false;
  try {
    const parsed = new URL(value);
    return !!parsed.hostname && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export function detect(d: LessonData): {
  counts: Record<string, number>;
  sharedUrls: { url: string; count: number }[];
  unanimousSplits: number;
  totalSplits: number;
  reversal: boolean;
} {
  const firstCounts = new Map<string, number>();
  for (const { first } of d.answers) {
    if (first.trim()) firstCounts.set(first, (firstCounts.get(first) ?? 0) + 1);
  }
  const counts = Object.fromEntries(firstCounts);
  const summary = {
    counts,
    sharedUrls: [] as { url: string; count: number }[],
    unanimousSplits: 0,
    totalSplits: 0,
    reversal: false,
  };
  const models = new Set(d.answers.map(({ model }) => model.trim()));
  if (
    d.answers.length !== 6 ||
    models.size !== 6 ||
    models.has('') ||
    d.answers.some(({ first }) => !first.trim())
  )
    return summary;

  const urlCounts = new Map<string, number>();
  for (const { urls } of d.answers) {
    for (const url of new Set(urls.filter(safeCitationUrl))) {
      urlCounts.set(url, (urlCounts.get(url) ?? 0) + 1);
    }
  }
  summary.sharedUrls = [...urlCounts]
    .filter(([, count]) => count >= 3)
    .sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
    .map(([url, count]) => ({ url, count }));

  const firsts = d.answers.map(({ first }) => first);
  // One group always contains the first service, so swapped groups count once.
  for (let second = 1; second < firsts.length - 1; second++) {
    for (let third = second + 1; third < firsts.length; third++) {
      const remainder = firsts.filter(
        (_, index) => index !== 0 && index !== second && index !== third,
      );
      summary.totalSplits++;
      if (
        firsts[0] === firsts[second] &&
        firsts[0] === firsts[third] &&
        remainder.every((name) => name === remainder[0])
      )
        summary.unanimousSplits++;
    }
  }

  const byFirst = [...firstCounts].sort(([, a], [, b]) => b - a);
  const rateNames = new Set(d.rates.map(({ name }) => name));
  const validRates =
    d.rates.length > 1 &&
    rateNames.size === d.rates.length &&
    [...firstCounts.keys()].every((name) => rateNames.has(name)) &&
    d.rates.every(
      ({ name, mentions, trials }) =>
        name.trim() &&
        Number.isSafeInteger(mentions) &&
        Number.isSafeInteger(trials) &&
        trials > 0 &&
        mentions >= 0 &&
        mentions <= trials,
    );
  if (validRates && byFirst[0][1] > (byFirst[1]?.[1] ?? 0)) {
    const compareRate = (a: LessonData['rates'][number], b: LessonData['rates'][number]) => {
      const left = BigInt(a.mentions) * BigInt(b.trials);
      const right = BigInt(b.mentions) * BigInt(a.trials);
      return left > right ? -1 : left < right ? 1 : 0;
    };
    const [top, next] = [...d.rates].sort(compareRate);
    summary.reversal = compareRate(top, next) < 0 && top.name !== byFirst[0][0];
  }

  return summary;
}
