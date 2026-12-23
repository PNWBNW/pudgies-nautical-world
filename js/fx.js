// Small effects: bubbles and sparks, the bubble ring, a squid's ink, and the tail of caught fish.
import * as THREE from '../vendor/three.module.min.js';
import { damp, smoothstep } from './util.js';

export function createFx(scene, camera) {
  // ---------- bubbles and sparks: one pooled instanced mesh ----------
  const CAP = 320;
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.5, 12, 9),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false }),
    CAP,
  );
  mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.count = 0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  const parts = [];
  const m4 = new THREE.Matrix4(), col = new THREE.Color(), white = new THREE.Color(0xeaffff);
  const ident = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();

  function emit(pos, { count = 1, spread = 0.3, color = white, size = 0.12, life = 1.6, rise = 1.6, vel = null, speed = 0 }) {
    for (let i = 0; i < count; i++) {
      if (parts.length >= CAP) parts.shift();
      const p = {
        x: pos.x + (Math.random() - 0.5) * spread, y: pos.y + (Math.random() - 0.5) * spread, z: pos.z + (Math.random() - 0.5) * spread,
        vx: (Math.random() - 0.5) * speed, vy: (Math.random() - 0.5) * speed, vz: (Math.random() - 0.5) * speed,
        life: life * (0.6 + Math.random() * 0.6), age: 0, size: size * (0.5 + Math.random()), rise,
        r: 1, g: 1, b: 1, ph: Math.random() * 6.28,
      };
      if (vel) { p.vx += vel.x; p.vy += vel.y; p.vz += vel.z; }
      col.set(color); p.r = col.r; p.g = col.g; p.b = col.b;
      parts.push(p);
    }
  }

  // ---------- bubble ring ----------
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xeaffff, transparent: true, opacity: 0.8, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 8, 28), ringMat);
  ring.visible = false; ring.renderOrder = 7;
  scene.add(ring);
  const ringState = { active: false, pos: new THREE.Vector3(), dir: new THREE.Vector3(), gone: 0, range: 14, speed: 18, target: null };
  const zAxis = new THREE.Vector3(0, 0, 1);

  // ---------- ink: the dark cloud a squid leaves behind ----------
  // Each cloud is a dozen soft dark puffs that swell, drift and thin out over a few seconds. One instanced mesh for all of them.
  // From outside a cloud is dark. With the diver or the camera in it, it thins to a haze: the view is never blacked out.
  const INK_PUFFS = 12, INK_MAX = 5, INK_LIFE = 7.5, INK_FADE = 3;
  const inkAttr = new THREE.InstancedBufferAttribute(new Float32Array(INK_PUFFS * INK_MAX * 2), 2);   // (how thick, how much it glows)
  inkAttr.setUsage(THREE.DynamicDrawUsage);
  const inkGeo = new THREE.SphereGeometry(0.5, 14, 10);
  inkGeo.setAttribute('aInk', inkAttr);
  const inkMesh = new THREE.InstancedMesh(inkGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uColor: { value: new THREE.Color(0x0b0718) }, uGlow: { value: new THREE.Color(0x2fd0e6) } }]),
    vertexShader: `attribute vec2 aInk; varying float vA; varying float vG; varying float vFace;
      #include <fog_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vFace = abs(dot(n, normalize(-mvPosition.xyz)));
        vA = aInk.x; vG = aInk.y;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uColor; uniform vec3 uGlow; varying float vA; varying float vG; varying float vFace;
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(mix(uColor, uGlow * 0.35, vG * 0.5), vA * smoothstep(0.0, 0.8, vFace));   // thick in the middle, thin to nothing at the edge
        #include <fog_fragment>
        gl_FragColor.rgb += uGlow * vG * 0.16 * (1.0 - vFace * 0.6);   // the ink of the deep squid glows a little, or nobody would see it in the dark
      }`,
  }), INK_PUFFS * INK_MAX);
  inkMesh.frustumCulled = false; inkMesh.renderOrder = 6; inkMesh.count = 0;
  inkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(inkMesh);
  const INK_DARK = 0.6, INK_HAZE = 0.12;   // how dark one puff is, seen from outside .. from inside
  const inks = [];
  const inkRadius = (c) => c.r * (0.3 + 0.7 * (1 - Math.exp(-c.age * 2.4))) + c.age * 0.1;
  const inkStrength = (c) => Math.min(1, c.age / 0.2) * (1 - smoothstep(INK_LIFE - INK_FADE, INK_LIFE, c.age));

  // ---------- tail of caught fish, each riding in a bubble ----------
  const TAIL = 10;
  const bubbleGeo = new THREE.SphereGeometry(0.24, 14, 10);
  const blobGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const tail = [];
  for (let i = 0; i < TAIL; i++) {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({ color: 0xdffaff, transparent: true, opacity: 0.2, depthWrite: false }));
    const blob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    blob.scale.set(0.7, 0.9, 1.5);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 4), blob.material);
    fin.rotation.x = Math.PI / 2; fin.scale.x = 0.25; fin.position.z = -0.19;
    shell.renderOrder = 8;
    g.add(blob, fin, shell);
    g.visible = false;
    scene.add(g);
    tail.push({ g, blob, pos: new THREE.Vector3(), sp: null, pop: 0 });
  }
  let tailCount = 0;

  const api = {
    bubbles(pos, count = 3, size = 0.12, spread = 0.3) { emit(pos, { count, size, spread, speed: 0.6 }); },
    puff(pos, count = 4, size = 0.5) { emit(pos, { count, size: 0.09 + size * 0.05, spread: size * 0.6, speed: 0.8, life: 1.1 }); },
    spark(pos, count = 6, color = 0xffe27a, speed = 4) { emit(pos, { count, color, size: 0.1, spread: 0.3, speed, rise: 0.2, life: 0.8 }); },
    burst(pos, color) {
      emit(pos, { count: 8, size: 0.1, spread: 0.5, speed: 3.2, life: 0.9 });
      emit(pos, { count: 8, color, size: 0.09, spread: 0.3, speed: 4.5, rise: 0.3, life: 0.7 });
    },

    fireRing(pos, dir, target) {
      ringState.active = true; ringState.pos.copy(pos); ringState.dir.copy(dir).normalize(); ringState.gone = 0; ringState.target = target || null;
      ring.visible = true;
    },
    get ring() { return ringState; },

    // A squirt of ink at pos, pushed along dir (toward whoever it is meant for). r: how big the cloud gets, in metres;
    // glow 0..1: the ink of a deep squid gives off a little light.
    ink(pos, dir, r = 2.3, glow = 0) {
      if (inks.length >= INK_MAX) inks.shift();
      const c = { pos: pos.clone(), vel: dir.clone().multiplyScalar(3.2), r, glow, age: 0, puffs: [] };
      for (let i = 0; i < INK_PUFFS; i++) {
        const a = Math.random() * 6.283, y = Math.random() * 2 - 1, h = Math.sqrt(1 - y * y), d = i === 0 ? 0 : 0.35 + 0.65 * Math.cbrt(Math.random());
        c.puffs.push({ x: Math.cos(a) * h * d, y: y * d * 0.8, z: Math.sin(a) * h * d, s: 0.75 + Math.random() * 0.55, ph: Math.random() * 6.28 });
      }
      inks.push(c);
      emit(pos, { count: 6, color: 0x2a2140, size: 0.12, spread: 0.6, speed: 2.5, rise: 0.3, life: 1.2 });
      return c;
    },
    // How thick the ink is at a point: 0 clear water .. 1 the middle of a fresh cloud.
    inkAt(p) {
      let k = 0;
      for (const c of inks) {
        const R = inkRadius(c) * 1.05, d = Math.hypot(p.x - c.pos.x, p.y - c.pos.y, p.z - c.pos.z);
        if (d < R) k = Math.max(k, inkStrength(c) * (1 - smoothstep(R * 0.55, R, d)));
      }
      return k;
    },
    get inkClouds() { return inks; },
    inkClear() { inks.length = 0; inkMesh.count = 0; },

    tailAdd(sp) {
      if (tailCount >= TAIL) return;
      const t = tail[tailCount++];
      t.sp = sp; t.pop = 1;
      t.blob.material.color.set(sp.main);
      t.g.visible = true;
    },
    get tailCount() { return tailCount; },
    // Pop the last bubble; returns its species (or null when the tail is empty).
    tailPop() {
      if (!tailCount) return null;
      const t = tail[--tailCount];
      t.g.visible = false;
      api.burst(t.pos, t.sp.main);
      return t.sp;
    },
    tailClear() { while (tailCount) tail[--tailCount].g.visible = false; },
    tailReset(pos) { for (const t of tail) t.pos.copy(pos); },

    // onRingPass(point) is called as the ring travels, so fish near it can react.
    update(dt, time, anchor, back, onRingPass) {
      // particles
      let n = 0;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.age += dt;
        if (p.age >= p.life || p.y > -0.1) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
        const dr = damp(2.5, dt);
        p.vx -= p.vx * dr; p.vz -= p.vz * dr; p.vy += (p.rise - p.vy) * dr;
        p.x += (p.vx + Math.sin(time * 5 + p.ph) * 0.25) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      }
      for (const p of parts) {
        const k = p.age / p.life, s = p.size * (k < 0.15 ? k / 0.15 : 1 - Math.max(0, k - 0.75) * 3.2);
        m4.compose(pv.set(p.x, p.y, p.z), ident, sv.setScalar(Math.max(0.001, s)));
        mesh.setMatrixAt(n, m4);
        mesh.setColorAt(n, col.setRGB(p.r, p.g, p.b));
        n++;
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

      // ink
      let ni = 0, hazy = 0;
      for (const c of inks) {   // (c.near: 1 with the camera or the diver in the cloud, 0 with both a few metres off)
        const R = inkRadius(c);
        c.near = 1 - Math.min(smoothstep(1.5, 5.5, camera.position.distanceTo(c.pos) - R * 1.4), smoothstep(1, 1.5, anchor.distanceTo(c.pos) / R));
        hazy += c.near * inkStrength(c);
      }
      for (let i = inks.length - 1; i >= 0; i--) {
        const c = inks[i];
        c.age += dt;
        if (c.age >= INK_LIFE) { inks.splice(i, 1); continue; }
        c.pos.addScaledVector(c.vel, dt); c.vel.multiplyScalar(1 - damp(2.6, dt)); c.pos.y += 0.06 * dt;
        const R = inkRadius(c), k = inkStrength(c) * (INK_DARK + (INK_HAZE / Math.max(1, hazy) - INK_DARK) * c.near);
        for (const pf of c.puffs) {
          const w = 0.12 * Math.sin(time * 0.9 + pf.ph);
          m4.compose(pv.set(c.pos.x + pf.x * R * (0.72 + w), c.pos.y + pf.y * R * 0.72 + w * 0.4, c.pos.z + pf.z * R * (0.72 - w)), ident, sv.set(R * pf.s * 1.15, R * pf.s, R * pf.s * 1.15));
          inkMesh.setMatrixAt(ni, m4);
          inkAttr.setXY(ni, k, c.glow);
          ni++;
        }
      }
      inkMesh.count = ni;
      if (ni) { inkMesh.instanceMatrix.needsUpdate = true; inkAttr.needsUpdate = true; }

      // ring
      if (ringState.active) {
        const t = ringState.target;
        if (t && !t.dead) {            // lean toward what it was aimed at
          pv.subVectors(t.pos, ringState.pos);
          if (pv.lengthSq() > 0.01) ringState.dir.lerp(pv.normalize(), damp(5, dt)).normalize();
        }
        const step = ringState.speed * dt;
        ringState.pos.addScaledVector(ringState.dir, step);
        ringState.gone += step;
        const k = ringState.gone / ringState.range;
        ring.position.copy(ringState.pos);
        ring.quaternion.setFromUnitVectors(zAxis, ringState.dir);
        ring.scale.setScalar(0.5 + k * 1.5);
        ringMat.opacity = 0.85 * (1 - k * k);
        if (Math.random() < 0.5) emit(ringState.pos, { count: 1, size: 0.07, spread: 1.2, life: 0.7 });
        const hit = onRingPass(ringState.pos);
        if (hit || k >= 1 || ringState.pos.y > -0.3) {
          ringState.active = false; ring.visible = false;
          emit(ringState.pos, { count: hit ? 14 : 6, size: 0.12, spread: hit ? 2.2 : 1, speed: 2.5, life: 0.9 });
        }
      }

      // tail: each bubble follows the one before it
      let px = anchor.x - back.x * 1.0, py = anchor.y - back.y * 1.0 - 0.35, pz = anchor.z - back.z * 1.0;
      for (let i = 0; i < tailCount; i++) {
        const t = tail[i];
        pv.set(px, py, pz).sub(t.pos);
        const d = pv.length(), gap = 0.5;
        if (d > gap) t.pos.addScaledVector(pv, (d - gap) / d);
        t.pos.y += Math.sin(time * 2.4 + i * 0.9) * 0.12 * dt;
        t.pop = Math.max(0, t.pop - dt * 3);
        t.g.position.copy(t.pos);
        t.g.scale.setScalar(1 + t.pop * 0.5);
        t.g.rotation.y = Math.sin(time * 1.6 + i) * 0.5 + i;
        px = t.pos.x; py = t.pos.y; pz = t.pos.z;
      }
    },
  };
  return api;
}
