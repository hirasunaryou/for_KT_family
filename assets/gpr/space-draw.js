/* SVGs use the same locations, covariance and signed terms as the numeric table. */
const SpaceDraw = ((M)=>{
  'use strict';
  const ink='#143e4b', green='#007564', gold='#e17828', purple='#914887', grid='#cfdfdf';
  const colors=['#116d9a','#c45825','#008373','#9a4d95','#756426','#5662bf'];
  const circled='①②③④⑤⑥';
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const f=n=>Number(n.toFixed(2));
  const xy=p=>p.map(f).join(',');
  const svg=(w,h,title,body)=>`<svg role="img" aria-label="${title}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const label=(x,y,str,anchor='middle',color=ink,size=14)=>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}">${str}</text>`;
  const line=(a,b,color,width=1,dash='')=>
    `<path d="M${xy(a)}L${xy(b)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
  const path=(points,color,width=2,dash='')=>
    `<path d="M${points.map(xy).join('L')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
  const circle=(x,y,r,fill,stroke='#fff',width=2)=>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const diamond=(x,y,r=7)=>`<path d="M${x},${y-r}l${r},${r} -${r},${r} -${r},-${r}Z" fill="#ffbc43" stroke="#233e45" stroke-width="2"/>`;
  const mapBox={x:53,y:27,size:340};
  function map(s) {
    const {x,y,size}=mapBox, unit=size/10;
    const X=a=>x+unit*a, Y=b=>y+size-unit*b;
    const [a,b]=s.rows[s.selected].x,[u,v]=s.q;
    const x0=X(a),y0=Y(b),qx=X(u),qy=Y(v);
    const flat=s.d===1;
    const fade=flat?'linearGradient':'radialGradient';
    const attrs=flat?`x1="${x}" x2="${x+size}" y1="0" y2="0"`:
      `cx="${x0}" cy="${y0}" r="${4*unit*s.width}"`;
    const stops=seq(101).map(i=>{
      const scaled=flat?(i/10-a)/s.width:i/25;
      return `<stop offset="${i/100}" stop-color="#15887e" stop-opacity="${Math.exp(-.5*scaled**2)}"/>`;
    }).join('');
    let out=`<defs><clipPath id="boundary"><rect x="${x}" y="${y}" width="${size}" height="${size}"/></clipPath>
      <${fade} id="density" gradientUnits="userSpaceOnUse" ${attrs}>${stops}</${fade}></defs>
      <rect x="${x}" y="${y}" width="${size}" height="${size}" fill="#eff6f5"/>
      <rect x="${x}" y="${y}" width="${size}" height="${size}" fill="url(#density)"/>`;
    for(let i=0;i<=10;i++) {
      out+=line([X(i),y],[X(i),Y(0)],'#779d9a66',.85)+line([x,Y(i)],[X(10),Y(i)],'#779d9a66',.85);
      if(i%2===0) out+=label(X(i),Y(0)+21,i)+label(x-15,Y(i)+5,i,'end');
    }
    out+=label(x,16,'水分 H₂'+(flat?'（使わない）':''),'start',flat?'#657884':green)
      +label(X(10),408,'日当たり H₁','end',green);
    out+='<g clip-path="url(#boundary)" stroke="#105c60" stroke-dasharray="5 4" opacity=".64">';
    for(let i=1;i<=3;i++){
      const r=unit*i*s.width;
      if(flat) for(const dir of [-1,1]) out+=line([x0+dir*r,y],[x0+dir*r,Y(0)],green,1.4,'5 4');
      else out+=circle(x0,y0,r,'none',green,1.4);
    }
    out+='</g>';
    if(flat) {
      out+=line([x0,y0],[x0,qy],ink,1.6,'4 5')+line([x0,qy],[qx,qy],ink,2.8);
    } else {
      out+=line([x0,y0],[qx,y0],purple,2,'5 4')+line([qx,y0],[qx,qy],purple,2,'5 4');
      out+=line([x0,y0],[qx,qy],ink,2.8);
    }
    for(let i=0;i<s.n;i++){
      const [h,k]=s.rows[i].x;
      if(i===s.selected) out+=circle(X(h),Y(k),17,'none',ink,1.6);
      out+=circle(X(h),Y(k),13,colors[i])+label(X(h),Y(k)+5,i+1,'middle','white',14);
    }
    const points=s.rows.slice(0,s.n);
    const coincides=points.some(({x:[h,k]})=>h===u && k===v);
    if(coincides) out+=circle(qx,qy,19,'none','#de8722',3);
    else out+=diamond(qx,qy,10);
    const [lx,ly]=[[0,-28],[0,29],[29,0],[-29,0],[23,23],[-23,-23],[23,-23],[-23,23]]
      .find(([dx,dy])=>qx+dx>=x && qx+dx<=x+size && qy+dy>=y && qy+dy<=y+size &&
        points.every(({x:[h,k]})=>Math.hypot(X(h)-qx-dx,Y(k)-qy-dy)>24))||[0,-25];
    out+=`<g style="paint-order:stroke;stroke:white;stroke-width:4px;font-weight:750">${label(qx+lx,qy+ly+5,'Q','middle',ink,16)}</g>`;
    return svg(430,415,'予測点Qと学習行の位置。色が濃いほど選択した行に近い',out);
  }
  // Fixed z scale for all partial sums of this fit, even if two large terms cancel.
  function mesh(model) {
    const size=32;
    let max=2.5;
    const heights=seq(size+1).map(i=>seq(size+1).map(j=>{
      const q=[i*10/size,j*10/size], z=[0];
      model.points.forEach(({x},k)=>{
        z.push(z[k]+model.alpha[k]*model.kernel(q,x));
        max=Math.max(max,Math.abs(z[k+1]),Math.abs(model.alpha[k]));
      });
      return z;
    }));
    return {size,heights,max:Math.ceil(max*2)/2};
  }
  function surface(s,model,meshData) {
    const {size,heights,max}=meshData;
    const angle=s.angle*Math.PI/180, c=Math.cos(angle),sn=Math.sin(angle);
    const P=(a,b,z=0)=>[250+30*((a-5)*c-(b-5)*sn),179-14*((a-5)*sn+(b-5)*c)-68*z/max];
    const X=(a,b)=>M.sumAt(model,[a,b],s.step);
    let out='';
    for(let i=0;i<=10;i++){
      out+=line(P(i,0),P(i,10),grid)+line(P(0,i),P(10,i),grid);
    }
    const blend=(target,t)=>'rgb('+target.map((v,i)=>Math.round([245,248,244][i]*(1-t)+v*t)).join(',')+')';
    const point=(i,j)=>P(i*10/size,j*10/size,heights[i][j][s.step]);
    for(let i=size-1;i>=0;i--) for(let j=size-1;j>=0;j--){
      const nodes=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
      const z=nodes.reduce((a,[u,v])=>a+heights[u][v][s.step],0)/4;
      const fill=blend(z>=0?[0,122,143]:[214,91,41],Math.min(1,Math.abs(z)/Math.min(2.3,max)));
      const pts=nodes.map(([u,v])=>xy(point(u,v))).join(' ');
      out+=`<polygon points="${pts}" fill="${fill}" stroke="#35666d" stroke-opacity=".3" stroke-width=".65"/>`;
    }
    const [a,b]=s.q,q=P(a,b,X(a,b));
    const cut=seq(101).map(i=>P(i/10,b,X(i/10,b)));
    out+=path(cut,'#ffffff',5)+path(cut,ink,2.5);
    out+=line(P(a,b),q,ink,1.7,'4 3')+diamond(...q,8);
    const origin=P(0,0), e1=P(10,0),e2=P(0,10);
    out+=line(origin,e1,ink,1.5)+line(origin,e2,ink,1.5);
    out+='<g style="paint-order:stroke;stroke:white;stroke-width:4px">'+
      label(origin[0],origin[1]+19,0)+label(e1[0]+7,e1[1]+38,'H₁ = 10','middle',green,15)
      +label(e2[0]-7,e2[1]+38,'H₂ = 10','middle',green,15)+'</g>';
    out+=label(10,20,'高さの範囲 ±'+max,'start','#526e74',13);
    return svg(500,326,'Qを通る切り口と予測の高さ。青は正、橙は負。'+s.step+'項の和',out);
  }
  const box={left:48,right:474,top:28,bottom:265};
  function graph(title,xMax,yMin,yMax,xTitle,yTitle,xTicks,yTicks) {
    const {left:l,right:r,top:t,bottom:b}=box;
    const X=x=>l+(r-l)*x/xMax, Y=y=>b-(b-t)*(y-yMin)/(yMax-yMin);
    let out=`<rect x="${l}" y="${t}" width="${r-l}" height="${b-t}" fill="#f4f8f7"/>`;
    for(const x of xTicks) out+=line([X(x),t],[X(x),b],grid,1,'4 4')+label(X(x),b+21,x);
    for(const y of yTicks) out+=line([l,Y(y)],[r,Y(y)],y===0?'#89aaaa':grid,y===0?1.6:1)+label(l-8,Y(y)+5,y,'end');
    out+=label(l,17,yTitle,'start',ink,15)+label(r,311,xTitle,'end',ink,15);
    const curve=(func,color,w,dash)=>path(seq(201).map(i=>[X(xMax*i/200),Y(func(xMax*i/200))]),color,w,dash);
    const end=extra=>svg(500,326,title,out+extra);
    return {X,Y,curve,end};
  }
  function slice(s,m,z) {
    const [a,b]=s.q;
    const {X,Y,curve,end}=graph('H₂を固定した断面',10,-z,z,'日当たり H₁','高さ',[0,2,4,6,8,10],[-z,-z/2,0,z/2,z]);
    let out=line([X(a),box.top],[X(a),box.bottom],ink,1.4,'4 4');
    for(let i=0;i<s.step;i++){
      const term=u=>m.alpha[i]*m.kernel([u,b],m.points[i].x);
      out+=curve(term,colors[i],2.4,'6 4')+circle(X(a),Y(term(a)),5,colors[i]);
    }
    const total=u=>M.sumAt(m,[u,b],s.step);
    out+=curve(total,ink,3.7)+diamond(X(a),Y(total(a)));
    return end(out);
  }
  function similarity(t,raw) {
    const {X,Y,curve,end}=graph('仮説値と学習行の近さ',10,0,1,'仮説値 H₁','近さ ρ',[0,2,4,6,8,10],[0,.25,.5,.75,1]);
    const p=t.at(raw);
    // Slice the two-dimensional kernel at the selected value of H2.
    const value=u=>t.m.kernel([u,...p.x.slice(1)],t.center);
    return end(line([X(t.center[0]),box.top],[X(t.center[0]),box.bottom],purple,1.6,'4 4')
      +curve(value,green,3.4)+diamond(X(p.x[0]),Y(p.k[0])));
  }
  function transform(t,mode,raw,pred) {
    const {X,Y,curve,end}=graph(pred?'Rから予測へ':'Rから仮説値へ',100,0,pred?2.2:10,'元の値 R',
      pred?'予測平均 μ':'仮説値 H',[0,20,40,60,80,100],pred?[0,.5,1,1.5,2]:[0,2,4,6,8,10]);
    let out=line([X(raw),box.top],[X(raw),box.bottom],ink,1.4,'4 4');
    for(let i=0;i<(pred?1:t.center.length);i++) {
      const color=pred?ink:(mode==='raw'||i===1)?green:purple;
      const value=r=>pred?t.at(r).mu:t.at(r).x[i];
      out+=curve(value,color,3.6,i?'5 4':'');
      out+=circle(X(30),Y(value(30)),6.5,color)+diamond(X(raw),Y(value(raw)));
    }
    if(pred) out+=circle(X(30),Y(2),5,gold);
    return end(out);
  }
  function scale(e,n,d) {
    const max=Math.max(1.5,...M.dims.flatMap(dim=>M.counts.map(rows=>e.trial(rows,dim).error)));
    const top=Math.ceil(max*2)/2;
    const {X,Y,end}=graph('列数ごとの未測定位置のRMSE',115,0,top,'測定した行数 N','誤差 RMSE',[1,30,60,90,115],seq(2*top+1).map(i=>i/2));
    let out=line([X(n),box.top],[X(n),box.bottom],ink,1.5,'3 4');
    for(const k of [...M.dims.filter(k=>k!==d),d]){
      const c=colors[M.dims.indexOf(k)];
      const coords=M.counts.map(j=>[X(j),Y(e.trial(j,k).error)]);
      out+=path(coords,c,k===d?3.6:1.8,k===d?'':'5 4');
      coords.forEach(([x,y],j)=>{
        out+=circle(x,y,k===d?5:3,c,'white',1);
        if(n===M.counts[j] && k===d) out+=circle(x,y,9,'none',ink,2);
      });
    }
    return end(out);
  }
  function locate(id,svg,event) {
    const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const clip=t=>Math.min(1,Math.max(0,t));
    const {size,x:left,y:top}=mapBox;
    if(id==='map') return [Math.round(100*clip((x-left)/size))/10,Math.round(100*clip(1-(y-top)/size))/10];
    const v=Math.round(100*clip((x-box.left)/(box.right-box.left)));
    return id==='slice'?v/10:v;
  }
  return {colors,circled,map,mesh,surface,slice,similarity,transform,scale,locate};
})(SpaceModel);
