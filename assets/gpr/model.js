/* Exact scalar GP with independent Gaussian observation errors. No DOM dependencies. */
const GP = (() => {
  'use strict';
  const sumProduct = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
  const range = n => Array.from({length: n}, (_, i) => i);
  const axis = range(121).map(i => i / 4);

  function cholesky(matrix) {
    const L = matrix.map(row => row.map(() => 0));
    for (let i = 0; i < L.length; ++i) {
      for (let j = 0; j <= i; ++j) {
        let v = matrix[i][j];
        for (let k = 0; k < j; ++k) v -= L[i][k] * L[j][k];
        if (i === j && !(v > 0)) throw new RangeError('Expected a positive definite covariance');
        L[i][j] = i === j ? Math.sqrt(v) : v / L[j][j];
      }
    }
    return L;
  }

  function lowerSolve(L, b) {
    const v = b.slice();
    for (let i = 0; i < v.length; ++i) {
      for (let j = 0; j < i; ++j) v[i] -= L[i][j] * v[j];
      v[i] /= L[i][i];
    }
    return v;
  }

  function solve(L, b) {
    const v = lowerSolve(L, b);
    for (let i = v.length - 1; i >= 0; --i) {
      for (let j = i + 1; j < v.length; ++j) v[i] -= L[j][i] * v[j];
      v[i] /= L[i][i];
    }
    return v;
  }

  function fit(points, {length = 4, noise = 0.3, scale = 1.5,
                        mean = () => 5, feature = x => x,
                        squaredDistance = (a,b) => (feature(a) - feature(b)) ** 2,
                        jitter = 0} = {}) {
    const prior = scale ** 2;
    const kernel = (a, b) => prior * Math.exp(-0.5 * squaredDistance(a, b) / length ** 2);
    const cross = x => points.map(p => kernel(x, p.x));
    const K = points.map(p => cross(p.x));
    const C = K.map((row, i) => row.map((v, j) => v + (i === j ? noise ** 2 + jitter : 0)));
    const L = cholesky(C);
    const residuals = points.map(p => p.y - mean(p.x));
    const alpha = solve(L, residuals);
    const fitCost = sumProduct(residuals, alpha) / 2;
    const volume = L.reduce((sum, row, i) => sum + Math.log(row[i]), 0);
    const constant = points.length * Math.log(2 * Math.PI) / 2;
    function predict(x) {
      const k = cross(x);
      const projected = lowerSolve(L, k);
      const reduction = sumProduct(projected, projected);
      const variance = Math.max(0, prior - reduction);
      return {x, k, mu: mean(x) + sumProduct(k, alpha), variance, reduction,
              sd: Math.sqrt(variance), readingSD: Math.sqrt(variance + noise ** 2)};
    }
    return {predict, points, kernel, mean, length, noise, scale, jitter, C, K, L, alpha, residuals,
            weights: x => solve(L, cross(x)), fitCost, volume, constant, nll: fitCost + volume + constant};
  }

  function normalGenerator(seed) {
    let state = seed >>> 0;
    const uniform = () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return (state + 0.5) / 4294967296;
    };
    return () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
  }

  // Coupled prior/posterior samples on the 0.25 m grid. Condition each prior
  // sample using its own mock measurements, preserving correlations across x.
  function samples(model, seed, count = 6) {
    const {kernel, mean, points, noise, L} = model;
    const indices = points.map(p => axis.indexOf(p.x));
    if (indices.includes(-1)) throw new RangeError('Observation off sampling grid');
    // Numerical regularization is confined to drawing the smooth prior paths.
    const priorL = cholesky(axis.map(x => axis.map(t => kernel(x, t) + (x === t ? 1e-10 : 0))));
    return range(count).map(i => {
      const normal = normalGenerator(seed + i * 9871);
      const z = axis.map(normal);
      const prior = axis.map((x, j) => mean(x) + sumProduct(priorL[j], z));
      const delta = points.map((p, j) => p.y - prior[indices[j]] - noise * normal());
      const update = solve(L, delta);
      return axis.map((x, j) => prior[j] + sumProduct(points.map(p => kernel(x, p.x)), update));
    });
  }

  return {axis, fit, samples, normalGenerator, sumProduct};
})();
if (typeof module !== 'undefined') module.exports = GP;
