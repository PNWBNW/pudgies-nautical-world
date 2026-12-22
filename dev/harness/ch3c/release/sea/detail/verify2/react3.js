// A diver who swims (the bot's thumb, no teleporting once started) up to each kind: what changes on its instance matrices /
// attributes as the card gets them, against the same creature with nobody near. And: swimming straight through props, base speed kept.
const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, l = window.__ch3.parts.life, K = l.kinds, out = {};
    const place = (x, y, z) => { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 30; };
    // what the card is given for the instance nearest (x,z)
    const drawn = (kd, o) => { const m = kd.mesh, a = m.instanceMatrix.array, k = kd.k.array; let b = null, bd = 0.6; for (let i = 0; i < m.count; i++) { const q = Math.hypot(a[i * 16 + 12] - o.x, a[i * 16 + 14] - o.z); if (q < bd) { bd = q; b = { pose: k[i * 3], x: a[i * 16 + 12], y: a[i * 16 + 13], z: a[i * 16 + 14] }; } } return b; };
    const S = d.world.solids.withRocks, open = (o) => { for (let a = 0; a < 8; a++) { const x = o.x + Math.cos(a * 0.785) * 7, z = o.z + Math.sin(a * 0.785) * 7; if (o.y > -2.2) continue; let ok = true; for (let u = 0; u < 1; u += 0.12) if (S.dist(o.x + (x - o.x) * u, o.y + 1, o.z + (z - o.z) * u) < 0.8) ok = false; if (ok) return [x, z]; } return null; };
    for (const n of ['eels', 'worms', 'clams', 'crabs']) {
      const got = { tried: 0, reacted: 0, back: 0, eg: null };
      for (const o of K[n].list.filter((q) => !q.shore && open(q)).filter((_, i, a) => i % Math.ceil(a.length / 12) === 0)) {
        const s = open(o), y = o.y + 0.9, home = { x: o.x, y, z: o.z }; place(s[0], y, s[1]); B.aim(home, 1); B.wait(1.5); const a = drawn(K[n], o); if (!a) continue; const x0 = o.x, z0 = o.z; got.tried++;
        let far = 0, low = 1, t = 0; const b0 = l.log[n]; B.bot = true; B.thr = 0.7; while (t < 9) { B.aim(home, 0.35); B.tick(); t += 1 / 30; const q = drawn(K[n], o); if (q) low = Math.min(low, q.pose); far = Math.max(far, Math.hypot(o.x - x0, o.z - z0)); if (Math.hypot(P.pos.x - home.x, P.pos.z - home.z) < 0.7) break; } B.bot = false; B.wait(0.7); { const q = drawn(K[n], o); if (q) low = Math.min(low, q.pose); far = Math.max(far, Math.hypot(o.x - x0, o.z - z0)); }
        const did = n === 'crabs' ? far > 0.4 : low < 0.25 && a.pose > 0.6; if (did) got.reacted++; got.eg = got.eg || [a.pose, low, far].map((v) => +v.toFixed(2));
        place(s[0], y, s[1]); B.aim(home, 1); B.wait(9); const c = drawn(K[n], o); if (n === 'crabs' || (c && c.pose > 0.6)) got.back++;
      }
      out[n] = got;
    }
    // gulls: ride up along the pier at the surface
    { const o = K.gulls.list[0]; P.pos.set(o.x, -0.3, o.z + 14); P.dived = true; B.aim({ x: o.x, y: -0.3, z: o.z }, 1); B.wait(1); const s0 = K.gulls.list.map((g) => g.state).join(); B.bot = true; B.thr = 0.8; let up = 0, t = 0; while (t < 8 && Math.hypot(P.pos.x - o.x, P.pos.z - o.z) > 3) { P.yaw = Math.atan2(o.x - P.pos.x, o.z - P.pos.z); P.pitch = 0; B.tick(); t += 1 / 30; } B.bot = false; for (let i = 0; i < 60; i++) { B.tick(); up = Math.max(up, o.y - o.y0); } out.gull = { s0, state: o.state, up, at: P.pos.toArray().map((v) => +v.toFixed(1)) }; }
    // through the props: how far does a straight swim get, with them in the way
    { const A = l.anchors.filter((a) => /crate|barrel|board|wagon wheel|anchor|lamp post|driftwood|jar|basket/.test(a.kind) && a.on === 'sand' && a.y < -2.6 && !/barn|pier/.test(a.at)).filter((_, i) => i % 5 === 0); let n = 0, worst = 99, wa = ''; for (const a of A) { const q = [[1, 0], [0, 1], [-1, 0], [0, -1]].find(([x, z]) => { for (let u = -4; u <= 4; u += 0.5) if (S.dist(a.x + x * u, a.y + 0.6, a.z + z * u) < 0.85) return false; return true; }); if (!q) continue; n++; const [x, z] = q; place(a.x - x * 4, a.y + 0.7, a.z - z * 4); P.yaw = Math.atan2(x, z); P.pitch = 0; B.bot = true; B.thr = 1; let dev = 0; for (let i = 0; i < 75; i++) { P.yaw = Math.atan2(x, z); P.pitch = 0; B.tick(); dev = Math.max(dev, Math.abs((P.pos.x - a.x) * z - (P.pos.z - a.z) * x)); } B.bot = false; const g = (P.pos.x - a.x) * x + (P.pos.z - a.z) * z; if (g < worst) { worst = g; wa = `${a.kind} ${dev.toFixed(2)} aside`; } } out.through = { n, worst: +worst.toFixed(2), wa }; }
    return out;
  });
  console.log(JSON.stringify(r));
  for (const n of ['eels', 'worms', 'clams', 'crabs']) L.check(`${n} react to a swimmer and recover`, r[n].tried >= 5 && r[n].reacted / r[n].tried >= 0.85 && r[n].back / r[n].tried >= 0.85, JSON.stringify(r[n]));
  L.check('the first gull on the rail takes off as a swimmer comes up', r.gull.up > 0.8, JSON.stringify(r.gull));
  L.check('a swimmer goes straight through the props', r.through.n > 8 && r.through.worst > 1.5, JSON.stringify(r.through));
  L.summary(h);
};
