import type { Metadata } from 'next';
import { type Id, makeLesson } from './lessons';
import { sitePath } from './site';
export function pageMeta(id: Id, home = false): Metadata {
  const lesson = makeLesson(id);
  const title = home
    ? '한 줄만 고쳐 봐 | AI 답변으로 배우는 30초 문장 교정'
    : lesson.title + ' | 한 줄만 고쳐 봐';
  const description =
    lesson.question +
    ' GenRank의 실제 AI 답변을 세 장씩 나눠 읽고, 근거를 살펴 내 문장을 고쳐 보세요. 10분 수업 활동지와 교사용 해설을 제공합니다.';
  const origin = process.env.NEXT_PUBLIC_SITE_ORIGIN || 'https://kodaeung12.github.io';
  const url = origin + sitePath(home ? '/' : (('/case/' + id + '/') as `/${string}`));
  const image = origin + sitePath(`/og-${id}.png`);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      locale: 'ko_KR',
      siteName: '한 줄만 고쳐 봐',
      images: [{ url: image, width: 1200, height: 630, alt: lesson.title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
