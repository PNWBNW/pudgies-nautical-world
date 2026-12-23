// The tide stallions on Waterville (build-plan part 5; docs/CHAPTER3.md "Sneak and catch", the coats of addendum 3).
// The model itself is js/stallion.js (the stallion lab's module, copied in unchanged: createStallion and its API); this
// part makes them, drives them and keeps the wild herd. Every stallion is built here, at create time, hidden, so the
// title's warm-up compiles its one program before a dive starts.
//
// The wild herd: seven stallions, each in its own bright coat (no two alike; every coat the model has can turn up), in
// three loose bands that graze the shallows round the three Whisper Weed patches and their grape flats. They drift,
// nose about, graze the sea lettuce, glance at you. They are shy, never frightened by a slow penguin: come close and
// they ease away; come fast and they dart off, then settle again. Look at one a moment from a little way off and it
// looks back, curious: that one is your favourite now, and it is the one that comes to your grapes (js/sneak.js). No
// coat is rarer or harder than another; the coats are rolled again on every load (so after a replay too).
//
//   createStallions(C) -> { make(kind, opts) -> h, free(h), wild: [h], herd, fav, label(coat), claim(h, who), release(h),
//                           rehome(h, home?), homes, reroll(seed), update(dt, P, time, camera), TUNE }
//   h: { s (the model's API), group, pos, yaw, pitch, roll, coat, tack, visible, mood: { fear, crest, tail, lean, chew,
//        tired }, speed (0..1 of a gallop), turn, spooked, eating, alert, look (a Vector3 to look at, or null), moodName,
//        home, owner (null: the herd's; 'sneak', 'tame', ...: that part drives it), wild }
// Mood shows only on the stallion (alarm: ears up, mane flared, eyes wide; tired: lids heavy) through the model's state.
import * as THREE from '../vendor/three.module.min.js';
import { createStallion, COAT_NAMES } from './stallion.js';
import { floorY } from './world.js';
import { clamp, mulberry32 } from './util.js';

