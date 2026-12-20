const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {chromium}=require('playwright');
const M=require('../assets/gpr/space-model.js');
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);

function numeric() {
  const s=M.initial();
  const fit=()=>M.fit(s.rows.slice(0,s.n),s.d,s.width);
  const a=fit(), b=M.fit(s.rows.slice(0,3),1,s.width);
  const {rows,p}=M.inspect(a,s.q,s.d);
  assert.deepEqual(rows.map(r=>r.distance),[5,5,2]);
  near(rows[0].k,Math.exp(-25/8));
  near(rows[2].k,Math.exp(-.5));
  near(M.inspect(b,s.q,1).rows[1].k,1);
  near(p.mu,.9749,.0002);
  near(b.predict([5,10]).mu,b.predict([5,1]).mu);
  near(M.sumAt(a,s.q,1),rows[0].term);
  assert.notEqual(M.sumAt(a,s.q,1),M.fit(s.rows.slice(0,1),2,2).predict(s.q).mu);
  for(s.d of [1,2]) for(s.width of [.6,2,4]) for(s.n=1;s.n<=6;s.n++){
    const m=fit();
    for(let i=0;i<s.n;i++){
      const row=m.points[i];
      near(m.C[i].reduce((v,z,j)=>v+z*m.alpha[j],0),row.y);
    }
    for(const q of [[0,0],[5.6,4.5],[10,10]]){
      let sum=0;
      for(let i=0;i<s.n;i++){
        const [x,y]=s.rows[i].x;
        const at=t=>Math.exp(-.5*(t/s.width)**2);
        sum+=m.alpha[i]*at(q[0]-x)*(s.d===2?at(q[1]-y):1);
        near(sum,M.sumAt(m,q,i+1));
      }
      near(m.predict(q).mu,sum);
    }
  }
  const t=M.transformed('bell',2);
  near(t.at(30).mu,2/1.04);
  near(t.at(30).mu,t.at(70).mu);
  assert.ok(t.at(50).mu<t.at(30).mu);
  near(M.transformed('both',2).at(70).mu,2/1.04*Math.exp(-2));
  const e=M.scaleExperiment(42);
  near(e.trial(30,2).error,.157,.0006);
  assert.ok(e.trial(115,2).error<e.trial(30,2).error);
  assert.ok(e.trial(115,10).error>e.trial(115,2).error);
  for(const k of M.dims){
    let previous=Infinity;
    for(const n of M.counts) {
      const r=e.trial(n,k);
      assert.ok(r.nearest<=previous && r.sd<=1 && r.sd>=0);
      previous=r.nearest;
    }
  }
}
async function browserTest() {
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(7000);
    const url=file=>pathToFileURL(resolve(__dirname,'..',file)).href;
    const target=url('study/machine-learning/gpr/map.html');
    const at=s=>page.locator(s);
    const read=s=>at(s).innerText();
    const click=s=>at(s).click();
    for(const file of ['index.html','study/index.html','study/machine-learning/index.html',
      'study/machine-learning/gpr/index.html','study/machine-learning/gpr/truth.html']){
      await page.goto(url(file));
      assert.equal(await at('a[href$="map.html"]').first().evaluate(a=>a.href),target);
    }
    await page.goto(target);
    assert.match(await read('#workings'),/5\.00.*\n.*0\.044/);
    assert.match(await read('#mapReport'),/③/);
    assert.match(await read('#sumReport'),/0\.975 cm/);
    await click('#mapBar [data-d="1"]');
    assert.match(await read('#mapReport'),/②.*0\.00/);
    assert.equal(await at('#map linearGradient').count(),1);
    assert.ok(!(await read('#expansion')).includes('H₂'));
    await click('#dataTable [data-index="1"]');
    await click('#snap');
    assert.match(await read('#workings'),/1\.000/);
    assert.equal(await at('#cut1').inputValue(),'1');
    await click('#mapBar [data-reset]');
    const before=await read('#workings'),terms=await read('#expansion');
    await at('#y').press('End');
    assert.equal(await read('#workings'),before);
    assert.notEqual(await read('#expansion'),terms);
    await click('#sumBar [data-reset]');
    await click('#oneTerm');
    assert.match(await read('#sumReport'),/0\.109 cm/);
    await click('#prev');
    assert.ok(await at('#prev').isDisabled());
    assert.match(await read('#stage'),/0 \/ 3/);
    await click('#next');
    await click('#next');
    assert.equal(await at('.functionRow.inactive').count(),1);
    await click('#complete');
    assert.equal(await read('#expansion'),terms);
    await click('#sumBar [data-n="1"]');
    assert.equal(await at('#dataTable tbody tr').count(),4);
    assert.equal(await at('.functionRow').count(),4);
    await click('#sumBar [data-n="-1"]');
    await at('#length2').press('Home');
    assert.equal(await at('#length').inputValue(),'0.6');
    await click('#example');
    await at('#map svg').click();
    assert.equal(await at('#map0').inputValue(),await at('#cut0').inputValue());
    assert.notEqual(await at('#map1').inputValue(),'6');
    await at('#cut0').press('End');
    assert.equal(await at('#map0').inputValue(),'10');
    await at('#angle').press('End');
    assert.equal(await read('#angleValue'),'70°');
    assert.match(await read('#transformReport'),/距離 0\.00/);
    await click('[data-mode="both"]');
    assert.match(await read('#transformReport'),/距離 4\.00/);
    await click('[data-r="50"]');
    await click('[data-mode="raw"]');
    assert.match(await read('#transformReport'),/距離 2\.00/);
    await click('#resetTransform');
    await click('[data-dim="10"]');
    await click('[data-count="115"]');
    assert.match(await read('#scaleReport'),/115 項/);
    const first=await read('#stats');
    await click('#resample');
    assert.notEqual(await read('#stats'),first);
    await click('#resetScale');
    assert.match(await read('#stats'),/0\.157/);
    await page.evaluate(()=>document.querySelectorAll('details').forEach(el=>el.open=true));
    for(const width of [1360,830,390,320]){
      await page.setViewportSize({width,height:860});
      await click('#sumBar [data-reset]');
      for(let i=0;i<3;i++) await click('#sumBar [data-n="1"]');
      await click('#sumBar [data-d="1"]');
      await at('#length2').press('End');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
        [...document.querySelectorAll('.lab')].every(el=>el.scrollWidth<=el.clientWidth+1)), 'overflow '+width);
      assert.equal(await at('path[d*="NaN"],polygon[points*="NaN"]').count(),0);
      if(width===320||width===1360) for(const name of ['map','surface','slice','feature','similarity','prediction','scale']) {
        await click('[data-zoom="'+name+'"]');
        assert.ok(await at('#zoomPlot svg').isVisible());
        assert.match(await read('#zoomSettings'),/想定ノイズ/);
        assert.ok((await read('#zoomResults')).length>0);
        assert.ok(await page.evaluate(()=>{
          const ids=[...document.querySelectorAll('[id]')].map(el=>el.id);
          const modal=document.querySelector('dialog');
          return new Set(ids).size===ids.length && modal.scrollWidth<=modal.clientWidth+1;
        }));
        await page.keyboard.press('Escape');
        await at('#zoom').waitFor({state:'hidden'});
      }
    }
    await page.emulateMedia({media:'print'});
    assert.ok(await at('.site-return-nav').isHidden());
    assert.ok(await at('#surface svg').isVisible());
    assert.deepEqual(errors,[]);
    const plain=await browser.newPage({javaScriptEnabled:false});
    await plain.goto(target);
    assert.ok(await plain.locator('#labMap').isHidden());
    assert.ok(await plain.locator('#sum .explain').isVisible());
    assert.match(await plain.locator('#size').textContent(),/115項/);
  } finally {await browser.close();}
}
numeric();
browserTest().then(()=>console.log('PASS GPR map: row vs column, 3D sums, input transforms, scaling, links, 7 zoom views, 4 widths, print and no-JS'))
  .catch(err=>{console.error(err);process.exitCode=1;});
