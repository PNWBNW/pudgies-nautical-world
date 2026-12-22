// part 7b (3): from the hiding place, the visiting stallion's ghost (what shows through the weed) is tinted toward its
// coat, so a child sees it is the one they picked. For three patches (three coats): (a) the ghost material's colour is
// nearer the coat's body colour than white; (b) on screen: the ghost's pixels (the picture with it on, against the same
// picture with it off, the game held still) give the ghost's own colour (unmixing its 50% blend), and that colour is
// nearer the coat than white, and nearer the coat than the old pale ghost's was (the same view with the old colour).
const L = require('./lib.js');
const V5 = require('../part5/verify1/vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  for (const pi of [0, 1, 2]) {
    await V5.gotoWV(page, h, V5.seedV('catch', { grapes: 3, talked: ['hello', 'hattie', 'dusty', 'tip-creep'] }));
    await V5.dive(page, 'snorkel');
    await V5.setup(page);
    const r = await page.evaluate((pi) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V;
      B.seedRand(11 + pi); B.parts.stallion.reroll(700 + pi * 5);
      const Wp = g.patches[pi];
      for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
      for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.3); }
      const pile = g.piles[pi]; if (!pile) return { err: 'no pile' };
      let H = null, best = -1;
      for (let a = 0; a < 36; a++) { const x = pile.x + Math.cos(a / 36 * 6.283) * 7, z = pile.z + Math.sin(a / 36 * 6.283) * 7, dd = w.weedDensity(x, z); if (dd > best) { best = dd; H = new V(x, -0.35, z); } }
      B.go(H, 0.5, 0.5, 12, 0.4);
      let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.copy(H); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
      if (!(sn.visit && sn.visit.state === 'graze')) return { err: 'no graze' };
      const hb = sn.visit.h;
      for (let i = 0; i < 45; i++) { P.pos.copy(H); P.vel.set(0, 0, 0); P.air = 30; B.face(hb.pos, 0.3); B.tick(); }
      const gh = d.scene.getObjectByName('ch3-stallion-ghost');
      d.G.paused = true;
      const col = gh.material.color.clone().convertLinearToSRGB(), coat = { r: 0, g: 0, b: 0 };
      return { coat: hb.coat, ghost: [col.r, col.g, col.b].map((v) => Math.round(v * 255)), k: sn.look(P).ghost, hidden: sn.isHidden(P), d: +sn.bodyDist(hb, P.pos).toFixed(1), opacity: +gh.material.opacity.toFixed(2) };
    }, pi);
    if (r.err) { L.check(`patch ${'ABC'[pi]}: set up`, false, r.err); continue; }
    const body = await page.evaluate((coat) => import('./js/stallion.js').then((m) => { const c = m.COATS[coat].body; return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }), r.coat);
    await L.freeze(page);
    const A = await L.canvasShot(page);
    await page.evaluate(() => { window.__dive.scene.getObjectByName('ch3-stallion-ghost').visible = false; });
    const Bs = await L.canvasShot(page);
    await page.evaluate(() => { const g = window.__dive.scene.getObjectByName('ch3-stallion-ghost'); g.visible = true; window.__keepC = g.material.color.clone(); g.material.color.setHex(0xe8fff4); });
    const Cs = await L.canvasShot(page);
    await page.evaluate(() => { const g = window.__dive.scene.getObjectByName('ch3-stallion-ghost'); g.material.color.copy(window.__keepC); window.__keepO = g.material.opacity; g.material.opacity = 1; });
    const Ds = await L.canvasShot(page);   // (opaque: where the ghost draws, for the mask)
    await page.evaluate(() => { const g = window.__dive.scene.getObjectByName('ch3-stallion-ghost'); g.material.opacity = window.__keepO; });
    await L.redraw(page);
    const shotA = await page.screenshot();
    await L.thaw(page);
    require('fs').writeFileSync(`${__dirname}/shots/ghost-${'ABC'[pi]}${mobile ? '-m' : ''}.png`, shotA);
    require('fs').writeFileSync(`${__dirname}/shots/ghost-${'ABC'[pi]}-oldpale${mobile ? '-m' : ''}.png`, Cs);
    const M = await L.masked(page, Ds, Bs, 20, [A, Bs, Cs, Ds]);
    const [mA, mB, mC, mD] = M.means;
    // the ghost's own colour: composite = a*ghost + (1 - a)*behind (sRGB, as the screen blends)
    const a = r.opacity, un = (m, b) => m.map((v, i) => Math.max(0, Math.min(255, (v - (1 - a) * b[i]) / a)));
    const gA = un(mA, mB), gC = un(mC, mB);
    const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), W = [255, 255, 255];
    const info = { coat: r.coat, body, ghostMat: r.ghost, px: M.n, opaque: mD, onScreen: gA.map(Math.round), oldOnScreen: gC.map(Math.round), composite: mA, behind: mB, hidden: r.hidden, d: r.d, k: r.k };
    console.log(JSON.stringify(info));
    const tag = `patch ${'ABC'[pi]} (${r.coat})`;
    L.check(`${tag}: hidden ${r.d} m off, the ghost is on (${r.k}) and draws (${M.n} px)`, r.hidden && r.k > 0.9 && M.n > 150);
    L.check(`${tag}: the ghost material is nearer its coat than white (${dist(r.ghost, body).toFixed(0)} vs ${dist(r.ghost, W).toFixed(0)})`, dist(r.ghost, body) < dist(r.ghost, W));
    L.check(`${tag}: on screen, the ghost's colour ${JSON.stringify(info.onScreen)} is nearer the coat ${JSON.stringify(body)} than white (${dist(gA, body).toFixed(0)} vs ${dist(gA, W).toFixed(0)})`, dist(gA, body) < dist(gA, W));
    L.check(`${tag}: and nearer it than the old pale ghost was (${dist(gA, body).toFixed(0)} vs ${dist(gC, body).toFixed(0)})`, dist(gA, body) < dist(gC, body) - 20);
  }
  L.summary(h);
};
