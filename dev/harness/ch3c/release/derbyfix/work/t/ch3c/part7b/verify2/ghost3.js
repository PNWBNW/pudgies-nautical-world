// verify2 (exit 3), my own: hidden in the weed by a bait pile, a wild stallion visits; its ghost shows through the
// weed. The frame is held still and drawn four ways: as the game draws it (A), the ghost hidden (N), the ghost painted
// the coat's body colour (Cc) and painted white (Cw). Over the ghost's pixels, A's mean is compared in CIE Lab with Cc's
// and Cw's: it must be nearer the coat (dE to Cc < dE to Cw), for the visitor's own coat and then every coat swapped
// onto it in place (the tint must follow). Screenshots kept for looking.
const V5 = require('../../part5/verify1/vlib.js');
const L = require('../lib.js');
const fs = require('fs');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 1024, height: 576 });
  const sfx = mobile ? '-m' : '';
  const lab = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const [r, g, b] = c.map(f); let X = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, Y = r * 0.2126 + g * 0.7152 + b * 0.0722, Z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883; const t = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116); X = t(X); Y = t(Y); Z = t(Z); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  const dE = (p, q) => { const a = lab(p), b = lab(q); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
  for (const pi of [0, 2]) {
    await V5.gotoWV(page, h, V5.seedV('catch', { grapes: 3, talked: ['hello', 'hattie', 'dusty', 'tip-creep'] }));
    await V5.dive(page, 'snorkel'); await V5.setup(page);
    const s0 = await page.evaluate((pi) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V;
      B.seedRand(71 + pi); B.parts.stallion.reroll(2100 + pi * 11);
      const Wp = g.patches[pi];
      for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
      for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.3); }
      const pile = g.piles[pi]; if (!pile) return { err: 'no pile' };
      let H = null, best = -1;
      for (let a = 0; a < 48; a++) { const x = pile.x + Math.cos(a / 48 * 6.283) * 6, z = pile.z + Math.sin(a / 48 * 6.283) * 6, dd = w.weedDensity(x, z); if (dd > best) { best = dd; H = new V(x, -0.35, z); } }
      B.go(H, 0.5, 0.5, 15, 0.4);
      let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 45) { P.pos.copy(H); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
      if (!(sn.visit && sn.visit.state === 'graze')) return { err: 'no graze in 45 s' };
      const hb = sn.visit.h;
      for (let i = 0; i < 45; i++) { P.pos.copy(H); P.vel.set(0, 0, 0); P.air = 30; B.face(hb.pos, 0.3); B.tick(); }
      window.__H = H;
      return { coat: hb.coat, hidden: sn.isHidden(P), k: sn.look(P).ghost };
    }, pi);
    console.log(JSON.stringify(s0));
    if (s0.err) { L.check(`patch ${pi}: set up`, false, s0.err); continue; }
    L.check(`patch ${pi}: hidden in the weed, the ghost is on (${s0.k})`, s0.hidden && s0.k > 0.9);
    const coats = await page.evaluate(() => import('./js/stallion.js').then((m) => Object.fromEntries(Object.entries(m.COATS).map(([k, v]) => [k, [(v.body >> 16) & 255, (v.body >> 8) & 255, v.body & 255]]))));
    const order = pi === 0 ? [s0.coat, ...Object.keys(coats).filter((c) => c !== s0.coat)] : [s0.coat];
    for (const coat of order) {
      const m = await page.evaluate((coat) => {
        const d = window.__dive, P = d.P, B = window.__v, sn = B.parts.sneak, hb = sn.visit && sn.visit.h;
        if (!hb) return { err: 'visit gone' };
        hb.coat = coat;
        for (let i = 0; i < 4; i++) { P.pos.copy(window.__H); P.vel.set(0, 0, 0); P.air = 30; B.face(hb.pos, 0.3); B.tick(); }
        return { state: sn.visit.state };
      }, coat);
      if (m.err) { L.check(`${coat}: still visiting`, false, m.err); break; }
      await L.freeze(page);
      const gh = 'ch3-stallion-ghost';
      const A = await L.canvasShot(page);
      await page.evaluate((gh) => { window.__dive.scene.getObjectByName(gh).visible = false; }, gh);
      const N = await L.canvasShot(page);
      await page.evaluate(([gh, c]) => { const g = window.__dive.scene.getObjectByName(gh); g.visible = true; window.__kc = g.material.color.clone(); g.material.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, 'srgb'); }, [gh, coats[coat]]);
      const Cc = await L.canvasShot(page);
      await page.evaluate((gh) => { window.__dive.scene.getObjectByName(gh).material.color.setRGB(1, 1, 1, 'srgb'); }, gh);
      const Cw = await L.canvasShot(page);
      await page.evaluate((gh) => { window.__dive.scene.getObjectByName(gh).material.color.copy(window.__kc); }, gh);
      await L.redraw(page);
      if (coat === s0.coat || coat === 'midnight' || coat === 'sunpatch' || coat === 'coral') fs.writeFileSync(`${__dirname}/shots/gh3-p${pi}-${coat}${sfx}.png`, await page.screenshot());
      await L.thaw(page);
      const M = await L.masked(page, A, N, 10, [A, Cc, Cw, N]);
      const [mA, mC, mW, mN] = M.means;
      const ec = dE(mA, mC), ew = dE(mA, mW);
      console.log(JSON.stringify({ pi, coat, body: coats[coat], px: M.n, A: mA, asCoat: mC, asWhite: mW, behind: mN, ec: +ec.toFixed(1), ew: +ew.toFixed(1) }));
      L.check(`patch ${pi} ${coat}${coat === s0.coat ? ' (its own)' : ''}: the ghost draws (${M.n} px)`, M.n > 100);
      L.check(`patch ${pi} ${coat}: on screen nearer a coat-coloured ghost than a white one (dE ${ec.toFixed(1)} vs ${ew.toFixed(1)})`, ec < ew);
    }
  }
  L.summary(h);
};
