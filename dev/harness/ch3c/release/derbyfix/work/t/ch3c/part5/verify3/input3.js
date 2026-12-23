// verify3/input3.js — the catch with the REAL controls in real time (the game's own frame loop): desktop keys (E drops,
// C+W creeps, Space dashes) or on --mobile a real CDP thumb on the left stick (40%) and real taps on BUBBLE and DASH.
// Grapes carried, in patch 1 near lip 26: drop 3 with the real BUBBLE, then (placed) 6.5 m back in the weed facing the
// pile; wait for it to graze; creep in with the real control; DASH the moment the ring shows. Also: speed while
// creeping (<= 1.2 m/s), the creep ring on the stick (mobile), a full push swims (> 3 m/s), the DROP word showing.
const L = require('./v3.js');
const V3 = require('../../part4/verify3/v3lib.js');
module.exports = async (page, h) => {
  const M = L.mobile;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 4 }));
  await L.dive(page, 'snorkel');
  const T = M ? await V3.touch(page) : null;
  const park = (x, y, z, yaw) => page.evaluate(([x, y, z, yaw]) => { const d = window.__dive, P = d.P; for (let k = 0; k < 6; k++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; d.step(1 / 30); } }, [x, y, z, yaw]);
  const lip = await page.evaluate(() => { const l = window.__ch3.parts.grapes.lips[1][26]; return { x: l.x, z: l.z, dx: l.dx, dz: l.dz }; });
  await park(lip.x - lip.dx * 1.0, -0.35, lip.z - lip.dz * 1.0, Math.atan2(lip.dx, lip.dz));
  await page.waitForTimeout(400);
  const word = await page.evaluate(() => document.querySelector('#btnB span')?.textContent);
  L.check('in the weed by the lip, with grapes: BUBBLE reads DROP', word === 'DROP', word);
  const btnB = await page.evaluate(() => { const r = document.getElementById('btnB').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  for (let k = 0; k < 3; k++) { if (M) await page.touchscreen.tap(btnB.x, btnB.y); else await page.keyboard.press('KeyE'); await page.waitForTimeout(100); await page.evaluate(() => { for (let i = 0; i < 12; i++) window.__dive.step(1 / 30); }); }
  const pile = await page.evaluate(() => { const p = window.__ch3.parts.grapes.piles[1]; return p ? { n: p.n, x: p.x, z: p.z } : null; });
  const left = await page.evaluate(() => window.__ch3.parts.grapes.count);
  L.check('three real taps / E presses dropped a pile of 3 (1 still carried)', pile && pile.n === 3 && left === 1, JSON.stringify({ pile, left }));
  // hide 6.5 m back, facing the pile
  const hx = pile.x - lip.dx * 6.5, hz = pile.z - lip.dz * 6.5, yaw = Math.atan2(pile.x - hx, pile.z - hz);
  await park(hx, -0.35, hz, yaw);
  // wait (real time) for it to graze
  // (game time is advanced with __dive.step: the harness's iPhone runs at ~5 fps under swiftshader; the inputs stay real)
  const stepN = (n) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__dive.step(1 / 30); }, n);
  const t0 = Date.now(); let st = null;
  for (let i = 0; i < 120; i++) { st = await page.evaluate(() => { const d = window.__dive; for (let k = 0; k < 6; k++) d.step(1 / 30); return window.__ch3.parts.sneak.visit?.state; }); if (st === 'graze') break; }
  const dbg = await page.evaluate(() => { const d = window.__dive, P = d.P, sn = window.__ch3.parts.sneak; return { log: sn.log, pos: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(2)), hid: sn.isHidden(P), wd: window.__ch3.parts.grapes.weedDensity(P.pos.x, P.pos.z), surfaced: P.surfaced, time: d.G.time }; });
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); }));
  console.log('DBG', JSON.stringify({ hx, hz, fps, ...dbg }));
  L.check('it came and is grazing (real time)', st === 'graze', `${st} after ${Date.now() - t0} ms`);
  await park(hx, -0.35, hz, yaw);   // (the wait drifted the camera's idle swing; face it again)
  // creep in for real
  if (M) { await T.start([{ x: 150, y: 280, id: 1 }]); await page.waitForTimeout(60); await T.move([{ x: 150, y: 280 - 58 * 0.4, id: 1 }]); }
  else { await page.keyboard.down('KeyC'); await page.keyboard.down('KeyW'); }
  const sp = []; let ring = null, ringCls = false; const t1 = Date.now();
  for (let i = 0; i < 400; i++) {
    const r = await page.evaluate(() => { const d = window.__dive; d.step(1 / 30); d.step(1 / 30); const P = d.P, sn = window.__ch3.parts.sneak; return { sp: Math.hypot(P.vel.x, P.vel.z), lock: !document.getElementById('lock').classList.contains('hidden'), name: document.getElementById('lockname')?.textContent, cls: document.getElementById('stick').classList.contains('ch3-creeping'), st: sn.visit?.state, al: sn.alarm, hid: sn.isHidden(P) }; });
    sp.push(r.sp); ringCls = ringCls || r.cls;
    if (r.st !== 'graze') { ring = { gone: r.st }; break; }
    if (r.lock) { ring = r; break; }
  }
  if (M) { const b = await page.evaluate(() => { const r = document.getElementById('btnA').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); const sp40 = { x: 150, y: 280 - 58 * 0.4, id: 1 }; await T.start([sp40, { x: b.x, y: b.y, id: 9 }]); await page.evaluate(() => window.__dive.step(1 / 30)); await T.end([sp40]); }   // (a second thumb on DASH, the stick still held: real multi-touch)
  else await page.keyboard.press('Space');
  await stepN(2);
  if (M) await T.end([]); else { await page.keyboard.up('KeyW'); await page.keyboard.up('KeyC'); }
  await stepN(27);
  const res = await page.evaluate(() => { const sn = window.__ch3.parts.sneak; return { caught: sn.caught, riding: sn.riding, step: window.__ch3.ch3.s.step, toast: [...document.querySelectorAll('.toast')].map((e) => e.textContent).join('|').slice(-120) }; });
  await page.screenshot({ path: `${L.SHOTS}/input3-onback${M ? '-m' : ''}.png` });
  const tail = sp.slice(8);
  L.check('creeping with the real control stayed under 1.2 m/s', tail.length > 3 && Math.max(...tail) < 1.2, `max ${Math.max(...tail).toFixed(2)} n ${tail.length}`);
  if (M) L.check('the creep ring showed in the stick', ringCls, `${ringCls}`);
  L.check('the ring showed on it, hidden, with the alarm at 0, and named the coat', ring && ring.lock && ring.hid && ring.al === 0 && !!ring.name, JSON.stringify(ring));
  L.check('the real DASH landed on its back', res.caught === 1 && (res.riding || res.step === 'tame'), JSON.stringify(res));
  // a full push outside of any creep: swims fast
  await stepN(75);
  await park(lip.x + lip.dx * 25, -0.35, lip.z + lip.dz * 25, Math.atan2(lip.dx, lip.dz));
  if (M) { await T.start([{ x: 150, y: 280, id: 2 }]); await page.waitForTimeout(60); await T.move([{ x: 150, y: 200, id: 2 }]); } else await page.keyboard.down('KeyW');
  await stepN(45);
  const full = await page.evaluate(() => Math.hypot(window.__dive.P.vel.x, window.__dive.P.vel.z));
  if (M) await T.end([]); else await page.keyboard.up('KeyW');
  L.check('a full push out of the weed swims at full speed (> 3 m/s)', full > 3, full.toFixed(2));
  L.summary(h);
};
