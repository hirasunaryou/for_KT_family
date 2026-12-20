const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');
const GP = require('../assets/gpr/model.js');
const near = (v,t,tol=1e-9) => assert.ok(Math.abs(v-t)<tol, `${v} differs from ${t}`);

// Closed forms for the prior, a single observation and independent repeats.
const prior = GP.fit([]).predict(30);
near(prior.mu,5);
near(prior.sd,1.5);
const point = {x:10,y:7};
const one = GP.fit([point],{noise:1,scale:1});
near(one.predict(10).mu,6);
near(one.predict(10).variance,.5);
near(one.predict(10).readingSD,Math.sqrt(1.5));
near(one.nll,1 + Math.log(4*Math.PI)/2);
near(one.kernel(10,14),Math.exp(-.5));
near(GP.fit([point],{noise:0}).predict(10).sd,0,1e-7);
const repeats = GP.fit(Array(40).fill(point));
near(repeats.predict(10).variance,1/(1/2.25+40/.09));
near(repeats.predict(10).mu,5+2*2.25/(2.25+.09/40));
const pts = [point,{x:14,y:7}];
const pair = GP.fit(pts);
const other = GP.fit([point,{x:14,y:3}]);
const reversed = GP.fit(pts.slice().reverse());
assert.ok(pair.weights(7)[1]<0);
for (const x of GP.axis) {
  const p = pair.predict(x), w = pair.weights(x);
  pair.C.forEach((row,i) => near(GP.sumProduct(row,w),p.k[i]));
  near(p.mu,5+GP.sumProduct(w,pair.residuals));
  near(p.variance,2.25-GP.sumProduct(p.k,w));
  near(p.mu,reversed.predict(x).mu);
  near(p.variance,other.predict(x).variance);
  assert.ok(p.variance <= GP.fit([point]).predict(x).variance+1e-10);
}
// The paths have spatial correlation and use the same prior draws across updates.
for (const length of [1,4,10]) {
  const m = GP.fit([point],{noise:0,length});
  const curves = GP.samples(m,20);
  assert.deepEqual(curves,GP.samples(m,20));
  for (const values of curves) {
    assert(values.every(Number.isFinite));
    near(values[GP.axis.indexOf(point.x)],point.y);
  }
}
const base = pathToFileURL(resolve(__dirname,'..')+'/').href;
const url = base+'study/machine-learning/gpr/index.html';

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>errors.push(r.url()));
    const at = s => page.locator(s);
    const click = s => at(s).click();
    const read = s => at(s).textContent();
    const input = (s,v) => at(s).evaluate((e,v) => {
      e.value = v;
      e.dispatchEvent(new Event('input',{bubbles:true}));
    },v);
    for (const hub of ['index.html','study/index.html','study/machine-learning/index.html']) {
      await page.goto(base+hub);
      await at('a[href$="gpr/index.html"]').first().click();
      assert.equal(page.url(),url);
    }
    assert.equal(await at('.chart svg').count(),7);
    assert.deepEqual(await page.evaluate(() => [...document.links].filter(a=>a.pathname===location.pathname && a.hash &&
      !document.getElementById(a.hash.substring(1))).map(a=>a.href)),[]);
    const start = await read('#depth');
    await click('#measure');
    assert.notEqual(await read('#depth'),start);
    assert.match(await read('#record'),/5.25 → 1.15/);
    await click('#reveal');
    assert.match(await read('#record'),/実際の水深/);
    await click('#undo');
    assert.equal(await read('#depth'),start);
    await click('#widest');
    assert.equal(await at('#boat').inputValue(),'30');
    await click('#deepest');
    assert.notEqual(await at('#boat').inputValue(),'30');
    await click('#clear');
    assert(await at('#undo').isDisabled());
    await at('#boat').press('Home');
    assert.match(await read('#depth'),/5.00/);
    await click('#restart');
    const priorDraws = await at('#draws').innerHTML();
    await click('#next');
    assert.match(await read('#sliceRead'),/0.29 m/);
    await click('#prev');
    assert.equal(await at('#draws').innerHTML(),priorDraws);
    await click('#random');
    assert.notEqual(await at('#draws').innerHTML(),priorDraws);
    for (let i=0;i<3;i++) await click('#next');
    assert(await at('#next').isDisabled());
    await at('#reach').press('End');
    await click('#resetPaths');
    await input('#obs',3);
    assert.match(await read('#oneResult'),/4.73 → 4.73/);
    await input('#probe',10);
    await input('#noise',1);
    await input('#amplitude',1);
    await input('#obs',7);
    await click('#reading');
    assert.match(await read('#oneResult'),/6.00 m.*3.60 〜 8.40/);
    await click('#pin');
    await click('#resetOne');
    await at('#one').scrollIntoViewIfNeeded();
    const dot = await at('#one circle').last().boundingBox();
    await page.mouse.move(dot.x+dot.width/2,dot.y+dot.height/2);
    await page.mouse.down();
    await page.mouse.move(dot.x+dot.width/2,dot.y-35,{steps:4});
    await page.mouse.up();
    assert(Number(await at('#obs').inputValue())<7);
    await click('#same');
    for (let i=0;i<4;i++) await click('#forwardCalc');
    assert.match(await read('#working'),/0.210 m/);
    assert(await at('#forwardCalc').isDisabled());
    await click('#negative');
    assert.match(await read('#working'),/-0.326/);
    await click('#backCalc');
    assert.match(await read('#working'),/2.340/);
    await click('#startCalc');
    assert(await at('#backCalc').isDisabled());
    assert.equal(await at('#grid button').count(),20);
    await click('#best');
    assert.match(await read('#setting'),/ℓ = 4 m、σₙ = 0.6/);
    await click('#validate');
    assert.match(await read('#fitReport'),/0.847 m/);
    await click('#smooth');
    assert.match(await read("#fitReport"),/1[.]446 m/);
    await click('#resetFit');
    assert.equal(await at('#testKey').isVisible(),false);
    await click('[data-mode=input]');
    assert.match(await read('#featureRead'),/8.10/);
    await click('[data-mode=mean]');
    assert.match(await read('#featureRead'),/事前平均 7.50/);
    for (const width of [1360,850,390,320]) {
      await page.setViewportSize({width,height:900});
      await page.evaluate(() => document.querySelectorAll('details').forEach(d=>d.open=true));
      for(let i=0;i<5;i++) {
        if(i===0) { if (await at('#startCalc').isEnabled()) await click('#startCalc'); }
        else await click('#forwardCalc');
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
          [...document.querySelectorAll('.lab')].every(el=>el.scrollWidth<=el.clientWidth+1)), 'overflow at '+width);
      }
      assert.equal(await at('path[d*="NaN"],path[d*="Infinity"]').count(),0);
    }
    await input('#length',7);
    await input('#noise',1.2);
    for (const [id,result] of [
      ['lake','船の真下'], ['draws','1点知らせる'], ['one','平均にずれを足す'],
      ['pair','底の分散'], ['trained','分布の広がり'], ['plane','事前平均 7.50']
    ]) {
      await click('[data-enlarge='+id+']');
      assert(await at('#zoom').isVisible());
      assert((await read('#zoomResults')).includes(result),id);
      assert((await read('#zoomPoints')).length>0);
      if(id==='one') assert.match(await read('#zoomSettings'),/ℓ = 7 m.*σₙ = 1.2 m/);
      assert(await page.evaluate(()=>{
        const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
        const modal=document.getElementById('zoom');
        return new Set(ids).size===ids.length && modal.scrollWidth<=modal.clientWidth+1;
      }),id);
      await page.keyboard.press('Escape');
      await at('#zoom').waitFor({state:'hidden'});
    }
    await page.emulateMedia({media:'print'});
    assert(await at('.site-return-nav').isHidden());
    const staticPage = await browser.newPage({javaScriptEnabled:false});
    await staticPage.goto(url);
    assert(await staticPage.locator('.lab').first().isHidden());
    assert(await staticPage.locator('#review').isVisible());
    assert.match(await staticPage.locator('#matrix').textContent(),/連立方程式/);
    assert.deepEqual(errors,[]);
    console.log('PASS GPR: closed forms, coupled draws, six interactive lessons, four widths, zoom, no-JS and print');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
