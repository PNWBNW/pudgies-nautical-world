// verify1/calm.js: prefers-reduced-motion: the glows don't breathe, the kelp/strand don't sway, the carried piece is still;
// the job still works. Compares two frames 1 s apart.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const c = window.__ch3, m = c.parts.mend, M = m.meshes, B = window.__b, P = window.__dive.P, cr = c.C.L.corrals.find((k) => k.id === 3);
    for (let k = 0; k < 60; k++) { P.pos.set(cr.x - 10, -0.6, cr.z); P.vel.set(0, 0, 0); B.tick(); }
    m.pickNow(0); for (let k = 0; k < 90; k++) { P.pos.set(cr.x - 10, -0.6, cr.z); P.vel.set(0, 0, 0); B.tick(); }
    const snap = () => { const a = new window.__dive.camera.matrix.constructor(); M.loose.getMatrixAt(0, a); return { op: +M.glow.material.opacity.toFixed(4), kelp: [M.kelp.rotation.x, M.kelp.rotation.z].map((x) => +x.toFixed(4)), strand: [M.strand.rotation.x, M.strand.rotation.z].map((x) => +x.toFixed(4)), piece: a.elements.map((x) => +x.toFixed(4)).join() }; };
    const s1 = snap(); for (let k = 0; k < 17; k++) { P.pos.set(cr.x - 10, -0.6, cr.z); P.vel.set(0, 0, 0); B.tick(); } const s2 = snap();
    return { calm: c.C.calm(), s1, s2 };
  });
  console.log(JSON.stringify(r));
  check('calm() true', r.calm);
  check('glow does not breathe', r.s1.op === r.s2.op, r.s1.op + ' ' + r.s2.op);
  check('kelp and strand still', r.s1.kelp.join() === r.s2.kelp.join() && r.s1.strand.join() === r.s2.strand.join());
  check('carried piece still', r.s1.piece === r.s2.piece);
  const css = await page.evaluate(() => getComputedStyle(document.querySelector('#ch3-mend-pips svg')).animationName);
  check('pip pop animation off', css === 'none', css);
  const ok = await page.evaluate(() => { const m = window.__ch3.parts.mend; m.plantNow(); window.__ch3.parts.story.hide(); for (let i = 1; i < 5; i++) { m.pickNow(); m.plantNow(); window.__ch3.parts.story.hide(); } m.strandNow(); m.giveNow(); for (let i = 0; i < 90; i++) window.__b.tick(); return window.__ch3.ch3.s.step; });
  check('the job works the same', ok === 'derby', ok);
  L.summary(h);
};
