/* Diagram coordinates are in a fixed viewBox. Keep the same axes before and after reveal. */
const SeminarPlot = (() => {
  'use strict';
  const ink='#113e4a',muted='#4b6871',gold='#db6121',green='#007661',blue='#006d96';
  const colors=[blue,'#526776','#bb4b1d','#8d367e'];
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const q=x=>+x.toFixed(2);
  const pair=([x,y])=>q(x)+','+q(y);
  const path=(pts,stroke,w=2,dash='',fill='none')=>
    `<path d="M${pts.map(pair).join('L')}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
  const dot=(x,y,r,fill,stroke='#fff')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  const text=(x,y,t,align='middle',size=17,c=ink,bold=500)=>
    `<text x="${q(x)}" y="${q(y)}" fill="${c}" text-anchor="${align}" font-size="${size}" font-weight="${bold}">${t}</text>`;
  function wrap(title,inner) {
    return `<svg role="img" aria-label="${title}" viewBox="0 0 680 360" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }
  function seedling(){
    let out='<rect x="30" y="15" width="620" height="330" rx="22" fill="#eff7f1"/>';
    out+='<ellipse cx="275" cy="318" rx="121" ry="10" fill="#d7e6de"/>';
    out+=`<path d="M273 248 Q320 174 267 90 Q262 68 288 48" stroke="#19664b" stroke-width="8" fill="none"/>
     <path d="M284 191 Q218 197 174 127 Q261 121 284 191" fill="#4b9b62"/>
     <path d="M283 164 Q296 97 387 102 Q350 179 283 164" fill="#1b775e"/>
     <path d="M268 89 Q212 98 192 36 Q247 31 268 89" fill="#218052"/>
     <path d="M272 76 Q277 34 342 36 Q322 79 272 76" fill="#76ac43"/>
     <path d="M272 87 L204 44 M275 74 L328 43 M286 188 L184 133 M286 163 L376 110" fill="none" stroke="#c8dfae" stroke-width="2"/>
     <path d="M207 243 H345 L332 316 Q276 326 221 316Z" fill="#bf6237"/>
     <path d="M275 245 H345 L332 316 L278 321Z" fill="#a4452c" opacity=".4"/>
     <rect x="197" y="231" width="157" height="27" rx="6" fill="#e08045"/>
     <ellipse cx="275" cy="232" rx="77" ry="9" fill="#804329"/>`;
    out+=path([[120,36],[120,232]],muted,2);
    for(let i=0;i<=14;i++){
      const y=232-i*14;
      out+=path([[i%2?111:101,y],[120,y]],muted,2);
      if(i%2===0) out+=text(90,y+5,i,'end',15);
    }
    out+=text(110,263,'cm','middle',16);
    for(const [i,caption,c] of [[14,'測定値　14 cm',gold],[10,'予想　　10 cm',blue]]) {
      const y=232-i*14;
      out+=path([[122,y],[418,y]],c,2,'5 5')+dot(418,y,6,c)+text(441,y+7,caption,'start',21,c,680);
    }
    out+=text(437,190,'どちらの値にも','start',19,muted)+text(437,219,'不確かさがある。','start',19,muted);
    return wrap('日当たり5で測定14 cm、測る前の予想10 cm。',out);
  }
  function timeFace(){
    let out=dot(181,169,134,'#f3f8f6','#86b6a8');
    const pt=(h,r)=>[181+r*Math.sin(h*Math.PI/12),169-r*Math.cos(h*Math.PI/12)];
    for(let i=0;i<24;i++){
      out+=path([pt(i,i%3?126:118),pt(i,134)],muted,1.5);
      if(i%3===0) out+=text(...pt(i,97).map((x,j)=>x+j*6),i);
    }
    out+=text(182,175,'24 時間','middle',20,ink,700)+text(182,340,'一周すると元に戻る','middle',18,green,600);
    for(const [h,c] of [[23,gold],[1,blue]]){
      out+=dot(...pt(h,134),9,c)+text(...pt(h,157),h+'時','middle',17,c,650);
    }
    out+=text(505,65,'数直線に置くと？','middle',21,ink,650);
    out+=path([[368,165],[642,165]],muted,2);
    for(const h of [0,6,12,18,24]){
      const x=368+h/24*274;
      out+=path([[x,165],[x,175]],muted)+text(x,199,h);
    }
    for(const [h,c] of [[23,gold],[1,blue]]){
      const x=368+h/24*274;
      out+=dot(x,165,9,c)+text(x,142,h+'時','middle',17,c,650);
    }
    out+=text(505,256,'同じ時刻を','middle',18,muted)+text(505,283,'2通りに並べました。','middle',18,muted);
    return wrap('時計と数直線に23時と1時を置く',out);
  }
  function rows(){
    let out='';
    ['鉢','光','水','草丈'].forEach((v,j)=>{out+=text(105+156*j,42,v,'middle',18,green,650);});
    for(let i=0;i<5;i++) {
      const y=76+54*i,v=1+2*i;
      out+=`<rect x="36" y="${y-18}" width="608" height="48" rx="9" fill="${i%2?'#f9f9f5':'#eaf4f2'}"/>`;
      out+=text(105,y+12,'ABCDE'[i],'middle',18);
      for(let j=0;j<2;j++){
        out+=text(216+156*j,y+12,v,'middle',18);
        out+=path([[240+j*156,y+6],[240+156*j+v*8,y+6]],j?blue:gold,10);
      }
      out+=text(573,y+12,(2+v*1.5)+' cm','middle',18,ink,650);
    }
    return wrap('5鉢の観測。光と水が各行で一致。草丈は3.5から15.5 cm。',out);
  }
  function chart(fig,id,show) {
    if(!show && id==='sprout') return seedling();
    if(!show && id==='clock') return timeFace();
    if(!show && id==='twins') return rows();
    const [x0,x1]=fig.x,[y0,y1]=fig.y;
    const L=58,R=647,T=48,B=273;
    const X=x=>L+(R-L)*(x-x0)/(x1-x0), Y=y=>B-(B-T)*(y-y0)/(y1-y0);
    const xs=seq(161,i=>x0+(x1-x0)*i/160);
    const ticks=(a,b,n)=>seq(n+1,i=>q(a+i*(b-a)/n));
    const yTicks=id==='target'?[0,.5,1,1.5,2]:id==='clock'?[-1,0,1,2,3,4,5]:ticks(y0,y1,[16,8,20,24].includes(y1-y0)?4:5);
    const xTicks=ticks(x0,x1,id==='clock'?4:5);
    let out=`<rect x="${L}" y="${T}" width="${R-L}" height="${B-T}" fill="#f3f8f7"/>`;
    out+=text(L,23,fig.yLabel,'start',17,ink,650)+text(R,334,fig.xLabel,'end',17,ink,650);
    for(const t of yTicks) out+=path([[L,Y(t)],[R,Y(t)]],t===0?'#799aa2':'#c9dedb',1)+text(L-10,Y(t)+6,t,'end',16);
    for(const t of xTicks) out+=path([[X(t),T],[X(t),B]],'#c9dedb',1,'4 4')+text(X(t),B+24,t,'middle',16);
    if(fig.shade) {
      const ps=xs.map(x=>fig.shade.fn(x));
      const edge=sign=>ps.map((p,i)=>[X(xs[i]),Y(p.mu+sign*1.96*p.sd)]);
      out+=path(edge(1).concat(edge(-1).reverse()),'none',0,'','#a4e1e2');
    }
    if(fig.paths) for(const draw of fig.paths){
      out+=path(draw.map((v,i)=>[X(i*.25),Y(v)]),'#784c9088',1.7);
    }
    if(id==='gap'){
      out+=`<rect x="${X(4.7)}" y="${T}" width="${X(5.3)-X(4.7)}" height="${B-T}" fill="#f9ce6680"/>`;
    }
    for(const l of fig.lines) out+=path(xs.map(x=>[X(x),Y(l.fn(x))]),colors[l.color],3.6,l.dash);
    for(const {x,label} of fig.bars){
      out+=path([[X(x),T],[X(x),B]],ink,1.6,label?'6 3':'2 3');
      if(label){
        const long=label.length>=3;
        out+=text(X(x),T-5,label,long&&x===x1?'end':'middle',16,ink,700);
      }
      if(show&&(!label||id!=='target')){
        for(const l of fig.lines) if(l.label) out+=dot(X(x),Y(l.fn(x)),5,colors[l.color]);
      }
    }
    fig.points.forEach(({x,y},i)=>{
      out+=dot(X(x),Y(y),7,gold);
      if(id==='removal')out+=text(X(x),Y(y)+(show?29:-15),'①②③'[i],'middle',18,ink,650);
    });
    let legend=[];
    if(fig.points.length)legend.push(['測定',gold,'','dot']);
    if(fig.shade)legend.push([fig.shade.label,'#81d1d3','','band']);
    if(fig.paths)legend.push(['曲線の例','#784c90','','line']);
    for(const l of fig.lines) if(l.label)legend.push([l.label,colors[l.color],l.dash,'line']);
    if(id==='gap')legend.push(['検証区間','#f9ce66','','band']);
    const width=legend.reduce((s,[v])=>s+v.length*15+55,0);
    let pos=(680-width)/2+8;
    for(const [name,c,dash,type] of legend){
      out+=type==='dot'?dot(pos+12,350,6,c):path([[pos,350],[pos+24,350]],c,type==='band'?10:3,dash);
      out+=text(pos+31,355,name,'start',15,ink,550);
      pos+=name.length*15+55;
    }
    return wrap(fig.xLabel+'と'+fig.yLabel+'。'+legend.map(a=>a[0]).join('、'),out);
  }
  return {chart};
})();
if(typeof module!=='undefined') module.exports=SeminarPlot;
