export function createCowboys(C) {
  const { scene, world, ch3, hooks } = C;
  const L = C.L || {};
  const TUNE = {
    REACH: 6,            // metres: TALK and the speech mark
    SEE: 80,             // metres from the camera: further off they are not drawn
    RIDE: 3.2, WALK: 1.1, SLOW_R: 13,   // a rider's pace, and the walk it drops to while you are this near
    STOP: 7,             // seconds a rider rests at a corral each lap
    REIN: 2.4,           // metres: where a rider whose card is open pulls up beside you
    LINGER: 2.5,         // seconds they stay there once the card is shut, before riding on (from there)
    // ch3 part 7c: in the water
    RISE_R: 8, SINK_R: 12,   // metres (across) from their spot at the surface: a swimmer comes up when you are this near the top, goes back down past SINK_R
    TOP_BAND: 1.6,       // ... "near the top": within this many metres under the water's surface (and down to 3 m while they are up)
    RISE: 0.55,          // a swimmer's rise to the top (and back down) per second, 0..1
    CLEAR: 0.55,         // metres: a swimmer's lowest point keeps at least this far off the sea floor
    BOB: 0.035,          // metres: treading water, a gentle bob over the waves
    TREAD_RATE: 3.2, SWIM_RATE: 4.6,   // the strokes' beat, rad/s (penguin.update's tread; a slow cruise)
  };
  const mat = restMaterial();   // (beaks, eyes, feet, hats, bandanas and the riders' stand-in stallions: one material)
  const B = bakeAll();
  const fyAt = (x, z) => -(world.floorDepth ? world.floorDepth(x, z) : 4);
  const _w = new THREE.Vector3();
  const waterAt = (x, y, z) => { const s = world.surfaceAt ? world.surfaceAt(_w.set(x, y, z)) : 0; return s ?? 0; };
  const ts = () => hooks.topside;
  const waveAt = (x, z) => { const t = ts(); return t?.waveY ? t.waveY(x, z) : 0; };
  const folk = {}, list = [], riders = [];

  // ---------- where they are ----------
  // a spot: { x, z, yaw, turn }: their place at the surface (treading water there, or coming up there to talk); a
  // swimmer's also { hx, hy, hz } (where they swim about below; hy: how deep) and `wander` (metres: how far about)
  const pier = L.pier, barn = L.wetBarn, key = L.saddleKey, spawn = L.spawn || { x: -98, z: -130 };
  const SPOTS = {};
  if (pier) { const x = pier.x0 - 12, z = pier.z - 2.8; SPOTS.hattie = { x, z, yaw: Math.atan2(spawn.x - x, spawn.z - z), turn: true }; }   // in the water off the pier, south of it
  if (barn) {   // swimming about by the stalls, under the air pocket; up into the pocket to talk
    const x = barn.x1 - 5.2, z = barn.z + 1.1;
    SPOTS.dusty = { x, z, yaw: -Math.PI / 2, turn: true, hx: x + 0.4, hy: barn.y + 1.75, hz: z - 0.6, wander: 0.9 };
  }
  if (key) {   // in the water off Saddle Key's porch (the porch faces south), where it is deep enough to tread
    const z = key.z - 11.5;
    SPOTS.hollis = { x: key.x + 0.6, z, yaw: Math.PI, turn: true };
    SPOTS.pip = { x: key.x - 2.2, z: z - 0.6, yaw: Math.PI - 0.25, turn: true, hx: key.x - 3.6, hy: -1.15, hz: z - 3.2, wander: 1.5 };
    SPOTS.tumble = { x: key.x - 3.9, z: z + 0.4, yaw: Math.PI + 0.2, turn: true, hx: key.x - 1.2, hy: -1.2, hz: z - 4.4, wander: 1.4 };
  }

  for (const id of ORDER) {
    const o = CAST[id], kind = o.kind;
    const poseNames = kind === 'ride' ? ['sit'] : kind === 'swim' ? ['swim', 'tread'] : o.wave ? ['tread', 'twave'] : ['tread'];
    const skinMat = skinFor(B[poseNames[0]].skinMat, o.body);
    const poses = {};
    for (const nm of poseNames) { const bk = B[nm], pg = personGeo(o, bk), sg = skinGeos(bk); poses[nm] = { geo: pg.geo, M: pg.M, top: pg.top, bottom: pg.bottom, near: sg.near, far: sg.far }; }
    const q0 = poses[poseNames[0]];
    const mesh = new THREE.Mesh(q0.geo, mat);
    const near = new THREE.Mesh(q0.near, skinMat), far = new THREE.Mesh(q0.far, skinMat);
    for (const sk of [near, far]) { sk.matrixAutoUpdate = false; sk.matrix.copy(q0.M); sk.userData.inkHero = true; mesh.add(sk); }
    far.visible = false;
    mesh.userData.inkHero = true;   // ink: bold outline, as the penguin and the fish
    mesh.scale.set(o.h * (o.wide || 1), o.h, o.h);
    mesh.visible = false; mesh.frustumCulled = true;
    // (the strokes: one pair of influences shared by the skin and the rest)
    const infl = kind === 'ride' ? null : [0, 0];
    if (infl) { mesh.morphTargetInfluences = infl; near.morphTargetInfluences = infl; far.morphTargetInfluences = infl; }
    scene.add(mesh);
    const f = { id, name: NAMES[id], kind, mesh, near, far, poses, pose: poseNames[0], infl, h: o.h, wide: o.wide || 1, top: q0.top, sit: kind === 'ride', play: !!o.play,
      on: false, air: false, turn: false, idle: 'stand', shown: false, room: null, pos: new THREE.Vector3(), at: new THREE.Vector3(), yaw: 0, yaw0: 0, pitch: 0,
      ph: list.length * 1.7, stroke: list.length * 0.9, rider: null, row: null,
      spot: { x: 0, z: 0 }, home: new THREE.Vector3(), wander: 0, u: kind === 'tread' ? 1 : 0, up: false, water: 0 };
    folk[id] = f; list.push(f);
  }
  function setPose(f, nm) {
    if (f.pose === nm || !f.poses[nm]) return;
    const q = f.poses[nm]; f.pose = nm;
    f.mesh.geometry = q.geo; f.near.geometry = q.near; f.far.geometry = q.far;
    f.near.matrix.copy(q.M); f.far.matrix.copy(q.M); f.top = q.top;
  }
  // the hat's top over each of them, for the speech mark
  const markAt = (f, out) => out.set(f.mesh.position.x, f.mesh.position.y + f.h * f.top + 0.2, f.mesh.position.z);
  // the treading body's middle, for a waterline at `wy` (the water at the chest, as yours)
  const treadY = (f, wy) => wy - B.tread.waterAt * f.h;
  // how deep a swimmer may swim here: its lowest point (pitched as it hovers, nose up a little) clear of the sand
  const hoverMin = (f, x, z) => {
    let fy = fyAt(x, z); for (let a = 0; a < 6; a++) fy = Math.max(fy, fyAt(x + Math.cos(a * 1.047) * 0.8, z + Math.sin(a * 1.047) * 0.8));
    return fy + TUNE.CLEAR + f.h * 0.62;
  };
  function place(id, spot) {
    const f = folk[id]; if (!f) return null;
    if (!spot) { f.on = false; f.mesh.visible = false; return f; }
    f.on = true; f.yaw = f.yaw0 = spot.yaw || 0; f.turn = !!spot.turn; f.air = false;
    f.spot.x = spot.x; f.spot.z = spot.z;
    if (f.kind === 'swim') {
      const hx = spot.hx ?? spot.x, hz = spot.hz ?? spot.z;
      f.water = waterAt(spot.x, spot.hy ?? -2, spot.z);
      const deep = Math.max(hoverMin(f, hx, hz), Math.min(spot.hy ?? (f.water - 1.8), f.water - 1.2));
      f.home.set(hx, deep, hz); f.wander = spot.wander ?? 0.4;
      f.u = 0; f.up = false; setPose(f, 'swim');
      f.pos.copy(f.home);
    } else {
      f.water = waterAt(spot.x, -0.5, spot.z);
      f.u = 1; setPose(f, 'tread');
      f.pos.set(spot.x, treadY(f, f.water), spot.z);
    }
    f.at.set(spot.x, f.water - 0.3, spot.z);   // (talking: from the water by their spot at the surface)
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(0, f.yaw, 0, 'YXZ');
    return f;
  }
  for (const id of Object.keys(SPOTS)) place(id, SPOTS[id]);
  // the same room: nobody is talked to through the Wet Barn's walls or roof (Dusty from outside it, anyone outside from
  // in it). In it = inside its footprint and under its eaves (the air pocket is; the door is further than talking reach)
  const inBarn = (p) => p.x > barn.x0 - 0.5 && p.x < barn.x1 && p.z > barn.z0 && p.z < barn.z1 && p.y < -1.95;
  if (barn) for (const f of list) f.room = (P) => inBarn(P.pos) === inBarn(f.kind === 'swim' ? f.home : f.pos);

  // ---------- the riders out training: set loops, a rest at a corral each lap ----------
  // (x, z) round the ranch; `under`: this one rides under the water, the others with the stallion under and the rider's
  // head in the air. Each loop passes a corral's gate, where the rider stops a while with the stallions.
  const LOOPS = {
    sunny: { coat: '#f2a65a', pale: '#ffe2a8', pts: [[-58, -70], [-40, -82.5], [-27, -92], [-33, -106], [-50, -104], [-60, -88]], stop: 1, s0: 0.55 },
    rosa: { coat: '#b48be0', pale: '#f0dcff', under: true, pts: [[-20, 40], [-12, 58], [8, 61], [24, 47], [26.5, 34], [22, 20], [9, 21.5], [-10, 24]], stop: 6, s0: 0.2 },
    abe: { coat: '#6fcfc0', pale: '#d8fff2', pts: [[30, -80], [42, -82.5], [55, -84], [58, -98], [46, -108], [30, -102]], stop: 1, s0: 0.7, wobble: true },
  };
  // ch3 part 7c: a rider reined in (or parked) sits at the surface: the seat this far under the water, so the rider's
  // middle is just under the waterline, head and shoulders out (never so low the rider's feet near the sand)
  const seatTop = (f, x, z) => Math.max(-0.12 - (B.sit.probe.top + B.sit.probe.under) * 0.5 * f.h, fyAt(x, z) + 0.9);
  for (const id of Object.keys(LOOPS)) {
    const lp = LOOPS[id], f = folk[id];
    const curve = new THREE.CatmullRomCurve3(lp.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5);
    const len = curve.getLength(), n = Math.max(16, Math.ceil(len / 0.5));
    const px = new Float32Array(n), pz = new Float32Array(n), py = new Float32Array(n), p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      curve.getPointAt(i / n, p); px[i] = p.x; pz[i] = p.z;
      const depth = -fyAt(p.x, p.z);
      // the rider's seat: a surface rider's head and hat are out and the stallion under; one under water rides as deep as the floor allows (to 2.6 m)
      py[i] = lp.under ? -clamp(depth - 1.5, 1.6, 2.6) : -clamp(depth - 1.45, 0.3, 1.05);
    }
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) py[i] = (py[(i + n - 1) % n] + py[i] * 2 + py[(i + 1) % n]) / 4;   // (no steps in the ride's height)
    const mount = new THREE.Mesh(mountGeo(lp.coat, lp.pale), mat);
    mount.userData.inkHero = true;
    mount.scale.setScalar(MOUNT_H); mount.visible = false;
    scene.add(mount);
    let stopS = 0; { let bd = 1e9; for (let i = 0; i < n; i++) { const d = (px[i] - lp.pts[lp.stop][0]) ** 2 + (pz[i] - lp.pts[lp.stop][1]) ** 2; if (d < bd) { bd = d; stopS = (i / n) * len; } } }
    const r = { id, f, len, n, px, pz, py, mount, real: null, s: lp.s0 * len, v: TUNE.RIDE, stopS, rest: 0, rested: false, rein: 0, talked: false, linger: 0, y0: 0, wobble: !!lp.wobble, under: !!lp.under,
      pos: new THREE.Vector3(), yaw: 0, hx: 0, hy: 0, hz: 0 };
    f.rider = r; f.on = true; riders.push(r);
  }

  // ---------- TALK ----------
  for (const f of list) {
    f.row = {
      id: 'talk-' + f.id, word: 'TALK', label: 'Talk to ' + f.name, glyph: 'talk',
      near(P) {
        if (!f.on || !f.shown || (f.room && !f.room(P))) return null;
        if (f.kind === 'swim' && f.u < 0.92 && C.parts.story?.speaker !== f.id) return null;   // (a swimmer talks once up at the surface)
        const dx = P.pos.x - f.at.x, dy = P.pos.y - f.at.y, dz = P.pos.z - f.at.z, d2 = dx * dx + dy * dy + dz * dz;
        return d2 < TUNE.REACH * TUNE.REACH ? Math.sqrt(d2) : null;
      },
      run() { C.parts.story?.talkTo(f.id); },
      mark(out) { if (!f.mesh.visible) return false; markAt(f, out); return true; },
    };
  }

  let active = false, rowsIn = false;
  const cam = new THREE.Vector3();
  const turnTo = (cur, want, k) => { let d = want - cur; d -= Math.round(d / TAU) * TAU; return cur + d * k; };

  // ch3 part 7: a rider parked (mending day): off the loop, still in the saddle at the surface, turned to whoever they
  // are talking to, working from the saddle if their idle is 'work'
  function parked(r, dt, P, time, calm, speaker) {
    const f = r.f, k = r.park, talking = speaker === f.id;
    const want = talking ? Math.atan2(P.pos.x - k.x, P.pos.z - k.z) : k.yaw;
    r.yaw = turnTo(r.yaw, want, damp(3, dt)); r.v = 0;
    const y0 = seatTop(f, k.x, k.z) + (calm ? 0 : waveAt(k.x, k.z) * 0.8);
    const bob = calm ? 0 : Math.sin(time * 1.6 + f.ph) * 0.05, work = !calm && f.idle === 'work' && !talking ? 0.1 + Math.sin(time * 2.4 + f.ph) * 0.1 : 0;
    r.pos.set(k.x, y0 + bob, k.z); r.y0 = y0;
    if (r.real) { r.real.pos.set(k.x, y0 + bob, k.z); r.real.yaw = r.yaw; r.real.pitch = 0.08; }
    else { const kk = -SEAT.z * MOUNT_H; r.mount.position.set(k.x + Math.sin(r.yaw) * kk, y0 + bob - SEAT.y * MOUNT_H, k.z + Math.cos(r.yaw) * kk); r.mount.rotation.set(0.08, r.yaw, 0, 'YXZ'); }
    f.pos.set(k.x, y0 + bob, k.z); f.yaw = r.yaw;
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(0.04 + work, f.yaw, 0, 'YXZ');
    f.at.set(k.x, y0 + bob + f.h * 0.5, k.z);
  }
  function ride(r, dt, P, time, calm, speaker) {
    if (r.park) { parked(r, dt, P, time, calm, speaker); return; }   // ch3 part 7:
    const f = r.f, n = r.n;
    // pace: a walk while you are near (so a thumb can catch the mark), a rest at the corral, still while talking
    const dxp = P.pos.x - r.pos.x, dzp = P.pos.z - r.pos.z, nearYou = dxp * dxp + dzp * dzp < TUNE.SLOW_R * TUNE.SLOW_R;
    const talking = speaker === f.id;
    if (talking) r.talked = true;
    else if (r.talked) {
      // their card has just shut: they stay a moment where they reined in, then ride on from beside you, picking their
      // loop up at its nearest point (not sliding back to where they were on it)
      r.talked = false; r.linger = TUNE.LINGER; r.v = 0;
      r.hx = r.pos.x; r.hz = r.pos.z; r.hy = r.y0;
      let bi = 0, bd = Infinity;
      for (let i = 0; i < n; i++) { const d = (r.px[i] - r.hx) ** 2 + (r.pz[i] - r.hz) ** 2; if (d < bd) { bd = d; bi = i; } }
      r.s = (bi / n) * r.len;
    }
    if (r.linger > 0) r.linger -= dt;
    const held = talking || r.linger > 0;
    let want = held ? 0 : nearYou ? TUNE.WALK : TUNE.RIDE;
    if (r.rest > 0) { r.rest -= dt; want = 0; if (r.rest <= 0) r.rested = true; }
    else if (!r.rested && !held) { let ahead = r.stopS - r.s; if (ahead < 0) ahead += r.len; if (ahead < 0.6) r.rest = TUNE.STOP; else if (ahead < 5) want = Math.min(want, 0.5 + ahead * 0.5); }
    if (r.rested) { let past = r.s - r.stopS; if (past < 0) past += r.len; if (past > 10 && past < r.len - 10) r.rested = false; }
    r.v = lerp(r.v, want, damp(2.2, dt));
    r.s = (r.s + r.v * dt) % r.len;
    const fi = (r.s / r.len) * n, i0 = Math.floor(fi) % n, i1 = (i0 + 1) % n, t = fi - Math.floor(fi);
    let x = lerp(r.px[i0], r.px[i1], t), z = lerp(r.pz[i0], r.pz[i1], t), y = lerp(r.py[i0], r.py[i1], t);
    let yaw = Math.atan2(r.px[i1] - r.px[i0], r.pz[i1] - r.pz[i0]);
    // reined in alongside you while their card is open (they come to you: you are never moved), up at the surface
    r.rein = lerp(r.rein, held ? 1 : 0, damp(talking ? 3 : held ? 6 : 0.9, dt));
    if (r.rein > 0.002) {
      if (talking) {
        const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);   // to your right, a little ahead
        r.hx = P.pos.x + cy * -TUNE.REIN + sy * 1.2; r.hz = P.pos.z + sy * TUNE.REIN + cy * 1.2;
        r.hy = seatTop(f, r.hx, r.hz);
      }
      x = lerp(x, r.hx, r.rein); z = lerp(z, r.hz, r.rein); y = lerp(y, r.hy, r.rein);
      yaw = turnTo(yaw, Math.atan2(P.pos.x - x, P.pos.z - z), r.rein * 0.85);
    }
    r.yaw = turnTo(r.yaw, yaw, damp(5, dt));
    const bob = calm ? 0 : Math.sin(time * (2 + r.v * 0.9) + f.ph) * (0.05 + 0.02 * r.v);
    const wob = r.wobble && !calm ? Math.sin(time * 2.3 + f.ph) * 0.09 * Math.min(1, r.v) : 0;
    r.pos.set(x, y + bob, z); r.y0 = y;
    // the stallion (its feet-point 'SEAT' below the rider), leaning into its swim; then the rider on its back
    const lean = 0.1 + 0.06 * r.v;
    if (r.real) { r.real.pos.set(x, y + bob, z); r.real.yaw = r.yaw + wob; r.real.pitch = lean; }
    else { const k = -SEAT.z * MOUNT_H; r.mount.position.set(x + Math.sin(r.yaw) * k, y + bob - SEAT.y * MOUNT_H, z + Math.cos(r.yaw) * k); r.mount.rotation.set(lean, r.yaw + wob, 0, 'YXZ'); }
    f.pos.set(x, y + bob, z); f.yaw = r.yaw + wob;
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(lean * 0.5, f.yaw, wob * 0.6, 'YXZ');
    f.at.set(x, y + bob + f.h * 0.5, z);
  }

  // ---------- ch3 part 7c: in the water ----------
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const strokes = (f, rate, amp, dt, calm) => {
    if (calm) { f.infl[0] = 0; f.infl[1] = 0; return; }   // (reduced motion: a still float, the flippers at rest)
    f.stroke += dt * rate;
    f.infl[0] = Math.cos(f.stroke) * amp; f.infl[1] = Math.sin(f.stroke) * amp;
  };
  // treading water at their spot: riding the waves with a gentle bob, turned to you when you are near
  function tread(f, dt, P, time, calm, kind) {
    const x = f.spot.x, z = f.spot.z, wy = f.water + (calm ? 0 : waveAt(x, z) + Math.sin(time * 1.4 + f.ph) * TUNE.BOB);
    setPose(f, kind === 'wave' ? 'twave' : 'tread');
    strokes(f, kind === 'wave' ? 7 : TUNE.TREAD_RATE, 1, dt, calm);
    f.pos.set(x, treadY(f, wy), z);
    const px = P.pos.x - x, pz = P.pos.z - z;
    if (f.turn) f.yaw = turnTo(f.yaw, px * px + pz * pz < 30 * 30 ? Math.atan2(px, pz) : f.yaw0, damp(3, dt));
    let rx = 0, rz = 0;
    if (!calm) {
      rz = kind === 'wave' ? Math.sin(time * 3.5 + f.ph) * 0.06 : Math.sin(time * 0.9 + f.ph) * 0.03;
      rx = Math.sin(time * 0.7 + f.ph) * 0.03;
      if (kind === 'grumble') { rx -= 0.08; rz = Math.sin(time * 0.6 + f.ph) * 0.05; }
    }
    f.pitch = rx;
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(rx, f.yaw, rz, 'YXZ');
  }
  // a swimmer: swims about below, comes up to the surface to talk while you are near the top close by (or talking to
  // them), and goes back down once you have gone. u: 0 below .. 1 treading at the top
  const _h = new THREE.Vector3();
  function swimmer(f, dt, P, time, calm, speaker) {
    const sx = f.spot.x, sz = f.spot.z, talking = speaker === f.id;
    const ddx = P.pos.x - sx, ddz = P.pos.z - sz, across = Math.hypot(ddx, ddz), under = f.water - P.pos.y;
    const sameRoom = !f.room || f.room(P);
    if (!f.up) f.up = talking || (sameRoom && across < TUNE.RISE_R && under < TUNE.TOP_BAND);
    else f.up = talking || (sameRoom && across < TUNE.SINK_R && under < 3);
    const was = f.u;
    f.u = clamp(f.u + (f.up ? 1 : -1) * TUNE.RISE * dt * (calm ? 1.6 : 1), 0, 1);
    const rising = f.u >= was;
    // below: about their spot, slowly round a little loop (the kids: livelier), strokes as they go
    const t = time * (f.play ? 0.55 : 0.3) + f.ph, w = calm ? 0 : f.wander;
    _h.set(f.home.x + Math.cos(t) * w, f.home.y + (calm ? 0 : Math.sin(t * 2.1) * (f.play ? 0.22 : 0.1)), f.home.z + Math.sin(t) * w);
    let yawB = w > 0.05 ? Math.atan2(-Math.sin(t), Math.cos(t)) : f.yaw0;   // (along the loop)
    let pitchB = calm ? -0.18 : -0.18 + Math.sin(t * 2.1 + 0.8) * 0.12;
    if (f.idle === 'work') { pitchB = calm ? 0.2 : 0.2 + Math.sin(time * 2.4 + f.ph) * 0.18; yawB = f.yaw0; }
    else if (f.idle === 'hard') { pitchB = calm ? 0.3 : 0.3 + Math.sin(time * 4.2 + f.ph) * 0.22; yawB = f.yaw0; }
    else if (f.idle === 'grumble') { pitchB = -0.5; yawB = f.yaw0 + (calm ? 0 : Math.sin(time * 0.5 + f.ph) * 0.3); }
    // up: treading at their spot at the surface
    const wy = f.water + (calm ? 0 : waveAt(sx, sz) + Math.sin(time * 1.4 + f.ph) * TUNE.BOB);
    const k = sstep(0, 1, f.u);
    const topY = treadY(f, wy);
    f.pos.set(lerp(_h.x, sx, k), lerp(_h.y, topY, k), lerp(_h.z, sz, k));
    const px = P.pos.x - f.pos.x, pz = P.pos.z - f.pos.z;
    if (f.u >= 0.97) {   // at the top: treading, turned to you
      setPose(f, 'tread');
      strokes(f, TUNE.TREAD_RATE, 1, dt, calm);
      f.yaw = turnTo(f.yaw, Math.atan2(px, pz), damp(3, dt)); f.pitch = 0;
      const rz = calm ? 0 : Math.sin(time * 0.9 + f.ph) * 0.03;
      f.mesh.position.copy(f.pos); f.mesh.rotation.set(0, f.yaw, rz, 'YXZ');
      return;
    }
    setPose(f, 'swim');
    // on the way: nose up to rise (upright at the top), nose down to go back below; facing where they go, or you
    let pitch;
    if (f.u <= 0.001) pitch = pitchB;
    else if (rising) pitch = lerp(pitchB, -Math.PI / 2 + 0.05, sstep(0, 0.9, f.u));
    else pitch = lerp(pitchB, -Math.PI / 2 + 0.05, sstep(0.75, 1, f.u)) + 0.9 * Math.sin(Math.PI * clamp(f.u / 0.8, 0, 1));
    const yawT = f.u > 0.001 ? (rising ? Math.atan2(px, pz) : Math.atan2(_h.x - f.pos.x, _h.z - f.pos.z)) : yawB;
    f.yaw = turnTo(f.yaw, yawT, damp(f.u > 0.001 ? 3 : 1.5, dt)); f.pitch = pitch;
    const busy = f.idle === 'hard' ? 1.5 : f.idle === 'grumble' ? 0.55 : 1;
    strokes(f, TUNE.SWIM_RATE * busy * (f.play ? 1.2 : 1), 1, dt, calm);
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(pitch, f.yaw, 0, 'YXZ');
  }
  // where a worker carries a coral piece (js/mend.js): in front of the flippers, whatever their pose
  const HOLD = { swim: new THREE.Vector3(0.12, -0.2, 0.36), tread: new THREE.Vector3(0.22, 0.02, 0.3), twave: new THREE.Vector3(0.22, 0.02, 0.3), sit: new THREE.Vector3(0, 0.62, 0.38) };
  function holdAt(id, out) {
    const f = folk[id]; if (!f) return null;
    f.mesh.updateMatrixWorld();
    return f.mesh.localToWorld(out.copy(HOLD[f.pose] || HOLD.tread));
  }

  const api = {
    TUNE, folk, list, riders, CAST, LOOPS, SPOTS, B,
    // where one of them is now ({ x, y, z }), or null if they are not out
    where(id) { const f = folk[id]; return f && f.on ? f.pos : null; },
    place,                                             // (id, { x, z, yaw, turn?, hx?, hy?, hz?, wander? } | null): their place in the water, or put them away
    setIdle(id, kind) { if (folk[id]) folk[id].idle = kind; },   // 'stand' | 'wave' | 'hop' | 'work' | 'hard' | 'grumble' (mending day's)
    holdAt,                                            // (id, outVec3): where they carry something (mending day's coral)
    // a real stallion for a rider (js/stallion.js's handle: pos, yaw, pitch), or null for the plain one
    setMount(id, h) { const r = folk[id]?.rider; if (r) { r.real = h || null; if (h) r.mount.visible = false; } },
    // ch3 part 7: park a rider at { x, y (the seat), z, yaw } off their loop (mending day), or null: ride on from there,
    // picking the loop up at its nearest point (7c: a parked rider sits at the surface, whatever y says)
    park(id, spot) {
      const r = folk[id]?.rider; if (!r) return;
      if (spot) { r.park = { x: spot.x, y: spot.y, z: spot.z, yaw: spot.yaw || 0 }; r.yaw = r.park.yaw; r.rein = 0; r.linger = 0; r.talked = false; return; }
      if (!r.park) return;
      r.park = null; r.v = 0; r.rest = 0; r.rested = true;
      let bi = 0, bd = Infinity;
      for (let i = 0; i < r.n; i++) { const d = (r.px[i] - r.pos.x) ** 2 + (r.pz[i] - r.pos.z) ** 2; if (d < bd) { bd = d; bi = i; } }
      r.s = (bi / r.n) * r.len;
    },
    parked: (id) => !!folk[id]?.rider?.park,
    begin() {
      active = true;
      if (!rowsIn) { rowsIn = true; for (const f of list) C.act.add(f.row); }
      for (const r of riders) ride(r, 0, C.P, 0, true, null);
      for (const f of list) if (f.kind === 'swim' && f.on) { f.u = 0; f.up = false; }
    },
    end() { active = false; for (const f of list) { f.mesh.visible = false; f.shown = false; } for (const r of riders) r.mount.visible = false; },
    update(dt, P, time, camera) {
      if (!active) return;
      const calm = C.calm(), speaker = C.parts.story?.speaker || null;
      if (camera) cam.copy(camera.position); else cam.copy(P.pos);
      const see2 = TUNE.SEE * TUNE.SEE;
      const helloDue = !ch3.s.talked.includes('hello');
      for (const r of riders) ride(r, dt, P, time, calm, speaker);
      for (const f of list) {
        if (!f.on) { f.shown = false; if (f.mesh.visible) f.mesh.visible = false; continue; }
        const dx = cam.x - f.pos.x, dy = cam.y - f.pos.y, dz = cam.z - f.pos.z, c2 = dx * dx + dy * dy + dz * dz;
        f.shown = c2 < see2;
        const vis = f.shown;
        if (vis !== f.mesh.visible) f.mesh.visible = vis;
        const far = c2 > FAR * FAR;   // (the half-ring skin)
        if (f.far.visible !== far) { f.far.visible = far; f.near.visible = !far; }
        if (f.rider) { if (!f.rider.real && f.rider.mount.visible !== vis) f.rider.mount.visible = vis; continue; }
        if (f.kind === 'swim') { swimmer(f, dt, P, time, calm, speaker); continue; }
        if (!vis) continue;
        const px = P.pos.x - f.spot.x, pz = P.pos.z - f.spot.z, d2 = px * px + pz * pz;
        const kind = f.id === 'hattie' && helloDue && d2 < 45 * 45 ? 'wave' : f.idle;
        tread(f, dt, P, time, calm, kind);
        m4scale(f);
      }
    },
  };
  const m4scale = (f) => f.mesh.scale.set(f.h * f.wide, f.h, f.h);
  return api;
}
