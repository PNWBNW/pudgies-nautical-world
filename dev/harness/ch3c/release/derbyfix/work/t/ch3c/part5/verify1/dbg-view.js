const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  console.log(JSON.stringify(await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, V = B.V, w = d.world; const Wp = g.patches[0];
    for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
    for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.3); }
    const pile = g.piles[0];
    let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.set(pile.x - pile.dx * 12, -0.35, pile.z - pile.dz * 12); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
    const hb = sn.visit.h, eye = hb.s.mouthAnchor.getWorldPosition(new V());
    const prof = []; for (let s = -8; s <= 6; s += 1) prof.push(+w.weedDensity(pile.x + pile.dx * s, pile.z + pile.dz * s).toFixed(2));
    const v = sn.visit; return { G: [v.G.x, v.G.y, v.G.z], S: [v.S.x, v.S.z], E: [v.E.x, v.E.z], t: v.t, T: v.T, owner: hb.owner, log: sn.log, Wp: [Wp.x, Wp.z], pile: [pile.x, pile.y, pile.z, pile.dx, pile.dz], h: [hb.pos.x, hb.pos.y, hb.pos.z], eye: [eye.x, eye.y, eye.z], prof, vis: hb.group.visible };
  })));
};
