const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    for (const legacy of [false,true]) {
      const page = await browser.newPage({
        viewport:legacy ? {width:768,height:1024} : {width:1024,height:660},
        isMobile:true,hasTouch:true
      });
      const errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      if (legacy) await page.addInitScript(()=>{
        window.PointerEvent=undefined;
        window.ResizeObserver=undefined;
        HTMLDialogElement.prototype.showModal=undefined;
        Element.prototype.replaceChildren=undefined;
      });
      const base = process.env.PUBLIC_BASE || pathToFileURL(path.join(__dirname,'..')+'/').href;
      await page.goto(base+(legacy?'study/programming/':'')+'index.html');
      await page.locator('a[href$="para-para-sketch/index.html"]').first().tap();
      await page.waitForSelector('.frame.on');
      assert.equal(await page.locator('#strip .frame:not(#plusFrame)').count(),10);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.tap('#new');
      await page.locator('#strip .frame:nth-child(3)').waitFor({state:'detached'});
      const area=await page.locator('#screen').boundingBox();
      assert(area.width>450 && area.height>270);
      const cdp=await page.context().newCDPSession(page);
      for(const [type,offset] of [['touchStart',0],['touchMove',40],['touchMove',80],['touchEnd',80]]){
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:area.x+80+offset,y:area.y+80}]});
      }
      const alpha=()=>page.evaluate(()=>cur().getContext('2d').getImageData(0,0,960,600).data.some(x=>x));
      assert(await alpha(),'drawing with a finger');
      await page.locator('#undo:enabled').waitFor();
      await page.tap('#blank');
      await page.locator('#strip .frame.on:nth-child(2)').waitFor();
      assert(!await alpha(),'onion skin is separate');
      await page.tap('#play');
      await page.locator('#play').filter({hasText:'停止'}).waitFor();
      assert(await page.evaluate(()=>playing));
      await page.tap('#play');
      await page.tap('#help');
      await page.tap('#guide button');
      await page.tap('#new');
      await page.tap('#replace [value="cancel"]');
      assert.equal(await page.locator('#strip .frame:not(#plusFrame)').count(),2);
      if(legacy){
        await page.tap('#save');
        await page.locator('#toast').filter({hasText:'作品棚に保存'}).waitFor();
        await page.tap('#new');
        await page.locator('#strip .frame:nth-child(3)').waitFor({state:'detached'});
        await page.tap('#open');
        await page.locator('#albumList .entry button').first().tap();
        await page.locator('#strip .frame:nth-child(3)').waitFor();
      }
      await page.tap('#gif');
      await page.locator('#preview[open] img').waitFor();
      await page.tap('#preview button');
      assert.deepEqual(errors,[]);
      await page.close();
    }
    // Force the unsupported-script path. The independent classic script must redirect.
    const light=await browser.newPage({viewport:{width:768,height:940},isMobile:true,hasTouch:true});
    await light.addInitScript(()=>{ window.WeakMap=undefined; });
    await light.goto(pathToFileURL(path.join(__dirname,'../study/programming/para-para-sketch/index.html')).href).catch(e=>{
      if (!String(e).includes('ERR_ABORTED')) throw e;
    });
    await light.waitForURL(/lite\.html$/);
    await light.tap('#paper');
    await light.locator('#undo:enabled').waitFor();
    await light.tap('#copy');
    await light.locator('#film button:nth-child(2)').waitFor();
    await light.tap('#save');
    await light.reload();
    await light.locator('#film button:nth-child(2)').waitFor();
    await light.tap('#play');
    await light.locator('#play').filter({hasText:'停止'}).waitFor();
    await light.close();
    console.log('PASS ParaParaSketch: both entries, touch and legacy input, onion skin, playback, dialogs.');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
