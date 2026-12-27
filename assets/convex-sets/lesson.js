function controls(i) {
  if (i === 5) return MidpointLab.controls();
  if (i === 0)
    return `<div class="chhead"><h2>どの条件を使う？</h2><button class="small" id="stack"></button></div>
  <div class="checks">${['x ≥ 0', 'y ≥ 0', 'y ≤ 2/3', 'x + y ≤ 1'].map((name, j) => `<label class="check" id="cond${j}"><input type="checkbox" id="c${j}" data-cond="${j}"><span class="formula">${name}</span><span id="real${j}" class="nums"></span><span id="pass${j}"></span></label>`).join('')}</div>
  <div class="row"><span class="hint">M の値で判定</span><b class="nums" id="readM"></b></div>
  <div>${range('share', 'B を混ぜる割合', 0, 100, 1, s.t * 100)}<div class="ends"><span>0%　A のみ</span><span>100%　B のみ</span></div></div>
  <div class="seg"><button id="newAB" class="small">別の合格ペア</button><button id="half" class="small">半々にする</button><button id="one" class="small">B を 1% に</button></div>${note()}`;
  if (i === 1)
    return `<div class="block"><div class="chhead"><h2>集合を選ぶ</h2><span id="shapeStatus" class="pilltext"></span></div><div class="modes">${shapeNames.map((n, k) => choice(k, n)).join('')}</div></div>
  <div>${range('alt', '線分の高さ', -95, 95, 1, Math.round(100 * s.h))}<div class="ends"><span>下側</span><span>中心</span><span>上側</span></div></div>
  ${range('mix2', 'A から B へ進む割合', 0, 100, 1, s.t * 100)}
  <div class="row"><b id="mid2"></b><button id="counter" class="small">反例を見る</button></div>${note()}`;
  if (i === 2)
    return `<div class="block"><div class="either" role="group" aria-label="目的関数">${choice(0, '目標に近づける', 'type')}${choice(1, '性能を上げる', 'type')}${choice(2, '予測を混ぜる', 'type')}</div>
  <div class="eq" id="obj"></div><div class="hint" id="formulaDesc"></div></div>
  <div id="mlTable" hidden><table id="ml-data" class="data" aria-label="モデルの予測と実測気温"><thead><tr><th>日</th><th>X</th><th>Y</th><th>Z</th><th>混合</th><th>実測</th></tr></thead><tbody><tr><td>1</td><td>19</td><td>14</td><td>14</td><td id="day1"></td><td>18</td></tr><tr><td>2</td><td>18</td><td>23</td><td>18</td><td id="day2"></td><td>21</td></tr></tbody></table></div><div id="benefit">${range('price', 'Y の性能スコア', 0.5, 2, 0.1, s.k)}</div>
  <div class="block">${range('cap', 'Y の上限', 15, 67, 1, s.h === 2 / 3 ? 67 : Math.round(s.h * 100))}
  <div class="row"><span class="hint" id="limits">X + Y ≤ 1 kg</span><button id="lim" class="small"></button></div></div>
  <div><div class="minirow"><span>あなたの (x, y) </span><b id="guess" class="nums"></b></div><div class="minirow"><span id="gainName"></span><b id="gain" class="nums purple"></b></div></div>
  <div class="seg"><button id="newGuess">別の配合</button><button id="answerbtn" class="primary">答え合わせ</button></div>${note()}`;
  if (i === 3)
    return `<div class="block">${modeBtns()}<p class="hint" id="modeExp"></p></div>
  <div class="block"><div class="seg"><button id="run" class="primary"></button><button id="single">1歩</button><button id="endnow">最後へ</button></div>
  ${range('step', '繰り返し回数', 0, steps, 1, s.k)}</div>
  <table class="data"><thead><tr><th>点</th><th>出発 x</th><th>現在 x</th><th>評価値 ↓</th></tr></thead><tbody id="routes"></tbody></table>${note()}`;
  return `<div class="block">${modeBtns()}</div>
  <div class="block">${range('delta', 'A から進む割合', 0, 100, 0.1, s.t * 100)}
  <div class="seg">${[0.1, 1, 10, 50, 100].map((x) => choice(x, x + '%', 'pct')).join('')}</div></div>
  <div><div class="minirow"><span>移動先の x</span><b id="here" class="nums"></b></div>
  <div class="minirow"><span>制約を満たす？</span><strong id="test"></strong></div>
  <div class="minirow"><span>両端の加重平均</span><span class="nums" id="bound"></span></div>
  <div class="minirow"><span>移動先の評価値</span><b id="actual" class="nums"></b></div>
  <div class="minirow"><span>A からの増減</span><b class="nums" id="diff"></b></div></div>
  ${note()}`;
}
function reading() {
  $('basic').classList.toggle('on', !expert);
  $('pro').classList.toggle('on', expert);
  $('basic').setAttribute('aria-pressed', String(!expert));
  $('pro').setAttribute('aria-pressed', String(expert));
  const intro = [
    '<p><strong>「かつ」で重ねた凸集合の共通部分も、凸集合です。</strong> 紫の部分が、すべての条件を満たす「実行可能領域」です。A と B がそれぞれ合計 1 以下なら、半々にした合計も 1 以下。残りの条件も同じ理屈です。合格案どうしの間なら、少しずつ調整しても制約を守れます。</p>',
    '<p><strong>「2点ならどれでも」が凸の条件です。</strong> 円板と円周を切り替えてみてください。見た目は同じ丸でも、中を通れるかで違います。「または」で合格になった2案の中間が、どちらの条件にも合格しない場合があります。凸包をとると、その隙間も許す別の問題になります。</p>',
    '<p><strong>図にルールを1つ足すだけで、同じ道具で解き直せます。</strong> 「Y を 0.30 kg に制限」を押し、目標に最も近い案を比べましょう。次は「性能を上げる」に切り替えます。得点を決めるときは、斜めの線を平行に動かし、最後に触れる位置を探します。</p>',
    '<p><strong>近くに改善案がない場所を「局所最小」、全候補の中で一番良い場所を「大域最小」と呼びます。</strong> 選べる範囲が凸で、評価も凸なら、局所最小は必ず大域最小です。制約か評価の片方だけを変え、どこで止まるかを見比べてください。</p>',
    '<p><strong>「合格のまま進める」と「進めば良くなる」は別々の役割です。</strong> どの2点を選んでも、その間で評価の曲線が2点を結ぶ線分を上回らないとき、評価関数は凸です。</p><p> もっと良い B があると仮定しましょう。制約の凸性で一歩先が合格。評価の凸性でその一歩は必ず改善。0.1% よりさらに小さくしても同じなら、A のすぐ近くで改善できないという前提と矛盾します。</p>',
    '<p><strong>毎回、比べる相手は A です。</strong> <a href="#term-midpoint">中点</a>では材料の量を半々にします。制約が凸なら中点も合格。評価も凸なら、その値は2案の評価の平均以下です。次も「A と、A より良い案」の半々。前回より値が上がっても、A より良いままです。</p><p><strong>「もっと近くなら A が一番かも？」</strong> どんなに小さな範囲を選んでも、距離を半分にし続ければ、そこに改善案を持ち込めます。だから、遠くにもっと良い案がある限り、A は近くで一番とは言えません。</p><p><strong>制約も評価も凸なら、局所最小は必ず大域最小です。</strong> 本当に近くで一番なら、全体でも一番。同点の案はあってもかまいません。</p>',
  ];
  const formal = [
    '<p><strong>各制約を1行ずつ検査すれば十分です。</strong> ベクトル z = (x, y)ᵀ に対し、行列 G の行を (−1, 0), (0, −1), (0, 1), (1, 1)、b = (0, 0, 2/3, 1)ᵀ とすれば、動画の不等式は Gz ≤ b です。チェックを外すと該当行を除きます。</p><p class="math">G[(1 − t)A + tB] = (1 − t)GA + tGB ≤ (1 − t)b + tb = b　　(0 ≤ t ≤ 1).</p><p>次元や行数には依存しません。一般にも凸集合 Cᵢ の任意の共通部分は凸です。条件が矛盾して共通部分が空でも、定義上は凸ですが、実行可能な案はありません。</p>',
    '<p><strong>共通部分・和集合・凸包を区別する。</strong> A, B ∈ ∩ᵢ Cᵢ なら、任意の i に対し A, B ∈ Cᵢ。各 Cᵢ の凸性から全ての t ∈ [0, 1] で (1−t)A+tB ∈ Cᵢ、従って共通部分にも属します。</p><p>この図の2円板の半径は 1、中心は (±0.6, 0)。和集合には (±0.6, 0.9) が含まれますが、中点 (0, 0.9) の各中心からの距離は √1.17 &gt; 1。凸包は元の集合を含む全凸集合の共通部分です。非線形の不等式でも ‖z‖₂ ≤ 1 は凸ですが、‖z‖₂ = 1 は非凸です。</p>',
    '<p><strong>二次計画（QP）と線形計画（LP）。</strong> 目標 u = (0.8, 0.6) への二乗距離のヘッセ行列は 2I。狭義凸なので解は一意です。上限を h とすると、この例の射影は y* = min(h, 0.4), x* = min(0.8, 1 − y*)。実装は各辺の最近点を比較します。一般の二次目的の最小化で凸性を保証するには、二次項の対称行列が半正定値であることが十分です。</p><p>得点 x + ky はアフィン関数。使い切る辺で 1 + (k−1)y となるので k &gt; 1 なら (1−h, h)、k &lt; 1 なら (1, 0)、k = 1 なら辺全体が最適です。<strong>凸性だけから一意性は言えません。</strong></p>',
    '<p><strong>射影勾配法で比較。</strong> x + y = 1 より x ∈ [1/3, 1]。03 の初期条件で f(x) = (x−0.8)² + (1−x−0.6)² = 2(x−0.60)² + 0.080。現在の点から x − f′(x)/16 へ動かし、最も近い許容点に戻します。凸の場合、毎回最適点との距離が 3/4 倍になります。</p><p>制約だけ非凸の場合は (0.45, 0.55) を除外。評価だけ非凸の場合は f(x) = min{2(x−0.45)² + 0.125, 2(x−0.80)² + 0.080} とし、小さい側の式で更新します。同値なら左を使います。有限回の試行は定理の証明ではありません。学習率や解の存在、停止基準は別途検討が必要です。</p>',
    '<p><strong>背理法。</strong> 凸集合 C 上で凸関数 f を最小化し、A ∈ C が局所最小とします。もし f(B) &lt; f(A) となる B ∈ C があれば、任意の t ∈ (0, 1] で次の2行が同時に成立します。</p><p class="math">zₜ = (1−t)A + tB ∈ C<br>f(zₜ) ≤ (1−t)f(A) + tf(B) &lt; f(A).</p><p>‖zₜ−A‖ = t‖B−A‖ は任意に小さくできるので、局所最小の定義に矛盾。よって A は大域最小です。微分可能性も狭義凸性も不要です。非凸の比較例は、この2行のどちらが崩れるかを示します。</p>',
    '<p><strong>中点だけで示す背理法。</strong> 凸集合 C 上で凸関数 f を最小化する。A が局所最小なら、ある r &gt; 0 について、C 内で ‖z−A‖ &lt; r なら常に f(z) ≥ f(A)。ここで f(B) &lt; f(A) となる B ∈ C を仮定する。</p><p class="math">M₀ = B， Mₙ₊₁ = (A + Mₙ)/2 ∈ C<br>f(Mₙ₊₁) ≤ [f(A) + f(Mₙ)]/2 &lt; f(A)</p><p>1行目は集合の凸性、2行目は関数の凸性と帰納法による。n 回進めると</p><p class="math">‖Mₙ−A‖ = 2⁻ⁿ ‖B−A‖ → 0<br>f(Mₙ) ≤ f(A) − 2⁻ⁿ [f(A) − f(B)] &lt; f(A).</p><p>どんな r &gt; 0 でも、2ⁿ &gt; ‖B−A‖/r となる有限の n で矛盾。よって A は大域最小。極限点での厳密な不等式も、微分可能性や解の一意性も必要ない。実験の距離は X の量だけで測り、表示は12回で区切った。</p>',
  ];
  if (page === 2 && s.ml) {
    intro[2] =
      '<p><strong>ここでは予測の混ぜ方だけを学びます。</strong> 上の行から順に1日目、2日目です。例えば (x, y) = (0.50, 0.35) なら、Z は 0.15。1日目は 19 × 0.5 + 14 × 0.35 + 14 × 0.15 = 16.5 ℃。予測と実測の差を二乗し、2日分を平均します。各モデル自体を訓練し直す必要はありません。</p>';
    formal[2] =
      '<p><strong>予測を固定すると、重みの推定は凸二次計画になります。</strong> 予測は順に 14 + 5x と 18 + 5y。実測との差は 5x − 4 と 5y − 3。従って平均二乗誤差は [(5x−4)² + (5y−3)²]/2 = 12.5[(x−0.8)² + (y−0.6)²]。材料の例の 12.5 倍なので最小点は同じです。固定予測の一般形 ‖Pw−r‖₂²/n のヘッセ行列は 2PᵀP/n で半正定値。各モデル内部の学習まで凸になるとは限りません。</p>';
  } else if (page === 2 && s.lp) {
    intro[2] =
      '<p><strong>同じ制約でも、何を良いとするかで答えは変わります。</strong> X の得点は 1 kg あたり 1 点です。Y の得点を 1.5、1.0、0.5 と下げ、「答え合わせ」で、どの配合が同点になるか調べましょう。</p>';
  }
  put('read', (expert ? formal : intro)[page]);
}
const demos = [
  [
    '01　2分',
    '2案を混ぜる',
    '「A と B が合格なら、半々は？ 99 対 1 は？」と挙手を促します。条件を1つずつ増やして、どの線を越えると不合格か確認します。',
  ],
  [
    '02　1分',
    '反例を1つ見つける',
    '「または」の高さを中央から上へ動かします。円板の外に線分が出たら「凸包で包む」に切り替え、勝手に認めた案はどこかを考えます。',
  ],
  [
    '03　2分',
    '最適な配合を当てる',
    '紫の領域から各自1案を選び、答え合わせ。Y を 0.30 kg に制限したときの移動先も予想します。時間があれば「性能を上げる」で Y の点数を 1.0 に設定します。機械学習に結びつけるなら「予測を混ぜる」で、モデルの重みを決めます。',
  ],
  [
    '04　2分',
    '5点から同時に出発',
    '「両方とも凸」から探索し、次に「制約だけ非凸」「評価だけ非凸」へ。どの点が止まり、なぜ進めないのかを比べます。',
  ],
  [
    '05　1分',
    '1% で説明する',
    '3通りの条件で 1% 進めます。「候補として選べるか」「評価は改善するか」を別々に答えてもらい、最後に上級の証明を開きます。',
  ],
  [
    '06　2分',
    '近所はどれだけ狭くできる？',
    '差が 10 g 未満になる回数を予想し、「中点をとる」を押します。「1 g なら？」「前回より悪くなったのに、なぜ証明に使える？」と問いかけます。最後に制約だけ、評価だけを非凸にして、どこで説明が崩れるか確かめます。',
  ],
];
function guide() {
  put(
    'guidebody',
    `<h3>10分で試す、6つの実験</h3><p>最初は「初級」で図を眺め、理由を議論するときに「上級」を開いてください。各実験の状態は、ページを切り替えても残ります。リセットは今の実験だけに効きます。</p>
  <div class="script">${demos.map(([n, t, d], i) => `<button data-go="${i}">${n} →</button><p><b>${t}</b><br>${d}</p>`).join('')}</div>
  <h3>あと3分あれば</h3>
  <p>「計算コスト」で100 g → 10 g → 1 g と細かくし、採点回数を予想してから「最後まで比較」を押します。「最初へ」で戻し、「1手進む」で左右のどちらを捨てられるか説明し、125 g では連続解との違いも調べます。「英日用語集」は英語・日本語で検索でき、字幕の読み違いも確認できます。</p>
  <details><summary>進行役用の答えと、よくある誤解</summary>
  <p>01　初期の中点は (0.50, 0.35)。1% なら (0.794, 0.105)。全ての線形不等式が混合後も成立します。条件を追加すると元の候補が失格になる場合もあるので、新しい条件を両端が満たすことを確かめます。</p>
  <p>02　和集合が常に非凸とは限りません。一方がもう一方に含まれるなら和集合も凸です。今回の2円板は、反例を作れる配置です。</p>
  <p>03　理想の合計は 1.4 kg。超過分 0.4 kg を半分ずつ減らし (0.6, 0.4) が正解。二乗誤差は 0.08 です。Y 上限 0.30 kg では (0.7, 0.3)、誤差 0.10。「予測を混ぜる」で Y の上限を元に戻すと、重み (0.6, 0.4, 0) で 17 ℃、20 ℃。平均二乗誤差は 1 ℃² です。線形の得点が同じ重みなら、使い切る辺上のすべてが最適です。</p>
  <p>04〜05　初期条件を固定して比較します。5点中、大域最小点の近くに着く数はこの例で順に 5、3、2。制約のみ非凸なら A の直後は使用不可、評価のみ非凸なら直後に悪化します。非凸な問題にも解けるものはあります。</p>
  <p>06　A との差は 150 → 75 → 37.5 → 18.75 → 9.375 g。10 g 未満なら4回、1 g 未満なら8回です。75 g 未満ならちょうど75 g は含まず2回。比べる対象は毎回 A です。中点をとるのは、仮定した B から矛盾を導くためです。最適点を探す反復法とは目的が違います。</p>
  <p>計算コスト　Y ≤ 2/3 kg のまま、100 g 刻みでは56回と4回、10 g では4,556回と10回、1 g では445,556回と17回です。なぜ捨てた側にもっと良い答えがないのかを聞いてみましょう。</p>
  <p>凸だからといって、どんな反復法でも速く収束するとは限りません。連続量のモデルを整数個の材料に変えたり、実物の評価が仮定した式と違ったりすれば、この結論はそのまま使えません。</p></details>
  <h3 id="movieidx">元動画のどこを見る？</h3>
  <p><b>Steve Brunton · Convex Sets</b>　University of Washington<br>動画の章と英語字幕をもとに構成。01 は動画後半の図、02 は前半の題材に和集合の比較を追加しています。03〜06 は勉強会用の応用例です。06 では、線分の比率を半々にする操作を繰り返して、局所最小の定理を証明します。</p>
  <div class="sources">${[
    [0, '00:00', '目的関数と制約。2点を結ぶ線分による定義'],
    [104, '01:44', '2点の混ぜ方を表す α。半々なら中点'],
    [222, '03:42', '内部を含む円板と円周の違い'],
    [447, '07:27', '元の集合を含む最小の凸集合、凸包'],
    [497, '08:17', '半平面、円板、不等式と実行可能領域'],
    [633, '10:33', '凸集合の共通部分が凸になる理由'],
    [741, '12:21', 'y ≤ 2/3 と x + y ≤ 1 を重ねる場面'],
    [786, '13:06', '線形計画・二次計画へのつながり'],
  ]
    .map(([t, n, q]) => `<div class="sourceRow">${link(t, n)}<span>${q}</span></div>`)
    .join('')}</div>
  <h3>証明をさらに追うなら</h3><div class="sources">
  <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=npVcj7AJRcg&t=278s">Brunton 先生の別講義　共通部分が凸であることの証明 ↗</a>
  <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=D-Qy9QfJgQg&t=508s">Brunton 先生の別講義　局所最小と大域最小の証明 ↗</a>
  <a target="_blank" rel="noopener noreferrer" href="https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf#page=152">Boyd &amp; Vandenberghe, Convex Optimization, 4.2.2 ↗</a></div>
  <p class="hint">外部リンクを開くときだけインターネットに接続します。図の描画と計算は端末内で完結します。表示値は丸めており、判定には丸める前の値を使います。</p>`
  );
}

