import { sitePath } from '@/lib/site';
export default function Missing() {
  return (
    <main className="shell">
      <h1>찾는 사례가 없어요.</h1>
      <a className="primary" href={sitePath('/')}>
        첫 사례로 돌아가기
      </a>
    </main>
  );
}
