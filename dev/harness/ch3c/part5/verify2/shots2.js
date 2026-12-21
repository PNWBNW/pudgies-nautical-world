// verify2 pictures (to judge by eye): a herd stallion close (side, three-quarter), the grape flat (ripe vs pale),
// the visitor grazing seen from the hiding place (ghost, lean-in view), alarmed, bolting, the ring + name, on its back,
// the HUD pip and DROP word. Real frames (the game's loop) after a stepped placement.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  const M = process.argv.includes('--mobile'), sfx = M ? '-m' : '';
  if (!M) await page.setViewportSize({ width: 844, height: 390 });
  const S = __dirname + '/shots/';
  await L.gotoWV(page, h, L.seed('catch', { grapes: 5 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const shot = async (n) => { await page.waitForTimeout(400); await page.screenshot({ path: S + n + sfx + '.png' }); };
  const pose = (f) => page.evaluate(f);
  // 1. a herd stallion, side-on and three-quarter, calm (frozen in place, its own idle running)
  for (const [n, ang] of [['herd-side', Math.PI / 2], ['herd-34', Math.PI * 0.8], ['herd-front', Math.PI]]) {
    await page.evaluate((ang) => {
      const d = window.__dive, P = d.P, st = window.__ch3.parts.stallion, w = st.wild[0];
      w.owner = 'test'; w.state = 'claimed'; w.pos.set(-100, -1.6, -60); w.yaw = 0.3; w.pitch = 0; w.speed = 0; w.look = null; w.moodName = 'calm'; w.alert = 0; w.mood.fear = 0;
      const a = w.yaw + ang;
      for (let k = 0; k < 30; k++) { P.pos.set(w.pos.x + Math.sin(a) * 3.2, -1.4, w.pos.z + Math.cos(a) * 3.2); P.vel.set(0, 0, 0); P.yaw = a + Math.PI; P.pitch = -0.05; P.air = 30; d.step(1 / 30); }
    }, ang);
    await shot(n);
  }
  // 2. the grape flat B from a little way off, after picking two (pale ones)
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes;
    const fl = g.clusters.filter((c) => c.flat === 1);
    g.set(0); for (const c of fl.filter((c) => c.ripe).slice(0, 2)) for (let k = 0; k < 3; k++) { P.pos.set(c.x, c.y + 0.25, c.z); d.step(1 / 30); }
    const cx = fl.reduce((a, c) => a + c.x, 0) / fl.length, cz = fl.reduce((a, c) => a + c.z, 0) / fl.length, cy = fl.reduce((a, c) => a + c.y, 0) / fl.length;
    for (let k = 0; k < 30; k++) { P.pos.set(cx, cy + 2.2, cz - 7); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = -0.3; P.air = 30; d.step(1 / 30); }
  });
  await shot('flat');
  // close on one ripe and one pale cluster
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes;
    const pale = g.clusters.find((c) => c.flat === 1 && c.young), ripe = g.clusters.filter((c) => c.flat === 1 && c.ripe).sort((a, b) => Math.hypot(a.x - pale.x, a.z - pale.z) - Math.hypot(b.x - pale.x, b.z - pale.z))[0];
    const mx = (pale.x + ripe.x) / 2, mz = (pale.z + ripe.z) / 2, my = Math.max(pale.y, ripe.y);
    for (let k = 0; k < 30; k++) { P.pos.set(mx, my + 1.3, mz - 3.2); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = -0.35; P.air = 30; d.step(1 / 30); }
  });
  await shot('grapes-close');
  // 3. a pile at weed B and the visitor grazing, seen from the hiding place 4 m in
  const lip = await page.evaluate(() => {
    const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes, sn = window.__ch3.parts.sneak, st = window.__ch3.parts.stallion;
    st.wild[0].owner = null; st.release(st.wild[0], true);
    const lip = g.lips[1][18];
    for (let k = 0; k < 6; k++) { P.pos.set(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.set(5); g.drop(P); g.drop(P); g.drop(P);
    for (let k = 0; k < 30; k++) { P.pos.set(lip.x - lip.dx * 30, -0.4, lip.z - lip.dz * 30); d.step(1 / 30); }
    if (!sn.visit) sn.arriveNow(0.05);
    for (let k = 0; k < 600 && !(sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1); k++) d.step(1 / 30);
    return { x: lip.x, z: lip.z, dx: lip.dx, dz: lip.dz };
  });
  const hide = (back, y, extra) => page.evaluate(([lip, back, y, extra]) => {
    const d = window.__dive, P = d.P, sn = window.__ch3.parts.sneak;
    const h = sn.visit.h;
    for (let k = 0; k < 75; k++) { P.pos.set(lip.x - lip.dx * back, y, lip.z - lip.dz * back); P.vel.set(0, 0, 0); P.yaw = Math.atan2(h.pos.x - P.pos.x, h.pos.z - P.pos.z); P.pitch = -0.2; P.air = 30; if (extra !== null) sn.visit.alarm = extra; d.step(1 / 30); }
    return sn.look(P);
  }, [lip, back, y, extra]);
  console.log('from the weed', JSON.stringify(await hide(4, -0.4, 0)));
  await shot('graze-from-weed');
  console.log('in reach', JSON.stringify(await hide(1.2, -1.6, 0)));
  await shot('in-reach-ring');
  // 4. alarmed (HUD hidden), then bolting
  await page.evaluate(() => document.getElementById('hud')?.classList.add('hidden'));
  console.log('alarmed', JSON.stringify(await hide(1.2, -1.6, 0.85)));
  await shot('alarmed-nohud');
  await page.evaluate(() => { const d = window.__dive, sn = window.__ch3.parts.sneak; sn.visit.alarm = 1.0; for (let k = 0; k < 12; k++) d.step(1 / 30); });
  await shot('bolting-nohud');
  await page.evaluate(() => document.getElementById('hud')?.classList.remove('hidden'));
  // 5. on its back
  await page.evaluate(() => { const d = window.__dive, sn = window.__ch3.parts.sneak; for (let k = 0; k < 900 && !(sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1); k++) d.step(1 / 30); });
  await hide(1.2, -1.6, 0);
  await page.evaluate(() => { const d = window.__dive, st = d.input.state; st.a.pressed = true; st.a.down = true; d.step(1 / 30); st.a.down = false; st.a.released = true; for (let k = 0; k < 24; k++) d.step(1 / 30); });
  await shot('onback');
  // 6. the HUD: pip with a count and DROP on the button, inside the patch
  await page.evaluate(([lip]) => { const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes; g.set(4); for (let k = 0; k < 90; k++) { P.pos.set(lip.x - lip.dx * 3, -0.4, lip.z - lip.dz * 3); P.vel.set(0, 0, 0); P.yaw = Math.atan2(lip.dx, lip.dz); P.pitch = 0; d.step(1 / 30); } }, [lip]);
  await shot('hud-drop');
  L.summary(h);
};
