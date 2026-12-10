// Keep both HTML files portable. Only the editor adapter differs between editions.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, '../study/programming/para-para-sketch');
const full = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const file = path.join(dir, 'lite.html');
const original = fs.readFileSync(file, 'utf8');
let lite = original;
for (const [start, end] of [
  ['#bounce{', '</style>'],
  ['<div id="bounce"', '<div id="arcade"'],
  ['// バウンド研究所', '// Editor adapter']
]) {
  const a = full.indexOf(start), b = full.indexOf(end, a);
  const i = lite.indexOf(start), j = lite.indexOf(end, i);
  if (a < 0 || b < 0 || i < 0 || j < 0) throw Error('Missing Bounce Lab boundaries: ' + start);
  lite = lite.slice(0, i) + full.slice(a, b) + lite.slice(j);
}
if (lite !== original) {
  if (process.argv.includes('--check')) throw Error('Run node scripts/sync-bounce.cjs to update lite.html');
  fs.writeFileSync(file, lite);
}
