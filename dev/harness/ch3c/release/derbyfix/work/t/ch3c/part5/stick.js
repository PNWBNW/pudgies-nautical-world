// The creep (docs/CHAPTER3.md "Sneak and catch: Creeping"). With a pile down in a patch, in it (or near its edge) the
// left thumb is a creep: 0 to 60% of the stick is 0 to 1.15 m/s, 60 to 85% holds 1.15 m/s, past 85% it ramps back to
// full speed. The stick shows a creep ring there, and the creep zone doesn't flicker at its edge (in at 2 m, out at 3).
// Without a pile, or out of the zone, the stick is as ever. On a keyboard, C held is a creep anywhere (1.15 m/s at most).
// The creep tip shows once, the first time in a creep zone, and never again (nor after a reload); the spook tip once
// too. The penguin creeping is low and careful (its body flatter, the nose down), drawn from js/sneak.js.
// node harness.js ch3c/part5/stick.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 4 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, parts = B.parts, g = parts.grapes, sn = parts.sneak, w = d.world, V = B.V, C = window.__ch3.C, ch3 = window.__ch3.ch3;
    const out = {};
    const W = g.patches[1];
    let dx = -126 - W.x, dz = 16 - W.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
    let e = 0; while (g.inPatch(W.x + dx * e, W.z + dz * e).edge === 0 && e < 30) e += 0.1;
    const at = (p, secs = 0.2) => { for (let T = 0; T < secs; T += 1 / 30) { P.pos.copy(p); P.vel.set(0, 0, 0); P.air = 30; B.tick(); } };
    const toasts = () => [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent);
    // the speed held at a stick value, swimming straight along the top (a second to settle)
    const speedAt = (p, thr) => { at(p, 0.1); P.yaw = Math.atan2(-dz, dx); P.pitch = 0; B.bot = true; B.thr = thr; let s = 0, k = 0; for (let T = 0; T < 1.5; T += 1 / 30) { B.tick(); P.pos.copy(p); if (T > 1) { s += Math.hypot(P.vel.x, P.vel.z); k++; } } B.bot = false; return +(s / k).toFixed(2); };
    const inside = new V(W.x + dx * (e - 3), -0.35, W.z + dz * (e - 3));
    // no pile yet: the stick as ever, no ring, no tip
    out.noPile = { s45: speedAt(inside, 0.45), ring: document.getElementById('stick').classList.contains('ch3-creeping'), tips: toasts().filter((t) => /Creep/.test(t)).length };
    // a pile (2 dropped)
    at(inside, 0.2); B.press('b'); B.wait(0.3); B.press('b'); B.wait(0.3);
    out.pile = g.piles[1] && g.piles[1].n;
    const map = {};
    for (const t of [0.15, 0.3, 0.45, 0.6, 0.7, 0.85, 0.925, 1]) map[t] = speedAt(inside, t);
    out.map = map;
    out.ring = document.getElementById('stick').classList.contains('ch3-creeping');
    out.ringStyle = getComputedStyle(document.querySelector('#stick .ch3-creep')).display;
    out.full = speedAt(new V(W.x + dx * (e + 8), -0.35, W.z + dz * (e + 8)), 1);
    out.out45 = speedAt(new V(W.x + dx * (e + 8), -0.35, W.z + dz * (e + 8)), 0.45);
    out.tipCreep = toasts().filter((t) => /Creep/.test(t));
    out.talked = [...ch3.s.talked].filter((t) => t.startsWith('tip-'));
    // the creep pose: the body flatter while creeping slow
    { at(inside, 0.1); B.bot = true; B.thr = 0.4; for (let T = 0; T < 1.2; T += 1 / 30) { B.tick(); P.pos.copy(inside); } const pg = window.__dive.hooks?.penguin || null; out.creepK = sn.creeping; B.bot = false; }
    // the zone's edge: hover across 2..3 m out, no flicker (count the toggles while wobbling 2.2 <-> 2.8 m out)
    let toggles = 0, last = null;
    for (let i = 0; i < 120; i++) {
      const off = 2.5 + Math.sin(i / 6) * 0.35;
      at(new V(W.x + dx * (e + off), -0.35, W.z + dz * (e + off)), 1 / 30);
      const on = document.getElementById('stick').classList.contains('ch3-creeping');
      if (last !== null && on !== last) toggles++; last = on;
    }
    out.edgeToggles = toggles;
    // in from 4 m (out), then out from 1 m (in): the ring comes on at 2 m and goes at 3 m
    const ringAt = (off) => { at(new V(W.x + dx * (e + off), -0.35, W.z + dz * (e + off)), 0.1); return document.getElementById('stick').classList.contains('ch3-creeping'); };
    out.edgeIn = [4, 3, 2.5, 1.9, 1].map(ringAt);
    out.edgeOut = [1, 2.5, 2.9, 3.1, 4].map(ringAt);
    return out;
  });
  console.log(JSON.stringify(r));
  // the keyboard: C held is a creep anywhere (desktop only; a real key press)
  let key = null;
  if (!mobile) {
    key = await page.evaluate(() => { const d = window.__dive, P = d.P; P.pos.set(-60, -0.35, 60); P.vel.set(0, 0, 0); for (let i = 0; i < 10; i++) d.step(1 / 30); return true; });
    await page.keyboard.down('KeyC'); await page.keyboard.down('KeyW');
    key = await page.evaluate(() => { const d = window.__dive, P = d.P; let s = 0, k = 0; for (let i = 0; i < 45; i++) { d.step(1 / 30); P.pos.set(-60, -0.35, 60); if (i > 30) { s += Math.hypot(P.vel.x, P.vel.z); k++; } } return { s: +(s / k).toFixed(2), creeping: window.__ch3.parts.sneak.creeping }; });
    await page.keyboard.up('KeyC');
    key.after = await page.evaluate(() => { const d = window.__dive, P = d.P; let s = 0, k = 0; for (let i = 0; i < 45; i++) { d.step(1 / 30); P.pos.set(-60, -0.35, 60); if (i > 30) { s += Math.hypot(P.vel.x, P.vel.z); k++; } } return +(s / k).toFixed(2); });
    await page.keyboard.up('KeyW');
    console.log(JSON.stringify(key));
  }
  // a reload: the creep tip never again
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel'); await L.setup(page);
  const again = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, g = B.parts.grapes, V = B.V;
    const W = g.patches[1];
    for (let i = 0; i < 10; i++) { P.pos.set(W.x, -0.35, W.z); P.vel.set(0, 0, 0); B.tick(); }
    g.set(3); B.press('b'); B.wait(0.3); B.press('b'); B.wait(1);
    return { ring: document.getElementById('stick').classList.contains('ch3-creeping'), tips: [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent).filter((t) => /Creep/.test(t)).length, talked: [...window.__ch3.ch3.s.talked].filter((t) => t.startsWith('tip-')) };
  });
  console.log(JSON.stringify(again));
  const m = r.map;
  L.check('no pile: the stick as ever (45% is not a creep), no creep ring', r.noPile.s45 > 2 && !r.noPile.ring, JSON.stringify(r.noPile));
  L.check('in the zone with a pile: 0-60% is 0-1.15 m/s', Math.abs(m[0.3] - 0.575) < 0.05 && Math.abs(m[0.6] - 1.15) < 0.05 && m[0.15] < m[0.3] && m[0.3] < m[0.45], JSON.stringify(m));
  L.check('60-85% holds 1.15 m/s; past 85% back to full speed', Math.abs(m[0.7] - 1.15) < 0.05 && Math.abs(m[0.85] - 1.15) < 0.05 && m[0.925] > 2.5 && Math.abs(m[1] - r.full) < 0.2, JSON.stringify({ m, full: r.full }));
  L.check('out of the zone: 45% of the stick is the ordinary 45%', r.out45 > 2, `${r.out45} m/s`);
  L.check('the creep ring on the stick in the zone', r.ring && r.ringStyle !== 'none', r.ringStyle);
  L.check('the creep tip, once, with its id saved', r.tipCreep.length === 1 && r.talked.includes('tip-creep'), JSON.stringify(r.tipCreep));
  L.check('the zone\'s edge doesn\'t flicker (in at 2 m, out at 3 m)', r.edgeToggles <= 2 && JSON.stringify(r.edgeIn) === '[false,false,false,true,true]' && JSON.stringify(r.edgeOut) === '[true,true,true,false,false]', JSON.stringify({ toggles: r.edgeToggles, in: r.edgeIn, out: r.edgeOut }));
  L.check('creeping: the creep pose is on', r.creepK === true);
  if (key) L.check('keyboard: C held is a creep anywhere (1.15 m/s at most), and off when let go', key.s <= 1.2 && key.s > 0.9 && key.creeping && key.after > 2, JSON.stringify(key));
  L.check('after a reload: no creep tip again', again.ring && again.tips === 0 && again.talked.includes('tip-creep'), JSON.stringify(again));
  L.summary(h);
};
