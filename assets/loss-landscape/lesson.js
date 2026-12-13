'use strict';
(()=>{
const PI=Math.PI, sin=Math.sin, cos=Math.cos, sqrt=Math.sqrt, abs=Math.abs, sq=x=>x*x, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),
 A=cos(7*PI/9), B=cos(PI/9), R=sqrt(.75), loss=(x,y=0,z=0)=>sq(x*x+y*y+z*z-1)+.5*sq(x-.5), L1=loss(A),L2=loss(B),
 fmt=n=>n.toLocaleString('ja-JP');
const palette={ink:'#eef7f8',faint:'#adc2d2',muted:'#7e9aab',grid:'#294359',paper:'#0b1c2b',rise:'#ffb56f',well:'#68e9c4',main:'#95bdff',accent:'#f5faff'};
const light={ink:'#173147',faint:'#48667a',muted:'#577184',grid:'#dfe7ea',paper:'#ffffff',rise:'#bd5616',well:'#007968',main:'#335ebe',accent:'#162e47'};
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
function curve1(s){
 let {W,H,g,col:c,poly,line,label,dot,grad}=s,m=W<490,left=m?36:58,right=W-(m?15:34),top=H*.13,base=H-42,
 X=x=>left+(x+1.36)/2.72*(right-left),Y=l=>base-l/1.64*(base-top);
 for(let k of [0,.5,1,1.5]){line([left,Y(k)],[right,Y(k)],c.grid);label(k.toFixed(1),left-8,Y(k),c.faint,12,'right')}
 for(let k of [-1,-.5,0,.5,1]){line([X(k),top],[X(k),base],c.grid,1,.5);label(k.toString(),X(k),base+16,c.faint,12)}
 label('損失 L',left,12,c.ink,13,'left');label('x',right-4,base+16,c.ink,14);
 let pts=seq(360,t=>{let x=t*2.72-1.36;return [X(x),Y(loss(x))]});
 g.save();g.beginPath();g.rect(left,top-10,right-left,base-top+10);g.clip();
 poly([...pts,[right,base],[left,base]],null,0,grad(0,top,0,base,[[0,c.main],[1,c.paper]]),.36);
 poly(pts,c.main,3);g.restore();
 for(let [x,z,n,a,f] of [[A,L1,'A','局所解',c.rise],[B,L2,'B','大域最適解',c.well]]){
  let xx=X(x),yy=Y(z);
  line([xx,yy],[xx,base],f,1,.7,[4,4]);dot(xx,yy,12,f+'33',null);dot(xx,yy,6,f);
  let by=x===A?yy-55:yy-65;line([xx,yy-12],[xx,by+25],f,1.2,.95);
  xx=clamp(xx,left+36,right-(m?39:52));
  label(n+'  '+a,xx,by,f,m?12:15,'center',600,4);label(z.toFixed(3),xx,by+18,c.ink,12,'center',500,4)
 }
}
function blend(a,b,t){return 'rgb('+a.map((n,i)=>Math.round(n*(1-t)+b[i]*t)).join(',')+')'}
function surface(s,type,az,flat=false,marker=null){
 let {W,H,g,col:c,poly,line,label,dot}=s,xy=type===2,m=W<480, small=W<418,
 height=xy?1.5:.84,rad=xy?1.39:1.23, sx=Math.min((W-35)/(rad*2.18),(H-36)/(rad*(flat?2.06:1.35))),
 sy=flat?sx:Math.min(sx*.59,H*(xy?.201:.222)),vscale=flat?0:H*.315/height;
 let mid=W/2,cy=H*(flat?.51:.624),ca=cos(az),sa=sin(az);
 let val=xy?(x,y)=>loss(x,y):(x,y)=>loss(.5,x,y);
 let point=(x,y,z=val(x,y))=>[mid+sx*(x*ca-y*sa),cy+sy*(x*sa+y*ca)-vscale*z],
  pat=(x,y)=>point(x,y,0), dep=(x,y)=>x*sa+y*ca;
 let outer=rad*1.015;
 for(let j=-6;j<=6;j++){
  let u=outer*j/6,h=sqrt(Math.max(0,outer*outer-u*u));
  line(pat(u,-h),pat(u,h),c.grid,1,.84);line(pat(-h,u),pat(h,u),c.grid,1,.84)
 }
 poly(seq(110,t=>pat(outer*cos(t*2*PI),outer*sin(t*2*PI))),c.muted,1,null,.6);
 let verts=[],faces=[], N=88, M=36;
 function at(r,a){let x=cos(a)*r,y=sin(a)*r;return [point(x,y),val(x,y),dep(x,y)]}
 for(let i=0;i<N;i++){
  let a=i/N*2*PI,r=rad;if(val(rad*cos(a),rad*sin(a))>height){
   let lo=.75,hi=rad;for(let j=0;j<24;j++){let t=.5*(lo+hi);if(val(t*cos(a),t*sin(a))>height)hi=t;else lo=t}r=lo
  }
  verts.push(seq(M,t=>at(t*r,a)))
 }
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
  let k=(i+1)%N,u=[verts[i][j],verts[k][j],verts[k][j+1],verts[i][j+1]];
  faces.push([u.reduce((a,b)=>a+b[2],0)/4,u.reduce((a,b)=>a+b[1],0)/4/height,u.map(q=>q[0]),i,j])
 }
 faces.sort((a,b)=>a[0]-b[0]);
 let low=[14,120,125],med=[45,81,136],hi=[156,103,84];
 for(let [depth,z,p,i,j] of faces){
  let k=clamp(z,0,1),fill=k<.53?blend(low,med,k/.53):blend(med,hi,(k-.53)/.47),
   alpha=flat?1:1-.54*clamp((depth-.63)*2.2,0,1)*clamp((j/M-.68)*4,0,1);
  poly(p,fill,.8,fill,alpha);
  if(i%4===0)line(p[0],p[3],c.ink,.7,.31);
  if(j%3===2)line(p[2],p[3],c.ink,.7,.31);
  if(j===M-1)line(p[2],p[3],c.faint,1,.76)
 }
 function glow(pts,c1,w=2.5,dash=[]){poly(pts,c.paper,w+2.6,null,.53,dash);poly(pts,c1,w,null,1,dash)}
 function pin(p,name,color,side,dy=0){
  let end=[clamp(p[0]+side*(small?25:41),30,W-30),clamp(p[1]+dy,24,H-18)];
  line(p,end,c.paper,3);line(p,end,color,1.3);dot(...p,5.6,color);
  label(name,...end,color,14,'center',600,4)
 }
 if(xy){
  glow(seq(140,t=>point(-1.144+t*2.50,0)),c.accent,2.25);
  const a=point(A,0),b=point(B,0),p=point(.5,R),q=point(.5,-R);
  let xg=A,yg=.02,trail=[a];
  for(let n=0;n<245;n++){
    trail.push(point(xg,yg));let z=4*(xg*xg+yg*yg-1);
    xg-=.08*(z*xg+xg-.5);yg-=.08*z*yg
  }
  glow(trail,c.rise,2,[5,4]);
  pin(a,'A',c.rise,a[0]<mid?-1:1,-25);pin(b,'B',c.rise,b[0]<mid?-1:1,20);
  pin(p,'P',c.well,p[0]<mid?-1:1,17);pin(q,'Q',c.well,q[0]<mid?-1:1,-25);
 }else{
  glow(seq(100,t=>point(-R+2*t*R,0)),c.rise,2.4,[6,5]);
  glow(seq(180,t=>point(R*cos(2*PI*t),R*sin(2*PI*t))),c.well,3.4);
  let p=point(R,0),q=point(-R,0);
  pin(p,'P',c.well,p[0]<mid?-1:1,15);pin(q,'Q',c.well,q[0]<mid?-1:1,15);
  if(marker!==null){
   let t=marker;dot(...point(R*(1-2*t),0),5.5,c.rise);dot(...point(R*cos(t*PI),R*sin(t*PI)),5.5,c.well)
  }
 }
 for(let [i,x,y] of [[xy?'x':'y',outer,0],[xy?'y':'z',0,outer]]){
  let [px,py]=pat(x,y);label(i,clamp(mid+(px-mid)*1.075,12,W-12),clamp(cy+(py-cy)*1.12,13,H-12),c.ink,14,'center',600,4)
 }
 if(!flat){
  let x=m?15:28,y=H*.56;
  line([x,y],[x,y-vscale*height],c.muted,1.1);
  for(let v of [0,height/2,height]){
   line([x-3,y-v*vscale],[x+3,y-v*vscale],c.muted,1.1);if(!small)label(v.toString(),x+7,y-v*vscale,c.faint,11,'left',500,3)
  }
  label('L',x,y-vscale*height-13,c.ink,14,'center',500,3)
 }else{label('低',12,H-14,c.faint,11,'left');for(let i=0;i<50;i++)line([28+i,H-17],[28+i,H-11],i<26?blend(low,med,i/26):blend(med,hi,(i-26)/24),1.3);label('高',83,H-14,c.faint,11,'left')}
}
function sphere(s,d,az){
 let {W,H,g,col:c,poly,line,label,dot}=s;
 const m=W<460,show=d>4, cx=W*(show&&!m?.32:.5),cy=H*(show&&m?.42:.51),r=Math.min(W*(show&&!m?.225:.36),H*(show&&m?.323:.401)), tilt=.34,ct=cos(tilt),st=sin(tilt);
 function uv(x,y,z){let t=x*sin(az)+y*cos(az);return [cx+r*(x*cos(az)-y*sin(az)),cy+r*(t*st-z*ct),t*ct+z*st]}
 let b=g.createRadialGradient(cx-.32*r,cy-.43*r,r*.06,cx,cy,r);
 b.addColorStop(0,'#237c7e');b.addColorStop(.77,'#114951');b.addColorStop(1,'#0b3440');dot(cx,cy,r,b,c.well,1.4);
 function grid(f,wide=false){let p=seq(100,f);for(let i=0;i<100;i++){let [x,y,z]=p[i];line([x,y],p[i+1].slice(0,2),c.well,wide?2.5:1,z>=0?(wide?1:.53):(wide?.36:.09))}}
 for(let j=-5;j<=5;j++){let h=PI*j/12;grid(t=>uv(cos(h)*cos(2*PI*t),cos(h)*sin(2*PI*t),sin(h)),j===0)}
 for(let j=0;j<18;j++){let a=PI*j/9;grid(t=>uv(cos(a)*sin(PI*t),sin(a)*sin(PI*t),cos(PI*t)))}
 for(let [name,x,y,z] of [['y',1,0,0],['z',0,1,0],['u',0,0,1]]){
  let a=uv(x,y,z),b=uv(x*1.12,y*1.12,z*1.12);line(a.slice(0,2),b.slice(0,2),c.faint,1.2);
  label(name,...uv(x*1.19,y*1.19,z*1.19).slice(0,2),c.ink,14,'center',600,3)
 }
 if(show){
  let x=m?W*.5:W*.755,y=m?H*.831:H*.385;
  label('最適解の集合の次元',x,y,c.faint,m?12:14);
  label(fmt(d-2),x,y+(m?25:39),c.well,m?23:32,'center',700);
  if(!m)label('球面はその一断面',x,y+82,c.faint,13)
 }else label('L = 0',cx,cy,c.ink,17,'center',600,5)
}
const $=id=>document.getElementById(id),txt=(id,a)=>$(id).textContent=a,html=(id,a)=>$(id).innerHTML=a;
let dims=[1,2,3,4,8,16,100,1000,1000000],idx=0,az=.33,flat=false;
const key=(color,a,ln=false)=>'<span class="key '+(ln?'line':'')+'" style="--key:'+color+'">'+a+'</span>';
function hero(){
 let d=dims[idx],s=brush($('hero'));if(!s)return;
 if(d===1)curve1(s);else if(d<=3)surface(s,d,az,flat);else sphere(s,d,az);
}
function selectDim(i){
 let d=dims[idx=clamp(i,0,dims.length-1)],hi=d>4;
 az=d>=4?-.54:.33;flat=false;
 $('count').value=idx;$('count').setAttribute('aria-valuetext',fmt(d)+' 個');
 txt('nText',d===1e6?'100万':fmt(d));$('prev').disabled=idx===0;
 txt('next',idx===dims.length-1?'最初へ':'次へ →');
 [...$('ticks').children].forEach((b,k)=>b.classList.toggle('on',idx===k));
 $('view').hidden=d===1;$('topdown').hidden=d>3;$('topdown').setAttribute('aria-pressed','false');txt('topdown','真上から');
 let [title,tag,idea,narr,shape,hint,legend]=d===1?
 ['横軸は重み x、縦軸は損失','1個 ｜ 左右に動く','浅い谷 A と深い谷 B','A から左右に少し動くと、どちらも上り坂です。でも山を越えた先の B はもっと低い。A が局所解、B が大域最適解です。','1点 B','<b>次は奥行きを追加。</b>　A を通る曲線はそのままで、重み y を動かせるようにします。',key(palette.rise,'A　局所解')+key(palette.well,'B　大域最適解')]:
 d===2?
 ['重み x、y と損失 L','2個 ｜ 奥にも動く','谷だった A が鞍点に','白い曲線は先ほどと同じです。A から手前に少し動くと、損失が下がります。橙の破線は、そこから勾配降下法で P まで下った道です。以前の最深点 B も鞍点になり、損失が 0 になる P と Q が現れます。','2点 P、Q','<b>白線だけを見れば A はまだ谷底。</b>　次は x を 0.5 に固定して、P と Q の間を新しい重み z で回り込めるか調べます。',key(palette.accent,'元の断面 y = 0',true)+key(palette.rise,'A・B　鞍点')+key(palette.well,'P・Q　大域解')]:
 d===3?
 ['x = 0.5 での y、z と損失 L','3個 ｜ 回り込む','二つの点が輪でつながる','P と Q を直線で結ぶと山があります。でも z も使って緑の輪に沿うと、一度も上らずに行き来できます。輪の上はどこも大域最適解です。','円周（1次元）','<b>ここで視点を切り替えます。</b>　次の図では、損失が 0 になる重みの組み合わせだけを、三つの座標で描きます。',key(palette.rise,'直線上の損失',true)+key(palette.well,'損失 0 の円周',true)]:
 d===4?
 ['重み y、z、u の空間','4個 ｜ 面を動く','輪が球面に広がる','x = 0.5 なので、残りは y² + z² + u² = 0.75。つまり原点からの距離がいつも √0.75 になる場所です。緑の太い輪は u = 0 の断面です。','球面（2次元）','<b>球の内側は含みません。</b>　地球の表面を緯度と経度で表せるように、この球面上には二つの自由度があります。',key(palette.well,'球面上のすべてが大域解')]:
 ['大域解の三次元断面',(d===1e6?'100万':fmt(d))+'個 ｜ 高次元','最小値は同じ。動ける方向が増える','このモデルでは、二つの条件を保つと損失は 0 です。'+fmt(d)+' 個の重みのうち、最適解の上を動く自由度は '+fmt(d-2)+'。図は y、z、u 以外の追加座標を 0 にした断面です。',fmt(d-2)+'次元の球面','<b>次元が増えても、同じ断面なら同じ絵。</b>　最適解で曲率が正の方向は2本、ゼロの方向は '+fmt(d-2)+' 本です。'+(d>8?' ここで数えているのは互いに直交する固有方向です。':''),key(palette.well,'x = 0.5 で切り出した球面')];
 for(let [id,val] of Object.entries({title,tag,idea,explain:narr,shape,state:d===1?'局所最小点':'鞍点',minloss:d===1?'約 0.1103':'0'}))txt(id,val);
 html('hint',hint+(d>=3?' <a href="#sphereLab">球を輪切りにして確かめる ↓</a>':''));html('keys',legend);$('hero').setAttribute('aria-label',idea+'。'+narr);
 $('hero').style.cursor=d>1?'grab':'auto';hero();
}
dims.forEach((d,i)=>{let b=document.createElement('button');b.textContent=d===1e6?'100万':String(d);b.onclick=()=>selectDim(i);b.setAttribute('aria-label',fmt(d)+' 個にする');$('ticks').appendChild(b)});
$('prev').onclick=()=>selectDim(idx-1);$('next').onclick=()=>selectDim((idx+1)%dims.length);
$('count').oninput=e=>selectDim(+e.target.value);
$('rotate').onclick=()=>{az+=PI/6;hero()};
$('topdown').onclick=e=>{flat=!flat;e.target.setAttribute('aria-pressed',String(flat));txt('topdown',flat?'斜めから':'真上から');hero()};
let lastX=null,moveFrame;
$('hero').onpointerdown=e=>{if(!idx)return;lastX=e.clientX;e.target.setPointerCapture(e.pointerId)};
$('hero').onpointermove=e=>{if(lastX===null)return;az+=(e.clientX-lastX)*.01;lastX=e.clientX;cancelAnimationFrame(moveFrame);moveFrame=requestAnimationFrame(hero)};
$('hero').onlostpointercapture=$('hero').onpointercancel=$('hero').onpointerup=()=>lastX=null;
function axes(s,xlim,ylim,xt,yt,name,fx=x=>x,fy=y=>y,left=44,bottom=37){
 let {W,H,g,col:c,line,label}=s,L=left,T=29,M=W-14,D=H-bottom;
 let X=x=>L+(M-L)*(x-xlim[0])/(xlim[1]-xlim[0]),Y=y=>D-(D-T)*(y-ylim[0])/(ylim[1]-ylim[0]);
 for(let a of yt){let y=Y(a);line([L,y],[M,y],c.grid);label(String(fy(a)),L-8,y,c.faint,11.5,'right')}
 for(let a of xt){let x=X(a);line([x,T],[x,D],c.grid,1,.72);label(String(fx(a)),clamp(x,13,W-16),D+15,c.faint,11.5)}
 line([L,T],[L,D],c.muted,.9);line([L,D],[M,D],c.muted,.9);
 label(name,L,12,c.ink,12,'left',600);
 return {X,Y,L,T,M,D,clip:()=>{g.save();g.beginPath();g.rect(L,T,M-L,D-T);g.clip()}}
}
let mapCache;
function slices(){
 let angle=+$('angle').value,a=angle*PI/180,cv=(12*A*A-3)*sq(cos(a))+4*(A*A-1)*sq(sin(a)),f=t=>loss(A+t*cos(a),t*sin(a));
 txt('at',angle+'°');txt('curvature',cv.toFixed(4));$('angle').setAttribute('aria-valuetext',angle+' 度');
 for(let b of $('snaps').children)b.setAttribute('aria-pressed',String(+b.dataset.deg===angle));
 let s=brush($('map'),light),t=brush($('cut'),light);if(!s||!t)return;
 let {W,H,g,dot,line,label}=s, units=Math.min((W-42)/2.76,(H-46)/2.56),L=(W-2.76*units)/2+4,M=L+2.76*units,T=(H-2.56*units)/2-2,D=T+2.56*units,X=x=>L+(M-L)*(x+1.38)/2.76,Y=y=>D-(D-T)*(y+1.28)/2.56;
 if(!mapCache){
  let cv=document.createElement('canvas');cv.width=780;cv.height=580;let cx=cv.getContext('2d'),im=cx.createImageData(cv.width,cv.height);
  for(let j=0;j<cv.height;j++)for(let i=0;i<cv.width;i++){
   let v=loss(2.76*i/cv.width-1.38,1.28-j*2.56/cv.height),u=Math.min(1,v/1.6),k=4*(j*cv.width+i);
   let rgb=u<.5?[17+43*u,145-106*u,129+25*u]:[38+260*(u-.5),92+41*(u-.5),141-118*(u-.5)];
   for(let p=0;p<3;p++)im.data[k+p]=rgb[p]+(v<2.6&&v*8%1<.065?44:0);im.data[k+3]=255;
  }
  cx.putImageData(im,0,0);mapCache=cv
 }
 g.drawImage(mapCache,L,T,M-L,D-T);
 label('y',L-12,T+5,light.ink);label('x',M+4,D+12,light.ink);for(let k of [-1,0,1]){label(k,X(k),D+12,light.faint,11);label(k,L-11,Y(k),light.faint,11)}
 const along=i=>[X(A+i*cos(a)),Y(i*sin(a))];
 g.save();g.beginPath();g.rect(L,T,M-L,D-T);g.clip();
 line(along(-4),along(4),'white',1,.85,[4,5]);line(along(-.42),along(.42),'#152c3d',5);line(along(-.42),along(.42),'white',3);g.restore();
 for(let [x,y,n,c] of [[A,0,'A',palette.rise],[B,0,'B',palette.rise],[.5,R,'P',palette.well],[.5,-R,'Q',palette.well]]){
  dot(X(x),Y(y),5,c,palette.paper);label(n,X(x)+13,Y(y)-11,'white',13,'center',600)
 }
 let {X:xx,Y:yy}=axes(t,[-.42,.42],[.77,1.66],[-.4,-.2,0,.2,.4],[.8,1,1.2,1.4,1.6],'損失 L',n=>n,n=>n.toFixed(1),34,44);
 t.line([xx(-.42),yy(L1)],[xx(.42),yy(L1)],'#ad611e',1.3,.85,[4,4]);
 t.poly(seq(180,q=>[xx(.84*q-.42),yy(f(.84*q-.42))]),light.main,2.8);
 t.dot(xx(0),yy(L1),5.5,light.rise);t.label('A',xx(0),yy(L1)-19,light.rise,14,'center',600,3);
 t.label('A からの移動量',t.W/2,t.H-10,light.faint,12);
 html('sliceDesc','点 A での曲率は <b>'+(cv>=0?'+':'')+cv.toFixed(3)+'</b>。'+(cv>0?'この断面の A は谷底です。ごく近くでは左右とも上り坂です。':'この断面の A は山頂です。ごく近くでは左右とも下り坂です。'));
}
$('angle').oninput=slices;for(let b of $('snaps').children)b.onclick=()=>{$('angle').value=b.dataset.deg;slices()};
let anim=0;
function routes(){
 let p=+$('pct').value/1000,v=t=>9*sq(t*(1-t)),s=brush($('ring')),u=brush($('routes'),light);if(!s||!u)return;
 surface(s,3,.26,false,p);let {X,Y}=axes(u,[0,1],[-.038,.615],[0,.25,.5,.75,1],[0,.2,.4,.6],'損失 L',k=>k===0?'P':k===1?'Q':k*100+'%',k=>k.toFixed(1),33,32);
 u.poly(seq(128,t=>[X(t),Y(v(t))]),light.rise,2.6,null,1,[7,4]);
 u.line([X(0),Y(0)],[X(1),Y(0)],light.well,3);u.line([X(p),Y(.615)],[X(p),Y(-.038)],light.muted,1);
 u.dot(X(p),Y(v(p)),5.7,light.rise);u.dot(X(p),Y(0),4.8,light.well);
 u.label('0.5625',X(.5),Y(.5625)-16,light.rise,12,'center',600,4);
 txt('dir',v(p).toFixed(4));txt('pos',Math.round(100*p)+'%');$('pct').setAttribute('aria-valuetext',(100*p).toFixed(1)+'%');
 html('pathDesc',p===0||p===1?'両方の道が同じ最適点 <b>'+(p===0?'P':'Q')+'</b> にあります。':'直線では損失が <b>'+v(p).toFixed(4)+'</b>。円弧では、どこまで進んでも <b>0</b> のままです。');
}
function halt(){cancelAnimationFrame(anim);anim=0;txt('play',+$('pct').value===1000?'▶ もう一度':'▶ 道をたどる')}
$('pct').oninput=()=>{halt();routes()};
$('play').onclick=()=>{
 if(anim){halt();return}
 let begin=performance.now(),start=$('play').dataset.paused==='1'&&+$('pct').value<1000?+$('pct').value:0;
 txt('play','Ⅱ 一時停止');$('play').dataset.paused=1;
 function advance(t){$('pct').value=clamp(start+(t-begin)/5,0,1000);routes();if(+$('pct').value<1000)anim=requestAnimationFrame(advance);else{halt();$('play').dataset.paused=0}}
 anim=requestAnimationFrame(advance)
}
// Two extensions of the same one-dimensional function. The map is a square in parameter space.
const limit=1.4, nSteps=150;
let landscape='free',origin='many',chosen=[-.76,.02],playing=0,flowMap,flowCacheKey='',bounds;
function evaluateAt(x,y,mode){
 const free=mode==='free',r=x*x+(free?y*y:0)-1;
 return [r*r+.5*sq(x-.5)+(free?0:y*y),4*x*r+x-.5,free?4*y*r:2*y]
}
function descentTrace(x,y,mode,eta,fixed,last=nSteps){
 if(fixed)y=0;
 const out=[];
 for(let k=0;k<=last;k++){
  if(!Number.isFinite(x+y)||Math.max(abs(x),abs(y))>limit+1e-12)break;
  const [val,gx,gy]=evaluateAt(x,y,mode);
  out.push({x,y,val});
  if(Math.hypot(gx,fixed?0:gy)<1e-12)continue;
  const rate=typeof eta==='function'?eta(k):eta;
  x-=rate*gx;if(!fixed)y-=rate*gy
 }
 return out
}
function starting(){
 if(origin==='custom')return [chosen];
 if(origin!=='many')return [[A,origin==='a'?0:.02]];
 let a=[];
 for(let i=0;i<6;i++)for(let j=0;j<6;j++)a.push([(i-2.5)*.456,(j-2.5)*.456]);
 return a
}
function contourMap(){
 if(flowCacheKey===landscape&&flowMap)return;
 flowCacheKey=landscape;
 const n=850,can=flowMap=document.createElement('canvas');
 can.width=n;can.height=n;
 const cx=can.getContext('2d'),pixel=cx.createImageData(n,n);
 let colors=[[30,55,151],[29,127,193],[15,174,181],[53,193,141],[161,206,80],[236,213,59],[255,222,94]];
 function level(x,y){let v=evaluateAt(x,y,landscape)[0];return Math.log(1+v*14)/Math.log(1+2.4*14)}
 const prev=new Float64Array(n);
 for(let j=0;j<n;j++){
  let last;
  for(let i=0;i<n;i++){
   let u=level((2*i/(n-1)-1)*limit,(1-2*j/(n-1))*limit),ii=4*(j*n+i),k=clamp(u*6,0,5.9999),m=Math.floor(k);
   const v=Math.floor(u*18),outline=i&&j&&(v!==prev[i]||v!==last);
   for(let c=0;c<3;c++)pixel.data[ii+c]=(colors[m][c]*(1-k+m)+colors[m+1][c]*(k-m))*(outline?.53:1);
   pixel.data[ii+3]=255;prev[i]=last=v
  }
 }
 cx.putImageData(pixel,0,0)
}
function drawField(){
 const s=brush($('field'));if(!s)return;
 contourMap();
 const {W,H,g,line,poly,label,dot}=s,small=W<405;
 const size=Math.min(W-40,H-36), l=(W-size)/2+4,t=(H-size)/2-4;
 bounds={size,l,t};
 const X=x=>l+size*(.5+x/(2*limit)),Y=y=>t+size*(.5-y/(2*limit));
 g.drawImage(flowMap,l,t,size,size);
 const fixed=$('lock').checked,eta=+$('rate').value/100,k=+$('step').value;
 for(let v of [-1,0,1]){
  label(v,X(v),t+size+13,palette.faint,12);label(v,l-12,Y(v),palette.faint,12)
 }
 label('x',l+size+6,t+size+13,palette.ink,13);label('y',l-10,t+2,palette.ink,13);
 line([l,Y(0)],[l+size,Y(0)],'#f4faff',fixed?2.8:1.1,fixed?1:.77,[5,5]);
 const rateForStep=tailControls(k,eta);
 const series=starting().map(p=>descentTrace(...p,landscape,rateForStep,fixed));
 let departed=0,ends=[],same=series.length>1;
 g.save();g.beginPath();g.rect(l,t,size,size);g.clip();
 for(let row of series){
  let pts=row.slice(0,k+1).map(z=>[X(z.x),Y(z.y)]),a=pts[0];
  poly(pts,'#061730',same?1.65:2.6,null,.87);
  dot(...a,small?3:4,'#0c2652','#fff',1.5);
  if(k>=row.length){departed++;continue}
  ends.push(row[k]);
 }
 for(let p of ends)dot(X(p.x),Y(p.y),same?(small?3.5:5):7,'#d80763','#fff',same?1:2);
 g.restore();
 const actualFree=landscape==='free'&&!fixed;
 for(let [x,y,letter] of [[A,0,'A'],[B,0,'B'],...(actualFree?[[.5,R,'P'],[.5,-R,'Q']]:[])]){
  let xx=X(x),yy=Y(y);
  if(!ends.some(e=>Math.hypot(e.x-x,e.y-y)<.045))dot(xx,yy,3.5,'#fff','#112036',1.5);
  label(letter,xx+11,yy-14,'#ffffff',14,'center',700,4)
 }
 txt('eta',eta.toFixed(2));txt('steps',k+' / '+nSteps);
 $('rate').setAttribute('aria-valuetext',eta.toFixed(2));$('step').setAttribute('aria-valuetext',k+' 回');
 $('back').disabled=!k;$('forward').disabled=k===nSteps;
 $('fromY').disabled=fixed;txt('flowTitle',fixed?'y = 0 の白線上で学習':'重み x、y の等高線');
 let summary;
 if(same){
  let near=(x,y)=>ends.filter(e=>Math.hypot(e.x-x,e.y-y)<.06).length;
  summary=(actualFree?'P の近く '+near(.5,R)+' 点　Q の近く '+near(.5,-R):'A の近く '+near(A,0)+' 点　B の近く '+near(B,0))+' 点（距離 0.06 未満）';
 }else if(ends.length){
  const {x,y,val}=ends[0];summary='現在地 ('+x.toFixed(3)+', '+y.toFixed(3)+')　損失 '+val.toFixed(5);
 }else summary='追跡を終了しました。';
 if(same&&ends.length)summary+='　追跡中の平均損失 '+(ends.reduce((v,p)=>v+p.val,0)/ends.length).toFixed(4);
 if(departed)summary+='　範囲外 '+departed+' 点';
 txt('progress',summary);$('field').setAttribute('aria-label',k+'回更新。'+summary);
 txt('why',fixed?'重み y は 0 に固定中です。36点なら同じ x を持つ点が重なって、6点に見えます。固定を外して、奥行きの効果を比べましょう。':
 origin==='a'?'A では勾配がゼロなので進みません。「A から少しずらす」で、y に 0.02 だけ加えて比べましょう。':
 departed?'地図の外へ出た点があります。学習率を下げて、同じ初期位置からやり直してみましょう。':
 landscape==='bowl'?'A は本物の局所最小です。y を変えても、A のすぐ近くでは損失を減らせません。':
 origin==='near'?'A の近くから P に向かう様子に注目してください。「浅い谷が残る」に切り替え、同じ初期位置で比べましょう。':
 '点 A は横から見ると谷、奥行き方向では山です。「A ぴったり」と「A から少しずらす」で、動き始めるかどうかを予想しましょう。');
}
function pauseFlow(){cancelAnimationFrame(playing);playing=0;txt('go',+$('step').value===nSteps?'▶ もう一度':'▶ 再生')}
function moveFlow(k){$('step').value=clamp(k,0,nSteps);pauseFlow();drawField()}
function resetFlow(){
 txt('warn','');
 for(let b of $('starts').children)b.setAttribute('aria-pressed',String(b.dataset.start===origin));
 for(let id of ['free','bowl'])$(id).setAttribute('aria-pressed',String(landscape===id));
 moveFlow(0)
}
$('go').onclick=()=>{
 if(playing){pauseFlow();return}
 if(+$('step').value===nSteps)$('step').value=0;
 let start=performance.now(),from=+$('step').value;
 txt('go','Ⅱ 一時停止');
 function frame(t){
  let k=Math.min(nSteps,from+Math.floor((t-start)/62));
  if(k!==+$('step').value){$('step').value=k;drawField()}
  if(k===nSteps){pauseFlow();return}
  playing=requestAnimationFrame(frame)
 }
 playing=requestAnimationFrame(frame)
};
$('step').oninput=()=>{pauseFlow();drawField()};
$('rate').oninput=$('lock').onchange=resetFlow;
$('back').onclick=()=>moveFlow(+$('step').value-1);
$('forward').onclick=()=>moveFlow(+$('step').value+1);
$('rewind').onclick=resetFlow;
for(let b of $('starts').children)b.onclick=()=>{origin=b.dataset.start;resetFlow()};
for(let id of ['free','bowl'])$(id).onclick=()=>{landscape=id;resetFlow()};
$('single').onclick=()=>{
 let x=$('fromX').valueAsNumber,y=$('lock').checked?0:$('fromY').valueAsNumber;
 if(!Number.isFinite(x+y)||Math.max(abs(x),abs(y))>limit){txt('warn','座標は −1.4 〜 1.4 の数値を入力してください。');return}
 chosen=[x,y];origin='custom';resetFlow()
};
$('field').onclick=e=>{
 const r=e.currentTarget.getBoundingClientRect();
 let x=(e.clientX-r.left-bounds.l)/bounds.size,y=(e.clientY-r.top-bounds.t)/bounds.size;
 if(Math.min(x,y)<0||Math.max(x,y)>1)return;
 $('fromX').value=((2*x-1)*limit).toFixed(2);$('fromY').value=((1-2*y)*limit).toFixed(2);$('single').onclick()
};
$('enlarge').onclick=()=>{
 let big=$('flowPanel').classList.toggle('wide');
 $('enlarge').setAttribute('aria-pressed',String(big));txt('enlarge',big?'元の大きさ':'地図を拡大');drawField()
};
for(let b of $('starts').children)b.setAttribute('aria-pressed',String(b.dataset.start===origin));

