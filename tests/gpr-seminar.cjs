'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const cases = require('../assets/gpr/seminar-cases.js');
const model = require('../assets/gpr/seminar-model.js');
const {chart} = require('../assets/gpr/seminar-plot.js');
const root = path.resolve(__dirname,'..');
const dir = 'study/machine-learning/gpr/';
const url = pathToFileURL(path.join(root,dir,'seminar.html')).href;
const values = result => result.stats.map(r => r[1]);

function checkNumbers() {
  assert.deepEqual(cases.map(c=>c.id),Object.keys(model));
  for(const c of cases) {
    assert.equal(c.choices.length,3);
    assert.ok(c.why[c.correct] && c.why.length===3);
    const result = model[c.id](c.knob[4]);
    for(const show of [false,true]) {
      const svg = chart(show?result.after:result.before,c.id,show);
      assert.doesNotMatch(svg,/undefined|NaN|Infinity/);
      assert.match(svg,/role="img"/);
    }
  }
  assert.equal(values(model.sprout(0))[2],'14.00 cm');
  assert.equal(values(model.sprout(2))[2],'12.00 cm');
  assert.equal(values(model.sprout(4))[2],'10.80 cm');
  assert.equal(values(model.update(20))[0],'20 → 20.00');
  assert.equal(values(model.update(12))[1],values(model.update(28))[1]);
  assert.deepEqual(values(model.repeat(100)),['100回','0.100','1.005']);
  assert.deepEqual(values(model.target(5)),['1.22','1.20','0.38']);
  assert.ok(+values(model.target(0))[1] < +values(model.target(0))[2]);
  assert.ok(+values(model.gap(.6))[2] < +values(model.gap(2.4))[2]);
  for(const gap of [.6,2.4]) {
    const points = model.gap(gap).after.points;
    assert.equal(new Set(points.map(p=>p.x)).size,6);
    assert.ok(points.every(p=>Math.abs(p.x-5)>.3));
  }
  assert.equal(values(model.twins(8))[1],values(model.twins(8))[2]);
  assert.notEqual(values(model.twins(2))[1],values(model.twins(2))[2]);
  assert.equal(model.twins(8).after.bars.length,1);
  assert.equal(values(model.clock(0))[2],values(model.clock(24))[2]);
  assert.deepEqual(values(model.clock(1)),['22.0 ／ 1.98','0.00','3.19']);
  assert.deepEqual(values(model.removal(5)),['2.262','4.160','1.796']);
  assert.ok(+values(model.removal(3))[2] > +values(model.removal(3))[0]);
  assert.deepEqual(values(model.coverage(3)),['400本','95.0%','49.8%']);
  assert.equal(model.coverage(3).after.paths.length,12);
  assert.equal(model.coverage(3).before.paths,undefined);
  for(const slug of ['questions','facilitator']) {
    const bytes=fs.readFileSync(path.join(root,'print/gpr-'+slug+'.pdf'));
    assert.equal(bytes.subarray(0,4).toString(),'%PDF');
    const pdf=bytes.toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page\b/g)||[]).length,3);
    for(const c of cases) assert.ok(pdf.includes('seminar.html#'+c.id),c.id);
  }
  for(const file of ['index.html','study/index.html','study/machine-learning/index.html',...['index','truth','map'].map(n=>dir+n+'.html')]) {
    assert.match(fs.readFileSync(path.join(root,file),'utf8'),/href="[^"]*seminar\.html/);
  }
}

