// verify3/herd3.js — addendum 3: at least five coats out at once, spread over the three flats, re-rolled on each load;
// a favourite chosen by looking at one (slow, 8-24 m) is the one that comes to the pile, and the caught one keeps its coat.
// Also: each wild stallion is ~2k triangles and one draw call; no stallion is in the fish list.
const L = require('./v3.js');
module.exports = async (page, h) => {
  if (!L.mobile) await page.setViewportSize({ width: 844, height: 390 });
  const loads = [];
  for (let i = 0; i < 4; i++) {
    await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
    await L.dive(page, 'snorkel');
    loads.push(await page.evaluate(() => { const st = window.__ch3.parts.stallion; return { coats: st.wild.map((x) => x.coat), homes: st.wild.map((x) => x.home), tris: st.wild.map((x) => { let t = 0, m = 0; x.group.traverse((o) => { if (o.isMesh && o.geometry) { m++; t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return [Math.round(t), m]; }) }; }));
  }
  for (const [i, l] of loads.entries()) {
    const distinct = new Set(l.coats).size, per = [0, 1, 2].map((k) => l.homes.filter((x) => x === k).length);
    L.check(`load ${i}: ${distinct} different coats out (>= 5), every flat has >= 2`, distinct >= 5 && per.every((n) => n >= 2), JSON.stringify({ coats: l.coats, per }));
  }
  L.check('the herd is re-rolled between loads', new Set(loads.map((l) => l.coats.join())).size >= 3, loads.map((l) => l.coats.join('/')).join(' | '));
  const tris = loads[0].tris;
  L.check('each wild stallion: about 2k triangles (<= 2400), one mesh (the first also carries the hidden ghost, same geometry)', tris.slice(1).every(([t, m]) => t <= 2400 && t >= 1200 && m === 1) && tris[0][1] === 2 && tris[0][0] === 2 * tris[1][0], JSON.stringify(tris));
  // the favourite: look at a far one (not the nearest to the pile) slowly from 14 m; then drop at that patch
  await L.setup(page);
  const f = await page.evaluate(() => {
    const d = window.__dive, P = d.P, Q = window.__q, V = Q.V, c = window.__ch3, st = c.parts.stallion, g = c.parts.grapes, sn = c.parts.sneak;
    const pi = 1, lip = g.lips[pi][8];
    const band = st.wild.filter((x) => x.home === pi && !x.owner);
    const pick = band.find((x) => x.state === 'wander') || band[band.length - 1];
    let fav = null, toast = null;
    for (let T = 0; T < 15 && !fav; T += 1 / 30) {
      const yaw = pick.yaw + Math.PI / 2;
      P.pos.set(pick.pos.x + Math.sin(yaw) * 14, Math.min(-0.35, pick.pos.y + 1), pick.pos.z + Math.cos(yaw) * 14); P.vel.set(0, 0, 0);
      P.yaw = Math.atan2(pick.pos.x - P.pos.x, pick.pos.z - P.pos.z); P.pitch = Math.atan2(pick.pos.y - P.pos.y, 14); P.air = 30;
      d.step(1 / 30);
      if (st.fav === pick) { fav = pick.coat; toast = [...document.querySelectorAll('.toast')].map((e) => e.textContent).join('|'); }
    }
    // the pile
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.drop(P); g.drop(P); g.drop(P);
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 6, -0.35, lip.z - lip.dz * 6); P.vel.set(0, 0, 0); d.step(1 / 30); }   // (hidden in the weed while it comes)
    let favAtStart; Q.run(16, () => { if (sn.visit && favAtStart === undefined) favAtStart = st.fav && st.fav.coat; return sn.visit && sn.visit.state === 'graze'; });
    const vc = sn.visit && sn.visit.h.coat;
    // jump on it
    const hd = new V();
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 1.2, -0.6, lip.z - lip.dz * 1.2); P.vel.set(0, 0, 0); d.step(1 / 30); }
    Q.tapA(); Q.run(0.8);
    return { favAtStart, log: sn.log.slice(-6), vstate: sn.visit && sn.visit.state, pileN: g.piles[pi] && g.piles[pi].n, step: c.ch3.s.step, pickState: pick.state, seen: +pick.seen.toFixed(2), favNow: st.fav && st.fav.coat, pick: pick.coat, fav, toast, vc, caught: sn.caught, lastCoat: sn.last && sn.last.coat, lock: document.getElementById('lockname')?.textContent, label: st.label(pick.coat), fish: (d.fish.list || d.fish.all || []).filter((x) => /stallion/i.test(x.sp?.name || '')).length };
  });
  L.check('looking at one slowly from 14 m makes it the favourite, with a toast naming its coat', f.fav === f.pick && new RegExp(f.label).test(f.toast || ''), JSON.stringify(f));
  L.check('the favourite (at the visit\'s start) is the one that comes to the pile, and the caught one keeps its coat', f.vc === f.favAtStart && f.caught === 1 && f.lastCoat === f.vc, JSON.stringify(f));
  L.check('no stallion among the fish', f.fish === 0, `${f.fish}`);
  L.summary(h);
};