// The displayed weight u locates a plane, not a loss level.
function showSlice(){
 const h=+$('latitude').value/100,u=R*h,r=R*sqrt(Math.max(0,1-h*h));
 const bs=brush($('ball')),cs=brush($('circleSlice'));
 if(!bs||!cs)return;
 const c=palette;
 for(const s of [bs,cs]){
  const {W,H,poly,line,label,dot}=s,cx=W/2,cy=H*.5,a=Math.min(W*.355,H*.386),b=s===bs;
  const p=(f,w,t)=>[cx+a*f*cos(t),cy+(b?a*(.3*f*sin(t)-sqrt(.91)*w):a*f*sin(t))];
  const loop=(f,w,first=0,len=2*PI)=>seq(120,t=>p(f,w,first+t*len));
  dot(cx,cy,a,b?'#0d3944':'#132938',c.muted,1.4);
  if(b){
   for(let j=-4;j<=4;j++){
    let lat=j*.2;
    poly(loop(sqrt(1-lat*lat),lat),j===0?c.ink:c.main,1,null,j===0?.8:.4,[3,4])
   }
   for(let i=1;i<=5;i++){
    let ang=i*PI/6;poly(seq(100,t=>p(sin(t*PI),cos(t*PI),ang)),c.main,1,null,.3)
   }
   const p0=p(0,h,0),yy=p0[1];
   line([cx,cy-a],[cx,cy+a],c.ink,1,.45,[3,4]);
   label('u',cx,cy-a-14,c.ink,14);
   line([cx-a-6,yy],[cx+a+6,yy],c.rise,1.4,.9,[4,4]);
   poly(loop(r/R,h),null,0,'#27bfa5',.34);
   poly(loop(r/R,h,PI,PI),c.well,2,null,.76,[5,3]);poly(loop(r/R,h,0,PI),c.well,3.3);
   dot(cx,yy,3.8,c.rise);
   label('u = '+u.toFixed(3),cx,H-13,c.rise,13,'center',600);
  }else{
   line([cx-a-11,cy],[cx+a+11,cy],c.muted);
   line([cx,cy-a-7],[cx,cy+a+8],c.muted);
   label('y',cx+a+18,cy,c.ink);label('z',cx,cy-a-17,c.ink);
   if(r>0)poly(loop(r/R,0),c.well,3,'#124842');
   const end=p(r/R,0,-PI*.21);
   line([cx,cy],end,c.well,2.4);dot(cx,cy,3,c.ink);dot(...end,4,c.well);
   label('半径 '+r.toFixed(3),cx,H-13,c.well,13,'center',600)
  }
 }
 txt('heightValue',u.toFixed(3));$('latitude').setAttribute('aria-valuetext',u.toFixed(3));
 const spent=(.75*h*h).toFixed(3),left=(.75-Number(spent)).toFixed(3);
 txt('spent','u² = '+spent);txt('leftover','y² + z² = '+left);
 [...$('balance').children].forEach((el,i)=>el.style.width=[25,75*h*h,75*(1-h*h)][i]+'%');
 for(let b of $('latitudes').children)b.setAttribute('aria-pressed',String(+b.dataset.lat===h*100));
 txt('budget',abs(h)===1?'u² が残りの 0.75 をすべて使うので、y = z = 0。切り口は1点です。':h===0?'赤道では u² = 0。y と z だけで 0.75 を満たすので、半径は最大の約 0.866 です。':'y² + z² に残るのは約 '+left+'。輪の半径は約 '+r.toFixed(3)+' です。高さを変えたすべての輪を合わせると、球の表面になります。');
}
$('latitude').oninput=showSlice;
for(let b of $('latitudes').children)b.onclick=()=>{$('latitude').value=b.dataset.lat;showSlice()};

