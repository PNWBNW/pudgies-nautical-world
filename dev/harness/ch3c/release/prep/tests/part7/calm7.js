// calm: under prefers-reduced-motion mending day keeps still: the glowing spots don't breathe, the kelp and the strand
// don't sway, the carried piece doesn't wobble (and they all do without it). The jobs work the same.
// node harness.js ch3c/part7/calm7.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const res = {};
  for (const mode of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion: mode });
    await L.gotoWV(page, h, L.seed7());
    await L.dive(page, 'snorkel');
    await L.setup(page);
    res[mode] = await page.evaluate(() => {
      const c = window.__ch3, m = c.parts.mend, M = m.meshes, P = window.__dive.P, B = window.__b, cr = c.C.L.corrals.find((k) => k.id === 3);
      const span = (f) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 90; i++) { P.pos.set(cr.x - 10, -1, cr.z); P.vel.set(0, 0, 0); B.tick(); const v = f(); lo = Math.min(lo, v); hi = Math.max(hi, v); } return +(hi - lo).toFixed(4); };
      m.pickNow(0); for (let i = 0; i < 90; i++) { P.pos.set(cr.x - 10, -1, cr.z); P.vel.set(0, 0, 0); B.tick(); }   // (the glow brightens with a piece: a fade, then steady)
      const o = { calm: c.C.calm(), glow: span(() => M.glow.material.opacity), kelp: span(() => M.kelp.rotation.x + M.kelp.rotation.z), strand: span(() => M.strand.rotation.x + M.strand.rotation.z) };
      const ma = new (window.__dive.camera.matrix.constructor)();
      o.piece = span(() => { M.loose.getMatrixAt(0, ma); return ma.elements[0] + ma.elements[1] + ma.elements[4]; });
      m.plantNow(0); o.mended = c.ch3.s.mended;
      return o;
    });
    console.log(mode, JSON.stringify(res[mode]));
  }
  const a = res['no-preference'], b = res.reduce;
  L.check('without reduced motion: the spots breathe, the kelp sways, the piece wobbles', !a.calm && a.glow > 0.01 && a.kelp > 0.005 && a.piece > 0.005, JSON.stringify(a));
  L.check('reduced motion: all still', b.calm && b.glow < 1e-3 && b.kelp < 1e-4 && b.strand < 1e-4 && b.piece < 1e-3, JSON.stringify(b));
  L.check('reduced motion: the job works the same', b.mended === 1 && a.mended === 1);
  L.summary(h);
};
