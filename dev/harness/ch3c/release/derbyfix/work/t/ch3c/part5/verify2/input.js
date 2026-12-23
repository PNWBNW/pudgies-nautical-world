// verify2: the real controls in real time (the game's own frame loop): desktop keys (W, C, E, Space), or on --mobile
// real CDP touches on the left stick and real taps on BUBBLE and DASH. In a patch with a pile down:
//  - the creep zone: a little thumb (25%) and a half thumb (50%) creep under 1.2 m/s; a full push swims; the ring
//    shows in the stick (mobile); C + W creeps on keys; W alone swims
//  - DROP: E / a tap on BUBBLE drops a bunch; out of the patch it blows a ring instead
//  - the catch with real input: from hidden 6 m off, creep in with the real control and press DASH when the ring shows
const L = require('./vlib.js');
const V3 = require('../../part4/verify3/v3lib.js');
module.exports = async (page, h) => {
  const M = process.argv.includes('--mobile');
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const T = M ? await V3.touch(page) : null;
  // a pile at weed B's lip 20; the penguin parked inside the weed
  const info = await page.evaluate(() => {
    const d = window.__dive, P = d.P, parts = window.__ch3.parts, g = parts.grapes;
    const lip = g.lips[1][20], W = g.patches[1];
    for (let k = 0; k < 6; k++) { P.pos.set(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.drop(P); g.drop(P); g.drop(P);
    return { lip: [lip.x, lip.z, lip.dx, lip.dz], W: [W.x, W.z], n: g.piles[1].n };
  });
  const park = (x, y, z, yaw, pitch = 0) => page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; for (let k = 0; k < 6; k++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
  const [W0, W1] = info.W;
  const speedOver = async (ms) => { const s = []; const t0 = Date.now(); while (Date.now() - t0 < ms) { await page.waitForTimeout(100); s.push(await page.evaluate(() => { const P = window.__dive.P; return Math.hypot(P.vel.x, P.vel.z); })); } return s.slice(Math.floor(s.length / 2)); };
  const stick = async (frac) => { await T.start([{ x: 150, y: 280, id: 1 }]); await T.move([{ x: 150, y: 280 - 58 * frac, id: 1 }]); };
  const stickEnd = () => T.end([]);
  const res = {};
  // ---- the creep zone ----
  for (const [name, frac] of (M ? [['25%', 0.25], ['50%', 0.5], ['75%', 0.75], ['100%', 1]] : [['C+W', 'cw'], ['W', 'w']])) {
    await park(W0 - 3, -1.2, W1, Math.PI / 2 * 0 + 0.0, 0);   // (inside the patch, swimming across it)
    if (M) await stick(frac); else { if (frac === 'cw') await page.keyboard.down('KeyC'); await page.keyboard.down('KeyW'); }
    const sp = await speedOver(1600);
    const ring = await page.evaluate(() => { const s = document.getElementById('stick'); const r = s.querySelector('.ch3-creep'); return { cls: s.classList.contains('ch3-creeping'), op: r ? getComputedStyle(r).opacity : null, creeping: window.__ch3.parts.sneak.creeping }; });
    if (M) await stickEnd(); else { await page.keyboard.up('KeyW'); await page.keyboard.up('KeyC'); }
    res[name] = { max: +Math.max(...sp).toFixed(2), mean: +(sp.reduce((a, b) => a + b, 0) / sp.length).toFixed(2), ring };
    await page.waitForTimeout(300);
  }
  // ---- DROP: E / tap BUBBLE inside; outside, a ring ----
  const bb = await V3.rect(page, '#btnB');
  const pressB = async () => { if (M) await page.touchscreen.tap(bb.x, bb.y); else await page.keyboard.press('KeyE'); await page.waitForTimeout(350); };
  await park(W0, -0.4, W1, 0);
  const n0 = await page.evaluate(() => ({ c: window.__ch3.parts.grapes.count, word: document.querySelector('#btnB span').textContent }));
  await pressB();
  const n1 = await page.evaluate(() => ({ c: window.__ch3.parts.grapes.count, pile: window.__ch3.parts.grapes.piles[1]?.n }));
  await park(W0 + 40, -1.5, W1 + 40, 0);
  await page.waitForTimeout(1800);
  const n2a = await page.evaluate(() => ({ c: window.__ch3.parts.grapes.count, word: document.querySelector('#btnB span').textContent, cd: window.__dive.P.bubbleCd }));
  await pressB();
  const n2 = await page.evaluate(() => ({ c: window.__ch3.parts.grapes.count, cd: window.__dive.P.bubbleCd }));
  res.drop = { n0, n1, n2a, n2 };
  // ---- the catch, real input ----
  const v0 = await page.evaluate(() => { const sn = window.__ch3.parts.sneak; if (!sn.visit) sn.arriveNow(0.05); return !!sn.visit; });
  await park(W0 + 60, -0.4, W1 + 60, 0);
  const t0 = Date.now(); let gz = null;
  while (Date.now() - t0 < 30000) { await page.waitForTimeout(250); gz = await page.evaluate(() => { const v = window.__ch3.parts.sneak.visit; return v && v.state === 'graze' ? { x: v.h.pos.x, y: v.h.pos.y, z: v.h.pos.z } : null; }); if (gz) break; }
  if (gz) {
    let ux = W0 - gz.x, uz = W1 - gz.z; const un = Math.hypot(ux, uz); ux /= un; uz /= un;
    const sx = gz.x + ux * 6.5, sz = gz.z + uz * 6.5;
    await park(sx, Math.max(gz.y, -2.2), sz, Math.atan2(gz.x - sx, gz.z - sz), Math.atan2(gz.y - Math.max(gz.y, -2.2), 6.5));
    await page.evaluate(() => { const v = window.__ch3.parts.sneak.visit; if (v) v.alarm = 0; });
    if (M) await stick(0.45); else { await page.keyboard.down('KeyC'); await page.keyboard.down('KeyW'); }
    let rung = null; const t1 = Date.now(); let maxA = 0;
    while (Date.now() - t1 < 20000) {
      await page.waitForTimeout(60);
      const s = await page.evaluate(() => { const sn = window.__ch3.parts.sneak; return { lock: !document.getElementById('lock').classList.contains('hidden'), name: document.getElementById('lockname').textContent, alarm: sn.alarm, st: sn.visit && sn.visit.state, hid: sn.isHidden(window.__dive.P) }; });
      maxA = Math.max(maxA, s.alarm);
      if (s.st !== 'graze') { rung = { gone: s.st }; break; }
      if (s.lock) { rung = s; break; }
    }
    if (M) await stickEnd(); else { await page.keyboard.up('KeyW'); await page.keyboard.up('KeyC'); }
    if (rung && rung.lock) { if (M) { const ab = await V3.rect(page, '#btnA'); await page.touchscreen.tap(ab.x, ab.y); } else await page.keyboard.press('Space'); }
    const trace = []; for (let i = 0; i < 16; i++) { await page.waitForTimeout(150); trace.push(await page.evaluate(() => { const sn = window.__ch3.parts.sneak, v = sn.visit; return v ? v.state + ':' + v.t.toFixed(2) : 'none'; })); }
    res.trace = trace;
    const after = await page.evaluate(() => ({ caught: window.__ch3.parts.sneak.caught, step: window.__ch3.ch3.s.step, log: window.__ch3.parts.sneak.log.slice(-4).map((e) => e.ev + (e.why ? ':' + e.why : '')) }));
    await page.screenshot({ path: __dirname + `/shots/input-onback${M ? '-m' : ''}.png` });
    res.catch = { rung, maxA: +maxA.toFixed(2), ...after };
  } else res.catch = { noGraze: true, v0 };
  console.log(JSON.stringify(res));
  if (M) {
    L.check('touch 25% and 50%: creeping under 1.2 m/s, the ring shows in the stick', res['25%'].max < 1.2 && res['50%'].max < 1.2 && res['25%'].ring.cls && res['50%'].ring.op === '1', JSON.stringify([res['25%'], res['50%']]));
    L.check('touch 75%: still a creep (up to 85%)', res['75%'].max <= 1.2, JSON.stringify(res['75%']));
    L.check('touch 100%: a swim (well over 1.2 m/s)', res['100%'].mean > 2.5, JSON.stringify(res['100%']));
  } else {
    L.check('keys C+W: creep under 1.2 m/s', res['C+W'].max < 1.2, JSON.stringify(res['C+W']));
    L.check('keys W alone: a swim (well over 1.2 m/s)', res.W.mean > 2.5, JSON.stringify(res.W));
  }
  L.check((M ? 'a tap on BUBBLE' : 'E') + ' in the patch reads DROP and drops one bunch', res.drop.n0.word === 'DROP' && res.drop.n1.c === res.drop.n0.c - 1 && res.drop.n1.pile === info.n + 1, JSON.stringify(res.drop));
  L.check('away from the patches it is a bubble ring again (no grapes dropped)', res.drop.n2a.word !== 'DROP' && res.drop.n2.c === res.drop.n1.c && res.drop.n2.cd > 0, JSON.stringify(res.drop));
  L.check(`real ${M ? 'thumb' : 'keys'}: hidden creep to the ring, ${M ? 'a tap on DASH' : 'Space'} lands on its back`, !!res.catch.rung?.lock && res.catch.caught >= 1 && res.catch.step === 'tame', JSON.stringify(res.catch));
  L.summary(h);
};