// All three runs use precisely the same recurrence as the contour experiment.
// Step k is the location after k updates. A switch at k changes update k+1.
function racePaths(hi,lo,k){
 return [()=>lo,()=>hi,i=>i<k?hi:lo].map(rule=>descentTrace(-1.3,0,'bowl',rule,true,40))
}
function lane(i,row,t,rate){
 const s=brush($('lane'+i));if(!s)return;
 const {W,H,line,label,dot,poly}=s,c=palette,tone=[c.main,c.rise,c.well][i];
 const X=x=>14+(W-28)*(x+1.4)/2.8,Y=v=>H-22-v*(H-43)/2.2;
 line([X(-1.4),Y(0)],[X(1.4),Y(0)],c.grid);
 label('L',12,12,c.faint,12);label('x',W-12,H-9,c.faint,12);
 const summit=cos(13*PI/9);
 line([X(summit),Y(1.36)],[X(summit),Y(0)],c.muted,1,.86,[3,4]);
 label('山頂',X(summit),Y(1.36)-9,c.faint,11);
 poly(seq(230,q=>{const x=-1.32+2.64*q;return [X(x),Y(loss(x))]}),c.faint,1.8);
 for(let [x,name] of [[A,'A'],[B,'B']]){
  let xx=X(x),yy=Y(loss(x));dot(xx,yy,3,c.well);
  label(name,xx,yy+15,c.ink,12,'center',600)
 }
 const p=row[t],z=row[Math.max(0,t-1)];
 if(p&&z){
  if(t>0){
   line([X(z.x),Y(z.val)],[X(p.x),Y(p.val)],tone,2,.88,[4,3]);dot(X(z.x),Y(z.val),4,c.paper,tone,1.5)
  }
  dot(X(p.x),Y(p.val),6,tone,c.ink,1.5);
  txt('read'+i,'x '+p.x.toFixed(3)+'　損失 '+p.val.toFixed(4));
 }else txt('read'+i,'表示範囲外');
 txt('lr'+i,'η '+rate.toFixed(2));
}
function redrawRace(){
 const hi=+$('fastRate').value/100,lo=+$('slowRate').value/100,at=+$('changeAt').value,k=+$('raceTime').value;
 const paths=racePaths(hi,lo,at);
 txt('bigVal',hi.toFixed(2));txt('smallVal',lo.toFixed(2));txt('atVal',at+' 回');
 txt('raceCount',k+' / 40');$('raceBack').disabled=k===0;$('raceNext').disabled=k===40;$('changeHere').disabled=k===40;
 txt('ruleDesc',at===40?'③ も40回すべて大きいままです。':at===0?'③ は1回目から小さい学習率です。':'③ は '+(at+1)+' 回目から '+lo.toFixed(2)+' に切り替わります。');
 let rates=[lo,hi,(k===0?at>0:k<=at)?hi:lo];
 paths.forEach((p,i)=>lane(i,p,k,rates[i]));
 const first=paths[1][1].x,top=cos(13*PI/9),lB=12*B*B-3;
 const goal=(path)=>{
  const p=path[k];if(!p)return '範囲外';
  const dist=abs(p.x-B);
  if(dist<.001&&abs(path[k-1].x-B)<.001)return 'B 付近でほぼ停止';
  if(abs(p.x-A)<.001)return 'A 付近';
  if(k>=3&&p.x>top&&[0,1,2].every(j=>(path[k-j].x-B)*(path[k-j-1].x-B)<0))return 'B をまたいで往復中';
  return p.x>top?'B 側':'A 側'
 };
 txt('raceNote',k===0?'まず「最初の一歩」で、大きい学習率の点が山頂の右に着くかを確かめましょう。':k===1?
 '② の着地点は x = '+first.toFixed(3)+'。山頂（約 −0.174）'+(first>top?'を一歩で越えました。':'の手前に残りました。')+' 更新は途中の高さを調べません。':
 '① '+goal(paths[0])+'　／　② '+goal(paths[1])+'　／　③ '+goal(paths[2])+'。'+(k<=at&&at>0?' ②と③はここまで同じ歩幅です。':''));
 txt('stability','B の近くでの倍率は、① が '+(1-lo*lB).toFixed(3)+'、② が '+(1-hi*lB).toFixed(3)+'。'+(hi*lB>2?'② では小さなずれが増幅されます。':'② でも B の十分近くならずれは縮みます。'));
 const s=brush($('raceHistory'),light);if(!s)return;
 const {X,Y,D,T}=axes(s,[-.6,40.6],[-1.4,1.4],[0,10,20,30,40],[-1,0,1],'重み x',x=>x,y=>y,34,42);
 s.line([X(0),Y(B)],[X(40),Y(B)],light.muted,1,.6,[4,4]);
 s.line([X(at),T],[X(at),D],light.well,1.2,.72,[4,4]);
 s.label('切替',clamp(X(at),74,s.W-30),13,light.well,12);
 paths.forEach((row,i)=>{
  let v=[light.main,light.rise,light.well][i];
  s.poly(row.slice(0,k+1).map((p,j)=>[X(j),Y(p.x)]),v,i===1?2.8:2,null,1,i===2?[4,4]:[]);
  if(row[k])s.dot(X(k),Y(row[k].x),i===2?3.2:5.2,v,light.paper,1)
 });
 s.label('更新回数',s.W/2,s.H-8,light.faint,12);
}
function stepControl(slider,button,redraw,delay){
 let frame=0;
 const range=$(slider),play=$(button),max=+range.max,title=play.textContent;
 function stop(){cancelAnimationFrame(frame);frame=0;play.textContent=+range.value===max?'▶ もう一度':title}
 function move(k){range.value=clamp(k,0,max);stop();redraw()}
 play.onclick=()=>{
  if(frame){stop();return}
  if(+range.value===max)move(0);
  let last=performance.now();play.textContent='Ⅱ 一時停止';
  function tick(now){
   const k=+range.value;
   if(now-last>delay(k)){range.value=k+1;last=now;redraw()}
   if(+range.value>=max)stop();else frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 };
 range.oninput=()=>move(+range.value);
 return {stop,move}
}
const race=stepControl('raceTime','runRace',redrawRace,k=>k<2?880:235);
$('raceBack').onclick=()=>race.move(+$('raceTime').value-1);
$('raceNext').onclick=()=>race.move(+$('raceTime').value+1);
for(let b of $('milestones').querySelectorAll('[data-update]'))b.onclick=()=>race.move(+b.dataset.update);
$('rateInit').onclick=()=>{$('fastRate').value=30;$('slowRate').value=6;$('changeAt').value=16;race.move(0)};
for(let id of ['fastRate','slowRate','changeAt'])$(id).oninput=()=>{race.stop();redrawRace()};
$('changeHere').onclick=()=>{$('changeAt').value=$('raceTime').value;redrawRace()};
$('sendRates').onclick=()=>{
 race.stop();landscape='bowl';origin='many';$('lock').checked=false;
 $('rate').value=$('fastRate').value;$('tailRate').value=$('slowRate').value;
 $('useTail').checked=true;$('tailStep').value=$('changeAt').value;resetFlow();location.hash='descent'
};
function tailControls(k,eta){
 const enabled=$('useTail').checked,after=+$('tailStep').value,low=+$('tailRate').value/100;
 $('tailControls').hidden=!enabled;
 txt('cutValue',after+' 回後');txt('lowValue',low.toFixed(2));
 $('switchNow').disabled=k>=nSteps||(enabled&&k>=after);
 txt('nextEta',k===nSteps?'更新終了':'次の学習率 '+(enabled&&k>=after?low:eta).toFixed(2));
 return enabled?j=>j<after?eta:low:()=>eta
}
$('useTail').onchange=$('tailStep').oninput=$('tailRate').oninput=()=>{pauseFlow();drawField()};
$('switchNow').onclick=()=>{
 $('useTail').checked=true;$('tailStep').value=$('step').value;drawField()
};

// Independent observations constrain a suffix of the weight vector.
// Keep every coordinate during descent; only the two drawings are projections.
function observeConfig(d,n,repeat){
 const q=repeat?0:Math.min(n-2,d-1),m=d-q-1;
 return {d,n,q,m,repeat}
}
function simulateWeights({d,m}){
 let seed=529;
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)+.5)/4294967296;
 return Array.from({length:36},(_,j)=>{
  const w=Array.from({length:d},()=>sqrt(-2*Math.log(random()))*cos(2*PI*random()));
  w[0]=0;
  const scale=(.28+.14*(j%6))/Math.hypot(...w);
  for(let i=1;i<d;i++)w[i]*=scale;
  w[0]=(Math.floor(j/6)-2.5)*.42;
  const row=[];
  for(let t=0;t<=150;t++){
   const x=w[0];let free2=0,observed2=0;
   for(let i=1;i<d;i++){if(i<=m)free2+=w[i]*w[i];else observed2+=w[i]*w[i]}
   const delta=x*x+free2+observed2-1;
   row.push({x,y:w[1],z:d>=3?w[2]:0,val:sq(delta)+.5*sq(x-.5)+2*observed2,
    success:m?Math.hypot(x-.5,Math.sqrt(free2)-R,Math.sqrt(observed2))<.03:Math.hypot(x-B,Math.sqrt(observed2))<.03,
    local:m===0&&Math.hypot(x-A,Math.sqrt(observed2))<.03});
   w[0]-=.08*(4*x*delta+x-.5);
   for(let i=1;i<d;i++)w[i]-=.32*(delta+(i>m?1:0))*w[i]
  }
  return row
 })
}
function projection(s,xy,rows,k,m){
 if(!s)return;
 const {W,H,dot,line,label,poly}=s,c=palette,a=Math.min(W-44,H-43)/2.44;
 const X=v=>W/2+v*a,Y=v=>H/2-v*a,pt=p=>xy?[X(p.x),Y(p.y)]:[X(p.y),Y(p.z)];
 for(let j of [-1,0,1]){
  line([X(j),Y(1.17)],[X(j),Y(-1.17)],j===0?c.muted:c.grid);
  line([X(-1.17),Y(j)],[X(1.17),Y(j)],j===0?c.muted:c.grid);
  if(j){label(j,X(j),Y(-1.17)+13,c.faint,11);label(j,X(-1.17)-11,Y(j),c.faint,11)}
 }
 label(xy?'x':'y',X(1.17)+12,Y(0),c.ink,13);
 label(xy?'y':'z',X(0),Y(1.17)-11,c.ink,13);
 const mark=(x,y,color=c.well)=>dot(X(x),Y(y),7,color,c.paper);
 if(!m){mark(xy?B:0,0);if(xy)mark(A,0,c.rise)}
 else if(m===1){for(let s of [-R,R]){if(xy)mark(.5,s);else mark(s,0)}}
 else if(xy)line([X(.5),Y(-R)],[X(.5),Y(R)],c.well,5);
 else {
  if(m>=3)dot(X(0),Y(0),R*a,'#13615d88',null);
  poly(seq(120,t=>[X(R*cos(2*PI*t)),Y(R*sin(2*PI*t))]),c.well,2.2)
 }
 for(let row of rows){
  if(k)poly(row.slice(0,k+1).map(pt),'#b1c7d9',1,null,.45);
  dot(...pt(row[0]),2.1,c.paper,c.faint,1)
 }
 for(let row of rows)dot(...pt(row[k]),3.6,'#ff97ad',c.paper,1.1)
}
let simKey='',paths36;
function renderSim(){
 const cfg=observeConfig(+$('weightNum').value,+$('sampleNum').value,$('duplicate').checked);
 const {d,n,q,m,repeat}=cfg,k=+$('simTime').value;
 if(simKey!==d+':'+m){paths36=simulateWeights(cfg);simKey=d+':'+m}
 txt('simCount',k+' / 150');txt('showP',d+' 個');txt('showN',n+' 件');
 for(let b of $('sampleCases').children)b.setAttribute('aria-pressed',String(d===4&&!repeat&&+b.dataset.n===n));
 const form=['1点 B','2点','円周','球面'][m]||((m-1)+'次元の球面');
 const hint=d===4?['','u = 0','u = z = 0','u = z = y = 0'][q]:('末尾 '+q+' 個の重みを 0 に近づける');
 const extra=n-2-q;
 html('rules','<b>大域解は '+form+'。</b> '+(q?'追加条件は '+hint+'。':'最初の2条件だけです。')+(extra?' 重複 '+extra+' 件はまとめています。':'')+
  (!m?' 全条件は両立せず、浅い谷 A が残ります。':' 損失 0 のまま動ける自由度は '+(m-1)+' です。'));
 projection(brush($('sideView')),true,paths36,k,m);
 projection(brush($('frontView')),false,paths36,k,m);
 const pts=paths36.map(row=>row[k]),avg=pts.reduce((v,p)=>v+p.val,0)/36;
 txt('arrivals','大域解の近く '+pts.filter(p=>p.success).length+' / 36 点'+(!m?'　局所解 A の近く '+pts.filter(p=>p.local).length+' / 36 点':'')+'　平均損失 '+(avg<.0001?avg.toExponential(2):avg.toFixed(4))+'（近くの判定は距離 0.03 未満）');
 txt('shadowNote',m>=3?'正面の緑の円盤は、奥行きを重ねた影です。円盤の内側に見える点も、他の重みまで含めると球面上にあり得ます。':m===2?'正面では円周、横からは縦の線分です。同じ最適解の集まりを、見る方向だけ変えています。':m===1?'残る選択は y の正負だけです。36点は二つの場所に重なっていきます。':'正面で A と B は重なります。横からは、浅い谷 A と深い谷 B に分かれて見えます。');
}
const simControl=stepControl('simTime','simStart',renderSim,k=>k<6?230:50);
$('simZero').onclick=()=>simControl.move(0);$('simEnd').onclick=()=>simControl.move(150);
for(let id of ['sampleNum','weightNum','duplicate'])$(id).oninput=()=>{simControl.stop();renderSim()};
for(let b of $('sampleCases').children)b.onclick=()=>{
 $('weightNum').value=4;$('sampleNum').value=b.dataset.n;$('duplicate').checked=false;simControl.stop();renderSim()
};

