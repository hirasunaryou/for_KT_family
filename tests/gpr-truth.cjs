const assert = require('node:assert/strict');
const fs = require('node:fs');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const E = require('../assets/gpr/experiment.js');
const near = (a,b,eps=1e-7) => assert.ok(Math.abs(a-b)<eps, a+' vs '+b);
const current = s => E.run(s)[s.level];

function checkModel() {
  const one = E.start('constant');
  const x = {a:7,b:0};
  const prior = current({...one,n:0}).model.predict(x);
  near(prior.mu,0);
  near(prior.sd,2);
  const fit = current(one).model;
  near(fit.predict(x).mu,2.5*Math.exp(-2/one.length**2));
  near(fit.predict(x).variance,4*(1-Math.exp(-4/one.length**2)));
  near(fit.predict({a:5,b:0}).sd,0);
  const alias = E.start('alias');
  const before = current(alias);
  const after = current({...alias,n:6});
  assert.deepEqual(before.train.map(t=>t.f),[0,0,0,0,0]);
  near(before.training.readingRMSE,0);
  near(before.validation.truthRMSE,3/Math.sqrt(2));
  near(before.model.predict({a:1.25,b:0}).mu,0);
  near(after.model.predict({a:1.25,b:0}).mu,3);
  assert.ok(after.validation.truthRMSE<before.validation.truthRMSE);

  const s=E.start('hidden');
  const hidden=current(s), visible=current({...s,inputs:'AB'});
  assert.deepEqual(hidden.train,visible.train);
  assert.equal(hidden.test.length,200);
  for(const a of [0,5.75,10]){
    near(E.truth(s,{a,b:-1}),-1.5);
    near(E.truth(s,{a,b:1}),-.5+.4*a);
  }
  const lowerBound=E.pairedFloor(hidden.test);
  near(lowerBound,Math.sqrt(hidden.test.reduce((sum,{x})=>sum+(.5+.2*x.a)**2,0)/200));
  assert.ok(hidden.validation.truthRMSE>=lowerBound);
  assert.ok(visible.validation.truthRMSE<lowerBound);
  assert.equal(E.pairedFloor(before.test),null);
  assert.equal(E.pairedFloor([]),null);
  near(hidden.model.predict({a:5.75,b:-1}).mu,.1519,.0001);
  near(visible.model.predict({a:5.75,b:-1}).mu,-1.4226,.0001);
  near(visible.model.predict({a:5.75,b:1}).mu,1.7252,.0001);
  near(hidden.model.predict({a:8,b:1}).mu,hidden.model.predict({a:8,b:-1}).mu);
  assert.ok(visible.validation.truthRMSE<hidden.validation.truthRMSE/10);
  assert.ok(current({...s,assumed:'0'}).error);
  assert.equal(current({...one,n:9,inputs:'none'}).points.length,1);
  const none=current({...s,inputs:'none',auto:true});
  assert.equal(none.search,false);
  const constant=none.train.reduce((sum,row)=>sum+row.y,0)/(none.train.length+.6**2/4);
  for(const p of none.validation.predictions) near(p.mu,constant);

  const noisy=E.start('noisy');
  const exact=current(noisy);
  const matched=current({...noisy,assumed:'match'});
  assert.ok(exact.training.readingRMSE<matched.training.readingRMSE);
  assert.ok(exact.validation.truthRMSE>matched.validation.truthRMSE);
  const chosen=current({...noisy,assumed:'match',auto:true});
  near(chosen.model.nll,Math.min(...chosen.scores.map(row=>row.nll)));
  assert.equal(chosen.scores.length,6);
  const clean=E.trainModel({...noisy,auto:true},chosen.train.map(({x,y})=>({x,y})),1.2);
  assert.deepEqual(clean.model.alpha,chosen.model.alpha);
  const {rows,p}=E.explain(visible.model,x);
  near(rows.reduce((v,row)=>v+row.value,0),p.mu);
  near(rows.reduce((v,row)=>v+row.w*row.y,0),p.mu);
  near(4-rows.reduce((v,row)=>v+row.w*row.k,0),p.variance);
  for(const design of E.designs) {
    const mix={...E.start('mix'),n:17,positions:E.design(design)};
    const runs=E.run(mix);
    assert.deepEqual(runs.map(r=>r.sigma),[0,.2,.6,1.2]);
    runs.forEach(r=>{
      assert.ok(r.test.every(t=>r.train.every(v=>v.x.a!==t.x.a)));
      for(const split of ['train','test']) r[split].forEach(({x,y,z,f},i)=>{
        const base=runs[0][split][i];
        assert.equal(base.z,z);
        assert.equal(base.x.a,x.a);
        near(base.y,f);
        near(y,f+r.sigma*z);
      });
    });
    assert.notEqual(runs[0].test[0].z,runs[0].train[0].z);
  }
}

