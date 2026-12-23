// How often does a stallion sent to another band (after a slide-off) get stuck on a rock on its straight way there?
// Only the herd is stepped, 180 s each; the diver is far away. Starts: 2.5-14 m round each band's middle, and round each weed patch.
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part6/verify2/vlib.js');
module.exports = async (page, h) => {
  await L.boot(page, h, L.seed6('catch', { trust: 0 }));
  const r = await L.ev(page, () => {
    const d = window.__dive, c = window.__ch3, C = c.C, st = c.parts.stallion; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const far = { pos: new d.P.pos.constructor(9999, 0, 9999), vel: new d.P.pos.constructor() }, out = [], by = {};
    const jobs = []; for (let a = 0; a < st.homes.length; a++) for (let b = 0; b < st.homes.length; b++) if (a !== b) for (let k = 0; k < 60; k++) { const t = R() * 6.283, q = 2.5 + R() * 11.5; jobs.push([a, b, st.homes[a].x + Math.cos(t) * q, st.homes[a].z + Math.sin(t) * q]); }
    const n = st.wild.length, all = jobs.length;
    while (jobs.length) {
      const batch = jobs.splice(0, n), t = [];
      batch.forEach(([a, b, x, z], i) => { const w = st.wild[i]; w.owner = null; w.settle = 0; w.pos.set(x, st.midY(x, z, 0.5), z); w.vel.set(0, 0, 0); w.home = a; st.rehome(w, b); t[i] = -1; w.__m = [x, z, 0]; w.__maxStill = 0; });
      for (let T = 0; T < 180; T += 1 / 30) { st.update(1 / 30, far, T, null); batch.forEach((j, i) => { const w = st.wild[i]; if (t[i] >= 0) return; if (!w.rehoming) { t[i] = T; return; } const m = w.__m; if (Math.hypot(w.pos.x - m[0], w.pos.z - m[1]) > 1) w.__m = [w.pos.x, w.pos.z, T]; else w.__maxStill = Math.max(w.__maxStill, T - m[2]); }); }
      batch.forEach((j, i) => { const w = st.wild[i], k = j[0] + '>' + j[1]; const o = (by[k] ??= { n: 0, never: 0, slow: 0, at: {} }); o.n++; if (t[i] < 0) { o.never++; const p = Math.round(w.pos.x / 3) * 3 + ',' + Math.round(w.pos.z / 3) * 3; o.at[p] = (o.at[p] || 0) + 1; } else if (w.__maxStill > 5) o.slow++; });
    }
    return { all, by, homes: st.homes.map((h) => [Math.round(h.x), Math.round(h.z)]) };
  });
  console.log('STUCK', JSON.stringify(r));
};
