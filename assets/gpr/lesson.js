(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const number = id => Number($(id).value);
  const fmt = (n, precision = 2) => (Math.abs(n) < 0.5 * 10 ** -precision ? 0 : n).toFixed(precision);
  const signed = (v, precision = 2) => (v >= 0 ? '＋' : '−') + fmt(Math.abs(v),precision);
  const rangeText = (p, sd = p.sd) => fmt(p.mu - 1.96*sd) + ' 〜 ' + fmt(p.mu + 1.96*sd) + ' m';
  const controls = (ids, render) => ids.forEach(id => $(id).addEventListener('input', render));
  function update(ids, unit = ' m') {
    for (const id of ids) $(id + 'Out').textContent = number(id) + unit;
  }
  const reset = ids => ids.forEach(id => $(id).value = $(id).defaultValue);
  const half = x => Math.round(x * 2) / 2;
  const cell = (title, formula, value) => `<div><b>${title}</b>${formula}<strong>${value}</strong></div>`;

  // A synthetic pond, never passed to fit(). Replicate readings use independent
  // draws, with deterministic replay when undoing or restarting a measurement.
  const bed = x => 4.7 - 2.1*Math.cos((x-3)*Math.PI/10) + 0.6*Math.sin(x*.8)
                   + 2.5*Math.exp(-(((x-19)/1.8)**2));
  const normal = GP.normalGenerator(387);
  const fixed = Array.from({length:31}, (_,x) => ({x, y:bed(x) + .3*normal()}));
  const initial = [4,12,24].map(x => fixed[x]);
  const errors = Array.from({length:40}, () => .3*normal());
  const candidateXs = GP.axis.filter((_,i) => i % 2 === 0);
  const pond = {points:initial.slice(), previous:null};
  function showPond() {
    update(['boat']);
    const x = number('boat');
    const points = pond.points;
    const model = GP.fit(points);
    const p = model.predict(x);
    const previous = $('before').checked ? pond.previous : null;
    const truth = $('reveal').checked ? bed : null;
    $('oldKey').hidden = !previous;
    $('truthKey').hidden = !truth;
    Charts.plot('lake',model,{boat:true,at:x,previous,truth,title:'池の断面と船の位置。下に行くほど深い'});
    $('count').textContent = '測定 ' + points.length + ' 回';
    $('depth').innerHTML = fmt(p.mu) + ' <small>m</small>';
    $('interval').textContent = '約95%の範囲　' + rangeText(p);
    $('undo').disabled = !points.length;
    $('measure').disabled = points.length >= errors.length;
    $('measure').lastChild.textContent = $('measure').disabled ? '40回測定しました' : 'ここで測る';
    let message = '<strong>まずは船の真下で1回。</strong>「ここで測る」を押して、水色の帯がどこで細くなるか見てみましょう。';
    if (pond.previous) {
      const old = pond.previous.predict(x);
      const before = 3.92 * old.sd, after = 3.92 * p.sd;
      message = pond.action + `　<strong>位置 ${x} m での帯の幅　${fmt(before)} → ${fmt(after)} m</strong>。`;
      if (Math.abs(before-after)<.005) message += ' この位置での変化はごく小さく、表示を丸めています。';
    } else if (!points.length) {
      message = 'まだ測定は0回。どの位置も平均5 m、ばらつきは同じです。好きな位置で最初の1回を測りましょう。';
    }
    if (truth) message += `　船の真下の実際の水深は ${fmt(bed(x))} m、平均とのずれは ${fmt(Math.abs(bed(x)-p.mu))} m です。`;
    if ($('measure').disabled) message += ' もう一度試すには、1回戻すか初期化してください。';
    $('record').innerHTML = message;
    if (pond.previous && points.length > pond.previous.points.length) {
      const point = points[points.length-1];
      const expected = pond.previous.predict(point.x).mu;
      const old = pond.previous.predict(x).mu;
      const w = model.weights(x)[points.length-1];
      $('change').innerHTML = `位置 ${point.x} m で予測 ${fmt(expected)} m に対して ${fmt(point.y)} m を観測。<br>予想との差は ${signed(point.y-expected)} m。<br>位置 ${x} m の新しい予測 ≈ ${fmt(old)} + (${fmt(point.y-expected)}) × (${fmt(w,3)}) ≈ <b>${fmt(p.mu)} m</b><br>船を動かすと最後の重みが変わります。`;
    } else {
      $('change').textContent = '「ここで測る」を押すと、今の数値を使って計算します。';
    }
  }
  $('measure').onclick = () => {
    const x = number('boat');
    const y = bed(x) + errors[pond.points.length];
    pond.previous = GP.fit(pond.points.slice());
    pond.points.push({x,y});
    pond.action = `位置 ${x} m で ${fmt(y)} m を観測。`;
    showPond();
  };
  $('undo').onclick = () => {
    const last = pond.points.pop();
    $('boat').value = last.x;
    pond.previous = GP.fit(pond.points.concat(last));
    pond.action = `位置 ${last.x} m の測定を取り消しました。`;
    showPond();
  };
  function startPond(empty) {
    pond.points = empty ? [] : initial.slice();
    pond.previous = null;
    $('boat').value = 18;
    $('reveal').checked = false;
    $('before').checked = true;
    showPond();
  }
  $('clear').onclick = () => startPond(true);
  $('restart').onclick = () => startPond(false);
  function moveToMax(key) {
    const model = GP.fit(pond.points);
    const best = candidateXs.map(model.predict).reduce((a,b) => b[key] > a[key] ? b : a);
    $('boat').value = best.x;
    showPond();
    $('record').innerHTML = `<strong>位置 ${best.x} m</strong>　` +
      (key === 'sd' ? 'ここの帯が最も広く、水深をまだ絞れていません。' : 'ここが平均で最も深い候補です。') +
      ' 0.5 m刻みで比べ、同点なら左端の候補を選びます。';
  }
  $('widest').onclick = () => moveToMax('sd');
  $('deepest').onclick = () => moveToMax('mu');
  controls(['boat','reveal','before'],showPond);
  Charts.picker('lake', x => { $('boat').value = half(x); showPond(); });

  let stage = 0, seed = 395, sampled;
  const sequence = [initial[1],initial[0],initial[2]];
  function showPaths() {
    update(['slice','reach']);
    const key = [stage,seed,number('reach')].join('/');
    if (sampled?.key !== key) {
      const model = GP.fit(sequence.slice(0,stage),{length:number('reach')});
      sampled = {model, key, curves:GP.samples(model,seed)};
    }
    const {model,curves} = sampled;
    const x = number('slice'), p = model.predict(x);
    Charts.plot('draws',model,{at:x,samples:curves,title:'水深の分布から描いた6通りの底'});
    Charts.density(p);
    $('sliceRead').innerHTML = `<strong>平均 ${fmt(p.mu)} m　σ = ${fmt(p.sd)} m</strong><br>破線は測定前の分布です。`;
    $('stageName').textContent = (stage ? '事後分布' : '事前分布') + '　' + stage + ' / 3 点';
    $('prev').disabled = $('zero').disabled = !stage;
    $('next').disabled = stage === 3;
    $('pathHint').innerHTML = stage
      ? `直近に加えたのは位置 ${sequence[stage-1].x} m の点。<strong>位置 ${x} m での範囲は ${rangeText(p)}</strong>。切り口を測定点から遠ざけて、山の広がりを比べましょう。`
      : '「別の6本」で曲線を引き直しても、青い平均と帯は同じです。「1点知らせる」で位置12 mの測定を加えます。';
  }
  controls(['slice','reach'],showPaths);
  Charts.picker('draws', x => { $('slice').value = half(x); showPaths(); });
  $('next').onclick = () => { stage++;showPaths(); };
  $('prev').onclick = () => { stage--;showPaths(); };
  $('zero').onclick = () => { stage=0;showPaths(); };
  $('random').onclick = () => { seed+=104729;showPaths(); };
  $('resetPaths').onclick = () => { stage=0;seed=395;reset(['slice','reach']);showPaths(); };

  const single = ['obs','probe','length','noise','amplitude'];
  const oneModel = () => GP.fit([{x:10,y:number('obs')}],{
    scale:number('amplitude'),length:number('length'),noise:number('noise')
  });
  let pinned = oneModel(), dragObs = false;
  function showOne() {
    update(single);
    const x = number('probe'), y = number('obs'), model = oneModel();
    const current = model.predict(x), saved = pinned.predict(x);
    const relative = Math.abs(x-10)/number('length');
    const corr = Math.exp(-.5 * relative**2);
    const trust = model.scale**2/(model.scale**2 + model.noise**2);
    const weight = model.weights(x)[0];
    const reading = $('reading').checked;
    Charts.plot('one',model,{at:x,previous:pinned,measurement:reading,title:'位置10 mの測定から予測した水深'});
    $('oneResult').innerHTML = `位置 ${x} m で比較用 → 現在　<strong>平均 ${fmt(saved.mu)} → ${fmt(current.mu)} m</strong>　帯の幅 ${fmt(3.92*saved.sd)} → ${fmt(3.92*current.sd)} m。` +
      (reading ? `<br>底の約95%は ${rangeText(current)}、次の測定値は ${rangeText(current,current.readingSD)}（茶色の破線）。` : '');
    $('oneMath').innerHTML =
      cell('① どれくらい近い？',`距離 ÷ ℓ = ${fmt(relative)}`,`exp(−${fmt(relative)}² / 2) ≈ ${fmt(corr,3)}`) +
      cell('② 測定の重み w',`近さ × σ<sub>f</sub>² / (σ<sub>f</sub>² + σ<sub>n</sub>²)`,`${fmt(corr,3)} × ${fmt(trust,3)} ≈ ${fmt(weight,3)}`) +
      cell('③ 平均にずれを足す',`5 + ${fmt(weight,3)} × (${y} − 5)`,`≈ ${fmt(current.mu)} m`);
  }
  $('pin').onclick = () => {
    pinned = oneModel();
    showOne();
    $('oneResult').prepend('比較用の予測を更新しました。');
  };
  $('resetOne').onclick = () => { reset(single); $('reading').checked=false; pinned=oneModel(); showOne(); };
  controls([...single,'reading'],showOne);
  Charts.picker('one',(x,y,start) => {
    if (start) dragObs = Math.abs(x-10) < 1.2 && Math.abs(y-number('obs')) < 1.6;
    if (dragObs) $('obs').value = Math.round(y*10)/10;
    else $('probe').value = half(x);
    showOne();
  });

  // The steps intentionally reveal the linear algebra one operation at a time.
  const pairInputs = ['bx','by','query'];
  const A = {x:10,y:7};
  const onlyA = GP.fit([A]);
  let step = 0;
  function matrix(name, values) {
    const cells = values.flat().map(v => {
      const color = v < 0 ? '224,105,59' : '31,159,156';
      return `<b style="background:rgba(${color},${.04+.32*Math.min(1,Math.abs(v)/2.34)})">${fmt(v,3)}</b>`;
    }).join('');
    return `<div>${name}<div class="mat ${Array.isArray(values[0])?'':'vec'}">${cells}</div></div>`;
  }
  function showPair() {
    update(pairInputs);
    const x = number('query'), b = {x:number('bx'),y:number('by')};
    const model = GP.fit([A,b]);
    const p = model.predict(x), w = model.weights(x);
    const [d1,d2] = model.residuals.map((v,i) => v*w[i]);
    Charts.plot('pair', model, {at:x, previous:onlyA,focusPoints:true,title:'測定AとBを使った予測とAだけの予測'});
    const k = matrix('k',p.k);
    const c = matrix('C',model.C);
    const weights = matrix('w',w);
    const steps = [
      [matrix('K',model.K) + k, '近さを共分散に変える',
       `K の行・列は A、B の順です。対角は自分自身との共分散 2.25。右上と左下は A と B の共分散 ${fmt(model.K[0][1],3)}。k はそれぞれと位置 ${x} m との共分散です。単位は m² です。`],
      [matrix('K',model.K) + ' → ' + c, '対角だけに 0.3² を足す',
       'それぞれの測定には独立な誤差があるため、対角の 2.25 に 0.09 を足して 2.34 にします。同じ位置で測っても、別々の誤差どうしの共分散は 0 です。'],
      [c + ' × ' + weights + ' ≈ ' + k, '連立方程式 C w = k を解く',
       `1行目は 2.34 × w₁ + ${fmt(model.C[0][1],3)} × w₂ ≈ ${fmt(p.k[0],3)}。2行目も同時に満たす重みを求めます。` +
        (Math.min(...w)<-.0005?' 一方の重みは負。もう一方の点と共通する影響を差し引いています。':' 「負の重み」でも試してみましょう。')],
      [weights + matrix('ずれ r',model.residuals), '平均5 mに各点の寄与を足す',
       `A は ${fmt(w[0],3)} × 2、B は ${fmt(w[1],3)} × (${b.y} − 5)。<br><strong>μ ≈ 5 ${signed(d1,3)} ${signed(d2,3)} ≈ ${fmt(p.mu,3)} m</strong>。A だけなら ${fmt(onlyA.predict(x).mu,3)} m です。`],
      [k + weights, 'どれだけ絞れたかを引き算する',
       `k と w の対応する数を掛けて足すと ${fmt(p.reduction,3)} m²。底の分散 v ≈ 2.25 − ${fmt(p.reduction,3)} ≈ ${fmt(p.variance,3)} m²。<br><strong>標準偏差 √v ≈ ${fmt(p.sd,3)} m</strong>（Aだけなら ${fmt(onlyA.predict(x).sd,3)} m）。約95%の範囲は ${rangeText(p)}。`]
    ];
    const [tables,heading,explanation] = steps[step];
    $('stepNo').textContent = (step+1) + ' / ' + steps.length;
    $('startCalc').disabled = $('backCalc').disabled = step === 0;
    $('forwardCalc').disabled = step === steps.length - 1;
    $('working').innerHTML = `<div class="matrices">${tables}</div><div><h3>${heading}</h3><p>${explanation}</p></div>`;
    $('alpha').innerHTML = `今の α ≈ (${model.alpha.map(a=>fmt(a,3)).join(', ')})ᵀ<br>μ ≈ 5 + (${fmt(p.k[0],3)}) × (${fmt(model.alpha[0],3)}) + (${fmt(p.k[1],3)}) × (${fmt(model.alpha[1],3)}) ≈ ${fmt(p.mu,3)} m`;
  }
  controls(pairInputs,showPair);
  $('forwardCalc').onclick = () => { step++;showPair(); };
  $('backCalc').onclick = () => { step--;showPair(); };
  $('startCalc').onclick = () => { step=0;showPair(); };
  $('same').onclick = () => {
    $('bx').value=10; $('by').value=7; $('query').value=10; showPair();
  };
  $('negative').onclick = () => {
    $('bx').value=14; $('query').value=7; step=2; showPair();
  };
  $('resetPair').onclick = () => { reset(pairInputs); step=0;showPair(); };
  Charts.picker('pair', x => { $('query').value = half(x);showPair(); });

  // Score the fixed training set without access to the validation outcomes.
  const train = [1,4,8,12,16,18,24,28].map(x=>fixed[x]);
  const lengths = [1,2,4,8,16], noises = [.1,.3,.6,1.2];
  const models = noises.flatMap(noise => lengths.map(length => ({
    length,noise,model:GP.fit(train,{length,noise})
  })));
  const best = models.reduce((a,b) => a.model.nll < b.model.nll ? a : b);
  const holdout = [2,6,10,14,17,20,21,22,26,30].map(x=>fixed[x]);
  const rmse = (model,set) => Math.sqrt(set.reduce((sum,p) =>
    sum+(model.predict(p.x).mu-p.y)**2, 0) / set.length);
  let selected = models[0], validate = false, compared = false;
  function initGrid() {
    $('grid').innerHTML = '<span>ℓ →</span>'+lengths.map(v=>'<b>'+v+'</b>').join('');
    models.forEach((entry,i) => {
      if (i%lengths.length === 0) {
        const label = document.createElement('b');
        label.textContent = entry.noise;
        $('grid').append(label);
      }
      const button = document.createElement('button');
      const score = entry.model.nll;
      button.textContent = fmt(score,score>99?0:1);
      button.setAttribute('aria-label',`ノイズ ${entry.noise}、長さ尺度 ${entry.length}、負の対数周辺尤度 ${fmt(score)}`);
      button.style.setProperty('--shade',`rgba(43, 166, 150, ${.04+.28/(1+(score-best.model.nll)/2)})`);
      button.onclick = () => { selected=entry;showFit(); };
      $('grid').append(button);
    });
  }
  function showFit() {
    const {model,length,noise} = selected;
    const previous = compared && selected !== best ? best.model : null;
    $('bestKey').hidden = !previous;
    $('testKey').hidden = !validate;
    $('validate').textContent = validate ? '検証点を隠す' : '検証点を開く';
    $('validate').setAttribute('aria-pressed',String(validate));
    Charts.plot('trained',model,{previous,tests:validate?holdout:[],title:'学習した曲線と測定点'});
    $('grid').querySelectorAll('button').forEach((b,i) =>
      b.setAttribute('aria-pressed',String(selected===models[i])));
    $('setting').textContent = `選択中　ℓ = ${length} m、σₙ = ${noise} m`;
    $('cost').innerHTML = cell('① データへの適合','½ rᵀ C⁻¹ r',fmt(model.fitCost,3)) +
      cell('② 分布の広がり','½ log |C|',fmt(model.volume,3)) +
      cell('③ 定数も加えた合計',`① + ② + ${fmt(model.constant,3)}`,fmt(model.nll,3));
    $('fitReport').innerHTML = `<strong>学習8点の RMSE　${fmt(rmse(model,train),3)} m</strong>　` +
      (validate ? `<strong>検証10点の RMSE　${fmt(rmse(model,holdout),3)} m</strong>` : '検証10点はまだ表示していません。') +
      (compared ? (selected === best ? '<br>この組が20通りで負の対数周辺尤度の最小です。別のマスを押すと、この予測を破線で残します。' :
        `<br>破線は周辺尤度で選んだ ℓ = ${best.length} m、σₙ = ${best.noise} m です。`) : '') +
      (selected === models[4] ? '<br>離れた地点も似ていて、測定も正確だと仮定しました。帯は狭くても測定点から大きく外れています。' : '');
  }
  $('best').onclick = () => { selected=best;compared=true;showFit(); };
  $('smooth').onclick = () => { selected=models[4];showFit(); };
  $('validate').onclick = () => { validate=!validate;showFit(); };
  $('resetFit').onclick = () => { selected=models[0];validate=compared=false;showFit(); };

  const flights = [{x:1,y:3.8},{x:3,y:6.4},{x:5,y:6.1},{x:6,y:4.4}];
  const baseline = GP.fit(flights,{length:1.5});
  const modes = {
    base: {model:baseline, z:a=>a, tip:'入力 A の差で近さが決まります。まず A = 9 g 付近で、入力の変換と事前平均の変更を比べてください。'},
    input: {model:GP.fit(flights,{length:1.5,feature:a=>a*a/10}), z:a=>a*a/10,
      tip:'全測定点も A² / 10 で変換しました。A が大きいほど同じ1 gの差が広がり、観測の影響が早く弱まります。遠くで戻る先は5 mです。'},
    mean: {model:GP.fit(flights,{length:1.5,mean:a=>3+.5*a}), z:a=>a,
      tip:'近さは基本と同じです。測定値から右上がりの直線を引いた残りを学び、最後に直線を足します。帯の幅は基本と同じです。'}
  };
  let mode = 'base';
  function showPlane() {
    update(['amount'],' g');
    const {model,z,tip} = modes[mode];
    const a = number('amount'), p = model.predict(a), m = model.mean(a);
    Charts.plot('plane',model,{plane:true,at:a,showMean:true,previous:mode==='base'?null:baseline,title:'おもりの量と飛距離。上に行くほど遠い'});
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed',String(mode===b.dataset.mode)));
    $('featureRead').innerHTML = `入力 z = ${fmt(z(a))}　事前平均 ${fmt(m)} m<br>補正 ${signed(p.mu-m)} m → <strong>予測 ${fmt(p.mu)} m</strong><br>約95%の範囲　${rangeText(p)}`;
    $('featureHint').textContent = tip;
  }
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode=b.dataset.mode;showPlane(); });
  controls(['amount'],showPlane);
  Charts.picker('plane',x => { $('amount').value = Math.round(x*10)/10;showPlane(); });
  $('resetPlane').onclick = () => { reset(['amount']);mode='base';showPlane(); };

  function renderAll() {
    showPond(); showPaths(); showOne(); showPair(); showFit(); showPlane();
  }
  initGrid();
  Charts.enableZoom();
  document.documentElement.classList.add('ready');
  renderAll();
  let frame;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(renderAll);
  });
  const toc = document.querySelectorAll('#contents a');
  function markChapter() {
    const current = [...toc].reverse().find(a => $(a.hash.slice(1)).getBoundingClientRect().top < innerHeight / 2) || toc[0];
    for (const a of toc) {
      if (a===current) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll',markChapter,{passive:true});
  markChapter();
})();
