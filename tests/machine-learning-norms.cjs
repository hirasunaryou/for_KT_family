const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const file='study/machine-learning/norms/index.html';
const full=path.join(root,file);
const html=fs.readFileSync(full,'utf8');
assert.match(html,/データはすべて架空の例です/,'Lesson should clearly identify illustrative sample data');
assert.equal((html.match(/<canvas\b/g)||[]).length,5,'Five interactive canvas labs');
assert.equal((html.match(/class="norm-exp"/g)||[]).length,6,'Five labs plus summary');
for(const p of ['index.html','study/index.html']){
  assert(fs.readFileSync(path.join(root,p),'utf8').includes('machine-learning'),'Missing navigation: '+p);
}
assert.match(fs.readFileSync(path.join(root,'study/machine-learning/index.html'),'utf8'),/href="norms\/index\.html"/,'Machine learning index must link the norms lesson');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const width of [360,390,1024]){
   await page.setViewportSize({width,height:850});
   await page.goto(pathToFileURL(full).href);
   assert(await page.locator('h1').innerText().then(s=>s.includes('L1・L2・L∞')));
   assert.equal(await page.locator('#n1').innerText(),'7.00');
   assert.equal(await page.locator('#n2').innerText(),'5.00');
   assert.equal(await page.locator('#ni').innerText(),'4.00');
   await page.locator('[data-preset="0,5"]').click();
   assert.equal(await page.locator('#n1').innerText(),'5.00');
   assert.equal(await page.locator('#n2').innerText(),'5.00');
   assert.equal(await page.locator('#ni').innerText(),'5.00');
   await page.locator('[data-preset="-3,4"]').click();
   assert.equal(await page.locator('#n1').innerText(),'7.00');
   assert.equal(await page.locator('#n2').innerText(),'5.00');
   assert.equal(await page.locator('#ni').innerText(),'4.00');
   await page.locator('[data-unit="2"]').click();
   assert.match(await page.locator('#shapeResult').innerText(),/x²\+y²=1/);
   await page.locator('[data-unit="i"]').click();
   assert.match(await page.locator('#shapeResult').innerText(),/正方形/);
   async function range(id,v){await page.locator('#'+id).evaluate((el,val)=>{el.value=String(val);el.dispatchEvent(new Event('input',{bubbles:true}))},v)}
   const tableRows=page.locator('#observationRows tr');
   assert.equal(await tableRows.count(),7,'All observations are visible');
   assert.deepEqual(await page.locator('input[data-observation]').evaluateAll(xs=>xs.map(x=>x.value)),['10.0','10.0','10.0','10.0','10.0','10.0','40.0']);
   assert.equal(await page.locator('#dataSumAbs').innerText(),'30.0');
   assert.equal(await page.locator('#dataSumSq').innerText(),'900.0');
   await range('outlier',60);
   assert.equal(await page.locator('#median').innerText(),'10.00');
   assert.equal(await page.locator('#mean').innerText(),'17.14');
   assert.equal(await page.locator('#midrange').innerText(),'35.00');
   assert.deepEqual(await page.locator('input[data-observation]').evaluateAll(xs=>xs.map(x=>x.value)),['10.0','10.0','10.0','10.0','10.0','10.0','60.0']);
   assert.equal(await page.locator('#observationRows tr:last-child td:nth-child(3)').innerText(),'50.0');
   assert.equal(await page.locator('#observationRows tr:last-child td:nth-child(5)').innerText(),'2500.0');
   assert.equal(await page.locator('#dataL1').innerText(),'50.0');
   assert.equal(await page.locator('#dataL2sq').innerText(),'2500.0');
   assert.equal(await page.locator('#dataLinf').innerText(),'50.0');
   await page.locator('[data-loss="i"]').click();
   await range('guess',35);
   assert.match(await page.locator('#outResult').innerText(),/損失 25.00/);
   assert.equal(await page.locator('#dataCaption').innerText(),'現在の予測値 c = 35.0 分。表の誤差はこの予測値から計算しています。');
   assert.equal(await page.locator('#observationRows tr:first-child td:nth-child(3)').innerText(),'-25.0');
   assert.equal(await page.locator('#observationRows tr:last-child td:nth-child(3)').innerText(),'25.0');
   assert.equal(await page.locator('#dataL1').innerText(),'175.0');
   assert.equal(await page.locator('#dataL2sq').innerText(),'4375.0');
   assert.equal(await page.locator('#dataLinf').innerText(),'25.0');
   // Modify any measurement and verify statistics, loss curve readout and seventh-row slider sync.
   const first=page.locator('input[data-observation="0"]');
   const seventh=page.locator('input[data-observation="6"]');
   await first.fill('20.5');
   assert.equal(await page.locator('#mean').innerText(),'18.64');
   assert.equal(await page.locator('#dataL1').innerText(),'164.5');
   assert.equal(await page.locator('#dataL2sq').innerText(),'3960.3');
   assert.equal(await page.locator('#dataLinf').innerText(),'25.0');
   assert.match(await page.locator('#outInsight').innerText(),/20.5/);
   await first.fill('65');
   assert.equal(await first.getAttribute('aria-invalid'),'true');
   assert.equal(await page.locator('#mean').innerText(),'18.64');
   await page.locator('#exp3-title').click();
   assert.equal(await first.inputValue(),'20.5');
   await seventh.fill('50.5');
   assert.equal(await page.locator('#outlier').inputValue(),'50.5');
   assert.equal(await page.locator('#observationRows tr:last-child td:nth-child(3)').innerText(),'15.5');
   await page.locator('[data-observation-scenario="two"]').click();
   assert.deepEqual(await page.locator('input[data-observation]').evaluateAll(xs=>xs.map(x=>Number(x.value))),[10,10,10,10,10,40,60]);
   assert.equal(await page.locator('#mean').innerText(),'21.43');
   await page.locator('[data-observation-scenario="majority"]').click();
   assert.equal(await page.locator('#median').innerText(),'40.00');
   assert.equal(await page.locator('#mean').innerText(),'27.14');
   assert.equal(await page.locator('#midrange').innerText(),'25.00');
   await page.locator('[data-observation-scenario="spread"]').click();
   assert.equal(await page.locator('#median').innerText(),'20.00');
   assert.equal(await page.locator('#mean').innerText(),'20.00');
   assert.equal(await page.locator('#midrange').innerText(),'20.00');
   await page.locator('[data-observation-scenario="one"]').click();
   assert.equal(await page.locator('#median').innerText(),'10.00');
   assert.equal(await page.locator('#dataLinf').innerText(),'25.0');
   await page.locator('#resetObservations').click();
   assert.deepEqual(await page.locator('input[data-observation]').evaluateAll(xs=>xs.map(x=>Number(x.value))),[10,10,10,10,10,10,40]);
   assert.equal(await page.locator('#guess').inputValue(),'10');
   assert.equal(await page.locator('#outlier').inputValue(),'40');
   assert.equal(await page.locator('#mean').innerText(),'14.29');
   assert.equal(await page.locator('#dataL2sq').innerText(),'900.0');
   await range('signal1',6);await range('signal2',8);
   assert.equal(await page.locator('#eng1').innerText(),'14.00');
   assert.equal(await page.locator('#eng2').innerText(),'10.00');
   assert.equal(await page.locator('#engsq').innerText(),'100.00');
   for(const mode of ['1','2','i']){
    await page.locator('[data-conv="'+mode+'"]').click();
    for(const t of [0,.25,.5,.75,1]){
     await range('blend',t);
     const text=await page.locator('#convResult').innerText();
     const m=text.match(/実際のノルム ([\d.]+) ≤ 端点の値の直線補間 ([\d.]+)/);
     assert(m,text);assert(Number(m[1])<=Number(m[2])+0.002,text);
    }
   }
   const details=page.locator('.norm-advanced');
   assert.equal(await details.count(),6);
   await page.locator('#toggleAdvanced').click();
   assert.equal(await page.locator('.norm-advanced[open]').count(),6);
   await page.locator('#toggleAdvanced').click();
   assert.equal(await page.locator('.norm-advanced[open]').count(),0);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow at '+width);
  }
  const nojs=await browser.newPage({javaScriptEnabled:false});
  await nojs.goto(pathToFileURL(full).href);
  assert(await nojs.locator('#summary').isVisible());
  assert(await nojs.locator('.site-return-nav').isVisible());
  assert.equal(await nojs.locator('#observationRows tr').count(),7);
  assert.equal(await nojs.locator('input[data-observation="6"]').inputValue(),'40.0');
  await nojs.close();
  assert.deepEqual(errors,[]);
  console.log('PASS machine-learning norms: general examples, 5 experiments, numerical checks, 3 screen widths, convexity, accessible links and no-JS content');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
