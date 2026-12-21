/* Shared geometry for the main chart, four small multiples and term decomposition. */
const TruthCharts = (() => {
  'use strict';
  const blue='#00658c', purple='#8d3a80', ink='#294b59';
  const text=(x,y,str,align='middle')=>
    `<text x="${x}" y="${y}" text-anchor="${align}" fill="${ink}">${str}</text>`;
  const path=(coordinates,attrs)=>'<path d="M'+coordinates.map(p=>p.map(n=>n.toFixed(2)).join(',')).join('L')+'" '+attrs+'/>';
  const stroke=(color,width=1,dash='')=>
    `fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-linejoin="round"`;
  const dot=(x,y,r,fill,edge='white')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${edge}" stroke-width="1.6"/>`;
  function spark(f, w=140, h=54, limit=4, color=purple) {
    const points=Array.from({length:101},(_,i)=>[i*w/100,h/2-(h-4)*f(i/10)/(limit*2)]);
    return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <line x1="0" y1="${h/2}" x2="${w}" y2="${h/2}" stroke="currentColor" opacity=".25"/>
      ${path(points,stroke(color,w<100?2:2.4))}</svg>`;
  }
  function geometry(w,small=false) {
    const left=small?5:35,right=w-(small?5:15),top=small?6:19;
    const height=small?100:Math.max(184,Math.min(322,(right-left)*.423));
    return {w,left,right,top,height,bottom:top+height,h:top+height+(small?6:33)};
  }

  function draw({id,width,s,r,limit,selected=0,truth=true,band=true,old=null,sum=false,small=false,other=false,heater=false}) {
    const {w,left,right,top,height,bottom,h}=geometry(width,small);
    const X=a=>left+a*(right-left)/10;
    const Y=y=>top+height*(limit-y)/(2*limit);
    const b=s.two?s.side:0;
    const title=sum?'各カーネル項と合計':'正解の関数とガウス過程回帰の予測';
    const both=other && s.two && !sum;
    const view=heater?(b===1?'電源 入':'電源 切'):'B = '+b;
    let svg=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}${s.two?'、'+view:''}${both?'、白抜きはもう一方の測定':''}">
      <defs><clipPath id="clip-${id}"><rect x="${left}" y="${top}" width="${right-left}" height="${height}"/></clipPath></defs>
      <rect x="${left}" y="${top}" width="${right-left}" height="${height}" fill="#f3f8fa"/>`;
    if (!small) {
      for(let a=0;a<=10;a+=2){
        svg+=path([[X(a),top],[X(a),bottom]],stroke('#c8dfe2',1,'3 3'))+text(X(a),bottom+18,a);
      }
      for(let t=-2;t<=2;t++){
        const y=t*limit/2;
        svg+=path([[left,Y(y)],[right,Y(y)]],stroke('#c8dfe2'))+text(left-8,Y(y)+4,y,'end');
      }
      svg+=text(left,12,sum?'各項の値':heater?'室温の変化 y（℃）':'出力 y','start')+
        text(right,bottom+31,heater?'つまみ A':'入力 A','end');
      if(!sum && s.two) svg+=text(right,12,view,'end');
    }
    svg+=path([[left,Y(0)],[right,Y(0)]],stroke('#88aab2'));
    const count=small?100:200;
    const coords=Array.from({length:count+1},(_,i)=>({a:i*10/count,b}));
    const pred=r.model?coords.map(r.model.predict):null;
    let clipped=false;
    // Very large cancelling coefficients may extend far beyond the plotting area.
    // Clip the path to the plot and bound SVG coordinates to avoid renderer overflow.
    const yPixel=y=> {
      if(Math.abs(y)>limit) clipped=true;
      return Y(Math.min(limit*100,Math.max(-limit*100,y)));
    };
    const line=(fn,style)=>path(coords.map((x,i)=>[X(x.a),yPixel(fn(x,i))]),style);
    svg+=`<g clip-path="url(#clip-${id})">`;
    if (!sum && pred && band) {
      const edge=sign=>pred.map(p=>[X(p.x.a),yPixel(p.mu+sign*1.96*p.sd)]);
      svg+=path(edge(-1).concat(edge(1).reverse()),'fill="#6cc9dd" fill-opacity=".47"');
    }
    if(!sum && old) svg+=line(x=>old.predict(x).mu,stroke('#667382',2,'3 4'));
    if(sum && pred && r.model.points.length){
      const term=i=>pred[i].k[selected]*r.model.alpha[selected];
      svg+=line((x,i)=>pred[i].mu-term(i),stroke('#63778e',2.2,'6 4'));
      svg+=line((x,i)=>term(i),stroke('#bd5615',3.5));
    }
    if(pred) svg+=line((x,i)=>pred[i].mu,stroke(blue,small?2.5:3.4));
    if(!sum && truth) svg+=line(x=>Experiment.truth(s,x),stroke(purple,small?2:2.4,small?'4 3':'7 4'));
    svg+='</g>';
    if (!small) {
      const q={a:s.cursor,b};
      svg+=path([[X(q.a),top],[X(q.a),bottom]],stroke(ink,1.4,'4 4'));
      if(!sum && truth && Math.abs(Experiment.truth(s,q))<=limit)
        svg+=dot(X(q.a),Y(Experiment.truth(s,q)),4.5,purple);
      if(r.model){
        const p=r.model.predict(q);
        if(Math.abs(p.mu)<=limit) svg+=dot(X(q.a),Y(p.mu),6,'white',blue);
      }
    }
    if(!sum) {
      // Hollow circles keep the other observations visible without adding
      // another prediction or uncertainty band to the active cross-section.
      if(both) for(const {x,y} of r.train) {
        if(x.b===b) continue;
        if(Math.abs(y)>limit) {clipped=true;continue;}
        svg+=dot(X(x.a),Y(y),5.2,'white','#bf5519');
      }
      for(const {x,y} of r.train) {
        if(x.b!==b) continue;
        if(Math.abs(y)>limit) {clipped=true;continue;}
        svg+=dot(X(x.a),Y(y),small?3.4:5.2,'#ef7225');
      }
    }
    svg+='</svg>';
    if(clipped) svg+=small?'<small>表示範囲外あり</small>':
      `<small>縦軸は ±${limit}。範囲外は省略しています。${sum?'大きな正負の項が打ち消し合うことがあります。':'縦軸を広げて比較できます。'}</small>`;
    return svg;
  }
  function onPosition(box, setValue) {
    let dragging=false;
    function move(event){
      const rect=box.querySelector('svg').getBoundingClientRect();
      const {left,right}=geometry(Math.floor(rect.width));
      setValue(Math.max(0,Math.min(10,Math.round(800*(event.clientX-rect.left-left)/(right-left))/80)));
    }
    box.addEventListener('pointerdown',event=>{
      if(!event.isPrimary || event.button!==0) return;
      dragging=true;
      box.setPointerCapture(event.pointerId);
      move(event);
    });
    box.addEventListener('pointermove',e=>{if(dragging && e.isPrimary) move(e);});
    box.addEventListener('lostpointercapture',()=>{dragging=false;});
  }
  return {spark,draw,onPosition};
})();
