const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const root = pathToFileURL(resolve(__dirname, '..')+'/').href;
const path = 'study/social/whisky-history/index.html';

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('requestfailed', req => errors.push(req.url()));
    const at = selector => page.locator(selector);
    for (const hub of ['index.html','study/social/index.html','questions/index.html']) {
      await page.goto(root+hub);
      await at('a[href$="whisky-history/index.html"]').click();
      assert.equal(page.url(),root+path);
    }
    assert.equal(await at('#domestic tbody tr').count(),37);
    assert.equal(await at('#exports tbody tr').count(),11);
    assert.equal(await at('.chapters b').count(),7);
    assert.deepEqual(await page.evaluate(()=>Array.from(document.links).filter(a=>
      a.getAttribute('href').startsWith('#') && !document.getElementById(a.hash.slice(1))).map(a=>a.href)),[]);
    for (const width of [1360,1024,768,390,320]) {
      await page.setViewportSize({width,height:850});
      await page.goto(root+path);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
      if (width<=900) {
        await at('.menu-link').click();
        assert.ok(await at('#contents').isVisible());
        await page.keyboard.press('Escape');
        assert.ok(await at('#contents').isHidden());
        await at('.menu-link').click();
      }
      await at('#contents [href="#aging"]').click();
      await page.waitForFunction(()=>location.hash==='#aging' && Math.abs(document.getElementById('aging').getBoundingClientRect().top-80)<15);
      if (width<=900) assert.ok(await at('#contents').isHidden());
      assert.equal(await at('#begin').innerText(),'2001年');
      assert.match(await at('#timing').innerText(),/7年足りない/);
      await at('#ages button').first().click();
      assert.match(await at('#timing').innerText(),/ちょうど10年/);
      await at('#release').press('End');
      await at('#ages button').last().click();
      assert.equal(await at('#begin').innerText(),'2018年');
      assert.match(await at('#timing').innerText(),/さらに10年/);
      await at('#aging .reset').click();
      assert.equal(await at('#begin').innerText(),'2001年');
      await at('#domestic .options button').last().click();
      assert.match(await at('#domestic .canvas').textContent(),/100%/);
      assert.match(await at('#domestic output').innerText(),/17.8%/);
      await at('#domestic input').press('Home');
      assert.match(await at('#domestic output').innerText(),/1970年度/);
      await at('#domestic input').press('End');
      assert.match(await at('#domestic output').innerText(),/17.1 万kL/);
      await at('#domestic .explore button').first().click();
      assert.match(await at('#domestic output').innerText(),/2023年度/);
      assert.match(await at('#exports output').innerText(),/29.74億円/);
      await at('#exports input').press('End');
      assert.match(await at('#exports output').innerText(),/489.79/);
      await at('#exports input').press('ArrowLeft');
      assert.match(await at('#exports output').innerText(),/1.79億円/);
      const quiz = at('.question');
      for (const [i, answer] of [1,2,0].entries()) {
        const item = quiz.nth(i);
        await item.locator('button').nth(1-(answer%2)).click();
        assert.match(await item.locator('summary').innerText(),/惜しい/);
        await item.locator('button').nth(answer).click();
        assert.match(await item.locator('summary').innerText(),/正解/);
      }
      await at('#retry').click();
      assert.equal(await at('#quiz details[open]').count(),0);
      assert.equal(await at('#quiz [aria-pressed=true]').count(),0);
    }
    const plain = await browser.newPage({javaScriptEnabled:false,viewport:{width:360,height:800}});
    await plain.goto(root+path);
    assert.ok(await plain.locator('.chapters').isVisible());
    assert.ok(await plain.locator('#release').isHidden());
    await plain.locator('#domestic summary').click();
    assert.ok(await plain.locator('#domestic table').isVisible());
    await plain.locator('#quiz summary').first().click();
    assert.ok(await plain.locator('#quiz details p').first().isVisible());
    assert.deepEqual(errors,[]);
    console.log('PASS Japanese whisky: 3 entries, 5 widths, navigation, original data, aging, quiz and no-JS');
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e); process.exitCode=1;});
