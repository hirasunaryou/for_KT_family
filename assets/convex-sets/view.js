const $ = (s) => document.getElementById(s),
  put = (id, s) => {
    const e = $(id);
    if (e && e.innerHTML !== String(s)) e.innerHTML = s;
  },
  setText = (id, s) => {
    if ($(id) && $(id).textContent !== String(s)) $(id).textContent = s;
  },
  fmt = (n, k = 2) => (Math.abs(n) < 0.5 * 10 ** -k ? 0 : n).toFixed(k),
  xy = (p, k = 2) => '(' + p.map((n) => fmt(n, k)).join(', ') + ')',
  signed = (v, k = 4) => (v < 0 ? '−' : v > 0 ? '+' : '') + fmt(Math.abs(v), k),
  pct = (t) => Number((100 * t).toFixed(1)) + '%',
  smallNum = (v) => Number(v.toFixed(3)).toString(),
  fCap = (h) => (Math.abs(h - 2 / 3) < eps ? '2/3' : fmt(h)),
  colors = ['#ffca72', '#86d4ff', '#c1a5ff', '#ff9aa5', '#69edd2'],
  mint = '#66efd1',
  gold = '#ffcb73',
  red = '#ff9284',
  lav = '#b5a3ff',
  white = '#f6f8ff',
  pale = '#c6d2ed',
  dim = '#899cc6',
  video = 'https://www.youtube.com/watch?v=eUhnyZ--kGY',
  link = (t, name) => `<a rel="noopener noreferrer" target="_blank" href="${video}&amp;t=${t}s">${name} ↗</a>`,
  key = (title, c, type = '') =>
    `<span><i class="key ${type}" style="${type === 'dash' ? 'color' : 'background-color'}:${c}"></i>${title}</span>`,
  fillKey = (s = '実行可能領域') => key(s, '#6354a9', 'fill'),
  choice = (i, name, what = 'mode') => `<button type="button" data-${what}="${i}">${name}</button>`,
  range = (id, title, min, max, step, v, ends = '') =>
    `<div class="block"><label for="${id}" class="row label">${title}<output id="${id}Val"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${v}">${ends}</div>`,
  note = () => '<div id="note" class="note" role="status" aria-atomic="true"></div>',
  tell = (s, desc, type = '') => {
    $('note').className = 'note ' + type;
    put('note', '<b>' + s + '</b>' + desc);
  },
  picks = (data, value) =>
    document
      .querySelectorAll('[data-' + data + ']')
      .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset[data] === value))),
  modeBtns = () =>
    `<div class="modes" role="group" aria-label="比較条件">${choice(0, '両方とも凸')}${choice(1, '制約だけ非凸')}${choice(2, '評価だけ非凸')}</div>`,
  states = [0, 1, 2, 3, 4, 5].map(init),
  svg = $('svg');
let page = 0,
  s = states[0],
  expert = false,
  running = false,
  animation = 0,
  drag = null,
  canvasMap = null;