function stop() {
  cancelAnimationFrame(animation);
  running = false;
}
function draw(animate = false) {
  if (document.body.dataset.extra) return;
  if (page === 5) MidpointLab.draw(animate);
  else [draw1, draw2, draw3, draw4, draw5][page]();
  LabOverview.refresh();
}
const anchors = ['conditions', 'shapes', 'blend', 'starts', 'proof', 'midpoint'];
function selectObjective(id) {
  const state = states[2];
  state.ml = id === 'ensemble';
  state.lp = id === 'linear';
  state.show = false;
}
function setLimit(value) {
  s.h = value === 67 ? 2 / 3 : value / 100;
  $('cap').value = value;
  s.p = project(s.p, s.h);
  s.show = false;
}
function experimentHash() {
  return page === 2 && s.ml ? 'ensemble' : page === 2 && s.lp ? 'linear' : anchors[page];
}
function setHash() {
  const hash = experimentHash();
  if (location.hash.slice(1) !== hash)
    try {
      history.replaceState(null, '', '#' + hash);
    } catch {}
}
function route() {
  const id = location.hash.slice(1);
  if (id === 'main' && (document.body.dataset.extra || document.body.dataset.lab)) return;
  if (LabExtra.open(id)) return;
  if (['ensemble', 'blend', 'linear'].includes(id)) {
    selectObjective(id);
    navigate(2, false);
  } else navigate(Math.max(0, anchors.indexOf(id)), false);
  window.scrollTo(0, 0);
}
function navigate(i, scroll = true) {
  stop();
  LabExtra.close();
  drag = null;
  if (page !== i) $('backstory').open = false;
  page = i;
  s = states[i];
  document.body.dataset.lab = i;
  $('midReason').hidden = i !== 5;
  document.querySelectorAll('[data-page]').forEach((n) => {
    if (+n.dataset.page === page) n.setAttribute('aria-current', 'step');
    else n.removeAttribute('aria-current');
  });
  head(...lead[i]);
  put('panel', controls(i));
  put(
    'legend',
    [
      fillKey('共通部分（実行可能領域）') + key('A と B の間', gold) + key('混合案 M', mint, 'diamond'),
      '',
      '',
      key('評価値', lav) + key('大域最小点', mint, 'diamond') + key('局所最小の例', red, 'diamond'),
      key('実際の評価値', mint) + key('両端の加重平均', gold, 'dash') + key('移動先', white, 'diamond'),
      '',
    ][i]
  );
  setText('prev', i === 0 ? '← 全体像' : '← 戻る');
  setText('next', i === anchors.length - 1 ? 'まとめ →' : '次へ →');
  svg.dataset.drag = page === 0 || page === 2 ? 'yes' : 'no';
  if (page === 0 || page === 2) {
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight');
  } else {
    svg.removeAttribute('tabindex');
    svg.removeAttribute('aria-keyshortcuts');
  }
  reading();
  draw();
  if (scroll) {
    setHash();
    window.scrollTo(0, 0);
  }
}
function ready() {
  const showGuide = (refs = false, summary = false) => {
    stop();
    if (page === 3) draw();
    const dl = $('guide');
    dl.showModal();
    $('guidebody').querySelector('details').open = summary;
    if (summary || refs)
      (summary ? $('guidebody').querySelector('details') : $('movieidx')).scrollIntoView({ block: 'center' });
    else dl.scrollTop = 0;
  };
  guide();
  LabExtra.init();
  LabOverview.init();
  $('guideBtn').onclick = () => showGuide();
  $('references').onclick = () => showGuide(true);
  $('closeGuide').onclick = () => $('guide').close();
  $('guide').onclick = (e) => {
    const b = e.target.closest('[data-go]');
    if (b) {
      $('guide').close();
      navigate(+b.dataset.go);
    }
  };
  $('prev').onclick = () => page === 0 ? $('overviewBtn').click() : navigate(page - 1);
  $('next').onclick = () => (page === anchors.length - 1 ? showGuide(false, true) : navigate(page + 1));
  $('basic').onclick = () => {
    expert = false;
    reading();
  };
  $('pro').onclick = () => {
    expert = true;
    reading();
  };
  document.querySelectorAll('[data-page]').forEach((b) => (b.onclick = () => navigate(+b.dataset.page)));
  $('reset').onclick = () => {
    if (LabExtra.reset()) return;
    states[page] = init(page);
    navigate(page, false);
    setHash();
  };
  if (!document.fullscreenEnabled) $('full').hidden = true;
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('full').hidden = true;
    }
  };
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement ? '全画面を終了' : '全画面で表示';
    $('full').title = label;
    $('full').setAttribute('aria-label', label);
  });
  $('panel').addEventListener('input', (e) => {
    const el = e.target,
      v = +el.value;
    if (el.dataset.cond !== undefined) s.mask[+el.dataset.cond] = el.checked;
    if (el.id === 'share' || el.id === 'mix2' || el.id === 'delta') s.t = v / 100;
    if (el.id === 'alt') s.h = v / 100;
    if (el.id === 'price') {
      s.k = v;
      s.show = false;
    }
    if (el.id === 'cap') setLimit(v);
    if (el.id === 'midStep') s.n = v;
    if (el.id === 'step') {
      stop();
      s.k = v;
    }
    draw();
  });
  const sample = () => {
    const x = Math.floor(Math.random() * 101) / 100;
    const y = Math.floor(Math.random() * Math.min(0.67, 1.01 - x) * 100) / 100;
    return [x, Math.min(y, 1 - x)];
  };
  $('panel').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.mode !== undefined) {
      stop();
      s.m = +d.mode;
      if (page === 1) {
        $('alt').value = Math.round(100 * s.h);
      }
      if (page === 3) s.k = 0;
    }
    if (page === 5) {
      MidpointLab.select(b);
      draw(b.id === 'midHalf');
      return;
    }
    if (d.type !== undefined) {
      selectObjective(['blend', 'linear', 'ensemble'][+d.type]);
      setHash();
      reading();
    }
    if (d.pct !== undefined) s.t = +d.pct / 100;
    switch (b.id) {
      case 'stack':
        if (s.mask.every(Boolean)) s.mask = [true, false, false, false];
        else s.mask[s.mask.indexOf(false)] = true;
        break;
      case 'newAB': {
        const a = sample();
        let b = sample();
        for (let k = 0; k < 40 && d2(a, b) < 0.19; k++) b = sample();
        s.ps = [a, b];
        break;
      }
      case 'one':
      case 'half':
        s.t = b.id === 'half' ? 0.5 : 0.01;
        $('share').value = s.t * 100;
        break;
      case 'counter':
        s.m = s.m < 2 ? 1 : 3;
        s.t = 0.5;
        s.h = s.m === 3 ? 0.92 : 0.15;
        $('mix2').value = 50;
        $('alt').value = s.h * 100;
        break;
      case 'lim':
        setLimit(s.h < 2 / 3 - eps ? 67 : 30);
        break;
      case 'answerbtn':
        s.show = !s.show;
        break;
      case 'newGuess':
        s.p = project(sample(), s.h);
        break;
      case 'single':
        stop();
        s.k = Math.min(steps, s.k + 1);
        break;
      case 'endnow':
        stop();
        s.k = steps;
        break;
      case 'run':
        if (running) stop();
        else play();
        break;
    }
    draw();
  });
  function play() {
    if (s.k === steps) s.k = 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.k = steps;
      return;
    }
    running = true;
    let last = performance.now();
    function tick(ts) {
      if (!running || page !== 3) return;
      if (ts - last > (s.k < 7 ? 305 : 95)) {
        s.k++;
        last = ts;
        if (s.k >= steps) running = false;
        draw();
      }
      if (running) animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }
  const move = (p) => {
    if (page === 0) {
      s.ps[s.edit] = [
        clamp(Math.round(p[0] * 100) / 100, -0.13, 1.05),
        clamp(Math.round(p[1] * 100) / 100, -0.08, 1.01),
      ];
    } else if (page === 2)
      s.p = project(
        p.map((n) => Math.round(n * 100) / 100),
        s.h
      );
    draw();
  };
  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !(page === 0 || page === 2) || e.isPrimary === false) return;
    const p = coords(canvasMap, e);
    if (page === 0) {
      const i = e.target.closest('[data-handle]')?.dataset.handle;
      const ds = s.ps.map((x) => d2(canvasMap.P(x), canvasMap.P(p)));
      if (i === undefined && Math.min(...ds) > 28 * 28) return;
      s.edit = ds[0] === ds[1] && i !== undefined ? +i : ds[0] < ds[1] ? 0 : 1;
    }
    drag = e.pointerId;
    svg.setPointerCapture(e.pointerId);
    svg.focus({ preventScroll: true });
    e.preventDefault();
    if (page === 2) move(p);
  });
  svg.addEventListener('pointermove', (e) => {
    if (drag === e.pointerId) move(coords(canvasMap, e));
  });
  for (const evt of ['lostpointercapture', 'pointerup', 'pointercancel'])
    svg.addEventListener(evt, () => {
      drag = null;
    });
  svg.addEventListener('keydown', (e) => {
    if (page !== 0 && page !== 2) return;
    if (page === 0 && ['a', 'b', 'A', 'B'].includes(e.key)) {
      s.edit = e.key.toUpperCase() === 'A' ? 0 : 1;
      return;
    }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!dir) return;
    e.preventDefault();
    const point = page === 0 ? s.ps[s.edit] : s.p;
    move(point.map((x, i) => x + dir[i] * (e.shiftKey ? 0.05 : 0.01)));
  });
  route();
  window.addEventListener('hashchange', route);
  new ResizeObserver(() => draw()).observe(svg.parentElement);
}
ready();
