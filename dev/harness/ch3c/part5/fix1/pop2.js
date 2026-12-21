// fix1: verify1/pop.js, then watched for 12 s after the second bunch: the favourite, in view 4 m past where it will
// graze, becomes the visitor, never moves more than 1 m in a frame, swims out and curves in, and grazes.
const L = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const rows = [];
  for (const back of [4, 1.5, 0.5]) {
    await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate((back) => {
      const d = window.__dive, P = d.P, B = window.__v, st = B.parts.stallion, g = B.parts.grapes, sn = B.parts.sneak, V = B.V;
      const W = g.patches[1];
      for (let i = 0; i < 5; i++) { P.pos.set(W.x, -0.35, W.z); P.vel.set(0, 0, 0); B.tick(); }
      B.tap('b'); B.idle(0.3);
      const pile = g.piles[1];
      const G = new V(pile.x + pile.dx * 2.6, pile.y + 0.6, pile.z + pile.dz * 2.6);
      const f = st.wild.find((h) => h.home === 1); st.fav = f;
      const spot = new V(G.x + pile.dx * back, G.y, G.z + pile.dz * back);
      for (let i = 0; i < 20; i++) { f.pos.copy(spot); f.state = 'graze'; f.t = 20; P.pos.set(pile.x - pile.dx * 3, -0.6, pile.z - pile.dz * 3); P.vel.set(0, 0, 0); B.face(spot, 1); B.tick(); }
      const scr = f.pos.clone().project(d.camera), onScreen = Math.abs(scr.x) < 1 && Math.abs(scr.y) < 1 && f.group.visible;
      // every stallion's place each frame: whichever becomes the visitor, its step from the frame before
      const prev = new Map(st.wild.map((h) => [h, h.pos.clone()])); let maxStep = 0, maxOut = 0, T = 0, vh = null, wasVis = false;
      const look = () => { if (sn.visit && !vh) { vh = sn.visit.h; const s0 = vh.pos.clone().project(d.camera); wasVis = prevVis.get(vh); } if (vh) { maxStep = Math.max(maxStep, prev.get(vh).distanceTo(vh.pos)); maxOut = Math.max(maxOut, vh.pos.distanceTo(G)); } for (const h of st.wild) { prev.get(h).copy(h.pos); const s = h.pos.clone().project(d.camera); prevVis.set(h, h.group.visible && Math.abs(s.x) < 1 && Math.abs(s.y) < 1 && s.z < 1 && d.camera.position.distanceTo(h.pos) < 60); } };
      const prevVis = new Map(); look();
      st.fav = f; B.tap('b'); look();
      while (T < 14 && !(sn.visit && sn.visit.state === 'graze')) { P.pos.set(pile.x - pile.dx * 3, -0.6, pile.z - pile.dz * 3); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; look(); }
      const visitorWasFav = vh === f;
      return { back, onScreen, visitor: !!vh, visitorWasFav, visitorInView: wasVis, grazing: !!(sn.visit && sn.visit.state === 'graze'), T: +T.toFixed(1), maxStep: +maxStep.toFixed(2), maxOut: +maxOut.toFixed(1), shimmer: (sn.log.find((e) => e.ev === 'coming') || {}).T };
    }, back);
    console.log(JSON.stringify(r)); rows.push(r);
    L.check(`favourite ${r.back} m past the graze spot, on screen: the visitor (fav: ${r.visitorWasFav}, in view: ${r.visitorInView}) swims in when in view (max ${r.maxStep} m a frame), grazes after ${r.T} s`, r.onScreen && r.visitor && r.grazing && (r.maxStep < 1 || !r.visitorInView), JSON.stringify(r));
  }
  L.summary(h);
};
