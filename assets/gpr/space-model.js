/* One row = one input vector and one observation. All data here are synthetic. */
const SpaceModel = ((gp) => {
  'use strict';
  const base = [[2,2,2],[5,1,-1.4],[7,6,1.6],[3,8,-1.8],[9,3,1.2],[1,5,.8]];
  const initial = () => ({
    rows:base.map(([a,b,y])=>({x:[a,b],y})), n:3, d:2, width:2,
    selected:0, q:[5,6], step:3, angle:35
  });
  function distance2(a,b,d) {
    let value=0;
    for(let j=0;j<d;j++) value+=(a[j]-b[j])**2;
    return value;
  }
  function fit(rows,d,length) {
    return gp.fit(rows,{length,scale:1,noise:.2,mean:()=>0,
      squaredDistance:(a,b)=>distance2(a,b,d)});
  }
  function inspect(model,q,d) {
    const p=model.predict(q);
    const rows=model.points.map(({x,y},i)=>({
      x,y,distance:Math.sqrt(distance2(q,x,d)),k:p.k[i],alpha:model.alpha[i],
      term:p.k[i]*model.alpha[i]
    }));
    const nearest=Math.min(...rows.map(r=>r.distance));
    return {rows,p,nearest};
  }
  // Prefix of a fitted expansion. Deliberately does not refit on fewer rows.
  function sumAt(model,q,step) {
    let total=0;
    for(let i=0;i<step;i++) total+=model.kernel(q,model.points[i].x)*model.alpha[i];
    return total;
  }

  // How many peaks can one RBF have when plotted against a raw variable R?
  function feature(raw,mode) {
    const bell=10*Math.exp(-.5*((raw-50)/20)**2);
    if(mode==='raw') return [raw/10];
    if(mode==='both') return [bell,raw/10];
    return [bell];
  }
  function transformed(mode,width) {
    const center=feature(30,mode);
    const m=fit([{x:center,y:2}],center.length,width);
    function at(raw) {
      const x=feature(raw,mode);
      return {raw,x,dist:Math.sqrt(distance2(x,center,x.length)),...m.predict(x)};
    }
    return {center,m,at};
  }

  // Same 10 columns, same validation set, nested training prefixes.
  // Only the first two components enter the known target.
  const counts=[1,3,10,30,60,115];
  const dims=[1,2,5,10];
  function data(n,seed) {
    let state=seed;
    function uniform() {
      state=(Math.imul(1664525,state)+1013904223)>>>0;
      return 10*(state+.5)/4294967296;
    }
    return Array.from({length:n},()=>{
      const x=Array.from({length:10},uniform);
      return {x,y:Math.sin(Math.PI*x[0]/5)+Math.cos(Math.PI*x[1]/5)};
    });
  }
  function scaleExperiment(seed) {
    const train=data(115,seed), test=data(100,seed+19331);
    const results=new Map();
    function trial(n,d) {
      const key=n+':'+d;
      if(results.has(key)) return results.get(key);
      const m=fit(train.slice(0,n),d,2);
      let mse=0,nearest=0,sd=0;
      for(const {x,y} of test) {
        const p=m.predict(x);
        mse+=(p.mu-y)**2;
        sd+=p.sd;
        nearest+=Math.sqrt(Math.min(...m.points.map(t=>distance2(t.x,x,d))));
      }
      const stats={n,d,error:Math.sqrt(mse/test.length),nearest:nearest/test.length,sd:sd/test.length};
      results.set(key,stats);
      return stats;
    }
    return {train,test,trial};
  }
  return {initial,distance2,fit,inspect,sumAt,feature,transformed,counts,dims,scaleExperiment};
})(typeof module==='undefined'? GP:require('./model.js'));
if(typeof module!=='undefined') module.exports=SpaceModel;
