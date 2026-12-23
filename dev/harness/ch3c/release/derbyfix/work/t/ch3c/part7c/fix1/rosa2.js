// fix1 copy of verify1/rosa.js: the last check counts only if the probe really found her talkable while deep (seat
// under -1.4 m); the original reads the marks after 3000 ticks whether or not it found such a moment.
// Rosa rides her loop under the water. A snorkeller waits at the top by her loop: is TALK (and her speech mark) offered
// while she is still deep, before any rein-in? (Exit criterion: every talkable penguin is at the surface, middle within
// 0.6 m of the waterline.) Also the surface riders on their loops (Sunny, Abe).
const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  const out = {};
  for (const id of ['rosa', 'sunny', 'abe']) {
    // wait at the top 3 m off a point of their loop until they are talkable; then one real frame for the marks
    const r = await page.evaluate((id) => {
      const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, rd = cb.folk[id].rider, f = rd.f;
      const i = Math.floor(rd.n * 0.3), x = rd.px[i] + 3, z = rd.pz[i];
      let T = 0, worst = null, first = null;
      while (T < 90) { for (let k = 0; k < 3; k++) { P.pos.set(x, -0.35, z); P.vel.set(0, 0, 0); B.tick(); } T += 0.1;
        if (f.row.near(P) !== null) { const mid = f.pos.y + (cb.B.sit.probe.top + cb.B.sit.probe.under) * 0.5 * f.h; const off = Math.abs(mid - d.topside.waveY(f.pos.x, f.pos.z)); const rec = { t: +T.toFixed(1), mid: +mid.toFixed(2), off: +off.toFixed(2), word: c3.C.act.word, best: c3.C.act.best?.id || null, dist: +P.pos.distanceTo(f.at).toFixed(2), rein: +rd.rein.toFixed(2) }; if (!first) first = rec; if (!worst || off > worst.off) worst = rec; }
      }
      window.__hold = [x, z];
      return { first, worst };
    }, id);
    // the speech mark on screen at the worst moment: re-run to a talkable moment, let real frames render
    out[id] = r;
  }
  // screenshot of Rosa while talkable deep
  await page.evaluate(() => { const d = window.__dive, P = d.P, B = window.__b, cb = window.__ch3.parts.cowboys, rd = cb.folk.rosa.rider, f = rd.f; const i = Math.floor(rd.n * 0.3), x = rd.px[i] + 3, z = rd.pz[i]; let k = 0; window.__deep = false; while (k++ < 3000) { P.pos.set(x, -0.35, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(f.pos.x - x, f.pos.z - z); P.pitch = -0.6; B.tick(); if (f.row.near(P) !== null && f.pos.y < -1.4) { window.__deep = true; break; } } });
  await page.waitForTimeout(250);
  const marks = await page.evaluate(() => { const cb = window.__ch3.parts.cowboys, f = cb.folk.rosa; return { deep: window.__deep, mid: +(f.pos.y + (cb.B.sit.probe.top + cb.B.sit.probe.under) * 0.5 * f.h).toFixed(2), y: +f.pos.y.toFixed(2), word: window.__ch3.C.act.word, marks: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => b.getAttribute('aria-label')) }; });
  await page.screenshot({ path: __dirname + '/shots/rosa-after.png' });
  // a diver deep beside her loop (not at the top): she stays at her own depth, and is never talkable there; the speech
  // mark in real frames while she passes
  const deep = await page.evaluate(() => { const d = window.__dive, P = d.P, B = window.__b, cb = window.__ch3.parts.cowboys, rd = cb.folk.rosa.rider, f = rd.f;
    for (let k = 0; k < 400; k++) { P.pos.set(rd.px[0] + 80, -0.4, rd.pz[0]); P.vel.set(0, 0, 0); B.tick(); } const u0 = rd.u; let talk = 0, n = 0, minY = 9; for (let k = 0; k < 6000 && n < 200; k++) { const i = Math.floor(rd.n * 0.3), x = rd.px[i] + 2, z = rd.pz[i]; const yy = -Math.min(2.3, d.world.floorDepth(x, z) - 0.6); P.pos.set(x, yy, z); P.vel.set(0, 0, 0); B.tick(); if (P.pos.distanceTo(f.at) < 6) { n++; minY = Math.min(minY, f.pos.y); if (f.row.near(P) !== null) talk++; } }
    return { u0, u: rd.u, n, talk, minY: +minY.toFixed(2), py: +P.pos.y.toFixed(2) }; });
  console.log(JSON.stringify({ out, marks, deep }));
  L.check('a diver deep beside Rosa (within reach, she stays deep): no TALK', deep.n > 0 && deep.talk === 0, JSON.stringify(deep));
  for (const id of ['rosa', 'sunny', 'abe']) L.check(`${id}: while riding the loop, talkable only at the surface (worst middle ${out[id].worst && out[id].worst.off} m off the waterline)`, !out[id].worst || out[id].worst.off <= 0.6, JSON.stringify(out[id]));
  L.check('Rosa\'s speech mark and TALK are not shown while she is deep', !(marks.deep && marks.word === 'TALK' && marks.marks.some((m) => /Rosa/.test(m))), JSON.stringify(marks));
  L.summary(h);
};
