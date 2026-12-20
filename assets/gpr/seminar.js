(() => {
  'use strict';
  const cases=SeminarCases, $=id=>document.getElementById(id);
  const all=sel=>[...document.querySelectorAll(sel)];
  const text=(id,v)=>{$(id).textContent=v;};
  const number=i=>String(i+1).padStart(2,'0');
  const letter=i=>'ABC'[i];
  const byHash=()=>cases.findIndex(c=>'#'+c.id===location.hash);
  const phases=['予想する','図で確かめる','説明してみる'];
  let index=0, step=0, pick=null, c, current, projected=false;
  function resetShare() {
    text('copyStatus','');
    $('copyFallback').hidden=true;
  }
  function syncResult() {
    const v=Number($('slider').value);
    current=SeminarModel[c.id](v);
    text('value',v+c.knob[5]);
    $('default').disabled=v===c.knob[4];
    $('chart').innerHTML=SeminarPlot.chart(step?current.after:current.before,c.id,step>0);
    if(!step) {
      // The prediction stage must not contain data from a previous solution.
      for(const id of ['formula','setting','answer','why','stats','note','say','ask','tip']) $(id).replaceChildren();
      return;
    }
    text('answer',c.answer);
    text('why',pick===null?'':letter(pick)+' を選んだ方へ　'+c.why[pick]);
    $('why').hidden=pick===null;
    $('stats').innerHTML=current.stats.map(([k,value])=>'<div><span>'+k+'</span><b>'+value+'</b></div>').join('');
    text('note',current.note);
    text('formula',current.formula);
    text('setting',c.setting);
    if(step===2) {
      text('say',c.say);
      text('ask',c.ask);
      text('tip',c.coach);
      text('further',c.next+' →');
      $('further').href=c.href;
    }
  }
  function selected() {
    all('#choices button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===pick)));
    text('selected',pick===null?'口頭で予想しても進めます。':'予想は '+letter(pick)+'。ほかの人はどう考えましたか？');
  }
  function render() {
    resetShare();
    $('finish').hidden=true;
    $('calculation').open=$('coach').open=false;
    $('calculation').hidden=!step;
    $('think').hidden=step!==0;
    $('reveal').hidden=step!==1;
    $('explain').hidden=step!==2;
    // Keep the live values next to the graph while the group explains its result.
    (step===2?$('ask'):$('why')).after($('stats'));
    $('tune').hidden=!step;
    $('back').disabled=step===0;
    $('previous').disabled=index===0;
    $('skip').disabled=index===cases.length-1;
    text('number','問 '+number(index)+'　'+c.name);
    text('phase',(step+1)+' / 3　'+phases[step]);
    text('figTitle',step?'今の条件での計算':'予想の手掛かり');
    text('advance',['実験を開く →','自分の言葉で説明する →',index+1===cases.length?'振り返る →':'次の問いへ →'][step]);
    text('remaining',(index+1)+' / '+cases.length+' 問');
    $('board').dataset.step=step;
    syncResult();
    selected();
  }
  function focusBoard() {
    $('question').focus({preventScroll:true});
    $('board').scrollIntoView({block:'start'});
  }
  function openQuestion(i,focus=true) {
    if(i<0||i>=cases.length) return;
    index=i;c=cases[i];step=0;pick=null;
    text('question',c.title);text('setup',c.setup);
    text('action',c.action);
    const [label,min,max,interval,initial]=c.knob;
    text('knobLabel',label);
    Object.assign($('slider'),{min,max,step:interval,value:initial});
    $('choices').innerHTML=c.choices.map((v,j)=>`<button><b>${letter(j)}</b><span>${v}</span></button>`).join('');
    all('#choices button').forEach((btn,j)=>btn.onclick=()=>{pick=j;selected();});
    for(const [sel,n] of [['.paths a',Math.floor(i/3)],['#questions a',i]]) {
      all(sel).forEach((link,k)=>k===n?link.setAttribute('aria-current','step'):link.removeAttribute('aria-current'));
    }
    if(focus) history.replaceState(null,'','#'+c.id);
    render();
    if(focus) focusBoard();
  }
  function changeStep(delta) {
    if(!$('finish').hidden) {
      if(delta<0){$('finish').hidden=true;focusBoard();}
      return;
    }
    if(step===2 && delta>0){
      if(index+1<cases.length)openQuestion(index+1);
      else {
        $('finish').hidden=false;
        $('finish').querySelector('h2').focus();
        $('finish').scrollIntoView({block:'center'});
      }
      return;
    }
    if(step===0 && delta<0) return;
    step+=delta;
    if(step===0) $('slider').value=c.knob[4];
    render();
    focusBoard();
  }
  function toggleProject() {
    projected=!projected;
    document.body.classList.toggle('project',projected);
    text('project',projected?'投影を終了':'投影表示');
    $('project').setAttribute('aria-pressed',String(projected));
    focusBoard();
  }
  $('questions').innerHTML=cases.map((item,i)=>
    `<a href="#${item.id}" id="${item.id}"><b>${number(i)}</b> ${item.name}</a>`).join('');
  for(const a of all('.paths a,#questions a'))a.addEventListener('click',e=>{
    if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;
    e.preventDefault();openQuestion(cases.findIndex(item=>'#'+item.id===a.hash));
  });
  $('slider').oninput=syncResult;
  $('default').onclick=()=>{$('slider').value=c.knob[4];syncResult();};
  $('advance').onclick=()=>changeStep(1);
  $('back').onclick=()=>changeStep(-1);
  $('reset').onclick=()=>openQuestion(index);
  $('restart').onclick=()=>openQuestion(0);
  $('previous').onclick=()=>openQuestion(index-1);
  $('skip').onclick=()=>openQuestion(index+1);
  $('project').onclick=toggleProject;
  $('share').onclick=async()=>{
    resetShare();
    const item=c;
    const url=new URL(location.href);
    url.hash=item.id;
    try {
      await navigator.clipboard.writeText(url.href);
      if(item===c)text('copyStatus','予想や解答を含まないリンクをコピーしました。');
    } catch {
      if(item!==c)return;
      $('copyFallback').hidden=false;$('copyFallback').value=url.href;$('copyFallback').select();
      text('copyStatus','このリンクを選択してコピーできます。');
    }
  };
  $('expand').onclick=()=>{
    text('zoomTitle','問 '+number(index)+'　'+c.title);
    text('zoomSettings',c.setup+(step?'　'+c.setting+'　'+c.knob[0]+' '+$('value').textContent:''));
    $('zoomPlot').replaceChildren($('chart').firstElementChild.cloneNode(true));
    text('zoomResults',step?current.stats.map(row=>row.join(' ')).join('　')+'　'+current.note+'　'+current.formula:
      c.choices.map((str,i)=>letter(i)+'　'+str).join('　　 '));
    $('zoom').showModal();
    $('zoom').scrollTop=0;
    $('zoomPlot').parentElement.scrollLeft=0;
  };
  $('closeZoom').onclick=()=>$('zoom').close();
  $('zoom').onclose=()=>{
    for(const id of ['zoomTitle','zoomSettings','zoomPlot','zoomResults']) $(id).replaceChildren();
  };
  document.addEventListener('keydown',e=>{
    if(!projected||$('zoom').open||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey||e.repeat) return;
    if(e.key==='Escape')toggleProject();
    if(e.target.tagName==='INPUT')return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();changeStep(e.key==='ArrowLeft'?-1:1);
    }
  });
  window.addEventListener('hashchange',()=>{const i=byHash();if(i!==-1)openQuestion(i);});
  openQuestion(Math.max(0,byHash()),false);
  document.documentElement.classList.add('ready');
  if(byHash()!==-1)focusBoard();
})();
