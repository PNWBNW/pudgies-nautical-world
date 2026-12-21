function run({ cruise = 9, gal = 14, reset = false, decay = 7, galT = 1.2, dist = 100, spam = true, accel = 4.5, back = 4 }) {
  let sp = 0, x = 0, t = 0, gT = 0, pips = 3, pipT = 0; const dt = 1 / 30;
  while (x < dist && t < 40) {
    if (spam && pips > 0 && gT <= 0) { gT = galT; pips--; if (reset) pipT = 0; }
    const want = gT > 0 ? gal : cruise;
    const acc = gT > 0 ? 16 : want < sp ? decay : accel;
    sp = sp < want ? Math.min(want, sp + acc * dt) : Math.max(want, sp - acc * dt);
    if (gT > 0) gT -= dt;
    if (pips < 3) { pipT += dt; if (pipT >= back) { pipT = 0; pips++; } } else pipT = 0;
    x += sp * dt; t += dt;
  }
  return +t.toFixed(2);
}
for (const o of [{ cruise: 10 }, { cruise: 10.5 }, { cruise: 11 }, { cruise: 11, gal: 15 }, { cruise: 11, decay: 3 }, { cruise: 11, gal: 16, decay: 3 }, { cruise: 12, gal: 16, decay: 3 }, { cruise: 11, accel: 6, decay: 3, gal: 16 }]) console.log(JSON.stringify(o), 'spam100', run(o), 'cruise100', run({ ...o, spam: false }), 'cruise50', run({ ...o, spam: false, dist: 50 }));
console.log('--');
for (const o of [{ cruise: 9, gal: 16, decay: 3, accel: 6 }, { cruise: 9, gal: 16, decay: 2, accel: 6, back: 3 }, { cruise: 10, gal: 15, decay: 3, accel: 6 }, { cruise: 10, gal: 16, decay: 3, accel: 6 }, { cruise: 10, gal: 15, decay: 2.5, accel: 6, back: 3 }]) console.log(JSON.stringify(o), 'spam100', run(o), 'cruise100', run({ ...o, spam: false }), 'cruise50', run({ ...o, spam: false, dist: 50 }));
console.log('==');
for (const o of [{ gal: 14, galT: 1.2, decay: 3, accel: 6 }, { gal: 14, galT: 1.6, decay: 3, accel: 6 }, { gal: 14, galT: 1.2, decay: 2, accel: 6, back: 3 }, { gal: 14, galT: 2, decay: 2.5, accel: 6 }]) console.log(JSON.stringify(o), 'spam100', run(o), 'cruise100', run({ ...o, spam: false }));
console.log('##');
for (const o of [{ gal: 16, decay: 3, accel: 6, reset: true }, { gal: 16, decay: 3, accel: 6, reset: false }]) console.log(JSON.stringify(o), 'spam100', run(o));