const pySrc="\"\"\"Small reproducible example for the Japanese loss-landscape notes.\npython -m pip install numpy scipy\nOPENBLAS_NUM_THREADS=1 python experiment.py 13\nOutput: runs13.json (all weights, loss, gradient, Hessian eigenvalues and directions).\n\"\"\"\nimport json\nfrom pathlib import Path\nimport numpy as np\nfrom scipy.optimize import minimize\nimport scipy\n\nimport sys\nn_points=int(sys.argv[1]) if len(sys.argv)>1 else 13\nif n_points not in (7,13,25,49):\n    raise ValueError('Choose 7, 13, 25 or 49 points')\nX = np.linspace(-1,1,n_points)[:,None]\nY = np.sin(2*np.pi*X) + .32*np.cos(3.5*np.pi*X-.2)\nWIDTHS=[1,2,3,4,6,8,12,16]\nN=20\n\ndef params(p,h):\n    return (p[:h].reshape(1,h), p[h:2*h], p[2*h:2*h+h*h].reshape(h,h),\n            p[2*h+h*h:3*h+h*h], p[3*h+h*h:-1].reshape(h,1), p[-1])\n\ndef initial(seed,h):\n    rng=np.random.default_rng(seed)\n    def w(m,n):\n        return rng.normal(0, np.sqrt(2/(m+n)), size=m*n)\n    return np.r_[w(1,h),rng.normal(0,.1,h),w(h,h),rng.normal(0,.1,h),w(h,1),0.]\n\ndef fg(p,h):\n    w,b,W,B,v,c=params(p,h)\n    s=np.tanh(X@w+b)\n    t=np.tanh(s@W+B)\n    err=t@v+c-Y\n    d=2*err/len(X)\n    dt=(d@v.T)*(1-t*t)\n    ds=(dt@W.T)*(1-s*s)\n    return np.mean(err*err), np.concatenate([(X.T@ds).ravel(),ds.sum(0),(s.T@dt).ravel(),dt.sum(0),\n                                         (t.T@d).ravel(),[d.sum()]])\n\ndef run(seed,h):\n    res=minimize(fg,initial(seed,h),args=(h,),jac=True,method='L-BFGS-B',\n        options=dict(maxiter=1800,gtol=1.e-10,ftol=1.e-15,maxcor=25,maxls=50))\n    p=res.x\n    # Differentiate the analytical gradient by the complex-step method.\n    H=np.empty((len(p),len(p)))\n    for k in range(len(p)):\n        q=p.astype(complex)\n        q[k]+=1.e-20j\n        H[:,k]=fg(q,h)[1].imag/1.e-20\n    assert np.allclose(H,H.T,atol=1.e-9)\n    lam,U=np.linalg.eigh((H+H.T)/2)\n    assert lam[-1]>0\n    flat=np.mean(abs(lam)<=lam[-1]*1.e-6)\n    return dict(h=h,seed=seed,p=len(p),loss=float(res.fun),grad=float(np.max(np.abs(res.jac))),\n                steps=int(res.nit),success=bool(res.success),flat=float(flat),\n                theta=p.tolist(),eig=lam.tolist(),steep=U[:,-1].tolist(),\n                gentle=U[:,np.argmin(abs(lam))].tolist(),second=U[:,-2].tolist())\n\ndef main():\n    print('numpy',np.__version__,'scipy',scipy.__version__,flush=True)\n    data=[]\n    for h in WIDTHS:\n        records=[run(seed,h) for seed in range(N)]\n        data+=records\n        losses=[r['loss'] for r in records]\n        print(h,records[0]['p'],sum(r['success'] for r in records),np.quantile(losses,[0,.5,1]),\n            sum(y<=1e-6 for y in losses),np.median([r['flat'] for r in records]),max(r['grad'] for r in records),flush=True)\n    Path(f'runs{n_points}.json').write_text(json.dumps(data,separators=(',',':')))\nif __name__=='__main__':\n    main()\n";
const runGroups={7:lossLandscapeRuns7,13:lossLandscapeRuns,25:lossLandscapeRuns25,49:lossLandscapeRuns49};
let sampleCount=13,data=runGroups[13],train=seq(12,t=>2*t-1);
for(let b of $('trainSizes').children)b.onclick=()=>{
 sampleCount=+b.dataset.size;data=runGroups[sampleCount];train=seq(sampleCount-1,t=>2*t-1);
 aggregate();network()
};
const widths=[1,2,3,4,6,8,12,16],meanMiddle=a=>{let b=a.slice().sort((x,y)=>x-y);return (b[9]+b[10])/2};
const sci=x=>x.toExponential(2).replace('e-','e−');
function predict(p,h,x){
 let a=Array.from({length:h},(_,i)=>Math.tanh(p[i]*x+p[i+h])),v=p[p.length-1];
 for(let j=0;j<h;j++){let z=p[2*h+h*h+j];for(let k=0;k<h;k++)z+=p[2*h+k*h+j]*a[k];v+=p[3*h+h*h+j]*Math.tanh(z)}
 return v
}
const target=x=>sin(2*PI*x)+.32*cos(3.5*PI*x-.2),testloss=(p,h)=>train.reduce((n,x)=>n+sq(predict(p,h,x)-target(x)),0)/train.length;
function status(r){return r.success?'最適化ソフトの終了基準を満たしました':r.steps===1800?'反復上限に達しました':'最適化が異常終了しました'}
for(let i=0;i<20;i++)$('seed').add(new Option('seed '+i,i));
function aggregate(){
 for(let b of $('trainSizes').children)b.setAttribute('aria-pressed',String(+b.dataset.size===sampleCount));
 txt('trainCaption','訓練データ'+sampleCount+'点');
 let st='';for(let h of widths){let a=data.filter(r=>r.h===h);
  st+='<tr>'+[h,a[0].p,sci(meanMiddle(a.map(r=>r.loss))),a.filter(r=>r.loss<=1e-6).length+' / 20',a.filter(r=>r.steps===1800).length+' / 20',(100*meanMiddle(a.map(r=>r.flat))).toFixed(1)+'%'].map(v=>'<td>'+v+'</td>').join('')+'</tr>'
 }html('tbody',st)
}
let hover=[];
function dots(r){
 let s=brush($('nnDots'),light);if(!s)return;
 let {W,H,g,col:c,dot,label,line}=s,m=W<520;
 let {X,Y,M,D,L,T}=axes(s,[-.5,7.5],[-24,1],[0,1,2,3,4,5,6,7],[0,-3,-6,-9,-12,-15,-18,-21,-24],'訓練 MSE',k=>String(widths[k]),k=>k?'1e'+k:'1',m?42:52,47);
 let w=(M-L)/8;g.fillStyle='#eaf4f0';g.fillRect(X(+$('width').value)-w*.46,T,w*.92,D-T);
 line([L,Y(-6)],[M,Y(-6)],c.well,1.6,.85,[6,5]);
 label('隠れ層の幅 h',W/2,H-7,c.faint,12);
 hover=[];
 let sel;
 for(let a of data){
  let i=widths.indexOf(a.h),x=X(i)+((a.seed*7%20)/19-.5)*w*.61,y=Y(Math.log10(a.loss));hover.push({x,y,a});
  if(a===r){sel=[x,y];continue}dot(x,y,m?2.8:4.1,'#4666bba3','#ffffffa6',.7)
 }
 dot(...sel,6.3,'#be5615','#fff',1.2)
}
$('nnDots').style.cursor='pointer';
$('nnDots').onclick=e=>{let rect=$('nnDots').getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,f=b=>sq(x-b.x)+sq(y-b.y),k=hover.reduce((p,c)=>f(p)<f(c)?p:c);
 if(f(k)>28*28)return;$('width').value=widths.indexOf(k.a.h);$('seed').value=k.a.seed;network()};
