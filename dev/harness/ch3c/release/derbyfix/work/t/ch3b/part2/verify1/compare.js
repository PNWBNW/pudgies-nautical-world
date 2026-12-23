// node compare.js: diff dump-live.json (the live game) against dump-ch3.json (this build), key by key
const a = require('./dump-live.json'), b = require('./dump-ch3.json');
let bad = 0;
for (const k of Object.keys(a)) {
  const A = a[k], B = b[k];
  for (const f of new Set([...Object.keys(A), ...Object.keys(B)])) {
    if (JSON.stringify(A[f]) === JSON.stringify(B[f])) continue;
    if (['counts', 'records', 'firstDepth', 'seen'].includes(f)) {
      const extra = Object.keys(B[f]).filter((x) => !(x in A[f])), changed = Object.keys(A[f]).filter((x) => JSON.stringify(A[f][x]) !== JSON.stringify(B[f][x]));
      const extraNonZero = extra.filter((x) => B[f][x] !== 0 && B[f][x] !== false);
      if (changed.length || extraNonZero.length) { bad++; console.log('DIFF', k, f, 'changed', changed, 'extra nonzero', extraNonZero); }
      else console.log('ok  ', k, f, 'only new keys at 0:', extra.join(','));
      continue;
    }
    if (f === 'score' || f === 'bait') { if (A[f] !== B[f]) { bad++; console.log('DIFF', k, f, A[f], B[f]); } continue; }
    bad++; console.log('DIFF', k, f, JSON.stringify(A[f]), '|', JSON.stringify(B[f]));
  }
  console.log('key order', k, JSON.stringify(Object.keys(A)) === JSON.stringify(Object.keys(B)) ? 'same' : 'DIFFERENT ' + Object.keys(A) + ' / ' + Object.keys(B));
}
console.log(bad ? `COMPARE FAIL ${bad}` : 'COMPARE PASS');
