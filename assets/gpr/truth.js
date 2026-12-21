(() => {
  'use strict';
  const E=Experiment, C=TruthCharts, pairs=TruthPairs;
  const $=id=>document.getElementById(id);
  const all=selector=>[...document.querySelectorAll(selector)];
  const fmt=(v,d=2)=>Math.abs(v)<.5*10**(-d)?(0).toFixed(d):v.toFixed(d);
  const show=(v,d=3)=>Math.abs(v)>9999?v.toExponential(3):fmt(v,d);
  const press=(selector,key,value)=>all(selector).forEach(btn=>
    btn.setAttribute('aria-pressed',String(btn.dataset[key]===String(value))));
  const definitions=[
    ['bias','定数',-3,3,.5],['slope','傾き',-3,3,.5],
    ['peak','山の高さ',-3,3,.5],['center','中心',1,9,.25,'peak'],['width','幅',.25,3,.25,'peak'],
    ['wave','波の高さ',-3,3,.5],['period','周期',1,10,.5,'wave'],
    ['offset','B の効果',-3,3,.5,'two'],['cross','A と B',-3,3,.5,'two']
  ];
  const names=['定数','直線','山','波','B の効果','A と B'];
  const inputs={A:'A だけ',B:'B だけ',AB:'A と B',none:'なし'};
  let s, runs, r, selected, panel, pinned, actionDone, changed;
  const query=()=>({a:s.cursor,b:s.two?s.side:0});
  const pickPreset=()=> {
    const name=location.hash.slice(1);
    return Object.hasOwn(E.presets,name)?name:null;
  };
  function loadPreset(id) {
    s=E.start(id);
    selected=0;
    pinned=null;
    changed=actionDone=false;
    panel=({mix:'law',constant:'fit',alias:'data',noisy:'fit',hidden:'fit',extrapolate:'data'})[id];
    $('showTruth').checked=$('showBand').checked=$('showOther').checked=true;
    $('range').value=6;
    render();
  }
  function setPanel(name) {
    panel=name;
    press('[data-panel]','panel',name);
    for(const id of ['law','data','fit']) $(id+'Panel').hidden=name!==id;
  }
  function setCursor(a) {
    s.cursor=a;
    updateCrossSection();
  }
  function setMode(id) {
    history.replaceState(null,'','#'+id);
    loadPreset(id);
  }
  const presets={
    mix:['直線、山、波を重ねると？','まず波だけを消して、同じ場所で測った点と予測を比べます。','波を消す',()=>{s.wave=0;}],
    constant:['1点だけ見せたら、どんな式になる？','正解はどこでも 2.5。ℓ を動かすと、測定点から遠くの予測が変わります。','0点に戻す',()=>{s.n=0;}],
    alias:['5点とも正しいのに、波が消えた。','測定値はすべて0。山の頂点 A = 1.25 を知らせると、反対側の波も見えるでしょうか？','山を1点追加',()=>{s.n=6;}],
    noisy:['測定値にぴったり合えば成功？','実際のノイズは 1.2。まず想定を0から1.2に変え、正解との誤差を比べます。','想定を1.2に',()=>{s.assumed='1.2';}],
    hidden:['同じ A なのに答えは2通り。','','Bも渡す',()=>{s.inputs=s.inputs==='AB'?'A':'AB';}],
    extrapolate:['直線を学んだら、先も直線？','測ったのは A ≤ 5 だけ。まず A = 9 の予測を読み、右側を1点だけ測ります。','A = 9 を測る',()=>{s.cursor=9;insertReading();}]
  };
  function insertReading() {
    s.positions.splice(s.n,0,s.cursor);
    s.n++;
  }
  function compareNow() {
    if (!r.model) return;
    pinned={model:r.model,rmse:r.validation.truthRMSE,description:conditions(false),formula:equation()};
    $('unpin').hidden=$('pastKey').hidden=false;
    updateCrossSection();
  }
  function conditions(withSide=true){
    const length=r.model? r.model.length : '—';
    return `学習 ${r.train.length} 行　入力 ${inputs[s.inputs]}　実際の σ = ${r.sigma}　想定 σₙ = ${r.noise}　ℓ = ${length}`+
      (s.two && withSide?'　表示 B = '+s.side:'')+'　乱数 '+s.seed;
  }
  function equation() {
    const pieces=[
      [s.bias,''],[s.slope,'u'],[s.peak,`exp(−½((A − ${s.center}) / ${s.width})²)`],
      [s.wave,`sin(2πA / ${s.period})`],[s.two?s.offset:0,'B'],[s.two?s.cross:0,'uB']
    ];
    const active=pieces.filter(([v])=>v!==0);
    const parts=active.map(([v,t],i)=> (v<0?'− ':i?' + ':'')+(Math.abs(v)===1&&t?'':Math.abs(v))+t);
    return (s.two?'f(A, B)':'f(A)')+' = '+(parts.join(' ')||'0')+((s.slope||s.two&&s.cross)?'　　u = (A − 5) / 5':'');
  }
  function renderEquation() {
    const x=query(), values=E.terms(s,x);
    $('truthFormula').textContent=equation();
    $('parts').innerHTML=names.slice(0,s.two?6:4).map((name,i)=>
      `<div class="part">${name}<b>${fmt(values[i])}</b>${C.spark(a=>E.terms(s,{a,b:x.b})[i])}</div>`).join('');
    $('arithmetic').textContent=`A = ${x.a}`+(s.two?', B = '+x.b:'')+' での正解　'+
      values.slice(0,s.two?6:4).map(v=>v<0?'('+fmt(v)+')':fmt(v)).join(' + ')+' ≈ '+fmt(E.truth(s,x));
  }
  function renderControls(){
    press('[data-case]','case',s.id);
    const [title,tip,action]=presets[s.id];
    $('question').textContent=changed?'自分の条件で実験中　／　'+E.presets[s.id].title:title;
    const findings={
      mix:'正解の波を消すと、測る位置も乱数も同じまま、測定値と予測が変わります。',
      constant:'0点のときはどこでも同じ幅です。「次の位置を測る」で1点に戻し、帯の変化を見てみましょう。',
      alias:'山の近くは変わりました。右の山も同じ形だと判断できる材料は、まだありません。',
      noisy:'学習誤差は増えました。未測定の位置では、どちらが正解の直線に近いでしょう？',
      extrapolate:'右側の予測が大きく変わりました。遠くまで直線が続くことはGPRに教えていません。'
    };
    $('tip').textContent=changed?'設定を動かすと、4組の測定と予測を更新します。やり直すと例の初期条件に戻ります。':actionDone?(findings[s.id]||tip):tip;
    $('action').textContent=action;
    $('action').hidden=changed||actionDone;
    setPanel(panel);
    for(const [key,,,,,parent] of definitions) {
      $(key).value=s[key];
      $(key+'Val').textContent=s[key];
      if(parent) $(key).parentElement.hidden=!s[parent];
    }
    for(const key of ['design','inputs','assumed','length']) $(key).value=s[key];
    $('two').checked=s.two;
    for(const option of $('inputs').options) option.disabled=!s.two && option.value.includes('B');
    $('auto').checked=s.auto;
    $('length').disabled=!!r.search;
    $('length').value=r.model?.length??s.length;
    $('lengthVal').textContent=r.model?.length??s.length;
    $('scores').textContent=r.error?'この条件では学習できません。':r.search?
      'ℓ → 負の対数周辺尤度（小さい順に採用）　'+r.scores.map(({length,nll})=>
        (length===r.model.length?'★':'')+length+' → '+show(nll,2)).join('　'):
      s.auto?'異なる入力が2つ未満です。ℓ は決められないため手動値を使います。':'ℓ が短いほど、1点の影響が近くに限られます。';
    press('[data-level]','level',s.level);
    $('seedText').textContent='乱数の種　'+s.seed+'（4組で共通）';
    $('n').max=s.positions.length;
    $('n').value=s.n;
    $('size').textContent=s.n+' / '+s.positions.length;
    $('zero').disabled=$('back').disabled=s.n===0;
    $('next').disabled=$('all').disabled=s.n===s.positions.length;
    $('addHere').disabled=s.positions.length>=25;
    $('addHere').textContent=$('addHere').disabled?'追加は8回まで':'ここを測る';
    $('slice').hidden=!s.two;
    pairs.configure(s,r);
    $('pin').disabled=!r.model;
    $('unpin').hidden=!pinned;
    $('pastKey').hidden=!pinned;
    $('conditions').textContent=conditions()+(r.model?.jitter?'　計算安定化のため対角に 10⁻⁹ を加算':'');
    const prev=$('point').selectedIndex;
    $('point').innerHTML=r.train.map(({x,y},i)=>
      `<option>${i+1}　A = ${x.a}${s.two?'　B = '+x.b:''}　y = ${fmt(y)}</option>`).join('')||'<option>未測定</option>';
    $('point').disabled=!r.train.length;
    $('point').selectedIndex=Math.max(0,Math.min(prev,r.train.length-1));
    showReading();
    selected=Math.max(0,Math.min(selected,r.points.length-1));
    $('term').innerHTML=r.points.map(({x},i)=>
      `<option value="${i}">第${i+1}項　A = ${x.a} ${s.two?'　B = '+x.b:''}</option>`).join('')||'<option>項なし</option>';
    $('term').disabled=!r.points.length;
    $('term').selectedIndex=selected;
  }
  function showReading(){
    const row=r.train[$('point').selectedIndex];
    $('readingDetail').textContent=row?
      `正解 + σ × 乱数 ≈ ${fmt(row.f)} + ${r.sigma} × (${fmt(row.z)}) ≈ ${fmt(row.y)}`:'まだ測定はありません。';
  }
  function report(){
    const box=$('report');
    if (r.error) {
      const format=fmt(r.error.first)===fmt(r.error.second)?String:v=>fmt(v);
      box.innerHTML=`<strong>同じ入力に ${format(r.error.first)} と ${format(r.error.second)}。</strong>想定ノイズが0だと両立しません。見せる変数を増やすか、ばらつきを認めてみましょう。<button id="allowNoise">σₙ を0.6にする</button>`;
      $('allowNoise').onclick=()=>{s.assumed='0.6';panel='fit';custom();};
      return;
    }
    const val=r.validation;
    let message=s.n ? `<strong>学習誤差 ${show(r.training.readingRMSE)}　／　正解との誤差 ${show(val.truthRMSE)}</strong>　` :
      '<strong>0点。まだ測っていません。</strong> すべての位置で平均0、標準偏差2から始まります。';
    if(s.n) {
      if (s.inputs==='none') message+='入力の違いがないので、どこでも同じ予測です。';
      else if (s.two && !s.inputs.includes('B')) message+='B を切り替えても予測は同じです。誤差は両方の B を含みます。';
      else if (s.n===1 && !s.two) message+='点を1つだけ渡しました。「予測式を分解」で、1つの山の形が見えます。';
      else message+=`未測定の${r.test.length}行で正解が帯に入った割合は ${fmt(100*val.coverage,1)}%。`;
    }
    if(r.points.length<r.train.length) message+=' 重なった同じ値の行をまとめました。';
    box.innerHTML=message;
  }
  function options(sum=false) {
    return {s,r,sum,selected,limit:Number($('range').value),band:$('showBand').checked,
      other:pairs.paired(s) && $('showOther').checked, heater:pairs.heater(s),
      truth:$('showTruth').checked,old:sum?null:pinned?.model};
  }
  function plot(id){
    $(id).innerHTML=C.draw({id,width:Math.max(235,$(id).clientWidth),...options(id==='sumPlot')});
  }
  function updateCrossSection() {
    const x=query(), p=r.model?.predict(x), f=E.truth(s,x);
    for(const id of ['cursor','probe']){
      $(id).value=x.a;
      $(id+'Val').textContent=Number(fmt(x.a))===x.a?fmt(x.a):String(x.a);
    }
    press('[data-side]','side',s.side);
    pairs.update(s,r,$('showTruth').checked);
    const tile=(name,val)=>`<div>${name}<strong>${val}</strong></div>`;
    $('readout').innerHTML=tile('正解 f',$('showTruth').checked?fmt(f):'非表示')+
      tile('予測 μ',p?show(p.mu,2):'—')+tile('絶対誤差',p&&$('showTruth').checked?show(Math.abs(p.mu-f),2):'—')+
      tile('事後標準偏差',p?fmt(p.sd):'—');
    $('pinInfo').hidden=!pinned;
    if(pinned) {
      const sameLaw=pinned.formula===equation();
      const delta=sameLaw && r.validation?'　正解との誤差 '+show(pinned.rmse)+' → '+show(r.validation.truthRMSE):'';
      $('pinInfo').textContent='保存した予測（灰色） '+show(pinned.model.predict(x).mu,2)+delta+'　／　保存時の条件　'+pinned.description+
        (sameLaw?'':'　変更前の正解 '+pinned.formula);
    }
    plot('mainPlot');
    renderEquation();
    renderTerms();
  }
  function renderTerms() {
    const x=query();
    $('termSide').textContent=(s.two?'B = '+s.side+'　':'')+'入力 '+inputs[s.inputs];
    const ready=r.model && r.points.length;
    $('sumPlot').hidden=!ready;
    $('contribution').parentElement.hidden=!ready;
    $('sumPlot').nextElementSibling.hidden=!ready;
    document.querySelector('[data-zoom="sumPlot"]').disabled=!ready;
    if (!ready) {
      $('sumPlot').replaceChildren();
      $('contribution').replaceChildren();
      $('sumText').textContent=r.error?'想定ノイズと入力の矛盾を解消すると、各項を計算できます。':'測定が0点なので足す項も0個。平均は事前平均の0です。';
      return;
    }
    plot('sumPlot');
    const {p,rows}=E.explain(r.model,x);
    const current=rows[selected];
    $('sumText').innerHTML=`第${selected+1}項　k × α ≈ ${show(current.k)} × (${show(current.alpha)}) ≈ <b>${show(current.value)}</b><br>予測 μ ≈ ${show(current.value)} + 残り (${show(p.mu-current.value)}) ≈ <b>${show(p.mu)}</b>　／　分散 ≈ 4 − ${fmt(p.reduction,4)} ≈ ${fmt(p.variance,4)}`;
    $('contribution').innerHTML='<thead><tr><th>項</th><th>A</th>'+(s.two?'<th>B</th>':'')+
      '<th>測定値 y</th><th>係数 α</th><th>共分散 k</th><th>寄与 k × α</th><th>重み w</th></tr></thead><tbody>'+
      rows.map((row,i)=>`<tr class="${i===selected?'active':''}"><td><button data-row="${i}" aria-pressed="${i===selected}">${i+1}項</button></td><td>${row.x.a}</td>${s.two?'<td>'+row.x.b+'</td>':''}`+
        [row.y,row.alpha,row.k,row.value,row.w].map(v=>'<td>'+show(v)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  }
  function renderComparison() {
    const metric=(title,val,css='')=>`<span class="${css}">${title}<b>${val}</b></span>`;
    for(const [i,result] of runs.entries()){
      const button=$('set'+i);
      const v=result.validation;
      const chart=C.draw({id:'mini'+i,width:224,s,r:result,limit:Number($('range').value),small:true});
      button.setAttribute('aria-pressed',String(i===s.level));
      button.innerHTML=metric('データ '+(i+1),'σ = '+result.sigma)+chart+
        (v ? metric('学習誤差',result.training?show(result.training.readingRMSE):'—')+
          metric('正解との誤差',show(v.truthRMSE),'accuracy')+
          metric('別の測定との誤差',show(v.readingRMSE))+
          metric('帯に入った割合',fmt(100*v.coverage,1)+'%')+
          metric('想定 σₙ ／ ℓ',result.noise+' ／ '+result.model.length)
          :'<span>想定ノイズ0では矛盾します</span>');
    }
    $('compareNote').textContent='カードを選ぶと上の実験に反映します。紫の破線は正解、青は予測、点は学習用の測定値。'+
      (s.two?'図は B = '+s.side+' の断面で、誤差は両条件の集計です。':'')+
      (s.assumed==='match'?'ここでは GPR に実際のばらつきも教えています。':'想定ノイズは全組で '+s.assumed+' に固定しています。')+
      (s.auto?' ℓ の選択も組ごとに行います。':'');
  }
  function render(){
    runs=E.run(s);
    r=runs[s.level];
    renderControls();
    report();
    updateCrossSection();
    renderComparison();
  }
  function custom(){
    changed=true;
    render();
  }
  function reroll() {
    s.seed++;
    custom();
  }
  function exportData() {
    const a=document.createElement('a');
    const url=URL.createObjectURL(new Blob(['\uFEFF',E.csv(s,runs)],{type:'text/csv;charset=utf-8'}));
    a.href=url;
    a.download='GPR-'+s.id+'-seed'+s.seed+'.csv';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function zoom(source) {
    const sum=source==='sumPlot';
    $('zoomTitle').textContent=sum?'GPRの予測式を分解':'正解と予測の比較';
    $('zoomSettings').textContent=conditions()+'　予測位置 A = '+s.cursor+'　縦軸 ±'+$('range').value;
    const results=$('zoomResults');
    results.replaceChildren();
    function copy(node) {
      const clone=node.cloneNode(true);
      clone.removeAttribute('id');
      clone.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
      clone.querySelectorAll('input').forEach(el=>{
        if(!el.checked) el.parentElement.remove();
        else el.remove();
      });
      clone.querySelectorAll('button').forEach(el=>el.remove());
      results.append(clone);
    }
    copy(sum?$('sumPlot').nextElementSibling:$('mainPlot').previousElementSibling.querySelector('.legend'));
    if(sum) copy($('sumText'));
    else {
      copy($('readout'));
      if(pairs.paired(s)) copy($('pairRows').closest('table'));
      if(pinned) copy($('pinInfo'));
      copy($('report'));
    }
    const points=r.train.map(({x,y})=>'('+x.a+(s.two?', '+x.b:'')+', '+fmt(y)+')');
    $('zoomPoints').textContent=(sum||$('showTruth').checked?equation()+'　':'')+
      (points.length?'測定点 '+(s.two?'(A, B, y)':'(A, y)')+'　'+points.join('　'):'測定前');
    $('zoom').showModal();
    $('zoomPlot').innerHTML=C.draw({id:'zoomPlot',width:$('zoomPlot').clientWidth,...options(sum)});
    $('zoom').scrollTop=0;
    const scroller=$('zoomPlot').parentElement;
    scroller.scrollLeft=scroller.scrollWidth*s.cursor/10-scroller.clientWidth/2;
  }

  $('presets').innerHTML=Object.entries(E.presets).map(([id,p])=>{
    const preset=E.start(id);
    return `<button data-case="${id}">${C.spark(a=>E.truth(preset,{a,b:1}),56,30,4)}${p.title}</button>`;
  }).join('');
  $('parameters').innerHTML=definitions.map(([key,name,min,max,step,parent])=>
    `<div class="param ${parent?'sub':''}"><label for="${key}">${name}<output id="${key}Val"></output></label><input id="${key}" type="range" min="${min}" max="${max}" step="${step}"></div>`).join('');
  $('levels').innerHTML=E.levels.map((v,i)=>`<button data-level="${i}">${v}</button>`).join('');
  $('comparison').innerHTML=E.levels.map((v,i)=>`<button class="dataset" id="set${i}" data-level="${i}"></button>`).join('');
  all('[data-case]').forEach(btn=>btn.onclick=()=>setMode(btn.dataset.case));
  all('[data-panel]').forEach(btn=>btn.onclick=()=>setPanel(btn.dataset.panel));
  all('[data-side]').forEach(btn=>btn.onclick=()=>{
    s.side=Number(btn.dataset.side);
    renderControls();updateCrossSection();renderComparison();
  });
  all('[data-level]').forEach(btn=>btn.onclick=()=>{
    s.level=Number(btn.dataset.level);
    panel='data';
    custom();
  });
  all('[data-zoom]').forEach(btn=>btn.onclick=()=>zoom(btn.dataset.zoom));
  $('closeZoom').onclick=()=>$('zoom').close();
  $('zoom').onclose=()=>{ $('zoomResults').replaceChildren();$('zoomPlot').replaceChildren(); };
  $('action').onclick=()=>{
    compareNow();
    presets[s.id][3]();
    actionDone=true;
    render();
  };
  $('reset').onclick=()=>loadPreset(s.id);
  $('pin').onclick=compareNow;
  $('unpin').onclick=()=>{pinned=null;changed=changed||actionDone;renderControls();updateCrossSection();};
  $('edit').onclick=()=>{ setPanel('law'); $('lawPanel').scrollIntoView({block:'center'}); };
  for(const [id] of definitions) $(id).oninput=()=>{s[id]=Number($(id).value);custom();};
  $('two').onchange=()=>{
    s.two=$('two').checked;
    if(!s.two && s.inputs.includes('B')) s.inputs='A';
    s.side=1;
    pinned=null;
    custom();
  };
  $('design').onchange=()=>{
    s.design=$('design').value;
    s.positions=E.design(s.design);
    s.n=Math.min(s.n,s.positions.length);
    custom();
  };
  for(const id of ['inputs','assumed']) $(id).onchange=()=>{s[id]=$(id).value;custom();};
  $('auto').onchange=()=>{s.auto=$('auto').checked;custom();};
  $('length').oninput=()=>{s.length=Number($('length').value);custom();};
  $('point').onchange=showReading;
  $('reroll').onclick=$('drawAgain').onclick=reroll;
  $('seedReset').onclick=()=>{s.seed=42;custom();};
  $('export').onclick=exportData;
  $('n').oninput=()=>{s.n=Number($('n').value);custom();};
  $('zero').onclick=()=>{s.n=0;custom();};
  $('all').onclick=()=>{s.n=s.positions.length;custom();};
  $('back').onclick=()=>{s.n--;custom();};
  $('next').onclick=()=>{s.n++;custom();};
  $('addHere').onclick=()=>{insertReading();custom();};
  for(const id of ['cursor','probe','dial']) $(id).oninput=()=>setCursor(Number($(id).value));
  for(const id of ['mainPlot','sumPlot']) C.onPosition($(id),setCursor);
  for(const id of ['showBand','showTruth','showOther']) $(id).onchange=updateCrossSection;
  $('readWhy').onclick=e=>{
    e.preventDefault();
    $('pairGuide').open=true;
    $('pairGuide').querySelector('summary').focus({preventScroll:true});
    $('pairGuide').scrollIntoView({block:'start'});
  };
  $('keepPair').onclick=()=>{
    $('dial').focus({preventScroll:true});
    $('work').scrollIntoView({block:'start'});
  };
  $('range').onchange=()=>{updateCrossSection();renderComparison();};
  $('term').onchange=()=>{selected=$('term').selectedIndex;renderTerms();};
  $('contribution').onclick=e=>{
    const button=e.target.closest('button[data-row]');
    if(button){
      selected=Number(button.dataset.row);
      $('term').selectedIndex=selected;
      renderTerms();
      $('contribution').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    }
  };
  $('simple').onclick=()=>{
    setMode('constant');
    $('inside').scrollIntoView();
  };
  all('#guide a[href^="#"]').forEach(link=>link.onclick=event=>{
    event.preventDefault();
    setMode(link.hash.slice(1));
    $('work').scrollIntoView();
  });
  window.addEventListener('hashchange',()=>{
    const id=pickPreset();
    if(id){ loadPreset(id);$('work').scrollIntoView(); }
  });
  document.documentElement.classList.add('ready');
  loadPreset(pickPreset()||'mix');
  if(pickPreset()==='hidden') $('work').scrollIntoView({block:'start'});
  let frame;
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{plot('mainPlot');renderTerms();});
  });
})();
