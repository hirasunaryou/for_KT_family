// 1 kg を n 等分した共通の格子。分子を整数で比較し、丸めや同点処理の差を避ける。
const BlendCost = (() => {
  const units = [125, 100, 10, 1];
  function lattice(unit, h) {
    if (!units.includes(unit) || !(h >= 0 && h <= 1)) throw new RangeError('配合条件の範囲外');
    const n = 1000 / unit;
    const m = Math.floor(n * h + 1e-10);
    return {
      n,
      m,
      unit,
      h,
      denom: 25 * n * n,
      count: ((m + 1) * (2 * n + 2 - m)) / 2,
      nearest: (j) => Math.min(Math.round((4 * n) / 5), n - j),
      score: (i, j) => (5 * i - 4 * n) ** 2 + (5 * j - 3 * n) ** 2,
    };
  }
  // どちらも j は小さい方、同じ行なら i は大きい方を優先する。
  function full(grid) {
    // 総当たりで評価済みの値だけを、解いた後の解説図でも使う。
    const minima = [];
    let calls = 0,
      best = Infinity,
      x = 0,
      y = 0;
    for (let j = 0; j <= grid.m; j++) {
      let low = Infinity;
      for (let i = grid.n - j; i >= 0; i--) {
        const v = grid.score(i, j);
        calls++;
        if (v < low) low = v;
        if (v < best) {
          best = v;
          x = i;
          y = j;
        }
      }
      minima.push(low);
    }
    return { x, y, best, calls, minima };
  }
  // g(j) の前進差分は単調増加。この教材の二乗誤差と制約から示せる性質。
  function halve(grid) {
    const seen = new Map();
    function probe(j) {
      if (!seen.has(j)) seen.set(j, grid.score(grid.nearest(j), j));
      return seen.get(j);
    }
    let lo = 0,
      hi = grid.m;
    const steps = [];
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      const a = probe(mid),
        b = probe(mid + 1);
      const before = [lo, hi];
      if (a <= b) hi = mid;
      else lo = mid + 1;
      steps.push({ before, mid, a, b, lo, hi, calls: seen.size, sampled: [...seen.keys()] });
    }
    const best = probe(lo);
    return { x: grid.nearest(lo), y: lo, best, calls: seen.size, steps };
  }
  return { units, lattice, full, halve };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BlendCost;
