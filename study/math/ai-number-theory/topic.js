'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const set = (id, value) => { byId(id).textContent = value; };

  function choice(attr, update) {
    const buttons = [...document.querySelectorAll('[data-' + attr + ']')];
    function select(value) {
      buttons.forEach(btn => btn.setAttribute('aria-pressed', Number(btn.dataset[attr]) === value));
      update(value);
    }
    buttons.forEach(btn => btn.addEventListener('click', () => select(Number(btn.dataset[attr]))));
    select(Number(buttons.find(btn => btn.getAttribute('aria-pressed') === 'true').dataset[attr]));
    return select;
  }

  // Only small positive integers from the lesson's fixed examples enter these loops.
  function powers(n) {
    const result = new Map();
    for (let p = 2; p <= n; p++) {
      while (n > 1 && n % p === 0) {
        result.set(p, (result.get(p) || 0) + 1);
        n /= p;
      }
    }
    return result;
  }

  function factors(n) {
    return [...powers(n)].map(([p, count]) => Array(count).fill(p).join(' × ')).join(' × ') || '1';
  }

  function geometry() {
    let sites;
    function render() {
      const bits = Number(byId('bits').value);
      const unit = sites === 2 ? 1 : 1.5;
      byId('summit').style.display = sites === 2 ? 'none' : '';
      set('options', 2 ** bits + '通り');
      set('costValue', 'コスト　' + unit + ' × ' + bits + 'ビット ＝ ' + unit * bits);
      set('comparison', '同じ' + bits + 'ビットなら、2か所で' + bits + '、3か所で' + 1.5 * bits + '。差は' + bits / 2 + 'です。');
    }
    const select = choice('sites', value => { sites = value; render(); });
    byId('bits').oninput = render;
    byId('resetCost').onclick = () => { byId('bits').value = 1; select(3); };
  }

  function matrix() {
    let prime;
    function render() {
      const n = Number(byId('number').value);
      const remainder = n % prime;
      set('entry', n);
      set('rem', remainder);
      set('rank', n + ' ÷ ' + prime + ' の余りは' + remainder + '。' +
        (remainder ? '下の行も残り、ランクは2のまま。' : '下の行がすべて0になり、ランクは2から1へ。'));
    }
    const select = choice('mod', value => { prime = value; render(); });
    byId('number').onchange = render;
    byId('resetMatrix').onclick = () => { byId('number').value = '12'; select(2); };
  }

  function abc() {
    const [a,b] = byId('abc').value.split(',').map(Number);
    const c = a + b;
    const primes = [...powers(a*b*c).keys()];
    const rad = primes.reduce((total,p) => total*p, 1);
    set('factors', [a,b,c].map(n => n + '（' + factors(n) + '）').join('、') +
      ' の素数を1回ずつかけると、' + primes.join(' × ') + ' ＝ ' + rad + '。');
    set('sumValue', c);
    set('radValue', rad);
    byId('sumBar').style.width = c + '%';
    byId('radBar').style.width = rad + '%';
  }

  function compare(p) {
    // In the selected examples only |1024| changes. The ruler is fixed at 2^-10 ... 2^10.
    const exponent = p === 2 ? -10 : p === 3 ? 0 : 10;
    byId('markA').style.left = '50%';
    byId('markB').style.left = (50 + 5 * exponent) + '%';
    set('distanceB', exponent < 0 ? '1/1024' : 2 ** exponent);
    set('verdict', p === 2 ? '1025のほうが近い。差の1024は2で10回割れます。'
      : p === 3 ? '同じ近さです。1も1024も3で割り切れません。'
      : '2のほうが近い。差の1は1024より小さいからです。');
  }

  function division() {
    let step = 0;
    function render() {
      const p = Number(byId('prime').value);
      const n = Number(byId('other').value);
      const diff = n - 1;
      const count = powers(diff).get(p) || 0;
      const done = step > count;
      const times = Math.min(count, step);
      set('diff', n + ' − 1 ＝ ' + diff);
      const row = byId('division');
      row.textContent = '';
      for (let i = 0; i <= times; i++) {
        const item = document.createElement('span');
        item.textContent = (i ? '÷ ' + p + ' → ' : '') + diff / p ** i;
        row.appendChild(item);
      }
      const distance = times ? '1/' + p ** times : '1';
      set('stepInfo', !diff ? '同じ数なので距離は0。割り算はここで終わりです。' :
        done ? 'これ以上は割り切れません。' + times + '回割れたので、距離は' + distance + 'です。' :
        times + '回割りました。' + (times ? 'ここまでで ' + distance + '。' : '') + 'さらに' + p + 'で割り切れる？');
      byId('back').disabled = step === 0;
      byId('next').disabled = done || !diff;
      set('next', done || !diff ? '完了' : p + 'で割る');
    }
    function reset() { step = 0; render(); }
    byId('prime').onchange = byId('other').onchange = byId('restart').onclick = reset;
    byId('next').onclick = () => { step++; render(); };
    byId('back').onclick = () => { step--; render(); };
    render();
  }

  function product() {
    const raw = byId('fraction').value;
    const [n, d = 1] = raw.replace('−','').split('/').map(Number);
    const list = byId('places');
    list.textContent = '';
    if (!n) {
      set('factorText','0をどの絶対値で測っても0です。');
      set('identity','積公式の対象はゼロでない有理数です。');
      return;
    }
    const values = [];
    function place(label, value) {
      const row = document.createElement('div');
      const amount = document.createElement('strong');
      amount.textContent = value;
      row.append(label,amount);
      list.appendChild(row);
      values.push(value);
    }
    const a = powers(n), b = powers(d);
    const primes = [...new Set([...a.keys(), ...b.keys()])].sort((x,y) => x-y);
    set('factorText', '普通の絶対値を分解すると ' + (d === 1 ? factors(n) : '(' + factors(n) + ') ÷ (' + factors(d) + ')'));
    place('普通の絶対値', d === 1 ? n : n + '/' + d);
    for (const p of primes) {
      const power = (a.get(p) || 0) - (b.get(p) || 0);
      place(p + '進絶対値', power > 0 ? '1/' + p ** power : p ** (-power));
    }
    place('残りの素数（それぞれ）', 1);
    set('identity', values.join(' × ') + ' ＝ 1');
  }

  if (byId('geometry')) {
    geometry();
    matrix();
    byId('abc').onchange = abc;
    abc();
  } else {
    choice('p', compare);
    division();
    byId('fraction').onchange = product;
    product();
  }
  document.documentElement.classList.add('ready');
  const links = [...byId('contents').querySelectorAll('a')];
  function current() {
    const visible = links.filter(a => byId(a.hash.slice(1)).getBoundingClientRect().top <= 110);
    const active = visible[visible.length - 1];
    links.forEach(a => {
      if (a === active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', current, {passive:true});
  current();
})();
