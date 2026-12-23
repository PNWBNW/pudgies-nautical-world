// Fish nits in Waterville. A snorkeller swims from the spawn along the story's way (pier, barn, weed, grape flats, Saddle Key, corrals)
// at a swimmer's pace for MIN minutes. How near do the little shoals come; when are Kite Skippers first in sight (within 30 m, 20 m,
// and on the screen), how much of the time are any in sight, and how often do they go for the fun of it. SEEDS runs.
const S = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(S + 'ch3c/part4/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const N = +(process.env.SEEDS || 4), MIN = +(process.env.MIN || 5), all = [];
  for (let s = 0; s < N; s++) {
    await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page);
    const r = await page.evaluate(([MIN]) => {
      const d = window.__dive, P = d.P, w = d.world, ch = window.__ch3, sh = ch.parts.life?.shoals || d.fish.shoals || d.fish.wv?.shoals || null;
      const way = [[-84, -112], [-76, -98], [-37, -72], [-44, -60], [-76, -58], [-100, -60], [-108, -45], [-126, 20], [-134, 70], [-108, 90], [-70, 110], [-46, 30], [-20, 24], [0, 14], [40, 30], [50, 70], [84, 40], [100, 0], [84, -50], [60, -84], [40, -96], [0, -98]];
      const o = { start: [P.pos.x, P.pos.z].map(Math.round), seen30: null, seen20: null, scr: null, caught: 0, funGangs: 0, funSeen: 0, near: [], shoalMin: {}, tNear5: 0, tNear8: 0, tNear12: 0, t: 0, skipSec: 0, funAt: [], start0: d.fish.fish.filter((f) => f.sp.id === 'skipper' && !f.dead).map((f) => Math.round(Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z))), shoals: !!sh };
      let k = 0; const V = P.pos.constructor, v = new V(); const was = new Map(); const gangT = new Map(); let lastShoal = new Set();
      const dt = 1 / 30; const poll0 = d.input.poll; d.input.poll = (t) => { poll0(t); const st = d.input.state; st.moveY = 0.8; st.moving = true; st.moveX = 0; st.lookX = st.lookY = st.lookDX = st.lookDY = 0; st.lookIdle = 0; }; let px = P.pos.x, pz = P.pos.z; o.dist = 0;
      for (let i = 0; i < MIN * 60 * 30; i++) {
        let g = way[k % way.length], dx = g[0] - P.pos.x, dz = g[1] - P.pos.z; if (Math.hypot(dx, dz) < 5 || (o.stuck = P.vel.length() < 1.5 ? (o.stuck || 0) + 1 : Math.max(0, (o.stuck || 0) - 2)) > 45 || (o.leg = (o.leg || 0) + 1) > 30 * 40) { k++; o.stuck = 0; o.leg = 0; g = way[k % way.length]; dx = g[0] - P.pos.x; dz = g[1] - P.pos.z; }
        P.yaw += Math.atan2(Math.sin(Math.atan2(dx, dz) - P.yaw), Math.cos(Math.atan2(dx, dz) - P.yaw)) * 0.06; const wantY = -1.6 - Math.sin(i / 200) * 0.8; P.pitch = Math.max(-0.5, Math.min(0.5, (wantY - P.pos.y) * 0.4)); P.air = 30;
        d.input.state.moveY = 0.8; d.input.state.moving = true; d.step(dt); o.t += dt; o.dist += Math.hypot(P.pos.x - px, P.pos.z - pz); px = P.pos.x; pz = P.pos.z;
        if (i % 3) continue;
        let any = false; for (const f of d.fish.fish) { if (f.sp.id !== 'skipper' || f.dead) continue; const q = Math.hypot(f.pos.x - P.pos.x, f.pos.y - P.pos.y, f.pos.z - P.pos.z);
          if (q < 30) { o.seen30 ??= +o.t.toFixed(1); } if (q < 20) o.seen20 ??= +o.t.toFixed(1);
          v.copy(f.pos).project(d.camera); const on = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && q < 30; if (on) { any = true; o.scr ??= +o.t.toFixed(1); }
          const st = f.state; if ((st === 'run' || st === 'fly') && f.fun && !was.get(f)) { const gt = gangT.get(f.group); if (gt === undefined || o.t - gt > 4) { o.funGangs++; o.funAt.push(Math.round(o.t)); if (q < 34) o.funSeen++; } gangT.set(f.group, o.t); } was.set(f, (st === 'run' || st === 'fly') && f.fun); }
        if (any) o.skipSec += dt * 3;
        if (sh) { let m = 99; sh.each((x, y, z, sz, seen) => { if (seen === false) return; const q = Math.hypot(x - P.pos.x, y - P.pos.y, z - P.pos.z); if (q < m) m = q; }); if (m < 5) o.tNear5 += dt * 3; if (m < 8) o.tNear8 += dt * 3; if (m < 12) o.tNear12 += dt * 3; o.min = Math.min(o.min ?? 99, m); }
      }
      d.input.poll = poll0; o.dist = Math.round(o.dist); o.k = k; return o; }, [MIN]);
    delete r.near; delete r.shoalMin; for (const q of ['tNear5', 'tNear8', 'tNear12', 'skipSec', 't', 'min']) if (r[q] !== undefined) r[q] = +r[q].toFixed(1); console.log(JSON.stringify(r)); all.push(r);
  }
  const av = (f) => (all.reduce((a, r) => a + (f(r) || 0), 0) / all.length).toFixed(2);
  console.log('mean: first within 30 m', av((r) => r.seen30), 's; on screen', av((r) => r.scr), 's; on screen % of the time', av((r) => 100 * r.skipSec / r.t), '; leaps for fun a minute (near you)', av((r) => r.funSeen / (r.t / 60)), '; a shoal within 5 / 8 / 12 m % of the time', av((r) => 100 * r.tNear5 / r.t), av((r) => 100 * r.tNear8 / r.t), av((r) => 100 * r.tNear12 / r.t));
};
