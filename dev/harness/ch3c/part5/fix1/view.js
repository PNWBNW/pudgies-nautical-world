// What a hidden player actually sees: hidden in the weed (surface band, and 1.5 m down), the view turned onto the
// grazing stallion's head (as the right thumb would), at 6 m and at the edge of reach; plus how much of it is on screen
// (its head projected inside the view, and whether the penguin or the weed is in front: a depth read at its eye).
const L = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), sfx = mobile ? '-m' : '';
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const out = [];
  for (const pi of [0, 1, 2]) {
    await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    await page.evaluate((pi) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, V = B.V;
      B.seedRand(pi + 1); const Wp = g.patches[pi];
      for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
      for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.3); }
      const pile = g.piles[pi]; window.__pile = pile;
      let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.set(pile.x - pile.dx * 6, -0.35, pile.z - pile.dz * 6); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
    }, pi);
    for (const [tag, back, y] of (process.env.EDGE ? [['edge-top', 0, -0.35], ['edge-1.2', 0, -1.2]] : [['6m-top', 6, -0.35], ['reach-top', 3.6, -0.35], ['reach-1.5', 3.6, -1.5]])) {
      const r = await page.evaluate(([back, y]) => {
        const d = window.__dive, P = d.P, B = window.__v, sn = B.parts.sneak, V = B.V, pile = window.__pile, w = d.world;
        const hb = sn.visit.h, eye = hb.s.mouthAnchor.getWorldPosition(new V());
        // the densest spot at `back` m from the lips, on the weed side
        let best = null, bd = -1;
        if (back === 0) { let bb = 99; for (let gx = -6; gx <= 6; gx += 0.25) for (let gz = -6; gz <= 6; gz += 0.25) { const x = eye.x + gx, z = eye.z + gz; if (w.weedDensity(x, z) < 0.5) continue; const pt = new V(x, y, z), q = sn.bodyDist(hb, pt); if (q < bb) { bb = q; best = pt; bd = w.weedDensity(x, z); } } }
        else for (let a = -1.2; a <= 1.2; a += 0.1) { const dir = Math.atan2(-pile.dx, -pile.dz) + a, x = eye.x + Math.sin(dir) * back, z = eye.z + Math.cos(dir) * back, dd = w.weedDensity(x, z); if (dd > bd) { bd = dd; best = new V(x, y, z); } }
        for (let i = 0; i < 45; i++) { P.pos.copy(best); P.vel.set(0, 0, 0); P.air = 30; B.face(hb.pos.clone().add(new V(0, 0.8, 0)), 1); B.tick(); }
        const cam = d.camera; const head = hb.pos.clone().add(new V(0, 0.8, 0)).project(cam);
        return { hidden: sn.isHidden(P), dens: +bd.toFixed(2), bodyD: +sn.bodyDist(hb, P.pos).toFixed(2), onScreen: Math.abs(head.x) < 1 && Math.abs(head.y) < 1, sx: +head.x.toFixed(2), sy: +head.y.toFixed(2), ring: !document.getElementById('lock').classList.contains('hidden'), name: document.getElementById('lockname').textContent, camToHead: +cam.position.distanceTo(hb.pos).toFixed(1), ghost: sn.look(P).ghost, rs: sn.ringSeen, lockHidden: document.getElementById('lock').classList.contains('hidden'), arrow: !document.getElementById('arrow')?.classList.contains('hidden') };
      }, [back, y]);
      await page.screenshot({ path: `${__dirname}/shots/view-${'ABC'[pi]}-${tag}${sfx}.png` });
      out.push({ pi, tag, ...r });
      console.log(JSON.stringify({ pi, tag, ...r }));
    }
  }
  L.summary(h);
};
