// Stills to judge by eye (844x390 CSS px): taming tells (each buck) in the game's own fixed camera; the naming card; the
// first ride in the game's own camera (cruise, gallop, a turn, under); the rider seated at the SURFACE (where riding
// happens) from the side, the front three-quarter, above and below; fresh vs tired at the stall; the stall jobs; the
// saddle card. Also prints the penguin's scale riding vs swimming and the seat error.
// node harness.js ch3c/part6/verify1/v-shots.js [--mobile]
const L = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), sfx = mobile ? '-m' : '';
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const dir = __dirname + '/shots/';
  // render the game's own view now, hold it, screenshot, release
  const snap = async (n, camFn) => {
    await page.evaluate((camFn) => { const d = window.__dive; const r0 = d.renderer.render.bind(d.renderer); window.__r0 = r0; let cam = d.camera; if (camFn) { cam = d.camera.clone(); (new Function('cam', 'd', 'c', camFn))(cam, d, window.__ch3); cam.updateMatrixWorld(); } r0(d.scene, cam); d.renderer.render = () => {}; }, camFn || null);
    await page.screenshot({ path: dir + n + sfx + '.png', scale: 'css' });
    await page.evaluate(() => { window.__dive.renderer.render = window.__r0; });
  };
  const ev = (f, a) => page.evaluate(f, a);
  const info = {};
  // ---------- taming: each kind of tell ----------
  await L.gotoWV(page, h, L.seed6('catch', { trust: 0, talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  await ev(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, w = p.stallion.wild[3], wd = c.C.L.weeds[0]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - 2.5, w.pos.y + 0.6, w.pos.z); P.yaw = Math.PI / 2; P.vel.set(0, 0, 0); d.step(1 / 30); } P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); p.tame.start(w, {}); window.__w = w; });
  const seen = new Set();
  for (let k = 0; k < 40 && seen.size < 4; k++) {
    const b = await ev(() => { const d = window.__dive, t = window.__ch3.parts.tame; let n = 0; while (!(t.state === 'tell' && t.phaseT >= 0.45) && n++ < 400) { const s = t.state; d.step(1 / 30); if (!t.busy) return null; } return t.buck; });
    if (!b) break;
    if (!seen.has(b)) { seen.add(b); await snap('tell-' + b); }
    // lean right so it doesn't slide off
    await ev(() => { const d = window.__dive, t = window.__ch3.parts.tame, st = d.input.state, poll0 = d.input.poll; const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] }; const [x, y] = LEAN[t.buck]; d.input.poll = (dt) => { poll0(dt); st.lookX = x; st.lookY = y; }; let n = 0; while ((t.state === 'tell' || t.state === 'strike') && n++ < 60) d.step(1 / 30); d.input.poll = poll0; });
    if (k === 1) await snap('tame-strike-arc');
  }
  info.tells = [...seen];
  await ev(() => { const d = window.__dive, t = window.__ch3.parts.tame; t.tameNow(); for (let i = 0; i < 60; i++) d.step(1 / 30); });
  await page.waitForTimeout(400);
  await snap('names-card');
  info.nameButtons = await ev(() => [...document.querySelectorAll('#ch3-name-pick button')].map((b) => { const r = b.getBoundingClientRect(); return [b.textContent, Math.round(r.width), Math.round(r.height), Math.round(r.bottom), innerHeight]; }));
  if (mobile) await page.tap('#ch3-name-pick button:nth-child(3)'); else await page.click('#ch3-name-pick button:nth-child(3)');
  await page.waitForTimeout(300);
  // ---------- the first ride, the game's own camera ----------
  const drive = (secs, o = {}) => ev(([secs, o]) => { const d = window.__dive, st = d.input.state, poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = o.my ?? 1; st.lookY = o.ly || 0; st.lookX = o.lx || 0; st.moveX = 0; st.lookIdle = (o.ly || o.lx) ? 0 : 2; st.lookDX = 0; st.lookDY = 0; }; for (let i = 0; i < secs * 30; i++) { if (o.gallop && i === o.gallop) st.a.pressed = true; d.step(1 / 30); } d.input.poll = poll0; }, [secs, o]);
  info.first = await ev(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive; return { riding: R.riding, step: c.ch3.s.step, scale: d.penguin.root.scale.toArray(), y: R.h.pos.y }; });
  await drive(1.2); await snap('ride-first-1s');
  await drive(2.5); await snap('ride-cruise');
  await drive(0.5, { gallop: 1 }); await snap('ride-gallop');
  await drive(1.0, { lx: 0.8 }); await snap('ride-turn');
  await drive(1.6, { ly: -1 }); await drive(0.8, { ly: 0 }); await snap('ride-under');
  await drive(4, {}); 
  // the seat, at the surface, cruising: side, front 3/4, from above, from below
  await ev(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive; if (R.riding) R.dismount(); for (let i = 0; i < 3; i++) d.step(1 / 30); R.place('near'); R.h.pos.set(-150, -0.85, -150); R.h.yaw = 0.5; R.mount(null, { seated: true }); });
  await drive(2.5);
  info.seat = await ev(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive, h = R.h, pg = d.penguin; const V = pg.root.position.constructor; const s = new V(); h.s.seatAnchor.getWorldPosition(s); const bb = new (window.__ch3.C.scene.constructor === undefined ? Object : Object)(); return { rootY: +pg.root.position.y.toFixed(2), seatY: +s.y.toFixed(2), d: +pg.root.position.distanceTo(s).toFixed(2), scale: pg.root.scale.toArray(), stalY: +h.pos.y.toFixed(2), Py: +d.P.pos.y.toFixed(2) }; });
  const around = (ax, up, dist) => `const h = c.parts.ride.h; const a = h.yaw + ${ax}; cam.position.set(h.pos.x + Math.sin(a) * ${dist}, h.pos.y + ${up}, h.pos.z + Math.cos(a) * ${dist}); cam.lookAt(h.pos.x, h.pos.y + 0.7, h.pos.z);`;
  await snap('seat-side', around('Math.PI / 2', 0.9, 5.5));
  await snap('seat-front34', around('0.6', 1.2, 5.5));
  await snap('seat-back34', around('Math.PI - 0.5', 1.4, 5.5));
  await snap('seat-above', around('Math.PI', 6, 2.0));
  await snap('seat-below', around('Math.PI / 2', -3.2, 3.5));
  // fresh vs tired: standing still beside you, the game's camera behind you looking at it
  for (const [n, e] of [['fresh', 1], ['tired', 0.2]]) {
    await ev((e) => { const c = window.__ch3, R = c.parts.ride, d = window.__dive, P = d.P; if (R.riding) R.dismount(); R.energy = e; R.place('near'); for (let i = 0; i < 90; i++) { R.h.pos.set(-150, -1.6, -150); P.pos.set(-150, -1.2, -144.5); P.yaw = Math.PI; P.pitch = -0.05; P.vel.set(0, 0, 0); d.step(1 / 30); } }, e);
    await snap('mood-' + n, `const h = c.parts.ride.h; cam.position.set(h.pos.x + 4.5, h.pos.y + 1.0, h.pos.z + 2.5); cam.lookAt(h.pos.x, h.pos.y + 0.9, h.pos.z);`);
  }
  // tired, ridden, the game's camera (is "tired" readable from the saddle?)
  await ev(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive; R.place('near'); R.h.pos.set(-150, -0.85, -150); R.h.yaw = 0.5; R.energy = 0.2; R.mount(null, { seated: true }); });
  await drive(2.5); await snap('ride-tired');
  // ---------- the stall ----------
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'tip-care'] }, L.STAL('Pickle', 'plum', 0.5)));
  await L.dive(page, 'snorkel'); await L.setup(page);
  await ev(() => { const d = window.__dive, P = d.P, J = window.__ch3.parts.care.jobPoint, h = window.__ch3.parts.ride.h; for (let i = 0; i < 30; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = Math.atan2(h.pos.x - P.pos.x, h.pos.z - P.pos.z); P.pitch = -0.15; d.step(1 / 30); } });
  await snap('stall-feed-word');
  await ev(() => { const d = window.__dive, st = d.input.state, P = d.P, J = window.__ch3.parts.care.jobPoint; st.b.pressed = true; st.b.down = true; d.step(1 / 30); st.b.down = false; for (let i = 0; i < 12; i++) { P.vel.set(0, 0, 0); d.step(1 / 30); } });
  await snap('stall-feed-fly');
  await ev(() => { const d = window.__dive, P = d.P; for (let i = 0; i < 90; i++) { P.vel.set(0, 0, 0); d.step(1 / 30); } });
  await ev(() => { const d = window.__dive, st = d.input.state, P = d.P; st.b.pressed = true; st.b.down = true; for (let i = 0; i < 35; i++) { st.b.down = true; P.vel.set(0, 0, 0); d.step(1 / 30); } });
  await snap('stall-brush-hold');
  await ev(() => { const d = window.__dive, st = d.input.state, P = d.P; for (let i = 0; i < 40; i++) { st.b.down = true; P.vel.set(0, 0, 0); d.step(1 / 30); } st.b.down = false; st.b.released = true; d.step(1 / 30); for (let i = 0; i < 10; i++) d.step(1 / 30); });
  await snap('stall-bed-word');
  await ev(() => { const d = window.__dive, st = d.input.state; st.b.pressed = true; st.b.down = true; d.step(1 / 30); st.b.down = false; for (let i = 0; i < 20; i++) d.step(1 / 30); });
  await page.waitForTimeout(400);
  await snap('saddle-card');
  info.saddle = await ev(() => ({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, step: window.__ch3.ch3.s.step, tack: window.__ch3.parts.ride.h.tack }));
  await ev(() => { const c = window.__ch3, d = window.__dive, P = d.P, cr = c.C.L.corrals.find((k) => k.id === 1); c.parts.story.hide(); for (let i = 0; i < 30 * 25; i++) { d.step(1 / 30); } for (let i = 0; i < 60; i++) { P.pos.set(cr.x - 6, cr.y + 2.6, cr.z - 3); P.yaw = Math.atan2(c.parts.ride.h.pos.x - P.pos.x, c.parts.ride.h.pos.z - P.pos.z); P.pitch = -0.1; P.vel.set(0, 0, 0); d.step(1 / 30); } });
  await snap('corral-tack');
  info.corral = await ev(() => ({ mode: window.__ch3.parts.ride.mode }));
  console.log(JSON.stringify(info));
  L.summary(h);
};
