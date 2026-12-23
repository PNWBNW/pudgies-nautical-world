// Pictures to judge by eye: the herd, a flat (ripe, picked, young), grazing from the weed, alarmed, bolting, on its
// back, the creep pose, the shimmer, the HUD (pip, DROP, lock ring with the coat's name). Reduced motion too (REDUCED=1).
const L = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), sfx = (mobile ? '-m' : '') + (process.env.REDUCED ? '-rm' : '');
  if (process.env.REDUCED) await page.emulateMedia({ reducedMotion: 'reduce' });
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const shot = (n) => page.screenshot({ path: `${__dirname}/shots/${n}${sfx}.png` });
  const ev = (f, a) => page.evaluate(f, a);
  // 1. the herd: band B, from 11 m, level, looking at the nearest
  await ev(() => {
    const d = window.__dive, P = d.P, B = window.__v, st = B.parts.stallion, V = B.V;
    B.parts.stallion.reroll(4242);
    const hm = st.homes[1];
    st.wild.forEach((h, i) => { h.pos.set(hm.x + (i - 3) * 3.2, -2.2 + (i % 3) * 0.4, hm.z + (i % 2) * 2.5); h.yaw = 1.2 + i * 0.7; h.state = 'graze'; h.t = 30; });
    for (let i = 0; i < 40; i++) { P.pos.set(hm.x, -2, hm.z - 11); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = -0.05; P.air = 30; B.tick(); }
  });
  await shot('herd');
  await ev(() => { const d = window.__dive, P = d.P, B = window.__v, st = B.parts.stallion, hm = st.homes[1]; const h = st.wild[3]; for (let i = 0; i < 30; i++) { P.pos.set(h.pos.x - 1, h.pos.y + 0.3, h.pos.z - 5.2); P.vel.set(0, 0, 0); P.yaw = 0.15; P.pitch = -0.05; B.tick(); } });
  await shot('stallion-close');
  // 2. the flat: pick one, look at ripe, pale and young
  await ev(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, V = B.V;
    const fl = g.clusters.filter((c) => c.flat === 1), c = fl.find((c) => c.ripe);
    for (let i = 0; i < 6; i++) { P.pos.set(c.x, c.y + 0.3, c.z); B.tick(); }
    const mx = fl.reduce((a, c) => a + c.x, 0) / fl.length, mz = fl.reduce((a, c) => a + c.z, 0) / fl.length;
    for (let i = 0; i < 30; i++) { P.pos.set(mx, -0.6, mz - 9); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = -0.45; B.tick(); }
  });
  await shot('flat');
  // 3. drop at weed B, hide, it grazes; look at it from the weed
  const info = await ev(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V;
    const Wp = g.patches[1];
    for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
    B.tap('b'); B.idle(0.3); B.tap('b'); B.idle(0.3); B.tap('b'); B.idle(0.3);
    const pile = g.piles[1];
    const hide = new V(pile.x - pile.dx * 5.5, -0.9, pile.z - pile.dz * 5.5);
    let T = 0, shim = false; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.copy(hide); P.vel.set(0, 0, 0); B.face(pile, 1); P.air = 30; B.tick(); T += 1 / 30; if (!shim && sn.visit) shim = true; }
    return { pile: [pile.x, pile.y, pile.z], dx: pile.dx, dz: pile.dz, hidden: sn.isHidden(P), d: sn.bodyDist(sn.visit.h, P.pos) };
  });
  await shot('graze-from-weed');
  // creep in to the ring
  await ev(() => {
    const d = window.__dive, P = d.P, B = window.__v, sn = B.parts.sneak, V = B.V; B.on = true; B.my = 0.45; let T = 0;
    while (sn.visit && !sn.visit.inReach && T < 20) { const lp = sn.visit.h.s.mouthAnchor.getWorldPosition(new V()); B.face(new V(lp.x, Math.max(lp.y, -1.4), lp.z), 0.2); B.tick(); T += 1 / 30; }
    B.my = 0; B.tick(); B.on = false;
  });
  await shot('ring');
  // the creep pose, from the side (the camera behind: just look at the penguin)
  // 4. alarmed (held at 0.7) and 5. bolting
  await ev(() => { const B = window.__v, sn = B.parts.sneak, P = window.__dive.P; for (let i = 0; i < 20; i++) { sn.visit.alarm = 0.75; P.vel.set(0, 0, 0); B.tick(); } });
  await shot('alarmed');
  await ev(() => { const B = window.__v, sn = B.parts.sneak; sn.visit.alarm = 1; for (let i = 0; i < 12; i++) { sn.visit.alarm = 1; B.tick(); } });
  await shot('bolting');
  // 6. on its back: next one, from close
  await ev(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, V = B.V;
    let T = 0; while (sn.visit && T < 6) { B.tick(); T += 1 / 30; }
    sn.TUNE.RETRY = 0.5; const pile = g.piles[1]; const hide = new V(pile.x - pile.dx * 2.2, -1.2, pile.z - pile.dz * 2.2);
    T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.copy(hide); P.vel.set(0, 0, 0); B.face(pile, 1); P.air = 30; B.tick(); T += 1 / 30; }
    B.tap('a'); for (let i = 0; i < 24; i++) B.tick();
  });
  await shot('onback');
  // the shimmer: a fresh visit, a second after the start
  await ev(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, V = B.V;
    let T = 0; while (sn.visit && T < 6) { B.tick(); T += 1 / 30; }
    T = 0; while (!sn.visit && T < 30) { B.tick(); T += 1 / 30; }
    if (sn.visit) { const s = sn.visit.S; for (let i = 0; i < 4; i++) { P.pos.set(s.x - 6, -0.8, s.z - 6); P.vel.set(0, 0, 0); B.face(s, 1); B.tick(); } }
  });
  await shot('shimmer');
  console.log(JSON.stringify(info));
  L.summary(h);
};