const lead = [
  [
    '合格した2つの案。混ぜても合格？',
    'AとBを動かし、2案の間にある点 M が、選んだ条件をすべて満たすか確かめよう。',
    741,
    '動画 12:21　4つの制約',
  ],
  [
    '「かつ」を「または」に変えると？',
    '2点はどちらも集合の中。線分が一度でも外にはみ出せば、その集合は非凸です。',
    222,
    '動画 03:42　凸と非凸',
  ],
  [
    '理想の配合が作れない。どこまで近づける？',
    '1 kg の試作品に材料 X を x kg、Y を y kg 入れ、残りを基材で埋めます。Y は最大 2/3 kg です。',
    null,
    '応用  ·  線形計画と二次計画',
  ],
  [
    '出発点が違うと、答えも変わる？',
    'X と Y でちょうど 1 kg 使い切る場合に絞ります。図の横軸は X の量、Y の量は 1 − x です。',
    null,
    '応用  ·  局所最小と大域最小',
  ],
  [
    '遠くにもっと良い案があれば、1%だけ進んでも？',
    '候補 A より評価値の小さい B を用意しました。A から B に近づくと、制約と評価値はどう変わるでしょう。',
    null,
    '応用  ·  局所最小が大域最小になる理由',
  ],
  [
    'A のすぐ近くに、もっと良い案を作れる？',
    'X と Y で合計 1 kg。遠くの良い案 B から出発し、毎回 A との中点をとって、A に近づけます。',
    null,
    '応用  ·  中点と局所最小',
  ],
];
function head(a, b, c, d) {
  setText('title', a);
  setText('sub', b);
  put('source', c === null ? `<span class="pilltext">${d}</span>` : `<span class="source">${link(c, d)}</span>`);
}
function text(x, y, message, color = pale, size = 14, anchor = 'middle', weight = 500, cls = '') {
  return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="central" class="${cls}">${message}</text>`;
}
const seg = (x, y, u, v, color, width = 1, dash = '', op = 1) =>
    `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${width}" opacity="${op}" stroke-dasharray="${dash || 'none'}" stroke-linecap="round"/>`,
  rect = (x, y, w, h, fill, rx = 0, extra = '') =>
    `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${rx}" fill="${fill}" ${extra}/>`,
  circ = (x, y, r, fill, stroke = 'none', sw = 1, extra = '') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`,
  poly = (pts, fill, stroke = 'none', w = 1, extra = '') =>
    `<polygon points="${pts.map((x) => x.join(',')).join(' ')}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" fill="${fill}" ${extra}/>`,
  path = (pts, c, w = 2, dash = '', op = 1) =>
    `<polyline points="${pts.map((x) => x.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash || 'none'}" opacity="${op}"/>`,
  diamond = (x, y, r, c, outline = '#131e38') =>
    poly(
      [
        [x, y - r],
        [x + r, y],
        [x, y + r],
        [x - r, y],
      ],
      c,
      outline,
      2
    ),
  defs = `<defs><linearGradient id="area" x1="0" y1="0" x2="0.85" y2="1"><stop stop-color="#8970f5" stop-opacity=".57"/><stop offset="1" stop-color="#7052ed" stop-opacity=".23"/></linearGradient><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="8" height="8" fill="#ff9980" fill-opacity=".10"/><path d="M0 0V8" stroke="#ff9c8d" stroke-opacity=".48" stroke-width="2"/></pattern></defs>`;
function size() {
  const b = svg.getBoundingClientRect(),
    w = Math.max(220, Math.round(b.width)),
    h = Math.max(160, Math.round(b.height));
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  return { w, h, small: w < 470, fs: w < 370 ? 11.5 : w < 500 ? 12.5 : 14 };
}
function setSvg(out, desc) {
  svg.setAttribute('aria-label', desc);
  svg.innerHTML = defs + out;
}
function dotMark(x, y, c, name, r = 7, handle = '', hollow = false) {
  return (
    `<g ${handle !== '' ? 'data-handle="' + handle + '"' : ''}>` +
    circ(x, y, r + 6, c, 'none', 1, 'opacity=".13"') +
    circ(x, y, r, hollow ? '#1b2440' : c, '#101932', 2) +
    (name ? text(x, y, name, '#151c36', r + 2, 'middle', 800) : '') +
    circ(x, y, Math.max(r, 16), 'transparent') +
    '</g>'
  );
}
function frame(x0, x1, y0, y1, xt, yt, al, bl, metric = false, pad = {}) {
  const { w, h, fs, small } = size();
  let L = pad.L ?? (small ? 38 : 55),
    R = w - (pad.R ?? (small ? 12 : 22)),
    T = pad.T ?? 30,
    B = h - (pad.B ?? 43);
  let sx = (R - L) / (x1 - x0),
    sy = (B - T) / (y1 - y0);
  if (metric) {
    const sc = Math.min(sx, sy);
    L += ((sx - sc) * (x1 - x0)) / 2;
    T += ((sy - sc) * (y1 - y0)) / 2;
    sx = sc;
    sy = sc;
    R = L + sx * (x1 - x0);
    B = T + sy * (y1 - y0);
  }
  const X = (x) => L + (x - x0) * sx,
    Y = (y) => B - (y - y0) * sy,
    P = (p) => [X(p[0]), Y(p[1])],
    inv = (x, y) => [(x - L) / sx + x0, (B - y) / sy + y0];
  let o = rect(L, T, R - L, B - T, '#0c142a', 7, 'stroke="#4e628b" stroke-opacity=".45" fill-opacity=".27"');
  o += `<defs><clipPath id="plotclip">${rect(L, T, R - L, B - T, 'white', 6)}</clipPath></defs>`;
  for (let [x, name] of xt) {
    o += seg(X(x), T, X(x), B, '#3d4d72', 1, '', 0.58);
    if (name != null) o += text(X(x), B + 14, name, pale, fs, 'middle', 450, 'num');
  }
  for (let [y, name] of yt) {
    o += seg(L, Y(y), R, Y(y), '#3d4d72', 1, '', 0.58);
    if (name != null) o += text(L - 8, Y(y), name, pale, fs, 'end', 450, 'num');
  }
  o +=
    text(L, T - 15, bl, white, fs + 0.6, 'start', 650) +
    text((R + L) / 2, B + 34, al, white, fs + 0.5, 'middle', 650);
  const g = { X, Y, P, L, R, T, B, w, h, small, fs, sx, sy, inv, x0, x1, y0, y1, o };
  canvasMap = g;
  return g;
}
function plane(metric = false) {
  const ticks = (start, end) =>
    Array.from({ length: end - start + 1 }, (_, k) => {
      const i = k + start;
      return [i / 10, i >= 0 && i % 2 === 0 ? smallNum(i / 10) : null];
    });
  const g = frame(
    metric ? -0.09 : -0.18,
    1.1,
    metric ? -0.07 : -0.14,
    metric ? 0.77 : 1.08,
    ticks(metric ? 0 : -1, 10),
    ticks(metric ? 0 : -1, metric ? 7 : 10),
    metric ? (s.ml ? 'モデル X の重み x' : '材料 X  ·  x (kg)') : 'x',
    metric ? (s.ml ? 'モデル Y の重み y' : '材料 Y  ·  y (kg)') : 'y',
    true,
    { L: 36, R: 12, T: 26, B: metric ? 45 : 40 }
  );
  return g;
}
function filled(g, hs) {
  return poly(clip(box(g.x0, g.x1, g.y0, g.y1), hs).map(g.P), 'url(#area)');
}
const clipGroup = (o) => '<g clip-path="url(#plotclip)">' + o + '</g>';
function infiniteLine(g, a, c, sw = 1.8, dash = '', op = 1) {
  const { P, x0, x1, y0, y1 } = g;
  const pts =
    a[1] === 0
      ? [
          [a[2] / a[0], y0],
          [a[2] / a[0], y1],
        ]
      : [
          [x0, (a[2] - a[0] * x0) / a[1]],
          [x1, (a[2] - a[0] * x1) / a[1]],
        ];
  return path(pts.map(P), c, sw, dash, op);
}
function lineBand(g, v, w, h) {
  return v === 0
    ? seg(g.X(0), g.Y(0), g.X(0), g.Y(h), lav, w)
    : v === 1
      ? seg(g.X(0), g.Y(0), g.X(1), g.Y(0), lav, w)
      : v === 2
        ? seg(g.X(0), g.Y(h), g.X(1 - h), g.Y(h), lav, w)
        : seg(g.X(1 - h), g.Y(h), g.X(1), g.Y(0), lav, w);
}
function coords(g, e) {
  const b = svg.getBoundingClientRect();
  return g.inv(((e.clientX - b.left) * g.w) / b.width, ((e.clientY - b.top) * g.h) / b.height);
}
function draw1() {
  const g = plane(),
    { X, Y, P, L, T, R, B, fs, small } = g,
    hs = bounds().filter((_, i) => s.mask[i]),
    [a, b] = s.ps,
    m = mix(a, b, s.t);
  let r = segmentRange(a, b, hs),
    v = okay(m, hs),
    both = okay(a, hs) && okay(b, hs);
  const n = hs.length,
    met = hs.filter((h) => resid(m, h) <= eps).length;
  let o = g.o,
    z = filled(g, hs);
  z += infiniteLine(g, bounds()[0], dim, 1.1) + infiniteLine(g, bounds()[1], dim, 1.1);
  for (const h of hs) z += infiniteLine(g, h, lav, 1.7, n === 4 ? '6 5' : '', 0.94);
  if (n === 4) for (let i = 0; i < 4; i++) z += lineBand(g, i, 2.9, 2 / 3);
  o += clipGroup(z);
  if (s.mask[0]) o += text(X(0.15), Y(0.985), 'x ≥ 0', lav, fs + 1, 'start', 650, 'halo');
  if (s.mask[1]) o += text(X(0.96), Y(-0.065), 'y ≥ 0', lav, fs + 1, 'end', 650, 'halo');
  if (s.mask[2]) o += text(X(0.01), Y(2 / 3) - 14, 'y ≤ 2/3', lav, fs + 1, 'start', 650, 'halo');
  if (s.mask[3]) o += text(X(0.77), Y(0.49), 'x + y ≤ 1', lav, fs + 1, 'middle', 650, 'halo');

  const l = (t, u, c, dash) => path([P(mix(a, b, t)), P(mix(a, b, u))], c, 3.4, dash);
  if (!r) o += l(0, 1, red, '6 5');
  else {
    if (r[0] > 0) o += l(0, r[0], red, '6 5');
    if (r[1] < 1) o += l(r[1], 1, red, '6 5');
    o += l(r[0], r[1], gold);
  }
  const size = small ? 10 : 12;
  const abClose = d2(P(a), P(b)) < (size * 2 + 1) ** 2;
  for (let i = 0; i < 2; i++) {
    const [x, y] = P(s.ps[i]);
    o += dotMark(x, y, okay(s.ps[i], hs) ? gold : red, abClose ? '' : 'AB'[i], abClose ? 5 : size, i);
    if (abClose)
      o += text(clamp(x + (i ? 18 : -18), L + 4, R - 4), y + 12, 'AB'[i], gold, fs, 'middle', 750, 'halo');
  }
  const [mx, my] = P(m);
  const overlap = [a, b].some((p) => d2(P(p), P(m)) < (size + 9) ** 2);
  o += overlap ? circ(mx, my, 16, 'none', v ? mint : red, 2.5) : diamond(mx, my, small ? 8 : 10, v ? mint : red);
  let ty = my - 23;
  if (ty < T + 5) ty = my + 26;
  const tag = abClose
    ? 'M'
    : overlap
      ? s.t === 0
        ? 'M = A'
        : s.t === 1
          ? 'M = B'
          : s.t < 0.5
            ? 'M ≈ A'
            : 'M ≈ B'
      : 'M';
  o += text(clamp(mx, L + 14, R - 14), ty, tag, v ? mint : red, fs + 2, 'middle', 800, 'halo');
  o += text(R, T - 15, 'A ' + xy(a) + '    B ' + xy(b), pale, small ? 11 : fs, 'end', 500, 'num');

  setText('shareVal', pct(s.t));
  const vals = [m[0], m[1], m[1], m[0] + m[1]];
  bounds().forEach((a, i) => {
    $('cond' + i).classList.toggle('off', !s.mask[i]);
    $('c' + i).checked = s.mask[i];
    setText('real' + i, fmt(vals[i], 4));
    put(
      'pass' + i,
      !s.mask[i]
        ? '除外'
        : resid(m, a) <= eps
          ? '<span class="pass">✓ 合格</span>'
          : '<span class="fail">× 超過</span>'.replace('超過', i < 2 ? '不足' : '超過')
    );
  });
  setText('stack', n === 4 ? '1条件から始める' : '次の条件を追加');
  setText('readM', 'M = ' + xy(m, 4));
  put(
    'caption',
    `<b>${small ? 'A・B をドラッグ' : '黄色の A・B をドラッグ'}</b>　${both ? '紫の領域の外にも移せます。' : '破線は条件から外れた区間です。'} ${!small ? 'A・B キーで点を選び、矢印キーで移動できます。' : ''}`
  );
  if (g.w - (R - L) > 258 && n === 4) {
    const x = R + (g.w - R) / 2;
    const y = T + (B - T) * 0.3;
    o += text(x, y, '合計  x + y', pale, fs, 'middle', 650);
    for (const [j, pt] of [a, m, b].entries()) {
      const col = okay(pt, hs) ? (j === 1 ? mint : gold) : red;
      o += text(
        x,
        y + 35 + j * 36,
        ['A', 'M', 'B'][j] + '   ' + fmt(pt[0] + pt[1], 4),
        col,
        fs,
        'middle',
        600,
        'num'
      );
    }
    const left = L / 2 - 11;
    o += text(left, y, '混ぜる割合', pale, fs, 'middle', 650);
    const bw = Math.min(90, L - 52);
    o +=
      rect(left - bw / 2, y + 32, bw, 9, '#615378', 4) + rect(left - bw / 2, y + 32, bw * (1 - s.t), 9, gold, 4);
    o +=
      text(left, y + 68, 'A　' + pct(1 - s.t), gold, fs + 1, 'middle', 700) +
      text(left, y + 100, 'B　' + pct(s.t), white, fs + 1, 'middle', 700);
  }
  setSvg(
    o,
    `A ${xy(a)} と B ${xy(b)} の間の M ${xy(m, 4)}。${both ? '線分全体が条件を満たします。' : '条件に合わない点があります。'}`
  );
  if (!n)
    tell(
      '条件をすべて外しました',
      '今はどの点も選べます。「次の条件を追加」で、残る範囲を見ましょう。',
      'neutral'
    );
  else if (both)
    tell(
      `線分全体が合格　${met} / ${n}`,
      n === 4
        ? 'A と B がともに合格なら、混ぜる割合を変えても、4条件をすべて満たします。'
        : '有効な条件の共通部分を表示中。図の枠より先にも領域が続くことがあります。',
      'good'
    );
  else
    tell(
      `M は${v ? '合格' : '不合格'}　${met} / ${n}`,
      `${['A', 'B'].filter((_, i) => !okay(s.ps[i], hs)).join(' と ')} が条件外です。「両端が合格」という前提を確認しましょう。`,
      'warn'
    );
}

const shapeNames = ['円板', '円周だけ', 'かつ ∩', 'または ∪', '凸包で包む'];
function draw2() {
  const { w, h, fs, small } = size(),
    { m, t } = s,
    cy = h / 2 + 4,
    cx = w / 2;
  const { y, r, edge, legal, all } = shapeData(m, s.h),
    rad = Math.min((w - 42) / (m < 2 ? 2 : 3.2), (h - 59) / 2);
  const X = (x) => cx + x * rad,
    Y = (y) => cy - y * rad,
    L = X(-0.6),
    R = X(0.6),
    H = Y(y);
  let o = '';
  const disk = (x, fill, stroke = lav, sw = 2) => circ(x, cy, rad, fill, stroke, sw);
  if (m < 2) o += disk(cx, m === 0 ? 'url(#area)' : 'none', lav, 3);
  else {
    const boundary = `M ${L},${cy - rad} H ${R} a ${rad} ${rad} 0 0 1 0 ${rad * 2} H ${L} a ${rad} ${rad} 0 0 1 0 ${-rad * 2}Z`;
    o += `<defs><clipPath id="leftclip">${disk(L, 'white', 'none')}</clipPath><mask id="added">${rect(0, 0, w, h, 'white')}${disk(L, 'black', 'none')}${disk(R, 'black', 'none')}</mask><clipPath id="discs">${disk(L, 'white', 'none')}${disk(R, 'white', 'none')}</clipPath></defs>`;
    if (m === 2) {
      o +=
        disk(L, '#7766df20', '#8f83e1', 1.5) +
        disk(R, '#7766df20', '#8f83e1', 1.5) +
        `<g clip-path="url(#leftclip)">${disk(R, '#7760ed99', 'none')}</g>`;
    } else {
      o +=
        `<g clip-path="url(#discs)">${rect(0, 0, w, h, 'url(#area)')}</g>` +
        disk(L, 'none', '#a597f1', 1.8) +
        disk(R, 'none', '#a597f1', 1.8);
      if (m === 4)
        o += `<path d="${boundary}" mask="url(#added)" fill="url(#hatch)"/><path d="${boundary}" fill="none" stroke="${mint}" stroke-width="2.6"/>`;
    }
    const yl = y > 0 ? -0.27 : 0.27;
    o +=
      text(X(-1.02), Y(yl), 'C₁', pale, fs + 5, 'middle', 600) +
      text(X(1.02), Y(yl), 'C₂', pale, fs + 5, 'middle', 600);
    if (Math.abs(y) > 0.43)
      o += text(cx, cy, m === 2 ? 'C₁ ∩ C₂' : m === 3 ? 'C₁ ∪ C₂' : '凸包', white, fs + 1, 'middle', 700);
  }
  const a = -edge,
    b = edge,
    x = a + (b - a) * t,
    hole = 0.6 - r;
  if (all) o += seg(X(a), H, X(b), H, gold, 3.4);
  else if (m === 1) o += seg(X(a), H, X(b), H, red, 3.4, '6 6');
  else
    o +=
      seg(X(a), H, X(-hole), H, gold, 3.4) +
      seg(X(-hole), H, X(hole), H, red, 3.4, '5 5') +
      seg(X(hole), H, X(b), H, gold, 3.4);
  const narrow = 2 * edge * rad < 65;
  for (const [v, name, dir] of [
    [a, 'A', -1],
    [b, 'B', 1],
  ]) {
    o += circ(X(v), H, narrow ? 4.2 : 6.5, gold, '#151c36', 2);
    o += text(X(v) + dir * (narrow ? 12 : 5), H + (y >= 0 ? -16 : 16), name, gold, fs + 1, 'middle', 800, 'halo');
  }
  o +=
    diamond(X(x), H, small ? 7 : 9, legal(x) ? mint : red) +
    text(X(x), H + (y >= 0 ? 19 : -19), 'M', legal(x) ? mint : red, fs + 1, 'middle', 700, 'halo');
  setSvg(
    o,
    `${shapeNames[m]}。${all ? 'この線分はすべて集合の中' : 'この線分は一部が集合の外'}。M は${legal(x) ? '集合の中' : '集合の外'}。`
  );
  put(
    'legend',
    (m === 1 ? key('円周だけが集合', lav) : fillKey('いま選べる点')) +
      key('集合内の線分', gold) +
      (m === 4 ? key('新たに加えた点', red, 'dash') : key('集合の外', red, 'dash'))
  );
  put(
    'caption',
    [
      '<b>円板</b>　中心からの距離が 1 以下。内部も境界も選べます。',
      '<b>円周</b>　中心からの距離がちょうど 1。線分の途中はすべて条件外です。',
      '<b>共通部分</b>　両方の円板に入る点を選びます。線分はそれぞれの円板の中に残ります。',
      '<b>和集合</b>　片方の円板に入れば合格。線分の高さを上げて、中央のくぼみに注目。',
      '<b>凸包</b>　元の和集合を含む最小の凸集合。斜線部には、元の条件で選べなかった点が加わります。',
    ][m]
  );
  picks('mode', m);
  setText('altVal', s.h > 0 ? '上 ' + pct(s.h) : s.h < 0 ? '下 ' + pct(-s.h) : '中央');
  setText('mix2Val', pct(s.t));
  const status = m === 1 || m === 3 ? '非凸' : '凸';
  setText('shapeStatus', shapeNames[m] + '　·　' + status);
  setText('mid2', 'M は集合の' + (legal(x) ? '中' : '外'));
  if (!all)
    tell(
      '線分がはみ出したので、非凸',
      m === 1
        ? '円周上で異なる2点を選ぶと、その間の点は円の内部に入ります。'
        : 'A は左、B は右の条件を満たします。間にはどちらにも入らない点があり、これが反例です。',
      'warn'
    );
  else if (m === 3)
    tell(
      'この線分は合格。でも集合は非凸',
      '1組の成功だけでは証明できません。高さを上へ 90% にすると、反例が見つかります。',
      'neutral'
    );
  else if (m === 4)
    tell(
      'くぼみを埋めると凸になる',
      '元の条件では不合格の案も入ります。最適化に使うなら、得た案が元の条件を満たすか確認します。'
    );
  else
    tell(
      'どの2点を選んでも線分全体が合格',
      m === 2
        ? '両端が C₁ と C₂ の両方に入れば、途中も両方に入ります。条件が増えても同じです。'
        : '同じ形の輪郭でも、内部を含むかどうかで結果が変わります。「円周だけ」に切り替えてみましょう。',
      'good'
    );
}
function draw3() {
  const g = plane(true),
    { P, X, Y, R, T, B, fs, small, sx } = g,
    { show, h, k, lp, p } = s;
  const { opt, answer, score, gap, many } = solve(s);
  const hs = bounds(h);
  let o = g.o,
    z = filled(g, hs);
  for (let i = 0; i < 4; i++) z += infiniteLine(g, hs[i], lav, 1.6, '5 5', 0.78) + lineBand(g, i, 2.6, h);
  if (h < 2 / 3 - eps) z += infiniteLine(g, [0, 1, 2 / 3], dim, 1.2, '3 5');
  const contour = (v, c, w, d = '', op = 1) =>
    lp
      ? infiniteLine(g, [1, k, v], c, w, d, op)
      : circ(
          X(0.8),
          Y(0.6),
          sx * Math.sqrt(Math.max(0, v)),
          'none',
          c,
          w,
          `stroke-dasharray="${d || 'none'}" opacity="${op}"`
        );
  for (let v of lp ? [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] : [0.01, 0.04, 0.16, 0.25, 0.36, 0.49, 0.64, 0.81])
    z += contour(v, '#939fc8', 1, '', 0.38);
  z += contour(score, gold, 1.8, '5 5', 0.97);
  if (!lp) z += path([P(target), P(p)], gold, 1.5, '4 4');
  if (show) {
    z += contour(answer, mint, 2.6);
    if (many) z += path([P([1, 0]), P([1 - h, h])], mint, 6);
    if (!lp) z += path([P(target), P(opt)], mint, 2.3);
  }
  o += clipGroup(z);
  if (!lp) {
    const [tx, ty] = P(target);
    o +=
      circ(tx, ty, 10, '#101a34', white, 2) +
      circ(tx, ty, 4, white) +
      text(tx, ty - 23, '目標', white, fs + 1, 'middle', 700, 'halo');
  } else {
    o += text(X(0.72), Y(0.682), '高得点の方向 ↗', white, fs, 'middle', 600, 'halo');
  }
  o += text(X(0.035), Y(h) - 13, 'y ≤ ' + fCap(h), lav, fs, 'start', 650, 'halo');
  if (show) {
    if (!many) o += diamond(...P(opt), 11, mint);
    const [xx, yy] = P(many ? [1 - h * 0.43, h * 0.43] : opt);
    const dy = h < 0.26 ? -21 : 21;
    o += text(
      xx + (opt[0] > 0.9 ? -12 : 13),
      yy + dy,
      many ? '辺全体が最適' : '最適',
      mint,
      fs + 1,
      opt[0] > 0.9 ? 'end' : 'start',
      750,
      'halo'
    );
  }
  const [x, y] = P(p);
  o += show && gap < eps ? circ(x, y, 15, 'none', gold, 2.8, 'data-handle="2"') : dotMark(x, y, gold, '', 8, 2);
  setSvg(
    o,
    `あなたの案 ${xy(p, 3)}、${lp ? '得点' : s.ml ? '平均二乗誤差' : '二乗誤差'} ${fmt(s.ml ? forecast(p).mse : score, 4)}。${show ? '最適値 ' + fmt(answer * (s.ml ? 12.5 : 1), 4) : ''}`
  );
  put(
    'legend',
    fillKey() +
      key('あなたの案', gold, 'point') +
      (show ? key(many ? '最適な辺' : '最適な案', mint, many ? '' : 'diamond') : '')
  );
  put(
    'caption',
    lp
      ? '<b>平行な直線は点数が同じ配合。</b>　右上ほど高得点です。紫の範囲をタップして候補を選びます。'
      : '<b>同じ円の上では誤差が同じ。</b>　点を動かして、作れる範囲で目標に最も近い案を探します。'
  );
  picks('type', s.ml ? 2 : +lp);
  $('benefit').hidden = !lp;
  if (s.ml)
    head(
      '予測モデルをどう混ぜると、誤差が小さくなる？',
      '3つのモデルが出した気温予測を、2日とも同じ重みで混ぜます。X に x、Y に y、Z に残りの 1 − x − y を割り当てます。',
      null,
      '応用  ·  アンサンブル学習'
    );
  else if (lp) head('同じ材料で、性能スコアを一番高くするには？', lead[2][1], null, lead[2][3]);
  else head(...lead[2]);
  if (!lp) put('source', '<a class="costInvite" href="#cost">計算コストを比べる →</a>');
  setText('priceVal', fmt(k, 1) + ' 点/kg');
  setText('capVal', fCap(h) + ' kg');
  setText('obj', lp ? `最大化　x + ${fmt(k, 1)} y` : '最小化　(x − 0.8)² + (y − 0.6)²');
  setText(
    'formulaDesc',
    lp
      ? 'X は 1 kg あたり 1 点。Y の点数を変えてみましょう。'
      : '目標は X 0.8 kg、Y 0.6 kg。合計が 1 kg を超えます。'
  );
  $('mlTable').hidden = !s.ml;
  setText('newGuess', s.ml ? '別の重み' : '別の配合');
  if (s.ml) {
    const { predicted, mse, base } = forecast(p);
    setText('obj', '2日間の平均二乗誤差を最小に');
    setText('formulaDesc', '架空の気温（℃）。紫の領域で点を動かすと「混合」が変化します。');
    setText('lim', h < 2 / 3 - eps ? '元の上限に戻す' : 'Y を 0.30 に制限');
    setText('limits', 'Z の重み ' + fmt(base, 3));
    setText('capVal', fCap(h));
    setText('day1', fmt(predicted[0]));
    setText('day2', fmt(predicted[1]));
    setText('guess', xy(p, 3));
    setText('gainName', '平均二乗誤差 ↓');
    setText('gain', fmt(mse, 4) + ' ℃²');
    put(
      'caption',
      '<b>混合予測 = x × X の予測 + y × Y の予測 + (1 − x − y) × Z の予測。</b>　同じ円の上では平均二乗誤差が等しくなります。'
    );
    setText('answerbtn', show ? '答えを隠す' : '答え合わせ');
    if (show)
      tell(
        '最適な重み (x, y) = ' + xy(opt, 3),
        '最小の平均二乗誤差は ' + fmt(12.5 * answer, 4) + ' ℃²。新しい日でも有効かは、別のデータで検証します。',
        gap < eps ? 'good' : ''
      );
    else
      tell(
        'どの重みなら、実測値に近づく？',
        '1日目は X、2日目は Y を増やすと予測が上がります。2日間で同じ重みを使うのが条件です。',
        'neutral'
      );
    return;
  }
  setText('limits', 'X + Y ≤ 1 kg');
  setText('answerbtn', show ? '答えを隠す' : '答え合わせ');
  setText('lim', h < 2 / 3 - eps ? '元の上限に戻す' : 'Y を 0.30 kg に制限');
  setText('guess', xy(p, 3));
  setText('gain', fmt(score, 4));
  setText('gainName', lp ? '得点 ↑' : '二乗誤差 ↓');
  if (!show)
    tell(
      '図の中で、あなたの案を選ぼう',
      lp
        ? '紫の範囲で得点を最大に。X と Y の点数が同じとき、答えは何通りでしょう。'
        : '図をクリックするか、黄色い点をドラッグ。範囲の外を選ぶと、最も近い境界に移ります。',
      'neutral'
    );
  else {
    const txt = many ? '斜辺上の全点が同点' : `最適な (x, y) = ${xy(opt, 3)}`;
    const desc =
      (gap < eps ? '正解！ ' : '') +
      `最適値 ${fmt(answer, 4)}　差 ${fmt(gap, 4)}。` +
      (many
        ? '同じ重みでは、使い切れば同点です。'
        : lp
          ? k > 1
            ? 'Y を上限まで使います。'
            : 'すべて X に割り当てます。'
          : h < 0.2
            ? '残りを基材にし、X は目標値に保ちます。'
            : h < 0.4
              ? 'Y の上限も最適な配合に影響します。'
              : '目標から斜辺に下ろした垂線の足です。');
    tell(txt, desc, gap < eps ? 'good' : '');
  }
}

function draw4() {
  const { m, k } = s;
  const points = paths(m),
    ys = [0.08, 0.16, 0.24, 0.32, 0.4];
  const g = frame(
    0.31,
    1.025,
    0.045,
    0.415,
    [
      [1 / 3, '⅓'],
      [0.45, '0.45'],
      [0.6, '0.60'],
      [0.8, '0.80'],
      [1, '1'],
    ],
    ys.map((v) => [v, fmt(v)]),
    '材料 X  ·  x (kg)',
    '評価値 f(x)　小さいほど良い ↓',
    false,
    { L: 43, R: 13 }
  );
  const { X, Y, L, R, T, B, fs, small } = g;
  const xyf = (x) => [X(x), Y(loss(x, m))],
    curve = (a, b, dash = '') =>
      path(
        Array.from({ length: 151 }, (_, i) => xyf(a + ((b - a) * i) / 150)),
        dash ? red : lav,
        dash ? 2 : 3.4,
        dash
      );
  let o = g.o;
  if (m === 1) {
    o +=
      rect(X(0.45), T, X(0.55) - X(0.45), B - T, 'url(#hatch)') +
      curve(1 / 3, 0.45) +
      curve(0.45, 0.55, '5 5') +
      curve(0.55, 1);
    o += text(X(0.5), T + 18, small ? '不可' : '使用不可', red, fs, 'middle', 700, 'halo');
    for (let x of [0.45, 0.55]) o += circ(...xyf(x), 4, white);
  } else o += curve(1 / 3, 1);
  const valley = m === 2 ? 0.8 : 0.6;
  const pointer = (x, where, title, desc, c) => {
    const [u, v] = xyf(x),
      px = clamp(u, L + 32, R - 32);
    return (
      seg(u, v - 7, px, where + 29, c, 1.3, '4 4', 0.85) +
      text(px, where, title, c, fs, 'middle', 700, 'halo') +
      text(px, where + 18, desc, white, fs, 'middle', 600, 'halo') +
      diamond(u, v, 8, c)
    );
  };
  if (k > 0 && m === 0) o += pointer(valley, Y(0.275), '全体の最小', '0.080', mint);
  if (k > 0 && m === 1) {
    o +=
      path(
        [
          [X(0.45), Y(0.125) - 6],
          [X(0.4), Y(0.24)],
        ],
        red,
        1.4,
        '4 4'
      ) +
      text(X(0.4), Y(0.28), '左側の最小', red, fs - 1, 'middle', 700, 'halo') +
      text(X(0.4), Y(0.28) + 17, '0.125', white, fs, 'middle', 600, 'halo') +
      diamond(...xyf(0.45), 8, red);
    o += pointer(0.6, Y(0.28), '全体の最小', '0.080', mint);
  }
  if (k > 0 && m === 2)
    o += pointer(0.45, Y(0.217), '左の谷', '0.125', red) + pointer(0.8, Y(0.217), '全体の最小', '0.080', mint);
  put(
    'legend',
    key('評価値', lav) +
      (k > 0
        ? key('大域最小点', mint, 'diamond') + (m !== 0 ? key('もう一つの局所最小点', red, 'diamond') : '')
        : key('出発点 ①〜⑤', gold, 'point'))
  );
  const now = points.map((p) => p[k]),
    groups = [];
  points.forEach((a, i) => {
    const c = colors[i],
      x = a[k];
    if (k > 0) o += path(a.slice(0, k + 1).map(xyf), c, 2.1, '', 0.62) + circ(...xyf(a[0]), 5, '#111c38', c, 1.8);
    const group = groups.find((gr) => d2(xyf(gr.x), xyf(x)) < (small ? 17 : 22) ** 2);
    if (group) group.ids.push(i);
    else groups.push({ x, ids: [i] });
  });
  for (const group of groups) {
    const { x, ids } = group,
      [u, v] = xyf(x);
    if (ids.length === 1) o += dotMark(u, v, colors[ids[0]], String(ids[0] + 1), small ? 8 : 10);
    else {
      o += circ(u, v, 12, white, '#15213b', 2) + text(u, v, '×' + ids.length, '#15213b', 12, 'middle', 750);
    }
  }
  setSvg(o, '5つの初期値から ' + k + ' 回進んだ探索。現在の x は ' + now.map((x) => fmt(x, 3)).join('、') + ' kg');
  put(
    'caption',
    k === 0
      ? '<b>①〜⑤ は出発点。</b>　近くで評価が下がる向きへ少しずつ進みます。重なった点は ×人数 で表示。'
      : '<b>白抜きの丸は出発点。</b>　数字は点の番号、× は図で重なる点の数。正確な位置は表で確認できます。'
  );
  picks('mode', m);
  setText('run', running ? '一時停止' : k === steps ? 'もう一度探索' : k ? '探索を続ける' : '5点から探索');
  setText('stepVal', k + ' / ' + steps + ' 回');
  $('step').value = k;
  $('single').disabled = k === steps;
  $('endnow').disabled = k === steps;
  setText(
    'modeExp',
    [
      '斜辺の全区間を使い、目標配合からの二乗誤差を最小化します。',
      '同じ二乗誤差のまま、0.45 < x < 0.55 を禁止します。',
      '斜辺の全区間を使います。評価を、2種類の目標のうち有利な方で決めます。',
    ][m]
  );
  const inside = now.filter((x) => Math.abs(x - valley) < 0.001).length;
  put(
    'routes',
    now
      .map(
        (x, i) =>
          `<tr><td>${i + 1}</td><td>${fmt(starts[i], 3)}</td><td>${fmt(x, 3)}</td><td>${fmt(loss(x, m), 4)}</td></tr>`
      )
      .join('')
  );
  if (k === 0)
    tell(
      '予想してから探索を開始',
      m === 0
        ? '5つの点は同じ場所にたどり着くでしょうか。'
        : '左にいる点から、いちばん深い谷まで行けるでしょうか。',
      'neutral'
    );
  else if (k < steps)
    tell(
      '全体の最小点の近くに ' + inside + ' / 5 点',
      '最小点までの x の差が 0.001 kg 未満なら到着と数えています。',
      'neutral'
    );
  else
    tell(
      `全体の最小点の近くに ${inside} / 5 点`,
      [
        'x ≈ 0.60 に集まりました。この例では評価が狭義凸なので、最小点は1つです。',
        '2点が x ≈ 0.45 で停止。すぐ右は禁止です。右側にはもっと良い案があります。',
        '3点が左の谷に残りました。区間がつながっていても、評価の山を越えられません。',
      ][m],
      m === 0 ? 'good' : 'warn'
    );
}
function draw5() {
  const { m, t } = s,
    d = proof(m, t);
  const { a, b, x, value, fa, fb, bound, ok } = d;
  setText(
    'sub',
    [
      '04 と同じ配合で x + y = 1。A より良い B があるとき、途中も合格で、評価が下がるかを調べます。',
      'x + y = 1 のまま、0.45 < x < 0.55 を禁止。A から少し進んだ先は選べるでしょうか。',
      'x + y = 1 の辺全体を使えます。評価の谷が2つあるときも、B に少し近づけば改善するでしょうか。',
    ][m]
  );
  const g = frame(
    -0.035,
    1.04,
    0.073,
    0.18,
    [
      [0, 'A'],
      [0.25, '25%'],
      [0.5, '50%'],
      [0.75, '75%'],
      [1, 'B'],
    ],
    [0.08, 0.1, 0.125, 0.15, 0.175].map((y) => [y, fmt(y, 3)]),
    'A から B へ進む割合  t',
    '評価値　小さいほど良い ↓',
    false,
    { L: 48, R: 11 }
  );
  const { X, Y, L, R, T, B, fs, small } = g;
  const point = (u) => [X(u), Y(loss(a + u * (b - a), m))],
    real = (lo, hi, c, dash = '') =>
      path(
        Array.from({ length: 201 }, (_, i) => point(lo + ((hi - lo) * i) / 200)),
        c,
        3.2,
        dash
      );
  let o = g.o;
  if (m === 1) {
    o += rect(X(0), T, X(2 / 3) - X(0), B - T, 'url(#hatch)') + real(0, 2 / 3, red, '6 5') + real(2 / 3, 1, mint);
    o += text(X(0.34), Y(0.083), 'この区間は選べない', red, fs, 'middle', 700, 'halo');
  } else o += real(0, 1, mint);
  o += seg(X(0), Y(fa), X(1), Y(fb), gold, 2.1, '7 5') + seg(X(t), B, X(t), Y(value), pale, 1.2, '3 4');
  for (const u of [0, 1]) o += circ(...point(u), 5.5, white, '#151e3a', 2);
  o += circ(X(t), Y(bound), 5, gold, '#151e3a', 1.4) + diamond(X(t), Y(value), 8, ok ? white : red);
  const ly = Y(value) - 23 < T + 6 ? Y(value) + 23 : Y(value) - 23;
  o += text(clamp(X(t), L + 22, R - 22), ly, pct(t), ok ? white : red, fs + 1, 'middle', 700, 'halo');
  setSvg(
    o,
    `AからBへ ${pct(t)} 進む。${ok ? '実行可能' : '条件違反'}、評価値は ${fmt(value, 7)}、両端の評価値の加重平均は ${fmt(bound, 7)}。`
  );
  picks('mode', m);
  picks('pct', Number((t * 100).toFixed(1)));
  setText('deltaVal', pct(t));
  $('delta').value = t * 100;
  put(
    'caption',
    `<b>A</b>　x = 0.45、評価 0.125　　<b>B</b>　x = ${fmt(b)}、評価 0.080。<br>黄の破線は両端の評価値を、進む割合で重み付けした平均です。`
  );
  const diff = value - fa;
  setText('here', fmt(x, 6) + ' kg');
  setText('test', ok ? '✓ 合格' : '× 使用不可');
  $('test').className = ok ? 'pass' : 'fail';
  setText('bound', fmt(bound, 8));
  setText('actual', fmt(value, 8));
  setText('diff', signed(diff, 8));
  if (!t)
    tell(
      '出発点 A にいます',
      '少し右に進めて、候補 A のすぐ近くで、もっと良い点が見つかるか調べます。',
      'neutral'
    );
  else if (!ok)
    tell(
      '評価は下がっても、移動先が条件外',
      'A のすぐ右には禁止区間があります。遠くに良い B があっても、A から少しだけ進む方法は使えません。',
      'warn'
    );
  else if (diff >= -eps)
    tell(
      diff > eps ? '移動できても、評価が悪化' : '動いても評価が同じ',
      '評価の曲線が黄の破線を上回っています。遠くの B は優秀でも、A は左の谷の底です。',
      'warn'
    );
  else if (m === 0)
    tell(
      '条件を守ったまま、改善できた',
      'どれほど小さな正の割合でも、A より良くなります。だから、この A は局所最小ではありません。',
      'good'
    );
  else
    tell(
      '今回は B に十分近づき、改善',
      '1% に戻してみましょう。局所最小かどうかは、A にいくらでも近い所で改善できるかで決まります。',
      'neutral'
    );
}
