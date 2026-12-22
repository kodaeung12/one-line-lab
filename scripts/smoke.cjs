const { chromium } = require(process.env.OG_PLAYWRIGHT_PATH || 'playwright-core');
const assert = require('node:assert/strict');
const origin = process.argv[2] || 'http://localhost:3000/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.OG_CHROME_PATH, headless: true });
  try {
    const ctx = await b.newContext({
      permissions: ['clipboard-read', 'clipboard-write'],
      viewport: { width: 1440, height: 940 },
    });
    const p = await ctx.newPage();
    require('node:fs').mkdirSync('tmp', { recursive: true });
    p.setDefaultTimeout(12000);
    const failures = [];
    p.on('pageerror', (e) => failures.push('PAGE ERROR', e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) failures.push(r.status(), r.url());
    });
    p.on('console', (msg) => {
      if (msg.type() === 'error') failures.push('ERR', msg.text().slice(0, 190));
    });
    await p.addInitScript(() => (window.print = () => {}));
    const snap = async (name) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(200);
      await p.screenshot({ path: 'tmp/' + name + '.png', fullPage: true });
    };
    const visit = async (s = '') => {
      await p.goto(origin + s, { waitUntil: 'networkidle' });
    };
    const answers = {
      historical: [[0, 0, 0], 0],
      art: [[1, 1], 1],
      animals: [[0, 1], 1],
      museum: [[1, 0], 0],
    };
    const noScroll = async () =>
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        await p.title(),
      );
    for (const [id, [solution, reason]] of Object.entries(answers)) {
      for (const group of ['A', 'B']) {
        const phone = group === 'B';
        await p.setViewportSize(phone ? { width: 375, height: 812 } : { width: 1350, height: 900 });
        await visit('case/' + id + '/?group=' + group);
        await p.waitForSelector('main[data-group="' + group + '"]');
        await noScroll();
        assert.equal(await p.locator('.cards button').count(), 3);
        const first = await p.locator('.cards .answerName').allTextContents();
        if (id === 'historical')
          assert.deepEqual(first, Array(3).fill(phone ? '이순신' : '세종대왕'));
        await snap(id + group);
        await p.locator('.evidenceCard').first().click();
        await p.waitForSelector('dialog[open]');
        await p.keyboard.press('Escape');
        await p.locator('.writingPad select').first().selectOption('1');
        await p.locator('.writingPad select').last().selectOption('1');
        await p.click('.writingPad .primary');
        assert.equal(await p.locator('.smallCard').count(), 6);
        await noScroll();
        if (id === 'historical') {
          await p.click('.discovery .textBtn');
          assert.equal(await p.locator('.combos details').count(), 10);
          await p.click('.discovery .textBtn');
        }
        await p.click('.stage1 .primary');
        await p.click('.stage2 .primary');
        await p.waitForSelector('.error');
        let fields = p.locator('.notebook select');
        assert.equal(await fields.count(), solution.length);
        for (let i = 0; i < solution.length; i++)
          await fields.nth(i).selectOption('' + solution[i]);
        await p
          .locator('.reasons button')
          .nth(1 - reason)
          .click();
        await p.click('.stage2 .primary');
        await p.waitForSelector('.error');
        await noScroll();
        await p.locator('.reasons button').nth(reason).click();
        await p.click('.stage2 .primary');
        await p.waitForSelector('.done');
        await noScroll();
        await snap(id + group + 'done');
        await p.locator('.share button').first().click();
        await p.waitForSelector('.notice');
        const link = await p.evaluate(() => navigator.clipboard.readText());
        assert.equal(link, origin + 'case/' + id + '/?group=' + (phone ? 'A' : 'B'));
        await p.locator('.share button').last().click();
        await p.waitForFunction(async () =>
          (await navigator.clipboard.readText()).includes('GenRank.com'),
        );
        await p.click('.done .cta .ghost');
        await p.waitForSelector('.stage0');
        console.log(id + group, 'OK', first.join(' '));
        if (!phone) {
          await p.click('.classBtn');
          for (const [kind, text] of [
            ['student', '학생용 활동지'],
            ['teacher', '교사용 해설 인쇄'],
          ]) {
            await p.getByRole('button', { name: text, exact: true }).click();
            await p.pdf({
              format: 'A4',
              printBackground: true,
              preferCSSPageSize: true,
              path: 'tmp/' + id + kind + '.pdf',
            });
          }
          await p.getByRole('button', { name: 'B 모둠 보기' }).click();
          await p.getByRole('button', { name: '전체 공개 보기' }).click();
          await snap('class-' + id);
          await p.getByRole('button', { name: '교사용 해설 보기' }).click();
          await p.getByRole('button', { name: '수업 모드 닫기' }).click();
        }
      }
    }
    await visit('?case=historical&group=B');
    assert.equal(await p.locator('.cards .answerName').first().textContent(), '이순신');
    await visit('');
    await p.locator('nav button').first().click();
    assert.equal(await p.locator('.library a').count(), 4);
    assert.deepEqual(failures, []);
    console.log('All 8 flows and link checks passed.');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
