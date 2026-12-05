(() => {
  const storageKey = 'family-world-geography-v1';
  let records = {};
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (value && typeof value === 'object' && !Array.isArray(value)) records = value;
  } catch { /* The lesson also works without storage. */ }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(records)); } catch { /* Private/offline mode. */ }
  }
  function recordFor(slug) {
    const record = records[slug];
    return record && typeof record === 'object' && !Array.isArray(record) ? record : {};
  }

  document.querySelectorAll('[data-case]').forEach(card => {
    const count = Object.values(recordFor(card.dataset.case)).filter(item => item?.done).length;
    if (count) card.querySelector('.case-action').textContent = '確認済み ' + count + ' / 6　·　問題を開く →';
  });
  const credits = document.querySelector('#sources');
  function openCredits() {
    if (credits && location.hash === '#sources') credits.open = true;
  }
  openCredits();
  window.addEventListener('hashchange', openCredits);
  const lesson = document.querySelector('[data-lesson]');
  if (!lesson) return;
  const bank = lesson.querySelector('.evidence-bank');
  const sources = [...bank.children];
  const tasks = [...lesson.querySelectorAll('.task')];
  const tabs = [...lesson.querySelectorAll('.task-tabs a')];
  const slug = lesson.dataset.lesson;
  const saved = recordFor(slug);
  records[slug] = saved;
  let active = 0;
  function entry(i) {
    const id = tasks[i].id;
    if (!saved[id] || typeof saved[id] !== 'object') saved[id] = {};
    return saved[id];
  }
  function mark(i) {
    entry(i).done = true;
    tabs[i].classList.add('done');
    tabs[i].setAttribute('aria-label', '問' + (i + 1) + '、確認済み');
    save();
  }
  function putBack() {
    sources.forEach(source => bank.append(source));
  }
  function show(focus = false) {
    const pos = tasks.findIndex(task => '#' + task.id === location.hash);
    active = pos < 0 ? 0 : pos;
    putBack();
    tasks.forEach((task, index) => {
      task.hidden = index !== active;
      if (index === active) tabs[index].setAttribute('aria-current', 'step');
      else tabs[index].removeAttribute('aria-current');
    });
    const task = tasks[active];
    const source = sources.find(item => item.dataset.source === task.dataset.ref);
    task.querySelector('.slot').append(source);
    const prev = lesson.querySelector('.prev'), next = lesson.querySelector('.next');
    prev.style.visibility = active ? '' : 'hidden';
    prev.href = '#q' + Math.max(1,active);
    next.href = active === tasks.length - 1 ? 'index.html' : '#q' + (active + 2);
    next.textContent = active === tasks.length - 1 ? 'テーマ一覧へ →' : '次の問題 →';
    if (focus) {
      task.querySelector('h2').focus({preventScroll:true});
      lesson.querySelector('.lesson-head').scrollIntoView({block:'start'});
    }
  }
  tasks.forEach((task, i) => {
    const feedback = task.querySelector('.feedback');
    const solution = task.querySelector('.answer');
    const item = entry(i);
    if (item.done) {
      tabs[i].classList.add('done');
      tabs[i].setAttribute('aria-label', '問' + (i + 1) + '、確認済み');
    }
    const btn = task.querySelector('.check');
    if (btn) {
      task.querySelector('fieldset').addEventListener('change', () => {
        feedback.textContent = '';
        solution.open = false;
      });
      btn.addEventListener('click', () => {
        const input = task.querySelector('input:checked');
        if (!input) {
          feedback.textContent = 'まず、答えを一つ選ぼう。';
          task.querySelector('input').focus();
        } else if (input.value === task.dataset.right) {
          feedback.textContent = '正解。資料のどこが決め手だったか、確認しよう。';
          solution.open = true;
          mark(i);
        } else {
          feedback.textContent = 'もう一度、資料を見てみよう。下のヒントで着目点を確かめられる。';
          solution.open = false;
        }
      });
    } else {
      const note = task.querySelector('textarea');
      if (typeof item.note === 'string') note.value = item.note;
      note.addEventListener('input', () => { item.note = note.value; save(); });
      task.querySelector('.selfcheck').addEventListener('click', () => {
        feedback.textContent = '記述のチェックポイントを確認した。';
        mark(i);
      });
    }
  });
  lesson.querySelectorAll('.chartset').forEach(set => {
    const slider = set.querySelector('input');
    const render = () => {
      const i = Number(slider.value) - 1;
      set.querySelector('.month-tools b').textContent = (i + 1) + '月';
      set.querySelectorAll('.plot').forEach(plot => {
        const text = [];
        if (plot.dataset.temp && set.dataset.layer !== 'rain') text.push(plot.dataset.temp.split(',')[i] + '℃');
        if (plot.dataset.rain && set.dataset.layer !== 'temp') text.push(plot.dataset.rain.split(',')[i] + ' mm');
        plot.querySelector('output').textContent = (i + 1) + '月　' + text.join('　/　');
        const rect = plot.querySelector('.month-window');
        rect.setAttribute('x', String(34 + 20*i));
        rect.setAttribute('visibility', 'visible');
      });
    };
    const buttons = set.querySelectorAll('[data-layer]');
    buttons.forEach(button => button.addEventListener('click', () => {
      set.dataset.layer = button.dataset.layer;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      render();
    }));
    slider.addEventListener('input', render);
    render();
  });
  lesson.querySelectorAll('.compare').forEach(compare => {
    const select = compare.querySelector('select');
    const update = () => {
      const perPerson = select.value === 'person';
      const entries = [['南アフリカ共和国', 365, 63.212], ['メキシコ', 436, 129.74]];
      const values = entries.map(([, total, population]) => perPerson ? total / population : total);
      const rows = entries.map(([country], i) => {
        const row = document.createElement('div');
        const label = document.createElement('span');
        const bar = document.createElement('i');
        const value = document.createElement('b');
        label.textContent = country;
        bar.style.width = (100 * values[i] / Math.max(...values)) + '%';
        value.textContent = perPerson ? values[i].toFixed(2) + ' t／人' : values[i] + ' 百万t';
        row.append(label, bar, value);
        return row;
      });
      compare.querySelector('.emission-rows').replaceChildren(...rows);
    };
    select.addEventListener('change', update);
    update();
  });
  lesson.querySelectorAll('.model').forEach(model => {
    const slider = model.querySelector('input');
    const update = () => {
      model.querySelector('output').textContent = '110万円 ÷ ' + slider.value + '人 ＝ 約' + (110 / Number(slider.value)).toFixed(2) + '万円／人';
    };
    slider.addEventListener('input', update);
    update();
  });
  document.body.classList.add('enhanced');
  window.addEventListener('hashchange', () => show(true));
  window.addEventListener('beforeprint', putBack);
  window.addEventListener('afterprint', () => show());
  show();
})();
