// 動画内の用語は該当する説明の冒頭へ。定義を補う発展項目の時刻は null。
const ConvexWords = (() => {
  const items = [];
  let group;
  const add = (id, en, ja, time, english, simple, math, ai, demo, related, aliases = '', note = '') =>
    items.push({
      id,
      group,
      en,
      ja,
      time,
      english,
      simple,
      math,
      ai,
      demo,
      related: related.split(' '),
      aliases,
      note,
    });

  group = '凸の意味';
  add(
    'convex',
    'Convex',
    '凸（とつ）',
    0,
    'In a convex set, the whole segment between any two points stays inside.',
    '英語の convex は形容詞で、日常では外にふくらんだ形を指します。数学では、何が凸なのかに注目。集合なら「間も全部選べる」、関数なら「途中の値が両端を結ぶ線を超えない」です。',
    'convexity は名詞で「凸性」。z = (1−t)A + tB、0 ≤ t ≤ 1 とおく。集合なら z ∈ C、関数なら f(z) ≤ (1−t)f(A) + t f(B) を、条件を満たす任意の A, B, t について調べます。',
    '「どの重みを使えるか」と「その重みで誤差がどう変わるか」を別々に点検します。前者が凸集合、後者が凸関数なら、局所的に最小の誤差は全体でも最小です。',
    'proof',
    'set function nonconvex',
    'convexity 凸性 とつ とつせい',
    '「凸」という字の輪郭や出っ張りで判定すると誤ります。数学でいう凸集合には、平らな線分や一点も含まれます。'
  );
  add(
    'set',
    'Convex set',
    '凸集合',
    55,
    'Mix any two allowed points in any proportion. The result is allowed too.',
    '合格した2案ならどれを選んでも、半々でも 99 対 1 でも合格です。1組でうまくいくだけでは足りません。',
    'C ⊆ ℝⁿ が凸 ⇔ 任意の A, B ∈ C と t ∈ [0,1] について (1−t)A + tB ∈ C。空集合も定義上は凸です。',
    '3つの固定モデルの重みを非負、合計1にします。許された2組の重みの平均も使えるため、制約を守って更新できます。',
    'conditions',
    'combination intersection feasible',
    'convex sets とつしゅうごう'
  );
  add(
    'segment',
    'Line segment',
    '線分',
    70,
    'A line segment joins two endpoints and contains all points between them.',
    '2点をまっすぐ結んだ、端から端までの部分です。両側に無限に延ばしたものを直線といいます。',
    'A から B への線分は {A + t(B−A) | 0 ≤ t ≤ 1}。異なる2点で t を全実数に広げると直線です。',
    '更新前の重み A と提案 B の間を調べると、どのくらい動かすかを1つの数 t で決められます。',
    'conditions',
    'combination set boundary',
    'straight line endpoints alpha α アルファ 直線'
  );
  add(
    'midpoint',
    'Midpoint',
    '中点（ちゅうてん）',
    null,
    'The midpoint is halfway between two points. Each endpoint has weight one half.',
    'A と B を半々に混ぜた点です。次に A とその中点を混ぜると、B の割合は 1/4。A からの距離も初めの 1/4 です。',
    'M₀ = B、Mₙ₊₁ = (A + Mₙ)/2 とおくと Mₙ = A + 2⁻ⁿ(B−A)。凸集合ならどの中点も含まれ、凸関数ならその点での値は両端の値の平均以下です。',
    '固定した予測モデルの混合比を A と B の平均にすると、二乗誤差は両者の二乗誤差の平均以下。ニューラルネットの内部パラメータを平均する場合には、一般に同じ保証はありません。',
    'midpoint',
    'combination function local',
    'mid-point ちゅうてん 半分 中点凸性',
    '動画の middle region は集合が重なる領域。midpoint は線分の真ん中の一点です。中点を繰り返す実験は、凸結合の説明を発展させたものです。'
  );
  add(
    'combination',
    'Convex combination',
    '凸結合',
    95,
    'Take a weighted average with nonnegative weights that sum to one.',
    '2案を3対7で混ぜるなら 0.3A + 0.7B。割合は負にせず、合計を1にします。動画で線分をたどる α がこの割合です。',
    'Σᵢ wᵢ pᵢ で wᵢ ≥ 0、Σᵢ wᵢ = 1。2点の場合は (1−α)A + αB。重みを負にできる一般の線形結合とは区別します。',
    '予報を混ぜる実験では、X と Y の重みが x, y、残りが 1−x−y。この3つが非負なら混合予測は各日の最小予測と最大予測の間です。',
    'ensemble',
    'segment hull simplex',
    'weighted average parameter alpha α 加重平均 パラメータ'
  );
  add(
    'nonconvex',
    'Nonconvex',
    '非凸',
    154,
    'One pair with a missing point on its segment disproves convexity of a set.',
    '両端は合格でも、途中に不合格が1点でもあれば集合は非凸。穴がなくても、くぼみがあれば起こります。',
    '集合なら A, B ∈ C、t ∈ (0,1) で (1−t)A+tB ∉ C となる反例があれば十分。関数なら凸性の不等式を破る例を探します。',
    '「重みをちょうど1個だけ選ぶ」という制約や、複数の谷のある損失で生じます。非凸でも解ける場合はありますが、局所最小だけでは大域最小の保証になりません。',
    'shapes',
    'union convex function',
    'non-convex non convex 反例'
  );
  add(
    'function',
    'Convex function',
    '凸関数',
    841,
    'The graph lies on or below every chord between two points of the graph.',
    '両端の評価を直線で結んでみます。途中のグラフがどこでもその線以下なら凸です。例は f(x) = x²。日本語では「下に凸」とも呼びます。',
    '凸な定義域上で f((1−t)A+tB) ≤ (1−t)f(A)+t f(B)。微分可能なら接平面は全域で下界になります。凸関数の非負係数の和も凸です。',
    '固定した予測を重みで混ぜて二乗誤差を最小にすると、重みについて凸です。ニューラルネット本体まで同時に訓練すると、この性質は一般には保てません。',
    'proof',
    'set concave loss gradient',
    'objective function 弦 下に凸 二乗',
    '動画の終わりでは次の話題として登場します。集合の線分は「選べるか」、関数の弦は「いくらか」の判定です。'
  );
  add(
    'concave',
    'Concave function',
    '凹関数',
    null,
    'A concave function lies on or above its chords.',
    '両端を結んだ直線よりグラフが上か、ちょうど線上にあります。f(x) = −x² が一例です。',
    'f が凹 ⇔ −f が凸。アフィン関数は等号が常に成立し、凸でも凹でもあります。非凸な関数が必ず凹になるわけではありません。',
    '凸集合上の凹な対数尤度の最大化は、その符号を反転した損失の凸最小化と等価です。例えば線形のロジスティック回帰です。',
    'linear',
    'function nonconvex lp',
    'おう concavity 上に凸'
  );

  group = '図形と境界';
  add(
    'collection',
    'Set / Element',
    '集合・要素',
    55,
    'A set is a collection. An element is a member of it.',
    '集合は、何が入っているかを決めた集まりです。1つの配合案を1つの点として表すと、合格する配合全体が集合で、それぞれの点が要素です。',
    'p ∈ C は p が集合 C の要素であること、p ∉ C は要素でないこと。C ⊆ D は C の全要素が D にも入ることです。',
    'データの集合、選べる重みの集合、予測できる値の集合は別のものです。どの集合を描いているか確認すると、軸の意味を読み取れます。',
    'conditions',
    'set feasible intersection',
    'element member belongs to subset 集合 要素 部分集合 ∈ ∉ ⊆'
  );
  add(
    'dimension',
    'High-dimensional space',
    '高次元空間',
    406,
    'Each coordinate records one number. A point can represent a whole model.',
    'X と Y を決めるなら2つの数で1案。100個の数を選ぶなら、1案は100次元の点です。2点を結ぶ考え方は同じです。',
    'z ∈ ℝᵈ は d 個の実数を持つベクトルです。2点 A, B を固定すると、(1−t)A+tB の各成分を混ぜるだけなので、線分上の1点は O(d) で計算できます。',
    '100万個のパラメータを持つモデルも、全部の値を並べれば1点です。2つのモデルの重みを混ぜたときの損失が凸になる保証はありません。出力の混合と区別します。',
    'ensemble',
    'combination variable loss',
    'dimension high dimensional parameters ℝ ベクトル 空間 次元'
  );
  add(
    'disk',
    'Disk / Circle',
    '円板・円周',
    227,
    'A closed disk includes the inside. A circle is just the boundary.',
    '塗りつぶした円板なら、左右の端の中点も中にあります。輪郭だけの円周では中心が抜けています。',
    '閉円板は x²+y² ≤ 1、円周は x²+y² = 1。円板は凸。円周では (−1,0) と (1,0) の中点 (0,0) が反例です。',
    '特徴ベクトルの長さに「1以下」という上限をつける制約は凸です。「必ず1」に正規化する等式制約では中間点が使えない場合があります。',
    'shapes',
    'ball boundary inequality',
    'disc filled disk circle hollow ring unit circle リング 円 円盤',
    '9分39秒付近の unit circle は、直前の「半径が1以下」と合わせて読むと単位閉円板を指します。等号か不等号かを確認しましょう。'
  );
  add(
    'boundary',
    'Boundary / Interior',
    '境界・内部',
    139,
    'Every neighborhood of a boundary point meets the set and its complement.',
    'どんなに拡大しても内側と外側の両方が見える位置が境界。少し動かしても必ず中にいられる点は内部です。',
    '境界 ∂C = cl(C) ∩ cl(Cᶜ)。開円板 x²+y² < 1 は境界を含まず、閉円板 x²+y² ≤ 1 は含みます。どちらも凸です。',
    '上限ぴったりまで使う配合が最良のこともあります。制約付きでは、境界で最適な点の勾配がゼロでなくても構いません。',
    'blend',
    'disk feasible gradient',
    'open closed interior 開集合 閉集合 境界点'
  );
  add(
    'polyhedron',
    'Polyhedron',
    '多面体',
    266,
    'A convex polyhedron can be described by finitely many linear inequalities.',
    '平らな面で区切られた形です。この講義の後半で4本の線に囲まれる四角形は、2次元での例です。',
    '凸最適化では P = {z | Az ≤ b} を多面体と呼びます。等式は対向する2本の不等式にできます。有界ならポリトープです。',
    '原料の上限や線形の予算制約を足すたび、行列に行を追加できます。係数だけ変えて同じ種類の問題を解き直せます。',
    'conditions',
    'halfspace system intersection',
    'polyhedra polytope 多角形 凸多面体',
    '日常の多面体には、くぼみのある形もあります。ここでは有限個の閉半空間の共通部分という最適化での定義を使います。'
  );
  add(
    'halfspace',
    'Half-plane / Half-space',
    '半平面・半空間',
    340,
    'A line divides a plane into two sides. An inequality selects one side.',
    '平面を1本の直線で分けた片側です。3次元以上では、同じ役割の領域を半空間と呼びます。',
    'a ≠ 0 に対し aᵀz ≤ b は閉半空間、aᵀz < b は開半空間。どちらも凸。等号だけを満たす部分が超平面です。',
    'x + y ≤ 1 で「材料の合計を1 kg以内」にできます。線形分類器もスコア wᵀu+b の符号で入力空間を2つの側に分けます。',
    'conditions',
    'plane inequality system',
    'half space half plane halfspace 半平面'
  );
  add(
    'plane',
    'Hyperplane',
    '超平面',
    431,
    'A hyperplane is a flat set one dimension below its surrounding space.',
    '2次元では直線、3次元では平面です。高次元でも、一次式を等号で固定すると同じ考え方が使えます。',
    'a ≠ 0 に対して {z ∈ ℝⁿ | aᵀz = b} の次元は n−1。両端で値が b なら、凸結合しても b です。',
    '3つの重みの和が1なら、重み空間では1枚の平面の上だけを探索します。さらに非負条件を加えると三角形が残ります。',
    'ensemble',
    'halfspace simplex affine',
    'hyper plane line plane 平面 等式'
  );
  add(
    'ball',
    'Ball / Sphere',
    '球・球面',
    383,
    'A ball contains the inside. A sphere contains only points at one radius.',
    '中身まで詰まった球と、表面だけの球面を区別します。円板と円周の関係を高次元に持ち上げたものです。',
    '中心 c、半径 r > 0 の閉球は ‖z−c‖₂ ≤ r、球面は ‖z−c‖₂ = r。閉球は凸で、球面は対蹠点の中点が外れるため非凸です。',
    'L2 ノルムに上限を置くと重みを閉球に収められます。単位長に固定する埋め込みでは、平均後に長さが変わります。',
    'shapes',
    'disk ellipsoid norm',
    'sphere n-sphere nphere ユークリッド球 球体',
    '動画中の sphere という語だけでは内部を含むか決まりません。厳密な用語と図の意図を分け、凸といえるのは内部を含む球の方です。'
  );
  add(
    'ellipsoid',
    'Ellipsoid',
    '楕円体',
    390,
    'A filled ellipsoid is a stretched or rotated ball.',
    '中身のある球を方向ごとに伸ばしたり回したりした形です。2次元なら内部を含む楕円になります。',
    'Q が対称正定値なら (z−c)ᵀQ(z−c) ≤ 1 は凸です。等号だけなら通常は表面になり、凸ではありません。',
    '二次の損失が基準値以下になる範囲は楕円体になることがあります。細長い谷では、勾配法が方向によって進みにくくなります。',
    'blend',
    'ball qp gradient',
    'ellipoid 楕円 楕円面'
  );
  add(
    'cone',
    'Convex cone',
    '凸錐（とつすい）',
    390,
    'Add two allowed directions or scale them by nonnegative numbers and stay inside.',
    '同じ頂点を出発する方向の集まりです。許された2つの方向を、負でない倍率で伸ばして足しても中に残ります。',
    'u, v ∈ K、a, b ≥ 0 なら au + bv ∈ K。凸結合と違い a+b = 1 は不要です。例は非負象限です。',
    '重みをすべて非負にするだけなら凸錐です。和を1に固定すると、断面として確率単体が現れます。',
    'conditions',
    'simplex combination halfspace',
    '円錐 cone quadrant orthant 象限 非負直交象限'
  );
  add(
    'hull',
    'Convex hull',
    '凸包（とつほう）',
    454,
    'The convex hull is the smallest convex set containing all the original points.',
    '点の周りに輪ゴムをかけ、内側まで塗った範囲を想像してください。くぼみを埋めて、すべての混合案も加えます。',
    'conv(S) は S を含む全凸集合の共通部分。S の点の有限個の凸結合をすべて集めた集合とも一致します。',
    '固定モデルの予測ベクトルを非負・総和1で混ぜて作れる全予測が凸包です。実測ベクトルが外側なら、どんな重みでも誤差をゼロにはできません。',
    'shapes',
    'combination union intersection',
    'convex hole convex hall hull hole とつほう',
    '7分34秒付近の自動字幕には convex hole と出ました。7分27秒の章名は The Convex Hull。先生が読む H-U-L-L は船体の hull です。'
  );

  group = '制約と集合の操作';
  add(
    'constraint',
    'Constraint',
    '制約条件',
    25,
    'A constraint is a rule each candidate must satisfy.',
    '候補を使ってよいかを決めるルールです。「合計を1 kg以内にする」と「合計をぴったり1 kgにする」は違う制約です。',
    '不等式 gᵢ(z) ≤ 0 と等式 hⱼ(z) = 0 などで指定します。各 gᵢ が凸で hⱼ がアフィンなら、これらの共通部分は凸です。',
    '重みの非負条件は違反を許さないルールです。一方、損失に罰点を加える正則化では、違反の程度と他の損失の兼ね合いが生まれます。',
    'conditions',
    'inequality feasible objective',
    'constraints 条件 等式制約 不等式制約'
  );
  add(
    'inequality',
    'Inequality constraint',
    '不等式制約',
    498,
    'An inequality sets a limit. Check whether equality is allowed.',
    '「以下」「以上」は境界を含み、「未満」「より大きい」は含みません。動画では x ≥ 0 の反対側は x < 0 です。',
    'aᵀz ≤ b は凸な領域を作ります。非線形でも g が凸なら g(z) ≤ 0 の領域は凸。逆向きの例 x² ≥ 1 は2つに分かれます。',
    '‖w‖₂² ≤ 1 は凸です。逆に ‖w‖₂² ≥ 1 では、w と −w が両方使えても平均の 0 は使えません。',
    'conditions',
    'halfspace system disk',
    'less than greater than equality nonlinear linear 非線形 線形 ≥ ≤ < >'
  );
  add(
    'feasible',
    'Feasible set / region',
    '実行可能集合・実行可能領域',
    25,
    'The feasible set contains every choice satisfying all constraints.',
    'ルールをすべて守る案を集めたものです。合格していても、もっと良い案があるかもしれません。',
    'C = {z | gᵢ(z) ≤ 0, hⱼ(z) = 0（すべての i, j）}。C = ∅ なら実行可能解は存在しません。C が空でなくても最小値を取るとは限りません。',
    '重みが非負で和が1、かつモデル Y の比率が上限以下なら使えます。まず候補の合否を確かめ、次に予測誤差で比較します。',
    'conditions',
    'infeasible intersection objective',
    'feasible region feasibility 許容領域 実行可能解'
  );
  add(
    'infeasible',
    'Infeasible region',
    '実行不可能領域',
    532,
    'A choice is infeasible if it breaks at least one rule.',
    'どれか1つでも条件を破ると使えません。許された領域の外全部です。',
    '全空間に対する C の補集合 Cᶜ。1つの半空間の外側は凸ですが、閉円板の外側は非凸です。C が凸でも Cᶜ の凸性は決まりません。',
    '配合の目標 (0.8,0.6) は合計1.4で不合格です。制約を無視した学習の最良点をそのまま採用できない場面です。',
    'blend',
    'feasible projection boundary',
    'infeasible complement 補集合 不適合'
  );
  add(
    'intersection',
    'Intersection',
    '共通部分・積集合',
    633,
    'A point must belong to every set. This is the AND rule.',
    '「A社の条件も、B社の条件も両方守る」という「かつ」の操作です。各条件が凸なら、何個重ねても共通部分は凸です。',
    'A, B ∈ ⋂ᵢ Cᵢ なら A と B はすべての Cᵢ に属します。各 Cᵢ が凸なら線分も全 Cᵢ に入るため、その共通部分に入ります。',
    '予測の合成に総和1、非負、個別モデルの利用上限を追加できます。制約を追加するたび、共通部分が空にならないかも確かめます。',
    'conditions',
    'union hull system',
    'intersections AND ∩ かつ 積集合 交わり'
  );
  add(
    'union',
    'Union',
    '和集合',
    null,
    'A point can belong to either set or both. This is the OR rule.',
    '「または」の操作です。左の円板の点と右の円板の点を混ぜると、どちらにも入らない点ができることがあります。',
    'C ∪ D = {z | z ∈ C または z ∈ D}。各々が凸でも和集合は一般に凸とは限りません。C ⊆ D なら和集合は D です。',
    '「モデル X を使うか Y を使うか」の二者択一に対し、混合を許す凸包への置き換えは別の問題です。解が現場で使えるか確認します。',
    'shapes',
    'intersection hull nonconvex',
    'OR ∪ または'
  );
  add(
    'system',
    'System of linear inequalities',
    '連立一次不等式',
    708,
    'Each row of the matrix describes one linear limit.',
    'たくさんの条件をひとまとめにした書き方です。動画の Ax ≤ b の A は条件の係数表、b は各行の上限です。',
    '変数を z = (x,y)ᵀ と書くと、A の各行は (−1,0), (0,−1), (0,1), (1,1)。b = (0,0,2/3,1)ᵀ。Az ≤ b は成分ごとの比較です。',
    '多くの候補の制約違反は行列積と比較で一括判定できます。行列が疎なら、ゼロでない係数の数に応じた処理で済みます。',
    'conditions',
    'polyhedron halfspace lp',
    'Ax ≤ b Ax<=b matrix vector 行列 ベクトル 線形不等式'
  );

  group = '最適化と機械学習';
  add(
    'variable',
    'Decision variable',
    '決定変数',
    null,
    'A decision variable is a quantity the optimizer can choose.',
    '計算機に決めてもらう量です。ここでは X と Y の量を変えます。目標の800 gと600 gや上限は、1回の探索中は固定します。',
    'min_{z∈C(h)} f(z;u) なら z が決定変数で、目標 u と上限 h は問題を指定するパラメータです。凸性はどの変数について考えるかを明示します。',
    '予測を混ぜる例では、予測行列 P は固定で重み w を変えます。P と w が両方とも未知なら積 Pw があるので、同じ凸性の議論は使えません。',
    'blend',
    'objective constraint dimension',
    'parameter variable パラメータ 変数'
  );
  add(
    'objective',
    'Objective function',
    '目的関数',
    25,
    'An objective function assigns the score we want to minimize or maximize.',
    '候補を1個の数字で評価します。目標とのズレなら小さい方を、性能スコアなら大きい方を選びます。',
    'min_{z∈C} f(z) の f が目的関数。最小値は数、argmin はそれを達成する点の集合です。最大化は −f の最小化に直せます。',
    '学習では、データへの当てはまりを表す損失と正則化項を足す場合があります。学習時の目的と、新しいデータで測る性能を区別します。',
    'blend',
    'loss feasible optimization',
    'objective cost function score argmin 目的 評価関数'
  );
  add(
    'optimization',
    'Convex optimization',
    '凸最適化',
    562,
    'Minimize a convex function over a convex feasible set.',
    '選べる範囲は凸、最小にしたい評価も凸。この両方がそろうと、近所に改善案がない点は全体でも最良です。',
    'min f(z), z ∈ C。C が凸、f が C 上で凸。最大化なら凹関数を扱います。解の存在、一意性、個々の算法の速さは追加の条件に依存します。',
    '各モデルの予測を固定し、混合の重みだけを二乗誤差で学習すると凸問題です。凸になる変数を選び出すと、より大きな学習問題の一部を確実に解けます。',
    'starts',
    'function local gradient',
    'convex optimization problem 凸計画'
  );
  add(
    'affine',
    'Affine function',
    'アフィン関数',
    null,
    'An affine function is a linear function plus a constant.',
    'まっすぐな傾きに切片を加えた式です。たとえば気温の予測 14 + 5x は、x が0でも14から始まります。',
    'f(z) = aᵀz + b。f((1−t)A+tB) = (1−t)f(A)+tf(B) で、凸かつ凹。b = 0 なら線形です。',
    '特徴量を固定すると、最後の線形層の出力は重みとバイアスについてアフィンです。そこに二乗損失を適用すると凸になります。',
    'ensemble',
    'function lp plane',
    'linear function バイアス 切片'
  );
  add(
    'lp',
    'Linear programming',
    '線形計画法（LP）',
    785,
    'Optimize a linear score under linear constraints.',
    '材料を1 kg増やすごとの得点が固定なら、配合量と点数の積を足して、ルール内で最高点を探します。',
    'min cᵀz, Az ≤ b, Ez = d。教材の四角形では頂点のどれかで最適値を取ります。得点の傾き次第で、辺全体が同点になることもあります。',
    '混合予測の絶対誤差を減らすなら、各誤差 r に上限変数 u を置き −u ≤ r ≤ u とし、Σu を最小化する LP にできます。',
    'linear',
    'qp system affine',
    'LP 線形計画問題 線形プログラミング',
    'ここでの programming は、条件のもとで計画を立てるという意味です。'
  );
  add(
    'qp',
    'Quadratic programming',
    '二次計画法（QP）',
    793,
    'Optimize a quadratic objective under linear constraints.',
    'ずれの二乗を足して最小にする配合が一例です。二次式なら必ず凸、とは限りません。',
    'min ½zᵀQz + cᵀz, Az ≤ b, Ez = d。対称な Q が半正定値なら凸二次計画です。この配合では Q = 2I、定数項は最小点に影響しません。',
    '予測行列 P を固定した重み学習の二乗誤差は、ヘッセ行列が 2PᵀP/n です。vᵀPᵀPv = ‖Pv‖₂² ≥ 0 なので凸です。',
    'blend',
    'loss lp projection',
    'QP quadratic program positive semidefinite PSD 二次計画問題 ヘッセ行列 半正定値',
    '13分台の説明は凸な QP を想定して読みます。線形制約で実行可能集合が凸になっても、目的関数は別に確認します。'
  );
  add(
    'loss',
    'Least squares',
    '最小二乗法',
    414,
    'Choose parameters that minimize the sum of squared residuals.',
    '予測から実測を引き、二乗して合計します。プラスとマイナスが打ち消し合わず、大きなずれほど強く響きます。',
    '固定した P に対し ‖Pw−r‖₂² を最小化します。データ数 n で割ると平均二乗誤差（MSE）。目的全体を正の定数倍しても最小点は同じです。',
    '2日分の予測を混ぜると、MSE は [(5x−4)²+(5y−3)²]/2。配合の二乗誤差の12.5倍です。重みの選択後には別のデータで汎化を確認します。',
    'ensemble',
    'qp objective norm',
    'le squares least squares fitting loss function mean squared error MSE 残差 平均二乗誤差 損失',
    '6分54秒付近の自動字幕では le squares と表示されました。未知の変数をデータに合わせる文脈から、標準用語の least squares と読みました。'
  );
  add(
    'simplex',
    'Probability simplex',
    '確率単体',
    null,
    'All weights are nonnegative and add up to one.',
    '割合を並べたベクトル全体です。3つの重みなら、x と y を決めると残りは 1−x−y です。',
    'Δ = {w ∈ ℝᵏ | wᵢ ≥ 0, Σwᵢ = 1}。動画の四角形は3成分の確率単体を2次元で表し、さらに y ≤ 2/3 で切ったものと解釈できます。',
    '複数の予測を混ぜる重みを置けます。負の重みを許すと、元のモデルの予測の範囲を超える値も作れるようになります。',
    'ensemble',
    'combination hull plane',
    'simplex weights ensemble 混合比 アンサンブル 重み'
  );
  add(
    'norm',
    'Euclidean norm',
    'ユークリッドノルム（L2）',
    null,
    'The Euclidean norm measures straight-line length.',
    '原点からの直線距離です。2点の差の長さを測れば、その2点の間の距離になります。',
    '‖z‖₂ = √(Σᵢ zᵢ²)。添字の2はノルムの種類、‖z‖₂² の右上の2は二乗です。二乗しても距離を最小にする点は変わりません。',
    '配合で使う ‖z−u‖₂² は2成分を同じ単位で比べています。単位や尺度が異なるときは重み付けを検討します。',
    'blend',
    'projection ball loss',
    'L2 ノルム norm distance 距離'
  );

  group = '探索と計算コスト';
  add(
    'local',
    'Local / Global minimum',
    '局所最小・大域最小',
    null,
    'A local minimum beats or ties nearby choices. A global minimum beats or ties every choice.',
    '近所でいちばん良いのが局所最小、すべての候補の中でいちばん良いのが大域最小です。同点も認めます。',
    '局所最小点 A には、ある r > 0 が存在し、z ∈ C かつ ‖z−A‖ < r なら f(A) ≤ f(z)。大域最小では距離の条件が要りません。',
    '初期値ごとに違う点に止まっても、値が同じなら両方とも最適な可能性があります。単なる反復の停止は局所最小の証明にもなりません。',
    'starts',
    'optimization gradient function midpoint',
    'local minima global minima 局所解 大域解 最適解 初期値'
  );
  add(
    'gradient',
    'Gradient',
    '勾配',
    null,
    'A gradient gives the first-order change of a function in any direction.',
    '各材料をほんの少し増やしたときの変化率を並べた矢印です。制約がなければ、逆向きに少し動くのが改善の手がかりです。',
    '微分可能な凸関数では f(q) ≥ f(p) + ∇f(p)ᵀ(q−p)。許された全 q についてこの内積が非負なら p は大域最小点です。',
    '誤差逆伝播で勾配をまとめて計算し、重みを更新します。深層学習のような非凸問題では、勾配がゼロでも鞍点のことがあります。',
    'proof',
    'projection local function',
    'grad derivative gradient descent 偏微分 導関数 勾配降下法'
  );
  add(
    'projection',
    'Euclidean projection',
    'ユークリッド射影',
    null,
    'Project a point by finding the closest allowed point.',
    '使えない理想案に、いちばん近い合格案を探します。理想案がすでに合格ならそのままです。',
    'Π_C(u) = argmin_{z∈C} ‖z−u‖₂²。空でない閉凸集合では最近点が一意です。実験03では、外の目標から各辺への最近点を比べます。',
    '射影勾配法は z を Π_C(z−η∇f(z)) に更新します。制約が複雑なら、射影自体の計算コストも重要です。',
    'blend',
    'gradient norm qp',
    'projected gradient descent PGD 射影勾配法 最近点'
  );
  add(
    'evaluation',
    'Function evaluation',
    '目的関数の評価',
    null,
    'One evaluation computes the objective value for one candidate.',
    '1つの配合を式に入れて誤差を出す作業を1回と数えます。同じ値を保存して再利用すると、その分は再計算が不要です。',
    '評価回数 N と1回のコスト T が分かれば、採点部分の逐次時間の目安は NT。候補生成、比較、メモリ操作、並列化の影響もあります。',
    '固定した各モデルの予測を最初に保存すると、配合を変えるたびに元のモデルを学習・推論し直す必要がありません。',
    'cost',
    'grid binary loss',
    '計算量 評価回数 コスト 目的関数値 キャッシュ'
  );
  add(
    'grid',
    'Grid search',
    '格子探索・総当たり',
    null,
    'Evaluate every allowed point on a chosen grid.',
    '1 kgを10 gずつなど決まった幅で区切り、合格した組合せを全部採点します。刻みの間にある答えは選べません。',
    'X, Y を1/n kg刻み、Yの上限を h、m = ⌊hn⌋ とすると、候補数は Σⱼ₌₀ᵐ(n−j+1)。h > 0 が一定なら Θ(n²) です。',
    'ハイパーパラメータを d 個、それぞれ k 通り試す直積格子は kᵈ 通りです。重みの学習が凸でも、検証誤差がハイパーパラメータについて凸とは限りません。',
    'cost',
    'binary evaluation qp',
    'brute force exhaustive search 全探索 グリッドサーチ'
  );
  add(
    'binary',
    'Binary search',
    '二分探索',
    null,
    'Use a monotone test to discard about half of the remaining choices.',
    '隣り合う2行で誤差が下がるか比べます。谷が1つと分かると、底があり得ない側の候補をまとめて外せます。',
    'この配合で各行の最小誤差を g(j) とすると前進差分 g(j+1)−g(j) は単調増加。初めて非負になる位置を探し、最後まで負なら右端を採用します。',
    '順序と単調な判定条件が分かるときに使えます。任意のニューラルネットの学習率や、任意の多変数凸関数をこの方法だけで探索できるわけではありません。',
    'cost',
    'grid evaluation function',
    'bisection log 二分法 探索範囲 対数'
  );
  return items;
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConvexWords;
