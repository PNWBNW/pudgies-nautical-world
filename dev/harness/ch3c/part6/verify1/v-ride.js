// Riding, measured: cruise vs swim (surface and 2 m), gallop-spam vs dash-spam over 100 m, tired and worn speeds, a
// cared-for stallion back to full speed (the jobs done at the stall by BUBBLE, as a player), the camera on hop on/off
// (no jumps), the field of view with speed, air at the top and when tilted down, and letting go brings it up.
// node harness.js ch3c/part6/verify1/v-ride.js [--mobile]
const L = require('./vlib.js');
async function inPage() {
  const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, T = window.__T, V = P.pos.constructor;
  const { floorY } = await import(location.origin + '/js/world.js');
  const SOL = d.world.solids.withRocks || d.world.solids;
  const tick = (n = 1) => { for (let i = 0; i < n; i++) B.tick(); };
  const out = {};
  // our own lane: 130 m straight, no rock within 5 m at the top, floor at least 3 m down all along
  let lane = null;
  for (let gx = -150; gx <= 150 && !lane; gx += 15) for (let gz = -150; gz <= 150 && !lane; gz += 15) for (const yaw of [Math.PI / 4, 0, -Math.PI / 2, Math.PI]) {
    let ok = true;
    for (let s = -8; s <= 132 && ok; s += 2) { const x = gx + Math.sin(yaw) * s, z = gz + Math.cos(yaw) * s; if (SOL.dist(x, -1, z) < 5 || SOL.dist(x, -2.5, z) < 4 || d.world.edge(x, z, new V()) < 10 || floorY(x, z) > -3.2) ok = false; }
    if (ok) lane = { x: gx, z: gz, yaw };
  }
  out.lane = lane; if (!lane) return out;
  const dir = new V(Math.sin(lane.yaw), 0, Math.cos(lane.yaw));
  const along = (p) => (p.x - lane.x) * dir.x + (p.z - lane.z) * dir.z;
  T.on = true;
  const zero = () => { T.lx = T.ly = T.mx = T.my = 0; };
  // ---- swimming ----
  const swim = (y, dist, dash) => {
    for (let i = 0; i < 15; i++) { P.pos.set(lane.x, y, lane.z); P.vel.set(0, 0, 0); P.yaw = lane.yaw; P.pitch = 0; P.air = 30; P.cool = 0; tick(); }
    zero(); T.my = 1; let t = 0, vmax = 0, dashes = 0;
    while (t < 40) {
      P.yaw = lane.yaw; if (y > -1) P.pitch = Math.min(P.pitch, 0.05); else P.pitch = 0;
      if (dash) { if (st.a.down) { st.a.down = false; st.a.released = true; } else if (P.cool <= 0 && !(P.dashT > 0)) { st.a.pressed = true; st.a.down = true; dashes++; } }
      tick(); t += 1 / 30; vmax = Math.max(vmax, Math.hypot(P.vel.x, P.vel.z));
      if (along(P.pos) >= dist) break;
    }
    zero(); return { t: +t.toFixed(2), vmax: +vmax.toFixed(2), dashes, y: +P.pos.y.toFixed(2), air: +P.air.toFixed(1) };
  };
  out.swimTop = swim(-0.3, 50, false);
  out.swimDeep = swim(-2, 50, false);
  out.swimDash = swim(-0.3, 100, true);
  out.swimDashDeep = swim(-2, 100, true);
  // ---- riding ----
  const h = R.h;
  const mountAt = (e) => { if (R.mounted) R.dismount(); for (let i = 0; i < 3; i++) tick(); if (p.story.open) p.story.hide(); R.place('near'); h.pos.set(lane.x, -0.85, lane.z); h.yaw = lane.yaw; R.energy = e; R.mount(null, { seated: true }); zero(); tick(5); };
  const ride = (e, dist, gallop) => {
    mountAt(e); T.my = 1; let t = 0, vmax = 0, gal = 0; const e0 = R.energy;
    while (t < 40 && R.mounted) {
      if (gallop && R.pips > 0 && !R.gallop) { st.a.pressed = true; gal++; }
      tick(); t += 1 / 30; vmax = Math.max(vmax, R.speed);
      if (along(h.pos) >= dist) break;
    }
    zero(); return { t: +t.toFixed(2), vmax: +vmax.toFixed(2), gal, mounted: R.mounted, de: +(e0 - R.energy).toFixed(4), y: +h.pos.y.toFixed(2) };
  };
  out.ride = ride(1, 50, false);
  out.rideGallop = ride(1, 100, true);
  out.tired = ride(0.3, 50, false);
  out.tiredGallop = ride(0.3, 100, true);
  // pips come back: fresh 4 s, tired 6 s
  const pipBack = (e) => { mountAt(e); T.my = 1; tick(30); st.a.pressed = true; tick(1); const p0 = R.pips; let t = 0; while (R.pips === p0 && t < 12) { tick(); t += 1 / 30; } zero(); return +t.toFixed(2); };
  out.pipFresh = pipBack(1); out.pipTired = pipBack(0.3);
  // worn out: a card, off you hop; then hop on again: a walk, no gallop
  mountAt(0.1); T.my = 1; tick(10);
  out.worn = { mounted: R.mounted, card: p.story.open ? document.getElementById('story-title').textContent : null, text: p.story.open ? document.getElementById('story-text').textContent : null };
  if (p.story.open) p.story.hide();
  R.mount(null, { seated: true }); T.my = 1; let vw = 0; for (let i = 0; i < 90; i++) { tick(); vw = Math.max(vw, R.speed); }
  st.a.pressed = true; tick(); let vg = 0; for (let i = 0; i < 30; i++) { tick(); vg = Math.max(vg, R.speed); }
  out.worn.walk = +vw.toFixed(2); out.worn.afterDash = +vg.toFixed(2); out.worn.pips = R.pips; out.worn.mounted2 = R.mounted;
  zero();
  // ---- cared for: tired (0.3), into its stall, the three jobs at the stall front with BUBBLE, then 50 m ----
  if (R.mounted) R.dismount(); tick(3); if (p.story.open) p.story.hide();
  // ride it tired to the Wet Barn's door, hop off there (it walks into its stall), swim in to the stall front
  const wb = C.L.wetBarn, J = p.care.jobPoint;
  R.place('near'); h.pos.set(wb.door.x - 22, -0.85, wb.door.z); h.yaw = Math.PI / 2; R.energy = 0.3; R.mount(null, { seated: true }); zero(); tick(3);
  T.my = 1; let tt = 0; while (Math.hypot(h.pos.x - (wb.door.x - 1), h.pos.z - wb.door.z) > 6.5 && tt < 10) { tick(); tt += 1 / 30; } zero();
  R.toggle(); tick(2);
  out.care0 = { modeAfterOff: R.mode, step: c.ch3.s.step };
  T.on = false;
  B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1.0, 20, 0.4);
  B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 1, 1.0, 20, 0.4);
  B.swim(J, 0.6, 0.6, 20, 0.4); T.on = true;
  for (let i = 0; i < 30 * 10 && R.mode !== 'stall'; i++) tick();
  out.care0.mode = R.mode; out.care0.dJ = +P.pos.distanceTo(J).toFixed(2);
  const atJ = (n) => { for (let i = 0; i < n; i++) { tick(); } };
  atJ(10);
  out.care = { w0: C.act.word };
  st.b.pressed = true; st.b.down = true; tick(); st.b.down = false; st.b.released = true; atJ(110);
  out.care.w1 = C.act.word; out.care.e1 = +R.energy.toFixed(3);
  st.b.pressed = true; st.b.down = true; tick(); let k = 0; while (!p.care.done.brush && k < 120) { st.b.down = true; P.vel.set(0, 0, 0); tick(); k++; } st.b.down = false; st.b.released = true; tick();
  out.care.brushHeld = +(k / 30).toFixed(2); out.care.w2 = C.act.word; out.care.e2 = +R.energy.toFixed(3);
  st.b.pressed = true; st.b.down = true; tick(); st.b.down = false; st.b.released = true; atJ(10);
  out.care.e3 = +R.energy.toFixed(3); out.care.done = { ...p.care.done };
  if (p.story.open) p.story.hide();
  tick(30 * 8);
  out.care.mode = R.mode;
  out.cared = ride(R.energy, 50, false);
  // ---- the camera: hop on from swimming beside it, and hop off; per-frame jumps ----
  if (R.mounted) R.dismount(); tick(3); if (p.story.open) p.story.hide();
  R.place('near'); h.pos.set(lane.x, -0.85, lane.z); h.yaw = lane.yaw; R.energy = 1;
  for (let i = 0; i < 40; i++) { P.pos.set(lane.x + Math.cos(lane.yaw) * 2.5, -0.6, lane.z - Math.sin(lane.yaw) * 2.5); P.vel.set(0, 0, 0); P.yaw = lane.yaw; tick(); }
  const cam = d.camera, prev = cam.position.clone(), pq = cam.quaternion.clone();
  const jumps = { on: 0, onRot: 0, ride: 0, off: 0, offRot: 0 };
  const sample = (key, rkey, n) => { for (let i = 0; i < n; i++) { tick(); const dp = cam.position.distanceTo(prev), dq = cam.quaternion.angleTo(pq) * 180 / Math.PI; jumps[key] = Math.max(jumps[key], dp); if (rkey) jumps[rkey] = Math.max(jumps[rkey], dq); prev.copy(cam.position); pq.copy(cam.quaternion); } };
  const trace = []; const s0 = sample; const sampleT = (key, rkey, n) => { for (let i = 0; i < n; i++) { tick(); const dp = cam.position.distanceTo(prev), dq = cam.quaternion.angleTo(pq) * 180 / Math.PI; jumps[key] = Math.max(jumps[key], dp); if (rkey) jumps[rkey] = Math.max(jumps[rkey], dq); if (i < 24) trace.push([i, +dp.toFixed(2), +dq.toFixed(1), R.mode, +C.cam.k.toFixed(2), +P.pos.x.toFixed(2), +P.pos.y.toFixed(2), +P.pos.z.toFixed(2), d.penguin.root.visible]); prev.copy(cam.position); pq.copy(cam.quaternion); } };
  R.toggle(); sampleT('on', 'onRot', 60); out.camTrace = trace;
  T.my = 1; sample('ride', null, 90); T.my = 0; sample('ride', null, 45);
  R.toggle(); sample('off', 'offRot', 75);
  out.cam = Object.fromEntries(Object.entries(jumps).map(([a, b]) => [a, +b.toFixed(3)]));
  // swim per-frame reference: 6.5 m/s / 30 = 0.22 m
  // ---- field of view with speed ----
  mountAt(1); const fov0 = cam.fov; T.my = 1; tick(90); const fovC = cam.fov; st.a.pressed = true; tick(25); const fovG = cam.fov; zero(); tick(60);
  out.fov = { still: +fov0.toFixed(2), cruise: +fovC.toFixed(2), gallop: +fovG.toFixed(2) };
  // ---- air: 40 s at the top on the snorkel; then tilt down 2.5 s; then let go ----
  mountAt(1); P.air = 30; B.minAir = 99; B.warn = false; T.my = 1;
  for (let i = 0; i < 30 * 40; i++) { T.lx = Math.sin(i / 90) * 0.4; tick(); }
  out.air = { minTop: +B.minAir.toFixed(2), warn: B.warn, riderY: +P.pos.y.toFixed(2), stalY: +h.pos.y.toFixed(2), surf: d.world.surfaceAt(P.pos) };
  T.lx = 0; T.ly = -1; let minY = 0; for (let i = 0; i < 75; i++) { tick(); minY = Math.min(minY, P.pos.y); }
  out.air.dive = { riderMinY: +minY.toFixed(2), air: +P.air.toFixed(2), stalY: +h.pos.y.toFixed(2), pitch: +R.pitch.toFixed(2) };
  T.ly = 0; let tUp = 0; while (h.pos.y < -0.95 && tUp < 10) { tick(); tUp += 1 / 30; }
  out.air.riseT = +tUp.toFixed(2); out.air.after = +P.air.toFixed(1);
  zero(); T.on = false;
  return out;
}
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Pebble', 'coral', 1)));
  await L.dive(page, 'snorkel');
  await L.setup(page); await L.run(page, L.installThumbs);
  const r = await L.run(page, inPage);
  console.log(JSON.stringify(r, null, 0));
  if (!r.lane) { L.check('found a lane', false); return L.summary(h); }
  L.check('riding cruise is 9 m/s (swim tops at 6.5)', Math.abs(r.ride.vmax - 9) < 0.1 && Math.abs(r.swimTop.vmax - 6.5) < 0.4, `${r.ride.vmax} vs ${r.swimTop.vmax}`);
  L.check('50 m: riding beats swimming at the top and at 2 m by >= 20%', r.ride.t * 1.2 <= r.swimTop.t && r.ride.t * 1.2 <= r.swimDeep.t, `ride ${r.ride.t}s, swim top ${r.swimTop.t}s, 2 m ${r.swimDeep.t}s`);
  L.check('100 m: gallop-spam ride beats dash-spam swim', r.rideGallop.t < r.swimDash.t && r.rideGallop.t < r.swimDashDeep.t, `ride ${r.rideGallop.t}s vs swim-dash top ${r.swimDash.t}s / deep ${r.swimDashDeep.t}s`);
  console.log(`INFO plain ride cruise 100m est ${(100 / 9 + 2).toFixed(1)}s vs dash-spam swim ${r.swimDash.t}s`);
  L.check('gallop reaches 14 m/s', r.rideGallop.vmax > 13.8, r.rideGallop.vmax);
  L.check('tired (0.3): cruise 90% (8.1) and gallop 90% (12.6)', Math.abs(r.tired.vmax - 8.1) < 0.1 && Math.abs(r.tiredGallop.vmax - 12.6) < 0.15, `${r.tired.vmax} / ${r.tiredGallop.vmax}`);
  L.check('tired 50 m measurably slower than fresh', r.tired.t > r.ride.t * 1.07, `${r.tired.t} vs ${r.ride.t}`);
  L.check('pips: one back in 4 s fresh, 6 s tired', Math.abs(r.pipFresh - 4) < 0.1 && Math.abs(r.pipTired - 6) < 0.1, `${r.pipFresh} / ${r.pipTired}`);
  L.check('worn out: off you hop, the kind card naming the Wet Barn', !r.worn.mounted && /Wet Barn/.test(r.worn.text || '') && !/fail|wrong|lost/i.test((r.worn.card || '') + r.worn.text), JSON.stringify(r.worn));
  L.check('worn out: a walk only (<= 2.6), no gallop', r.worn.walk <= 2.61 && r.worn.afterDash <= 2.61, JSON.stringify(r.worn));
  L.check('stall jobs by BUBBLE: FEED, BRUSH (held ~2 s), BEDDING, +0.25 each', r.care.w0 === 'FEED' && r.care.w1 === 'BRUSH' && r.care.w2 === 'BEDDING' && r.care.done.bed && Math.abs(r.care.e1 - 0.55) < 0.01 && Math.abs(r.care.e2 - 0.8) < 0.01 && Math.abs(r.care.e3 - 1) < 0.01 && r.care.brushHeld >= 1.9 && r.care.brushHeld <= 2.2, JSON.stringify(r.care) + ' ' + JSON.stringify(r.care0));
  L.check('cared for: back to full speed (9 m/s, same 50 m time as fresh)', Math.abs(r.cared.vmax - 9) < 0.1 && Math.abs(r.cared.t - r.ride.t) < 0.1, `${JSON.stringify(r.cared)} mode after jobs ${r.care.mode}`);
  L.check('camera: no jump on hop on / riding / hop off (< 0.9 m and < 12 deg a frame)', r.cam.on < 0.9 && r.cam.off < 0.9 && r.cam.ride < 0.9 && r.cam.onRot < 12 && r.cam.offRot < 12, JSON.stringify(r.cam));
  L.check('field of view widens with speed (cruise > still, gallop > cruise)', r.fov.cruise > r.fov.still + 1 && r.fov.gallop > r.fov.cruise + 1, JSON.stringify(r.fov));
  L.check('snorkel at the top for 40 s: air never drops, no warning', r.air.minTop >= 29.9 && !r.air.warn, JSON.stringify(r.air));
  L.check('tilted down: it dives, the air ticks', r.air.dive.riderMinY < -1.2 && r.air.dive.air < 29.5, JSON.stringify(r.air.dive));
  L.check('let go: it comes back up (within 5 s from 6 m down)', r.air.riseT < 5, r.air.riseT);
  L.summary(h);
};
