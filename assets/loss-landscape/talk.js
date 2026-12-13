'use strict';
(() => {
const $ = id => document.getElementById(id);
const text = (id, v) => { $(id).textContent = v };
const html = (id, v) => { $(id).innerHTML = v };
const pressed = (el, on) => el.setAttribute('aria-pressed', String(on));
const svg = (w,h,content) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${content}</svg>`;
const food = svg(316,100,`
 <g stroke-linejoin="round" stroke-linecap="round">
 <ellipse cx="78" cy="84" rx="63" ry="6" fill="#dce7df"/>
 <path d="M24 66C9 34 63 6 101 18Q140 24 132 67Q125 83 80 83T24 66" fill="#eea046" stroke="#98491e" stroke-width="2.5"/>
 <path d="M24 58C25 35 66 10 101 18Q130 23 132 48Q91 31 24 58" fill="#ffc671"/>
 <path d="M59 26Q41 36 49 54M84 21Q65 33 75 52M107 23Q91 35 103 51" fill="none" stroke="#ab5421" stroke-width="7"/>
 <path d="M62 26Q48 36 52 50M87 21Q73 33 78 49M110 23Q98 35 106 48" fill="none" stroke="#ffe0a1" stroke-width="5"/>
 <path d="M151 48H169M160 39V57" stroke="#45656a" stroke-width="3"/>
 <ellipse cx="236" cy="80" rx="61" ry="10" fill="#baddd7" stroke="#176b63" stroke-width="2"/>
 <path d="M276 36Q305 28 294 51Q288 62 270 60" fill="none" stroke="#176b63" stroke-width="7"/>
 <path d="M191 31Q190 80 235 80T279 31" fill="#86d3bf" stroke="#176b63" stroke-width="2.5"/>
 <ellipse cx="235" cy="31" rx="44" ry="10" fill="#fff7dc" stroke="#176b63" stroke-width="2.5"/>
 <ellipse cx="235" cy="33" rx="36" ry="6" fill="#a7501d"/>
 <path d="M203 50Q207 63 221 68" fill="none" stroke="white" stroke-width="4"/>
 <path d="M222 18Q227 14 222 9T222 2M241 18Q246 14 241 9T241 2" stroke="#458679" fill="none" stroke-width="2.4"/>
 </g>`);
const receipt = (label, a, b, total) => `<div class="receipt"><small>${label}</small>
 <div>パン <b>${a}個</b></div><div>紅茶 <b>${b}杯</b></div><div class="bill">合計 <strong>${total}円</strong></div></div>`;
function knobs(){
 const dots=Array.from({length:100},(_,i)=>`<circle cx="${246+(i%10)*14}" cy="${56+Math.floor(i/10)*14}" r="4.8" fill="#67dabb"/>`).join('');
 return svg(420,244,`<g text-anchor="middle" fill="#e5f4ff" font-weight="bold" font-size="18">
  <text x="101" y="26">重み 1個</text><text x="309" y="26">重み 100個</text>
  <text x="101" y="224">出力 1</text><text x="309" y="224">出力 1</text></g>
  <line x1="205" x2="205" y1="15" y2="228" stroke="#416072"/>
  <circle cx="101" cy="119" r="57" fill="#173649" stroke="#77e2c8" stroke-width="3"/>
  <path d="M101 119L128 88" stroke="#ffbc72" stroke-width="7" stroke-linecap="round"/><circle cx="101" cy="119" r="7" fill="#ffbc72"/>${dots}`);
}
function firstGuess(){
 let steps='';
 for(let i=0;i<=5;i++){
  const y=186-153*(1-.7**i);
  steps+=`<text x="${44+67*i}" y="214" text-anchor="middle" fill="#d7e5ef" font-size="16">${i}</text>`;
  if(i>0)steps+=`<path d="M${44+67*(i-1)} ${186-153*(1-.7**(i-1))} L${44+67*i} ${y}" stroke="#ffb677" stroke-width="3" stroke-dasharray="6 4"/>`;
  steps+=`<circle cx="${44+67*i}" cy="${y}" r="5" fill="#ffb677"/>`
 }
 return svg(420,242,`<path d="M44 33H388M44 33V186H388" stroke="#658092" fill="none"/>
 <g font-size="16" fill="#e6f4f9"><text x="44" y="21">目標 0.98</text><text x="18" y="192">0</text><text x="175" y="238">更新回数</text></g>
 ${steps}<text x="381" y="129" text-anchor="end" fill="#ffc389" font-size="19" font-weight="bold">直線の模型　0.81529</text>
 <text x="381" y="164" text-anchor="end" fill="#68e7c3" font-size="20" font-weight="bold">実際の答えは？</text>`)
}
const rounds=[
 {
 key:'price', title:'500円を当てたら、パンの値段も分かる？',
 intro:'パン1個と紅茶1杯で500円。紅茶が200円ならパンは300円です。では、紅茶が50〜350円のどこかとしか分からなかったら？　値段は1円刻みです。',
 preview:`<div class="receipt mainBill"><small>まなび喫茶　 /　 注文票 01</small>${food}<div>パン 1個 <b>？ 円</b></div><div>紅茶 1杯 <b>50〜350 円</b></div><div class="bill">合計 <strong>500円</strong></div></div>`,
 caption:'合計をぴったり再現する値段を考えます。',
 options:['パンは300円に決まる','300円以外でも合計が合う','まだ決められない'],
 prompts:['紅茶をいくらと仮定しましたか？','違う組み合わせを二つ作れますか？','どの値段を確かめたくなりましたか？'],
 reactions:['紅茶が200円ならその通り。まず「固定」を押し、次に少しだけ紅茶の範囲を広げてみましょう。','その二つの組み合わせの間にも、合計が合う値段はありますか？','紅茶の値札が読める場合と読めない場合を、同じ図で確かめられます。'],
 fallback:'パンを1円高くしたら、紅茶を1円安くできるでしょうか。範囲の端でも試してみましょう。',
 debate:'「パンを変えると誤差が増える」「変えてもゼロ」。両方の説明が成り立つ条件を探そう。',
 basic:'合計の話が、どうして「平らな谷底」になる？',
 plain:'ここでは、値段がネットの「重み」、予想した合計が「出力」、500円からのずれの大きさが「損失」です。パンの値段を一つ選ぶたびに、紅茶でできるだけ帳尻を合わせます。調整できる範囲が広がると、隣のパンの値段でも損失をゼロにできます。<br>失敗の大きさが負にならないだけなら、紅茶を固定したときのように底が一点でも構いません。ここで変えたのは紅茶の調整範囲です。実際のネットで重みを足したときの変化は、重みの働きによります。',
 advanced:'固定した断面と、残りを最適化した曲線',
 formula:'パンを x 円、紅茶を y 円、許す変化を r 円とします。固定なら |x − 300|。各 x で y を選べば <b>min |x + y − 500| = max(|x − 300| − r, 0)</b>（200 − r ≤ y ≤ 200 + r）。<br>もとの二変数の図で解をたどると x + y = 500 という線分です。線分を横切ると誤差が増えます。どの方向にも平らという意味ではありません。図は1円ごとの値を線で結んでいます。',
 link:'valleys', more:'三つの谷が広がる実験', render:showPrice
 },
 {
 key:'data',title:'レシートをもう1枚。単価を絞れるのはどっち？',
 intro:'パン1個と紅茶1杯で500円。同じ店で単価は変わらず、割引もありません。下のどちらか1枚だけを追加で見られます。',
 preview:`<div class="pair">${receipt('ア　両方を2倍',2,2,'1,000')}${receipt('イ　パンを追加',2,1,'800')}</div>`,
 caption:'1枚目と合わせて、パンと紅茶の単価を一つに絞りたい。',
 options:['アでもイでも決まる','イなら決まる','アなら決まる','まだ決められない'],
 prompts:['2枚あれば、どんな注文でもよいでしょうか？','2枚の差を取ると、何が残りますか？','どちらも2倍になったとき、何が分かりますか？','パン200円と300円の両方を試してみましょう。'],
 reactions:['二つの値段に二つの式があれば決まりそうです。アの式を両辺とも2で割ってみてください。','イと1枚目の差はパン1個分。アの差には何が残りますか？','1,000円は金額が大きいぶん、よく絞れそうです。パンを100円動かすとどうでしょう？','二つの値段の候補をどちらも試すと、矛盾が出るのは片方の注文だけです。'],
 fallback:'パン200円・紅茶300円と、その逆の組み合わせを、アとイの両方で比べましょう。',
 debate:'同じ製品の写真を100枚増やすなら、同じ角度の連写と違う角度の撮影で、分かることはどう変わる？',
 basic:'同じ合計を覚えたら、新しい注文にも答えられる？',
 plain:'どちらの単価でも1枚目をぴったり再現できます。アはそれを2倍するだけ。イはパンを1個余計に買うので、1枚目の500円を引くとパン300円が残ります。<br>練習した組み合わせで誤差がゼロでも、初めて見る注文で答えが分かれることがあります。「どんなデータで確かめたか」が大切です。',
 advanced:'件数と独立な条件の数はどう違う？',
 formula:'1枚目は x + y = 500。アの 2x + 2y = 1000 は同じ制約で、係数行列のランクは1。イの 2x + y = 800 ならランクは2で、差し引くと x = 300。<br>この例では値段が一定で観測誤差はありません。独立で平均ゼロの測定ノイズがあるときは、同じ条件を繰り返して平均を取ることにも意味があります。',
 link:'same',more:'同じ訓練結果で新しい入力を試す',render:showData
 },
 {
 key:'distance',title:'1個ずつの動きが小さくなれば、全体も近くなる？',
 intro:'すべての重みを0から同じだけ動かして答えを1にします。1個ならそのまま、100個なら合計を10で割って答えます。100個のとき、出発点からの直線距離は？',
 preview:knobs(),caption:'各つまみが重みです。全体の距離は、各移動量を二乗して足し、平方根を取ります。横3・縦4なら距離は5です。',
 options:['1個のときより近くなる','距離は同じ','遠くなる','まだ決められない'],
 prompts:['1個の移動を何個分、どうまとめましたか？','「10で割る」をやめても同じでしょうか？','100個の移動を足していますか？','1個あたりの量と、全体の量を分けてみましょう。'],
 reactions:['1個ずつなら確かに近くなります。全体の距離にも同じことが言えるか、2本の棒を見比べましょう。','「そのまま足す」に変えると、同じ距離のままでしょうか？','各移動量の合計なら確かに増えます。ここで測る直線距離と比べましょう。','4個で試せば、1個の動きと全体の距離を手計算できます。'],
 fallback:'青の棒は重み1個分、緑の棒は全部をまとめた移動距離。二つの変化を別々に読んでみましょう。',
 debate:'「大きなモデルは少し動けば済む」と聞いたら、どの距離を測ったのか、どう聞き返す？',
 basic:'なぜ1個の動きと全体の距離が違う？',
 plain:'右へ3歩、上へ4歩行くと、歩いたのは合計7歩でも出発点からの直線距離は5歩。この三平方の計算を100方向で行います。<br>100個の合計を10で割って1を作るには、1個は0.1。直線距離は √(100 × 0.1²) = 1 です。合計をそのまま使うなら1個は0.01、距離は0.1になります。',
 advanced:'最短距離を決める出力の尺度',
 formula:'m 個の重みから f = (Σwᵢ) / c を作ります。原点から f = 1 への最短経路は重みを均等に動かす方向で、各成分は c/m、距離は c/√m です。c = √m なら距離は1、c = 1 なら 1/√m。<br>どちらの模型でも答えを保ったまま動ける自由度は m − 1。ここでは原点からの距離を測っています。講演のランダム初期値からの距離とは条件が違います。',
 link:'near',more:'100個のランダムな出発点を試す',render:showDistance
 },
 {
 key:'curve',title:'5回目の答えを、学習前に読めるのは？',
 intro:'部品を横に並べた数を「幅」と呼びます。正解は0.98。最初の傾きで作った直線の模型は、0から毎回、残りの30%だけ進みます。この予想に近いのは、どちらのネットでしょう？',
 preview:firstGuess(),caption:'実際の部品は、重みを大きく動かすと信号が頭打ちになります。出力は信号の合計を幅の平方根で割った値です。',
 options:['幅1のほうが予想に近い','幅100のほうが予想に近い','どちらも同じ','まだ決められない'],
 prompts:['部品が一つなら、動きも単純でしょうか？','幅を増やすと1個の重みはどう動きますか？','同じ目標なら途中の答えも同じでしょうか？','比べたいのは正解との距離？　直線の予想との距離？'],
 reactions:['部品が一つなら追いかけやすいですね。その一つが大きく動いたとき、最初の傾きは当てになるでしょうか。','1個の動きと、直線の予想からのずれを、同じ回で比べましょう。','最初の出力と目標は同じです。間の5回目と、出発時の0回目を見比べましょう。','予想したいのは、学習途中の緑と青の答えです。橙の値に近いのはどちらでしょう。'],
 fallback:'目標0.98までのずれと、橙の見積もりまでのずれを、別々に読んでください。',
 debate:'最後の精度が同じ二つの学習を比べるなら、どの時点を残す？　学習ログで確かめたいことを一つ挙げよう。',
 basic:'直線で予想したのに、なぜグラフは曲がる？',
 plain:'直線なのは「重みを変えたとき、信号がどれだけ変わるか」という関係です。この図の横軸は更新回数。毎回、残りの30%だけ進むと歩幅が縮むので、橙の線も曲がります。<br>1回目は0.294、2回目は0.4998、5回目は約0.81529。幅100なら一つずつが少ししか動かず、信号の曲がりが小さい範囲を使えるので、途中の出力もよく当たります。',
 advanced:'1問の NTK と、一般化できる範囲',
 formula:'出力 f = Σ tanh(wᵢ) / √m、損失 (f − 0.98)² / 2、学習率0.3。全重みを0から同時に更新します。この対称な例の NTK（ニューラル接線カーネル）は、出力勾配の二乗和 K = (1 − tanh²(w))²。初期値では1です。<br>初期値で線形化した別の模型を学習すると、t 回後の出力は 0.98 × (1 − 0.7ᵗ)。元のネットの K が初期値に近いほど、ここでは更新の勢いも近くなります。一般のネットでは初期化や幅、学習の条件が関わります。この例から未知データへの強さや損失全体の凸性は判断できません。',
 link:'ntk',more:'高次元の祝福と NTK を掘り下げる',render:showCurve
 }
];

// All diagrams and readouts are redrawn from the same values. Nothing is sent or saved.
const mint='#65e6bb', orange='#ffb66d', blue='#95c7ff', white='#f1f7fc', gray='#bbcfdf';
function line(x,y,a,b,c,sw=1,pattern=''){
 return `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${c}" stroke-width="${sw}" stroke-dasharray="${pattern||'none'}"/>`
}
function label(x,y,s,c=gray,anchor='middle',size=16){
 return `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${anchor}">${s}</text>`
}
function axes(xs,ys,xTitle,yTitle){
 const X=x=>53+377*x/xs[xs.length-1],Y=y=>236-189*y/ys[ys.length-1];
 let grid=label(12,22,yTitle,white,'start')+label(241,289,xTitle,white);
 for(const x of xs)grid+=line(X(x),42,X(x),236,'#29485c')+label(X(x),260,x);
 for(const y of ys)grid+=line(53,Y(y),430,Y(y),y?'#345268':'#7191a7')+label(43,Y(y)+5,y,gray,'end');
 function path(points,color,width,dash=''){
  return `<polyline points="${points.map(([x,y])=>X(x)+','+Y(y)).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-dasharray="${dash||'none'}"/>`
 }
 function point(x,y,c,r=6){
  return `<circle cx="${X(x)}" cy="${Y(y)}" r="${r}" fill="${c}" stroke="#0b2232" stroke-width="1.6"/>`
 }
 return {X,Y,path,point,grid}
}
function moneyPlot(x,fn,ref,name){
 const a=axes([0,100,200,300,400,500],[0,100,200,300],'パンの単価（円）',name);
 const samples=f=>Array.from({length:501},(_,i)=>[i,f(i)]);
 const xx=a.X(x);
 html('graph',svg(460,302,a.grid+line(xx,40,xx,236,gray,1.6,'3 5')+
   a.path(samples(fn),mint,5)+a.path(samples(ref),orange,2.5,'6 5')+a.point(x,fn(x),white,7)+
   label(430,22,'今のずれ  '+fn(x)+'円',white,'end',17)))
}
function control(id,title,min,max,init,stops){
 return `<div class="control"><label for="${id}">${title}<output id="${id}Out" for="${id}"></output></label>
   <div class="track"><button aria-label="${title}を1戻す" data-nudge="${id}" data-add="-1">−</button>
   <input id="${id}" type="range" min="${min}" max="${max}" value="${init}" step="1">
   <button aria-label="${title}を1進める" data-nudge="${id}" data-add="1">＋</button></div>
   <div class="row presets">${stops.map(([v,label])=>`<button data-set="${id}" data-value="${v}">${label}</button>`).join('')}</div></div>`
}
function toggle(id,title,values){
 return `<div class="control"><b>${title}</b><div class="row presets">${values.map((v,i)=>`<button aria-pressed="${i===0}" data-mode="${id}" data-value="${i}">${v}</button>`).join('')}</div></div>`
}
function read(id,unit=''){
 const n=+$(id).value; text(id+'Out',n+unit);
 document.querySelectorAll('[data-set="'+id+'"]').forEach(b=>pressed(b,+b.dataset.value===n));
 document.querySelectorAll('[data-nudge="'+id+'"]').forEach(b=>{b.disabled=+b.dataset.add<0?n<=+$(id).min:n>=+$(id).max});
 return n
}
function stats(rows){
 html('values',rows.map(([key,val])=>`<div><span>${key}</span><b>${val}</b></div>`).join(''))
}
const mode={};
let redraw=null,timer=null;
function stop(){
 clearInterval(timer);timer=null;
 if($('play'))text('play',+($('steps').value)===12?'最初から再生':'▶ 再生')
}
function showPrice(){
 text('plotTitle','合計を500円に近づけると？');
 html('controls', control('roomY','紅茶を200円から動かせる幅',0,200,150,[[0,'固定'],[50,'±50円'],[150,'±150円']])+
  control('bread','パンの単価',0,500,180,[[149,'149円'],[150,'150円'],[300,'300円'],[450,'450円']]));
 redraw=()=>{
  const r=read('roomY','円'),x=read('bread','円'),y=Math.max(200-r,Math.min(200+r,500-x));
  const lo=300-r,hi=300+r;
  moneyPlot(x,v=>Math.max(0,Math.abs(v-300)-r),v=>Math.abs(v-300),'合計のずれ（円）');
  text('caption','橙の破線は紅茶200円で固定。緑の実線は紅茶を'+(200-r)+'〜'+(200+r)+'円の範囲で調整。白丸は今の組み合わせ。'+(r?'':'2本が重なっています。'));
  stats([['選べる紅茶の単価',(200-r)+'〜'+(200+r)+'円'],['今のパン ＋ 紅茶',x+' ＋ '+y+' ＝ '+(x+y)+'円'],['500円との差',Math.abs(x+y-500)+'円']]);
  text('result',r?`パン${lo}〜${hi}円の${2*r+1}通りで、ずれがゼロ。緑の底の端を1円だけ越えると？`:'ぴったり合うのはパン300円の1通り。紅茶の範囲を広げてみましょう。')
 }
}
function showData(){
 mode.bill=0;
 html('controls',toggle('bill','追加する注文',['ア　2個・2杯','イ　2個・1杯'])+
  control('cost','パンの単価',0,500,200,[[200,'200円'],[300,'300円'],[400,'400円']]));
 redraw=()=>{
  const x=read('cost','円'),y=500-x,b=mode.bill?1:2,target=mode.bill?800:1000,actual=2*x+b*y;
  const error=v=>Math.abs(2*v+b*(500-v)-target);
  text('plotTitle',`${mode.bill?'イ':'ア'}　パン2個と紅茶${b}杯で${target.toLocaleString('ja-JP')}円`);
  moneyPlot(x,error,()=>0,'追加した注文のずれ（円）');
  text('caption','橙の破線は1枚目のずれ（常に0円）。緑の実線は追加の注文のずれ。白丸は今の単価。'+(mode.bill?'':'2本が重なっています。'));
  stats([['1枚目は必ず500円',x+' ＋ '+y+' ＝ 500円'],['追加分の予想',`2 × ${x} ＋ ${b} × ${y} ＝ ${actual}円`],['追加分のずれ',error(x)+'円']]);
  text('result',mode.bill?'イはパン300円、紅茶200円だけで両方が一致。1枚目との差額はパン1個分です。':'アはどの単価でも1枚目のちょうど2倍。単価を動かしたまま、イに替えてみましょう。')
 }
}
function showDistance(){
 mode.scale=0;
 text('plotTitle','答えを1にするまでの動き');
 html('controls',toggle('scale','出力の作り方',['合計 ÷ √個数','そのまま足す'])+
  control('width','重みの個数',1,100,100,[[1,'1個'],[4,'4個'],[25,'25個'],[100,'100個']]));
 redraw=()=>{
  const m=read('width','個'),c=mode.scale?1:Math.sqrt(m);
  const one=c/m,all=c/Math.sqrt(m),num=n=>String(+n.toFixed(4));
  const bar=(y,v,color,title)=>label(22,y,title,color,'start',18)+label(438,y,num(v),white,'end',19)+
   `<rect x="22" y="${y+18}" width="416" height="21" rx="3" fill="#2b475c"/><rect x="22" y="${y+18}" width="${416*v}" height="21" fill="${color}"/>`;
  let grid='';
  for(const i of [0,.25,.5,.75,1])grid+=line(22+i*416,72,22+i*416,237,'#476177')+label(22+i*416,262,i);
  html('graph',svg(460,286,grid+bar(53,one,blue,'1個の重みの移動量')+'<rect x="6" y="115" width="446" height="55" fill="#0b2232"/>'+bar(159,all,mint,'全体の直線距離')));
  text('caption','横軸は移動量。2本とも同じ目盛りです。まず1個と100個を比べ、次に出力の作り方を変えてください。');
  stats([['出力','合計'+(mode.scale?'':' ÷ √'+m)+' ＝ 1'],['1個ずつ',num(one)],['全体',`√(${m} × (1個分)²) ≈ ${num(all)}`]]);
  text('result',m===1?'重みが1個なら、どちらの計算でも距離は1です。':mode.scale?'そのまま足すと、1個も全体も小さくなります。出力は同じ1です。':'個数の平方根で割ると、1個の動きが小さくなっても、全体の距離は1のままです。')
 }
}
function showCurve(){
 const a=axes([0,2,4,6,8,10,12],[0,.25,.5,.75,1],'更新回数（回）','ネットの答え');
 const single=window.lessonWidthSeries(1),wide=window.lessonWidthSeries(100);
 text('plotTitle','途中の答えはどこまで合う？');
 html('controls', control('steps','重みを更新した回数',0,12,5,[[0,'出発'],[5,'5回'],[12,'12回']])+
    '<button id="play">▶ 再生</button>');
 redraw=()=>{
  const t=read('steps','回'),u=single[t],v=wide[t],lin=u.linear;
  const pts=(rows,field)=>rows.slice(0,t+1).map((z,i)=>[i,z[field]]);
  let paths=a.grid+line(a.X(t),43,a.X(t),236,gray,1,'3 4');
  if(t)paths+=a.path(pts(single,'f'),blue,3)+a.path(pts(wide,'f'),mint,5)+a.path(pts(single,'linear'),orange,2.5,'6 4');
  const X=a.X(t),Y=a.Y(u.f);
  html('graph',svg(460,302,paths+`<rect x="${X-6}" y="${Y-6}" width="12" height="12" fill="${blue}"/>`+
    a.point(t,v.f,mint,8)+a.point(t,lin,orange,4)));
  html('caption','<span class="blue">■ 幅1</span>　<span class="green">● 幅100</span>　<span class="orange">┄ 初めの直線の模型</span><br>橙が緑と重なるときは、表の数値で差を比べましょう。');
  const d=z=>Math.abs(z.f-lin),n=x=>x.toFixed(5);
  html('values',`<table><thead><tr><th>更新 ${t} 回</th><th>幅 1</th><th>幅 100</th></tr></thead>
   <tbody>${[['重み1個',n(u.w),n(v.w)],['実際の答え',n(u.f),n(v.f)],['橙の予想',n(lin),n(lin)],['予想との差',n(d(u)),n(d(v))]].map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>`);
  text('result',t?'幅100のほうが予想に近くなります。1個の重みがどれだけ動いたかも比べてみましょう。':'出発時はすべて0。緑と青は、どちらが橙に沿って進むでしょうか。');
  if(!timer)stop()
 };
 $('play').onclick=()=>{
  if(timer){stop();return}
  if(+$('steps').value===12){$('steps').value=0;redraw()}
  text('play','Ⅱ 一時停止');
  timer=setInterval(()=>{
   $('steps').stepUp();redraw();
   if(+$('steps').value>=12)stop()
  },600)
 }
}
$('controls').addEventListener('input',()=>{stop();redraw()});
$('controls').addEventListener('click',event=>{
 const b=event.target.closest('button');
 if(!b||b.id==='play')return;
 stop();
 const data=b.dataset;
 if(data.mode){
  mode[data.mode]=+data.value;
  b.parentElement.querySelectorAll('button').forEach(el=>pressed(el,el===b))
 }else if(data.set)$(data.set).value=data.value;
 else if(data.nudge)$(data.nudge).value=+$(data.nudge).value+(+data.add);
 redraw()
});
let current=0,choice=-1;
const links=Array.from($('chapters').querySelectorAll('a'));
function predict(r){
 stop();redraw=null;choice=-1;
 html('controls','');html('graph','');
 $('answer').hidden=true;$('think').hidden=false;$('finish').hidden=true;
 text('phase','0'+(current+1)+'　/　予想する');
 html('preview',r.preview+'<figcaption>'+r.caption+'</figcaption>');
 html('choices',r.options.map((v,i)=>`<button aria-pressed="false"><span>${String.fromCharCode(65+i)}</span>${v}</button>`).join(''));
 text('reason','まず一人で予想しましょう。選ばずに、理由を話し合うだけでも構いません。');
 const buttons=Array.from($('choices').querySelectorAll('button'));
 buttons.forEach((b,i)=>b.onclick=()=>{
   choice=i;buttons.forEach(el=>pressed(el,el===b));text('reason',r.prompts[i])
 })
}
function focusRoom(){
 $('question').focus({preventScroll:true});
 $('room').scrollIntoView({block:'start'})
}
function enter(move){
 current=Math.max(0,rounds.findIndex(r=>'#'+r.key===location.hash));
 const r=rounds[current];
 links.forEach((a,i)=>i===current?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 text('question',r.title);text('setup',r.intro);text('copyResult','');$('shareURL').hidden=true;
 $('prev').disabled=current===0;
 text('next',current===rounds.length-1?'最初の問いへ':'次の問い →');
 text('progress',(current+1)+' / '+rounds.length);
 predict(r);
 if(move){$('question').focus({preventScroll:true});$('chapters').scrollIntoView({block:'start'})}
}
$('reveal').onclick=()=>{
 const r=rounds[current];
 text('phase','0'+(current+1)+'　/　実験して話し合う');
 $('think').hidden=true;$('answer').hidden=false;
 text('feedback',choice<0?r.fallback:'「'+r.options[choice]+'」　'+r.reactions[choice]);
 text('debate',r.debate);
 $('why').open=false;$('math').open=false;
 text('whyTitle','初級　'+r.basic);html('whyText',r.plain);
 text('mathTitle','上級　'+r.advanced);html('mathText',r.formula);
 text('source',r.more+' →');$('source').href='amari.html#'+r.link;
 r.render();redraw();$('finish').hidden=current!==rounds.length-1;
 focusRoom()
};
$('back').onclick=()=>{predict(rounds[current]);focusRoom()};
$('next').onclick=()=>{location.hash=rounds[(current+1)%rounds.length].key};
$('prev').onclick=()=>{if(current)location.hash=rounds[current-1].key};
links.forEach(a=>a.onclick=e=>{if(a.hash===location.hash){e.preventDefault();enter(true)}});
window.addEventListener('hashchange',()=>{if(location.hash!=='#main')enter(true)});
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
$('guideButton').onclick=()=>{
 $('guide').hidden=!$('guide').hidden;
 $('guideButton').setAttribute('aria-expanded',String(!$('guide').hidden))
};
$('print').onclick=()=>{stop();window.print()};
$('copy').onclick=async()=>{
 const key=rounds[current].key,loc=new URL(location.href);
 loc.hash=key;loc.search='';
 try{
  await navigator.clipboard.writeText(loc.href);
  if(rounds[current].key===key){text('copyResult','予想の画面を開くリンクをコピーしました。');$('shareURL').hidden=true}
 }catch(e){
  if(rounds[current].key!==key)return;
  text('copyResult','下のリンクを選択してコピーしてください。');
  $('shareURL').hidden=false;$('shareURL').value=loc.href;$('shareURL').select()
 }
};
enter(false);$('activity').hidden=false;document.body.classList.add('ready');
})();
