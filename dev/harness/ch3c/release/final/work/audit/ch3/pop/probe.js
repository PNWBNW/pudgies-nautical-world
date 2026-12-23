const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello','hattie','dusty','tip-tame'] }, L.STAL('Clover','coral',0.4)));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const o = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, C = c.C;
    for (let i = 0; i < 10; i++) B.tick();
    const cr = C.L.corrals.find((k) => k.id === 3);
    const o = { spawn: P.pos.toArray().map((v) => +v.toFixed(1)), cr, barn: C.L.wetBarn, key: C.L.saddleKey, gaps: m.gaps.map((g) => [g.x, g.y, g.z].map((v) => +v.toFixed(1))), pieces: m.pieces.map((g) => [g.x, g.y, g.z].map((v) => +v.toFixed(1))), strand: m.strandAt, kelp: m.kelpAt, gate: m.gate, jp: p.care.jobPoint, ride: { mode: p.ride?.R?.()?.mode } };
    o.step0 = c.ch3.s.step;
    o.folk = Object.fromEntries(Object.keys(p.cowboys.folk).map((id) => { const w = p.cowboys.where(id); return [id, w ? [w.x, w.y, w.z].map((v) => +v.toFixed(1)) : null]; }));
    return o;
  });
  console.log(JSON.stringify(o, null, 0));
  L.summary(h);
};
