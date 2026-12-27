// 06　A は固定。上は配合と評価、下のものさしだけを直前の区間に合わせて拡大する。
const MidpointLab = (() => {
  const name = (n) => (n ? 'M' + String(n).replace(/\d/g, (i) => '₀₁₂₃₄₅₆₇₈₉'[i]) : 'B');
  const grams = (g) => Number(g.toFixed(6)) + ' g';
  const score = (v) => Number(v.toFixed(9)).toString();
  const controls = () => `
    <div class="midActions">
      <div class="midRow">
        <button id="midFirst">最初へ</button><button id="midBack">1回戻る</button>
        <button id="midHalf" class="primary">中点をとる</button>
      </div>
      ${range('midStep', '中点をとった回数', 0, midpointSteps, 1, s.n)}
    </div>
    <div class="block">
      <div class="label">A の「近所」を決める <span class="hint">X の量の差が</span></div>
      <div class="midRadius" role="group" aria-label="近所の半径">
        ${[75, 10, 1, 0.1].map((r) => choice(r, grams(r) + ' 未満', 'radius')).join('')}
      </div>
    </div>
    <div id="midResults">
      <div class="minirow"><span>A との差</span><b class="nums" id="midDistance"></b><span id="midZone"></span></div>
      <div class="minirow"><span>配合の制約</span><span id="midAllowed"></span></div>
      <div class="minirow"><span>評価値</span><b class="nums" id="midValue"></b><span id="midComparison"></span></div>
    </div>
    ${note()}
    ${modeBtns()}`;

  function select(button) {
    if (button.dataset.radius !== undefined) s.radius = +button.dataset.radius;
    if (button.dataset.radius !== undefined || button.dataset.mode !== undefined || button.id === 'midFirst')
      s.n = 0;
    if (button.id === 'midBack') s.n = Math.max(0, s.n - 1);
    if (button.id === 'midHalf') s.n = Math.min(midpointSteps, s.n + 1);
  }

  function plot(d, animate) {
    const { m, n, radius } = s;
    const { a, b, t, fa, fb, previous, value, distance, ok } = d;
    const span = Math.round((b - a) * 1000);
    const { w, h, small, fs } = size();
    const split = h - (small ? 112 : 126);
    const left = small ? 44 : 54,
      right = w - (small ? 22 : 35);
    // 両端の位置・縦軸を全12回で固定。上図の横軸は材料 X の量（g）。
    const axis = left + (right - left) * 0.1;
    const X = (u) => axis + (right - axis) * u;
    const top = 31,
      bottom = split - 35;
    const Y = (v) => bottom - ((bottom - top) * (v - 0.072)) / 0.111;
    const point = (u) => [X(u), Y(loss(a + u * (b - a), m))];
    const line = (lo, hi, c, dash = '') =>
      path(
        Array.from({ length: 241 }, (_, i) => point(lo + (i * (hi - lo)) / 240)),
        c,
        2.8,
        dash
      );
    let o =
      text(3, 11, '評価値　小さいほど良い ↓', white, fs, 'start', 650) +
      text(w - 4, 11, 'X の量 →', pale, fs, 'end', 600);
    const band = (x, y, width, height) => rect(x, y, width, height, '#9070ff', 3, 'fill-opacity=".33"');
    o += band(
      Math.max(left, X(-radius / span)),
      top,
      X(radius / span) - Math.max(left, X(-radius / span)),
      bottom - top
    );
    for (const f of [0.08, fa, 0.17]) {
      const fixed = f === fa;
      o += seg(
        left,
        Y(f),
        right,
        Y(f),
        fixed ? lav : dim,
        fixed ? 1.5 : 1,
        fixed ? '4 4' : '',
        fixed ? 1 : 0.32
      );
      o += text(left - 5, Y(f), fmt(f, 3), fixed ? lav : pale, fs, 'end', fixed ? 700 : 450);
    }
    o += seg(left, bottom, right, bottom, dim, 1, '', 0.6);
    o += seg(axis, top, axis, bottom, lav, 1, '', 0.5);
    o += seg(X(radius / span), top, X(radius / span), bottom, lav, 1, '4 4');
    if (m === 1) {
      o +=
        rect(axis, top, X(2 / 3) - axis, bottom - top, 'url(#hatch)') +
        line(-1 / 9, 0, mint) +
        line(0, 2 / 3, red, '5 5') +
        line(2 / 3, 1, mint) +
        text(X(1 / 3), Y(0.163), '禁止区間', red, fs, 'middle', 700, 'halo');
    } else o += line(-1 / 9, 1, mint);
    o +=
      text(axis, bottom + 16, 'A  450 g', lav, fs, 'middle', 700) +
      text(right, bottom + 16, 'B  ' + grams(Math.round(b * 1000)), white, fs, 'end', 700);
    for (let j = 1; j < n; j++) {
      const u = 2 ** -j;
      if (X(u) - X(t) > 10) o += circ(...point(u), 3.8, '#182441', m === 1 ? red : mint, 1.8);
    }
    o += circ(axis, Y(fa), 6, lav, '#162040', 1.5) + circ(right, Y(fb), 5, white, '#162040', 1.5);
    const ink = ok ? gold : red;
    const px = X(t),
      py = Y(value);
    o += seg(px, py + 7, px, bottom, ink, 1.5, '3 4', 0.8);
    // 上図の A と M が重なる縮尺でも、下の拡大図は2点を分けて表示する。
    o += diamond(px, py, 8, ink);
    let labelY = py - 21;
    if (n && px - axis < 38) labelY = Math.min(Y(fa) - 21, labelY);
    if (m === 2 && n === 1) labelY = py + 23;
    o += text(px, labelY, name(n), ink, fs + 2, 'middle', 750, 'halo');

    const xL = small ? 40 : 62,
      xR = w - xL,
      xM = (xR + xL) / 2;
    const width = xR - xL,
      extent = previous ? distance * 2 : span;
    const y = split + (h - split) * 0.58;
    const scale = 2 ** Math.max(0, n - 1);
    o +=
      seg(3, split, w - 3, split, '#415478') +
      text(3, split + 19, 'A からの距離', white, fs, 'start', 650) +
      text(
        w - 4,
        split + 19,
        (scale === 1 ? '全区間' : '全区間に対して') + ' ×' + scale.toLocaleString('ja-JP'),
        pale,
        fs,
        'end',
        500
      );
    const edge = xL + width * Math.min(radius / extent, 1);
    o += band(xL, y - 13, edge - xL, 26);
    if (radius <= extent) o += seg(edge, y - 15, edge, y + 15, lav, 1.8, '3 3');
    o += seg(xL, y, xR, y, pale, 2);
    if (m === 1) o += rect(xL, y - 10, width * Math.min(100 / extent, 1), 20, 'url(#hatch)');
    if (n) o += seg(xL, y, xM, y, ink, 3);
    o +=
      circ(xL, y, 6, lav, '#172441', 1.5) +
      text(xL, y - 23, 'A', lav, fs + 1, 'middle', 700) +
      text(xL, y + 25, '0 g', pale, fs);
    const endInk = n ? pale : gold;
    o +=
      (n ? circ(xR, y, 5, '#172441', pale, 2) : diamond(xR, y, 8, gold)) +
      text(xR, y - 23, name(Math.max(n - 1, 0)), endInk, fs + 1, 'middle', 700) +
      text(xR, y + 25, grams(extent), endInk, fs);
    if (n) {
      o +=
        text(xM, y - 23, name(n), ink, fs + 2, 'middle', 750) +
        text(xM, y + 25, grams(distance), ink, fs + 1, 'middle', 700);
      o += `<g id="midMarker">${diamond(xM, y, 9, ink)}</g>`;
    }
    setSvg(
      o,
      `第${n}回、${name(n)}。材料Xの量は${grams(450 + distance)}、Aとの差は${grams(distance)}。${d.inside ? '近所に入った' : '近所の外'}。${ok ? '評価値は' + score(value) : '制約外'}。${n ? '下図はAから' + name(n - 1) + 'までの区間。' : ''}`
    );
    if (animate && n && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('midMarker').animate?.([{ transform: `translateX(${width / 2}px)` }, { transform: 'translateX(0)' }], {
        duration: 340,
        easing: 'ease-out',
      });
    }
  }

  // 量を平均してから採点した値と、採点してから平均した値を区別する。
  function reason(d) {
    const { n } = s;
    if (!n)
      return '<b>局所最小とは？</b> A を中心に、どんなに小さくても「この範囲に A より良い合格案はない」と言える近所があることです。';
    if (!d.ok)
      return `<b>制約の段階で止まります。</b> 最初の中点 M₁ は X が 525 g。禁止区間に入るため、合格案として評価を比べられません。${n > 1 ? '以後の中点も、位置の計算だけを続けています。' : ''}`;
    const last = name(n - 1);
    const measure = (title, val) => `<span>${title}<b>${score(val)}</b></span>`;
    const result = d.improves
      ? '凸な評価では、半々にした案の評価は平均以下。その平均自体が A より小さいので、今回も A より良いままです。'
      : n === 1
        ? '中点の評価が、両端の評価の平均を上回りました。評価の凸性が崩れる場面です。'
        : `1回目で A より悪くなりました。今は A と ${last} の評価の平均も、A の評価より大きくなっています。`;
    return `<div class="midChain">
      ${measure(name(n) + ' の評価', d.value)}<i>${d.value <= d.average ? '≤' : '&gt;'}</i>
      ${measure('<em>A と ' + last + ' の評価の</em>平均', d.average)}<i>${d.average < d.fa ? '&lt;' : '&gt;'}</i>
      ${measure('A の評価', d.fa)}
    </div><div class="midMean">A と ${last} の評価の平均　(${score(d.fa)} + ${score(d.previous.value)}) ÷ 2 ${n <= 3 ? '=' : '≈'} ${score(d.average)}</div>${result}`;
  }

  function feedback(d) {
    const { n, radius } = s;
    if (!n) {
      tell(
        `${grams(d.distance)} 離れた B からスタート`,
        `何回で差が ${grams(radius)} 未満になるでしょう。近所に入ったときも A より良いか、予想してから中点をとりましょう。`
      );
    } else if (!d.ok) {
      tell(
        '近づいても、この配合は選べない',
        'X が 450 g を超え 550 g 未満の配合は禁止です。最初の中点から失格です。A は左側では一番でも、遠くにもっと良い B があります。',
        'warn'
      );
    } else if (!d.improves) {
      tell(
        '合格しても、A より評価が悪い',
        'A は左の谷の底です。右の谷の B に向かう途中に山があり、半々にしても A より良いとは限りません。',
        'warn'
      );
    } else if (!d.witness) {
      tell(
        d.distance === radius ? 'ちょうど境界。もう一度半分に' : 'A より良い。まだ近所の外です',
        `次は A と ${name(n)} の中点です。A からの距離を半分にしても、評価値は A の 0.125 より小さいままでしょうか。`,
        'neutral'
      );
    } else {
      const next = radius === 75 ? 10 : radius === 10 ? 1 : radius === 1 ? 0.1 : null;
      tell(
        '近所に、A より良い合格案があった',
        `「差が ${grams(radius)} 未満なら A が一番」は成り立ちません。${next && d.distance >= next ? `では ${grams(next)} 未満まで狭めたら？` : 'どんなに狭くても同じです。だから、この A は局所最小になれません。'}`,
        'good'
      );
    }
  }

  function draw(animate = false) {
    const { m, n, radius } = s,
      d = midpoint(m, n, radius);
    picks('mode', m);
    picks('radius', radius);
    $('midStep').value = n;
    setText('midStepVal', n + ' / ' + midpointSteps + ' 回');
    $('midFirst').disabled = $('midBack').disabled = n === 0;
    $('midHalf').disabled = n === midpointSteps;
    setText('midDistance', grams(d.distance));
    const status = (id, label, cls) => {
      setText(id, label);
      $(id).className = cls;
    };
    status(
      'midZone',
      d.inside ? '✓ 近所の中' : d.distance === radius ? '境界上' : '近所の外',
      d.inside ? 'pass' : 'hint'
    );
    status('midAllowed', d.ok ? '✓ 合格' : '× 使用不可', d.ok ? 'pass' : 'fail');
    setText('midValue', d.ok ? score(d.value) : '—');
    status(
      'midComparison',
      !d.ok ? '判定外' : d.improves ? '✓ A より良い' : '× A より悪い',
      !d.ok ? 'hint' : d.improves ? 'pass' : 'fail'
    );
    put('legend', fillKey('A の近所') + key('評価値', mint) + key('今の点', d.ok ? gold : red, 'diamond'));
    const current = n
      ? `<b>${name(n)}</b>　(450 + ${Number((2 * d.distance + 450).toFixed(6))}) ÷ 2 ${n <= 7 ? '=' : '≈'} <b>${grams(450 + d.distance)}</b>。B の割合は 1/${2 ** n}。`
      : 'この目盛りの 0 g は、X が 450 g の A と同じ量を表します。';
    put(
      'caption',
      `<div class="midEnds"><span><b>A</b>　X 450 g・評価 0.125</span><span><b>B</b>　X ${grams(Math.round(d.b * 1000))}・評価 0.080</span></div>${current}`
    );
    plot(d, animate);
    feedback(d);
    put('midReason', reason(d));
  }
  return { controls, select, draw };
})();
