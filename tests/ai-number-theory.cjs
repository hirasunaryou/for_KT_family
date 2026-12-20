const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { mkdirSync } = require('node:fs');
const base = pathToFileURL(resolve(__dirname, '..') + '/').href;
const topic = base + 'study/math/ai-number-theory/';
const folder = 'test-results/ai-number-theory';
mkdirSync(folder, {recursive:true});

(async () => {
  const browser = await chromium.launch({});
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const at = s => page.locator(s);
    const value = s => at(s).textContent();
    for (const hub of ['index.html','study/math/index.html','study/machine-learning/index.html']) {
      await page.goto(base + hub);
      await at('a[href$="ai-number-theory/index.html"]').first().click();
      assert.equal(page.url(),topic+'index.html');
    }
    for (const name of ['index','adeles']) {
      await page.goto(topic+name+'.html');
      assert.equal(await at('html.ready').count(),1);
      assert.deepEqual(await page.evaluate(() => Array.from(document.links)
        .filter(a => a.getAttribute('href').startsWith('#') && !document.getElementById(a.hash.slice(1)))
        .map(a => a.href)),[]);
      for (const width of [1360,850,390,320]) {
        await page.setViewportSize({width,height:860});
        await page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),name+' '+width);
        if (width===1360 || width===390) await page.screenshot({path:folder+'/'+name+'-'+width+'.png', fullPage:true});
      }
    }
    await page.goto(topic+'index.html');
    await at('#bits').press('End');
    assert.match(await value('#costValue'), /7\.5/);
    await at('[data-sites="2"]').click();
    assert.match(await value('#costValue'), /＝ 5$/);
    await at('#resetCost').click();
    assert.match(await value('#costValue'), /＝ 1\.5$/);
    await at('[data-mod="5"]').click();
    assert.equal(await value('#rem'),'2');
    await at('#number').selectOption('15');
    assert.match(await value('#rank'),/2から1/);
    await at('#resetMatrix').click();
    assert.equal(await value('#entry'),'12');
    for (const [pair,rad] of [['1,8',6],['3,5',30],['1,80',30],['5,27',30]]) {
      await at('#abc').selectOption(pair);
      assert.equal(Number(await value('#radValue')),rad);
    }
    await at('#matrix .bridge').click();
    assert.equal(page.url(),topic+'adeles.html');
    for (const [p,d] of [[2,'1/1024'],[3,'1'],[0,'1024']]) {
      await at('[data-p="'+p+'"]').click();
      assert.equal(await value('#distanceB'),d);
    }
    for (const [p,n,count] of [[2,13,2],[7,50,2],[5,26,2],[3,28,3],[2,1025,10],[5,17,0]]) {
      await at('#prime').selectOption(String(p));
      await at('#other').selectOption(String(n));
      await at('#restart').click();
      assert(await at('#back').isDisabled());
      for(let i=0;i<=count;i++) await at('#next').click();
      assert(await at('#next').isDisabled());
      assert((await value('#stepInfo')).includes('距離は'+(count?'1/'+(p**count):'1')+'です'));
      await at('#back').click();
      assert(await at('#next').isEnabled());
    }
    await at('#other').selectOption('1');
    assert(await at('#next').isDisabled());
    assert.match(await value('#stepInfo'),/距離は0/);
    for (const option of await at('#fraction option').allTextContents()) {
      await at('#fraction').selectOption(option);
      if(option==='0') {
        assert.match(await value('#identity'),/ゼロでない/);
        continue;
      }
      const parts = await at('#places strong').allTextContents();
      const product = parts.reduce((total,f) => {
        const [n,d=1] = f.split('/').map(Number);
        return total*n/d;
      },1);
      assert(Math.abs(product-1)<1e-12,option);
      if (option==='12/5') assert.deepEqual(parts,['12/5','1/4','1/3','5','1']);
    }
    await at('#adele .bridge').click();
    assert.equal(page.url(),topic+'index.html#comparison-note');
    assert(await at('#comparison-note').evaluate(e => e.getBoundingClientRect().top >= 44));
    await page.emulateMedia({media:'print'});
    assert(await at('.site-return-nav').isHidden());
    assert(await at('#geometry').isHidden());
    const plain = await browser.newPage({javaScriptEnabled:false});
    for(const file of ['index.html','adeles.html']) {
      await plain.goto(topic+file);
      assert(await plain.locator('article h2').first().isVisible());
      assert(await plain.locator('.live').first().isHidden());
      assert(await plain.locator('.bridge').first().isVisible());
    }
    assert.deepEqual(errors,[]);
    console.log('PASS AI number theory and adeles');
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
