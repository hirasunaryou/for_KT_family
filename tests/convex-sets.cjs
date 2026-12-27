const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const m = require('../assets/convex-sets/model.js');
const words = require('../assets/convex-sets/words.js');
const cost = require('../assets/convex-sets/cost.js');
const root = path.resolve(__dirname, '..');
const url = pathToFileURL(path.join(root, 'study/machine-learning/convex-sets/index.html')).href;
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 1e-8, v + ' vs ' + expected);
function mathTests() {
  const ids = new Set(words.map((w) => w.id));
  assert.equal(words.length, ids.size);
  for (const word of words) {
    assert.ok(word.group && word.en && word.ja && word.english && word.simple && word.math && word.ai);
    assert.ok(word.related.every((k) => ids.has(k)));
    assert.ok(word.time === null || (word.time >= 0 && word.time < 865));
  }
  for (let hInt = 15; hInt <= 67; hInt++) {
    const h = hInt === 67 ? 2 / 3 : hInt / 100;
    for (const unit of cost.units) {
      const g = cost.lattice(unit, h);
      const all = cost.full(g),
        few = cost.halve(g);
      assert.equal(all.calls, g.count);
      assert.equal(all.minima.length, g.m + 1);
      for (let j = 0; j <= g.m; j++) {
        assert.equal(all.minima[j], g.score(g.nearest(j), j));
        if (j > 1) assert.ok(all.minima[j] + all.minima[j - 2] > 2 * all.minima[j - 1]);
      }
      assert.deepEqual([few.x, few.y, few.best], [all.x, all.y, all.best]);
      assert.ok(few.steps.length <= Math.ceil(Math.log2(g.m + 1)));
      const seen = new Set();
      for (const row of few.steps) {
        assert.ok(row.lo <= all.y && all.y <= row.hi);
        seen.add(row.mid);
        seen.add(row.mid + 1);
        assert.equal(seen.size, row.calls);
      }
      const z = [all.x / g.n, all.y / g.n];
      assert.ok(m.okay(z, m.bounds(h)));
      close(m.solve({ ...m.init(2), p: z, h }).score, all.best / g.denom);
      if (hInt === 67) {
        assert.deepEqual(
          [all.calls, few.calls],
          { 125: [39, 4], 100: [56, 4], 10: [4556, 10], 1: [445556, 17] }[unit]
        );
      }
    }
  }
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
    for (const radius of [75, 10, 1, 0.1]) {
      let prior = m.midpoint(mode, 0, radius);
      assert.equal(prior.previous, null);
      assert.ok(!prior.inside && prior.improves);
      for (let n = 1; n <= m.midpointSteps; n++) {
        const z = m.midpoint(mode, n, radius);
        close(z.x, (prior.a + prior.x) / 2);
        close(z.previous.value, prior.value);
        assert.equal(z.distance, prior.distance / 2);
        assert.equal(z.inside, z.distance < radius);
        assert.equal(z.ok, mode !== 1);
        assert.equal(z.improves, mode === 0);
        if (mode === 0) {
          close(z.average, (prior.fa + prior.value) / 2);
          assert.ok(z.value <= z.average && z.value > prior.value);
          assert.ok(z.value <= z.bound && z.bound < z.fa);
          assert.equal(z.witness, n >= ({ 75: 2, 10: 4, 1: 8, 0.1: 11 })[radius]);
        } else {
          assert.equal(z.witness, false);
          if (mode === 1) assert.equal(z.average, null);
          if (mode === 2) {
            assert.ok(z.value > z.fa);
            if (n === 1) assert.ok(z.value > z.average);
          }
        }
        prior = z;
      }
      assert.ok(prior.inside);
    }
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
      await page.reload();
      assert.ok(await $('#labOverview').isVisible());
      assert.ok(await $('#resumeLab').isHidden());
      assert.match(await text('#overviewTitle'), /1\.4 kg/);
      assert.match(await text('#exampleAmounts'), /800 g.*100 g.*100 g/s);
      await click('[data-sample="1"]');
      assert.match(await text('#exampleAmounts'), /200 g.*600 g.*200 g/s);
      await click('[data-sample="2"]');
      assert.match(await text('#exampleAmounts'), /500 g.*350 g.*150 g/s);
      await capture('overview-' + width);
      await click('.journey a[href="#conditions"]');
      await $('#readM').waitFor();
      assert.match(await text('#who'), /A.*800 g.*100 g.*B.*200 g.*600 g/s);
      assert.ok(await $('#labOverview').isHidden());
      await click('#reset');
      assert.match(await text('#readM'), /0.5000, 0.3500/);
      await capture('conditions-' + width);
      await click('#one');
      assert.match(await text('#readM'), /0.7940, 0.1050/);
      assert.match(await text('#who'), /A 99% ＋ B 1%/);
      await click('#prev');
      assert.ok(await $('#labOverview').isVisible());
      await click('#resumeLab');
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
      assert.match(await text('#who'), /気温を予測する3モデル/);
      await click('#whyHere');
      assert.match(await text('#storyBody'), /実測の 18 ℃/);
      await click('#whyHere');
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
        assert.match(await text('#who'), id === 2 ? /B.*X 800 g/s : /B.*X 600 g/s);
        assert.match(await text('#test'), id === 1 ? /使用不可/ : /合格/);
        assert.match(await text('#diff'), id === 2 ? /^\+/ : /^−/);
        await capture('proof-' + id + '-' + width);
      }
      await click('#pro');
      assert.match(await text('#read'), /背理法/);
      await click('#next');
      assert.match(page.url(), /#midpoint$/);
      assert.match(await text('#read'), /Mₙ₊₁/);
      await click('#basic');
      assert.match(await text('#read'), /毎回、比べる相手は A/);
      assert.equal(await text('#midDistance'), '150 g');
      assert.ok(await $('.midChain').isHidden());
      assert.ok(await $('#midBack').isDisabled());
      await capture('midpoint-start-' + width);
      for (const dist of ['75 g', '37.5 g', '18.75 g', '9.375 g']) {
        await $('#midHalf').press('Enter');
        assert.equal(await text('#midDistance'), dist);
        assert.match(await text('#midComparison'), /良い/);
        assert.match(await text('#midZone'), dist === '9.375 g' ? /近所の中/ : /近所の外/);
        if (dist === '75 g') {
          assert.deepEqual(await $('.midChain b').allTextContents(), ['0.09125', '0.1025', '0.125']);
          assert.deepEqual(await $('.midChain i').allTextContents(), ['≤', '<']);
        }
      }
      assert.match(await text('#note'), /合格案があった/);
      await capture('midpoint-inside-' + width);
      await click('#whyHere');
      assert.match(await text('#storyBody'), /0\.125.*0\.080.*150 g/s);
      await capture('midpoint-recap-' + width);
      await click('#overviewBtn');
      assert.match(await text('#resumeLab'), /06.*中点/);
      await click('#resumeLab');
      assert.equal(await $('#midStep').inputValue(), '4');
      assert.ok(await $('#storyBody').isVisible());
      await click('#whyHere');
      await click('#midBack');
      assert.doesNotMatch(await text('#note'), /合格案があった/);
      await click('[data-radius="75"]');
      assert.equal(await text('#midDistance'), '150 g');
      assert.ok(await $('.midChain').isHidden());
      await click('#midHalf');
      assert.match(await text('#midZone'), /境界/);
      await click('[data-radius="1"]');
      await $('#midStep').press('End');
      assert.ok(await $('#midHalf').isDisabled());
      assert.match(await text('#midZone'), /近所の中/);
      await click('#midFirst');
      assert.equal(await $('#midStep').inputValue(), '0');
      for (const id of [1,2]) {
        await click('[data-mode="' + id + '"]');
        assert.match(await text('#who'), id === 2 ? /B.*X 800 g/s : /B.*X 600 g/s);
        assert.equal(await $('#midStep').inputValue(), '0');
        await click('#midHalf');
        assert.match(await text('#midComparison'), id === 1 ? /判定外/ : /悪い/);
        if (id === 1) assert.ok(await $('.midChain').isHidden());
        else assert.deepEqual(await $('.midChain i').allTextContents(), ['>', '<']);
        await $('#midStep').press('End');
        assert.match(await text('#midZone'), /近所の中/);
        assert.match(await text('#midComparison'), id === 1 ? /判定外/ : /悪い/);
        assert.notEqual(await text('#midValue'), '0.125');
        await capture('midpoint-' + id + '-' + width);
      }
      await click('#next');
      assert.ok(await $('#guide').isVisible());
      await click('#closeGuide');
      await click('#reset');
      assert.equal(await $('#midStep').inputValue(), '0');
      assert.equal(await $('[data-radius="10"]').getAttribute('aria-pressed'), 'true');
      await click('#prev');
      assert.match(page.url(), /#proof$/);
      assert.ok(await $('#midReason').isHidden());
      await click('#basic');
      await click('#guideBtn');
      assert.ok(await $('#guide').isVisible());
      await click('#closeGuide');
      await click('#prev');
      assert.equal(await $('[aria-current="step"]').getAttribute('data-page'), '3');
      await click('#wordBtn');
      assert.match(await text('#wordCard'), /Convex/);
      assert.equal(await $('#listWord button').count(), words.length);
      assert.doesNotMatch(await text('#lexicon'), /undefined/);
      await capture('word-' + width);
      if (width > 900) {
        await page.evaluate(() => window.scrollTo(0, 260));
        const unobscured = await page.evaluate(
          () =>
            document.querySelector('#wordFind').getBoundingClientRect().top >=
            document.querySelector('.site-return-nav').getBoundingClientRect().bottom
        );
        assert.ok(unobscured, 'The site navigation must not cover the glossary search');
        await click('#listWord [data-word="set"]');
        assert.ok((await $('#wordCard').boundingBox()).y >= 45);
      }
      await $('#wordGroup').selectOption({ label: '制約と集合の操作' });
      assert.equal(
        await $('#listWord button').count(),
        words.filter((w) => w.group === '制約と集合の操作').length
      );
      await click('#allWord');
      await $('#wordFind').fill('convex hole');
      assert.match(await text('#wordCard'), /Convex hull/);
      assert.match(await $('#wordCard a').first().getAttribute('href'), /t=454s/);
      await $('#wordFind').fill('該当なし');
      assert.equal(await $('#listWord button').count(), 0);
      await click('#allWord');
      await $('#wordFind').fill('最小二乗');
      assert.match(await text('#wordCard'), /Least squares/);
      await click('[data-return]');
      assert.ok(await $('#run').isVisible());
      await click('[data-page="2"]');
      await click('#reset');
      await click('#lim');
      await click('.costInvite');
      await $('#costPreset').waitFor();
      assert.equal(await text('#costLimit'), '300 g');
      await click('#costPreset');
      await click('[data-unit="1"]');
      assert.match(await text('#fewCalls'), /？/);
      await click('#advanceCost');
      assert.match(await text('#fewCalls'), /^2 回/);
      await click('#backCost');
      assert.match(await text('#allCalls'), /？/);
      await click('#finishCost');
      assert.equal(await text('#allCalls'), '445,556 回');
      assert.equal(await text('#fewCalls'), '17 回');
      assert.equal(await text('#fewBest'), await text('#allBest'));
      assert.ok(await $('#valley svg').isVisible());
      assert.match(await text('#valley'), /667 行/);
      await click('#overviewBtn');
      await click('#resumeLab');
      assert.equal(await text('#fewCalls'), '17 回');
      await capture('cost-' + width);
      await click('#workload details:has(#continuous) > summary');
      assert.equal(await $('#certificate .cert span').count(), 4);
      await click('[data-unit="125"]');
      assert.ok(await $('#valley').isHidden());
      assert.match(await text('#fewCalls'), /？/);
      assert.equal(await text('#certificate'), '');
      await click('#finishCost');
      assert.match(await text('#continuous'), /0.001250/);
      await click('#costPreset');
      assert.match(await text('#fewCalls'), /？/);
      await click('[data-page="2"]');
      assert.equal(await $('#cap').inputValue(), '30');
      await click('#reset');
    }
    await page.goto(url + '#ensemble');
    await page.reload();
    assert.ok(await $('#mlTable').isVisible());
    await page.goto(url + '#starts');
    await page.reload();
    assert.ok(await $('#run').isVisible());
    await page.goto(url + '#term-hull');
    await page.reload();
    assert.match(await text('#wordCard'), /Convex hull/);
    await click('[data-return]');
    assert.ok(await $('#labOverview').isVisible());
    await click('#resumeLab');
    assert.match(await text('#wordCard'), /Convex hull/);
    await page.goto(url + '#term-midpoint');
    await page.reload();
    assert.match(await text('#wordCard'), /Midpoint/);
    await click('#wordCard a.toLab');
    await $('#midHalf').waitFor();
    await page.reload();
    assert.match(await text('#midDistance'), /150 g/);
    assert.match(await text('#who'), /450 g.*550 g.*600 g.*400 g/s);
    assert.ok(await $('#labOverview').isHidden());
    assert.ok(await $('#whyHere').isVisible());
    await page.goto(url + '#cost');
    await page.reload();
    assert.ok(await $('#advanceCost').isVisible());
    const fallback = await browser.newPage({ javaScriptEnabled: false });
    await fallback.goto(url);
    assert.match(await fallback.locator('#labOverview').innerText(), /800 g.*600 g/s);
    assert.match(await fallback.locator('body').innerText(), /局所最小点/);
    assert.match(await fallback.locator('body').innerText(), /中点を重ねる/);
    assert.equal(await fallback.locator('.site-return-nav a').count(), 2);
    assert.deepEqual(errors, []);
    console.log(
      'PASS convex sets: overview, contextual roles, resume, projections, regression, local minima, 1% proof, 144 midpoint cases, bilingual terms, 212 grid comparisons, responsive UI and offline fallback'
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
