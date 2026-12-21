// The herd: 7 different coats; a fast penguin makes the near ones dart, then they settle (wander/graze again within
// 8 s, still near their band's home); looked at slowly from 15 m, one looks back and becomes the favourite (toast with its
// coat), and the favourite is the one that comes to a pile at a different patch. Across 3 loads the coats differ.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const coatsSeen = [];
  for (let load = 0; load < 3; load++) {
    await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate(() => {
      const d = window.__dive, P = d.P, B = window.__v, st = B.parts.stallion, g = B.parts.grapes, sn = B.parts.sneak, V = B.V;
      const out = { coats: st.wild.map((h) => h.coat) };
      // a fast pass through band 1
      const band = st.wild.filter((h) => h.home === 1), hm = st.homes[1];
      const c = band[0].pos.clone();
      P.pos.set(c.x - 14, c.y, c.z); B.go(new V(c.x + 14, c.y, c.z), 1, 1, 6, 1);
      out.darted = band.filter((h) => h.state === 'dart' || h.spooked || h.state === 'shy').length;
      P.pos.set(hm.x + 60, -0.35, hm.z + 60); B.idle(8);
      out.settled = band.every((h) => h.state === 'wander' || h.state === 'graze');
      out.nearHome = Math.max(...band.map((h) => Math.hypot(h.pos.x - hm.x, h.pos.z - hm.z))).toFixed(1);
      // a favourite: look slowly at a stallion of band 2 from 15 m, in open water
      const f = st.wild.find((h) => h.home === 2);
      for (let i = 0; i < 60; i++) { P.pos.set(f.pos.x - 15, f.pos.y, f.pos.z); P.vel.set(0, 0, 0); B.face(f.pos, 1); B.tick(); }
      out.fav = st.fav && st.fav.coat; out.favWas = f.coat; out.toast = document.getElementById('toasts').textContent.slice(-50);
      out.lookedBack = !!f.look;
      // a pile at patch 0 (another band's patch): the favourite comes
      const W = g.patches[0]; for (let i = 0; i < 5; i++) { P.pos.set(W.x, -0.35, W.z); P.vel.set(0, 0, 0); B.tick(); }
      B.tap('b'); B.idle(0.3); B.tap('b'); B.idle(0.3);
      let T = 0; while (!sn.visit && T < 20) { B.idle(1 / 30); T += 1 / 30; }
      out.visitor = sn.visit && sn.visit.h.coat;
      return out;
    });
    console.log(JSON.stringify(r));
    coatsSeen.push(r.coats.join());
    L.check(`load ${load}: 7 different coats`, new Set(r.coats).size === 7, r.coats.join());
    L.check(`load ${load}: a fast pass makes the band dart, then they settle near home`, r.darted >= 1 && r.settled && +r.nearHome < 30, JSON.stringify(r));
    L.check(`load ${load}: looked at from 15 m, it looks back, is the favourite, the toast names its coat`, r.fav === r.favWas && r.lookedBack !== undefined && r.toast.includes('tide stallion'), r.toast);
    L.check(`load ${load}: the favourite comes to a pile at another band's patch`, r.visitor === r.favWas, `${r.visitor} vs ${r.favWas}`);
  }
  L.check('each load rolls a new herd', new Set(coatsSeen).size === 3);
  L.summary(h);
};