// what the coats are called on screen (the lock ring's name, the toast when one notices you, the catch)
export const COAT_LABEL = {
  seagrass: 'Seagrass', mist: 'Mist', kelp: 'Kelp', coral: 'Coral', tide: 'Ocean blue', sunpatch: 'Sunpatch gold',
  pearl: 'Lilac pearl', mint: 'Mint', rose: 'Rose', sky: 'Sky', sunset: 'Sunset', midnight: 'Midnight',
};
const TAU = Math.PI * 2;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function createStallions(C) {
  const { scene, world } = C;
  const L = C.L || {};
  const TUNE = {
    WILD: 7,            // the wild herd
    FAR: 80,            // metres: beyond this from the camera a stallion is hidden and not animated
    ROAM: 15,           // metres round its band's middle that one wanders
    WANDER: 1.5,        // m/s, drifting about
    SHY_R: 8,           // a penguin this near (slow) is eased away from
    SHY_FAST_R: 13,     // a fast one this near
    FAST: 3.2,          // m/s: a penguin this quick is fast
    DART_R: 10,         // fast and this near: a dart (spooked), then easing away
    CURIOUS_R: 24,      // looked at from this near (and no nearer than SHY_R), it looks back
    CURIOUS_CONE: 0.42, // radians either side of the view's middle
    FAV_AFTER: 0.6,     // seconds of looking back: it is your favourite
    MAX_TURN: 1.3,      // rad/s
    SETTLE: 60,         // seconds a rehomed one keeps near its new patch once there
    TRAVEL: 5.6,        // m/s, on its way to another band (a swimmer cruises at 6.5, so a child can follow the trail)
    GALLOP: 14,         // m/s at speed 1 (the model's own scale: 0.65 is a 9 m/s cruise)
  };
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), camDir = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const all = [];
  let favToastAt = -99, seedN = 0, cam = null;

  // ---------- the bands' homes: between each Whisper Weed patch and its grape flat, a little out to open water ----------
  const homes = (L.weeds || []).map((w, i) => {
    const f = (L.flats || [])[i] || w;
    const mx = (w.x + f.x) / 2, mz = (w.z + f.z) / 2, out = Math.hypot(mx, mz) || 1;
    return { id: w.id, x: mx + (mx / out) * 8, z: mz + (mz / out) * 8, weed: w, flat: f, n: 0 };
  });

  // ---------- one stallion ----------
  function make(kind = 'wild', opts = {}) {
    const coat = opts.coat || 'seagrass';
    const s = createStallion({ coat, saddled: !!opts.saddled, seed: opts.seed ?? all.length * 7 + 3, accent: opts.accent });
    const g = s.group;
    g.visible = false;
    g.rotation.order = 'YXZ';
    scene.add(g);
    const h = {
      s, group: g, pos: g.position, yaw: 0, pitch: 0, roll: 0, coat, tack: !!opts.saddled, visible: false, kind,
      mood: { fear: 0, crest: 0, tail: 0, lean: 0, chew: 0, tired: 0 },
      speed: 0, turn: 0, spooked: false, eating: false, alert: 0, look: null, moodName: 'calm',
      vel: new THREE.Vector3(), home: -1, owner: null, wild: kind === 'wild', far: true, state: 'wander', t: 0, tgt: new THREE.Vector3(), seen: 0, lookAng: Infinity, settle: 0, rehoming: false,
    };
    all.push(h);
    return h;
  }
  function free(h) {
    const i = all.indexOf(h); if (i >= 0) all.splice(i, 1);
    const w = wild.indexOf(h); if (w >= 0) wild.splice(w, 1);
    scene.remove(h.group); h.s.dispose();
    if (api.fav === h) api.fav = null;
  }
  // the model, from h's fields (every frame it is near enough to be seen)
  function drive(h, dt, camera) {
    const g = h.group;
    g.rotation.set(h.pitch, h.yaw, h.roll);
    const near = !camera || camera.position.distanceToSquared(h.pos) < TUNE.FAR * TUNE.FAR;
    g.visible = h.visible && near;
    h.far = !near;
    if (!g.visible) return;
    if (h.tack !== h.s.saddled) h.s.setSaddled(h.tack);
    if (h.coat !== h.s.coat) h.s.setColor(h.coat);
    if (h.moodName !== h.s.mood) h.s.setMood(h.moodName);
    g.updateMatrixWorld(true);
    h.s.lookAt(h.look);
    const m = h.mood;
    h.s.update(dt, { speed: h.speed, turn: h.turn, alert: Math.max(h.alert, m.fear), tired: m.tired, eating: h.eating || m.chew > 0.5, spooked: h.spooked });
  }

  // ---------- the wild herd ----------
  const wild = [];
  for (let i = 0; i < TUNE.WILD; i++) { const h = make('wild', { seed: 11 + i * 5 }); h.visible = true; wild.push(h); }
  // coats, homes and places: rolled (Math.random on a real load: a new herd each time, after a replay too; tests pass a seed)
  function reroll(seed) {
    const r = seed === undefined ? Math.random : mulberry32(seed >>> 0);
    seedN++;
    const coats = COAT_NAMES.slice();
    for (let i = coats.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [coats[i], coats[j]] = [coats[j], coats[i]]; }
    for (const hm of homes) hm.n = 0;
    wild.forEach((h, i) => {
      h.coat = coats[i % coats.length];
      // the band nearest the way in from the spawn gets three, the others two each
      const home = homes.length ? (i < 3 ? 1 % homes.length : i < 5 ? 0 : 2 % homes.length) : -1;
      h.home = home; if (home >= 0) homes[home].n++;
      h.owner = null; h.state = 'wander'; h.t = r() * 3; h.spooked = false; h.eating = false; h.look = null; h.moodName = 'calm'; h.alert = 0;
      const hm = homes[home] || { x: 0, z: 0 };
      const a = r() * TAU, q = 4 + r() * (TUNE.ROAM - 4);
      h.pos.set(hm.x + Math.cos(a) * q, 0, hm.z + Math.sin(a) * q);
      h.pos.y = midY(h.pos.x, h.pos.z, r());
      h.yaw = r() * TAU; h.vel.set(0, 0, 0);
      pickTarget(h, r);
    });
    api.fav = null;
  }
  // a height in the water at (x, z): over the floor, under the surface (they swim in the sunny band, where you see them)
  function midY(x, z, k = 0.5) {
    const fy = floorY(x, z), lo = fy + 1.4, hi = -1.1;
    return hi <= lo ? (lo + hi) / 2 : lo + (hi - lo) * (0.25 + 0.6 * k);
  }
  function pickTarget(h, r = C.rand) {
    const hm = homes[h.home] || { x: h.pos.x, z: h.pos.z };
    const settling = h.settle > 0;   // (just come to this band after a slide-off: it keeps close to the patch a while)
    const a = r() * TAU, q = 3 + r() * ((settling ? 8 : TUNE.ROAM) - 3);
    // a band keeps loosely together: near its mates' middle as often as not
    let cx = hm.x, cz = hm.z, n = 0;
    if (!settling) for (const o of wild) if (o !== h && o.home === h.home && !o.owner) { cx += o.pos.x; cz += o.pos.z; n++; }
    if (n) { cx = (cx + hm.x * 2) / (n + 2); cz = (cz + hm.z * 2) / (n + 2); }
    const x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
    h.tgt.set(x, midY(x, z, r()), z);
  }
  // one wild stallion's brain, when no part has claimed it
  function herdStep(h, dt, P, time) {
    h.t -= dt;
    if (h.settle > 0) h.settle -= dt;
    const dx = h.pos.x - P.pos.x, dy = h.pos.y - P.pos.y, dz = h.pos.z - P.pos.z, d = Math.hypot(dx, dy, dz);
    const pv = P.vel.length(), fast = pv > TUNE.FAST;
    let want = TUNE.WANDER, eat = false, spook = false, alert = 0, look = null, mood = 'calm';
    // shy: eased away from a penguin (darting from a fast one), then back to grazing. Not while it travels to a new band
    // (after a slide-off): it keeps on its way, so the stirred sand leads somewhere, even with you right behind it
    const going = h.state === 'travel' && h.rehoming;
    if (!going && fast && d < TUNE.DART_R && h.state !== 'dart') { h.state = 'dart'; h.t = 1.4; C.audio?.squidJet?.(0.4); }
    else if (!going && h.state !== 'dart' && (d < TUNE.SHY_R || (fast && d < TUNE.SHY_FAST_R))) { h.state = 'shy'; h.t = 2.5; }
    if (h.state === 'dart' || h.state === 'shy') {
      v1.set(dx, 0, dz).normalize();
      // away, and a little back toward home so it never leaves its band for long
      const hm = homes[h.home];
      if (hm) { v2.set(hm.x - h.pos.x, 0, hm.z - h.pos.z); const k = clamp(v2.length() / 30, 0, 0.8); v1.addScaledVector(v2.normalize(), k).normalize(); }
      h.tgt.set(h.pos.x + v1.x * 10, midY(h.pos.x + v1.x * 10, h.pos.z + v1.z * 10, 0.6), h.pos.z + v1.z * 10);
      want = h.state === 'dart' ? 8 : 3.2; spook = h.state === 'dart' && h.t > 0.6; alert = 0.7; look = d < 16 ? P.pos : null;
      if (h.t <= 0) { h.state = 'wander'; h.t = 2 + C.rand() * 3; }
    } else if (h.state === 'graze') {
      want = 0; eat = true;
      // part 7b: grazing, it still notices a slow penguin looking its way: it lifts its head, looks back, and the look
      // counts (so a child's pick answers within a second, grazing or not); it goes on grazing as soon as you look away
      if (curious(h, P, dx, dy, dz, d, pv, dt)) { eat = false; look = P.pos; mood = 'curious'; if (h.t < 1) h.t = 1; }
      else if (h.t <= 0) { h.state = 'wander'; pickTarget(h); h.t = 3 + C.rand() * 5; }
    } else if (h.state === 'travel') {   // (rehomed: on its way to another band; a swimmer, at 6.5 m/s, keeps up)
      const left = Math.hypot(h.pos.x - h.tgt.x, h.pos.z - h.tgt.z);
      // held against a rock on its straight way there (under a metre in 2 s): off to one side for a bit, then on; still held: the other side
      const w = (h.way ||= { x: h.pos.x, z: h.pos.z, t: 0, go: 0, side: 1 });
      if (w.go > 0) w.go -= dt;
      else if (Math.hypot(h.pos.x - w.x, h.pos.z - w.z) > 1) { w.x = h.pos.x; w.z = h.pos.z; w.t = 0; }
      else if ((w.t += dt) > 2) { w.t = 0; w.go = 2.5; w.side = -w.side; }
      want = h.rehoming && left > 25 ? TUNE.TRAVEL : 4.5;
      if (h.rehoming && d < 12) { look = P.pos; alert = 0.3; }   // (it keeps an eye on whoever follows)
      // there. Rehomed (after a slide-off): it settles to graze a good while at its new patch, so whoever followed the
      // sand finds it; home again after a bolt or a meal: it wanders, as before
      if (left < 3) {
        if (h.rehoming) { h.rehoming = false; h.settle = TUNE.SETTLE; h.state = 'graze'; h.t = 10 + C.rand() * 5; h.tgt.y = floorY(h.pos.x, h.pos.z) + 1.25; }
        else { h.state = 'wander'; pickTarget(h); }
      }
      if (C.rand() < dt * 4) C.fx?.puff?.(v2.set(h.pos.x, floorY(h.pos.x, h.pos.z) + 0.2, h.pos.z), 2, 0.6);   // a trail of stirred sand shows the way it went
    } else {   // wander: drift to a spot, now and then graze there a while
      if (Math.hypot(h.pos.x - h.tgt.x, h.pos.z - h.tgt.z) < 1.5 || h.t < -12) {
        if (C.rand() < 0.45) { h.state = 'graze'; h.t = 4 + C.rand() * 5; h.tgt.y = floorY(h.pos.x, h.pos.z) + 1.25; }
        else { pickTarget(h); h.t = 2 + C.rand() * 4; }
      }
      if (h.t > 0 && h.state === 'wander') want = TUNE.WANDER * 0.35;   // (a pause at each spot)
      // curious: a slow penguin a little way off, looking its way: it looks back (and becomes the favourite)
      if (curious(h, P, dx, dy, dz, d, pv, dt)) { look = P.pos; mood = 'curious'; want *= 0.3; }
    }
    if (h.state === 'graze' && mood !== 'curious') { look = null; }
    if (h.state === 'travel' && h.way?.go > 0) {   // (round the rock: across its way, a little back)
      const tx = h.tgt.x, tz = h.tgt.z, a = Math.atan2(tx - h.pos.x, tz - h.pos.z) + 1.8 * h.way.side;
      h.tgt.x = h.pos.x + Math.sin(a) * 8; h.tgt.z = h.pos.z + Math.cos(a) * 8;
      steer(h, dt, want, 0);
      h.tgt.x = tx; h.tgt.z = tz;
    } else steer(h, dt, want, eat ? 0.32 : 0);
    h.eating = eat && h.state === 'graze' && Math.abs(h.pos.y - h.tgt.y) < 0.6; h.spooked = spook; h.alert = alert; h.look = look; h.moodName = mood;
    return d;
  }
  // looked at: a slow penguin (under 2.2 m/s) SHY_R to CURIOUS_R away whose facing, or whose view (the camera: a
  // snorkeller at the top looks down past its own nose), is within CURIOUS_CONE of it. Counts h.seen up while it is, and
  // down when not (no allocation: v1 and v2 are scratch)
  function curious(h, P, dx, dy, dz, d, pv, dt) {
    if (d > TUNE.SHY_R && d < TUNE.CURIOUS_R && pv < 2.2) {
      const P = C.P || C.hooks?.player;
      let ang = Math.PI;
      if (P?.fwd) ang = Math.acos(clamp((dx * P.fwd.x + dy * P.fwd.y + dz * P.fwd.z) / (d || 1), -1, 1));   // (from the penguin to it)
      if (ang >= TUNE.CURIOUS_CONE && cam) {
        v1.set(h.pos.x - cam.position.x, h.pos.y - cam.position.y, h.pos.z - cam.position.z);
        const cd = v1.length();
        if (cd > 1e-3) ang = Math.min(ang, Math.acos(clamp(v1.dot(camDir) / cd, -1, 1)));
      }
      if (ang < TUNE.CURIOUS_CONE) { h.seen += dt; h.lookAng = ang * d; return true; }   // (lookAng: how far off the middle, in metres at its distance: about how many bodies off)
      h.seen = Math.max(0, h.seen - dt);
      return false;
    }
    h.seen = Math.max(0, h.seen - dt * 2);
    return false;
  }
  // swim toward h.tgt at `want` m/s, turning the way a seahorse does (it faces where it goes), pitched by `nose`
  function steer(h, dt, want, nose = 0) {
    v1.subVectors(h.tgt, h.pos);
    const flat = Math.hypot(v1.x, v1.z);
    if (want > 0.05 && flat > 0.3) {
      const yawT = Math.atan2(v1.x, v1.z), dYaw = angDiff(yawT, h.yaw), mt = TUNE.MAX_TURN * (h.spooked ? 2.2 : 1) * dt;
      const turn = clamp(dYaw, -mt, mt);
      h.yaw += turn; h.turn += (clamp(turn / (dt || 1) / 1.6, -1, 1) - h.turn) * Math.min(1, dt * 4);
      const sp = want * clamp(Math.cos(dYaw) * 0.7 + 0.3, 0.2, 1) * clamp(flat / 3, 0.25, 1);
      v2.set(Math.sin(h.yaw) * sp, clamp(v1.y, -1, 1) * Math.min(1.2, sp), Math.cos(h.yaw) * sp);
    } else { v2.set(0, clamp(v1.y, -0.6, 0.6), 0); h.turn *= 1 - Math.min(1, dt * 3); }
    h.vel.lerp(v2, Math.min(1, dt * (h.spooked ? 5 : 1.6)));
    h.pos.addScaledVector(h.vel, dt);
    keepOut(h);
    h.pitch += (nose - h.pitch) * Math.min(1, dt * 2);
    h.speed = clamp(Math.hypot(h.vel.x, h.vel.z) / TUNE.GALLOP, 0, 1);
  }
  // off the floor, under the surface, out of rock, inside the map
  function keepOut(h) {
    const fy = floorY(h.pos.x, h.pos.z) + 1.0;
    if (h.pos.y < fy) h.pos.y = fy;
    if (h.pos.y > -0.9) h.pos.y = -0.9;
    (world.solids?.withRocks || world.solids)?.push?.(h.pos, 1.1, h.vel);
    if (world.edge) { const e = world.edge(h.pos.x, h.pos.z, v1); if (e < 4) { h.pos.x += v1.x * (4 - e) * 0.1; h.pos.z += v1.z * (4 - e) * 0.1; } }
  }
  // another band takes it in (after a slide-off in taming, or a bolt): it swims there, leaving stirred sand behind it
  function rehome(h, home) {
    if (!homes.length) return;
    if (home === undefined || home === h.home) { let best = -1, bd = Infinity; homes.forEach((hm, i) => { if (i === h.home) return; const dd = Math.hypot(hm.x - h.pos.x, hm.z - h.pos.z); if (dd < bd) { bd = dd; best = i; } }); home = best; }
    if (h.home >= 0) homes[h.home].n--;
    h.home = home; homes[home].n++;
    h.owner = null; h.state = 'travel'; h.rehoming = true; h.spooked = false; h.eating = false;
    const hm = homes[home];
    h.tgt.set(hm.x, midY(hm.x, hm.z, 0.5), hm.z);
  }

  const api = {
    TUNE, COAT_LABEL, homes, wild, all, herd: null,   // (herd: the corral stallions, one instanced mesh; not built yet)
    fav: null,
    label: (coat) => COAT_LABEL[coat] || coat,
    make, free, rehome, reroll, steer, keepOut, midY,
    get seed() { return seedN; },
    claim(h, who) { h.owner = who; h.state = 'claimed'; h.rehoming = false; },
    release(h, home = true) { h.rehoming = false; h.owner = null; h.look = null; h.eating = false; h.spooked = false; h.alert = 0; h.mood.fear = 0; h.moodName = 'calm'; if (home) { h.state = 'travel'; const hm = homes[h.home]; if (hm) h.tgt.set(hm.x, midY(hm.x, hm.z, 0.5), hm.z); } else h.state = 'wander'; },
    begin() { for (const h of wild) h.visible = true; },
    end() { for (const h of all) h.group.visible = false; },
    update(dt, P, time, camera) {
      if (!P) return;
      cam = camera || null;
      if (cam) cam.getWorldDirection(camDir);   // (once a frame, for curious())
      let best = null, bs = 0, aimed = null, ba = Infinity;
      for (const h of wild) {
        h.lookAng = Infinity;
        if (!h.owner) herdStep(h, dt, P, time);
        if (!h.owner && h.seen > bs) { bs = h.seen; best = h; }
        // (part 7b: of those looked at long enough, the one nearest the middle of your view right now wins (measured in its
        // own size: a near one a little below the middle beats a far one just above it), so with two in view the one a
        // child is aiming at is the one picked)
        if (!h.owner && h.seen >= TUNE.FAV_AFTER && h.lookAng < ba) { ba = h.lookAng; aimed = h; }
      }
      if (aimed) { best = aimed; bs = aimed.seen; }
      // a favourite: the one that has looked back at you longest just now (it stays yours until another one does)
      if (best && bs >= TUNE.FAV_AFTER && best !== api.fav) {
        api.fav = best;
        if (time - favToastAt > 6 && C.ch3 && ['grapes', 'catch', 'tame'].includes(C.ch3.s.step)) { favToastAt = time; C.hud?.toast?.(`${api.label(best.coat)} <small>tide stallion</small>`); }
      }
      for (const h of all) drive(h, dt, camera);
    },
  };
  reroll();
  return api;
}
