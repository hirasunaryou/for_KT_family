/* SVG sections: the pond uses the same physical scale in both directions. */
const Charts = (() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const round = x => Number(x.toFixed(2));
  const blue = '#00658c';
  const ink = '#244854';
  const violet = '#8d3a80';
  const path = (points, attrs) => '<path d="M' + points.map(p => p.map(round).join(',')).join('L') + '" ' + attrs + '/>';
  const stroke = (color, width, dash = '') =>
    `fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-linejoin="round"`;
  const line = (x1, y1, x2, y2, color, width = 1, dash = '') =>
    path([[x1,y1],[x2,y2]], stroke(color, width, dash));
  const label = (x,y,value,anchor = 'middle') =>
    `<text x="${x}" y="${y}" fill="${ink}" text-anchor="${anchor}">${value}</text>`;

  // The waterline, ruler and boat line share exactly the same coordinates.
  function shore(left, top, width, boat, id) {
    const h = top - 6;
    const trees = [[5,34],[16,49],[29,36],[42,24],[52,30],[64,18],[75,21],[904,26],
                   [918,31],[931,21],[944,38],[957,25],[969,42],[980,59],[995,35]];
    return `<g transform="translate(${left} 6) scale(${width/1000} ${h/124})">
      <defs><linearGradient id="sky-${id}" x2="0" y2="1"><stop stop-color="#d8eff1"/><stop offset="1" stop-color="#fff5d9"/></linearGradient></defs>
      <rect width="1000" height="124" fill="url(#sky-${id})"/>
      <circle cx="780" cy="55" r="29" fill="#ffce75"/>
      <path d="M0 58Q85 18 143 53T254 71Q335 15 397 55T530 72T680 73Q729 58 789 77Q891 29 1000 78V124H0" fill="#b9d8d7"/>
      <path d="M0 43Q61 39 125 78T268 90T385 91Q510 117 572 86T715 97Q804 104 862 70T1000 52V124H0" fill="#8ebcb8"/>
      <path d="M0 87Q88 80 151 106T370 110Q436 101 536 113T741 107Q798 116 890 86T1000 78V124H0" fill="#59948b"/>
      <path d="M0 104Q97 112 164 124H0M1000 100Q904 105 811 124H1000" fill="#256960"/>
      <g fill="#296f64">${trees.map(([x,size]) =>
       `<path transform="translate(${x} 116) scale(${size/40})" d="M0 -40L-7 -24H-4L-10 -12H-6L-13 -3H-2V2H2V-3H13L6 -12H10L4 -24H7Z"/>`).join('')}</g>
      <g fill="none" stroke="#438684" stroke-linecap="round" stroke-width="2.4"><path d="M405 31q7 -2 12 5q3 -7 12 -9M439 18q5 -2 9 3q3 -6 9 -6M467 36q5 -1 9 4q3 -6 9 -6"/></g>
    </g>
    <g transform="translate(${boat} ${top}) scale(${Math.max(.69, Math.min(1, width/660))})">
      <path d="M-31 -11H33L21 1H-23Z" fill="#103f51"/>
      <path d="M-32 -13H34L31 -9H-30Z" fill="#ff8b37"/>
      <path d="M-16 -13V-29H5L13 -13Z" fill="#fffbeb" stroke="#123f50" stroke-width="2"/>
      <path d="M-12 -25H-5V-17H-12ZM-2 -25H3L7 -17H-2Z" fill="#30758b"/>
      <path d="M-20 -30H8M-9 -30V-48" stroke="#153a49" stroke-width="2.5"/>
      <path d="M-8 -48L10 -43L-8 -38Z" fill="#e56628"/>
      <path d="M-37 4h24m3 0h6m15 0h16m-49 4h15m10 -1h7" stroke="#408e9d" stroke-width="1.4" stroke-linecap="round"/>
    </g>`;
  }

  function plot(id, model, options = {}) {
    const {boat = false, plane = false, at, previous, truth, tests = [], samples = [],
           measurement = false, showMean = false, title, focusPoints = false} = options;
    const box = byId(id);
    if (id !== 'zoomPlot') box.snapshot = {model, options};
    const w = Math.max(255, Math.floor(box.clientWidth));
    const narrow = w < 500;
    const left = narrow ? 28 : 39, right = w - (narrow ? 24 : 30);
    const width = right - left;
    const top = boat ? Math.max(58, width * .124) + 6 : 26;
    const height = plane ? Math.min(270, width * .55) : width / 3;
    const bottom = top + height, h = bottom + 46;
    const limit = plane ? 10 : 30;
    const X = x => left + width * x / limit;
    const Y = y => plane ? bottom - height * y / 10 : top + height * y / 10;
    box.coords = {left, top, width, height, limit};
    const xs = GP.axis.map(x => x * limit / 30);
    const curve = xs.map(model.predict);
    const coord = getY => xs.map((x, i) => [X(x), Y(getY(curve[i], i))]);
    const edge = (predictions, sign, key = 'sd') =>
      predictions.map(p => [X(p.x), Y(p.mu + sign * 1.96 * p[key])]);
    let svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">
      <defs><clipPath id="area-${id}"><rect x="${left}" y="${top}" width="${width}" height="${height}"/></clipPath>
      <linearGradient id="water-${id}" x2="0" y2="1"><stop stop-color="#eaf8f9"/><stop offset="1" stop-color="#c8e6ed"/></linearGradient></defs>
      <rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${boat ? 'url(#water-'+id+')' : '#f2f8f9'}"/>`;
    if (!boat) svg += label(2,15,plane ? '飛距離 (m)' : '水深 (m) ↓','start');
    for (let y = 0; y <= 10; y += narrow ? 5 : 2) {
      svg += line(left,Y(y),right,Y(y),'#b5d2d9',.8) + label(left - 7, Y(y) + 4, y,'end');
    }
    for (let x = 0; x <= limit; x += plane ? 2 : 5) {
      svg += line(X(x),top,X(x),bottom,'#b5d2d9',.8,'3 3') + label(X(x), bottom + 17, x);
    }
    svg += label(X(limit / 2), bottom + 39, plane ? 'おもりの量 A (g)' : '左端からの距離 (m)');
    svg += `<g clip-path="url(#area-${id})">`;
    if (measurement) {
      svg += path(edge(curve,1,'readingSD').concat(edge(curve,-1,'readingSD').reverse()),'fill="#ecd9b4"');
      for (const s of [-1,1]) svg += path(edge(curve,s,'readingSD'), stroke('#966023',1.6,'6 3'));
    }
    svg += path(edge(curve,1).concat(edge(curve,-1).reverse()),'fill="#67c6da" fill-opacity=".55"');
    if (showMean) svg += path(coord(p => model.mean(p.x)),stroke('#986327',2.4,'3 4'));
    if (previous) {
      const prior = xs.map(previous.predict);
      svg += path(prior.map(p => [X(p.x),Y(p.mu)]),stroke('#687284',1.9,'6 4'));
      for (const s of [-1,1]) svg += path(edge(prior,s),stroke('#687284',1.1,'4 4'));
    }
    samples.forEach((values,j) => {
      const colors = ['#983b75','#7c55a8','#458251','#ba6345','#4c68ac','#397879'];
      svg += path(coord((p,i) => values[i]),stroke(colors[j],1.45));
    });
    svg += path(coord(p => p.mu),stroke(blue,3.2));
    if (truth) svg += path(coord(p => truth(p.x)),stroke(violet,2.6,'8 4'));
    svg += '</g>';
    if (at != null) {
      const current = model.predict(at);
      const mid = X(at);
      svg += line(mid,top,mid,bottom,ink,1.4,'4 4');
      const start = Math.max(0,current.mu-1.96*current.sd);
      const end = Math.min(10,current.mu+1.96*current.sd);
      if (end >= start) {
        svg += line(mid,Y(start),mid,Y(end),blue,2);
        for (const y of [start,end]) svg += line(mid-5,Y(y),mid+5,Y(y),blue,2);
      }
      if (current.mu >= 0 && current.mu <= 10)
        svg += `<circle cx="${mid}" cy="${Y(current.mu)}" r="6.5" fill="white" stroke="${blue}" stroke-width="2.8"/>`;
    }
    model.points.forEach(({x,y},i) => {
      svg += `<circle cx="${X(x)}" cy="${Y(y)}" r="${narrow?4.3:5.5}" fill="#ec6b23" stroke="white" stroke-width="1.8"><title>位置 ${x}、測定値 ${y.toFixed(2)} m</title></circle>`;
      if (focusPoints) {
        const side = i ? 1 : -1;
        svg += label(X(x)+side*10,Y(y)-7,i?'B':'A',i?'start':'end');
      }
    });
    tests.forEach(({x,y}) => {
      svg += `<path d="M${X(x)} ${Y(y)-5}l5 5-5 5-5-5Z" fill="white" stroke="${violet}" stroke-width="2"/>`;
    });
    if (boat) svg += line(left,top,right,top,'#438684',1.5) + shore(left,top,width,X(at),id)
      + label(at < 6 ? right-5 : left+4,20,'水深 (m) ↓',at < 6 ? 'end' : 'start');
    svg += '</svg>';
    const cropped = curve.some(p => p.mu-1.96*p.sd<0 || p.mu+1.96*p.sd>10 ||
      (measurement && (p.mu-1.96*p.readingSD<0 || p.mu+1.96*p.readingSD>10))) ||
      samples.some(row => row.some(v => v<0 || v>10)) ||
      (previous && xs.some(x => { const p=previous.predict(x);return p.mu-1.96*p.sd<0 || p.mu+1.96*p.sd>10; }));
    box.innerHTML = svg + (cropped ? '<small>図は 0〜10 m の範囲を表示。範囲外の部分は省略しています。</small>' : '');
  }

  function density(p) {
    // The vertical coordinate is depth. All curves use the same density scale.
    const shape = (mu,sd) => Array.from({length:201},(_,i) => {
      const y = i / 20;
      return [38 + 144 * Math.exp(-.5*((y-mu)/sd)**2) / (sd*Math.sqrt(2*Math.PI)), 12+13*y];
    });
    let svg = '<svg viewBox="0 0 260 164" role="img" aria-label="指定地点の水深の正規分布">';
    for (const y of [0,5,10]) svg += label(30,16+13*y,y,'end') + line(38,12+13*y,245,12+13*y,'#bccfcd');
    svg += path(shape(p.mu,p.sd),'fill="#85d4de" fill-opacity=".6" stroke="#00658c" stroke-width="2"');
    svg += path(shape(5,1.5),stroke('#637488',1.4,'4 3'));
    svg += line(38,12+13*p.mu,244,12+13*p.mu,blue,1,'3 3');
    byId('bell').innerHTML = svg + label(0,160,'水深 (m) ↓','start') + label(245,160,'確率密度 →','end') + '</svg>';
  }

  function picker(id, callback) {
    const el = byId(id);
    let dragging = false;
    function act(e, initial) {
      const r = el.querySelector('svg').getBoundingClientRect();
      const {left, top, width, height, limit} = el.coords;
      const x = (e.clientX - r.left - left) * limit / width;
      const y = (e.clientY - r.top - top) * 10 / height;
      callback(Math.max(0,Math.min(limit,x)),y,initial);
    }
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary) return;
      dragging = true;
      el.setPointerCapture(e.pointerId);
      act(e,true);
    });
    el.addEventListener('pointermove', e => {if (dragging && e.isPrimary) act(e,false);});
    el.addEventListener('lostpointercapture', () => { dragging = false; });
  }

  // Render at the enlarged width. Keep settings and results outside the
  // horizontal scroller so they stay legible on a phone.
  function enableZoom() {
    const dialog = byId('zoom');
    const copy = element => {
      const duplicate = element.cloneNode(true);
      for (const node of [duplicate,...duplicate.querySelectorAll('[id]')]) node.removeAttribute('id');
      duplicate.removeAttribute('role');
      duplicate.removeAttribute('aria-live');
      return duplicate;
    };
    document.querySelectorAll('[data-enlarge]').forEach(button => button.onclick = () => {
      const source = byId(button.dataset.enlarge);
      const lab = source.closest('.lab');
      const {model,options} = source.snapshot;
      const {plane,at,title} = options;
      byId('zoomTitle').textContent = title;
      const params = [plane ? lab.querySelector('[data-mode][aria-pressed=true]').textContent : '事前平均 5 m',
        'ℓ = ' + model.length + (plane ? '' : ' m'), 'σf = ' + model.scale + ' m', 'σₙ = ' + model.noise + ' m'];
      if (at != null) {
        const p = model.predict(at);
        params.unshift(plane ? 'おもり ' + at + ' g' : '位置 ' + at + ' m');
        params.push('予測 ' + p.mu.toFixed(2) + ' m', '標準偏差 ' + p.sd.toFixed(2) + ' m');
      }
      byId('zoomSettings').textContent = params.join('　');
      const results = byId('zoomResults');
      results.replaceChildren(copy(lab.querySelector('.legend')));
      const nodes = lab.querySelectorAll('.readings, #sliceRead, #featureRead, #setting, .report, .mathrow, #stepNo, #working');
      for (const element of nodes) results.append(copy(element));
      const values = model.points.map(({x,y}) => '(' + x + ', ' + y.toFixed(2) + ')');
      byId('zoomPoints').textContent = values.length
        ? (plane ? '測定点（おもり g、飛距離 m）' : '測定点（位置 m、水深 m）') + '　' + values.join('　')
        : '測定前の分布です。';
      dialog.showModal();
      plot('zoomPlot',model,options);
      dialog.scrollTop = 0;
      const scroller = byId('zoomPlot').parentElement;
      const position = at == null ? .5 : at / source.coords.limit;
      scroller.scrollLeft = scroller.scrollWidth * position - scroller.clientWidth/2;
    });
    byId('closeZoom').onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
      byId('zoomPlot').replaceChildren();
      byId('zoomResults').replaceChildren();
    });
  }
  return {plot, density, picker, enableZoom};
})();
