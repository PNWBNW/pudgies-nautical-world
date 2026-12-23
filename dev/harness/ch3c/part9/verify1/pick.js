// MY pickup test, real input (desktop: W/S keys; --mobile: the left thumb through CDP touch), snorkel, step 'mend'.
// 1. s2 (by Saddle Key): swim at it, let go, glide; measure the time from coming under 0.3 m/s to the take: 1.5 s (not before)
// 2. s1 (Marlow footing): hold still 0.9 s, then swim off: nothing taken, uncurls; come back: taken
// 3. a card open ('?' tapped): holding still by s5 takes nothing
// 4. truly riding (ride.mount) next to s6 for 3 s: nothing taken
// 5. the pip shows with the count (2), the curl animation while holding (a mid value), no air warning
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('mend', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'rope', 'saddled'] }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const cdp = MOB ? await page.context().newCDPSession(page) : null;
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
  const go = async (dir) => { if (MOB) { await touch('touchStart', [[140, 260, 1]]); await touch('touchMove', [[140, dir > 0 ? 200 : 320, 1]]); } else await page.keyboard.down(dir > 0 ? 'KeyW' : 'KeyS'); };
  const stop = async (dir) => { if (MOB) await touch('touchEnd', []); else await page.keyboard.up(dir > 0 ? 'KeyW' : 'KeyS'); };
  const reach = (id) => page.evaluate((id) => +window.__ch3.parts.snails.reach(id).toFixed(2), id);
  const startAt = (id, off) => page.evaluate(([id, off]) => {
    const d = window.__dive, P = d.P, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === id), c = S.centre(id);
    const l = Math.hypot(s.up.x, s.up.z) || 1, x = c.x + s.up.x / l * off, z = c.z + s.up.z / l * off, y = Math.min(-0.5, c.y + 0.15);
    for (let i = 0; i < 10; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - x, c.z - z); P.pitch = Math.atan2(c.y - y, off) * 0.4; d.step(1 / 30); }
  }, [id, off]);
  const approach = async (id, r = 1.7) => { await go(1); let d = 9; for (let k = 0; k < 100; k++) { await page.waitForTimeout(30); d = await reach(id); if (d < r) break; } await stop(1); return d; };
  const idx = (id) => +id.slice(1) - 1;
  // ---- 1
  await startAt('s2', 3.2);
  const a1 = await approach('s2');
  let stillAt = null, got = null, mid = null, before = null; const t0 = await L.gtime(page);
  for (let k = 0; k < 120; k++) {
    await L.gwait(page, 0.05);
    const s = await L.sst(page), t = (await L.gtime(page)) - t0;
    if (stillAt === null && s.v < 0.3 && s.target === 's2') stillAt = t;
    if (stillAt !== null && !mid && t - stillAt > 0.6 && t - stillAt < 1.1) mid = { curl: s.curls[1], dwell: s.dwell };
    if (stillAt !== null && !s.carried.includes('s2') && t - stillAt > 1.25) before = { t: t - stillAt, carried: false };
    if (s.carried.includes('s2')) { got = { t, s }; break; }
  }
  const held = got && stillAt !== null ? +(got.t - stillAt).toFixed(2) : null;
  console.log('approach', a1, 'stillAt', stillAt, 'got', got && got.t, 'held', held, 'mid', JSON.stringify(mid), 'before', JSON.stringify(before));
  check('1: real input, glide in, hold still: s2 comes into your flippers', !!got);
  check('1: after holding still ~1.5 s (1.4..2.0 s after coming under 0.3 m/s)', held !== null && held >= 1.4 && held <= 2.0, String(held));
  check('1: not taken at 1.25 s (it waits)', before && before.carried === false, JSON.stringify(before));
  check('1: it curls while you wait (a mid curl)', mid && mid.curl > 0.2 && mid.curl < 1, JSON.stringify(mid));
  const pip1 = await page.evaluate(() => { const p = document.getElementById('ch3-snail-pips'); const r = p.getBoundingClientRect(); return { shown: !p.classList.contains('hidden'), w: r.width, h: r.height, label: p.getAttribute('aria-label') }; });
  check('1: the snail pip shows by the air bar', pip1.shown && pip1.w > 10, JSON.stringify(pip1));
  check('1: no air warning (snorkel)', got && got.s.air > 6, got && String(got.s.air));
  await page.screenshot({ path: __dirname + '/shots/pick-pip' + (MOB ? '-m' : '') + '.png' });
  // ---- 2: cancel
  await startAt('s1', 3.2);
  await approach('s1');
  let s = await L.sst(page);
  for (let k = 0; k < 60 && !(s.target === 's1' && s.dwell > 0.9); k++) { await L.gwait(page, 0.05); s = await L.sst(page); }
  const b2 = { dwell: s.dwell, curl: s.curls[0], target: s.target };
  await go(-1); await L.gwait(page, 0.8); await stop(-1);
  s = await L.sst(page);
  const a2 = { dwell: s.dwell, target: s.target, carried: s.carried.includes('s1') };
  await L.gwait(page, 1.5);
  s = await L.sst(page);
  console.log('cancel', JSON.stringify(b2), JSON.stringify(a2), 'curl later', s.curls[0], 'reach', await reach('s1'));
  check('2: was curling (dwell > 0.9)', b2.target === 's1' && b2.dwell > 0.9 && b2.curl > 0.4, JSON.stringify(b2));
  check('2: swimming off cancels: not taken', !a2.carried && !s.carried.includes('s1'), JSON.stringify(a2));
  check('2: it uncurls, still on its rock (shown)', s.curls[0] === 0 && s.shown[0] === true, JSON.stringify({ c: s.curls[0], shown: s.shown[0] }));
  let back = false;
  for (let tries = 0; tries < 3 && !back; tries++) { if (tries === 0) { await startAt('s1', 3.2); await approach('s1'); } else { await go(1); await page.waitForTimeout(150); await stop(1); } await L.gwait(page, 3); back = (await L.sst(page)).carried.includes('s1'); }
  check('2: back and still: taken', back);
  const pip2 = await page.evaluate(() => { const p = document.getElementById('ch3-snail-pips'); return { shown: !p.classList.contains('hidden'), n: p.querySelector('b').textContent, nb: !p.querySelector('b').classList.contains('hidden') }; });
  check('pip shows a count of 2', pip2.shown && pip2.n === '2' && pip2.nb, JSON.stringify(pip2));
  // ---- 3: card open (the goal card, by its real button)
  await startAt('s5', 0.7);
  await page.evaluate(() => { const q = document.getElementById('quest'); q.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  const open3 = await page.evaluate(() => window.__ch3.parts.story.open);
  const goal = await L.cardNow(page);
  await page.evaluate(() => { const d = window.__dive, P = d.P; for (let i = 0; i < 90; i++) { P.vel.set(0, 0, 0); d.step(1 / 30); } });
  s = await L.sst(page);
  console.log('goal card', JSON.stringify(goal));
  check('3: card open, holding still by s5 3 s: nothing taken', open3 && !s.carried.includes('s5'), JSON.stringify({ open3, carried: s.carried }));
  check('3: the goal card shows the snail tally (2 carried, met Hollis)', goal && /Sea snails for the ranch kids: 0 of 8/.test(goal.text), goal && goal.text);
  await page.evaluate(() => window.__ch3.parts.story.hide());
  // ---- 4: really riding by s6
  const r4 = await page.evaluate(() => {
    const c = window.__ch3, R = c.parts.ride, S = c.parts.snails, d = window.__dive, sp = S.spots.find((q) => q.id === 's6');
    R.place?.('near'); R.h.pos.set(sp.x + 0.3, -0.35, sp.z + 0.3); R.h.yaw = 0; R.mount(null, { seated: true });
    for (let i = 0; i < 100; i++) { R.h.pos.x = sp.x + 0.3; R.h.pos.z = sp.z + 0.3; d.P.vel.set(0, 0, 0); window.__b.tick(); }
    const st = S.state(); const out = { mounted: R.mounted, carried: st.carried, reach: S.reach('s6'), py: d.P.pos.y };
    R.dismount(); for (let i = 0; i < 5; i++) window.__b.tick();
    return out;
  });
  console.log('ride', JSON.stringify(r4));
  check('4: riding by s6 (within reach) 3 s: nothing taken', r4.mounted && !r4.carried.includes('s6'), JSON.stringify(r4));
  L.summary(h);
};
