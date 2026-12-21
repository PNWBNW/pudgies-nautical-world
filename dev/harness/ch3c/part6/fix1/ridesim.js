function run({ reset = true, decay = 7, galT = 1.2, dist = 100, spam = true, accel = 4.5 }) {
  let sp = 0, x = 0, t = 0, gT = 0, pips = 3, pipT = 0; const dt = 1 / 30;
  while (x < dist && t < 40) {
    if (spam && pips > 0 && gT <= 0) { gT = galT; pips--; if (reset) pipT = 0; }
    const want = gT > 0 ? 14 : 9;
    const acc = gT > 0 ? 16 : want < sp ? decay : accel;
    sp = sp < want ? Math.min(want, sp + acc * dt) : Math.max(want, sp - acc * dt);
    if (gT > 0) gT -= dt;
    if (pips < 3) { pipT += dt; if (pipT >= 4) { pipT = 0; pips++; } } else pipT = 0;
    x += sp * dt; t += dt;
  }
  return t.toFixed(2);
}
for (const o of [{}, { reset: false }, { reset: false, decay: 3 }, { reset: false, decay: 2 }, { reset: true, decay: 2.5 }, { reset: false, decay: 2.5, accel: 6 }, { spam: false }, { spam: false, accel: 6 }]) console.log(JSON.stringify(o), run(o), '50m:', run({ ...o, dist: 50 }));
