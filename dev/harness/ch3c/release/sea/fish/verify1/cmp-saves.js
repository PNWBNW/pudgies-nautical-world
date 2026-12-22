const fs = require('fs'), p = __dirname + '/logs/saves-', m = process.argv[2] || ''; const b = JSON.parse(fs.readFileSync(p + 'base' + m + '.json')), s = JSON.parse(fs.readFileSync(p + 'sea' + m + '.json')); let bad = 0;
const strip = (t) => t.replace(/"(\w*[aA]t|t|time)":\d{12,}/g, '');
for (const k of Object.keys(b)) { if (k === 'errs') continue; if (k === 'all') { console.log('order prefix kept', s.all.startsWith(b.all), 'added', s.all.slice(b.all.length)); continue; }
  for (const q of Object.keys(b[k])) { const same = strip(String(b[k][q])) === strip(String(s[k][q])); if (!same && !(k.includes('waterville') && q === 'sp')) { console.log('DIFF', k, q); if (typeof b[k][q] === 'string') { let i = 0; while (b[k][q][i] === s[k][q][i]) i++; console.log('  b', b[k][q].slice(Math.max(0, i - 60), i + 100), '\n  s', s[k][q].slice(Math.max(0, i - 60), i + 100)); } bad++; } } }
console.log('diffs', bad, 'errs', b.errs.length, s.errs.length);