async function main(){
  checkNumbers();
  const browser=await chromium.launch({headless:true});
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(7000);
    const $=s=>page.locator(s);
    const click=s=>$(s).click();
    const next=()=>click('#advance');
    const visible=async s=>assert.ok(await $(s).isVisible(),s);
    const hidden=async s=>assert.ok(await $(s).isHidden(),s);
    const initial=async c=>{
      await visible('#think');
      assert.equal(await $('#question').innerText(),c.title);
      await hidden('#calculation');
      await hidden('#tune');
      assert.equal(await $('#answer').textContent(),'');
      assert.equal(await $('#stats').textContent(),'');
      assert.equal(await $('#chart svg').count(),1);
    };
    await page.goto(url);
    assert.equal(await $('#questions a').count(),9);
    await initial(cases[0]);
    await click('#expand');
    assert.ok((await $('#zoomResults').textContent()).includes(cases[0].choices[0]));
    await click('#closeZoom');
    for(const c of cases) {
      await click('#'+c.id);
      await initial(c);
      const guess=(c.correct+1)%3;
      await $('#choices button').nth(guess).click();
      await next();
      await visible('#reveal');
      assert.equal(await $('#answer').innerText(),c.answer);
      assert.ok((await $('#why').innerText()).includes(c.why[guess]));
      const original=await $('#stats').innerText();
      await $('#slider').press(c.knob[4]===c.knob[1]?'End':'Home');
      assert.notEqual(await $('#stats').innerText(),original);
      await click('#default');
      assert.equal(await $('#stats').innerText(),original);
      await next();
      await visible('#explain');
      await visible('#stats');
      await click('#coach summary');
      assert.equal(await $('#tip').innerText(),c.coach);
      assert.equal(await $('#further').getAttribute('href'),c.href);
      await click('#back');
      await click('#back');
      await initial(c);
      await click('#reset');
      assert.equal(await $('#choices [aria-pressed=true]').count(),0);
    }
    await next();await next();await next();
    await visible('#finish');
    await click('#restart');
    await initial(cases[0]);
    await click('#skip'); await initial(cases[1]);
    await click('#previous'); await initial(cases[0]);
    await page.goto(url+'#removal');
    await page.waitForSelector('#removal[aria-current]');
    await initial(cases[7]);
    await click('#share');
    await page.waitForFunction(()=>document.querySelector('#copyStatus').textContent.length>0);
    if(await $('#copyFallback').isVisible()) assert.equal(await $('#copyFallback').inputValue(),url+'#removal');
    await page.setViewportSize({width:1366,height:768});
    await click('#project');
    await hidden('#questions');
    await page.keyboard.press('ArrowRight');
    await hidden('#why');
    await visible('#reveal');
    await $('#slider').press('ArrowRight');
    assert.equal(await $('#slider').inputValue(),'5.1');
    await visible('#reveal');
    await click('#expand');
    await visible('#zoom svg');
    assert.match(await $('#zoomSettings').textContent(),/5\.1/);
    await page.keyboard.press('Escape');
    await hidden('#zoom');
    assert.equal(await $('#project').getAttribute('aria-pressed'),'true');
    await page.keyboard.press('ArrowLeft');
    await initial(cases[7]);
    await page.keyboard.press('Escape');
    await visible('#questions');
    for(const width of [1366,960,390,320]) {
      await page.setViewportSize({width,height:768});
      const overflow=await page.evaluate(()=>{
        const problems=[];
        const check=(c,phase)=>{
          if(document.documentElement.scrollWidth>innerWidth+1) problems.push(c.id+' '+phase);
          if(!document.querySelector('#chart svg')||/NaN|Infinity/.test(document.querySelector('#chart').innerHTML)) problems.push(c.id+' svg');
        };
        for(const c of SeminarCases){
          document.getElementById(c.id).click();
          check(c,'predict');
          document.querySelector('#advance').click();
          const slider=document.getElementById('slider');
          for(const v of [slider.min,slider.max]) {
            slider.value=v;slider.dispatchEvent(new Event('input'));check(c,v);
          }
          document.querySelector('#advance').click();
          document.querySelector('#coach').open=true;
          document.querySelector('#calculation').open=true;
          check(c,'explain');
        }
        return problems;
      });
      assert.deepEqual(overflow,[],'width '+width+' '+overflow.join(','));
    }
    await page.emulateMedia({media:'print'});
    await visible('#chart svg');await hidden('#advance');
    assert.deepEqual(errors,[]);
    const noJS=await browser.newPage({javaScriptEnabled:false});
    await noJS.goto(url);
    assert.equal(await noJS.locator('.files a').count(),2);
    assert.ok(await noJS.locator('#workshop').isHidden());
    assert.ok(await noJS.locator('#guide summary').isVisible());
    console.log('PASS GPR seminar: 9 models, paired PDFs, independent stages, selection feedback, settings, projection, links, widths, print and no-JS');
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
