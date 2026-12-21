// Stills for review (844x390, CSS pixels): a tell while taming, the names card, the first ride at the top, a gallop,
// riding under, the rider in the saddle up close (calm, cruise, gallop), fresh and tired side by side, brushing in the
// stall, corral #1 with the tack on.
// node harness.js ch3c/part6/shots.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), sfx = mobile ? '-m' : '';
  await page.setViewportSize({ width: 844, height: 390 });
  const shot = (n) => page.screenshot({ path: __dirname + '/shots/' + n + sfx + '.png', scale: 'css' });
  const step = (n) => page.evaluate((n) => { const d = window.__dive; for (let i = 0; i < n; i++) d.step(1 / 30); }, n);
  // taming: a tell
  await L.gotoWV(page, h, L.seed6('catch', { trust: 0, talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }));
  await L.dive(page, 'snorkel');
  await page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, w = p.stallion.wild[1], wd = c.C.L.weeds[1]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - 2.5, w.pos.y + 0.6, w.pos.z); P.yaw = Math.PI / 2; P.vel.set(0, 0, 0); d.step(1 / 30); } P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); p.tame.start(w, {}); let k = 0; while (!(p.tame.state === 'tell' && p.tame.phaseT > 0.45) && k++ < 400) d.step(1 / 30); });
  await shot('tame-tell');
  await page.evaluate(() => { const d = window.__dive, t = window.__ch3.parts.tame; let k = 0; while (!(t.state === 'strike' && t.phaseT > 0.3) && k++ < 100) d.step(1 / 30); });
  await shot('tame-strike');
  await page.evaluate(() => { const d = window.__dive, t = window.__ch3.parts.tame; t.tameNow(); for (let i = 0; i < 50; i++) d.step(1 / 30); });
  await shot('tame-nuzzle');
  await step(30);
  await shot('names');
  await page.evaluate(() => { document.querySelector('#ch3-name-pick button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  // the first ride: at the top, cruising; then a gallop; then under
  const lane = () => page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive; if (R.riding) R.dismount(); R.place('near'); R.h.pos.set(-150, -1.48, -150); R.h.yaw = 0.4; R.mount(null, { seated: true }); });
  const drive = (secs, o = {}) => page.evaluate(([secs, o]) => { const d = window.__dive, st = d.input.state, poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = o.my ?? 1; st.lookY = o.ly || 0; st.lookX = o.lx || 0; st.moveX = 0; st.lookIdle = o.ly ? 0 : 2; st.lookDX = 0; st.lookDY = 0; }; for (let i = 0; i < secs * 30; i++) { if (o.gallop && i === o.gallop) st.a.pressed = true; d.step(1 / 30); } d.input.poll = poll0; }, [secs, o]);
  await lane(); await drive(3);
  await shot('ride-top');
  await drive(0.6, { gallop: 1 });
  await shot('ride-gallop');
  await lane(); await drive(1.4, { ly: -1 }); await drive(1.5, { ly: 0, my: 1 });
  await shot('ride-under');
  // the rider up close: a side view (a test camera, after the game's own)
  // a side view up close: the game's loop is held (its render a no-op) while the still is taken
  const close = async (n, side = 1, dist = 5.2) => {
    await page.evaluate(([side, dist]) => { const c = window.__ch3, R = c.parts.ride, d = window.__dive, cam = d.camera, h = R.h; d.step(1 / 30); const r0 = d.renderer.render.bind(d.renderer); window.__r0 = r0; cam.position.set(h.pos.x + Math.cos(h.yaw) * dist * side, h.pos.y + 1.1, h.pos.z - Math.sin(h.yaw) * dist * side); cam.lookAt(h.pos.x, h.pos.y + 0.8, h.pos.z); cam.updateMatrixWorld(); r0(d.scene, cam); d.renderer.render = () => {}; }, [side, dist]);
    await shot(n);
    await page.evaluate(() => { window.__dive.renderer.render = window.__r0; });
  };
  await lane(); await drive(0.5, { my: 0 });
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride; R.h.pos.y = -2.6; });
  await drive(0.2, { my: 0, ly: 0 });
  await close('seat-calm');
  await drive(2.5, { my: 1, ly: -0.05 }); await close('seat-cruise');
  await drive(0.5, { my: 1, gallop: 1, ly: -0.05 }); await close('seat-gallop');
  // fresh and tired, side by side: hop off and look at it
  const look = (e) => page.evaluate((e) => { const c = window.__ch3, R = c.parts.ride, d = window.__dive, P = d.P; if (R.riding) R.dismount(); R.energy = e; R.place('near'); R.h.pos.set(-150, -2.6, -150); R.h.yaw = Math.PI / 2; for (let i = 0; i < 60; i++) { P.pos.set(-150, -2.4, -144.5); P.yaw = Math.PI; P.pitch = -0.05; P.vel.set(0, 0, 0); R.h.pos.set(-150, -2.6, -150); d.step(1 / 30); } }, e);
  await look(1); await close('mood-fresh', 1, 6);
  await look(0.1); await close('mood-tired', 1, 6);
  // the stall: brushing
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'tip-care', 'fed'] }, L.STAL('Pickle', 'coral', 1)));
  await L.dive(page, 'snorkel');
  await page.evaluate(() => { const d = window.__dive, P = d.P, st = d.input.state, J = window.__ch3.parts.care.jobPoint; for (let i = 0; i < 20; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2 + 0.3; P.pitch = -0.2; d.step(1 / 30); } st.b.pressed = true; st.b.down = true; for (let i = 0; i < 40; i++) { st.b.down = true; P.pos.copy(J); P.vel.set(0, 0, 0); d.step(1 / 30); } });
  await shot('stall-brush');
  await page.evaluate(() => { const d = window.__dive, st = d.input.state, P = d.P, J = window.__ch3.parts.care.jobPoint; for (let i = 0; i < 30; i++) { st.b.down = true; P.pos.copy(J); d.step(1 / 30); } st.b.down = false; window.__ch3.parts.care.bedNow(); for (let i = 0; i < 20; i++) d.step(1 / 30); });
  await shot('stall-done');
  // corral #1, tack on
  await page.evaluate(() => { const c = window.__ch3, d = window.__dive, P = d.P, cr = c.C.L.corrals.find((k) => k.id === 1); c.parts.story.hide(); c.parts.ride.place('corral'); for (let i = 0; i < 90; i++) { P.pos.set(cr.x - 6, cr.y + 2.6, cr.z - 3); P.yaw = Math.atan2(c.parts.ride.h.pos.x - P.pos.x, c.parts.ride.h.pos.z - P.pos.z); P.pitch = -0.1; P.vel.set(0, 0, 0); d.step(1 / 30); } });
  await shot('corral-tack');
  L.summary(h);
};
