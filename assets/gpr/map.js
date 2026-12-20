(() => {
  'use strict';
  const M=SpaceModel, D=SpaceDraw, $=id=>document.getElementById(id);
  const all=sel=>Array.from(document.querySelectorAll(sel));
  const fmt=(v,n=3)=>(Math.abs(v)<.5*10**-n?0:v).toFixed(n);
  const signed=v=>v<0?'−'+fmt(-v):'+'+fmt(v);
  const num=v=>String(Number(v.toFixed(3)));
  const tag=i=>D.circled[i];
  const text=(id,str)=>{$(id).textContent=str;};
  const put=(id,html)=>{$(id).innerHTML=html;};
  const press=(selector,key,v)=>all(selector).forEach(el=>el.setAttribute('aria-pressed',String(el.dataset[key]===String(v))));
  function slider(parent,id,name,min,max,step,action) {
    $(parent).insertAdjacentHTML('beforeend',`<div class="slider"><label for="${id}"><span id="${id}Label">${name}</span><output id="${id}Value"></output></label>
      <input id="${id}" type="range" min="${min}" max="${max}" step="${step}"></div>`);
    $(id).oninput=()=>action(Number($(id).value));
  }
  function sync(id,v,unit='') {
    $(id).value=v;
    text(id+'Value',num(v)+unit);
  }

  let s=M.initial(), model, mesh, state;
  let mode='bell', raw=70, width=2;
  let n=30,d=2,seed=42,experiment=M.scaleExperiment(seed);

  function setupShared() {
    for(const id of ['mapBar','sumBar']){
      put(id,`<div class="row"><span>使う列</span><button data-d="1">H₁ だけ</button><button data-d="2">H₁ と H₂</button></div>
        <div class="row"><button data-n="-1">1行戻す</button><b class="rowCount"></b><button data-n="1">行を増やす</button></div>
        <button data-reset>やり直す</button>`);
    }
    all('[data-d]').forEach(btn=>btn.onclick=()=>{s.d=Number(btn.dataset.d);fit();});
    all('[data-n]').forEach(btn=>btn.onclick=()=>{
      s.n+=Number(btn.dataset.n);
      s.step=s.n;
      s.selected=s.n-1;
      fit();
    });
    all('[data-reset]').forEach(btn=>btn.onclick=()=>{s=M.initial();fit();});
    for(const [el,prefix] of [['position','map'],['sliceCtrl','cut']]) {
      for(const j of [0,1]) slider(el,prefix+j,['日当たり H₁','水分 H₂'][j],0,10,.1,v=>{
        s.q[j]=v; refresh();
      });
    }
    for(const [parent,id] of [['ruler','length'],['widthCtrl','length2']])
      slider(parent,id,'共通の幅 ℓ',.6,4,.1,v=>{s.width=v;fit();});
    slider('observation','y','出力 y',-3,3,.1,v=>{s.rows[s.selected].y=v;fit();});
    slider('angleCtrl','angle','見る角度',20,70,1,v=>{s.angle=v;sync('angle',v,'°');drawSurface();});
    $('snap').onclick=()=>{s.q=s.rows[s.selected].x.slice();refresh();};
    $('example').onclick=()=>{s.q=[5,6];s.selected=0;s.d=2;s.width=2;fit();};
    $('oneTerm').onclick=()=>{s.step=1;refresh();};
    $('prev').onclick=()=>{s.step--;refresh();};
    $('next').onclick=()=>{s.step++;refresh();};
    $('complete').onclick=()=>{s.step=s.n;refresh();};
    for(const host of ['dataTable','terms']) $(host).onclick=event=>{
      const btn=event.target.closest('[data-index]');
      if(!btn) return;
      s.selected=Number(btn.dataset.index);
      refresh();
      $(host).querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
  }
  function fit() {
    model=M.fit(s.rows.slice(0,s.n),s.d,s.width);
    mesh=D.mesh(model);
    renderSystem();
    refresh();
  }
  function refresh() {
    state=M.inspect(model,s.q,s.d);
    press('[data-d]','d',s.d);
    all('.rowCount').forEach(el=>el.textContent=s.n+'行');
    all('[data-n]').forEach(el=>el.disabled=Number(el.dataset.n)<0?s.n===1:s.n===s.rows.length);
    for(const key of ['map','cut']) s.q.forEach((v,j)=>sync(key+j,v));
    sync('length',s.width);sync('length2',s.width);sync('angle',s.angle,'°');
    sync('y',s.rows[s.selected].y,' cm');
    text('yLabel',tag(s.selected)+' の測定値 y');
    renderMap();
    renderSum();
  }
  function renderMap() {
    const row=state.rows[s.selected], [a,b]=row.x, [u,v]=s.q, flat=s.d===1;
    text('mapTitle',tag(s.selected)+' からの近さ　Q = ('+u+', '+v+')');
    put('map',D.map(s));
    text('shape',s.n+'行 × '+s.d+'列の入力');
    const bClass=flat?' class="off"':'';
    const table=state.rows.map(({x,y,k,distance},i)=>`
      <tr class="${i===s.selected?'selected':''}">
       <td><button style="--row:${D.colors[i]}" data-index="${i}" aria-label="${i+1}行目を選ぶ" aria-pressed="${s.selected===i}">${i+1}</button></td>
       <td>${x[0]}</td><td${bClass}>${x[1]}</td><td>${fmt(y,1)}</td><td>${fmt(distance,2)}</td>
       <td style="--fill:${k*100}%">${fmt(k)}</td>
      </tr>`).join('');
    put('dataTable',`<table><thead><tr><th>行</th><th>H₁</th><th${bClass}>H₂</th><th>出力 y</th><th>距離</th><th>近さ ρ</th></tr></thead><tbody>${table}</tbody></table>`);
    const dx=num(Math.abs(u-a)),dy=num(Math.abs(v-b));
    const diffs=flat?`横の差 ${dx}　縦は使わない`:`横の差 ${dx}　縦の差 ${dy}`;
    const equation=flat?dx:`√(${dx}² + ${dy}²)`;
    const factor=delta=>fmt(Math.exp(-.5*(delta/s.width)**2));
    const check=flat?'同じ日当たりなら水分が違っても近さは1。':
      `横の近さ ${factor(u-a)} × 縦の近さ ${factor(v-b)} ≈ ${fmt(row.k)}`;
    put('workings',`<b>${tag(s.selected)} と Q</b>　${diffs}<br>距離　${equation} ≈ <b>${fmt(row.distance,2)}</b><br>
      近さ　exp(−${fmt(row.distance,2)}² / (2 × ${s.width}²)) ≈ <b>${fmt(row.k)}</b><br><small>${check}</small>`);
    const closest=state.rows.map((r,i)=>Math.abs(r.distance-state.nearest)<1e-9?tag(i):'').filter(Boolean).join('・');
    put('mapReport',`<strong>Q にいちばん近いのは ${closest}　距離 ${fmt(state.nearest,2)}</strong>　
      出力 y は距離の計算に入りません。緑の破線は選んだ行から幅 ℓ の1倍、2倍、3倍の位置です。`);
  }
  function drawSurface() { put('surface',D.surface(s,model,mesh)); }
  function renderSum() {
    const complete=s.step===s.n;
    text('stage',s.step+' / '+s.n+' 項　'+(complete?'予測平均':'足し算の途中'));
    $('prev').disabled=s.step===0;
    $('next').disabled=$('complete').disabled=complete;
    text('sliceTitle','H₂ = '+s.q[1]+' で切る'+(s.d===1?'（H₂ は未使用）':''));
    drawSurface();
    put('slice',D.slice(s,model,mesh.max));
    const terms=state.rows.map(({alpha,k,term},i)=>`
      <button data-index="${i}" style="--row:${D.colors[i]}" aria-pressed="${s.selected===i}" class="${i>=s.step?'pending':''}">
       <span>${tag(i)} ${i>=s.step?'まだ足さない':alpha<0?'谷':alpha>0?'山':'平ら'}</span>
       <span>${fmt(alpha)} × ${fmt(k)}</span><b>${signed(term)}</b>
      </button>`).join('');
    put('terms',`<div class="termTitle">Q での高さ　係数 α × 近さ ρ　<small>項を選ぶと、その行の y を下で変更できます。</small></div>
      <div class="termList">${terms}</div>`);
    const prefix=M.sumAt(model,s.q,s.step);
    const functions=state.rows.map(({x:[a,b],alpha,term},i)=>{
      const diffs='(H₁ − '+a+')²'+(s.d===2?' + (H₂ − '+b+')²':'');
      return `<div class="functionRow ${i>=s.step?'inactive':''}" style="--row:${D.colors[i]}">
        <b>${tag(i)}</b><span>${signed(alpha)} exp(−[ ${diffs} ] / ${num(2*s.width**2)})</span>
        <b>${i<s.step?'→ '+signed(term):'まだ足さない'}</b></div>`;
    }).join('');
    put('expansion',`<h3>Σ を開くと、こうなる</h3>
      <small>左から、行、学習した関数の各項、Q での値。分母は 2ℓ² = ${num(2*s.width**2)} です。</small>
      <div class="functions">${functions}</div>`);
    const parts=state.rows.slice(0,s.step).map(({term},i)=>i===0?fmt(term):signed(term)).join(' ');
    put('sumReport',`Q = (${s.q.join(', ')})　<strong>${complete?'予測平均':'途中の高さ'}　${parts||'0'} ≈ ${fmt(prefix)} cm</strong>
      ${complete?'　事後標準偏差 '+fmt(state.p.sd)+' cm':'　全項を足した予測は '+fmt(state.p.mu)+' cm'}`);
  }
  function renderSystem(){
    function matrix(name,rows,digits){
      return '<table aria-label="'+name+'"><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+fmt(v,digits)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    }
    put('system',`<div>左から　K + 0.04 I　／　係数の列 α　／　測定値の列 y</div>
      <div class="matrixLine" tabindex="0" role="region" aria-label="係数を求める方程式">
       ${matrix('K + 0.04 I',model.C,2)} × ${matrix('係数',model.alpha.map(v=>[v]),3)} ≈ ${matrix('測定値',model.points.map(p=>[p.y]),1)}
      </div><small>左の行列の各行と、係数の列全体を掛け合わせます。表示は丸めています。</small>`);
  }
  function renderTransform() {
    const t=M.transformed(mode,width), p=t.at(raw);
    press('[data-mode]','mode',mode);press('[data-r]','r',raw);
    sync('raw',raw);sync('bellWidth',width);
    put('feature',D.transform(t,mode,raw,false));
    put('similarity',D.similarity(t,raw));
    text('similarityNote','横軸は H₁。破線は測った行の H₁ = '+fmt(t.center[0],2)+'。'+
      (mode==='both'?'H₂ = '+fmt(p.x[1],1)+' の断面です。':'緑の釣鐘の幅は '+width+'。'));
    put('prediction',D.transform(t,mode,raw,true));
    text('featureNote',mode==='raw'?'緑の直線　H₁ = R / 10':mode==='both'?'紫は山形の H₁、緑の破線は H₂ = R / 10':'紫の曲線　中心50、幅20の山形。丸は R = 30。');
    text('predictionNote','橙の丸は測定値。ひし形は今の予測。学習した係数 α = '+fmt(t.m.alpha[0]));
    const coords=x=>'('+x.map(v=>fmt(v,2)).join(', ')+')';
    put('transformReport',`測った 30 → ${coords(t.center)}　今の ${raw} → ${coords(p.x)}　距離 ${fmt(p.dist,2)}<br>
      <strong>近さ ${fmt(p.k[0])}　予測 ${fmt(p.mu)} cm</strong>　${mode==='bell'?'30 と 70 は入力が一致します。':'30 と 70 は違う入力です。'}`);
  }
  function setupTransform() {
    slider('rawCtrl','raw','元の値 R',0,100,1,v=>{raw=v;renderTransform();});
    slider('rawCtrl','bellWidth','GPR 側の幅 ℓ',.3,4,.1,v=>{width=v;renderTransform();});
    all('[data-mode]').forEach(btn=>btn.onclick=()=>{mode=btn.dataset.mode;renderTransform();});
    all('[data-r]').forEach(btn=>btn.onclick=()=>{raw=Number(btn.dataset.r);renderTransform();});
    $('resetTransform').onclick=()=>{mode='bell';raw=70;width=2;renderTransform();};
    renderTransform();
  }
  function renderScale(){
    press('[data-dim]','dim',d);press('[data-count]','count',n);
    const trial=experiment.trial(n,d);
    put('scale',D.scale(experiment,n,d));
    text('sizeTitle',n+'行 × '+d+'列の入力');
    const rCount=Math.min(15,n);
    put('tableSketch',`<div style="--cols:${d}" aria-hidden="true">${experiment.train.slice(0,rCount).map(r=>r.x.slice(0,d).map((x,i)=>
      `<i style="background:${i<2?'#087e72':'#7e8897'};opacity:${.28+.072*x}"></i>`).join('')).join('')}</div>
      <small>${n>rCount?'先頭15行を表示。':''} 緑は正解に効く列、灰色は無関係な列。</small>`);
    put('stats',`<small>正解との誤差（RMSE）</small><strong>${fmt(trial.error)}</strong>
      <span>最短距離の平均　${fmt(trial.nearest)}</span><span>事後標準偏差の平均　${fmt(trial.sd)}</span>`);
    text('seed','乱数の種 '+seed+'　共通の幅 ℓ = 2');
    const tip=d===1?'正解に必要な H₂ が欠けています。':d===2?'正解を決める2列がそろいました。':(d-2)+'列は、正解に関係がなくても距離に入ります。';
    put('scaleReport',`<strong>1行につき ${d} 個の差 → 1つの近さ。予測は ${n} 項の和。</strong>　${tip}　学習には ${n} × ${n} の行列を使います。`);
  }
  function setupScale() {
    put('dims',M.dims.map((k,i)=>`<button data-dim="${k}" style="--row:${D.colors[i]}">${k}列</button>`).join(''));
    put('counts',M.counts.map(k=>`<button data-count="${k}">${k}行</button>`).join(''));
    all('[data-dim]').forEach(btn=>btn.onclick=()=>{d=Number(btn.dataset.dim);renderScale();});
    all('[data-count]').forEach(btn=>btn.onclick=()=>{n=Number(btn.dataset.count);renderScale();});
    $('resample').onclick=()=>{experiment=M.scaleExperiment(++seed);renderScale();};
    $('resetScale').onclick=()=>{seed=42;n=30;d=2;experiment=M.scaleExperiment(seed);renderScale();};
    renderScale();
  }
  function linkChart(id) {
    const el=$(id);
    function move(event) {
      const v=D.locate(id,el.querySelector('svg'),event);
      if(id==='map') s.q=v;
      else if(id==='slice') s.q[0]=v;
      else {raw=v;renderTransform();return;}
      refresh();
    }
    el.onpointerdown=event=>{
      if(!event.isPrimary||event.button!==0) return;
      el.setPointerCapture(event.pointerId);
      move(event);
    };
    el.onpointermove=event=>{if(el.hasPointerCapture(event.pointerId)) move(event);};
  }
  function zoom(id) {
    const small=id==='map', scale=id==='scale', transform=['feature','similarity','prediction'].includes(id);
    text('zoomTitle',$(id).previousElementSibling.querySelector('h3').textContent);
    const settings=scale?$('sizeTitle').innerText+'　'+$('seed').innerText:
      transform?$('featureNote').innerText+'　R = '+raw+'　ℓ = '+width:
      [s.n+'行',s.d+'列','ℓ = '+s.width,'Q = ('+s.q.join(', ')+')',small?tag(s.selected)+' からの近さ':$('stage').innerText,
        ...state.rows.map(({x,y},i)=>tag(i)+' ('+x.join(',')+') y = '+y)].join('　');
    text('zoomSettings',settings+'　／　事前平均0、信号の標準偏差1、想定ノイズ0.2');
    const clone=$(id).firstElementChild.cloneNode(true);
    for(const node of clone.querySelectorAll('[id]')){
      const old=node.id;
      node.id='zoom-'+old;
      for(const attr of ['fill','clip-path'])
        clone.querySelectorAll('['+attr+'="url(#'+old+')"]').forEach(el=>el.setAttribute(attr,'url(#zoom-'+old+')'));
    }
    $('zoomPlot').replaceChildren(clone);
    $('zoomPlot').classList.toggle('square',small);
    const summary=small?['workings','mapReport']:scale?['dims','stats','scaleReport']:
      transform?['similarityNote','predictionNote','transformReport']:['expansion','sumReport'];
    text('zoomResults',summary.map(k=>$(k).innerText).join('　'));
    $('zoom').showModal();
    $('zoom').scrollTop=0;
    $('zoomPlot').parentElement.scrollLeft=0;
  }
  all('[data-zoom]').forEach(btn=>btn.onclick=()=>zoom(btn.dataset.zoom));
  $('closeZoom').onclick=()=>$('zoom').close();
  $('zoom').onclose=()=>$('zoomPlot').replaceChildren();
  setupShared();
  fit();
  setupTransform();
  setupScale();
  ['map','slice','feature','prediction'].forEach(linkChart);
  document.documentElement.classList.add('ready');
})();
