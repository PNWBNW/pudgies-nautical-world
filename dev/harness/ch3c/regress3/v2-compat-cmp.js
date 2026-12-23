// compare the live game's save with the build's for the same old save: only the new species' keys may differ
const fs = require('fs');
const NEW = ['sergeant', 'boxfish', 'needle', 'parrot', 'prickle', 'spotray', 'turtle', 'lemon', 'wvsquid'];
let fail = 0;
for (const map of ['reef', 'rime']) {
  const A = JSON.parse(fs.readFileSync(`/tmp/claude-0/s/926375762468/scratchpad/ch3c/regress/out/compat-live-${map}.json`)), B = JSON.parse(fs.readFileSync(`/tmp/claude-0/s/926375762468/scratchpad/ch3c/regress3/out/compat-ch3-${map}.json`));
  for (const k of ['title', 'dived', 'home']) {
    const a = JSON.parse(A[k]), b = JSON.parse(B[k]);
    for (const f of ['counts', 'records', 'firstDepth', 'seen']) {
      const extra = Object.keys(b[f]).filter((x) => !(x in a[f]));
      if (extra.join() !== (k === 'title' ? '' : NEW.join()) && !(k === 'title' && extra.length === 0)) { console.log(`FAIL ${map}/${k}/${f} extra keys`, extra.join()); fail++; }
      if (extra.some((x) => b[f][x] !== 0 && b[f][x] !== false)) { console.log(`FAIL ${map}/${k}/${f} new keys not zero`); fail++; }
      for (const x of NEW) delete b[f][x];
    }
    const sa = JSON.stringify(a), sb = JSON.stringify(b);
    if (sa !== sb) { fail++; console.log(`FAIL ${map}/${k}: differs beyond the new species`); for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) console.log('   ', key, JSON.stringify(a[key])?.slice(0, 150), '|', JSON.stringify(b[key])?.slice(0, 150)); }
    else console.log(`PASS ${map}/${k}: live and build saves identical apart from the 9 new species keys (all 0/false)`);
  }
  console.log(map, 'ids', A.id, B.id, 'errors', A.errors.length, B.errors.length, 'journal', A.j.jcount, '|', B.j.jcount);
  if (A.id !== B.id || B.errors.length) fail++;
}
console.log(fail ? 'RESULT FAIL ' + fail : 'RESULT PASS');
