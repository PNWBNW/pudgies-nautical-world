// a grazing stallion notices a slow diver looking its way within a second (each of the herd, seated where it lives)
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part10/lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, process.env.EARLY ? L.seedStep('catch', { talked: ['hello', 'hattie', 'dusty'] }) : L.seedDone({}, {})); await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, ST = window.__ch3.parts.stallion, B = window.__b, out = [], P = d.P;
    for (const h of ST.wild) {
      if (h.owner) { out.push([h.coat || h.name, 'owned', String(h.owner).slice(0, 20)]); continue; }
      let best = null;
      for (let k = 0; k < 8 && !best; k++) { const a = k * 0.785, x = h.pos.x + Math.sin(a) * 13, z = h.pos.z + Math.cos(a) * 13; if (d.world.floorDepth(x, z) > 2 && !d.world.solids.isSolid(new B.V(x, -0.6, z), 1) && d.world.edge(x, z) > 2) best = [x, z]; }
      if (!best) { out.push([h.coat, 'nowhere to look from']); continue; }
      const face = (off) => { P.pos.set(best[0], -0.6, best[1]); P.vel.set(0, 0, 0); const dx = h.pos.x - best[0], dz = h.pos.z - best[1]; P.yaw = Math.atan2(dx, dz) + off; P.pitch = Math.atan2(h.pos.y + 0.6, Math.hypot(dx, dz)) * 0.9; };
      for (let i = 0; i < 60; i++) { face(2.6); h.state = 'graze'; h.t = 30; B.tick(); }
      let tl = null; const e0 = h.eating;
      for (let i = 0; i < 45 && tl === null; i++) { face(0); B.tick(); if (h.look) tl = +((i + 1) / 30).toFixed(2); }
      out.push([h.coat, e0, tl, +h.pos.distanceTo(P.pos).toFixed(1), h.state]);
    }
    return out;
  });
  console.log(JSON.stringify(r));
  L.check('every grazing stallion looks up within a second', r.every((q) => q[1] === 'owned' || typeof q[2] === 'number' && q[2] <= 1), JSON.stringify(r)); L.summary(h);
};
