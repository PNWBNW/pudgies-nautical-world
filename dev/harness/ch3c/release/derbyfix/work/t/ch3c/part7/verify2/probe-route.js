const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, C = c.C, wb = C.L.wetBarn;
    for (let i = 0; i < 20; i++) { P.pos.copy(p.care.jobPoint); P.vel.set(0, 0, 0); B.tick(); }
    c.parts.story.hide?.();
    B.swim(new V(wb.door.x + 3, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    const out = { start: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), wb: { door: wb.door, x: wb.x, z: wb.z }, pieces: m.pieces.map((q) => [q.x, q.z].map((v) => +v.toFixed(1))), track: [] };
    let bi = -1, bd = 1e9; m.pieces.forEach((q, i) => { const dd = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (dd < bd) { bd = dd; bi = i; } });
    out.bi = bi; const q = m.pieces[bi];
    B.bot = true; B.thr = 1;
    for (let T = 0; T < 60; T += 1 / 30) { const dd = B.aim(new V(q.x, -0.55, q.z), 0.35); if (dd < 1.6) break; B.tick(); if (Math.round(T * 30) % 90 === 0) out.track.push([P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1))); }
    B.bot = false; B.thr = 0;
    out.end = [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1));
    return out;
  });
  console.log(JSON.stringify(r));
};
