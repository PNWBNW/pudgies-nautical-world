// verify3/shots3.js — pictures to judge by eye, through the game's own chase camera:
//  a. hide-view: hidden in the weed 5 m from a grazing stallion (HUD on), as a player sees it
//  b. ring: in reach, the ring with the coat's name
//  c. calm / alarmed (0.7) / bolting, side-on, HUD hidden (the alarm must read on the body)
//  d. herd: two herd stallions in different coats, near
//  e. clusters: a ripe and a young cluster side by side, close
//  f. on its back
const L = require('./v3.js');
module.exports = async (page, h) => {
  const sfx = L.mobile ? '-m' : '';
  if (!L.mobile) await page.setViewportSize({ width: 844, height: 390 });
  const S = L.SHOTS + '/';
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const shot = async (n) => { await page.waitForTimeout(250); await page.screenshot({ path: S + n + sfx + '.png' }); };
  const pin = (x, y, z, yaw, pitch, secs = 1.5) => page.evaluate(([x, y, z, yaw, pitch, secs]) => { const d = window.__dive, P = d.P; for (let T = 0; T < secs; T += 1 / 30) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } }, [x, y, z, yaw, pitch, secs]);
  // a grazing visitor at patch 2, lip 9
  const L0 = await page.evaluate(() => {
    const d = window.__dive, P = d.P, Q = window.__q, g = window.__ch3.parts.grapes, sn = window.__ch3.parts.sneak;
    const lip = g.lips[2][9];
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.drop(P); g.drop(P); g.drop(P); g.drop(P);
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x + lip.dx * 40, -0.4, lip.z + lip.dz * 40); d.step(1 / 30); }
    if (!sn.visit) sn.arriveNow(0.05);
    Q.run(16, () => sn.visit && sn.visit.state === 'graze'); Q.run(1);
    const W = g.patches[2]; const ux = W.x - lip.x, uz = W.z - lip.z, un = Math.hypot(ux, uz);
    return { lip, ux: ux / un, uz: uz / un, coat: sn.visit.h.coat };
  });
  const lip = L0.lip;
  // a. hidden 5.5 m in, at the top, facing the pile
  {
    const x = lip.x + L0.ux * 5.5, z = lip.z + L0.uz * 5.5;
    await pin(x, -0.35, z, Math.atan2(lip.x - x, lip.z - z), -0.15, 2.5);
    await shot('a-hide-view');
  }
  // b. creep in until the ring shows
  const ring = await page.evaluate((lip) => {
    const d = window.__dive, P = d.P, Q = window.__q, V = Q.V, sn = window.__ch3.parts.sneak; const hd = new V();
    Q.run(20, () => { const v = sn.visit; if (!v) return true; v.h.s.mouthAnchor.getWorldPosition(hd); Q.steer(new V(hd.x, -0.35, hd.z)); Q.mY = 0.45; return Q.lockShown(); });
    Q.run(0.3);
    return { shown: Q.lockShown(), name: document.getElementById('lockname')?.textContent, look: sn.look(P) };
  }, lip);
  console.log('ring', JSON.stringify(ring));
  await shot('b-ring');
  // c. side-on, HUD hidden, three alarms, then the bolt
  await page.evaluate(() => document.getElementById('hud')?.classList.add('hidden'));
  for (const [n, al] of [['c-calm', 0], ['c-alarm', 0.7]]) {
    await page.evaluate(([al]) => {
      const d = window.__dive, P = d.P, sn = window.__ch3.parts.sneak, h = sn.visit.h, side = h.yaw + Math.PI / 2;
      for (let k = 0; k < 50; k++) { P.pos.set(h.pos.x + Math.sin(side) * 5, h.pos.y + 0.6, h.pos.z + Math.cos(side) * 5); P.vel.set(0, 0, 0); P.yaw = Math.atan2(h.pos.x - P.pos.x, h.pos.z - P.pos.z) - 0.5; P.pitch = -0.08; P.air = 30; sn.visit.alarm = al; d.step(1 / 30); }
    }, [al]);
    await shot(n);
  }
  await page.evaluate(() => { const d = window.__dive, sn = window.__ch3.parts.sneak; sn.visit.alarm = 1; for (let k = 0; k < 9; k++) d.step(1 / 30); });
  await shot('c-bolt');
  await page.evaluate(() => { const Q = window.__q; Q.run(5); });
  // d. the herd: the two nearest wild stallions not visiting, the penguin 6 m off the first
  const herd = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = window.__ch3.parts.stallion;
    const h = st.wild.find((x) => !x.owner && x.home === 1);
    const side = h.yaw + Math.PI / 2;
    for (let k = 0; k < 40; k++) { P.pos.set(h.pos.x + Math.sin(side) * 7, h.pos.y + 0.8, h.pos.z + Math.cos(side) * 7); P.vel.set(0, 0, 0); P.yaw = Math.atan2(h.pos.x - P.pos.x, h.pos.z - P.pos.z) - 0.4; P.pitch = -0.08; P.air = 30; d.step(1 / 30); }
    return st.wild.map((x) => x.coat);
  });
  console.log('herd', JSON.stringify(herd));
  await shot('d-herd');
  // e. a ripe and a young cluster, close
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes;
    const y = g.clusters.find((c) => c.young && c.flat === 1);
    const r = g.clusters.filter((c) => c.ripe && c.flat === 1).sort((a, b) => Math.hypot(a.x - y.x, a.z - y.z) - Math.hypot(b.x - y.x, b.z - y.z))[0];
    const mx = (y.x + r.x) / 2, mz = (y.z + r.z) / 2, ax = r.x - y.x, az = r.z - y.z, al = Math.hypot(ax, az), nx = -az / al, nz = ax / al, back = Math.max(3.2, al * 0.9);
    g.set(6);   // (a full satchel: nothing picked while we look)
    for (let k = 0; k < 40; k++) { P.pos.set(mx + nx * back, Math.max(y.y, r.y) + 1.3, mz + nz * back); P.vel.set(0, 0, 0); P.yaw = Math.atan2(mx - P.pos.x, mz - P.pos.z) - 0.35; P.pitch = -0.35; P.air = 30; d.step(1 / 30); }
  });
  await shot('e-clusters');
  await page.evaluate(() => document.getElementById('hud')?.classList.remove('hidden'));
  // f. on its back (a fresh visit at the same lip, jumped)
  const f = await page.evaluate((lip) => {
    const d = window.__dive, P = d.P, Q = window.__q, V = Q.V, g = window.__ch3.parts.grapes, sn = window.__ch3.parts.sneak, ch3 = window.__ch3.ch3;
    for (let i = 0; i < 40 && sn.visit; i++) Q.run(1);
    g.piles.forEach((p) => p && g.clear(p)); if (ch3.s.step !== 'catch') ch3.setStep('catch');
    g.set(4);
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.drop(P); g.drop(P); g.drop(P);
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x + lip.dx * 40, -0.4, lip.z + lip.dz * 40); d.step(1 / 30); }
    if (!sn.visit) sn.arriveNow(0.05);
    Q.run(16, () => sn.visit && sn.visit.state === 'graze'); Q.run(0.5);
    const v = sn.visit; const hd = new V(); v.h.s.mouthAnchor.getWorldPosition(hd);
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 1.2, -0.6, lip.z - lip.dz * 1.2); P.vel.set(0, 0, 0); P.yaw = Math.atan2(hd.x - P.pos.x, hd.z - P.pos.z); d.step(1 / 30); }
    Q.tapA(); Q.run(0.9);
    return { riding: sn.riding, caught: sn.caught, step: ch3.s.step };
  }, lip);
  console.log('onback', JSON.stringify(f));
  await shot('f-onback');
  L.check('the ring showed in reach with the coat name', ring.shown && !!ring.name, JSON.stringify(ring));
  L.check('jumped on its back', f.caught > 0, JSON.stringify(f));
  L.summary(h);
};
