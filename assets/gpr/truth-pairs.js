/* Two settings of B at one A. Keep the displayed condition separate from
   the columns used for fitting. Only the original law represents a heater. */
const TruthPairs = ((E)=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const text=(id,value)=>{$(id).textContent=value;};
  const paired=s=>s.id==='hidden' && s.two;
  const heater=s=>paired(s) && !s.bias && !s.peak && !s.wave &&
    s.slope===1 && s.offset===1.5 && s.cross===1;
  const sign=b=>b===1?'＋1':'−1';
  const power=b=>b===1?'入':'切';
  const side=(s,b)=>heater(s)?power(b)+'（'+sign(b)+'）':'B = '+sign(b);
  const signed=y=>(y>=.005?'＋':'')+(Math.abs(y)<.005?'0.00':y.toFixed(2)).replace('-','−');
  const input=(s,b)=>[s.inputs.includes('A')?'A='+s.cursor:'',s.inputs.includes('B')?'B='+sign(b):'']
    .filter(Boolean).join(' ')||'なし';
  function configure(s,r) {
    const active=paired(s), isRoom=heater(s), hasB=s.inputs.includes('B');
    for (const id of ['pairStory','pairData','otherKey','floorNote','keepPair']) $(id).hidden=!active;
    const buttons=$('slice');
    const group=active?$('pairSwitch'):$('minor');
    if(buttons.parentElement!==group) group.prepend(buttons);
    text('observedKey',active?(isRoom?power(s.side):sign(s.side))+'の測定':'測定値');
    buttons.querySelector('span').textContent=active?(isRoom?'電源 B':'表示 B'):'B の断面';
    buttons.querySelectorAll('button').forEach(btn=>{
      const b=Number(btn.dataset.side);
      btn.textContent=isRoom?power(b)+' '+sign(b):sign(b);
    });
    if(!active) {
      text('slopeHint','');
      return;
    }
    text('otherText',(isRoom?power(-s.side):sign(-s.side))+'の測定も表示');
    text('question',isRoom?'ヒーターのつまみだけで、室温の変化は読める？':'同じ A で、2つの条件を比べる');
    text('tip',isRoom?
      '毎回20℃から始め、10分後の室温の変化 y（℃）を測ります。電源 B が切なら1.50℃下がり、入ならつまみ A が効く架空の実験です。':
      '正解の式を変更中です。B の切り替えはグラフの表示だけを変えます。やり直すとヒーターの例に戻ります。');
    $('action').hidden=false;
    text('action',s.inputs==='A'?'Bも渡す':s.inputs==='AB'?'Bを隠す':'A と B を渡す');
    $('heater').toggleAttribute('hidden',!isRoom);
    $('heater').classList.toggle('on',s.side===1);
    $('switchLamp').setAttribute('cx',s.side===1?109:99);
    text('dialName',isRoom?'つまみ A':'入力 A');
    text('conditionLabel',isRoom?'電源 B':'条件 B');
    text('pairCount',s.n+' 回 × 2条件 ＝ '+r.train.length+' 行の測定');
    $('trainingPair').hidden=!s.n;
    text('pairDistance',hasB?
      'B が −1 と ＋1 なので、この2条件の距離は 2。GPRは両者を区別できます。':
      'B 列を隠すと、同じ A の2条件は距離 0。測定値 y は両方とも渡します。');
    text('addHere',$('addHere').disabled?'追加は8回まで':'ここを測る（2行）');
  }

  // Show a real pair from the data, separate from the potentially unmeasured query.
  function sample(s,r) {
    if(!s.n) {
      text('pairSample','未測定です。「ここを測る」で2条件を一緒に測ります。');
      $('observations').replaceChildren();
      return;
    }
    let i=0;
    for(let j=2;j<r.train.length;j+=2) {
      if(Math.abs(r.train[j].x.a-s.cursor)<=Math.abs(r.train[i].x.a-s.cursor)) i=j;
    }
    const a=r.train[i].x.a;
    text('pairSample',(a===s.cursor?'この A':'最も近い A')+' の学習データ（'+r.train[i].group+'回目）');
    const cell=(value,key)=>s.inputs.includes(key)?'<td>'+value+'</td>':'<td class="masked">隠す</td>';
    $('observations').innerHTML=[r.train[i+1],r.train[i]].map(({x,y})=>
      '<tr>'+cell(x.a,'A')+cell(sign(x.b),'B')+'<td>'+signed(y)+'</td></tr>').join('');
  }
  function insight(s,r,truth,mid) {
    if(r.error) return '同じ入力に異なる測定値があります。想定ノイズを増やすか、入力を変えてください。';
    if(!s.n) return 'まだ測っていないので、どちらの予測も事前平均の0です。';
    if(s.inputs==='none') return 'どの行も同じ入力。A と B の両方を変えても予測は同じです。';
    if(s.inputs==='B') return 'B だけを使うため、A を動かしても各条件の予測は変わりません。';
    if(s.inputs==='AB') return 'B 列も使って学習中。'+
      (heater(s)?'切と入を切り替え、青い線を見比べましょう。つまみが効くのは入のときだけです。':'2行の予測を比べてください。');
    const middle=truth?'2つの正解の中点は '+signed(mid)+(heater(s)?'℃':'')+'。':'';
    return middle+(heater(s)?'切と入を切り替えても青い予測は同じです。次に「Bも渡す」を押してみましょう。':
      'B を切り替えても入力は同じです。予測は1通りです。');
  }
  function update(s,r,truth) {
    if(!paired(s)) return;
    const isRoom=heater(s), x={a:s.cursor,b:s.side};
    $('dial').value=s.cursor;
    text('dialVal',s.cursor);
    $('needle').setAttribute('transform','rotate('+(s.cursor*26-130)+' 104 53)');
    text('room',isRoom&&truth?'20℃ → '+(20+E.truth(s,x)).toFixed(2)+'℃（正解）':'図は '+side(s,s.side)+' を表示');
    $('pairRows').innerHTML=[-1,1].map(b=>{
      const point={a:s.cursor,b}, p=r.model?.predict(point);
      return '<tr class="'+(b===s.side?'viewing':'')+'"><th scope="row">'+side(s,b)+'</th><td>'+input(s,b)+
        '</td><td>'+(truth?signed(E.truth(s,point)):'—')+'</td><td>'+(p?signed(p.mu):'—')+'</td></tr>';
    }).join('');
    const mid=(E.truth(s,x)+E.truth(s,{...x,b:-x.b}))/2;
    text('pairInsight',insight(s,r,truth,mid));
    sample(s,r);
    const floor=E.pairedFloor(r.test);
    let note='測定の回数と、GPRに渡す変数を別々に変えて比べてみましょう。';
    if(truth && r.validation && s.n) {
      note='検証の200行で、A だけを使う予測の誤差（RMSE）は、各 A で2つの正解の中点をぴったり当てても '+
        floor.toFixed(3)+'。今のモデルは '+r.validation.truthRMSE.toFixed(3)+' です。';
      if(isRoom && s.inputs==='A') note+='測定を何回増やしても、A だけではこの下限を下回れません。';
    }
    text('floorText',note);
    text('slopeHint',isRoom && truth && s.inputs==='A' && r.model && s.n?
      'つまみを1上げると、切の正解は変わらず、入の正解は0.40℃上がります。中点は0.20℃上がります。青い線はこの中点にどれだけ近いでしょう？':'');
  }
  return {paired,heater,configure,update};
})(Experiment);
