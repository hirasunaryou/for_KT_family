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
  console.log('Loss landscape interaction and responsive layout checks passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
