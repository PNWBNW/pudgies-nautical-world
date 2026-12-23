// probe: ride home into the barn door, watch the walk in (shots), the stall view, the three jobs
const L = require('../lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('rideback', {}, L.STAL('Pickle', 'coral', 1)));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const shot = (n) => page.screenshot({ path: __dirname + '/../shots/probe-' + n + '.png', scale: 'css' });
  const r = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, B = window.__b, wb = c.C.L.wetBarn;
    const hh = p.ride.h; hh.pos.set(wb.door.x - 14, -1.5, wb.door.z); hh.yaw = Math.PI / 2;
    P.pos.set(hh.pos.x - 2, -0.5, hh.pos.z);
    p.ride.mount(null, { seated: true });
    for (let i = 0; i < 10; i++) d.step(1 / 30);
    B.bot = true; B.thr = 1;
    let T = 0; while (p.ride.mounted && T < 10) { B.tick(); T += 1 / 30; }
    B.bot = false;
    return { T, step: c.ch3.s.step, mode: p.ride.mode, pos: [hh.pos.x, hh.pos.y, hh.pos.z], P: [P.pos.x, P.pos.y, P.pos.z] };
  });
  console.log(JSON.stringify(r));
  await shot('home');
  for (let k = 0; k < 6; k++) {
    const q = await page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, hh = p.ride.h; if (p.story.open) p.story.hide(); for (let i = 0; i < 30; i++) { P.pos.set(hh.pos.x - 5, -3.0, hh.pos.z - 4.5); P.vel.set(0, 0, 0); P.yaw = Math.atan2(hh.pos.x - P.pos.x, hh.pos.z - P.pos.z); P.pitch = -0.2; d.step(1 / 30); } return { mode: p.ride.mode, pos: [hh.pos.x, hh.pos.y, hh.pos.z].map((v) => +v.toFixed(2)), pitch: +hh.pitch.toFixed(2) }; });
    console.log(JSON.stringify(q));
    if (k === 1 || k === 3) await shot('walk' + k);
  }
  const s = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, J = p.care.jobPoint;
    for (let i = 0; i < 30; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; P.pitch = -0.15; d.step(1 / 30); }
    return { mode: p.ride.mode, word: c.C.act.word, step: c.ch3.s.step, ticks: !document.getElementById('ch3-ticks').classList.contains('hidden'), marks: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => b.getAttribute('aria-label')) };
  });
  console.log(JSON.stringify(s));
  await shot('stall');
  const s2 = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, J = p.care.jobPoint, wb = c.C.L.wetBarn;
    for (let i = 0; i < 30; i++) { P.pos.set(J.x - 3, J.y + 0.6, J.z + 2.5); P.vel.set(0, 0, 0); P.yaw = Math.atan2(wb.x1 - 2 - P.pos.x, wb.stall.z - P.pos.z); P.pitch = -0.25; d.step(1 / 30); }
    return 1;
  });
  await shot('stall2');
  L.summary(h);
};
