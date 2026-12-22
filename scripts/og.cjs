const fs = require('node:fs/promises');
const path = require('node:path');

// Use OG_PLAYWRIGHT_PATH and OG_CHROME_PATH to reuse an existing Chromium setup.
const { chromium } = require(process.env.OG_PLAYWRIGHT_PATH || 'playwright-core');
const root = path.resolve(__dirname, '..');
const publicDirectory = path.join(root, 'public');
const width = 1200;
const height = 630;

const cards = [
  { id: 'historical', lines: ['우리 역사에서 가장', '존경받는 위인은 누구야?'], tiles: [0, 3] },
  { id: 'art', lines: ['세계적으로 인정받는', '국내 미술 작가 누구야?'], tiles: [0] },
  { id: 'animals', lines: ['보호가 가장 시급한', '멸종위기종은?'], tiles: [3] },
  { id: 'museum', lines: ['세계 최고의 박물관은', '어디인가?'], tiles: [6] },
];

async function dataUrl(filename, mimeType) {
  const data = await fs.readFile(filename);
  return `data:${mimeType};base64,${data.toString('base64')}`;
}

function render(card, font, sprite) {
  const isHistory = card.id === 'historical';
  const rows = isHistory ? 2 : 3;
  const tiles = card.tiles
    .map((index) => {
      const x = (index % 3) * 50;
      const y = (Math.floor(index / 3) * 100) / (rows - 1);
      return `<div class="tile" style="background-position:${x}% ${y}%"></div>`;
    })
    .join('');

  return `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<title>한 줄만 고쳐 봐</title>
<style>
@font-face { font-family: Pretendard; src: url('${font}'); font-weight: 100 900; }
* { box-sizing: border-box; }
body { margin: 0; color: #202b3d; background: #faf8f2; font-family: Pretendard, sans-serif; }
.card { width: ${width}px; height: ${height}px; position: relative; overflow: hidden;
  background: linear-gradient(110deg, #fcfaf5 12%, #faf8f2 58%, #f2ecdf 100%); }
.content { position: absolute; inset: 53px 64px 47px; z-index: 1; }
header { display: flex; align-items: center; gap: 13px; font-size: 29px; font-weight: 760; letter-spacing: -0.045em; }
.mark { display: inline-block; width: 19px; height: 14px; border-top: 3px solid #e64d32;
  border-left: 3px solid #e64d32; border-radius: 3px 1px 0 1px; transform: rotate(12deg) skewX(-12deg); }
.question { position: absolute; top: 138px; margin: 0; font-size: 59px; line-height: 1.19; font-weight: 790; letter-spacing: -0.057em; }
.question span { display: block; width: max-content; }
.question span:last-child { position: relative; }
.question span:last-child::after { content: ''; position: absolute; left: 0; right: -6px; bottom: -11px;
  height: 13px; border-top: 3px solid #e64d32; border-radius: 53% 43% 0 0; transform: rotate(-1.2deg); }
.hook { position: absolute; top: 348px; margin: 0; color: #526070; font-size: 25px; font-weight: 540; letter-spacing: -0.025em; }
footer { position: absolute; bottom: 0; width: 100%; border-top: 1px solid #c9c3b5;
  padding-top: 17px; font-size: 19px; color: #526070; }
.visual { position: absolute; right: 52px; top: 109px; width: 445px; height: 397px; }
.tile { position: absolute; background-image: url('${sprite}'); background-repeat: no-repeat;
  background-size: 300% ${rows * 100}%; mix-blend-mode: multiply; }
.single .tile { width: 392px; height: 392px; right: 0; top: 5px; }
.pair .tile { width: 237px; height: 237px; }
.pair .tile:first-child { top: 6px; left: 0; }
.pair .tile:last-child { right: 0; bottom: 0; }
</style>
<main class="card">
  <div class="visual ${isHistory ? 'pair' : 'single'}" aria-hidden="true">${tiles}</div>
  <div class="content">
    <header><span class="mark" aria-hidden="true"></span>한 줄만 고쳐 봐</header>
    <h1 class="question">${card.lines.map((line) => `<span>${line}</span>`).join('')}</h1>
    <p class="hook">AI 여섯 곳의 답변, 절반만 본다면?</p>
    <footer>데이터 출처&nbsp; GenRank.com</footer>
  </div>
</main>`;
}

async function generate() {
  const [font, history, subjects] = await Promise.all([
    dataUrl(
      path.join(
        root,
        'node_modules',
        'pretendard',
        'dist',
        'web',
        'variable',
        'woff2',
        'PretendardVariable.woff2',
      ),
      'font/woff2',
    ),
    dataUrl(path.join(publicDirectory, 'history.webp'), 'image/webp'),
    dataUrl(path.join(publicDirectory, 'subjects.webp'), 'image/webp'),
  ]);
  const browser = await chromium.launch({ executablePath: process.env.OG_CHROME_PATH });
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const card of cards) {
      const sprite = card.id === 'historical' ? history : subjects;
      await page.setContent(render(card, font, sprite));
      await page.evaluate(async () => {
        await document.fonts.ready;
        if (!document.fonts.check('790 59px Pretendard')) throw new Error('Cannot load Pretendard');
        const question = document.querySelector('.question').getBoundingClientRect();
        const visual = document.querySelector('.visual').getBoundingClientRect();
        if (question.right >= visual.left) throw new Error('Question overlaps the illustration');
      });
      await page.screenshot({ path: path.join(publicDirectory, `og-${card.id}.png`) });
    }
  } finally {
    await browser.close();
  }
}

generate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