function network(){
 const id=+$('width').value*20+Number($('seed').value),r=data[id],h=r.h;
 const results=Object.keys(runGroups).map(n=>{
  const count=runGroups[n].filter(a=>a.h===h&&a.loss<=1e-6).length;
  const result=n+'点で '+count+'回';
  return +n===sampleCount?'<b>'+result+'</b>':result
 });
 const capped=data.filter(a=>a.h===h&&a.steps===1800).length;
 html('fitSummary','幅 '+h+' で訓練 MSE が 10⁻⁶ 以下になった回数（各20回）<br>'+results.join('　／　')+'。<br>選択中の '+sampleCount+'点では '+capped+'回が反復上限に達しました。');
 txt('wout',h+'（'+r.p+'個）');$('width').setAttribute('aria-valuetext',h+' ユニット、'+r.p+' パラメータ');
 dots(r);let f=brush($('dataFit'),light),s=brush($('valley'),light);if(!f||!s)return;
 let p=seq(260,t=>[2*t-1,predict(r.theta,h,t*2-1)]),lim=Math.max(1.55,...p.map(a=>abs(a[1])*1.07)),step=Math.max(1,Math.floor(lim*.82));
 let a=axes(f,[-1.04,1.04],[-lim,lim],[-1,-.5,0,.5,1],[-step,0,step],'出力',x=>x,y=>y,35,43);
 f.poly(p.map(([x])=>[a.X(x),a.Y(target(x))]),light.well,2,null,1,[5,4]);
 f.poly(p.map(([x,y])=>[a.X(x),a.Y(y)]),light.main,2.7);
 train.forEach(x=>f.dot(a.X(x),a.Y(target(x)),4.3,light.ink,'#fff',1.3));
 f.label('入力 t',f.W/2,f.H-7,light.faint,12);
 let val=v=>seq(96,t=>{let d=(t-.5)*.32;return [d,testloss(r.theta.map((x,i)=>x+v[i]*d),h)]});
 let steep=val(r.steep),gentle=val(r.gentle),vals=[...steep,...gentle].map(t=>t[1]),lo=Math.min(...vals),hi=Math.max(...vals),sp=Math.max(1e-9,hi-lo),y0=Math.max(0,lo-.1*sp),y1=hi+.12*sp,ys=seq(3,q=>q*(y1-y0)+y0);
 let b=axes(s,[-.16,.16],[y0,y1],[-.15,0,.15],ys,'訓練 MSE',x=>x,y=>y1>.01&&y1<1e3?y.toFixed(clamp(2-Math.floor(Math.log10(sp)),1,6)):y.toExponential(1),56,43);
 s.poly(steep.map(([x,y])=>[b.X(x),b.Y(y)]),light.rise,2.7);
 s.poly(gentle.map(([x,y])=>[b.X(x),b.Y(y)]),light.well,2.8,null,1,[6,4]);
 s.dot(b.X(0),b.Y(steep[48][1]),4.4,light.ink);s.label('学習終了点からの移動量',s.W/2,s.H-7,light.faint,12);
 let checkMSE=0;
 for(let i=0;i<96;i++){const x=(i+.5)/48-1;checkMSE+=sq(predict(r.theta,h,x)-target(x))/96}
 html('rDesc','<b>幅 '+h+'・seed '+r.seed+'・訓練 '+sampleCount+'点</b>　訓練 MSE は <b>'+sci(r.loss)+'</b>、確認用96点の MSE は <b>'+sci(checkMSE)+'</b>。'+fmt(r.steps)+' 反復で'+status(r)+'。<br>曲率がほぼ 0 の方向は、'+r.p+' 方向のうち <b>'+Math.round(r.p*r.flat)+' 方向</b>（'+(100*r.flat).toFixed(1)+'%）。勾配の絶対値の最大は '+sci(r.grad)+' です。');
}
$('width').oninput=$('seed').onchange=network;
function save(name,text,mime){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('py').onclick=()=>save('experiment.py',pySrc,'text/plain;charset=utf-8');
$('csv').onclick=()=>save('runs'+sampleCount+'.csv',['train_points,width,seed,n_params,train_mse,grad_inf,iterations,solver_success,near_zero_fraction,lambda_min,lambda_max',...data.map(r=>[sampleCount,r.h,r.seed,r.p,r.loss,r.grad,r.steps,r.success,r.flat,r.eig[0],r.eig[r.eig.length-1]].join(','))].join(String.fromCharCode(10)),'text/csv;charset=utf-8');
function all(){hero();drawField();slices();routes();network();showSlice();redrawRace();renderSim()}
// The source is expanded so that a no-script printout is complete.
const notes=Array.from(document.querySelectorAll('main details'));
if(!window.matchMedia || !window.matchMedia('print').matches)notes.forEach(el=>el.open=false);
let noteState=null;
window.addEventListener('beforeprint',()=>{
 if(noteState===null)noteState=notes.map(el=>el.open);
 notes.forEach(el=>el.open=true);
 pauseFlow();halt();race.stop();simControl.stop();
 txt('print-flow',(landscape==='free'?'奥にも下れる':'浅い谷が残る')+
   ($('lock').checked?'・y 固定':'')+'　学習率 '+$('eta').textContent+($('useTail').checked?' → '+$('lowValue').textContent+'（'+$('cutValue').textContent+'）':'')+'　'+$('steps').textContent+' 回　'+$('progress').textContent);
});
window.addEventListener('afterprint',()=>{
 if(noteState!==null)notes.forEach((el,i)=>el.open=noteState[i]);
 noteState=null;resized()
});
aggregate();selectDim(0);all();
let observe=0;
function resized(){cancelAnimationFrame(observe);observe=requestAnimationFrame(all)}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(resized).observe(document.querySelector('main'));
else window.addEventListener('resize',resized);
let sections=Array.from(document.querySelectorAll('section'));
function nav(){let current=sections.filter(el=>el.getBoundingClientRect().top<window.innerHeight*.29).pop()||sections[0];document.querySelectorAll('aside nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+current.id))}
window.addEventListener('scroll',nav,{passive:true});nav();
})();
