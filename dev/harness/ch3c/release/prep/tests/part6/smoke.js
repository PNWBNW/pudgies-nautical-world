// smoke: the three parts load; tame a wild stallion (forced), name it, ride, bring it home, the three jobs.
const L = require('./lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('catch'));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r1 = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P;
    const out = { parts: ['tame', 'ride', 'care'].map((k) => !!p[k]) };
    const w = p.stallion.wild[0];
    P.pos.set(w.pos.x, w.pos.y + 1, w.pos.z);
    p.sneak && p.stallion.claim?.(w, 'tame');
    p.tame.start(w, {});
    for (let i = 0; i < 60; i++) d.step(1 / 30);
    out.state = p.tame.state; out.busy = p.tame.busy;
    out.tamed = p.tame.tameNow();
    for (let i = 0; i < 90; i++) d.step(1 / 30);
    out.card = document.getElementById('story-title').textContent;
    out.names = [...document.querySelectorAll('#story-text button')].map((b) => b.textContent);
    out.inputs = document.querySelectorAll('input, textarea, [contenteditable]').length;
    return out;
  });
  console.log(JSON.stringify(r1));
  await page.screenshot({ path: __dirname + '/shots/smoke-name.png', scale: 'css' });
  const r2 = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P;
    const b = document.querySelector('#story-text button'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    for (let i = 0; i < 30; i++) d.step(1 / 30);
    return { step: c.ch3.s.step, ranch: c.ch3.ranch.stallion, mounted: p.ride.mounted, mode: p.ride.mode, open: p.story.open };
  });
  console.log(JSON.stringify(r2));
  await page.screenshot({ path: __dirname + '/shots/smoke-ride.png', scale: 'css' });
  const r3 = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, st = d.input.state, B = window.__b;
    if (p.story.open) p.story.hide();
    // ride forward 3 s
    const x0 = p.ride.h.pos.x, z0 = p.ride.h.pos.z;
    B.bot = true; B.thr = 1;
    for (let i = 0; i < 90; i++) B.tick();
    B.bot = false; B.thr = 0;
    return { speed: p.ride.speed, moved: Math.hypot(p.ride.h.pos.x - x0, p.ride.h.pos.z - z0), y: p.ride.h.pos.y, pen: [P.pos.x, P.pos.y, P.pos.z] };
  });
  console.log(JSON.stringify(r3));
  await page.screenshot({ path: __dirname + '/shots/smoke-ride2.png', scale: 'css' });
  // home: put the stallion by the door and ride in
  const r4 = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, B = window.__b, wb = c.C.L.wetBarn;
    const hh = p.ride.h; hh.pos.set(wb.door.x - 10, -1.5, wb.door.z);
    // set ride yaw facing +x: steer by setting internal? use dismount/mount
    p.ride.dismount(); p.ride.mount(null, { seated: true });
    for (let i = 0; i < 5; i++) d.step(1 / 30);
    B.bot = true; B.thr = 1;
    let T = 0; while (p.ride.mounted && T < 10) { B.tick(); T += 1 / 30; }
    B.bot = false;
    for (let i = 0; i < 30 * 8; i++) d.step(1 / 30);
    return { step: c.ch3.s.step, mode: p.ride.mode, hpos: [hh.pos.x, hh.pos.y, hh.pos.z], yaw: hh.yaw };
  });
  console.log(JSON.stringify(r4));
  const r5 = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, B = window.__b, care = p.care;
    if (p.story.open) p.story.hide();
    const J = care.jobPoint;
    for (let i = 0; i < 20; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = -Math.PI / 2 + Math.PI; d.step(1 / 30); }
    const o = { word: c.C.act.word, ticks: !document.getElementById('ch3-ticks').classList.contains('hidden') };
    return o;
  });
  console.log(JSON.stringify(r5));
  await page.screenshot({ path: __dirname + '/shots/smoke-stall.png', scale: 'css' });
  L.summary(h);
};
