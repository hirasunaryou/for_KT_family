const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const topic = path.resolve(__dirname, '../study/social/world-geography');
const url = file => pathToFileURL(path.join(topic, file)).href;
const cases = ['highlands', 'seasons', 'food', 'trade', 'industry', 'population', 'field-test'];

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const width of [360, 390, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(url('index.html'));
      assert.equal(await page.locator('[data-case]').count(), 7);
      for (const slug of cases) {
        await page.goto(url(slug + '.html'));
        const tasks = page.locator('.task');
        assert.equal(await tasks.count(), 6);
        for (let i = 0; i < 6; i++) {
          await page.locator('.task-tabs a').nth(i).click();
          const task = tasks.nth(i);
          await task.waitFor({state: 'visible'});
          const source = task.locator('.source-box');
          assert.equal(await source.getAttribute('data-source'), await task.getAttribute('data-ref'));
          assert.equal(await task.locator('details[open].answer, .helps details[open]').count(), 0);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), slug);
          for (const img of await source.locator('img').all()) {
            assert(await img.evaluate(el => el.complete && el.naturalWidth > 0), await img.getAttribute('src'));
          }
          if (width !== 390) continue;
          await task.locator('.helps summary').first().click();
          assert(await task.locator('.helps details').first().evaluate(el => el.open));
          if (i < 5) {
            const choices = task.locator('input[type=radio]');
            const correct = Number(await task.getAttribute('data-right'));
            await choices.nth((correct + 1) % await choices.count()).check();
            await task.locator('.check').click();
            assert.match(await task.locator('.feedback').innerText(), /もう一度/);
            assert.equal(await task.locator('.answer[open]').count(), 0);
            await choices.nth(correct).check();
            await task.locator('.check').click();
            assert.match(await task.locator('.feedback').innerText(), /正解/);
            assert.equal(await task.locator('.answer[open]').count(), 1);
          } else {
            await task.locator('textarea').fill('資料の数字を比べた。');
            await task.locator('.answer summary').click();
            await task.locator('.selfcheck').click();
            await page.reload();
            assert.equal(await task.locator('textarea').inputValue(), '資料の数字を比べた。');
          }
        }
      }
    }
    await page.goto(url('highlands.html'));
    const first = page.locator('.task:visible');
    await first.locator('input[type=range]').fill('8');
    assert.match(await first.locator('.plot output').first().innerText(), /8月.*16.1℃.*267.3 mm/);
    await first.getByRole('button', {name:'気温だけ'}).click();
    assert.equal(await first.locator('.rain-mark').first().isVisible(), false);
    assert.equal(await first.locator('.temp-mark').first().isVisible(), true);
    await first.getByRole('button', {name:'降水量だけ'}).click();
    assert.equal(await first.locator('.rain-mark').first().isVisible(), true);
    await page.goto(url('population.html') + '#q4');
    await page.locator('.task:visible .compare summary').click();
    await page.locator('.task:visible .compare select').selectOption('person');
    assert.match(await page.locator('.task:visible .emission-rows').innerText(), /5.77 t／人/);
    await page.goto(url('population.html') + '#q5');
    await page.locator('.task:visible input[type=range]').fill('12');
    assert.match(await page.locator('.task:visible .model output').innerText(), /9.17/);
    const nojs = await browser.newPage({javaScriptEnabled:false});
    await nojs.goto(url('highlands.html'));
    assert.equal(await nojs.locator('.task:visible').count(), 6);
    assert.equal(await nojs.locator('.source-box:visible').count(), 3);
    await nojs.locator('#q6 .answer summary').click();
    assert(await nojs.locator('#q6 .answer p').first().isVisible());
    assert.deepEqual(errors, []);
    console.log('PASS 世界地理: 42問、3画面幅、各資料・画像・採点・記述・グラフ・JavaScript無効時');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
