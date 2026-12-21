// fix2: prefers-reduced-motion and the view's lean-in by a grazing stallion (sneak.js aim()). Hidden in the weed 6 m
// from it, after 3 s: how far the camera was swung round the penguin by aim() this frame (radians, from main.js's own
// place), and how far it was turned. Reduced motion: no swing at all (the slow turn may stay); motion allowed: a swing.
const L = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const out = {};
  for (const rm of ['reduce', 'no-preference']) {
    await page.emulateMedia({ reducedMotion: rm });
    await L.gotoWV(page, h, L.seed('catch', { grapes: 4 }));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    out[rm] = await page.evaluate(() => {
      const d = window.__dive, P = d.P, v = window.__v, g = window.__ch3.parts.grapes, sn = window.__ch3.parts.sneak, cam = d.camera;
      const rows = [];
      for (const pi of [0, 1, 2]) {
        for (let k = 0; k < 100 && sn.visit; k++) v.run(1);
        for (const p of g.piles) if (p) g.clear(p);
        const lip = g.lips[pi][4];
        for (let k = 0; k < 6; k++) { P.pos.set(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); P.vel.set(0, 0, 0); d.step(1 / 30); }
        g.set(4); g.drop(P); g.drop(P); g.drop(P);
        for (let k = 0; k < 20; k++) { P.pos.set(lip.x - lip.dx * 40, -0.4, lip.z - lip.dz * 40); P.vel.set(0, 0, 0); d.step(1 / 30); }
        sn.arriveNow(0.05);
        v.run(20, () => sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1);
        if (!sn.visit || sn.visit.state !== 'graze') { rows.push({ pi, skip: true }); continue; }
        const hh = sn.visit.h, W = g.patches[pi];
        let ux = W.x - hh.pos.x, uz = W.z - hh.pos.z; const un = Math.hypot(ux, uz); ux /= un; uz /= un;
        const x = hh.pos.x + ux * 6, z = hh.pos.z + uz * 6, yaw = Math.atan2(-ux, -uz);
        // record main.js's camera (before the story) and the story's (after) each frame
        const s0 = d.story.update; let pre = null, swing = 0, turn = 0;
        d.story.update = function (dt, PP, c) { const a = c.position.clone(), q = c.quaternion.clone(); const r = s0.apply(this, arguments);
          const b = c.position; const a0 = Math.atan2(a.x - PP.pos.x, a.z - PP.pos.z), a1 = Math.atan2(b.x - PP.pos.x, b.z - PP.pos.z);
          let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
          pre = { swing: Math.abs(da), turn: q.angleTo(c.quaternion) }; return r; };
        for (let k = 0; k < 90; k++) { P.pos.set(x, -1.2, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; d.step(1 / 30); swing = Math.max(swing, pre ? pre.swing : 0); turn = Math.max(turn, pre ? pre.turn : 0); }
        d.story.update = s0;
        rows.push({ pi, swing: +swing.toFixed(3), turn: +turn.toFixed(3), state: sn.visit && sn.visit.state, calm: window.__ch3.C.calm() });
      }
      return rows;
    });
    console.log(rm, JSON.stringify(out[rm]));
  }
  const ok = (r) => !r.skip;
  L.check('rows ran (none skipped)', out.reduce.every(ok) && out['no-preference'].every(ok));
  L.check('reduced motion: the view is never swung round the penguin by a grazing stallion', out.reduce.every((r) => r.calm && r.swing < 1e-3), JSON.stringify(out.reduce));
  L.check('reduced motion: the slow turn toward it stays (it is a tell, eased)', out.reduce.some((r) => r.turn > 0.02), JSON.stringify(out.reduce));
  L.check('motion allowed: the lean-in still swings the view (where there is room)', out['no-preference'].some((r) => r.swing > 0.2), JSON.stringify(out['no-preference']));
  L.summary(h);
};
