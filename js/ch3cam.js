// Chapter three's ride camera (build-plan part 6): one shared, smoothed camera that js/tame.js (fixed, while a wild
// stallion bucks) and js/ride.js (behind your stallion, while you ride) ask for. It is not a part of its own: the first
// part that wants it makes it (C.cam). main.js places its own chase camera every frame before the story's update runs;
// this eases from that view to the one asked for, holds it there smoothly, and eases back to main.js's when nobody asks
// (so getting on and off never jumps). No shake, ever; under prefers-reduced-motion no field-of-view kick either.
//   camDirector(C) -> { want(target, look, fovAdd, rate), tick(dt, camera), after(fn), k, on }
//   want(): this frame, the camera should head for `target` looking at `look` (Vector3s, copied), with `fovAdd` degrees more
//   field of view, following at `rate` (/s). tick(): once a frame, after every part has asked (js/ride.js calls it; a
//   taming part with no riding part calls it itself). after(fn): fn(camera) runs at the end of every tick, once the camera
//   is where it will be drawn from (js/tame.js places its calm arc there).
import * as THREE from '../vendor/three.module.min.js';
import { floorY } from './world.js';

const damp = (r, dt) => 1 - Math.exp(-r * dt);
const smooth = (k) => k * k * (3 - 2 * k);
const EASE_OUT = 3;   // /s at most, easing back to main.js's camera

export function camDirector(C) {
  if (C.cam) return C.cam;
  const SOL = C.world?.solids?.withRocks || C.world?.solids;
  const wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3(), pos = new THREE.Vector3(), look = new THREE.Vector3();
  const mainPos = new THREE.Vector3(), mainQ = new THREE.Quaternion(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v = new THREE.Vector3();
  const anchor = new THREE.Vector3();
  let asked = false, k = 0, fovAdd = 0, fovNow = 0, rate = 4, started = false;
  const afters = [];
  // a place the camera may sit: not in rock, not under the floor (pulled in toward `from` until it is)
  function clear(from, to) {
    for (let i = 0; i < 8; i++) {
      const bad = (SOL?.dist && SOL.dist(to.x, to.y, to.z) < 0.45) || to.y < floorY(to.x, to.z) + 0.5;
      if (!bad) return to;
      to.lerp(from, 0.25);
    }
    return to;
  }
  const api = {
    get k() { return k; }, get on() { return k > 0.001; },
    want(target, lookAt, fov = 0, r = 4, from = null) {
      asked = true; wantPos.copy(target); wantLook.copy(lookAt); fovAdd = C.calm?.() ? 0 : fov; rate = r;
      anchor.copy(from || lookAt);
    },
    after(fn) { afters.push(fn); },
    tick(dt, camera) {
      tick0(dt, camera);
      if (camera) for (let i = 0; i < afters.length; i++) afters[i](camera);
    },
  };
  function tick0(dt, camera) {
    if (!camera) { asked = false; return; }
    const goal = asked ? 1 : 0;
    asked = false;
    if (goal === 0 && k <= 0.001) { k = 0; started = false; fovNow = 0; return; }
    // main.js's view this frame (it has just placed it)
    mainPos.copy(camera.position); mainQ.copy(camera.quaternion);
    if (!started) {   // (from where main.js's camera is: the ease starts there)
      started = true; pos.copy(camera.position);
      look.copy(camera.position).add(v.set(0, 0, -10).applyQuaternion(camera.quaternion));
    }
    k += (goal - k) * damp(goal ? 2.6 : 2.2, dt);
    if (goal && k > 0.999) k = 1;
    if (!goal && k < 0.002) k = 0;
    if (goal) {
      // (asked again while still easing out from far off, after a jump of the test's or the story's: start from main.js's view)
      if (pos.distanceToSquared(mainPos) > 900) { pos.copy(mainPos); look.copy(mainPos).add(v.set(0, 0, -10).applyQuaternion(mainQ)); }
      clear(anchor, wantPos);
      pos.lerp(wantPos, damp(rate, dt));
      look.lerp(wantLook, damp(rate * 1.4, dt));
      clear(anchor, pos);
    } else {
      // easing out: drift back toward main.js's own view, so being asked again soon after starts near it, not where it was
      // (no faster than EASE_OUT: the ride's camera sits well off to the side at the top, and hopping off moves you too)
      pos.lerp(mainPos, damp(Math.min(rate, EASE_OUT), dt));
      look.lerp(v.set(0, 0, -10).applyQuaternion(mainQ).add(mainPos), damp(Math.min(rate, EASE_OUT) * 1.4, dt));
    }
    const s = smooth(k);
    m4.lookAt(pos, look, camera.up);
    q.setFromRotationMatrix(m4);
    camera.position.lerpVectors(mainPos, pos, s);
    camera.quaternion.copy(mainQ).slerp(q, s);
    // the field of view: main.js's own base, plus the ride's (set outright, so main.js's ease toward its own never stacks)
    fovNow += (fovAdd * (goal ? 1 : 0) - fovNow) * damp(3, dt);
    const base = camera.aspect < 1 ? 78 : 62, f = camera.fov + (base + fovNow - camera.fov) * s;
    if (Math.abs(f - camera.fov) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    if (k === 0) { started = false; fovNow = 0; }
  }
  C.cam = api;
  return api;
}
