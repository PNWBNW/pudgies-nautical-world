// Exit: "The hold-still pickup works on the snorkel and with --mobile". Real input only for the verbs (W/S on desktop;
// --mobile: the left thumb through CDP touch). Swim up to a snail, let go and hold still beside it: it curls up over
// 1.5 s and lets go into your flippers (the pip). Swim off part-way through: it uncurls, nothing taken, nothing hurt;
// come back and hold still: it comes. Not while riding.
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed9({}));
  await L.dive(page, 'snorkel');
  const cdp = MOB ? await page.context().newCDPSession(page) : null;
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
  const go = async (dir) => { if (MOB) { await touch('touchStart', [[150, 250, 1]]); await touch('touchMove', [[150, dir > 0 ? 190 : 310, 1]]); } else await page.keyboard.down(dir > 0 ? 'KeyW' : 'KeyS'); };
  const stop = async (dir) => { if (MOB) await touch('touchEnd', []); else await page.keyboard.up(dir > 0 ? 'KeyW' : 'KeyS'); };
  const S = () => page.evaluate(() => { const d = window.__dive, S = window.__ch3.parts.snails; return { ...S.state(), v: +d.P.vel.length().toFixed(3), air: +d.P.air.toFixed(1), y: +d.P.pos.y.toFixed(2) }; });
  const dist = (id) => page.evaluate((id) => +window.__ch3.parts.snails.reach(id).toFixed(2), id);
  // start 3.5 m off a snail's face, at its height, facing it, still
  const startAt = (id, off = 3.5) => page.evaluate(([id, off]) => {
    const d = window.__dive, P = d.P, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === id), c = S.centre(id);
    const ux = s.up.x, uz = s.up.z, l = Math.hypot(ux, uz) || 1;
    const x = c.x + (ux / l) * off, z = c.z + (uz / l) * off, y = Math.min(-0.6, c.y + 0.1);
    for (let i = 0; i < 10; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - x, c.z - z); P.pitch = Math.atan2(c.y - y, off) * 0.5; d.step(1 / 30); }
    return { x, y, z };
  }, [id, off]);
  // swim at it (real input) until within r, then let go and glide in (the way a thumb does it: you coast a metre or two)
  const approach = async (id, r = 2.0) => {
    await go(1); let d = 9, k = 0;
    while (k++ < 80) { await page.waitForTimeout(40); d = await dist(id); if (d < r) break; }
    await stop(1);
    return d;
  };
  // ---- 1: swim up, hold still, it comes
  const T1 = 's3';
  await startAt(T1);
  const d1 = await approach(T1);
  const t0 = await page.evaluate(() => window.__dive.G.time);
  let mid = null, got = null; const vs = [];
  for (let k = 0; k < 60; k++) {
    await L.gwait(page, 0.1);
    const s = await S(); const t = (await page.evaluate(() => window.__dive.G.time)) - t0;
    vs.push([t, s.v]);
    if (!mid && s.dwell > 0.5 && s.dwell < 1.3) mid = { t: +t.toFixed(2), curl: s.curls[2], dwell: s.dwell, v: s.v };
    if (s.carried.includes(T1)) { got = { t: +t.toFixed(2), s }; break; }
  }
  const vLast = got ? Math.max(...vs.filter(([t]) => t > got.t - 1.4 && t < got.t - 0.05).map(([, v]) => v)) : 9;
  console.log('approach', d1, 'mid', JSON.stringify(mid), 'got', got && got.t, 'v over the last 1.3 s', vLast);
  check(`${MOB ? 'thumb' : 'W'} at the snail, let go: you glide in and come to rest (under 0.3 m/s) on the snorkel`, vLast < 0.3 && got, `v ${vLast}`);
  check('it curls up while you hold still (part-way through)', mid && mid.curl > 0.25 && mid.curl < 1, JSON.stringify(mid));
  check('held still 1.5 s: it lets go into your flippers (no button)', got && got.t >= 1.5 && got.t < 5, got ? got.t + ' s after letting go' : 'not taken');
  check('the snail pip shows', await page.evaluate(() => !document.getElementById('ch3-snail-pips').classList.contains('hidden')));
  check('no air warning on the snorkel through it', got && got.s.air > 6, got ? String(got.s.air) : '');
  // ---- 2: swim off part-way: nothing taken, it uncurls
  const T2 = 's4';
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await startAt(T2);
  console.log('approach2', await approach(T2));
  let s = await S();
  for (let k = 0; k < 40 && s.dwell < 0.9; k++) { await L.gwait(page, 0.1); s = await S(); }
  console.log('glided to', await dist(T2));
  const before = { dwell: s.dwell, curl: s.curls[3] };
  await go(-1); await L.gwait(page, 0.7); await stop(-1);
  s = await S();
  const after = { dwell: s.dwell, curl: s.curls[3], carried: s.carried.includes(T2), target: s.target };
  await L.gwait(page, 1.6);
  s = await S();
  console.log('cancel', JSON.stringify(before), JSON.stringify(after), 'later curl', s.curls[3]);
  check('a second in, it is curling', before.curl > 0.4 && before.dwell > 0.7, JSON.stringify(before));
  check(`${MOB ? 'thumb back' : 'S'}: swimming off stops it, nothing taken`, !after.carried && after.dwell < 0.2 && !s.carried.includes(T2), JSON.stringify(after));
  check('it uncurls on its own (nothing hurt)', s.curls[3] === 0, String(s.curls[3]));
  // come back, hold still: it comes
  // (as a thumb would: swim back at it, let go; if you glide short, a nudge more)
  await startAt(T2, 3.5);
  for (let tries = 0; tries < 3; tries++) {
    if (tries === 0) await approach(T2); else { await go(1); await page.waitForTimeout(120); await stop(1); }
    await L.gwait(page, 3.0);
    s = await S(); if (s.carried.includes(T2)) break;
  }
  check('back beside it and still: it comes', s.carried.includes(T2), JSON.stringify(s.carried));
  // ---- 3: not while riding (the stallion's seat: no snail comes off a rock under a gallop)
  const T3 = 's6';
  await startAt(T3, 0.8);
  const ridden = await page.evaluate(() => { const parts = window.__ch3.parts, R = parts.ride; parts.ride = { mounted: true, h: R.h }; const d = window.__dive; for (let i = 0; i < 70; i++) { d.P.vel.set(0, 0, 0); d.step(1 / 30); } const got = parts.snails.state().carried.includes('s6'); parts.ride = R; return got; });
  check('riding: no hold-still pickup', ridden === false, String(ridden));
  L.summary(h);
};
