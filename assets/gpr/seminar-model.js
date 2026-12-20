/* One deterministic model per question. Each question has a single adjustable parameter.
   Figures, readouts and printed examples share the same calculations. */
const SeminarModel = ((gp)=>{
  'use strict';
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const fmt=(x,d=2)=>(Math.abs(x)<.5*10**-d?0:x).toFixed(d);
  const percent=x=>fmt(100*x,1)+'%';
  const xy=(x,y)=>({x,y});
  const fit=(rows,mean=0,scale=2,length=2,noise=.2,squaredDistance)=>
    gp.fit(rows,{mean:()=>mean,scale,length,noise,squaredDistance});
  const line=(label,fn,color=0,dash='')=>({label,fn,color,dash});
  const avg=(label,m,color,dash)=>line(label,x=>m.predict(x).mu,color,dash);
  const band=(label,m)=>({label,fn:x=>m.predict(x)});
  const mark=(x,label='')=>({x,label});
  const graph=(x,y,xLabel,yLabel,points=[],lines=[],bars=[],shade=null)=>({x,y,xLabel,yLabel,points,lines,bars,shade});
  function sprout(noise) {
    const rows=[xy(5,14)], m=fit(rows,10,2,2,noise), q=m.predict(5);
    const weight=4/(4+noise**2);
    const base=line('測定前の平均',()=>10,1,'7 5');
    const frame=(show)=>graph([0,10],[4,16],'日当たりの指標','草丈 (cm)',rows,
      show?[base,avg('測定後の平均',m)]:[base],[mark(5)]);
    return {
      before:frame(false),after:frame(true),
      stats:[['測った値','14 cm'],['測定を反映する割合',percent(weight)],['予測平均',fmt(q.mu)+' cm']],
      note:'測る前の10 cmから、測定との差4 cmのうち '+percent(weight)+' だけ動きます。',
      formula:'μ(5) = 10 + 4 / (4 + '+noise+'²) × (14 − 10) ≈ '+fmt(q.mu)
    };
  }
  function update(y) {
    const m0=fit([],20,4,2,1), m=fit([xy(25,y)],20,4,2,1), p=m.predict(25);
    const frame=(show)=>graph([20,30],[8,32],'気温 (℃)','平均販売数 (個)',[xy(25,y)],
      show?[line('測定前の帯の上下',()=>20-1.96*4,1,'6 4'),line('',()=>20+1.96*4,1,'6 4'),avg('測定後の平均',m)]:[avg('測定前の平均',m0)],
      [mark(25)],band(show?'測定後の約95%帯':'測定前の約95%帯',show?m:m0));
    return {
      before:frame(false),after:frame(true),
      stats:[['25℃の予測平均','20 → '+fmt(p.mu)],['平均の不確かさ σ','4 → '+fmt(p.sd)],['次の販売数の σ',fmt(p.readingSD)]],
      note:(y===20?'平均は同じでも、':'平均が動いても、')+'25℃での帯は狭くなります。売れた数だけを動かしても、設定を固定したときの帯の幅は同じです。',
      formula:'μ = 20 + (16 / 17) × ('+y+' − 20)　　σ² = 16 − 16² / 17'
    };
  }
  function repeat(n) {
    // Gaussian observations at one input reduce to their average with noise SD / sqrt(n).
    const latent=k=>1/Math.sqrt(1/4+k);
    const reading=k=>Math.sqrt(1+latent(k)**2);
    return {
      before:graph([0,100],[0,2.5],'繰り返し回数','標準偏差 (℃)',[],[line('測定誤差の標準偏差',()=>1,1,'7 4')],[mark(n,'100回')]),
      after:graph([0,100],[0,2.5],'繰り返し回数','標準偏差 (℃)',[],[
        line('本当の温度',latent),line('次の測定値',reading,2),line('測定誤差',()=>1,1,'6 5')],[mark(n)]),
      stats:[['観測回数',n+'回'],['本当の温度の σ',fmt(latent(n),3)],['次の測定値の σ',fmt(reading(n),3)]],
      note:'温度そのものは絞れます。次の測定には新しい誤差が1回分、加わります。',
      formula:'本当の温度の分散 = 1 / (1/4 + '+n+')　　次の測定の分散 = '+fmt(latent(n)**2,4)+' + 1'
    };
  }
  function target(goal) {
    const rows=[xy(3,0),xy(7,0)];
    const base=fit(rows,0,2,2,.4), sample=x=>fit([...rows,xy(x,0)],0,2,2,.4);
    const a=sample(0), b=sample(5);
    const sd=m=>m.predict(goal).sd, first=sd(base), afterA=sd(a), afterB=sd(b);
    const markers=[mark(0,'A'),mark(5,'B')];
    const frame=show=>graph([0,10],[0,2.2],'通路の位置 (m)','温度の標準偏差 (℃)',[],
      [line('追加前',x=>base.predict(x).sd,1,'6 4'),...(show?[
        line('A で測定後',x=>a.predict(x).sd),line('B で測定後',x=>b.predict(x).sd,2,'10 3')]:[])],
      show?[...markers,mark(goal)]:markers);
    return {
      before:frame(false),after:frame(true),
      stats:[['目標 '+goal+' m の σ',fmt(first)],['A で測ると',fmt(afterA)],['B で測ると',fmt(afterB)]],
      note:(Math.abs(afterA-afterB)<.00001?'両候補は同程度です。':(afterA<afterB?'A':'B')+' で測る方が、目標位置での不確かさを小さくできます。')+' 破線の山と目標を見比べてください。',
      formula:'目標で減る分散　A は '+fmt(first**2-afterA**2,4)+'、B は '+fmt(first**2-afterB**2,4)+'。測定後もモデル設定を固定。'
    };
  }
  function gap(w) {
    const truth=x=>3*Math.exp(-.5*((x-5)/.7)**2);
    const train=r=>[0,2,5-r,5+r,8,10].map(x=>xy(x,truth(x)));
    const m=fit(train(w),0,2,1,.05), close=fit(train(.6),0,2,1,.05);
    const test=seq(31,i=>4.7+i*.02);
    const error=model=>Math.sqrt(test.reduce((sum,x)=>sum+(model.predict(x).mu-truth(x))**2,0)/test.length);
    const frame=show=>graph([0,10],[-1,4],'走査位置 (cm)','表面の高さ (mm)',train(w),
      show?[line('正解',truth,3,'6 4'),avg('近くも測った例',close,1,'3 4'),avg('今の6点で予測',m)]:[],
      [mark(5,'検証区間の中心')]);
    return {
      before:frame(false),after:frame(true),
      stats:[['中央の正解','3 mm'],['中央の予測',fmt(m.predict(5).mu)+' mm'],['検証誤差 RMSE',fmt(error(m),3)]],
      note:'同じ31か所で検証。両側の点が中央から0.6 cmのときの誤差は '+fmt(error(close),3)+' mm。どこを空白にして試すかで、検証できることも変わります。',
      formula:'高さ = 3 exp(−(x − 5)² / (2 × 0.7²))。検証用の x は 4.70 から 5.30 まで 0.02 刻み。'
    };
  }
  function twins(water) {
    const rows=[1,3,5,7,9].map(x=>xy(x,2+1.5*x));
    const model=fit(rows,9.5,6,3,.2);
    const a=model.predict(8).mu, b=model.predict(water).mu;
    const frame=show=>graph([0,10],[0,20],'各モデルに渡す指標','草丈 (cm)',rows,
      [avg('2つのモデルに共通の曲線',model)],show?(water===8?[mark(8,'光と水')]:[mark(8,'光'),mark(water,'水')]):[]);
    return {
      before:frame(false),after:frame(true),
      stats:[['光と水の指標','8 と '+water],['光だけの予測',fmt(a)+' cm'],['水だけの予測',fmt(b)+' cm']],
      note:water===8?'光も水も8。予測が一致する条件では、両者を区別できません。':'別々の予測が出ました。どちらが実際に近いかは、この組み合わせを測るまで分かりません。',
      formula:'学習中は全行で 光 = 水。したがって2つの K も α も同じ。予測時に入れる値だけが変わります。'
    };
  }
  function clock(hour) {
    const chord=(x,y)=>24/Math.PI*Math.abs(Math.sin(Math.PI*(x-y)/24));
    const rows=[xy(23,4)], linear=fit(rows,0,2,3,.2), cycle=fit(rows,0,2,3,.2,(x,y)=>chord(x,y)**2);
    const frame=show=>graph([0,24],[-1,5],'時刻','基準からの差 (℃)',rows,
      show?[avg('直線で測る',linear,1,'6 4'),avg('時計の円で測る',cycle)]:[],[mark(hour)]);
    return {
      before:frame(false),after:frame(true),hour,
      stats:[['23時からの距離',fmt(Math.abs(hour-23),1)+' ／ '+fmt(chord(hour,23))],['直線での予測',fmt(linear.predict(hour).mu)],['円での予測',fmt(cycle.predict(hour).mu)]],
      note:'同じ1点で、変えたのは時刻の表し方だけです。日ごとに繰り返す現象か、経過時間が効く現象かで選びます。',
      formula:'円周を24とした円の弦の長さ d = (24 / π) |sin(π(t − 23) / 24)|。弧の長さとは異なります。'
    };
  }
  function removal(q) {
    const rows=[xy(3,1),xy(4,2),xy(8,.5)];
    const m=fit(rows), without=fit(rows.slice(1));
    const omit=x=>m.predict(x).mu-m.alpha[0]*m.kernel(x,3);
    const before=m.predict(q).mu, after=without.predict(q).mu;
    const frame=show=>graph([0,10],[-1,6],'位置 x','予測平均',rows,[avg('元の予測',m,1,'6 3'),
      ...(show?[line('①の項だけ消す',omit,2,'9 4'),avg('①を除いて再学習',without)]:[])],[mark(q)]);
    return {
      before:frame(false),after:frame(true),
      stats:[['元の予測',fmt(before,3)],['①の項だけ消す',fmt(omit(q),3)],['2点で再学習',fmt(after,3)]],
      note:'①の項は '+fmt(before-omit(q),3)+'。①を除いて再学習すると予測は '+fmt(after-before,3)+' 変化します。残った2項の係数も動きます。',
      formula:'②の係数 α は '+fmt(m.alpha[1],3)+' → '+fmt(without.alpha[0],3)+'。③は '+fmt(m.alpha[2],3)+' → '+fmt(without.alpha[1],3)+'。'
    };
  }
  let cached;
  function coverage(length) {
    if(cached && cached.length===length) return cached;
    const rows=[xy(6,1.2),xy(17,-1),xy(26,.8)];
    const m=fit(rows,0,1,length,.2), grid=gp.axis.map(m.predict);
    const draws=gp.samples(m,4271,400);
    const inside=(draw,i)=>Math.abs(draw[i]-grid[i].mu)<=1.96*grid[i].sd;
    const one=draws.filter(draw=>inside(draw,60)).length;
    const all=draws.filter(draw=>grid.every((p,i)=>inside(draw,i))).length;
    const frame=show=>{
      const result=graph([0,30],[-4,4],'位置 x','関数値',rows,[avg('予測平均',m)],[mark(15)],band('各位置の約95%帯',m));
      if(show) result.paths=draws.slice(0,12);
      return result;
    };
    cached={length,before:frame(false),after:frame(true),
      stats:[['生成した曲線','400本'],['x = 15 が帯の中',percent(one/400)],['121点すべて帯の中',percent(all/400)]],
      note:'1か所では '+one+' 本、121か所を同時に調べると '+all+' 本が帯に収まりました。図は最初の12本です。',
      formula:'各位置で μ ± 1.96σ。事後分布から相関のある曲線を生成し、0.25刻みの点で判定。測定誤差を上乗せしない関数値を使います。'};
    return cached;
  }
  return {sprout,update,repeat,target,gap,twins,clock,removal,coverage};
})(typeof module==='undefined'? GP:require('./model.js'));
if(typeof module!=='undefined') module.exports=SeminarModel;
