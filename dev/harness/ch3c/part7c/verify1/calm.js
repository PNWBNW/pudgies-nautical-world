// Reduced motion: with prefers-reduced-motion, every folk out of the saddle floats perfectly still (position, rotation,
// stroke influences) over 3 s wherever you are (far, near the top by them so swimmers come up, deep by them); a
// swimmer still comes up to talk (TALK works) and then floats still; the riders have no bob.
// node harness.js ch3c/part7c/verify1/calm.js [--mobile]   (STEP=grapes|mend)
const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const step = process.env.STEP || 'grapes';
  await L.gotoWV(page, h, step === 'mend' ? L.seed7() : L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, st = c3.parts.story, V = B.V;
    const out = { calm: c3.C.calm(), tests: [] };
    const sig = (f) => [f.mesh.position.x, f.mesh.position.y, f.mesh.position.z, f.mesh.rotation.x, f.mesh.rotation.y, f.mesh.rotation.z, f.infl ? f.infl[0] : 0, f.infl ? f.infl[1] : 0];
    const hold = (x, y, z, secs) => { for (let T = 0; T < secs; T += 1 / 30) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); B.tick(); } };
    const watch = (label, x, y, z) => {
      hold(x, y, z, 3);   // (settle: a swimmer comes up or goes down)
      const a = {}; for (const f of cb.list) if (f.on && !f.rider) a[f.id] = sig(f);
      const ryA = cb.riders.map((r) => r.pos.y - r.y0);
      let maxD = 0, who = null, rb = 0, maxR = 0, whoR = null;
      const PI = [0, 1, 2, 6, 7], RI = [3, 4, 5];
      for (let T = 0; T < 3; T += 1 / 30) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); B.tick(); for (const f of cb.list) if (f.on && !f.rider) { const s = sig(f); const dd = Math.max(...PI.map((k) => Math.abs(s[k] - a[f.id][k]))); if (dd > maxD) { maxD = dd; who = f.id; } const dr = Math.max(...RI.map((k) => Math.abs(s[k] - a[f.id][k]))); if (dr > maxR) { maxR = dr; whoR = f.id; } } for (const r of cb.riders) if (!r.park) rb = Math.max(rb, Math.abs(r.pos.y - r.y0)); }
      out.tests.push({ label, maxD: +maxD.toFixed(6), who, maxRot: +maxR.toFixed(5), whoR, riderBob: +rb.toFixed(4), ups: cb.list.filter((f) => f.on && f.kind === 'swim').map((f) => f.id + ':' + f.u.toFixed(2) + ':' + f.pose) });
    };
    hold(P.pos.x, -0.4, P.pos.z, 1); if (st.open) st.hide();
    const sp = c3.C.L.spawn || { x: -98, z: -130 };
    watch('far (spawn)', sp.x, -0.4, sp.z);
    for (const f of cb.list) {
      if (!f.on || f.rider) continue;
      if (f.water < -1) { const wb = c3.C.L.wetBarn; watch('top by ' + f.id + ' (barn pocket)', f.spot.x - 2.5, -2.8, f.spot.z); }
      else watch('top by ' + f.id, f.spot.x + 2.5, -0.4, f.spot.z + 1);
      // TALK still works for a swimmer, and they are up and still with the card open
      if (f.kind === 'swim') {
        if (f.water > -1) hold(f.spot.x + 0.6, -0.4, f.spot.z, 2);
        const got = c3.C.act.best === f.row;
        if (got) B.press('b');
        const sp2 = st.speaker;
        const s0 = sig(f); hold(P.pos.x, P.pos.y, P.pos.z, 1.5); const s1 = sig(f);
        out.tests.push({ label: 'talk ' + f.id, got, speaker: sp2, u: +f.u.toFixed(2), pose: f.pose, still: Math.max(...s0.map((v, k) => Math.abs(v - s1[k]))) });
        let g = 0; while (st.open && g++ < 8) st.hide();
      }
    }
    return out;
  });
  console.log(JSON.stringify(r));
  L.check('reduced motion is on', r.calm, '');
  for (const t of r.tests) {
    if (t.label.startsWith('talk ')) L.check(`calm: ${t.label}: TALK reaches them up at the top and they float still`, t.got && t.speaker === t.label.slice(5) && t.u === 1 && t.still < 1e-6, JSON.stringify(t));
    else { L.check(`calm: ${t.label}: everyone out of the saddle: position and strokes exactly still over 3 s; no rider bob`, t.maxD < 1e-6 && t.riderBob < 1e-6, JSON.stringify(t));
      console.log(`  (rotation over those 3 s: ${t.maxRot} rad, ${t.whoR}: turning to face you / back to their way after a rise or sink)`); }
  }
  L.summary(h);
};
