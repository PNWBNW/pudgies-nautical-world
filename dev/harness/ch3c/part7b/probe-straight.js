// probe: from outside the Wet Barn door at the surface, steer straight (yaw only) at corral #3 with full stick
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, V = B.V, C = c.C, wb = C.L.wetBarn, cr = C.L.corrals.find((k) => k.id === 3);
    for (let i = 0; i < 20; i++) { P.pos.copy(p.care.jobPoint); P.vel.set(0, 0, 0); B.tick(); }
    p.story.hide?.();
    B.swim(new V(wb.door.x + 3, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    const out = { start: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), track: [] };
    B.bot = true; B.thr = 1;
    let T = 0;
    for (; T < 90; T += 1 / 30) { const yw = Math.atan2(cr.x - P.pos.x, cr.z - P.pos.z); P.yaw += Math.atan2(Math.sin(yw - P.yaw), Math.cos(yw - P.yaw)) * 0.35; P.pitch *= 0.8; if (Math.hypot(cr.x - P.pos.x, cr.z - P.pos.z) < cr.r + 2) break; B.tick(); if (Math.round(T * 30) % 60 === 0) out.track.push([P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1))); }
    B.bot = false; B.thr = 0; out.T = +T.toFixed(1);
    out.end = [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1));
    return out;
  });
  console.log(JSON.stringify(r));
};