async function checkBrowser() {
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    const url=pathToFileURL(resolve(__dirname,'../study/machine-learning/gpr/truth.html')).href;
    const click=selector=>page.locator(selector).click();
    const read=selector=>page.locator(selector).innerText();
    const preset=id=>click('[data-case="'+id+'"]');
    for(const file of ['index.html','study/index.html','study/machine-learning/index.html','study/machine-learning/gpr/index.html']){
      await page.goto(pathToFileURL(resolve(__dirname,'..',file)).href);
      assert.equal(await page.locator('a[href$="truth.html"]').first().evaluate(el=>el.href),url);
    }
    await page.goto(url+'#alias');
    assert.match(await read('#report'),/2\.121/);
    await click('#action');
    assert.match(await read('#pinInfo'),/2\.121 → 1\.373/);
    await click('#unpin');
    await click('#pin');
    assert.ok(await page.isVisible('#unpin') && await page.isVisible('#pastKey'));
    await click('#zero');
    assert.equal(await page.locator('#contribution tr').count(),0);
    assert.match(await read('#report'),/0点/);
    await click('#next');
    await click('#all');
    await click('#back');
    assert.equal(await read('#size'),'16 / 17');
    await click('#reset');
    assert.equal(await read('#size'),'5 / 17');
    await click('#addHere');
    assert.equal(await read('#size'),'6 / 18');
    await page.selectOption('#design','left');
    assert.equal(await read('#size'),'6 / 17');
    await click('#levels [data-level="2"]');
    const detail=await read('#readingDetail');
    await click('#reroll');
    assert.notEqual(await read('#readingDetail'),detail);
    await click('#seedReset');
    assert.equal(await read('#readingDetail'),detail);

    await page.goto(url+'#hidden');
    await page.waitForSelector('#pairStory');
    assert.match(await read('#question'),/ヒーター/);
    assert.match(await read('#room'),/18\.50/);
    const predictions=()=>page.locator('#pairRows td:last-child').allTextContents();
    const measured=()=>page.locator('#observations td:last-child').allTextContents();
    assert.deepEqual(await predictions(),['＋0.15','＋0.15']);
    assert.deepEqual(await page.locator('#pairRows td:nth-child(3)').allTextContents(),['−1.50','＋1.80']);
    assert.equal(await page.locator('#observations .masked').count(),2);
    const original=await measured();
    assert.match(await read('#floorText'),/1\.604/);
    const hollow='#mainPlot circle[stroke="#bf5519"]';
    assert.equal(await page.locator(hollow).count(),9);
    await click('#showOther');
    assert.equal(await page.locator(hollow).count(),0);
    await click('#showOther');
    const input=await read('#readout div:nth-child(2)');
    await click('[data-side="1"]');
    assert.match(await read('#room'),/21\.80/);
    assert.deepEqual(await measured(),original);
    assert.equal(await read('#readout div:nth-child(2)'),input);
    await click('[data-side="-1"]');
    assert.equal(await read('#readout div:nth-child(2)'),input);
    await click('#action');
    assert.match(await read('#pinInfo'),/1\.604 → 0\.078/);
    assert.deepEqual(await predictions(),['−1.42','＋1.73']);
    assert.deepEqual(await measured(),original);
    assert.equal(await page.locator('#observations .masked').count(),0);
    assert.match(await read('#pairDistance'),/距離は 2/);
    await click('#action');
    await click('#addHere');
    assert.match(await read('#pairCount'),/20 行/);
    assert.deepEqual(await measured(),['−1.50','＋1.80']);
    await click('#action');
    assert.match(await read('#pairCount'),/20 行/);
    assert.deepEqual(await measured(),['−1.50','＋1.80']);
    await click('#showTruth');
    assert.doesNotMatch(await read('#pairRows'),/−1\.50/);
    await page.locator('#dial').press('Home');
    assert.equal(await read('#cursorVal'),'0.00');
    await page.locator('#probe').press('End');
    assert.equal(await read('#dialVal'),'10');
    await click('#zero');
    assert.ok(!await page.isVisible('#trainingPair'));
    assert.deepEqual(await predictions(),['0.00','0.00']);
    await click('#reset');
    await click('#readWhy');
    assert.ok(await page.isVisible('#pairGuide p'));
    await click('#keepPair');
    assert.equal(await read('#dialVal'),'5.75');
    await click('#pairGuide a');
    await click('[data-panel="law"]');
    await page.locator('#offset').press('End');
    assert.ok(!await page.isVisible('#heater'));
    assert.doesNotMatch(await read('#room'),/20℃/);
    await click('#two');
    assert.ok(!await page.isVisible('#pairStory'));
    assert.ok(!await page.isVisible('#slopeHint'));
    await click('#reset');
    await click('#action');
    await page.selectOption('#inputs','none');
    await page.selectOption('#assumed','0');
    assert.ok(await page.isVisible('#allowNoise'));
    assert.equal(await page.locator('#sumPlot svg').count(),0);
    await click('#allowNoise');
    assert.match(await read('#report'),/同じ予測/);
    await click('#auto');
    assert.match(await read('#scores'),/決められない/);
    await page.selectOption('#inputs','AB');
    assert.match(await read('#scores'),/★/);
    await click('#contribution [data-row="2"]');
    assert.match(await read('#sumText'),/第3項/);
    await click('#simple');
    assert.equal(await page.locator('#contribution tbody tr').count(),1);
    await page.locator('#probe').press('Home');
    assert.equal(await read('#cursorVal'),'0.00');
    await preset('mix');
    assert.ok(!await page.isVisible('#pairData'));
    assert.ok(!await page.isVisible('#slopeHint'));
    await page.locator('#wave').press('End');
    assert.match(await read('#truthFormula'),/3sin/);
    await click('#two');
    await page.locator('#offset').press('End');
    await page.locator('#cross').press('Home');
    assert.match(await read('#truthFormula'),/3uB/);
    await click('#set3');
    const [download]=await Promise.all([page.waitForEvent('download'),click('#export')]);
    const csv=fs.readFileSync(await download.path(),'utf8').trim().split(/\r?\n/);
    assert.equal(csv.length,1+4*218);
    assert.ok(csv.every(row=>row.split(',').length===23));
    assert.equal(csv.at(-1).split(',')[2],'test');
    await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
    for(const width of [320,390,768,1360]) {
      await page.setViewportSize({width,height:850});
      for(const id of Object.keys(E.presets)) {
        await preset(id);
        await click('#action');
        if(id==='hidden'){
          await click('[data-side="1"]');
          await click('[data-zoom="mainPlot"]');
          assert.equal(await page.locator('#zoomResults .pairTable tbody tr').count(),2);
          await page.keyboard.press('Escape');
        }
        assert.ok(await page.isVisible('#mainPlot svg'));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' '+width);
        assert.ok(!await page.locator('path[d*="NaN"]').count());
      }
      for(const src of ['mainPlot','sumPlot']){
        await click('[data-zoom="'+src+'"]');
        assert.ok(await page.isVisible('#zoomPlot svg'));
        assert.match(await read('#zoomSettings'),/学習 10 行/);
        assert.ok(await page.evaluate(()=>{
          const ids=[...document.querySelectorAll('[id]')].map(el=>el.id);
          return new Set(ids).size===ids.length;
        }));
        await page.keyboard.press('Escape');
      }
    }
    await page.emulateMedia({media:'print'});
    assert.ok(await page.isVisible('#mainPlot svg'));
    assert.ok(await page.isVisible('#set0'));
    assert.deepEqual(errors,[]);
    const plain=await browser.newPage({javaScriptEnabled:false});
    await plain.goto(url);
    assert.ok(!await plain.isVisible('#work'));
    assert.ok(await plain.isVisible('#guide summary'));
    assert.ok(await plain.isVisible('noscript p'));
    await plain.click('#pairGuide summary');
    assert.match(await plain.locator('#pairGuide').innerText(),/21\.80℃/);
  } finally {
    await browser.close();
  }
}
checkModel();
checkBrowser().then(()=>console.log('PASS GPR truth: paired datasets, prior, kernel summation, omitted inputs, RMSE, noise, CSV, presets, zoom, 4 sizes, print and no-JS'))
  .catch(err=>{console.error(err);process.exitCode=1;});
