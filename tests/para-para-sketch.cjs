const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

async function checkBounce(page,selector) {
  const total=await page.locator(selector).count();
  await page.tap('#physicsBtn');
  assert(await page.evaluate(()=>document.querySelector('#bounce').scrollWidth<=innerWidth+1));
  await page.tap('#bMoon');
  assert.equal(await page.inputValue('#bGravity'),'15');
  await page.tap('#bCourt');
  await page.waitForFunction(()=>document.getElementById('bStats').textContent.includes('4 個'));
  await page.tap('#bBurst');
  await page.waitForFunction(()=>document.getElementById('bStats').textContent.includes('14 個'));
  await page.tap('#bPeak');
  await page.tap('#bPrev');
  assert.equal(await page.innerText('#bLive'),'巻き戻し');
  const prev=Number(await page.inputValue('#bSeek'));
  await page.tap('#bNext');
  assert.equal(Number(await page.inputValue('#bSeek')),prev+1);
  await page.tap('#bAdd');
  assert.equal(await page.locator(selector).count(),total+8);
  await page.tap('#undo');
  assert.equal(await page.locator(selector).count(),total);
  await page.tap('#physicsBtn');
  await page.tap('#bReset');
  assert(await page.isDisabled('#bPeak'));
  assert.match(await page.innerText('#bStats'),/3 個.*0 回/);
  await page.tap('#bBack');
}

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
      // Playback scripts leave frame canvases alone. Test a 12-frame cut with a 10-frame loop.
      assert.deepEqual(await page.evaluate(()=>{
        const p=safePlan({on:true,loop:false,rows:[
          {kind:'range',from:1,to:10,times:3},{kind:'all',times:1}]});
        const result=sequence(p,12).map(v=>v.n+1);
        p.skip=2;p.rows[0].from=10;p.rows[0].to=1;
        return [result,sequence(p,12).map(v=>v.n+1)];
      }),[[...Array.from({length:30},(_,i)=>i%10+1),...Array.from({length:12},(_,i)=>i+1)],
        [10,7,4,1,10,7,4,1,10,7,4,1,1,4,7,10,12]]);
      await page.tap('#historyBtn');
      assert.equal(await page.locator('.logCard').count(),6);
      await page.tap('#dismiss');
      await page.tap('#blocksBtn');
      await page.tap('#example');
      await page.locator('#totalTime').filter({hasText:'40枚'}).waitFor();
      await page.tap('#tickOne');
      assert.match(await page.innerText('#watchText'),/2コマ目/);
      await page.tap('#dismiss');
      assert.equal(await page.evaluate(()=>plan.on),false);
      await page.tap('#gameBtn');
      const velocity=page.locator('[data-command="control"] input');
      for (const value of ['15','10']) {
        await velocity.fill(value);await velocity.blur();
        await page.tap('#gStep');await page.tap('#gKeys [data-key="right"]');await page.tap('#gStep');
        assert.equal((await page.innerText('#gXY')).split('　')[0],'x '+value);
        await page.tap('#gReset');
      }
      await page.tap('#gStep');
      assert.match(await page.getAttribute('#gStage','aria-label'),/1コマ目/);
      await page.tap('#gKeys [data-key="right"]');
      await page.tap('#gStep');
      assert.match(await page.innerText('#gXY'),/x 10　/);
      await page.tap('#gBooks');
      await page.tap('[data-sample="1"]');
      await page.tap('#gStep');
      assert.match(await page.getAttribute('#gStage','aria-label'),/分身 1/);
      await page.tap('#gReset');
      await page.tap('#gLook');await page.tap('#gFrames');
      assert.equal(await page.locator('[data-command="costume"]').count(),1);
      assert.match(await page.innerText('#gSaved'),/保存済み/);
      await page.tap('#gBack');
      assert.equal(await page.evaluate(()=>frames.length),10);
      await page.tap('#new');
      await page.locator('#strip .frame:nth-child(3)').waitFor({state:'detached'});
      const area=await page.locator('#screen').boundingBox();
      assert(area.width>450 && area.height>270);
      // Measure inside the line, independently of the editor's fill threshold.
      const inkTest=await page.evaluate(()=>{
        const c=paper(),g=c.getContext('2d');
        g.strokeStyle='#25344c';g.lineWidth=14;g.lineJoin=g.lineCap='round';
        g.beginPath();g.moveTo(505,122);
        g.bezierCurveTo(410,67,279,150,272,295);
        g.bezierCurveTo(262,390,320,502,471,505);
        g.bezierCurveTo(635,510,691,408,681,295);
        g.bezierCurveTo(669,190,600,75,464,108);g.stroke();
        const before=g.getImageData(0,0,W,H),src=before.data;
        const outside=new Uint8Array(W*H),q=[0];outside[0]=1;
        for(let i=0;i<q.length;i++){
          const j=q[i];
          for(const k of [j-1,j+1,j-W,j+W]){
            if(k<0||k>=W*H||outside[k]||src[k*4+3]===255)continue;
            outside[k]=1;q.push(k);
          }
        }
        let holes=0,leaks=0,damaged=0;
        function compare(){
          const a=g.getImageData(0,0,W,H).data;
          for(let j=0;j<outside.length;j++){
            const i=j*4;
            if(!outside[j]&&a[i+3]!==255)holes++;
            if(outside[j]&&a[i+3]!==src[i+3])leaks++;
            if(src[i+3]===255&&(a[i]!==src[i]||a[i+1]!==src[i+1]||a[i+2]!==src[i+2]))damaged++;
          }
        }
        paintRegion(c,{x:480,y:300},'#25344c');compare();
        g.putImageData(before,0,0);
        paintRegion(c,{x:480,y:300},'#f44950');compare();
        const filled=g.getImageData(0,0,W,H);
        // Simulate a project with the old semitransparent seam.
        for(let j=0;j<outside.length;j++){
          const i=j*4;
          if(!outside[j]&&src[i+3]>36&&src[i+3]<255)filled.data.set(src.subarray(i,i+4),i);
        }
        g.putImageData(filled,0,0);paintRegion(c,{x:480,y:300},'#f44950');compare();
        const picked=inkAt(c,{x:480,y:300});
        // Recolour a hairline ring without retaining its first yellow matte.
        const raw=paper(),rg=raw.getContext('2d');
        rg.strokeStyle='#25344c';rg.lineWidth=1;rg.beginPath();rg.arc(180,180,94.25,0,Math.PI*2);rg.stroke();
        const first=paper(raw);paintRegion(first,{x:180,y:180},'#ffcf38',raw);
        const second=paper(first);paintRegion(second,{x:186,y:177},'#f44950',first);
        const direct=paper(raw);paintRegion(direct,{x:186,y:177},'#f44950');
        const clean=direct.toDataURL()===second.toDataURL();
        raw.width=first.width=second.width=direct.width=0;
        const forms=Object.keys(shapes);
        const valid=forms.every(key=>{
          g.clearRect(0,0,W,H);drawForm(g,key,{x:10,y:10},{x:115,y:90},true,false);
          return g.getImageData(0,0,128,100).data.some(v=>v);
        });
        c.width=0;
        return {holes,leaks,damaged,picked,valid,clean,count:forms.length};
      });
      assert.deepEqual(inkTest,{holes:0,leaks:0,damaged:0,picked:'#f44950',valid:true,clean:true,count:12});
      await page.tap('#moreShapes');
      await page.tap('#solid');
      await page.tap('[data-form="star"]');
      await page.locator('#shapes').waitFor({state:'hidden'});
      assert.equal(await page.evaluate(()=>tool),'star');
      await page.tap('[data-tool="pen"]');
      const cdp=await page.context().newCDPSession(page);
      for(const [dx,dy] of [[0,0],[50,9],[100,-7],[160,0]]){
        await cdp.send('Input.dispatchTouchEvent',{type:dx?'touchMove':'touchStart',touchPoints:[{x:area.x+60+dx,y:area.y+120+dy}]});
      }
      await page.locator('#hint').filter({hasText:'直線に整えたよ'}).waitFor({timeout:3500});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.locator('#undo:enabled').waitFor();
      await page.tap('#undo');
      await page.locator('#undo:disabled').waitFor();
      for(const [type,offset] of [['touchStart',0],['touchMove',40],['touchMove',80],['touchEnd',80]]){
        // Pause before lifting the finger so Chromium sees a stroke rather than a fling.
        if(type==='touchMove')await page.waitForTimeout(60);
        if(type==='touchEnd')await page.waitForTimeout(180);
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:area.x+80+offset,y:area.y+80}]});
      }
      const alpha=()=>page.evaluate(()=>cur().getContext('2d').getImageData(0,0,960,600).data.some(x=>x));
      assert(await alpha(),'drawing with a finger');
      await page.locator('#undo:enabled').waitFor();
      // Chromium may suppress the first tap immediately after a synthetic high-speed swipe.
      // Leave time to lift the finger and move from the paper to the timeline.
      await page.waitForTimeout(350);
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
      await checkBounce(page,'#strip .frame:not(#plusFrame)');
      await page.close();
    }
    // Force the unsupported-script path. The independent classic script must redirect.
    const light=await browser.newPage({viewport:{width:768,height:940},isMobile:true,hasTouch:true});
    await light.addInitScript(()=>{ window.WeakMap=undefined; });
    await light.goto(pathToFileURL(path.join(__dirname,'../study/programming/para-para-sketch/index.html')).href).catch(e=>{
      if (!String(e).includes('ERR_ABORTED')) throw e;
    });
    await light.waitForURL(/lite\.html$/);
    await light.tap('#stampBtn');
    assert.equal(await light.locator('#stampShelf button').count(),12);
    await light.tap('[data-stamp="0"]');
    await light.tap('#paper');
    assert(await light.evaluate(()=>document.querySelector('#paper').getContext('2d').getImageData(320,200,1,1).data[1]<240));
    await light.locator('#undo:enabled').waitFor();
    await light.tap('#copy');
    await light.locator('#film button:nth-child(2)').waitFor();
    await light.tap('#blocksBtn');
    await light.tap('#example');
    await light.selectOption('#stepSkip','1');
    await light.selectOption('#tempo','30');
    await light.check('#cycle');
    await light.tap('#applyProgram');
    await light.tap('#save');
    await light.reload();
    await light.locator('#film button:nth-child(2)').waitFor();
    assert.equal(await light.inputValue('#speed'),'30');
    await light.tap('#blocksBtn');
    assert.equal(await light.inputValue('#stepSkip'),'1');
    assert.equal(await light.inputValue('.range .times'),'3');
    await light.tap('#dismiss');
    await light.tap('#gameBtn');
    await light.tap('#gLook');await light.tap('#gCurrent');
    assert.match(await light.innerText('#gSaved'),/保存済み/);
    await light.tap('#gBooks');await light.tap('[data-sample="3"]');
    await light.tap('#gStep');await light.tap('[data-key="space"]');await light.tap('#gStep');
    assert(!/y -103　/.test(await light.innerText('#gXY')));
    await light.tap('#gBack');
    await light.tap('#play');
    await light.locator('#play').filter({hasText:'停止'}).waitFor();
    await checkBounce(light,'#film button');
    await light.close();
    console.log('PASS ParaParaSketch: both entries, touch and legacy input, onion skin, playback, dialogs.');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
