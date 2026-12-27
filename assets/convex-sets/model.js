// 同じ半平面を線分の検査、図のクリッピング、配合の最適化で共有する。
const eps = 1e-9,
  clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)),
  mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1],
  d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2,
  bounds = (h = 2 / 3) => [
    [-1, 0, 0],
    [0, -1, 0],
    [0, 1, h],
    [1, 1, 1],
  ],
  resid = (p, a) => dot(a, p) - a[2],
  okay = (p, hs) => hs.every((a) => resid(p, a) <= eps),
  box = (l, r, b, t) => [
    [l, b],
    [r, b],
    [r, t],
    [l, t],
  ];
function clip(poly, hs) {
  for (const a of hs) {
    const n = poly.length,
      next = [];
    for (let i = 0; i < n; i++) {
      const p = poly[i],
        q = poly[(i + 1) % n],
        s = resid(p, a),
        u = resid(q, a);
      if (s <= eps) next.push(p);
      if (s <= eps != u <= eps) next.push(mix(p, q, clamp(s / (s - u))));
    }
    poly = next;
  }
  return poly;
}
function segmentRange(p, q, hs) {
  let low = 0,
    high = 1;
  for (const a of hs) {
    const u = resid(p, a),
      v = resid(q, a);
    if (u > eps && v > eps) return null;
    if (u > eps) low = Math.max(low, u / (u - v));
    if (v > eps) high = Math.min(high, u / (u - v));
  }
  return high + eps >= low ? [clamp(low), clamp(high)] : null;
}
const target = [0.8, 0.6];
function project(p, h) {
  if (okay(p, bounds(h))) return p.slice();
  const poly = [
    [0, 0],
    [1, 0],
    [1 - h, h],
    [0, h],
  ];
  let best = poly[0];
  poly.forEach((v, i) => {
    const w = poly[(i + 1) % 4],
      z = w.map((x, j) => x - v[j]);
    const t = clamp(dot(z, [p[0] - v[0], p[1] - v[1]]) / (dot(z, z) || 1));
    const q = mix(v, w, t);
    if (d2(q, p) < d2(p, best)) best = q;
  });
  return best;
}
function solve(s) {
  const h = s.h;
  const f = (p) => (s.lp ? p[0] + s.k * p[1] : d2(p, target));
  const opt = !s.lp ? project(target, h) : s.k > 1 ? [1 - h, h] : [1, 0];
  const answer = f(opt),
    score = f(s.p);
  return {
    f,
    opt,
    answer,
    score,
    gap: Math.max(0, s.lp ? answer - score : score - answer),
    many: s.lp && s.k === 1,
  };
}
// x+y=1 の辺を一次元で表す。評価関数を切り替えても探索の更新則は共通。
const starts = [0.35, 0.425, 0.56, 0.73, 0.95],
  steps = 32;
function feasibleX(x, m) {
  return x >= 1 / 3 - eps && x <= 1 + eps && (m !== 1 || x <= 0.45 + eps || x >= 0.55 - eps);
}
function loss(x, m) {
  return m === 2 ? Math.min(2 * (x - 0.45) ** 2 + 0.125, 2 * (x - 0.8) ** 2 + 0.08) : 2 * (x - 0.6) ** 2 + 0.08;
}
function stepX(x, m) {
  const center = m !== 2 ? 0.6 : 2 * (x - 0.45) ** 2 + 0.125 <= 2 * (x - 0.8) ** 2 + 0.08 ? 0.45 : 0.8;
  let y = 0.75 * x + 0.25 * center;
  if (m === 1 && y > 0.45 && y < 0.55) y = y <= 0.5 ? 0.45 : 0.55;
  return clamp(y, 1 / 3, 1);
}
function paths(m) {
  return starts.map((x) => {
    const a = [x];
    for (let k = 0; k < steps; k++) a.push(stepX(a[k], m));
    return a;
  });
}
function proof(m, t) {
  const a = 0.45,
    b = m === 2 ? 0.8 : 0.6,
    x = a + (b - a) * t,
    fa = loss(a, m),
    fb = loss(b, m);
  return { a, b, x, fa, fb, value: loss(x, m), bound: fa + t * (fb - fa), ok: feasibleX(x, m) };
}
// M₀ = B, Mₙ₊₁ = (A + Mₙ)/2。05 と同じ配合を使い、距離は X の量の差を g で表す。
const midpointSteps = 12;
function midpoint(m, n, radius) {
  const t = 2 ** -n;
  const current = proof(m, t);
  const previous = n ? proof(m, 2 * t) : null;
  // 両端は整数 g。開区間の境界を正確に扱うため kg の差を先に取らない。
  const distance = Math.abs(Math.round(current.b * 1000) - Math.round(current.a * 1000)) * t;
  const inside = distance < radius;
  const improves = current.ok && current.value < current.fa;
  const average = previous?.ok && current.ok ? (current.fa + previous.value) / 2 : null;
  return { ...current, t, previous, average, distance, inside, improves, witness: inside && improves };
}
function shapeData(m, h) {
  // 半径1の円板。左右の中心間隔は1.2。2円の重なりの最高点は0.8。
  const spread = 0.6,
    y = m === 2 ? 0.8 * h : h,
    r = Math.sqrt(Math.max(0, 1 - y * y));
  const edge = m < 2 ? r : m === 2 ? r - spread : r + spread;
  const legal = (x) =>
    m === 1 ? Math.abs(Math.abs(x) - r) < eps : m === 3 ? Math.abs(x) >= spread - r - eps : true;
  return { y, r, edge, legal, all: m === 1 ? false : m === 3 ? r >= spread - eps : true };
}
function init(i) {
  return [
    {
      mask: [true, true, true, true],
      ps: [
        [0.8, 0.1],
        [0.2, 0.6],
      ],
      t: 0.5,
      edit: 0,
    },
    { m: 3, h: 0.92, t: 0.5 },
    { h: 2 / 3, k: 1.5, ml: false, lp: false, p: [0.5, 0.35], show: false },
    { m: 0, k: 0 },
    { m: 0, t: 0.01 },
    { m: 0, n: 0, radius: 10 },
  ][i];
}

// 2日分の架空データ。モデルの予測値は固定し、重みだけを変える。
function forecast(p) {
  const [x, y] = p,
    base = 1 - x - y;
  const forecasts = [
    [19, 14, 14],
    [18, 23, 18],
  ];
  const predicted = forecasts.map(([u, v, w]) => u * x + v * y + w * base);
  const mse = d2(predicted, [18, 21]) / 2;
  return { predicted, mse, base };
}
if (typeof module !== 'undefined' && module.exports)
  module.exports = {
    init,
    project,
    bounds,
    clip,
    box,
    mix,
    okay,
    segmentRange,
    shapeData,
    solve,
    proof,
    midpoint,
    midpointSteps,
    paths,
    stepX,
    loss,
    feasibleX,
    forecast,
  };
