(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  // Each chart reads the same numbers that are visible in its accessible data table.
  function connectGraph(id, domestic) {
    const panel = get(id);
    const canvas = panel.querySelector('.canvas');
    const readout = panel.querySelector('output');
    const slider = panel.querySelector('input');
    const [prev, next] = all('.explore button', panel);
    const modes = all('.options button', panel);
    const rows = all('tbody tr', panel).map(tr => Array.from(tr.cells, cell => Number(cell.textContent)));
    const first = rows[0][0];
    const last = rows[rows.length - 1][0];
    const base = rows.find(r => r[0] === 1980);
    const low = rows.reduce((a,b) => a[1] < b[1] ? a : b);
    const milestones = {
      1980: '昭和の全盛期。第1章の比較の基準。',
      1989: '特級・1級・2級の区分を廃止。',
      2001: '英国誌で余市が最高得点を獲得。',
      2003: '山崎12年が国際品評会で金賞に。',
      2007: 'このグラフで最も少ない年度。',
      2008: '角ハイボールの提案と、秩父での仕込みが始まる。',
      2009: '角ハイボール缶が登場。',
      2011: '長野県でマルスが19年ぶりに蒸留を再開。',
      2014: '朝ドラ『マッサン』の放送開始。',
      2018: '白州12年と響17年が販売休止に。',
      2022: 'シングルモルト余市10年が再登場。'
    };
    const copper = '#aa4619', teal = '#16685e';
    let percent = false, x;
    slider.max = rows.length - 1;

    function draw() {
      const selected = Number(slider.value);
      const [year, whisky, sake] = rows[selected];
      const width = canvas.clientWidth;
      const compact = width < 480;
      const height = compact ? 232 : 276;
      const left = compact ? 31 : 42, right = width - 21, bottom = height - 32;
      const ceil = domestic ? (percent ? 100 : 40) : 600;
      const unit = domestic ? (percent ? '%' : '万kL') : '億円';
      const value = row => !domestic ? row[1] / 100 : percent ? row[1] * 100 / base[1] : row[1] / 10;
      const ticks = domestic ? (compact ? [1970,1990,2007,2024] : [1970,1980,1990,2000,2007,2015,2024])
                             : (compact ? [2015,2018,2020,2022,2025] : rows.map(r => r[0]));
      x = date => left + (date - first) / (last - first) * (right - left);
      const y = val => bottom - val / ceil * (bottom - 36);
      const line = (x1,y1,x2,y2,stroke,attrs = '') =>
        `<line x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}" stroke="${stroke}" ${attrs}/>`;
      const label = (tx,ty,s,anchor='middle',attrs='') =>
        `<text x="${tx}" y="${ty}" text-anchor="${anchor}" ${attrs}>${s}</text>`;
      const dot = (cx,cy,r,fill,stroke='none',sw=1) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
      let plot = label(0,19,unit,'start');
      const intervals = domestic ? 4 : 3;
      for (let j=0; j<=intervals; j++) {
        const v = ceil * j / intervals;
        plot += line(left,y(v),right,y(v),j ? '#dadfd6' : '#9eafa3',j ? 'stroke-dasharray="3 3"' : '');
        plot += label(left-8,y(v)+4,v,'end');
      }
      ticks.forEach(t => { plot += label(x(t),bottom+22,t); });
      if (domestic) {
        // The first five years are selected observations. Preserve elapsed time on the x axis.
        const points = rows.map(row => x(row[0]) + ',' + y(value(row)));
        const regular = rows.findIndex(row => row[0] === 1993);
        plot += `<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#dc7b33" stop-opacity=".28"/><stop offset="1" stop-color="#dc7b33" stop-opacity=".025"/></linearGradient></defs>
          <polygon fill="url(#wash)" points="${left},${bottom} ${points.join(' ')} ${right},${bottom}"/>
          <polyline points="${points.slice(0,regular+1).join(' ')}" fill="none" stroke="${copper}" stroke-width="2.5" stroke-dasharray="5 4"/>
          <polyline points="${points.slice(regular).join(' ')}" fill="none" stroke="${copper}" stroke-width="3" stroke-linejoin="round"/>`;
        rows.forEach((row,i) => {plot += dot(x(row[0]), y(value(row)), i<=regular?3.8:2.45, copper);});
        [1980,2007,2024].forEach(yr => {
          const v = value(rows.find(r=>r[0]===yr));
          const tx = x(yr), ty = y(v);
          const note = (percent ? Math.round(v) + '%' : v.toFixed(1));
          plot += dot(tx,ty,4,copper,'white',1.5);
          plot += label(tx,ty-(yr===2007?21:13),note,'middle',
            `font-size="${compact?13:15}" font-weight="bold" fill="${copper}" stroke="#fffefa" stroke-width="5" paint-order="stroke"`);
        });
      } else {
        // Bars would hide the small difference in 2024. A fixed-scale line and exact readout show both.
        for (const col of [2,1]) {
          const color = col === 1 ? copper : teal;
          const points = rows.map(r => x(r[0]) + ',' + y(r[col]/100)).join(' ');
          plot += `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linejoin="round" ${col===2?'stroke-dasharray="6 4"':''}/>`;
          rows.forEach(r => {
            const cx=x(r[0]), cy=y(r[col]/100);
            plot += col===1 ? dot(cx,cy,3.5,color,'#fffefa') :
              `<rect x="${cx-4}" y="${cy-4}" width="8" height="8" fill="white" stroke="${color}" stroke-width="2"/>`;
          });
        }
      }
      const sx = x(year), sy = y(value(rows[selected]));
      plot += line(sx,sy+6,sx,bottom,'#6d6043','stroke-dasharray="3 3"');
      if (!domestic) plot += dot(sx,y(sake/100),6,'none',teal,2);
      plot += dot(sx,sy,8,'none',copper,2) + dot(sx,sy,5,copper,'#fffefa',1.5);
      const summary = domestic ?
        `${year}年度　${(whisky/10).toFixed(1)} 万kL` :
        `${year}年　ウイスキー ${(whisky/100).toFixed(2)}億円　清酒 ${(sake/100).toFixed(2)}億円`;
      const desc = domestic ?
        `1980年度比 ${(100 * whisky / base[1]).toFixed(1)}%　${milestones[year] || low[0]+'年度の約'+(whisky/low[1]).toFixed(1)+'倍。'}` :
        `${whisky > sake ? 'ウイスキー' : '清酒'}が ${(Math.abs(whisky-sake)/100).toFixed(2)}億円上回った。` + (year===2020?' 前年から順位が逆転。':'');
      canvas.innerHTML = `<svg role="img" aria-label="${domestic?'ウイスキーの国内課税数量。1980年度から2007年度にかけて減った後、回復。':'輸出額。2020年にウイスキーが清酒を上回る。'}選択中の${summary}" viewBox="0 0 ${width} ${height}" font-size="${compact?11:13}" fill="#526458">${plot}</svg>`;
      readout.innerHTML = '<strong>'+summary+'</strong><small>'+desc+'</small>';
      slider.setAttribute('aria-valuetext',summary);
      prev.disabled = selected === 0;
      next.disabled = selected === rows.length-1;
    }
    function select(index) {
      slider.value = index;
      draw();
    }
    slider.addEventListener('input',draw);
    prev.onclick = () => select(+slider.value-1);
    next.onclick = () => select(+slider.value+1);
    modes.forEach((btn,i) => btn.onclick = () => {
      percent = i === 1;
      modes.forEach(b=>b.setAttribute('aria-pressed',b===btn));
      draw();
    });
    function point(event) {
      const px = event.clientX - canvas.getBoundingClientRect().left;
      let index = 0;
      rows.forEach((r,i) => {
        if (Math.abs(x(r[0])-px) < Math.abs(x(rows[index][0])-px)) index=i;
      });
      if (+slider.value!==index) select(index);
    }
    canvas.addEventListener('pointerdown',point);
    canvas.addEventListener('pointermove',e=>{ if (e.buttons===1) point(e); });
    canvas.addEventListener('click',point);
    window.addEventListener('resize',draw);
    window.addEventListener('beforeprint',draw);
    window.addEventListener('afterprint',draw);
    draw();
  }

  function agingLab() {
    const year = get('release'), ages = all('#ages button');
    let age = 17;
    function update() {
      const finish = +year.value, start = finish-age;
      ages.forEach(b => b.setAttribute('aria-pressed',parseInt(b.textContent,10)===age));
      get('year').textContent = get('newest').textContent = get('finish').textContent = finish+'年';
      get('oldest').textContent = (finish-25)+'年';
      get('duration').textContent = age+'年';
      get('begin').textContent = start+'年';
      get('span').style.width = (age*4)+'%';
      get('span').style.setProperty('--track',2500/age+'%');
      const diff = start-2008;
      const conclusion = diff < 0 ? age+'年ものには'+(-diff)+'年足りない。' :
        diff === 0 ? 'ちょうど'+age+'年の条件を満たす。' : age+'年の条件を満たし、さらに'+diff+'年が経過している。';
      get('timing').textContent = '2008年に樽に入れた原酒は、'+finish+'年に'+(finish-2008)+'年熟成。'+conclusion;
    }
    year.addEventListener('input',update);
    ages.forEach(b => b.onclick = () => {age = parseInt(b.textContent,10); update();});
    document.querySelector('#aging .reset').onclick = () => {year.value=2018; age=17; update();};
    update();
  }

  function quiz() {
    const resets = all('.question').map(q => {
      const buttons = all('button',q);
      const details = q.querySelector('details');
      const summary = q.querySelector('summary');
      summary.setAttribute('aria-live','polite');
      buttons.forEach((button,i)=>button.onclick=()=>{
        buttons.forEach(b=>b.setAttribute('aria-pressed',b===button));
        summary.textContent = i===+q.dataset.answer ? '正解！　理由を確かめよう' : '惜しい！　答えと考え方を読んでみよう';
        details.open = true;
      });
      return () => {
        buttons.forEach(b=>b.setAttribute('aria-pressed','false'));
        summary.textContent = '答えと考え方';
        details.open = false;
      };
    });
    get('retry').onclick=()=>{
      resets.forEach(reset=>reset());
      document.querySelector('.choices button').focus();
    };
  }

  function navigation() {
    const mq = matchMedia('(max-width:900px)');
    const nav = get('contents'), toggle = document.querySelector('.menu-link');
    const chapters = all('a:not(.to-top)',nav);
    const progress = document.querySelector('.reading');
    function show(open) {
      nav.classList.toggle('show',open);
      toggle.setAttribute('aria-expanded',open);
    }
    toggle.onclick = e => {
      e.preventDefault();
      show(!nav.classList.contains('show'));
      if(nav.classList.contains('show')) (nav.querySelector('[aria-current]') || nav.querySelector('a')).focus();
    };
    document.addEventListener('click',e=>{
      if(!toggle.contains(e.target) && (!nav.contains(e.target) || e.target.closest('a'))) show(false);
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && nav.classList.contains('show')) {show(false);toggle.focus();}
    });
    document.addEventListener('focusin',e=>{
      if(!nav.contains(e.target) && !toggle.contains(e.target)) show(false);
    });
    function update() {
      const end = document.documentElement.scrollHeight - innerHeight;
      progress.style.transform = 'scaleX('+Math.max(0,Math.min(scrollY/Math.max(1,end),1))+')';
      let active = chapters[0];
      chapters.forEach(a=>{
        if(get(a.hash.slice(1)).getBoundingClientRect().top<=115 || scrollY>=end-2) active = a;
      });
      chapters.forEach(a=>{
        if(a===active) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
    }
    show(false);
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',()=>{if(!mq.matches) show(false);update();});
    window.addEventListener('hashchange',()=>show(false));
    update();
  }

  all('.dynamic').forEach(el=>el.classList.remove('dynamic'));
  document.body.classList.add('ready');
  connectGraph('domestic',true);
  connectGraph('exports',false);
  agingLab();
  quiz();
  navigation();
})();
