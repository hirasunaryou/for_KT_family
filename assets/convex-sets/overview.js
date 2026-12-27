// トピックの入口と、途中のリンクから来た人のための前提。表示だけを受け持つ。
const LabOverview = (() => {
  const grams = (v) => Math.round(v * 1000);
  const amount = (v) => (Math.abs(grams(v) - v * 1000) > eps ? '約' : '') + grams(v) + ' g';
  const cap = (h) => (Math.abs(h - 2 / 3) < eps ? '2/3 kg' : amount(h));
  const pctWeight = (v) => (Math.abs(grams(v) - v * 1000) > eps ? '約' : '') + pct(v);
  const unit = (x, y) => `X ${amount(x)} ＋ Y ${amount(y)}`;
  function sample(k) {
    const [a, b] = init(0).ps;
    const [x, y] = [a, b, mix(a, b, 0.5)][k],
      rest = 1 - x - y;
    const values = [x, y, rest];
    picks('sample', k);
    setText('exampleName', ['配合 A', '配合 B', 'A と B を半々にした M'][k]);
    put(
      'exampleBar',
      values
        .map(
          (v, i) =>
            `<b class="part${'XYZ'[i]}" style="width:${(v * 100) / 1.4}%">${v >= 0.24 ? grams(v) : ''}</b>`
        )
        .join('')
    );
    put('exampleAmounts', values.map((v, i) => `<span>${['X', 'Y', '基材'][i]}　${amount(v)}</span>`).join(''));
  }
  function initBoard() {
    document.querySelectorAll('[data-sample]').forEach((b) => (b.onclick = () => sample(+b.dataset.sample)));
    sample(0);
  }
  const item = (label, explanation) => `<div><b>${label}</b><span>${explanation}</span></div>`;
  const note = (title, body) => `<p><strong>${title}</strong>${body}</p>`;
  function conditions() {
    const [a, b] = s.ps;
    const recipe = (label, p) => {
      const rest = 1 - p[0] - p[1];
      const possible = okay(p, bounds());
      return item(label + '　' + unit(...p), possible ? '基材 ' + amount(rest) : '元の4条件では不合格');
    };
    return {
      who:
        recipe('A', a) +
        recipe('B', b) +
        item('M　2案を混ぜた配合', `A ${pctWeight(1 - s.t)} ＋ B ${pctWeight(s.t)}`),
      title: '材料 X・Y と、点 A・B・M の読み方',
      body:
        note(
          '背景',
          '1 kg の試作品を作ります。横軸 x は材料 X、縦軸 y は材料 Y の量で、単位は kg。残りの 1 − x − y は基材です。配合1案が図の1点です。'
        ) +
        note(
          '合格の意味',
          '最初は x ≥ 0、y ≥ 0、y ≤ 2/3、x + y ≤ 1 の4条件をすべて満たすこと。条件を外すと、紫の範囲はチェック中の条件だけで決まります。'
        ) +
        note(
          'まず試す',
          'A と B を紫の範囲に置き、B の割合を変えます。表が判定しているのは混合案 M。半々のとき、M は線分の中点です。'
        ),
      next: '同時に満たす条件を増やしても凸のままです。では「どちらかを満たせばよい」に変えると？',
    };
  }
  function shapes() {
    return {
      who:
        item('A・B　図形上の2点', '横の線分の左端と右端') +
        item('M　線分上の点', 'A から B へ進む割合で移動') +
        item(
          'いまの条件　' + shapeNames[s.m],
          [
            '内部と円周を含む',
            '円周だけを含む',
            '両方の円板に入る',
            '少なくとも一方に入る',
            '2つの円板を凸に包む',
          ][s.m]
        ),
      title: 'なぜ配合の次に円が出てくる？',
      body:
        note(
          '背景',
          '01 の配合で調べたのは「合格した2点の間も合格か」です。ここでは材料の単位を離れ、図形の内側に線分が収まるかだけを見ます。'
        ) +
        note(
          '見比べる',
          '「円板」から「円周だけ」へ、次に「かつ ∩」から「または ∪」へ。線分を上下させ、両端が合格でも途中に不合格が出るか調べます。'
        ) +
        note('反例', '凸であるにはどの2点で試しても成功する必要があります。失敗する組が1つでもあれば非凸です。'),
      next: '選べる範囲がわかったら、その中でどの案を選ぶか。次は配合の良さを数値で比べます。',
    };
  }
  function blend() {
    const [x, y] = s.p,
      rest = 1 - x - y;
    if (s.ml)
      return {
        who:
          item('X・Y・Z　気温を予測する3モデル', '各日の予測は固定。動かすのは重み') +
          item('黄色の点　モデルの重み', `X ${pctWeight(x)}、Y ${pctWeight(y)}、Z ${pctWeight(rest)}`) +
          item('採点　小さいほど良い', '2日分の実測とのずれを二乗して平均'),
        title: '配合が AI の予測にどう変わった？',
        body:
          note(
            '読み替え',
            '1 kg を 100% と考えます。横軸 x は X の重み、縦軸 y は Y の重み、残りは Z。重みは非負で合計 1、Y の重みには上限があります。'
          ) +
          note(
            '表の1日目',
            `X が 19 ℃、Y と Z は 14 ℃。X の重みを x とすると、混合予測は 14 ＋ 5x。今は約 ${fmt(forecast(s.p).predicted[0], 3)} ℃ です。実測の 18 ℃ と比べます。`
          ) +
          note(
            '何を学習する？',
            '2日目も同じ重みを使い、平均二乗誤差を小さくします。固定した予測の混ぜ方を決める問題です。各モデルの内部まで訓練するときに同じ凸性があるとは限りません。'
          ),
        next: '次は材料の配合に戻り、同じ目標でも出発点で探索の結果が変わるかを考えます。',
      };
    return {
      who:
        item('X・Y　材料の量', '合計 1 kg 以内、Y は ' + cap(s.h) + ' まで') +
        item('黄色の点　あなたの案', unit(x, y) + '、基材 ' + amount(rest)) +
        (s.lp
          ? item('目標　得点を上げる', `1 kg あたり X は 1 点、Y は ${fmt(s.k, 1)} 点`)
          : item('目標　ずれを小さく', '理想は X 800 g、Y 600 g')),
      title: s.lp ? '配合の良さをどう比べる？' : '1 kg に入らない理想と、誤差の計算',
      body:
        note(
          '背景',
          '横軸 x は X、縦軸 y は Y の量です。単位は kg。紫の範囲には作れる配合がすべて入ります。目標を切り替えても、いま選んだ配合と Y の上限は引き継ぎます。'
        ) +
        (s.lp
          ? note(
              '得点',
              'X と Y の量に 1 kg あたりの点数を掛けて足し、合計点を最大にします。基材の得点は 0。点数が同じ案は同じ直線上です。'
            )
          : note(
              '誤差',
              '理想は合計 1.4 kg。そこで X と Y それぞれの目標との差を二乗して足します。たとえば (0.50, 0.35) なら (−0.30)² ＋ (−0.25)² = 0.1525。'
            )) +
        note(
          '操作',
          '黄色の点を動かして自分の案を決め、答え合わせをします。次に Y の上限を変えて、先ほどの案をまだ選べるか考えます。'
        ),
      next: '次は X と Y だけで 1 kg を使い切る場合に絞ります。03 の上限変更や採点方法は 04 に引き継ぎません。',
    };
  }

  // 04〜06 では基材を 0 g に固定。03 の上限変更は引き継がない。
  const narrow = 'X が x kg なら Y は (1 − x) kg。Y は最大 2/3 kg なので、1/3 ≤ x ≤ 1 です。';
  function modelStory() {
    if (s.m === 2) return '評価は 2(x−0.45)² + 0.125 と 2(x−0.80)² + 0.080 の小さい方。2つの谷ができます。';
    return (
      '理想とのずれを二乗して足すと、評価は (x−0.8)² + (1−x−0.6)² です。' +
      (s.m === 1 ? 'ただし 0.45 ＜ x ＜ 0.55 は禁止です。' : '')
    );
  }
  const condition = () =>
    ['どの途中の配合も選べる・谷は1つ', '450 g ＜ X ＜ 550 g を禁止', '2つの谷を持つ評価に変更'][s.m];
  function startsStory() {
    return {
      who:
        item('①〜⑤　探索の出発点', '同じ問題を違う配合から解く') +
        item('横軸は X、縦軸は評価値', 'Y は残り。グラフの低い方が良い') +
        item('比較する条件', condition()),
      title: 'なぜ軸が変わった？　5点の意味と採点方法',
      body:
        note('1 kg を使い切ると？', narrow + modelStory()) +
        note(
          '5つの出発点',
          `X が ${starts.map(grams).join('、')} g の5案です。「1歩」ごとに近くで評価が下がる向きへ進み、条件の外に出たら選べる範囲の最近点に戻します。`
        ) +
        note(
          '見るところ',
          '近くの合格案にもっと良いものがない点が局所最小、全体で最も良い点が大域最小です。5点の行き先を比べます。計算が止まっただけで局所最小とは言えません。'
        ),
      next: 'もし近くでは一番でも、遠くにもっと良い案があったら？　次は2つの配合だけで確かめます。',
    };
  }
  function pairStory(mid) {
    const d = proof(s.m, 1);
    const xA = grams(d.a),
      xB = grams(d.b);
    return {
      who:
        item('A　近くで一番か調べる案', unit(d.a, 1 - d.a) + '　評価 ' + fmt(d.fa, 3)) +
        item('B　A より良い遠くの案', unit(d.b, 1 - d.b) + '　評価 ' + fmt(d.fb, 3)) +
        (mid
          ? item('中点 M　今の案と A を半々に', 'B から始め、毎回 A との距離を半分に')
          : item('動かす量　B の割合', 'A から出発。100% で B に到着')),
      title: 'A・B はどう選んだ？　配合と評価値の出どころ',
      body:
        note('どの配合が選べる？', narrow + modelStory()) +
        note(
          '01 とは別の2案を固定',
          s.m === 2
            ? 'A は左の谷底で 0.125。B は右の谷底で 0.080。右の谷に合わせて B の X を 600 g から 800 g に変えました。'
            : (s.m === 1 ? 'A は禁止区間の左端の配合。' : '条件を変えても比べられるよう、A の X は 450 g に固定。') +
              'B は遠くにある改善案の一例です。<br>A　(0.45−0.80)² + (0.55−0.60)² = 0.125<br>B　(0.60−0.80)² + (0.40−0.60)² = 0.080'
        ) +
        (mid
          ? note(
              'なぜ A に戻す？',
              `遠くの B が良くても、近くでは A が一番かもしれません。X の量の差 ${xB - xA} g を半分ずつにして、どんなに狭い範囲にも A より良い合格案を作れるか調べます。比較相手は毎回 A です。`
            )
          : note(
              '1% は何の 1%？',
              `図の横軸は B の割合、縦軸は評価値です。B を 1% 混ぜると、X の量は A と B の差 ${xB - xA} g の 1%、つまり ${(xB - xA) / 100} g だけ増えます。その分、Y を減らします。`
            )),
      next: mid
        ? '05 は A から小さく進む見方、06 は B から A に戻る見方です。どちらも、より良い案が遠くにしか存在しないことがあり得るかを調べています。'
        : '1% よりもっと狭い範囲なら、A が一番かもしれません。06 で同じ条件を選び、B から A に向かって中点を繰り返しとりましょう。',
    };
  }
  function refresh() {
    const data = [conditions, shapes, blend, startsStory, () => pairStory(false), () => pairStory(true)][page]();
    put('who', data.who);
    setText('whyHere', data.title);
    put('storyBody', data.body);
    put('nextIdea', data.next);
    if (page >= 3) {
      const goal =
        s.m === 2
          ? '2つの谷を持つ評価値を小さくします。'
          : '理想（X 800 g・Y 600 g）とのずれが評価値。小さい方が良い案です。' +
            (s.m === 1 ? condition() + '。' : '');
      setText('sub', 'X と Y で 1 kg を作ります。' + goal + lead[page][1]);
    }
  }
  return { init: initBoard, sample, refresh };
})();
