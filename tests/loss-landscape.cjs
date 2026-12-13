const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const url=pathToFileURL(path.join(root,'study/machine-learning/loss-landscape/index.html')).href;
const errors=[];
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  fs.mkdirSync(path.join(root,'test-results'),{recursive:true});
  const snap=async name=>page.screenshot({path:path.join(root,'test-results','landscape-'+name+'.png')});
  await page.goto(new URL('../index.html',url).href);
  await page.locator('a[href="loss-landscape/index.html"]').first().click();
  await page.waitForURL(url);
  const read=id=>page.locator('#'+id).innerText();
  const set=async(id,v)=>page.locator('#'+id).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))},v);
  for(const w of [1366,768,390,320]){
   await page.setViewportSize({width:w,height:850});
   for(let i=0;i<9;i++){
    await set('count',i);
    assert.equal(await read('state'),i?'鞍点':'局所最小点');
    assert.equal(await read('minloss'),i?'0':'約 0.1103');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow at '+w+' stage '+i);
    if(i<4&&(w===1366||w===390))await snap(w+'-'+i);
   }
   assert.match(await read('shape'),/999,998/);
   await page.click('#next');
   assert.equal(await read('state'),'局所最小点')
  }
  await page.setViewportSize({width:1366,height:900});
  await page.click('a[href="#descent"]');
  await snap('descent');
  await page.click('[data-start="a"]');
  await set('step',150);
  assert.match(await read('progress'),/0\.97215/);
  await page.click('[data-start="near"]');
  await set('step',150);
  assert.match(await read('progress'),/損失 0\.00000/);
  await page.click('#bowl');
  await set('step',150);
  assert.match(await read('progress'),/0\.97215/);
  await page.click('#free');
  await page.check('#lock');await set('step',150);
  assert.match(await read('progress'),/0\.97215/);
  await page.uncheck('#lock');await page.click('#rewind');
  await page.click('#forward');assert.equal(await page.inputValue('#step'),'1');
  await page.click('#back');assert.equal(await page.inputValue('#step'),'0');
  await page.click('#go');
  await page.waitForFunction(()=>Number(document.querySelector('#step').value)>1);
  await page.click('#go');await page.click('#rewind');
  await page.click('[data-deg="90"]');assert.match(await read('sliceDesc'),/−?1\.653/);
  await page.click('[data-deg="0"]');assert.match(await read('sliceDesc'),/4\.042/);
  await set('pct',500);assert.equal(await read('dir'),'0.5625');
  await set('pct',0);assert.equal(await read('dir'),'0.0000');
  await set('width',7);await page.selectOption('#seed','19');
  assert.match(await read('rDesc'),/幅 16・seed 19/);
  assert.match(await read('rDesc'),/321 方向/);
  assert.equal(await page.locator('#tbody tr').count(),8);
  await page.click('[data-lat="100"]');
  assert.match(await read('budget'),/1点/);
  assert.match(await read('leftover'),/0\.000/);
  await set('latitude',-100);
  assert.match(await read('budget'),/1点/);
  await page.click('[data-lat="0"]');
  assert.match(await read('budget'),/0\.866/);
  await page.click('[data-update="1"]');
  assert.match(await read('read1'),/0\.316/);
  assert.equal(await read('read1'),await read('read2'));
  await page.click('[data-update="40"]');
  assert.match(await read('read0'),/-0\.766/);
  assert.match(await read('read1'),/0\.713/);
  assert.match(await read('read2'),/0\.940/);
  assert.match(await read('raceNote'),/往復中/);
  for(const name of ['rates','samples','sphereLab']){
   await page.click('aside a[href="#'+name+'"]');
   await snap(name);
  }
  await page.click('[data-update="12"]');
  await page.click('#changeHere');
  assert.equal(await page.inputValue('#changeAt'),'12');
  assert.equal(await read('read1'),await read('read2'));
  await page.click('#raceNext');
  assert.notEqual(await read('read1'),await read('read2'));
  await page.click('#rateInit');
  await page.click('#runRace');
  await page.waitForFunction(()=>Number(document.querySelector('#raceTime').value)>0);
  await page.click('#runRace');
  await page.click('#sendRates');
  assert.equal(await page.inputValue('#rate'),'30');
  assert.equal(await page.inputValue('#tailStep'),'16');
  assert(await page.isChecked('#useTail'));
  await set('step',15);
  assert.match(await read('nextEta'),/0\.30/);
  await page.click('#forward');
  assert.match(await read('nextEta'),/0\.06/);
  await page.uncheck('#useTail');
  await set('step',20);const beforeSwitch=await read('progress');
  await page.click('#switchNow');
  assert.equal(await read('progress'),beforeSwitch);
  assert.equal(await page.inputValue('#tailStep'),'20');
  await set('step',150);assert(!/範囲外/.test(await read('progress')));
  for(const [n,form] of [[2,'球面'],[3,'円周'],[4,'2点'],[5,'1点 B']]){
   await page.click('#sampleCases [data-n="'+n+'"]');
   assert((await read('rules')).includes(form))
  }
  assert.match(await read('arrivals'),/22 \/ 36 点.*14 \/ 36 点/);
  await page.check('#duplicate');
  assert.match(await read('rules'),/球面/);
  await page.uncheck('#duplicate');
  await set('weightNum',64);await set('sampleNum',2);
  assert.match(await read('rules'),/62次元/);
  await page.click('#simZero');await page.click('#simStart');
  await page.waitForFunction(()=>Number(document.querySelector('#simTime').value)>1);
  await page.click('#simStart');await page.click('#simEnd');
  assert.match(await read('arrivals'),/36 \/ 36/);
  for(const n of [7,25,49,13]){
   await page.click('#trainSizes [data-size="'+n+'"]');
   const desc=await read('rDesc');
   assert(desc.includes('幅 16・seed 19・訓練 '+n+'点'));
   assert(desc.includes('確認用96点'));
   assert.equal(await page.locator('#tbody tr').count(),8);
  }
  await page.setViewportSize({width:390,height:844});
  for(const name of ['rates','samples']){
   await page.locator('#'+name).screenshot({path:path.join(root,'test-results','landscape-'+name+'-mobile.png')})
  }
  await page.setViewportSize({width:1366,height:900});
  assert.deepEqual(errors,[]);
  const openCount=()=>page.locator('main details[open]').count();
  assert.equal(await openCount(),0);
  await page.locator('main summary').first().click();
  assert.equal(await openCount(),1);
  await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
  assert.equal(await openCount(),await page.locator('main details').count());
  await page.emulateMedia({media:'print'});
  assert(await page.locator('#tbody').isVisible());
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.equal(await openCount(),1);
  const noJS=await browser.newPage({javaScriptEnabled:false});
  await noJS.goto(url);assert.match(await noJS.innerText('body'),/最適解は2点/);
  assert.equal(await noJS.locator('#tbody tr').count(),8);
  const special=new URL('amari.html',url).href;
  await page.locator('a[href="amari.html"]').first().click();
  await page.waitForURL(special);
  assert(await page.locator('a[href="https://www.youtube.com/watch?v=eIeeFVaAxaM&t=1952s"]').count()>=1);
  assert.equal(await read('scoreA'),'0.64');
  assert.equal(await read('zeroF'),'0 / 201');
  await snap('amari');
  await page.click('[data-k="20"]');
  assert.equal(await read('zeroF'),'1 / 201');
  assert.equal(await read('bF'),'0.00');
  await page.click('#budgetMinus');assert.equal(await read('bF'),'0.01');
  await page.click('[data-k="100"]');
  assert.equal(await read('zeroF'),'103 / 201');
  assert.match(await read('calcF'),/残り 0[.]38/);
  await page.locator('#floorLab').screenshot({path:path.join(root,'test-results','landscape-amari-floor.png')});
  await page.click('[data-k="155"]');assert.equal(await read('zeroF'),'201 / 201');
  await set('budget',84);
  assert.equal(await read('zeroF'),'74 / 201');
  await page.click('[data-d="3"]');
  for(const pt of 'ABC')assert.equal(await read('score'+pt),'0.00');
  assert.match(await read('depthNote'),/高さ 1/);
  await page.click('#depthTimePlus');
  assert.equal(await read('ridge'),'0.9801');
  await page.click('#depthTimeMinus');
  assert.equal(await read('depthPos'),'200 / 300');
  for(const [pct,loss] of [[0,'1.00'],[25,'0.5625'],[50,'0.25'],[75,'0.0625'],[100,'0.00']]){
   await page.click('[data-frame="'+pct+'"]');
   assert.equal(await read('ridge'),loss);
  }
  await set('depthTime',299);assert.equal(await read('ridge'),'0.0001');
  await page.selectOption('#depthTimeSpeed','.25');
  await page.click('#lastHill');
  await page.waitForFunction(()=>Number(document.querySelector('#depthTime').value)>200);
  await page.click('#playDepth');
  const paused=Number(await page.inputValue('#depthTime'));
  assert(paused>200&&paused<300);
  await page.click('#depthTimePlus');assert.equal(Number(await page.inputValue('#depthTime')),paused+1);
  await set('depthTime',250);
  await page.locator('#hillLab').screenshot({path:path.join(root,'test-results','landscape-amari-hill.png')});
  await page.click('[data-d="4"]');
  assert.match(await read('depthTitle'),/つながる/);
  await set('route',-50);
  assert.match(await read('straight'),/1[.]000/);
  assert.match(await read('curved'),/損失 0[.]000/);
  await set('follow',50);assert.match(await read('curved'),/損失 0[.]2500/);
  await page.click('#routePlus');assert.equal(await read('where'),'-0.499');
  await page.click('#followPlus');assert.equal(await read('followPct'),'51%');
  await page.click('[data-x="100"]');
  assert.match(await read('straight'),/損失 0[.]000/);
  await page.click('aside a[href="#near"]');
  for(const [p,rms,count] of [[4,'1.404',0],[64,'0.352',22],[1024,'0.088',100]]){
   await page.click('[data-p="'+p+'"]');
   assert.equal(await read('rms'),rms);
   assert.equal(await read('inRange'),count+' / 100');
   assert.equal(await read('freeDims'),String(p-4));
  }
  await snap('amari-near');
  await page.click('[data-p="4"]');await page.click('#powerPlus');
  assert.equal(await read('rms'),'1.266');
  assert.equal(await read('freeDims'),'1');
  await page.click('#observationsMinus');assert.equal(await read('freeDims'),'2');
  await page.click('#travelPlus');assert.equal(await read('pct'),'0.1%');
  await page.click('[data-p="1024"]');
  await page.check('#outlier');assert.match(await read('special'),/集計には含めません/);
  await set('travel',100);
  assert.match(await read('nowLoss'),/0[.]000000$/);
  await set('observations',1024);
  assert.equal(await read('freeDims'),'0');
  assert.match(await read('holdout'),/未使用の問題はありません/);
  await page.click('#pairPreset');
  await set('mix',0);
  const firstAnswer=await read('holdout');
  for(const share of [17,50,81,100]){
   await set('mix',share);
   assert.match(await read('maxErr'),/0（丸め誤差/);
   assert.notEqual(await read('holdout'),firstAnswer);
  }
  await set('share',80);
  assert.equal(await read('formula'),'0.80 g(t) + 0.20 g(t) = g(t)');
  await page.click('#splitPlay');
  await set('share',100);
  assert(await page.isDisabled('#sharePlus'));
  assert.match(await read('splitPlay'),/分担を変える/);
  await set('share',80);
  assert(await page.isEnabled('#sharePlus'));
  await page.click('#sharePlus');
  assert.equal(await read('formula'),'0.801 g(t) + 0.199 g(t) = g(t)');
  await page.click('#mixMinus');assert.equal(await read('ratio'),'99.9%');
  assert.equal(await read('probeY'),'0.7531');
  await page.click('[data-probe="100"]');
  assert.equal(await read('probeY'),'0.9769');
  assert.equal(await read('probeW'),'0.09800 動かす');
  await page.locator('#probePanel').screenshot({path:path.join(root,'test-results','landscape-amari-probe.png')});
  assert.equal(await read('gapN'),'0.00205');
  assert.match(await read('readSingle'),/0[.]16588/);
  await page.locator('#comparePanel').screenshot({path:path.join(root,'test-results','landscape-amari-compare.png')});
  await page.click('#exampleN');
  assert.equal(await read('oneN'),'0.22275');
  assert.equal(await read('distN'),'0.99615');
  assert.equal(await read('kernelN'),'0.90627');
  assert.equal(await read('gapN'),'0.00000056');
  await page.click('#peakN');
  assert.equal(await read('epochN'),'6 / 60');
  assert.equal(await read('gapN'),'0.01059');
  assert.match(await read('axisN'),/絶対値/);
  await page.click('[data-view="loss"]');assert.match(await read('axisN'),/損失/);
  await page.click('#guideN');assert.equal(await read('epochN'),'5 / 60');
  await page.click('[data-m="1"]');await set('learn',12);
  assert.equal(await read('oneN'),'1.04319');
  assert.equal(await read('gapN'),'0.18729');
  await page.click('[data-m="1024"]');
  assert.equal(await read('oneN'),'0.03021');
  assert.equal(await read('gapN'),'0.00008');
  await page.click('#learnMinus');assert.equal(await read('epochN'),'11 / 60');
  await page.click('#zeroN');assert.equal(await read('outN'),'0.00000');
  await page.click('#learnPlus');assert.equal(await read('epochN'),'1 / 60');
  await page.click('[data-m="4"]');await set('learn',12);
  await page.click('aside a[href="#ntk"]');await snap('amari-ntk');
  await page.click('#playBridge');
  await page.waitForFunction(()=>Number(document.querySelector('#route').value)<0);
  await page.click('#playBridge');
  await page.click('aside a[href="#valleys"]');
  for(const width of [1366,768,390,320]){
   await page.setViewportSize({width,height:844});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'amari overflow at '+width);
   if(width===390){
    await snap('amari-mobile');
    await page.locator('#hillLab').screenshot({path:path.join(root,'test-results','landscape-amari-hill-mobile.png')});
    await page.locator('#floorLab').screenshot({path:path.join(root,'test-results','landscape-amari-floor-mobile.png')});
    await page.locator('#comparePanel').screenshot({path:path.join(root,'test-results','landscape-amari-ntk-mobile.png')});
   }
  }
  await noJS.goto(special);assert.match(await noJS.innerText('body'),/最初の傾き|初めの傾き/);
assert.match(await noJS.innerText('body'),/初期値は独立/);
  assert.deepEqual(errors,[]);
  console.log('Loss landscape interaction and responsive layout checks passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
