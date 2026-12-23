// The favourite is close by, in view, when the second bunch goes down. Does it swim in, or vanish and reappear far off?
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__v, st = B.parts.stallion, g = B.parts.grapes, sn = B.parts.sneak, V = B.V;
    const W = g.patches[1];
    for (let i = 0; i < 5; i++) { P.pos.set(W.x, -0.35, W.z); P.vel.set(0, 0, 0); B.tick(); }
    B.tap('b'); B.idle(0.3);
    const pile = g.piles[1];
    const G = new V(pile.x + pile.dx * 2.6, pile.y + 0.6, pile.z + pile.dz * 2.6);
    const f = st.wild.find((h) => h.home === 1); st.fav = f;
    // it is grazing 4 m out past where it would graze; we watch it from the weed, 9 m off
    const spot = new V(G.x + pile.dx * 4, G.y, G.z + pile.dz * 4);
    for (let i = 0; i < 20; i++) { f.pos.copy(spot); f.state = 'graze'; f.t = 20; P.pos.set(pile.x - pile.dx * 3, -0.6, pile.z - pile.dz * 3); P.vel.set(0, 0, 0); B.face(spot, 1); B.tick(); }
    const before = f.pos.clone(), scr = f.pos.clone().project(d.camera), vis = f.group.visible;
    B.tap('b');   // the second bunch: a pile
    const after = f.pos.clone();
    return { onScreenBefore: Math.abs(scr.x) < 1 && Math.abs(scr.y) < 1 && vis, jump: +before.distanceTo(after).toFixed(1), visitor: sn.visit && sn.visit.h === f, visibleAfter: f.group.visible };
  });
  console.log(JSON.stringify(r));
  L.check('the favourite, in view 4 m from where it will graze, swims in (no jump of more than 1 m in a frame)', !(r.onScreenBefore && r.jump > 1), JSON.stringify(r));
  L.summary(h);
};
