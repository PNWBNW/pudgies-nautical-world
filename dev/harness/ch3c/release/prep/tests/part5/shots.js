// Pictures of part 5 at deviceScaleFactor 1, 844x390: the herd, the grape flat, a stallion grazing at the pile seen
// from the weed (with the lock ring), and calm / alarmed / bolting with the HUD hidden (the alarm reads on the body).
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const shot = async (name, hideHud = false) => {
    if (hideHud) await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; window.__dive.penguin.root.traverse((o) => o.layers.set(5)); });
    await page.waitForTimeout(250);
    await page.screenshot({ path: __dirname + '/shots/' + name + '.png' });
    if (hideHud) await page.evaluate(() => { document.getElementById('hud').style.visibility = ''; window.__dive.penguin.root.traverse((o) => o.layers.set(0)); });
  };
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 2 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  // hold a pose: the camera placed by main.js from P, then frozen frames (the game's own frames keep running)
  const hold = (fn, arg, secs = 1.2) => page.evaluate(([src, arg, secs]) => { const f = eval(src); const B = window.__b; for (let i = 0; i < secs * 30; i++) { f(arg); window.__dive.P.air = 30; B.tick(); } }, [fn.toString(), arg, secs]);
  await page.evaluate(() => { window.__b.parts.stallion.reroll(4242); window.__dive.input.state.enabled = false; });
  // 1. the herd at band B, seen from a little way off, under water
  const hm = await page.evaluate(() => { const s = window.__b.parts.stallion, hm = s.homes[1]; return { x: hm.x, z: hm.z, list: s.wild.filter((h) => h.home === 1).map((h) => [h.pos.x, h.pos.y, h.pos.z]) }; });
  await hold((a) => { const P = window.__dive.P, s = window.__b.parts.stallion; const ws = s.wild.filter((h) => h.home === 1); const cx = ws.reduce((t, h) => t + h.pos.x, 0) / ws.length, cy = ws.reduce((t, h) => t + h.pos.y, 0) / ws.length, cz = ws.reduce((t, h) => t + h.pos.z, 0) / ws.length; P.pos.set(cx + 17, cy, cz + 5); P.vel.set(0, 0, 0); window.__b.aim(new P.pos.constructor(cx, cy, cz), 1); }, 0, 2);
  await shot('herd-band-B', true);
  // 2. the flat: ripe and pale clusters, the grape pip
  await hold(() => { const P = window.__dive.P, g = window.__b.parts.grapes, c = g.clusters.filter((c) => c.flat === 1); c[0].ripe = false; c[0].regrow = 60; const m = c[2]; P.pos.set(m.x - 3.2, m.y + 1.4, m.z - 2.5); P.vel.set(0, 0, 0); window.__b.aim(new P.pos.constructor(m.x, m.y, m.z), 1); }, 0, 1.5);
  await shot('flat-B-clusters');
  // 3. at weed B: drop two, hide, and a stallion comes to graze
  const W = await page.evaluate(() => { const g = window.__b.parts.grapes, W = g.patches[1], l = g.lips[1][9]; return { W, l }; });
  await hold((l) => { const P = window.__dive.P; P.pos.set(l.x - l.dx * 1.5, -0.35, l.z - l.dz * 1.5); P.vel.set(0, 0, 0); }, W.l, 0.5);
  await page.evaluate(() => { const B = window.__b; B.press('b'); B.wait(0.3); B.press('b'); B.wait(0.3); });
  // wait (hidden by the pile) until it is grazing
  const g0 = await page.evaluate((l) => { const B = window.__b, P = window.__dive.P, sn = B.parts.sneak; let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 20) { P.pos.set(l.x - l.dx * 1.5, -0.35, l.z - l.dz * 1.5); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; } return sn.visit && sn.visit.state; }, W.l);
  console.log('waited for', g0);
  // from the weed (back, side, height), the view on it
  await page.evaluate(([l, back, side, y]) => { const B = window.__b, P = window.__dive.P; for (let i = 0; i < 120; i++) { const v = B.parts.sneak.visit; P.pos.set(l.x - l.dx * back + l.dz * side, y, l.z - l.dz * back - l.dx * side); P.vel.set(0, 0, 0); P.air = 30; if (v) B.aim(v.h.pos.clone().add(new B.V(0, 0.5, 0)), 1); B.tick(); } }, [W.l, 1.2, 2.2, -0.35]);
  await shot('graze-from-the-weed');
  const st = await page.evaluate(() => window.__b.parts.sneak.look(window.__dive.P));
  console.log('graze', JSON.stringify(st));
  // close, from the side or the front, under water (HUD and penguin hidden); the alarm held where we put it
  const pose = async (name, alarm, k, secs = 1.2, frames) => {
    const r = await page.evaluate(([alarm, k, secs]) => {
      const B = window.__b, P = window.__dive.P, sn = B.parts.sneak;
      sn.TUNE.SEEN_RATE = 0; sn.TUNE.DRAIN = 0; sn.TUNE.FAST_K = 0; sn.TUNE.HEARD_RATE = 0;
      for (let i = 0; i < secs * 30; i++) {
        const v = sn.visit; if (!v) break;
        const h = v.h, a = h.yaw + k;
        P.pos.set(h.pos.x + Math.sin(a) * 2.6, h.pos.y + 1.1, h.pos.z + Math.cos(a) * 2.6); P.vel.set(0, 0, 0); P.air = 30;
        B.aim(h.pos.clone().add(new B.V(Math.sin(h.yaw) * 0.6, 0.3, Math.cos(h.yaw) * 0.6)), 1);
        if (alarm !== null) v.alarm = alarm;
        B.tick();
      }
      return sn.look(P);
    }, [alarm, k, secs]);
    console.log(name, JSON.stringify(r));
    await shot(name, true);
  };
  await pose('stallion-calm-grazing', 0, 1.3);
  await pose('stallion-alarmed', 0.85, 1.3);
  await pose('stallion-calm-front', 0, 0.35);
  await pose('stallion-alarmed-front', 0.85, 0.35);
  // bolting: the alarm full
  await page.evaluate(() => { const sn = window.__b.parts.sneak; sn.TUNE.SEEN_RATE = 5; sn.visit.alarm = 0.99; });
  await pose('stallion-bolting', null, 1.6, 0.5);
  L.summary(h);
};
