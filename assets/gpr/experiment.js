/* Known functions and reproducible experiments. Only (x, y) enters GP.fit. */
const Experiment = ((gp) => {
  'use strict';
  const levels = [0, 0.2, 0.6, 1.2];
  const lengths = [0.2, 0.5, 1, 1.5, 2.5, 5];
  const designs = ['full', 'left', 'gap'];
  const presets = {
    mix: {title:'式を足す', n:9, level:1, cursor:6, slope:1.5, peak:2, wave:1.5},
    constant: {title:'1点の正体', n:1, bias:2.5, cursor:7},
    alias: {title:'波が消える', n:5, wave:3, cursor:1.25},
    noisy: {title:'誤差を覚える', n:17, slope:2, level:3, assumed:'0', length:0.5, cursor:4},
    hidden: {title:'Bを隠す', n:9, two:true, slope:1, offset:1.5, cross:1, assumed:'0.6', cursor:5.75, side:-1},
    extrapolate: {title:'範囲の外', n:9, design:'left', slope:3, bias:1, cursor:9}
  };
  const base = {
    bias:0, slope:0, peak:0, center:6, width:1, wave:0, period:5, offset:0, cross:0,
    design:'full', two:false, seed:42, inputs:'A', assumed:'match', length:1.5, auto:false,
    level:0, side:1
  };
  function design(kind) {
    // Nested grids: the first five positions are the zero crossings of sin(2πA/5).
    const grid = [5,0,10,2.5,7.5,1.25,3.75,6.25,8.75];
    for (let i=0;i<8;i++) grid.push(.625+1.25*i);
    if (kind==='left') return grid.map(a=>a/2);
    if (kind==='gap') return grid.map(a=>a<5 ? .6*a : 4+.6*a);
    return grid;
  }
  function start(id) {
    const settings = {...base,...presets[id],id};
    return {...settings, positions:design(settings.design)};
  }
  function terms(s,{a,b}) {
    const u = (a-5)/5;
    const sine = Math.sin(2*Math.PI*a/s.period);
    return [
      s.bias, s.slope*u, s.peak*Math.exp(-.5*((a-s.center)/s.width)**2),
      s.wave*(Math.abs(sine)<1e-14 ? 0 : sine), s.two ? s.offset*b : 0, s.two ? s.cross*b*u : 0
    ];
  }
  const truth = (s,x) => terms(s,x).reduce((sum,v)=>sum+v,0);
  function samples(s, positions, seed) {
    const normal = gp.normalGenerator(seed);
    return positions.flatMap((a,i) => {
      // Draw both errors even when B is off. The positive side keeps the first draw.
      const z = [normal(),normal()];
      return (s.two ? [1,-1] : [0]).map((b,j) => {
        const x={a,b};
        return {x,group:i+1,f:truth(s,x),z:z[j]};
      });
    });
  }
  function generate(s) {
    const train = samples(s,s.positions.slice(0,s.n),s.seed);
    // A values of training points and manually added readings lie on a .0125 grid.
    // Offset the independent assessment grid so its locations are never observed.
    const test = samples(s, Array.from({length:100},(_,i)=>(100*i+33)/1000), s.seed+78539);
    return levels.map(sigma => {
      const observe = r => ({...r,y:r.f+sigma*r.z});
      return {sigma,train:train.map(observe),test:test.map(observe)};
    });
  }

  function project(x,inputs) {
    return [inputs.includes('A') ? x.a : 0, inputs.includes('B') ? x.b : 0];
  }
  // A single prediction m for both sides has mean squared error
  // (m - midpoint)^2 + ((fPlus - fMinus) / 2)^2. The second part is unavoidable.
  function pairedFloor(test) {
    let sum=0;
    if(!test.length || test.length%2) return null;
    for(let i=0;i<test.length;i+=2) {
      const a=test[i], b=test[i+1];
      if(a.x.a!==b.x.a || a.x.b!==1 || b.x.b!==-1) return null;
      sum+=((a.f-b.f)/2)**2;
    }
    return Math.sqrt(sum/(test.length/2));
  }
  function trainModel(s,observations,noise) {
    // In the exact model, a single input cannot have two different function values.
    const seen = new Map(), points = [];
    for (const {x,y} of observations) {
      const key = project(x,s.inputs).join(',');
      if (noise===0 && seen.has(key)) {
        if (Math.abs(seen.get(key)-y)>1e-10) {
          return {error:{x,first:seen.get(key),second:y},points:[],model:null};
        }
        continue;
      }
      seen.set(key,y);
      points.push({x,y});
    }
    const useA = s.inputs.includes('A'), useB = s.inputs.includes('B');
    const squaredDistance = (x,t) => (useA ? (x.a-t.a)**2 : 0) + (useB ? (x.b-t.b)**2 : 0);
    // The diagonal addition is only for numerical conditioning. It isn't
    // generated noise and doesn't enter the variance of future measurements.
    const jitter = (noise===0 && points.length>=3) ? 1e-9 : 0;
    const fit = length => gp.fit(points,{length,noise,scale:2,mean:()=>0,squaredDistance,jitter});
    const search = s.auto && seen.size>=2;
    const candidates = (search ? lengths : [s.length]).map(fit);
    const model = candidates.reduce((a,b)=>a.nll<=b.nll ? a : b);
    return {model,points,search,unique:seen.size,
            scores:candidates.map(m=>({length:m.length,nll:m.nll}))};
  }
  function evaluate(model,rows) {
    if (!model || !rows.length) return null;
    let truthError=0, readingError=0, hits=0;
    const predictions = rows.map(({x,f,y})=>{
      const p = model.predict(x);
      truthError += (p.mu-f)**2;
      readingError += (p.mu-y)**2;
      if (Math.abs(p.mu-f)<=1.96*p.sd+1e-10) hits++;
      return p;
    });
    return {truthRMSE:Math.sqrt(truthError/rows.length),readingRMSE:Math.sqrt(readingError/rows.length),
            coverage:hits/rows.length,predictions};
  }
  function run(s) {
    return generate(s).map(data=>{
      const noise = s.assumed==='match' ? data.sigma : Number(s.assumed);
      const result = trainModel(s,data.train,noise);
      return {...data,...result,noise,
        training:evaluate(result.model,data.train),validation:evaluate(result.model,data.test)};
    });
  }
  function explain(model,x) {
    const p = model.predict(x), w = model.weights(x);
    return {p,rows:model.points.map((point,i)=>({
      ...point,k:p.k[i],alpha:model.alpha[i],w:w[i],value:p.k[i]*model.alpha[i]
    }))};
  }
  function csv(s,runs) {
    const lines = [['set','sigma','split','group','A','B','constant','slope','peak','wave','B_effect','interaction',
      'truth','z','observed','prediction','latent_sd','reading_sd','inputs','noise_assumed','length','seed','status']];
    runs.forEach((r,i)=>{
      for (const [part,stats] of [['train',r.training],['test',r.validation]]) {
        r[part].forEach(({x,f,y,z,group},j)=>{
          const p = stats?.predictions[j];
          lines.push([i+1,r.sigma,part,group,x.a,x.b,...terms(s,x),f,z,y,p?.mu,p?.sd,p?.readingSD,
            s.inputs,r.noise,r.model?.length,s.seed,r.error?'incompatible':s.n?'fit':'prior']);
        });
      }
    });
    return lines.map(row=>row.join(',')).join('\r\n')+'\r\n';
  }
  return {levels,lengths,designs,presets,design,start,terms,truth,generate,pairedFloor,trainModel,evaluate,run,explain,csv};
})(typeof module==='undefined' ? GP : require('./model.js'));
if (typeof module!=='undefined') module.exports=Experiment;
