const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const m = require('../assets/convex-sets/model.js');
const root = path.resolve(__dirname, '..');
const url = pathToFileURL(path.join(root, 'study/machine-learning/convex-sets/index.html')).href;
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 1e-8, v + ' vs ' + expected);
function mathTests() {
  const {
    ps: [a, b],
  } = m.init(0);
  const hs = m.bounds();
  for (let i = 0; i <= 100; i++) assert.ok(m.okay(m.mix(a, b, i / 100), hs));
  const vertices = m.clip(m.box(-1, 2, -1, 2), hs);
  for (const v of [
    [0, 0],
    [0, 2 / 3],
    [1 / 3, 2 / 3],
    [1, 0],
  ])
    assert.ok(vertices.some((p) => Math.hypot(p[0] - v[0], p[1] - v[1]) < 1e-9));
  const interval = m.segmentRange([-0.1, 0.2], [0.9, 0.2], hs);
  close(interval[0], 0.1);
  close(interval[1], 0.9);
  assert.equal(m.segmentRange([-0.1, 0.2], [-0.2, 0.3], hs), null);
  for (const m0 of [0, 1, 2, 3, 4]) {
    const d = m.shapeData(m0, 0.92);
    assert.ok(d.legal(-d.edge) && d.legal(d.edge));
    assert.equal(d.legal(0), ![1, 3].includes(m0));
  }
  assert.equal(m.shapeData(3, 0.8).all, true);
  assert.equal(m.shapeData(3, 0.81).all, false);
  for (let i = 15; i <= 67; i++) {
    const h = i === 67 ? 2 / 3 : i / 100,
      s = { ...m.init(2), h };
    const q = m.solve(s);
    close(q.opt[1], Math.min(h, 0.4));
    close(q.opt[0], Math.min(0.8, 1 - q.opt[1]));
    for (const k of [0.5, 1, 1.5]) {
      const lin = m.solve({ ...s, lp: true, k });
      close(lin.answer, 1 + Math.max(0, k - 1) * h);
      assert.equal(lin.many, k === 1);
    }
    for (let x = 0; x <= 10; x++)
      for (let y = 0; y <= 10; y++) {
        const p = m.project([x / 10, y / 10], h);
        assert.ok(m.okay(p, m.bounds(h)));
        assert.ok(q.f(p) >= q.answer - 1e-9);
        close(m.forecast(p).mse, 12.5 * q.f(p));
      }
  }
  close(m.forecast([0.6, 0.4]).mse, 1);
  for (const mode of [0, 1, 2]) {
    const runs = m.paths(mode);
    for (const run of runs)
      run.forEach((x, i) => {
        assert.ok(m.feasibleX(x, mode));
        if (i > 0) assert.ok(m.loss(x, mode) <= m.loss(run[i - 1], mode) + 1e-10);
      });
    assert.equal(
      runs.filter((p) => Math.abs(p.at(-1) - (mode === 2 ? 0.8 : 0.6)) < 0.001).length,
      [5, 3, 2][mode]
    );
    const d = m.proof(mode, 0.01);
    assert.equal(d.ok, mode !== 1);
    assert.equal(d.value < d.fa, mode !== 2);
    close(d.fa, 0.125);
    close(d.fb, 0.08);
  }
  for (let k = 1; k <= 1000; k++) {
    const d = m.proof(0, k / 1000);
    assert.ok(d.ok && d.value <= d.bound + 1e-12 && d.bound < d.fa);
  }
}
(async () => {
  mathTests();
  for (const p of ['index.html', 'study/index.html', 'study/machine-learning/index.html']) {
    assert.match(fs.readFileSync(path.join(root, p), 'utf8'), /convex-sets\/index\.html/);
  }
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    page.setDefaultTimeout(4500);
    const $ = (sel) => page.locator(sel),
      click = (sel) => $(sel).click(),
      text = (sel) => $(sel).innerText();
    const capture = async (name) => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name);
      assert.ok(!/NaN|undefined|Infinity/.test(await $('#svg').innerHTML()), name);
      assert.deepEqual(errors, []);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: 'test-results/convex-' + name + '.png', fullPage: true });
    };
    for (const width of [1366, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
      await page.goto(url);
      await click('[data-page="0"]');
      await click('#reset');
      assert.match(await text('#readM'), /0.5000, 0.3500/);
      await capture('conditions-' + width);
      await click('#one');
      assert.match(await text('#readM'), /0.7940, 0.1050/);
      await click('#stack');
      assert.equal(await $('.check input:checked').count(), 1);
      for (let i = 0; i < 3; i++) await click('#stack');
      assert.equal(await $('.check input:checked').count(), 4);
      await $('#svg').press('b');
      await $('#svg').press('Shift+ArrowUp');
      await $('#svg').press('Shift+ArrowUp');
      assert.match(await text('#note'), /条件外/);
      await click('#reset');
      await click('#next');
      assert.match(await text('#mid2'), /外/);
      await capture('union-' + width);
      for (const id of [2, 0, 1, 4]) {
        await click('[data-mode="' + id + '"]');
        assert.match(await text('#mid2'), id === 1 ? /外/ : /中/);
      }
      await click('#next');
      await click('#answerbtn');
      assert.match(await text('#note'), /0.600, 0.400/);
      await capture('blend-' + width);
      await click('#lim');
      assert.equal(await text('#answerbtn'), '答え合わせ');
      assert.doesNotMatch(await text('#note'), /最適|0.700, 0.300/);
      assert.doesNotMatch(await text('#legend'), /最適/);
      await click('#answerbtn');
      assert.match(await text('#note'), /0.700, 0.300/);
      await $('#cap').press('ArrowLeft');
      assert.equal(await text('#answerbtn'), '答え合わせ');
      await click('#answerbtn');
      assert.match(await text('#note'), /0.710, 0.290/);
      await click('#lim');
      assert.equal(await text('#answerbtn'), '答え合わせ');
      await click('[data-type="1"]');
      await click('#answerbtn');
      await $('#price').press('Home');
      for (let i = 0; i < 5; i++) await $('#price').press('ArrowRight');
      assert.equal(await text('#answerbtn'), '答え合わせ');
      assert.doesNotMatch(await text('#note'), /全点が同点/);
      await click('#answerbtn');
      assert.match(await text('#note'), /全点が同点/);
      await click('[data-type="2"]');
      assert.equal(await text('#answerbtn'), '答え合わせ');
      await click('#answerbtn');
      assert.match(await text('#note'), /1.0000/);
      await capture('ensemble-' + width);
      await click('#lim');
      assert.equal(await text('#answerbtn'), '答え合わせ');
      await click('#answerbtn');
      assert.match(await text('#note'), /1.2500/);
      await click('#reset');
      await click('#next');
      for (const id of [0, 1, 2]) {
        await click('[data-mode="' + id + '"]');
        await click('#single');
        assert.match(await text('#stepVal'), /^1 /);
        await click('#run');
        assert.match(await text('#note'), new RegExp([5, 3, 2][id] + ' / 5'));
        await capture('starts-' + id + '-' + width);
      }
      await click('#next');
      for (const id of [0, 1, 2]) {
        await click('[data-mode="' + id + '"]');
        await click('[data-pct="1"]');
        assert.match(await text('#test'), id === 1 ? /使用不可/ : /合格/);
        assert.match(await text('#diff'), id === 2 ? /^\+/ : /^−/);
        await capture('proof-' + id + '-' + width);
      }
      await click('#pro');
      assert.match(await text('#read'), /背理法/);
      await click('#basic');
      await click('#guideBtn');
      assert.ok(await $('#guide').isVisible());
      await click('#closeGuide');
      await click('#prev');
      assert.equal(await $('[aria-current="step"]').getAttribute('data-page'), '3');
    }
    await page.goto(url + '#ensemble');
    await page.reload();
    assert.ok(await $('#mlTable').isVisible());
    await page.goto(url + '#starts');
    await page.reload();
    assert.ok(await $('#run').isVisible());
    const fallback = await browser.newPage({ javaScriptEnabled: false });
    await fallback.goto(url);
    assert.match(await fallback.locator('body').innerText(), /局所最小点/);
    assert.equal(await fallback.locator('.site-return-nav a').count(), 2);
    assert.deepEqual(errors, []);
    console.log(
      'PASS convex sets: intersections, projections, regression weights, local minima, 1% proof, responsive UI, links and offline fallback'
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
