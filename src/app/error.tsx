'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="shell">
      <h1>자료를 불러오지 못했어요.</h1>
      <button className="primary" onClick={reset}>
        다시 시도
      </button>
    </main>
  );
}
