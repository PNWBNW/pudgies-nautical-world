// (a mended copy: suite/README.md says why)  Real input, not the bot's ("two-finger controls only, and the keys"). On --mobile (touch, 844x390): the left thumb on
// the left half pushes up (go: 9 m/s), a second finger on the right half steers and tilts (down: it dives), a tap on
// DASH gallops, a tap on the pill hops off and on; while taming, the right thumb leans against the bucks. On desktop: W,
// D (steer), Space (gallop), the down arrow (dive), Q (hop off and on); while taming, A/D/W/S.
// The game's own frame loop runs (real time).
// node harness.js ch3c/part6/input-real.js [--mobile]
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part6/lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Maple', 'sunset', 1)));
  await L.dive(page, 'snorkel');
  const vp = page.viewportSize();
  const cdp = mobile ? await page.context().newCDPSession(page) : null;
  const R = (f, a) => page.evaluate(f, a);
  const place = () => R(() => { const c = window.__ch3, Rd = c.parts.ride, d = window.__dive; if (Rd.riding) Rd.dismount(); Rd.place('near'); Rd.h.pos.set(-160, -1.48, -140); Rd.h.yaw = 0; Rd.mount(null, { seated: true }); d.P.pos.set(-160, -0.4, -140); });
  const sample = (ms) => R((ms) => new Promise((res) => { const Rd = window.__ch3.parts.ride, y0 = Rd.yaw, p0 = Rd.pitch; let mx = 0, mp = 0; const t0 = (window.__dive.G.time * 1000); const f = () => { mx = Math.max(mx, Rd.speed); mp = Math.min(mp, Rd.pitch); if ((window.__dive.G.time * 1000) - t0 < ms) requestAnimationFrame(f); else res({ max: +mx.toFixed(2), dyaw: +(Rd.yaw - y0).toFixed(2), minPitch: +mp.toFixed(2), riding: Rd.riding, pips: Rd.pips }); }; f(); }), ms);
  const res = {};
  const until = (f, ms = 8000) => page.waitForFunction(f, null, { timeout: ms, polling: 50 }).catch(() => null);
  const cruising = () => until(() => window.__ch3.parts.ride.speed >= 8.95);
  const pillOn = () => until(() => !document.getElementById('ch3-mount').classList.contains('hidden'));
  await place(); await page.waitForTimeout(300);
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const L1 = { x: Math.round(vp.width * 0.18), y: Math.round(vp.height * 0.7), id: 1 }, R1 = { x: Math.round(vp.width * 0.68), y: Math.round(vp.height * 0.45), id: 2 };
  if (mobile) {
    // left thumb: up
    await T('touchStart', [L1]); await page.waitForTimeout(50);
    for (let s = 1; s <= 4; s++) { await T('touchMove', [{ ...L1, y: L1.y - 15 * s }]); await page.waitForTimeout(30); }
    res.go = await sample(4500);
    // a second finger: right, steer
    await T('touchStart', [{ ...L1, y: L1.y - 60 }, R1]); await page.waitForTimeout(50);
    for (let s = 1; s <= 4; s++) { await T('touchMove', [{ ...L1, y: L1.y - 60 }, { ...R1, x: R1.x + 15 * s }]); await page.waitForTimeout(30); }
    res.steer = await sample(1000);
    // the second finger down: dive
    for (let s = 1; s <= 4; s++) { await T('touchMove', [{ ...L1, y: L1.y - 60 }, { ...R1, y: R1.y + 15 * s }]); await page.waitForTimeout(30); }
    res.dive = await sample(900);
    await T('touchEnd', [{ ...L1, y: L1.y - 60 }]); await page.waitForTimeout(30); await T('touchEnd', []);
    await page.waitForTimeout(300);
    await place(); await page.waitForTimeout(200);
    await T('touchStart', [L1]); for (let s = 1; s <= 4; s++) { await T('touchMove', [{ ...L1, y: L1.y - 15 * s }]); await page.waitForTimeout(30); }
    await cruising();
    const g = sample(2600); await page.tap('#btnA');
    res.gallop = await g;
    res.glog = await R(() => { const Rd = window.__ch3.parts.ride; return { log: Rd.log.slice(-4), st: window.__dive.input.state.moveY, open: window.__ch3.parts.story.open, e: Rd.energy }; });
    await T('touchEnd', []);
    await page.tap('#ch3-mount'); await page.waitForTimeout(400); res.off = await R(() => !window.__ch3.parts.ride.mounted);
    await page.waitForTimeout(300); await pillOn();
    await page.tap('#ch3-mount'); await until(() => window.__ch3.parts.ride.riding, 3000); res.on = await R(() => window.__ch3.parts.ride.riding);
  } else {
    await page.keyboard.down('KeyW'); res.go = await sample(4500);
    await page.keyboard.down('KeyD'); res.steer = await sample(1000); await page.keyboard.up('KeyD');
    await page.keyboard.down('ArrowDown'); res.dive = await sample(700); await page.keyboard.up('ArrowDown');
    await page.keyboard.up('KeyW'); await page.waitForTimeout(300);
    await place(); await page.waitForTimeout(200);
    await page.keyboard.down('KeyW'); await cruising();
    const g = sample(2600); await page.keyboard.press('Space'); res.gallop = await g;
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyQ'); await page.waitForTimeout(400); res.off = await R(() => !window.__ch3.parts.ride.mounted);
    await page.waitForTimeout(300); await pillOn();
    await page.keyboard.press('KeyQ'); await until(() => window.__ch3.parts.ride.riding, 3000); res.on = await R(() => window.__ch3.parts.ride.riding);
  }
  console.log(JSON.stringify(res));
  L.check('left thumb / W: it goes, 9 m/s', Math.abs(res.go.max - 9) < 0.1 && res.go.riding, JSON.stringify(res.go));
  L.check('right thumb / D: it steers (right)', res.steer.dyaw < -0.6, JSON.stringify(res.steer));
  L.check('right thumb down / the down arrow: it dives', res.dive.minPitch < -0.3, JSON.stringify(res.dive));
  L.check('DASH / Space: a gallop (16 m/s, a pip)', res.gallop.max > 15.5 && res.gallop.pips === 2, JSON.stringify(res.gallop));
  L.check('the pill / Q: hop off, hop on', res.off && res.on, JSON.stringify([res.off, res.on]));
  // taming with real input: lean against five bucks as a player would (right thumb / keys), about 0.25 s into each tell
  await L.gotoWV(page, h, L.seed6('catch', { trust: 0 }));
  await L.dive(page, 'snorkel');
  await R(() => { const c = window.__ch3, p = c.parts, P = window.__dive.P, w = p.stallion.wild[0], wd = c.C.L.weeds[1]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.patch({ talked: [...new Set([...(c.ch3.s.talked || []), 'tip-tame'])] }); c.ch3.setStep('tame'); p.tame.start(w, {}); });
  const KEY = { left: 'KeyD', right: 'KeyA', breach: 'KeyW', dive: 'KeyS' }, DIR = { left: [1, 0], right: [-1, 0], breach: [0, -1], dive: [0, 1] };
  let goods = 0, judged = 0;
  for (let k = 0; k < 5; k++) {
    const tell = await page.waitForFunction(() => { const t = window.__ch3.parts.tame; return t.state === 'tell' && t.phaseT > 0.2 ? t.buck : false; }, null, { timeout: 15000, polling: 16 }).then((x) => x.jsonValue()).catch(() => null);
    if (!tell) break;
    const n0 = await R(() => window.__ch3.parts.tame.log.filter((l) => l.ev === 'judge').length);
    if (mobile) { const [dx, dy] = DIR[tell]; await T('touchStart', [R1]); for (let s = 1; s <= 3; s++) { await T('touchMove', [{ ...R1, x: R1.x + 18 * s * dx, y: R1.y + 18 * s * dy }]); await page.waitForTimeout(16); } }
    else await page.keyboard.down(KEY[tell]);
    await page.waitForFunction((n0) => window.__ch3.parts.tame.log.filter((l) => l.ev === 'judge').length > n0, n0, { timeout: 4000, polling: 16 }).catch(() => null);
    if (mobile) await T('touchEnd', []); else await page.keyboard.up(KEY[tell]);
    const j = await R(() => window.__ch3.parts.tame.log.filter((l) => l.ev === 'judge').slice(-1)[0]);
    if (j) { judged++; if (j.good) goods++; }
  }
  console.log('tame real:', goods, '/', judged);
  L.check('taming by real input: the leans count (4 of 5 or better)', judged >= 5 && goods >= 4, `${goods}/${judged}`);
  L.summary(h);
};
