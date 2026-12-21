// verify3: riding is measurably faster than swimming, and feels like a reward (smooth camera, bob, trail, sound), air
// while riding (dive by tilting, let go and it comes up), steering, the gallop pips, the rider at full size in the seat.
// All on the snorkel, on one clear straight lane found on the map (no rock, deep enough to swim at the top).
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled'] }, L.STAL('Pickle', 'coral', 1)));
  const r = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, C = c3.C, st = d.input.state, R = p.ride, w = d.world, V = B.V, cam = d.camera;
    const T = window.__T; T.on = true;
    const fy = (x, z) => w.floorY ? w.floorY(x, z) : null;
    const { floorY } = { floorY: (x, z) => (w.floorAt ? w.floorAt(x, z) : null) };
    // ---- a clear lane: 90 m straight, floor at least 3 m down, nothing solid within 3.5 m of the top ----
    const SOL = w.solids;
    const FY = (x, z) => -w.floorDepth?.(x, z) ?? -6;
    let lane = null;
    outer: for (let gx = -120; gx <= 120; gx += 12) for (let gz = -120; gz <= 120; gz += 12) for (let a = 0; a < 8; a++) {
      const yaw = a * Math.PI / 4; let ok = true;
      for (let s = -6; s <= 100 && ok; s += 2) {
        const x = gx + Math.sin(yaw) * s, z = gz + Math.cos(yaw) * s;
        const depth = w.floorDepth ? w.floorDepth(x, z) : 6;
        if (!(depth > 3.2 && depth < 7) || SOL.dist(x, -0.5, z) < 3.5 || SOL.dist(x, -2, z) < 3 || (w.edge && w.edge(x, z, new V()) < 4)) ok = false;
      }
      if (ok) { lane = { x: gx, z: gz, yaw }; break outer; }
    }
    if (!lane) return { err: 'no lane', fd: typeof w.floorDepth };
    const out = { lane };
    const reset = (y = -0.3) => { for (let i = 0; i < 6; i++) { P.pos.set(lane.x, y, lane.z); P.vel.set(0, 0, 0); P.yaw = lane.yaw; P.pitch = 0; P.air = 30; T.mx = T.my = T.lx = T.ly = 0; B.tick(); } };
    const along = () => (P.pos.x - lane.x) * Math.sin(lane.yaw) + (P.pos.z - lane.z) * Math.cos(lane.yaw);
    const keepHeading = () => { const df = Math.atan2(Math.sin(lane.yaw - (R.mounted ? R.yaw : P.yaw)), Math.cos(lane.yaw - (R.mounted ? R.yaw : P.yaw))); T.lx = Math.max(-1, Math.min(1, -df * 3)); if (Math.abs(T.lx) < 0.04) T.lx = 0; };
    // 1) swimming at the top, stick full
    if (R.mounted) R.dismount('t');
    R.place('corral');
    reset();
    let t = 0; T.my = 1; while (along() < 80 && t < 60) { P.yaw = lane.yaw; B.tick(); t += 1 / 30; }
    out.swim80 = +t.toFixed(2);
    // 2) swimming, DASH spam (charge a little, let go, as fast as the game allows)
    reset(); t = 0; T.my = 1; let dashes = 0;
    while (along() < 80 && t < 60) { P.yaw = lane.yaw; if (Math.round(t * 30) % 9 === 0) { st.a.pressed = true; st.a.down = true; } else if (Math.round(t * 30) % 9 === 3) { st.a.down = false; st.a.released = true; dashes++; } B.tick(); t += 1 / 30; }
    st.a.down = false;
    out.swimDash80 = +t.toFixed(2); out.dashes = dashes;
    // 3) riding, stick full (from a standstill)
    reset(); R.place('near'); R.mount(null, { seated: true }); for (let i = 0; i < 3; i++) B.tick();
    reset(); R.h.pos.set(lane.x, -0.4, lane.z); R.mount(null, { seated: true });
    // (re-seat at the lane start)
    if (R.mounted) { R.dismount('t'); } R.place('near'); R.h.pos.set(lane.x, -0.4, lane.z); R.h.yaw = lane.yaw; P.yaw = lane.yaw; R.mount(null, { seated: true });
    for (let i = 0; i < 4; i++) { T.my = 0; B.tick(); }
    const a0 = along(); t = 0; T.my = 1; let topSpeed = 0;
    const snd = { tone: 0, noise: 0 }; const syn = d.audio.synth; const t0 = syn.tone, n0 = syn.noise;
    syn.tone = function (...a) { snd.tone++; return t0.apply(this, a); }; syn.noise = function (...a) { snd.noise++; return n0.apply(this, a); };
    const fxc = { bubbles: 0, spark: 0 }; const fb = d.fx.bubbles, fs = d.fx.spark;
    d.fx.bubbles = function (...a) { fxc.bubbles++; return fb.apply(this, a); }; d.fx.spark = function (...a) { fxc.spark++; return fs.apply(this, a); };
    const ys = [], cams = [], fovs = [];
    while (along() - a0 < 80 && t < 60) { keepHeading(); B.tick(); t += 1 / 30; topSpeed = Math.max(topSpeed, R.speed); ys.push(d.penguin.root.position.y); cams.push([cam.position.x, cam.position.y, cam.position.z, ...cam.getWorldDirection(new V()).toArray()]); fovs.push(cam.fov); }
    out.ride80 = +t.toFixed(2); out.rideTop = +topSpeed.toFixed(2); out.riding = R.riding;
    out.sndCruise = { ...snd }; out.fxCruise = { ...fxc };
    const yy = ys.slice(30); out.bob = +(Math.max(...yy) - Math.min(...yy)).toFixed(3);
    out.fovCruise = +fovs[fovs.length - 1].toFixed(2);
    // 4) riding, gallop spam (DASH whenever a pip is there and no gallop is on)
    if (R.mounted) R.dismount('t'); R.place('near'); R.h.pos.set(lane.x, -0.4, lane.z); R.h.yaw = lane.yaw; P.yaw = lane.yaw; R.mount(null, { seated: true });
    for (let i = 0; i < 4; i++) { T.my = 0; B.tick(); }
    const a1 = along(); t = 0; T.my = 1; let gallops = 0, gTop = 0, fovG = 0; snd.tone = snd.noise = 0; fxc.bubbles = fxc.spark = 0; const pipsSeen = [];
    while (along() - a1 < 80 && t < 60) { keepHeading(); if (!R.gallop && R.pips > 0) { st.a.pressed = true; gallops++; } B.tick(); t += 1 / 30; gTop = Math.max(gTop, R.speed); fovG = Math.max(fovG, cam.fov); pipsSeen.push(R.pips); cams.push([cam.position.x, cam.position.y, cam.position.z, ...cam.getWorldDirection(new V()).toArray()]); }
    out.gallop80 = +t.toFixed(2); out.gallops = gallops; out.gallopTop = +gTop.toFixed(2); out.fovGallop = +fovG.toFixed(2); out.minPips = Math.min(...pipsSeen);
    out.sndGallop = { ...snd }; out.fxGallop = { ...fxc };
    // pips come back
    T.my = 0; for (let i = 0; i < 30 * 10; i++) B.tick(); out.pipsAfter10 = R.pips;
    // camera smoothness while riding: per-frame position acceleration and turn
    let maxAcc = 0, maxTurn = 0;
    const seg0 = ys.length; let worstAt = null;
    for (let i = 2; i < cams.length; i++) {
      if (i >= seg0 && i < seg0 + 45) continue;   // (the teleport between the two runs, and the gallop run's first frames: a re-mount at the lane start)
      const a = cams[i], b = cams[i - 1], c = cams[i - 2];
      const acc = Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1], a[2] - 2 * b[2] + c[2]);
      if (acc > maxAcc) { maxAcc = acc; worstAt = i; }
      const dot = a[3] * b[3] + a[4] * b[4] + a[5] * b[5], tn = Math.acos(Math.min(1, dot)) * 57.3; if (tn > maxTurn) { maxTurn = tn; out.turnAt = i; }
    }
    out.camMaxAcc = +maxAcc.toFixed(3); out.camWorstAt = [worstAt, seg0, cams.length]; out.camMaxTurn = +maxTurn.toFixed(2);
    // 5) steering: a full right thumb turns it (and the heading follows smoothly)
    const y0 = R.yaw; T.my = 1; T.lx = 1; for (let i = 0; i < 30; i++) B.tick(); out.steer1s = +(R.yaw - y0).toFixed(2); T.lx = 0;
    // 6) air while riding: tilt the view down 3 s (the rider holds on, the air ticks), let go 6 s (it brings you up)
    R.h.pos.set(lane.x, -0.4, lane.z); R.h.yaw = lane.yaw; for (let i = 0; i < 10; i++) { T.my = 0.5; T.lx = 0; keepHeading(); B.tick(); }
    P.air = 30; T.my = 1; T.ly = -1; let minY = 0, airMin = 30, stillOn = true;
    for (let i = 0; i < 90; i++) { keepHeading(); B.tick(); minY = Math.min(minY, R.h.pos.y); airMin = Math.min(airMin, P.air); if (!R.riding) stillOn = false; }
    out.dive = { minY: +minY.toFixed(2), air: +airMin.toFixed(2), stillOn, riderGap: +P.pos.distanceTo(R.h.pos).toFixed(2) };
    T.ly = 0; T.my = 0.6; let up = null;
    for (let i = 0; i < 180; i++) { keepHeading(); B.tick(); if (up === null && R.h.pos.y > -0.6) up = +(i / 30).toFixed(2); }
    out.rise = { up, y: +R.h.pos.y.toFixed(2), air: +P.air.toFixed(1), warn: B.warn, floats: B.floats };
    // 7) the rider: the same size as when swimming, sitting on the seat
    const pg = d.penguin; out.scaleRide = pg.root.scale.toArray().map((v) => +v.toFixed(3));
    const seat = R.h.s.seatAnchor.getWorldPosition(new V()); out.seatGap = +pg.root.position.distanceTo(seat).toFixed(3);
    R.dismount('t'); T.my = 0; for (let i = 0; i < 40; i++) B.tick();
    out.scaleSwim = pg.root.scale.toArray().map((v) => +v.toFixed(3));
    // 8) hop on and off: the camera never jumps (per-frame camera move vs the rider's own)
    const hop = []; let prev = cam.position.clone(), prevD = cam.getWorldDirection(new V());
    const rec = (tag) => { const dd = cam.position.distanceTo(prev), dir = cam.getWorldDirection(new V()), ang = Math.acos(Math.min(1, dir.dot(prevD))) * 57.3; hop.push([tag, dd, ang]); prev.copy(cam.position); prevD.copy(dir); };
    for (let i = 0; i < 20; i++) { B.tick(); rec('idle'); }
    R.toggle(); for (let i = 0; i < 60; i++) { B.tick(); rec('on'); }
    T.my = 1; for (let i = 0; i < 60; i++) { B.tick(); rec('go'); }
    T.my = 0; for (let i = 0; i < 45; i++) { B.tick(); rec('slow'); }
    R.toggle(); for (let i = 0; i < 60; i++) { B.tick(); rec('off'); }
    out.hopMaxMove = +Math.max(...hop.map((x) => x[1])).toFixed(3); out.hopMaxTurn = +Math.max(...hop.map((x) => x[2])).toFixed(2);
    out.hopWorst = hop.reduce((a, b) => (b[2] > a[2] ? b : a)).map((v) => (typeof v === 'number' ? +v.toFixed(2) : v));
    syn.tone = t0; syn.noise = n0; d.fx.bubbles = fb; d.fx.spark = fs;
    out.minAir = +B.minAir.toFixed(1); out.warn = B.warn; out.floats = B.floats;
    T.on = false;
    return out;
  });
  console.log(JSON.stringify(r));
  if (r.err) { L.check('lane found', false, r.err); return L.summary(h); }
  L.check('riding at a full left thumb is clearly faster than swimming (80 m: >= 20% less time from a standstill)', r.ride80 <= r.swim80 * 0.8, `ride ${r.ride80} s vs swim ${r.swim80} s (top ${r.rideTop} m/s)`);
  L.check('it cruises at the doc\'s 9 m/s', Math.abs(r.rideTop - 9) < 0.15, r.rideTop);
  L.check('galloping beats dash-spam swimming over 80 m', r.gallop80 < r.swimDash80, `gallop ${r.gallop80} s (${r.gallops} bursts, top ${r.gallopTop}) vs dash-spam ${r.swimDash80} s (${r.dashes} dashes)`);
  L.check('three pips: they run out, and come back', r.minPips === 0 && r.pipsAfter10 === 3, `min ${r.minPips}, after 10 s ${r.pipsAfter10}`);
  L.check('the view widens with speed (FOV cruise > base, gallop > cruise)', r.fovGallop > r.fovCruise && r.fovCruise > 62, `cruise ${r.fovCruise} gallop ${r.fovGallop}`);
  L.check('a trail: bubbles/foam behind it as it goes, more at a gallop per second', r.fxCruise.bubbles + r.fxCruise.spark > 30 && (r.fxGallop.bubbles + r.fxGallop.spark) / r.gallop80 > (r.fxCruise.bubbles + r.fxCruise.spark) / r.ride80, JSON.stringify([r.fxCruise, r.fxGallop]));
  L.check('sound: a gait beat while riding and a whoosh at each gallop', r.sndCruise.tone > 10 && r.sndGallop.noise >= r.gallops, JSON.stringify([r.sndCruise, r.sndGallop]));
  L.check('a bob: the rider rises and falls a little with the gait (2-30 cm)', r.bob > 0.02 && r.bob < 0.3, r.bob);
  L.check('smooth ride camera: no per-frame lurch (accel < 0.12 m/frame^2, turn < 6 deg/frame)', r.camMaxAcc < 0.12 && r.camMaxTurn < 6, `${r.camMaxAcc} ${r.camMaxTurn}`);
  L.check('hop on and off: the camera never jumps (< 0.9 m and < 8 deg a frame)', r.hopMaxMove < 0.9 && r.hopMaxTurn < 8, `${r.hopMaxMove} m ${r.hopMaxTurn} deg worst ${JSON.stringify(r.hopWorst)}`);
  L.check('steering: a full right thumb turns it about 1.3-1.9 rad in 1 s', Math.abs(r.steer1s) > 1.0 && Math.abs(r.steer1s) < 2.2, r.steer1s);
  L.check('dive while riding: tilt down takes it under, the rider holds on, air ticks', r.dive.minY < -1.5 && r.dive.stillOn && r.dive.air < 29, JSON.stringify(r.dive));
  L.check('let go of the tilt: it brings you back up within 3 s', r.rise.up !== null && r.rise.up <= 3, JSON.stringify(r.rise));
  L.check('the rider is full size in the saddle (same scale as swimming) and sits the seat', JSON.stringify(r.scaleRide) === JSON.stringify(r.scaleSwim) && r.seatGap < 0.8, `${r.scaleRide} vs ${r.scaleSwim}, seat gap ${r.seatGap}`);
  L.check('snorkel: no air warning, never floated up', !r.warn && r.floats === 0, `minAir ${r.minAir}`);
  L.summary(h);
};
