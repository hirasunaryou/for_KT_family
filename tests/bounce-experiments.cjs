const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {pathToFileURL} = require('node:url');
const {chromium, expect} = require('playwright/test');

const dir = 'study/programming/para-para-sketch/';
const base = (process.env.PUBLIC_BASE || pathToFileURL(path.join(__dirname, '..') + '/').href) + dir;
const html = fs.readFileSync(path.join(__dirname, '..', dir, 'lite.html'), 'utf8');
const model = html.slice(html.indexOf('function experimentData('), html.indexOf(' var lab=false'));
const simulate = vm.runInNewContext(model + '\nexperimentData');
function close(a,b) { assert(Math.abs(a-b)<1e-8, a+' != '+b); }

function physics() {
  for (const e of [0,.01,.5,.66,.88,1]) {
    for (const height of [1,8,10]) {
      const {film,events}=simulate({kind:'compare',height,e,eB:1});
      const {before,after,peak}=events[0];
      const down=film[before].body[0],up=film[after].body[0];
      close(film[before].t,Math.sqrt(2*height/9.8));
      close(film[before].t,film[after].t);
      close(down.h,0);close(up.h,0);
      close(up.v**2/down.v**2,e**2);
      close(film[peak].body[0].h,height*e**2);
      close(film[peak].body[0].v,0);
      for (const {body} of film) {
        const b=body[1];
        close(b.v*b.v/2+9.8*b.h,9.8*height);
        assert(body[0].h>=0);
      }
    }
  }
  for (const gravity of [1,1.6,9.8,20]) {
    const {film,events}=simulate({kind:'gravity',height:8,gravity,e:.88});
    close(film[events[1].before].t,Math.sqrt(16/gravity));
    close(film[events[1].peak].body[1].h,8*.88**2);
    assert(film.length<1100);
  }
  const damped=simulate({kind:'compare',height:8,e:.88,eB:.01,drag:true});
  const {before,after,peak}=damped.events[0];
  assert(damped.film[peak].body[0].h<8*.88**2);
  close(damped.film[after].body[0].v,-.88*damped.film[before].body[0].v);
  const still=damped.film.at(-1).body[1];
  close(still.v,0);close(still.h,0);
  for (const mass of [1,3,8]) for (const other of [1,3,8]) {
    for (const drag of [true,false]) for (const e of [0,.66,1]) {
      const {film,events}=simulate({kind:'crash',mass,other,e,drag,speed:5});
      const a=film[events[0].before],b=film[events[0].after];
      const u=a.body[0].v,v=b.body[0].v,w=b.body[1].v;
      close(a.t,b.t);close(a.body[0].x,3);
      close(mass*u,mass*v+other*w);close(w-v,e*u);
      if (e===1) close(mass*u*u,mass*v*v+other*w*w);
      if (drag) assert(u<5);
    }
  }
}

async function exercise(browser,lite) {
  const page=await browser.newPage({viewport:lite?{width:768,height:1024}:{width:1024,height:680},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(lite) await page.addInitScript(()=>{
    window.PointerEvent=window.ResizeObserver=window.WeakMap=undefined;
    Element.prototype.replaceChildren=HTMLDialogElement.prototype.showModal=undefined;
  });
  await page.goto(base+'index.html#experiment').catch(e=>{
    if(!lite||!String(e).includes('ERR_ABORTED')) throw e;
  });
  const el=id=>page.locator('#'+id);
  const tap=id=>el(id).tap();
  const widthOK=()=>page.evaluate(()=>document.getElementById('bounce').scrollWidth<=innerWidth+1);
  await expect(el('xRun')).toBeVisible();
  if(lite) assert.match(page.url(),/lite\.html#experiment$/);
  assert(await widthOK());
  const frames=page.locator(lite?'#film button':'#strip .frame:not(#plusFrame)');
  const initial=await frames.count();
  await el('xGuess').fill('6');
  await tap('xNext');await tap('xBefore');
  await expect(el('x02')).toHaveText('78.40 J');
  await expect(el('x03')).toHaveText('0.00 J');
  await tap('xNext');
  await expect(el('x02')).toHaveText('60.71 J');
  await tap('xPeakA');
  await expect(el('xReport')).toContainText('予想 6.00 m → 結果 6.20 m');
  await tap('xDrag');
  await expect(el('xReport')).not.toContainText('6.20');
  await tap('xNext');await tap('xPeakA');
  await expect(el('x01')).toHaveText('5.85 m');
  await tap('xIdeal');await tap('xCompare');await tap('xPick0');
  await tap(lite?'xTry':'xRun');
  await expect(el('xRun')).toContainText('もう一度',{timeout:12000});
  await expect(el('xReport')).toContainText('77.44%');
  await expect(el('xReport')).toContainText('43.56%');
  await expect(el('xReport')).toContainText('的中');
  await tap('xBefore');
  await expect(el('xReport')).not.toContainText('43.56%');
  await tap('xAfter');await tap('xPeakB');
  await expect(el('x11')).toHaveText('3.48 m');
  await el('xCeB').fill('88');
  await expect(el('xPick0')).toHaveAttribute('aria-pressed','false');
  await tap('xPick1');await tap('xNext');await tap('xPeakA');
  await expect(el('xReport')).toContainText('的中');
  await tap('xGravity');await tap('xPick0');await tap('xNext');await tap('xPeakB');
  await expect(el('xReport')).toContainText('3.162');
  await expect(el('xReport')).toContainText('的中');
  await tap('xCrash');await tap('xPick0');await tap('xNext');await tap('xAfter');
  await expect(el('x00')).toHaveText('← 2.50 m/s');
  await expect(el('x10')).toHaveText('→ 2.50 m/s');
  await el('xCmass').fill('3');await tap('xNext');await tap('xAfter');
  await expect(el('x00')).toHaveText('0.00 m/s');
  await expect(el('x10')).toHaveText('→ 5.00 m/s');
  await tap('xWhy');await expect(el('xTheory')).toBeVisible();
  for (const width of [901,360]) {
    await page.setViewportSize({width,height:780});
    assert(await widthOK(), 'overflow at '+width);
  }
  await tap('xAdd');await expect(frames).toHaveCount(initial+8);
  await tap('undo');await expect(frames).toHaveCount(initial);
  await tap('physicsBtn');await tap('bMoon');await tap('bNext');
  const time=await el('bSeek').inputValue();
  await tap('bExperiment');await tap('xSlow');await tap('xRun');await tap('bFree');
  assert.equal(await el('bSeek').inputValue(),time);
  await expect(el('bGravity')).toHaveValue('15');
  await tap('bExperiment');await tap('bReset');
  await expect(el('xClock')).toHaveText('0.000 秒');
  await page.keyboard.press('Escape');await expect(el('bounce')).toBeHidden();
  // Removing WeakMap deliberately fails the main editor before its ES5 redirect.
  if(lite && errors[0]==='WeakMap is not a constructor') errors.shift();
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  physics();
  const browser=await chromium.launch();
  try {
    await exercise(browser,false);
    await exercise(browser,true);
    console.log('PASS Bounce Lab: impact time, energy, gravity, momentum, damping, prediction, touch, replay, undo, legacy fallback');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
