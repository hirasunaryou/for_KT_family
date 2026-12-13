'use strict';
(()=>{
const PI=Math.PI,sq=n=>n*n,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const palette={ink:'#eef7f8',faint:'#adc2d2',muted:'#7e9aab',grid:'#294359',paper:'#0b1c2b',rise:'#ffb56f',well:'#68e9c4',main:'#95bdff',accent:'#f5faff'};
function brush(can,col=palette){
 let W=can.getBoundingClientRect().width,H=can.getBoundingClientRect().height,scale=Math.min(2.3,window.devicePixelRatio||1.5);
 if(W<1||H<1)return null;
 can.width=Math.round(W*scale);can.height=Math.round(H*scale);
 let g=can.getContext('2d');g.scale(can.width/W,can.height/H);g.lineCap='round';g.lineJoin='round';
 function poly(a,stroke,w=1,fill=null,alpha=1,dash=[]){
  if(!a.length)return;
  g.save();g.globalAlpha=alpha;g.setLineDash(dash);g.beginPath();g.moveTo(...a[0]);for(let i=1;i<a.length;i++)g.lineTo(...a[i]);
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}g.restore()
 }
 function dot(x,y,r,c,edge=col.paper,lw=1.8){
  g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=c;g.fill();if(edge){g.lineWidth=lw;g.strokeStyle=edge;g.stroke()}
 }
 function label(t,x,y,c=col.faint,sz=13,al='center',wt=500,halo=0){
  g.save();g.font=wt+' '+sz+'px "Noto Sans CJK JP","Hiragino Sans","Yu Gothic",sans-serif';g.textAlign=al;g.textBaseline='middle';
  if(halo){g.strokeStyle=col.paper;g.lineWidth=halo;g.strokeText(t,x,y)}g.fillStyle=c;g.fillText(t,x,y);g.restore();
 }
 function line(a,b,c=col.grid,w=1,alpha=1,dash=[]){poly([a,b],c,w,null,alpha,dash)}
 function grad(a,b,c,d,stops){let v=g.createLinearGradient(a,b,c,d);for(let stop of stops)v.addColorStop(...stop);return v}
 return {W,H,g,col,poly,line,label,dot,grad}
}
function seq(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n,i))}
const $=id=>document.getElementById(id),txt=(id,s)=>$(id).textContent=s;
const {ink,faint,muted,grid,paper,rise,well,main}=palette,hi='#ffb067';
const fixed=(n,k=2)=>(Math.abs(n)<.5*10**(-k)?0:n).toFixed(k);
const press=(b,on)=>b.setAttribute('aria-pressed',String(on));
const plot=id=>brush($(id));
const idx=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function chart(s,xx,yy,xt,yt,name,options={}){
 const {W,H,line,label}=s;
 const left=options.left||33,right=options.right||15,top=options.top||28,base=options.base||31;
 const w=W-left-right,h=H-top-base;
 const X=x=>left+(x-xx[0])*w/(xx[1]-xx[0]),Y=y=>top+h-(y-yy[0])*h/(yy[1]-yy[0]);
 for(let y of yt){line([left,Y(y)],[left+w,Y(y)],y===0?muted:grid);label(y,left-7,Y(y),faint,11,'right')}
 for(let x of xt){line([X(x),top],[X(x),top+h],grid,1,.7);label(String(options.format?options.format(x):x),X(x),top+h+14,faint,11)}
 label(name,left,12,ink,12,'left',600);
 return {X,Y,w,h,left,top}
}
function mark(s,x,y,diamond=false,color=well,r=6){
 if(!diamond){s.dot(x,y,r,color,ink,1.5);return}
 s.poly([[x-r,y],[x,y-r],[x+r,y],[x,y+r],[x-r,y]],ink,1.4,color)
}
const animations=[];
function player(id){
 const b=$(id),original=b.textContent;
 let frame=0,started=0,elapsed=0,run=null;
 function stop(){cancelAnimationFrame(frame);frame=elapsed=0;run=null;b.textContent=original}
 function tick(t){
  if(run(elapsed+t-started)){stop();return}
  frame=requestAnimationFrame(tick)
 }
 function toggle(make){
  if(frame){cancelAnimationFrame(frame);frame=0;elapsed+=performance.now()-started;b.textContent='▶ 続ける';return}
  if(!run)run=make();
  started=performance.now();b.textContent='Ⅱ 一時停止';frame=requestAnimationFrame(tick)
 }
 animations.push(stop);
 return {toggle,stop}
}
function tween(id,control,from,to,duration,draw){
 const p=player(id),slider=$(control);
 bindi(slider,()=>{p.stop();draw()});
 $(id).onclick=()=>p.toggle(()=>{
  const start=control==="travel"&&+slider.value<to?+slider.value:from;
  slider.value=start;draw();
  return ms=>{
   const f=clamp((ms/duration)*(to-from)/(to-start),0,1);
   slider.value=Math.round(start+f*(to-start));draw();
   return f>=1
  }
 });
 return p
}
function bindi(el,fn){el.oninput=fn}
function wave(x){return Math.sin(PI*x)}
// Each new variable cancels a single residual. During playback a fractional
// stage is interpolation of that variable, never a fractional parameter count.
function profile(x,d){
 const s=Math.sin(PI*x/2);
 return sq(.8*Math.max(-s,0)*clamp(2-d,0,1))+
        sq(.6*Math.max(s,0)*clamp(3-d,0,1))+sq(wave(x)*clamp(4-d,0,1))
}
let stage=1;
const depthPlayer=player('playDepth');
const stages=[
 ['x','B が最深、A・C は浅い谷','A と C では、近くに下り坂が見つかりません。B だけが損失ゼロです。','「順に増やす」を押して、まず A と C の高さを追いましょう。'],
 ['x, u','A が B と同じ深さに','左側の誤差を u で打ち消せるようになりました。C はまだ浅いままです。','次に v を増やすと、右側の誤差も直せます。'],
 ['x, u, v','三つの谷底がそろう','A・B・C はどれも損失ゼロ。間にはまだ高さ 1 の山が二つあります。','ここが講演の34分台の図に対応します。3点はどれも正解。でも、その間も正解でしょうか？'],
 ['x, u, v, z','谷底がつながる','各 x で z も調整すると、途中の山の上にあったずれも直せます。','一面が平らに見える理由を、次の地図で確かめましょう。']
];
function depthDraw(){
 const s=plot('depth');if(!s)return;
 const d=Math.ceil(stage),moving=d!==stage,[vars,title,note,hint]=stages[d-1];
 for(let b of $('depthSteps').children)press(b,+b.dataset.d===d);
 txt('activeWeights',d+' 個　'+vars);txt('axisTitle',moving?'追加した重みを調整中':'横軸　重み x');
 txt('depthTitle',moving?['','A を下げる','C を下げる','山を下げる'][d-1]:title);
 txt('depthNote',moving?'新しい重みを 0 から最適な値まで動かしています。':note);
 txt('depthHint',moving?'破線の高さと、今の緑の線の高さを見比べましょう。':hint);
 const {W,H,poly,line,label,dot,grad}=s;
 const {X,Y}=chart(s,[-1.35,1.35],[-.09,1.73],[],[0,.5,1,1.5],'損失 L');
 const path=level=>seq(540,t=>{let x=2.7*t-1.35;return [X(x),Y(profile(x,level))]});
 const curve=path(stage);
 poly([...curve,[X(1.35),Y(0)],[X(-1.35),Y(0)]],null,0,grad(0,Y(1.6),0,Y(0),[[0,'#27a98a75'],[1,'#38d8a41f']]));
 if($('showBase').checked&&stage!==1)poly(path(1),faint,1.8,null,.92,[6,5]);
 poly(curve,well,3.3);
 [-1,0,1].forEach((x,i)=>{
  const v=profile(x,stage),color=v<1e-10?well:rise,xx=X(x),yy=Y(v);
  const letter='ABC'[i],id='score'+letter;
  txt(id,fixed(v,2));$(id).className=v<1e-10?'hit':'';
  line([xx,yy],[xx,Y(0)],color,1,.7,[3,4]);
  if($('showBase').checked&&profile(x,1)-v>.02)dot(xx,Y(profile(x,1)),4,paper,faint,1.2);
  mark(s,xx,yy,false,color);
  label(letter,xx,yy-20,color,16,'center',700,4);label(x,xx,H-15,faint,12)
 });
 label('x',W-13,H-15,ink,14);
}
for(let b of $('depthSteps').children)b.onclick=()=>{depthPlayer.stop();stage=+b.dataset.d;depthDraw()};
$('showBase').onchange=depthDraw;
$('playDepth').onclick=()=>depthPlayer.toggle(()=>{
 stage=1;depthDraw();
 return ms=>{
  const k=clamp((ms-750)/2450,0,3),u=clamp((k%1)*2,0,1);
  const value=1+Math.floor(k)+u*u*(3-2*u);
  if(value!==stage){stage=value;depthDraw()}
  return stage>=4
 }
});
// Only the other two corrections have been eliminated in this map.
let contour;
function landscape(){
 if(contour)return contour;
 const w=620,h=536,el=document.createElement('canvas');el.width=w;el.height=h;
 const g=el.getContext('2d'),data=g.createImageData(w,h),pixels=data.data;
 const colors=[[21,43,105],[32,108,162],[12,167,175],[72,188,139],[187,207,97],[249,212,98]];
 for(let i=0;i<w;i++)for(let j=0;j<h;j++){
  const x=2.7*((i+.5)/w-.5),z=2.334*(.5-(j+.5)/h),d=Math.abs(wave(x)-z);
  const a=Math.min(4.9999,d*2.54),p=Math.floor(a),t=a-p,k=(j*w+i)*4;
  const dark=Math.abs(Math.sin(PI*d*5))<.073?.61:1;
  for(let c=0;c<3;c++)pixels[k+c]=dark*((1-t)*colors[p][c]+t*colors[p+1][c]);
  pixels[k+3]=255
 }
 g.putImageData(data,0,0);contour=el;return el
}
function bridgeDraw(){
 const x=+$('route').value/100,z=wave(x);
 txt('where',fixed(x));txt('straight','z = 0　損失 '+fixed(z*z,3));txt('curved','z = '+fixed(z)+'　損失 0.000');
 for(let b of $('marks').children)press(b,+b.dataset.x===+$('route').value);
 const s=plot('topview'),r=plot('both');if(!s||!r)return;
 const {W,H,g,line,label,poly}=s,a=Math.min((W-47)/2.7,(H-41)/2.334),X=t=>W*.5+5+a*t,Y=t=>H*.5-1-a*t;
 g.drawImage(landscape(),X(-1.35),Y(1.167),2.7*a,2.334*a);
 for(let t of [-1,0,1]){
  label(t,X(-1.35)-11,Y(t),faint,11);
  label(t,X(t),Y(-1.167)+13,faint,11)
 }
 label('z',X(-1.35)-10,Y(1.167)-7,ink,13);label('x',X(1.35)+9,Y(-1.167)+10,ink,13);
 line([X(x),Y(0)],[X(x),Y(z)],ink,1.4,.9,[3,3]);
 const track=seq(250,t=>[X(2*t-1),Y(wave(2*t-1))]);
 poly(track,paper,5);poly(track,well,2.7);
 const direct=[[X(-1),Y(0)],[X(1),Y(0)]];
 poly(direct,paper,4);poly(direct,hi,2.8,null,1,[6,4]);
 for(let i=0;i<3;i++)label('ABC'[i],X(i-1)+[10,12,-10][i],Y(0)-15,ink,13,'center',700,4);
 mark(s,X(x),Y(0),false,hi,7);mark(s,X(x),Y(z),true,well,6);
 const b=chart(r,[-1.1,1.1],[-.06,1.2],[-1,-.5,0,.5,1],[0,.5,1],'損失 L',{left:29,right:18});
 r.poly(seq(240,t=>[b.X(2*t-1),b.Y(sq(wave(2*t-1)))]),hi,2.6,null,1,[6,4]);
 r.line([b.X(-1),b.Y(0)],[b.X(1),b.Y(0)],well,3.2);
 for(let i=0;i<3;i++)r.label('ABC'[i],b.X(i-1),b.Y(0)-20,ink,12,'center',600,4);
 r.line([b.X(x),b.Y(0)],[b.X(x),b.Y(z*z)],faint,1,.8,[3,4]);
 mark(r,b.X(x),b.Y(z*z),false,hi,7);mark(r,b.X(x),b.Y(0),true,well,6);
 r.label('x',r.W-9,r.H-17,ink,12);
}
const bridge=tween('playBridge','route',-100,100,8200,bridgeDraw);
for(let b of $('marks').children)b.onclick=()=>{bridge.stop();$('route').value=b.dataset.x;bridgeDraw()};
// Work in an orthonormal Hadamard basis. A single random sequence per trial
// makes both the width and sample-count comparisons reproducible.
function draws(seed){
 let state=seed>>>0;
 function uniform(){state=(Math.imul(state,1664525)+1013904223)>>>0;return (state+.5)/4294967296}
 return idx(100,()=>{
  const g=new Float64Array(1024),norm=new Float64Array(11);
  let length=0;
  for(let j=0;j<1024;j++){
   g[j]=Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*PI*uniform());
   length+=g[j]*g[j];
   if((j&(j+1))===0)norm[Math.log2(j+1)]=Math.sqrt(length)
  }
  return {g,norm}
 })
}
function target(i){return i%2?-1:1}
function distances(starts,e,n){
 const p=2**e,unit=1/Math.sqrt(p);
 const values=starts.map(({g,norm})=>{
  let d2=0;for(let i=0;i<n;i++)d2+=sq(g[i]/norm[e]-target(i)*unit);
  return Math.sqrt(d2)
 });
 return {values,rms:Math.sqrt(values.reduce((sum,x)=>sum+x*x,0)/values.length),theory:Math.sqrt(2*n/p)}
}
// Symmetric normalized Walsh-Hadamard transform is its own inverse.
function rotate(vec){
 const a=Float64Array.from(vec);
 for(let h=1;h<a.length;h*=2)for(let j=0;j<a.length;j+=2*h)for(let i=j;i<j+h;i++){
  const b=a[i],c=a[i+h];a[i]=b+c;a[i+h]=b-c
 }
 const norm=Math.sqrt(a.length);
 for(let i=0;i<a.length;i++)a[i]/=norm;
 return a
}
function nearest(start,e,n){
 const p=2**e;
 return rotate(idx(p,i=>i<n?target(i)/Math.sqrt(p):start.g[i]/start.norm[e]))
}
function pairFor(starts,e,n){
 const a=nearest(starts[0],e,n),b=nearest(starts[1],e,n);
 const dist=Math.sqrt(a.reduce((z,x,i)=>z+sq(x-b[i]),0));
 return {a,b,dist}
}
function combine(pair,t){
 const w=pair.a.map((x,i)=>x*(1-t)+pair.b[i]*t);
 return {w,out:rotate(w).map(x=>x*Math.sqrt(w.length))}
}
let seed=20261213,cloud=draws(seed),E,N,P,results,measure,pair;
function updateCloud(){
 E=+$('power').value;P=2**E;
 $('observations').max=E;$('observations').value=Math.min(E,+$('observations').value);
 N=2**(+$('observations').value);
 txt('pNum',P.toLocaleString('ja-JP')+' 個');txt('nNum',N.toLocaleString('ja-JP')+' 問');
 $('power').setAttribute('aria-valuetext',P+'個');$('observations').setAttribute('aria-valuetext',N+'問');
 results=idx(9,i=>2**(i+2)>=N?distances(cloud,i+2,N):null);measure=results[E-2];
 pair=pairFor(cloud,E,N);
 for(let b of $('presets').querySelectorAll('[data-p]'))press(b,P===+b.dataset.p&&N===4);
 $('travel').value=0;
 txt('rms',fixed(measure.rms,3));txt('inRange',measure.values.filter(x=>x<=.25).length+' / 100');txt('freeDims',P-N);
 txt('nearInfo','P = '+P+'、N = '+N+'。'+(P===N?'正解はただ1か所。100点すべてが同じ重みに向かいます。':
  '正解に着いた後も、出力を変えずに動ける自由度が '+(P-N)+' あります。')+' この条件での理論上の代表距離は '+fixed(measure.theory,3)+' です。');
 distanceDraw();sweepDraw();pairDraw()
}
function distanceDraw(){
 const t=+$('travel').value/100,unusual=$('outlier').checked,s=plot('starts100');
 const far=1+Math.sqrt(N/P);
 txt('pct',Math.round(t*100)+'%');
 txt('nowDist','残りの代表距離 '+fixed(measure.rms*(1-t),3));
 txt('nowLoss','100点の平均訓練 MSE　'+fixed(sq(measure.rms*(1-t))*P/N,4));
 txt('special',unusual?'追加した橙の星は、わざと正解と反対の方向を選んだ点です。出発時の距離 '+fixed(far,3)+'、今の距離 '+fixed(far*(1-t),3)+'。100点の集計には含めません。':'');
 if(!s)return;
 const {X,Y}=chart(s,[-1,unusual?109:102],[-.06,2.04],[1,25,50,75,100],[0,.5,1,1.5,2],'解までの距離',{right:16,base:39});
 s.line([X(1),Y(.25)],[X(100),Y(.25)],hi,1.3,.9,[4,4]);
 s.label('0.25 以内を数える',s.W-12,12,hi,11,'right');
 const small=s.W<440;
 measure.values.forEach((dist,j)=>{
  const x=X(j+1),y=Y(dist),now=Y(dist*(1-t));
  s.line([x,y],[x,Y(0)],main,1,.48);
  if(t>0)s.dot(x,y,small?1.55:2.2,paper,ink,.9);
  s.dot(x,now,small?1.9:2.65,dist<=.25?well:main,paper,.5)
 });
 if(unusual){
  s.line([X(106),Y(far)],[X(106),Y(0)],rise,1.2,.8);
  s.label('★',X(106),Y(far*(1-t)),rise,16,'center',700,1.5)
 }
 s.label('出発点の番号',s.W/2,s.H-7,faint,11)
}
function sweepDraw(){
 const s=plot('sweep');if(!s)return;
 const ticks=s.W<420?[2,4,6,8,10]:[2,3,4,5,6,7,8,9,10];
 const {X,Y}=chart(s,[1.86,10.2],[-.06,2.04],ticks,[0,.5,1,1.5,2],'出発時の代表距離',{format:e=>2**e,right:20,base:39});
 const coords=key=>results.map((r,i)=>r?[X(i+2),Y(r[key])]:null).filter(Boolean);
 const exp=coords('rms'),pred=coords('theory');
 s.line([X(E),Y(0)],[X(E),Y(2)],faint,1,.6,[3,3]);
 s.poly(exp,well,3.4);
 exp.forEach(a=>s.dot(...a,4,well,paper,1));
 s.poly(pred,hi,2,null,1,[4,5]);
 for(let a of pred)s.dot(...a,1.7,hi,null);
 s.dot(X(E),Y(measure.rms),6.6,well,ink,1.5);
 s.label('P = '+P,clamp(X(E),72,s.W-40),Y(measure.rms)-18,ink,12,'center',700,3);
 if(N>4)s.label('P < N は対象外',s.W-9,12,faint,11,'right');
 s.label('パラメータ数 P',s.W/2,s.H-7,faint,11)
}
const shift=tween('toward','travel',0,100,3600,distanceDraw),grower=player('grow');
function changeCloud(){grower.stop();shift.stop();mixing.stop();updateCloud()}
$('power').oninput=$('observations').oninput=changeCloud;
$('redraw').onclick=()=>{cloud=draws(++seed);changeCloud()};
$('again').onclick=()=>{shift.stop();$('travel').value=0;distanceDraw()};
$('outlier').onchange=distanceDraw;
function preset(e){
 $('power').value=e;$('observations').value=2;updateCloud()
}
for(let b of $('presets').querySelectorAll('[data-p]'))b.onclick=()=>{grower.stop();shift.stop();mixing.stop();preset(Math.log2(+b.dataset.p))};
$('grow').onclick=()=>grower.toggle(()=>{
 shift.stop();mixing.stop();preset(2);
 return ms=>{const e=Math.min(10,2+Math.floor(ms/950));if(e!==E)preset(e);return e===10}
});
const moveTo=$('toward').onclick;
$('toward').onclick=()=>{grower.stop();moveTo()};
$('travel').addEventListener('input',()=>grower.stop());
function drawWeights(s,w){
 if(!s)return;
 const {W,H,g,label}=s,cols=2**Math.ceil(E/2),rows=P/cols;
 const size=Math.min((W-70)/cols,(H-39)/(rows*3));
 const scale=Math.max(...pair.a.map(Math.abs),...pair.b.map(Math.abs),1e-8);
 const rowH=(H-14)/3;
 [pair.a,w,pair.b].forEach((a,k)=>{
  const cx=(W+41)/2,cy=rowH*(k+.5)+2;
  label(['解 A','現在','解 B'][k],3,cy,k===1?well:ink,13,'left',600);
  const cell=Math.min((W-58)/cols,Math.max(size,(rowH-8)/rows*1.65));
  const h=Math.min(cell,(rowH-7)/rows);
  const width=Math.max(cell,Math.min(4*h,(W-58)/cols));
  a.forEach((v,i)=>{
   const t=Math.pow(Math.abs(v)/scale,.72),rgb=v<0?[216,93,28]:[0,151,137];
   g.fillStyle='rgb('+rgb.map(n=>Math.round(244+(n-244)*t)).join(',')+')';
   const x=cx+((i%cols)-cols/2)*width,y=cy+(Math.floor(i/cols)-rows/2)*h;
   g.fillRect(x,y,width-(width>5?1:0),h-(h>5?.7:0))
  })
 });
 label('±'+fixed(scale,3)+' で最も濃い色',W/2,H-7,faint,11)
}
function drawAnswers(s,out){
 if(!s)return;
 const show=N<P,amount=Math.min(N,8),limit=show?Math.max(1.5,Math.ceil(Math.max(Math.abs(combine(pair,0).out[N]),Math.abs(combine(pair,1).out[N]))+.25)):1.5;
 const keys=idx(amount,i=>i+1);if(show)keys.push(amount+1);
 const {X,Y}=chart(s,[.5,keys.length+.55],[-limit,limit],keys,[-1,0,1],'出力',{format:i=>i<=amount?i:'新',base:39});
 for(let i=0;i<amount;i++){
  s.line([X(i+1),Y(0)],[X(i+1),Y(out[i])],well,3);
  s.dot(X(i+1),Y(target(i)),7,paper,ink,1.6);
  s.dot(X(i+1),Y(out[i]),4.1,well,null)
 }
 if(show){
  const x=X(amount+1);
  s.line([X(amount+.5),Y(-limit)],[X(amount+.5),Y(limit)],muted,1,.9,[3,3]);
  s.line([x,Y(0)],[x,Y(out[N])],hi,3);
  mark(s,x,Y(out[N]),true,hi,6);
  s.label('新 '+fixed(out[N]),s.W-9,12,hi,12,'right',600);
 }
 s.label(N>8?'訓練の先頭8問':'訓練の問題番号',s.W/2,s.H-8,faint,11)
}
function pairDraw(){
 const t=+$('mix').value/100,{w,out}=combine(pair,t);
 let err=0;
 for(let i=0;i<N;i++)err=Math.max(err,Math.abs(out[i]-target(i)));
 txt('ratio',Math.round(t*100)+'%');txt('weightHeader','重み '+P+' 個の模様');
 txt('pairDist','解 A と解 B の距離　'+fixed(pair.dist,3));
 txt('maxErr','訓練 '+N+' 問の最大絶対誤差　'+(err<1e-10?'0（丸め誤差を除く）':err.toExponential(2)));
 txt('pairInfo',P===N?'今回は P = N。解 A と解 B がまったく同じ重みになっています。「P = 64、N = 4 で試す」で比べてみましょう。':
  'P = '+P+'、N = '+N+'。現在の重みは A から '+fixed(t*pair.dist,3)+'、B から '+fixed((1-t)*pair.dist,3)+' 離れています。どの割合でも訓練した問題の答えは同じです。');
 txt('holdout',P===N?'このときはすべての行を使ったので、未使用の問題はありません。':
  '「新」は訓練に使わなかったアダマール行列の '+(N+1)+' 行目です。出力は解 A で '+fixed(combine(pair,0).out[N],3)+'、解 B で '+fixed(combine(pair,1).out[N],3)+'、現在は '+fixed(out[N],3)+'。この問題の正解は指定していません。');
 drawWeights(plot('weights'),w);drawAnswers(plot('answers'),out)
}
const mixing=tween('mixPlay','mix',0,100,4900,pairDraw);
const playMix=$('mixPlay').onclick;
$('mixPlay').onclick=()=>{grower.stop();playMix()};
$('mix').addEventListener('input',()=>grower.stop());
$('pairPreset').onclick=()=>{grower.stop();shift.stop();mixing.stop();$('mix').value=0;preset(6)};
function neuronDraw(){
 const w=+$('share').value/100;
 txt('part',fixed(w*100,0)+'%');txt('formula',fixed(w)+' g(t) + '+fixed(1-w)+' g(t) = g(t)');
 const s=plot('twins');if(!s)return;
 const {X,Y}=chart(s,[-1.55,1.55],[-1.2,1.2],[-1.5,-1,-.5,0,.5,1,1.5],[-1,0,1],'出力');
 const curve=f=>seq(200,t=>[X(t*3-1.5),Y(f*Math.tanh(6*t-3))]);
 s.poly(curve(1),well,4);s.poly(curve(w),main,2.6);s.poly(curve(1-w),rise,2.4,null,1,[6,4]);
 s.label('入力 t',s.W-9,12,ink,12,'right')
}
$('share').oninput=neuronDraw;
function drawAll(){depthDraw();bridgeDraw();distanceDraw();sweepDraw();pairDraw();neuronDraw()}
const sections=Array.from(document.querySelectorAll('main section')),details=Array.from(document.querySelectorAll('main details'));
function highlight(){
 const current=sections.filter(s=>s.getBoundingClientRect().top<innerHeight*.28).pop()||sections[0];
 for(let a of document.querySelectorAll('aside nav a')){
  const active=a.hash==='#'+current.id;a.classList.toggle('active',active);
  if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
 }
}
let printing=null,queued=0;
function resize(){cancelAnimationFrame(queued);queued=requestAnimationFrame(()=>{drawAll();highlight()})}
if(!window.matchMedia('print').matches)details.forEach(d=>d.open=false);
window.addEventListener('beforeprint',()=>{
 animations.forEach(stop=>stop());
 if(!printing)printing=details.map(d=>d.open);
 details.forEach(d=>d.open=true);drawAll()
});
window.addEventListener('afterprint',()=>{
 if(printing)details.forEach((d,i)=>d.open=printing[i]);printing=null;resize()
});
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('resize',resize);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe($('main'));
updateCloud();depthDraw();bridgeDraw();neuronDraw();highlight();
})();
