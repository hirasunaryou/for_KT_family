// 実験の状態を保って全体像・用語集・計算コストと行き来する。
const LabExtra = (() => {
  const byKey = new Map(ConvexWords.map((w) => [w.id, w]));
  const names = {
    conditions: '01　条件を重ねる',
    shapes: '02　凸と非凸',
    blend: '03　配合の最適化',
    linear: '03　性能を上げる',
    ensemble: '03　予測を混ぜる',
    starts: '04　初期値と局所解',
    proof: '05　1%の一歩',
    midpoint: '06　中点を重ねる',
    cost: '計算コスト',
  };
  const wordHash = (id) => (id === 'convex' ? 'glossary' : 'term-' + id);
  const num = (v) => v.toLocaleString('ja-JP');
  const normalize = (v) =>
    v
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s・、\-]/gu, '');
  let active = 'convex',
    resume = null,
    unit = 10,
    result,
    step = 0;
  function url(id) {
    if (location.hash !== '#' + id) {
      try {
        history.replaceState(null, '', '#' + id);
      } catch {
        location.hash = id;
      }
    }
  }
  function go(id) {
    url(id);
    route();
    window.scrollTo(0, 0);
  }
  function open(id) {
    const term = id === 'glossary' ? 'convex' : id.startsWith('term-') ? id.slice(5) : '';
    const cost = id === 'cost';
    const overview = !id || id === 'overview';
    if (!overview && !cost && !byKey.has(term)) return false;
    stop();
    drag = null;
    const previous = document.body.dataset.extra;
    if (overview && previous !== 'overview') {
      if (previous === 'words') resume = wordHash(active);
      else if (previous === 'cost') resume = 'cost';
      else if (document.body.dataset.lab) resume = 'experiment';
      $('resumeLab').hidden = !resume;
      const back = resume === 'experiment' ? names[experimentHash()] : (names[resume] || '英日用語集');
      setText('resumeLab', '← ' + back + ' に戻る');
    }
    document.body.dataset.extra = overview ? 'overview' : cost ? 'cost' : 'words';
    $('labOverview').hidden = !overview;
    $('lexicon').hidden = cost || overview;
    $('workload').hidden = !cost;
    $('overviewBtn').setAttribute('aria-pressed', String(overview));
    $('wordBtn').setAttribute('aria-pressed', String(!cost && !overview));
    $('costBtn').setAttribute('aria-pressed', String(cost));
    document.querySelectorAll('[data-page]').forEach((el) => el.removeAttribute('aria-current'));
    if (cost) {
      if (result && result.grid.h !== states[2].h) clearResult();
      displayCost();
    } else if (!overview) {
      document.querySelector('[data-return]').textContent = document.body.dataset.lab
        ? '← 実験に戻る'
        : '← 全体像に戻る';
      if (!filtered().some((w) => w.id === term)) resetFilter();
      chooseWord(term);
    }
    window.scrollTo(0, 0);
    return true;
  }
  function close() {
    delete document.body.dataset.extra;
    $('labOverview').hidden = $('lexicon').hidden = $('workload').hidden = true;
    for (const id of ['overviewBtn', 'wordBtn', 'costBtn']) $(id).setAttribute('aria-pressed', 'false');
  }
  function reset() {
    if (document.body.dataset.extra === 'overview') {
      LabOverview.sample(0);
      return true;
    }
    if (document.body.dataset.extra === 'words') {
      resetFilter();
      go('glossary');
      return true;
    }
    if (document.body.dataset.extra === 'cost') {
      unit = 10;
      changeCap(67);
      return true;
    }
    return false;
  }
  function resetFilter() {
    $('wordFind').value = '';
    $('wordGroup').value = '';
  }
  function filtered() {
    const q = normalize($('wordFind').value),
      cat = $('wordGroup').value;
    return ConvexWords.filter(
      (w) =>
        (!cat || (cat === 'notes' ? w.note : cat === 'video' ? w.time !== null : w.group === cat)) &&
        normalize([w.en, w.ja, w.aliases].join(' ')).includes(q)
    );
  }
  function dictionary() {
    put(
      'lexicon',
      `<div class="extraHead"><div><h1>凸最適化の英日用語集</h1>
      <p>「凸集合」は選べる配合の範囲、「凸関数」は採点のしかた。材料 X・Y と配合案 A・B の違いは「全体像」で確認できます。</p></div>
      <button class="small" data-return>← 実験に戻る</button></div>
      <div class="book"><div class="wordIndex">
        <div class="filterWord"><input type="search" id="wordFind" autocomplete="off" placeholder="英語・日本語を検索" aria-label="英語・日本語を検索">
        <div class="wordLine"><select id="wordGroup" aria-label="用語の分類"><option value="">すべての用語</option><option value="video">動画の関連箇所あり</option><option value="notes">字幕・用語の注意</option>
        ${[...new Set(ConvexWords.map((w) => w.group))].map((g) => `<option>${g}</option>`).join('')}</select><span id="countWord" role="status"></span></div>
        </div><div id="listWord" role="group" aria-label="用語を選ぶ"></div>
        <button id="allWord" class="quiet">絞り込みを解除</button></div>
      <div><div class="shortWords"><b>まずは</b> ${['convex', 'hull', 'disk', 'qp', 'binary'].map((l) => `<button data-word="${l}">${{ convex: '凸', hull: '凸包', disk: '円板と円周', qp: '二次計画', binary: '二分探索' }[l]}</button>`).join('')}</div>
      <article id="wordCard" tabindex="-1"></article></div></div>
      <details class="sourcesMore"><summary>字幕・定義・出典について</summary>
      <p>時刻は、動画でその語や考え方に触れる箇所の目安です。英語の短文と和文は教材用に書き起こした説明です。字幕の綴りだけで意味を決めず、章名・不等号・図の塗り方と専門書の定義を照合しています。英語の自動字幕は更新されることがあります。AIの例と「補足」は勉強会用の解説です。</p>
      <p><a href="https://dictionary.cambridge.org/dictionary/english/convex" target="_blank" rel="noopener noreferrer">Cambridge Dictionary · convex ↗</a>　<a href="https://ocw.mit.edu/courses/15-084j-nonlinear-programming-spring-2004/af8570326db1f00938bcbd3ee66f0433_lec16_convex_sets.pdf" target="_blank" rel="noopener noreferrer">MIT · Convex Sets and Functions ↗</a></p>
      <p>${link(0, 'Steve Brunton · Convex Sets')}　<a href="https://web.stanford.edu/~boyd/cvxbook/" target="_blank" rel="noopener noreferrer">Boyd &amp; Vandenberghe, Convex Optimization 第2〜4章 ↗</a>　<a href="https://www.or.mist.i.u-tokyo.ac.jp/takeda/Surikogaku/mathprog_2018.pdf" target="_blank" rel="noopener noreferrer">武田朗子「数理計画法」 ↗</a></p></details>`
    );
    $('wordFind').oninput = () => chooseWord(null);
    $('wordGroup').onchange = () => chooseWord(null);
    $('allWord').onclick = () => {
      resetFilter();
      chooseWord(active);
    };
    $('lexicon').addEventListener('click', (e) => {
      const pick = e.target.closest('[data-word]');
      if (!pick) return;
      const id = pick.dataset.word;
      if (!filtered().some((w) => w.id === id)) resetFilter();
      chooseWord(id);
      const compact = matchMedia('(max-width:740px)').matches;
      if ((compact && e.detail > 0) || $('wordCard').getBoundingClientRect().top < 45)
        $('wordCard').scrollIntoView({ block: 'start' });
    });
  }
  function chooseWord(id) {
    const items = filtered(),
      query = normalize($('wordFind').value);
    const exact = items.find((w) => [w.en, w.ja].some((a) => normalize(a) === query));
    const w = items.find((w) => w.id === id) || exact || items[0];
    setText('countWord', items.length + ' / ' + ConvexWords.length + ' 語');
    const list = $('listWord');
    const keys = items.map((v) => v.id).join(' ');
    if (list.dataset.keys !== keys) {
      list.dataset.keys = keys;
      put(
        'listWord',
        items
          .map((v) => `<button data-word="${v.id}"><span lang="en">${v.en}</span><span>${v.ja}</span></button>`)
          .join('') || '<p class="noWord">該当する用語がありません。</p>'
      );
    }
    if (!w) {
      document
        .querySelectorAll('.shortWords [data-word]')
        .forEach((el) => el.setAttribute('aria-pressed', 'false'));
      put(
        'wordCard',
        '<h2>キーワードを短くしてみましょう</h2><p>例　凸、hull、LP、最小、勾配。上のボタンで別の用語も開けます。</p>'
      );
      return;
    }
    active = w.id;
    url(wordHash(active));
    document
      .querySelectorAll('#lexicon [data-word]')
      .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.word === active)));
    const picked = list.querySelector('[aria-pressed=true]');
    const dy = picked.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (dy < 0 || dy + picked.offsetHeight > list.clientHeight) list.scrollTop += dy - list.clientHeight / 3;
    const time =
      w.time === null
        ? '勉強会の補足'
        : link(w.time, '動画 ' + Math.floor(w.time / 60) + ':' + String(w.time % 60).padStart(2, '0'));
    put(
      'wordCard',
      `<div class="wordTitle"><div class="wordLine"><span>${w.group}</span><span>${time}</span></div>
       <h2><span lang="en">${w.en}</span> <span>${w.ja}</span></h2>
       <p lang="en">${w.english}</p></div>
       <div class="wordBody">
       <p>${w.simple}</p>
       ${wordVisual(w.id)}
       ${w.note ? `<aside class="watchWord"><b>読み方のヒント</b> ${w.note}</aside>` : ''}
       <div class="wordEx mathEx"><h3>数学での意味</h3><p>${w.math}</p></div>
       <div class="wordEx aiEx"><h3>AIの最適化では</h3><p>${w.ai}</p></div>
       <div class="wordLinks"><div>${w.related.map((k) => `<button data-word="${k}" class="small">${byKey.get(k).ja}</button>`).join('')}</div><a href="#${w.demo}" class="toLab">${names[w.demo]} →</a></div></div>`
    );
  }
  // ミニ図は用語と同じ条件を描く。左・右で色に加えて実線と破線を区別する。
  function wordVisual(id) {
    const disc = ['disk', 'ball', 'boundary', 'norm'].includes(id);
    const hull = ['hull', 'nonconvex', 'union'].includes(id);
    const convex = ['convex', 'set', 'function', 'segment', 'combination', 'concave'].includes(id);
    if (!disc && !hull && !convex && id !== 'midpoint') return '';
    const pair = (x, y, u, v, breaks = false) =>
      seg(x, y, u, v, gold, 2.6, breaks ? '5 4' : '') + circ(x, y, 4, gold) + circ(u, v, 4, gold);
    const panel = (shape, label) =>
      `<div><svg viewBox="0 0 210 78" aria-hidden="true">${shape}</svg><b>${label}</b></div>`;
    const circle = (x, fill) => circ(x, 39, 32, fill, lav, 1.6);
    let left, right;
    if (id === 'midpoint') {
      const base =
        seg(25, 38, 185, 38, pale, 2) + circ(25, 38, 5, lav) + circ(185, 38, 5, white) +
        text(25, 16, 'A', lav) + text(185, 16, 'B', white);
      left = panel(base + diamond(105, 38, 7, gold) + text(105, 60, 'M₁', gold), 'A と B の中点');
      right = panel(
        base + circ(105, 38, 4, pale) + text(105, 16, 'M₁', pale) +
        diamond(65, 38, 7, gold) + text(65, 60, 'M₂', gold), 'A と M₁ の中点'
      );
    } else if (disc) {
      left = panel(
        circle(105, '#48427c') + pair(73, 39, 137, 39) + circ(105, 39, 4, mint),
        '円板　中心も使える'
      );
      right = panel(
        circle(105, 'none') + pair(73, 39, 137, 39, true) + text(105, 39, '×', red, 20, 'middle', 800),
        '円周　中心は使えない'
      );
    } else if (hull) {
      const u = circle(59, '#48427c') + circle(151, '#48427c');
      left = panel(
        u + pair(59, 39, 151, 39, true) + text(105, 39, '×', red, 20, 'middle', 800),
        '和集合　間に隙間あり'
      );
      right = panel(
        rect(59, 7, 92, 64, '#205958') +
          u +
          seg(59, 7, 151, 7, mint, 1.6) +
          seg(59, 71, 151, 71, mint, 1.6) +
          pair(59, 39, 151, 39),
        '凸包　隙間も含める'
      );
    } else {
      const curve = (down) =>
        `<path d="M36 ${down ? 12 : 66} Q105 ${down ? 120 : -42} 174 ${down ? 12 : 66}" stroke="${mint}" stroke-width="3" fill="none"/>` +
        pair(36, down ? 12 : 66, 174, down ? 12 : 66, true);
      left =
        id === 'concave'
          ? panel(curve(false), '凹関数　弦以上')
          : panel(
              poly(
                [
                  [30, 68],
                  [30, 10],
                  [118, 10],
                  [180, 68],
                ],
                '#48427c',
                lav,
                1.6
              ) +
                pair(52, 23, 143, 56) +
                circ(97.5, 39.5, 4, mint),
              '凸集合　線分が中に入る'
            );
      right = panel(curve(true), '凸関数　グラフが弦以下');
    }
    return `<div class="wordVisual">${left}${right}</div>`;
  }

  function costs() {
    put(
      'workload',
      `<div class="extraHead"><div><h1>配合を何回採点すれば、最適とわかる？</h1>
    <p>目標の X 800 g と Y 600 g は 1 kg の容器に入りません。残りを基材で埋める配合のうち、目標とのずれが最小の案を探します。Y の上限は実験03と共通です。</p></div>
    <a class="toLab" href="#blend">03 で配合を試す →</a></div>
    <div class="costTop">
      <div><b>量を変える刻み幅</b><div role="group" aria-label="刻み幅" class="unitRow">${BlendCost.units.map((v) => `<button data-unit="${v}">${v} g</button>`).join('')}</div></div>
      <div class="limitBox"><label for="costCap"><b>Y の上限</b>　<output id="costLimit"></output></label>
      <input type="range" id="costCap" min="15" max="67" step="1" aria-label="Y の上限（03と共通）"></div>
      <button id="costPreset" class="small"></button>
      <div class="walkButtons"><button id="firstCost">最初へ</button><button id="backCost">1手戻る</button><button id="advanceCost">1手進む</button><button class="primary" id="finishCost">最後まで比較</button></div>
    </div>
    <p class="costHint">同じ刻み幅・同じ上限で、誤差 f = (x−0.8)² + (y−0.6)² を最小にします。x, y の単位は kg。<b>1案の誤差を計算すると1回</b>と数えます。</p>
    <div class="costGrid">
      <section class="countCard scan"><div class="counter"><h2>全候補を採点</h2><strong id="allCalls"></strong></div>
        <div class="resultBar" id="allBest"></div><div id="allChart"></div><p class="figHint" id="allCaption"></p>
      </section>
      <section class="countCard rangeCard"><div class="counter"><h2>行を絞って採点</h2><strong id="fewCalls"></strong></div>
        <div class="resultBar" id="fewBest"></div><div id="fewChart"></div><p class="figHint" id="fewCaption"></p>
      </section>
    </div>
    <div id="costResult" class="compare" role="status" aria-atomic="true"></div>
    <section class="costReading"><h2>なぜ、調べていない案を外せるの？</h2>
      <div id="valley" hidden></div>
      <div class="threeReasons">
      <div><h3>1　横の1行から1案に</h3><p>Y を決めると、X は残りの量まで。X の誤差が一番小さいのは、入れられる中で 800 g に最も近い量です。割り算と丸めで選べます。</p></div>
      <div><h3>2　隣り合う2行を比べる</h3><p>各行の最良誤差は、下がってから上がるか、端まで下がります。中央から次の行に移って下がれば左側、上がれば右側を外せます。同点なら左側に最良案を1つ残せます。</p></div>
      <div><h3>3　残り1行で止める</h3><p>外した行にもっと良い案はありません。刻みを10倍細かくすると、総当たりの候補はおよそ100倍。半分に絞る方法なら、行を比べる手順はおよそ3〜4手増えるだけです。</p></div>
      </div>
      <details><summary>上級　1行の代表と二分探索が正しい理由</summary>
        <p>1 kg を n 等分し、X = i/n, Y = j/n、上限を h とします。m = ⌊nh⌋、0 ≤ j ≤ m、0 ≤ i ≤ n−j。総当たりは (m+1)(2n+2−m)/2 回。h を正の定数に固定すると Θ(n²) です。</p>
        <p>0.8n に最も近い整数を k とすると、各行で iⱼ = min(k, n−j)。g(j) = (iⱼ−0.8n)² + (j−0.6n)² がその行の最小誤差の n² 倍です。</p>
        <p>第1項は j ≤ n−k で一定。その次の増分は 1−2(k−0.8n) ≥ 0、以後の増分は毎回2ずつ増えます。第2項の増分も2ずつ増えます。従って差分 g(j+1)−g(j) は単調増加し、符号の切り替わりを二分探索できます。</p>
        <p>比較は高々 ⌈log₂(m+1)⌉ 手、1手に最大2回の採点です。同じ行は再利用。計算では f を 25n² 倍した整数で比較します。刻んだ候補集合そのものは一般に非凸です。この誤差と制約から差分の単調性を示せた点が重要です。</p>
      </details>
      <details id="traceBox" hidden><summary>何を比べた？　採点の記録と再利用</summary><div id="traceTable"></div></details>
      <details><summary>刻みをなくしたら？　03 の射影と最適性の確かめ方</summary>
        <p id="continuous"></p>
        <p>03 の「目標に近づける」では、目標が四角形の外にあります。内側なら目標へ少し近づけるので最適点は境界です。4辺それぞれに垂線を下ろし、足が辺の外なら近い端点に移して、最大4候補を比べます。これは二乗距離と四角形を使った近道です。</p>
        <p>さらに一般に、微分できる凸関数なら接平面が下界です。候補 p でどの許容点 q に対しても ∇f(p)ᵀ(q−p) ≥ 0 と示せれば、f(q) ≥ f(p) が確定します。この四角形では内積は q についてアフィンなので、4頂点の確認だけで十分です。</p>
        <div id="certificate"></div>
      </details>
      <details><summary>AIの計算では何を節約できる？</summary>
        <p>03 の「予測を混ぜる」では各モデルの出力を保存しておきます。重みごとにモデルを再学習する必要はありません。架空の2日分の例では平均二乗誤差がこの配合の f の12.5倍なので、同じ比較順になります。</p>
        <p>一般のデータでは、n件・dモデルの予測行列 P があれば、密な行列での損失 ‖Pw−r‖₂²/n と勾配 2Pᵀ(Pw−r)/n はどちらも1回 O(nd)。1回の勾配で全重みの改善方向の手がかりが得られます。勾配を使う方法には刻みごとの全組合せを用意する必要がありません。</p>
        <p>凸性は、局所最小なら大域最小といえる根拠です。実際の速さは次元、谷の細長さ、許容誤差、勾配・射影の費用などにも依存します。任意の凸問題を二分探索で解けるわけではありません。実物の性能が未知なら、この二乗式を使えるかも検証します。</p>
        <p><a href="#ensemble">同じ制約で予測を混ぜる →</a>　<a href="#term-gradient">勾配を英日用語集で読む →</a></p>
      </details>
      <p class="footNote">「1手進む」は計算した探索記録を順に表示します。採点回数は各解法で数えた値です。実行時間には、行の代表選び、比較、結果の保存、並列化なども影響します。図の描画と検証用の計算は含めません。</p>
    </section>`
    );
    $('costCap').oninput = (e) => changeCap(+e.target.value);
    $('costPreset').onclick = () => changeCap(states[2].h === 2 / 3 ? 30 : 67);
    document.querySelectorAll('[data-unit]').forEach(
      (button) =>
        (button.onclick = () => {
          if (unit !== +button.dataset.unit) {
            unit = +button.dataset.unit;
            clearResult();
            displayCost();
          }
        })
    );
    $('advanceCost').onclick = () => compute(false);
    $('finishCost').onclick = () => compute(true);
    $('backCost').onclick = () => {
      step = Math.max(0, step - 1);
      displayCost();
    };
    $('firstCost').onclick = () => {
      clearResult();
      displayCost();
    };
  }
  function clearResult() {
    step = 0;
    result = null;
  }
  function changeCap(v) {
    const state = states[2];
    state.h = v === 67 ? 2 / 3 : v / 100;
    state.p = project(state.p, state.h);
    state.show = false;
    clearResult();
    displayCost();
  }
  function compute(end) {
    if (!result) {
      const grid = BlendCost.lattice(unit, states[2].h);
      result = { grid, scan: BlendCost.full(grid), fast: BlendCost.halve(grid) };
    }
    const length = result.fast.steps.length;
    step = end ? length : Math.min(length, step + 1);
    displayCost();
  }

  // 左図の軸は g。密な格子は実際に探索した格子とは別に図だけを間引く。
  function drawGrid(g, row, answer) {
    const x = (i) => 40 + (175 * i) / g.n,
      y = (j) => 190 - (175 * j) / g.n;
    const stride = Math.max(1, Math.ceil(g.n / 35));
    let o = poly(
      [
        [x(0), y(0)],
        [x(g.n), y(0)],
        [x(g.n - g.m), y(g.m)],
        [x(0), y(g.m)],
      ],
      '#373368',
      '#a39dff',
      1.15
    );
    for (let j = 0; j <= g.m; j += stride)
      for (let i = 0; i <= g.n - j; i += stride) o += circ(x(i), y(j), stride === 1 ? 2.6 : 1.25, lav);
    const px = x(0.8 * g.n),
      py = y(0.6 * g.n);
    o += seg(x(0), y(0), x(g.n) + 5, y(0), pale, 1) + seg(x(0), y(0), x(0), y(g.n), pale, 1);
    o +=
      text(29, 193, '0', pale, 12, 'end') +
      text(215, 206, '1,000', pale, 12) +
      text(127, 206, 'X (g)', pale, 12) +
      text(51, 17, 'Y (g)', pale, 12, 'start') +
      text(32, 19, '1,000', pale, 11, 'end');
    o +=
      seg(px - 4, py - 4, px + 4, py + 4, red, 2.5) +
      seg(px + 4, py - 4, px - 4, py + 4, red, 2.5) +
      text(px, py - 17, '目標', red, 13, 'middle', 600);
    if (!row) {
      const r = Math.round(g.m / 2);
      o += seg(x(0), y(r), x(g.n - r), y(r), gold, 2.6) + circ(x(g.nearest(r)), y(r), 5, gold, '#141e39', 1);
    } else if (!answer) {
      for (const j of [row.mid, row.mid + 1])
        o += seg(x(0), y(j), x(g.n - j), y(j), gold, 1.6) + circ(x(g.nearest(j)), y(j), 4, gold);
    }
    if (answer) {
      const a = x(answer.x),
        b = y(answer.y);
      o += seg(px, py, a, b, red, 1.5, '3 4') + circ(a, b, 7, mint, '#15213b', 2.5);
    }
    o +=
      text(252, 45, '行の数', pale, 13, 'start') +
      text(252, 68, num(g.m + 1), white, 19, 'start', 700) +
      text(252, 106, '各行の候補', pale, 13, 'start') +
      text(252, 129, num(g.n - g.m + 1) + '〜', white, 16, 'start', 700) +
      text(252, 149, num(g.n + 1) + ' 案', white, 16, 'start', 700);
    o += text(252, 181, stride === 1 ? '全点を表示' : '図のみ間引き', pale, 12, 'start');
    return `<svg viewBox="0 0 354 220" role="img" aria-label="X と Y の格子。Y は ${g.m + 1} 行、1行ごとに候補が1つ減ります。">${o}</svg>`;
  }
  function explainStep(g, row, done) {
    const [l, r] = row ? row.before : [0, g.m];
    const midpoint = row ? row.mid : Math.floor(g.m / 2);
    const left = midpoint * unit,
      right = left + unit;
    const cut = (midpoint + 1 - l) / (r - l + 1),
      takeLeft = row && row.a <= row.b;
    const answer = row ? (takeLeft ? '左' : '右') + 'を残す' : 'どちらを残す？';
    let a = text(177, 20, `今回の範囲　Y = ${l * unit} 〜 ${r * unit} g`, pale, 14);
    const bar = 310;
    a += rect(22, 38, bar * cut - 1, 24, row ? (takeLeft ? '#208f78' : '#38415c') : '#6354a9', 4);
    a += rect(
      23 + bar * cut,
      38,
      bar * (1 - cut) - 1,
      24,
      row ? (takeLeft ? '#38415c' : '#208f78') : '#6354a9',
      4
    );
    a +=
      text(22 + (bar * cut) / 2, 50, midpoint - l + 1 + ' 行', white, 13) +
      text(22 + (bar * (1 + cut)) / 2, 50, r - midpoint + ' 行', white, 13);
    a += text(177, 91, '中央で隣り合う2行を採点', pale, 13);
    [left, right].forEach((v, i) => {
      const u = 92 + 170 * i;
      const val = row ? fmt((i ? row.b : row.a) / g.denom, 6) : '？';
      const better = row && (takeLeft ? i === 0 : i === 1);
      a += rect(u - 73, 107, 146, 73, better ? '#174a46' : '#293656', 8);
      a +=
        text(u, 123, `Y ${v} g`, white, 14, 'middle', 700) +
        text(u, 143, `X ${g.nearest(midpoint + i) * unit} g`, pale, 12) +
        text(u, 163, val, better ? mint : white, 15, 'middle', 700);
    });
    a += text(177, 156, row ? (row.a === row.b ? '=' : takeLeft ? '≤' : '＞') : '?', gold, 15, 'middle', 700);
    a += text(177, 201, answer + (done ? '　残り1行' : ''), row ? mint : gold, 15, 'middle', 700);
    return `<svg viewBox="0 0 354 220" role="img" aria-label="Y の ${left} g と ${right} g の行を比較。${answer}">${a}</svg>`;
  }
  function reviewCurve(g, row) {
    const { minima, y } = result.scan;
    const points = minima.map((value, j) => [46 + (j / g.m) * 320, 152 - (value / g.denom) * 320]);
    let chart = '';
    for (const v of [0, 0.1, 0.2, 0.3, 0.4]) {
      const yy = 152 - v * 320;
      chart += seg(46, yy, 366, yy, '#3b4968', 1) + text(37, yy, fmt(v, 1), pale, 11, 'end');
    }
    chart +=
      text(46, 10, '各行の最小誤差', white, 12, 'start') +
      text(46, 168, '0', pale, 12) +
      text(366, 168, String(g.m * unit), pale, 12) +
      text(206, 168, 'Y (g)', pale, 12);
    chart += path(points, lav, 2.8);
    if (g.m <= 75) for (const p of points) chart += circ(...p, g.m < 15 ? 3.4 : 1.7, lav);
    for (const j of row.sampled) chart += circ(...points[j], 3.5, gold);
    chart += circ(...points[y], 6, mint, '#101e33', 1.6);
    return `<svg viewBox="0 0 400 184" role="img" aria-label="全行の最小誤差を結んだ図。最小は Y が ${y * unit} g の行です。">${chart}</svg>
      <div><h3>採点した行を、谷の上で確かめよう</h3>
      <p>紫の線は総当たりで調べた ${g.m + 1} 行の最小誤差です。二分探索はその全体像を知らずに、黄と緑の ${row.calls} 行だけを採点しました。近い点は重なって見えます。</p>
      <p><strong>緑の点は Y = ${y * unit} g。</strong> ${y === g.m ? '今回は上限まで進んだ行が最良です。' : '底を過ぎると誤差は再び増えていきます。'} 途中に別の谷があれば、隣の2行だけで片側を捨てる根拠が失われます。</p></div>`;
  }
  function displayCost() {
    const cap = states[2].h,
      g = result?.grid || BlendCost.lattice(unit, cap);
    const row = step ? result.fast.steps[step - 1] : null;
    const end = !!row && row.lo === row.hi;
    const best = (t) => `X ${t.x * unit} g　Y ${t.y * unit} g　誤差 ${fmt(t.best / g.denom, 6)}`;
    $('costCap').value = cap === 2 / 3 ? 67 : Math.round(100 * cap);
    const max = cap === 2 / 3 ? '2/3 kg' : Math.round(cap * 1000) + ' g';
    setText('costLimit', max);
    $('costCap').setAttribute('aria-valuetext', max);
    setText('costPreset', cap === 2 / 3 ? '300 g に制限' : '2/3 kg に戻す');
    document
      .querySelectorAll('[data-unit]')
      .forEach((el) => el.setAttribute('aria-pressed', String(+el.dataset.unit === unit)));
    for (const k of ['firstCost', 'backCost']) $(k).disabled = !row;
    for (const k of ['advanceCost', 'finishCost']) $(k).disabled = end;
    setText('allCalls', row ? num(result.scan.calls) + ' 回' : '？ 回');
    setText('fewCalls', row ? num(row.calls) + ' 回' : '？ 回');
    setText('allBest', row ? best(result.scan) : '1行ずつ、入れられる全配合を調べる');
    setText(
      'fewBest',
      end
        ? best(result.fast)
        : row
          ? `${step} 手目　残り ${num(row.hi - row.lo + 1)} 行`
          : '1行から1案を選び、隣の行と比べる'
    );
    put('allChart', drawGrid(g, row, row && result.scan));
    put('fewChart', explainStep(g, row, end));
    setText(
      'allCaption',
      row
        ? `緑の点が格子上の最良案。${num(g.n + 1)} から ${num(g.n - g.m + 1)} まで、各行の案の数を足した回数です。`
        : '黄色は1行の例。紫の点が候補、赤い×が理想です。'
    );
    setText(
      'fewCaption',
      row
        ? `${row.a === row.b ? '同点のため左側を残します。' : row.a < row.b ? '右隣で誤差が増えるので左側を残します。' : '右隣で誤差が減るので右側を残します。'} 緑は残す行です。`
        : '下の数値は各行の最小誤差です。「1手進む」で2行を比較します。'
    );
    if (end) {
      const saved = result.scan.calls - row.calls;
      put(
        'costResult',
        `<b>同じ最適配合を、${num(saved)} 回少ない採点で発見</b> <span>${step} 手で ${2 * step} 件を比較。うち ${2 * step - row.calls} 件は前の結果を再利用しました。採点回数は総当たりの約 ${Number(((100 * row.calls) / g.count).toPrecision(2))}%。</span>`
      );
    } else if (row) {
      put(
        'costResult',
        `<b>${step} 手目　残す範囲は Y = ${row.lo * unit} 〜 ${row.hi * unit} g</b> <span>次に比べるのは残った範囲の中央です。右の帯は毎回、比較前の範囲に拡大しています。</span>`
      );
    } else
      put(
        'costResult',
        '<b>予想してから試そう</b> <span>刻みを10分の1にすると、2つの採点回数はそれぞれ何倍になりそうですか？「最後まで比較」で確認できます。</span>'
      );
    $('valley').hidden = !end;
    put('valley', end ? reviewCurve(g, row) : '');
    $('traceBox').hidden = !row;
    put(
      'traceTable',
      row
        ? `<table class="trace"><thead><tr><th>手</th><th>比較した Y (g)</th><th>残した Y (g)</th><th>採点の累計</th></tr></thead><tbody>${result.fast.steps
            .slice(0, step)
            .map(
              (v, i) =>
                `<tr><td>${i + 1}</td><td>${v.mid * unit} と ${(v.mid + 1) * unit}</td><td>${v.lo * unit}〜${v.hi * unit}</td><td>${v.calls} 回</td></tr>`
            )
            .join('')}</tbody></table>`
        : ''
    );
    if (end) {
      const q = project(target, cap);
      const exact = d2(q, target);
      const gap = result.fast.best / g.denom - exact;
      setText(
        'continuous',
        `連続解は X ${Math.round(q[0] * 1000)} g、Y ${Math.round(q[1] * 1000)} g。誤差 ${fmt(exact, 6)}。${gap > 1e-10 ? '刻みのため誤差が ' + fmt(gap, 6) + ' 増えました。' : '今回は格子に連続解が載っています。125 g 刻みも試してみましょう。'}`
      );
      const grad = q.map((v, j) => 2 * (v - target[j]));
      const vertices = [
        [0, 0],
        [1, 0],
        [1 - cap, cap],
        [0, cap],
      ];
      put(
        'certificate',
        `<p>今回の連続解 p で ∇f(p) = ${xy(grad, 3)}。4頂点での内積はすべて非負です。</p><div class="cert">${vertices
          .map(
            (v) =>
              `<span>q = ${xy(v, 3)}<b>${fmt(
                dot(
                  grad,
                  v.map((a, i) => a - q[i])
                ),
                5
              )}</b></span>`
          )
          .join('')}</div>`
      );
    } else {
      setText('continuous', '「最後まで比較」で、この条件での連続解と格子上の答えの差を表示します。');
      put('certificate', '');
    }
  }
  function init() {
    dictionary();
    costs();
    $('overviewBtn').onclick = () => go('overview');
    $('resumeLab').onclick = () => (resume === 'experiment' ? navigate(page) : go(resume));
    $('wordBtn').onclick = () => go(wordHash(active));
    $('costBtn').onclick = () => go('cost');
    document.querySelector('[data-return]').onclick = () =>
      document.body.dataset.lab ? navigate(page) : go('overview');
  }
  return { init, open, close, reset };
})();
