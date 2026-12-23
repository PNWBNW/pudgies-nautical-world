// Portraits for the journal: each creature's own 3D model, drawn once on a small canvas of its own and kept as an image.
// The same little renderer turns one model slowly in the journal's detail view. If any of it fails (no second WebGL
// context to be had, a lost context), everything here answers null and the journal falls back to its flat drawings.
import * as THREE from '../vendor/three.module.min.js';
import { ALL_SPECIES, SPECIES } from './fish.js';
import { inkPortrait, inkOutline, INK_ON } from './inkstyle.js';   // ink: flat light, and a line round the picture

const W = 440, H = 400;                       // a still: nearly square, like its frame on a page; see-through behind the creature
const FOV = 24;
// how each one is turned for its still: yaw (nose to the right and a little toward us), pitch (how far we look down on it)
const POSE = { krill: [1.0, 0.28], sculpin: [0.95, 0.5], smelt: [1.0, 0.18], lump: [1.12, 0.22], icefish: [0.92, 0.24], shiver: [0.76, 0.36], eel: [0.98, 0.3], wolf: [1.02, 0.18], flapjack: [1.02, 0.86], ray: [0.92, 0.72], squib: [0.76, 0.36], jetter: [0.76, 0.36], zip: [0.7, 0.24], ribbon: [0.92, 0.24], dozer: [0.95, 0.3], comet: [0.82, 0.24], tuck: [0.92, 0.22], skipper: [0.62, 0.62], flutter: [1.22, 0.1] };   // sea: (+ skipper, flutter)
const DEFAULT_POSE = [1.06, 0.2];
const ROOM = { shiver: 1.2, eel: 1.12, lump: 1.32, squib: 1.2, jetter: 1.2, ray: 1.14, flapjack: 1.1 };   // squid arms and wings move outside the still shape

// meshes: the fish module's list, one { mesh } per species in ALL_SPECIES order (both maps)
export function createPortraits(meshes) {
  let renderer = null, dead = false, canvas = null;
  let scene, camera, pivot;
  const models = {};      // id -> { mesh, fx, sq, verts, centre }
  const stills = {};      // id -> object URL of a PNG
  let live = null;        // { id, canvas2d, ctx, yaw, raf, last, phase, fit }
  const v = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, 'XYZ'), m4 = new THREE.Matrix4();

  function init() {
    if (renderer || dead) return !dead;
    try {
      canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; stopLive(); });
      // ask for the context ourselves, so that not getting one is quiet: the journal just keeps its flat drawings
      const opts = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power', preserveDrawingBuffer: true };
      const context = canvas.getContext('webgl2', opts);
      if (!context) { dead = true; return false; }
      renderer = new THREE.WebGLRenderer({ canvas, context, ...opts });
      renderer.setPixelRatio(1);
      renderer.setSize(W, H, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(FOV, W / H, 0.1, 50);
      const key = new THREE.DirectionalLight(0xfff6e2, 2.1); key.position.set(-1.6, 3.2, 3.4);
      const fill = new THREE.DirectionalLight(0x9fdcff, 0.7); fill.position.set(2.5, -1.5, 1.5);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x5a86c8, 1.25), key, fill);
      pivot = new THREE.Group();
      scene.add(pivot);
      return true;
    } catch (_) { dead = true; renderer = null; return false; }
  }

  function model(sp) {
    if (models[sp.id]) return models[sp.id];
    const src = meshes[sp.index].mesh;
    const geo = src.geometry.clone();
    const fx = new THREE.InstancedBufferAttribute(new Float32Array([1.1, 1]), 2);
    geo.setAttribute('aFx', fx);
    let sq = null;
    if (sp.quirk === 'squid') {
      geo.setAttribute('aCam', new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
      sq = new THREE.InstancedBufferAttribute(new Float32Array(2), 2);
      geo.setAttribute('aSq', sq);
    }
    const mat = src.material.clone();
    mat.onBeforeCompile = src.material.onBeforeCompile;
    mat.customProgramCacheKey = src.material.customProgramCacheKey;
    mat.transparent = !!sp.clear; mat.depthWrite = true; mat.fog = false;   // (the see-through one stays see-through)
    inkPortrait(src.material, mat);   // ink: (no ids in this canvas's alpha)
    const mesh = new THREE.InstancedMesh(geo, mat, 1);
    mesh.frustumCulled = false;
    mesh.setMatrixAt(0, m4.identity());
    geo.computeBoundingBox();
    const centre = geo.boundingBox.getCenter(new THREE.Vector3());
    mesh.position.copy(centre).multiplyScalar(-1);
    mesh.visible = false;
    pivot.add(mesh);
    return (models[sp.id] = { mesh, fx, sq, verts: geo.attributes.position, centre, room: ROOM[sp.id] || 1.08 });
  }

  // How far back the camera sits, and where it looks, so the model fills a view of this shape when turned this way.
  function fit(md, yaw, pitch, aspect, out) {
    const tv = Math.tan((FOV * Math.PI) / 360), th = tv * aspect;
    m4.makeRotationFromEuler(eul.set(pitch, yaw, 0));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const p = md.verts, n = p.count, step = Math.max(1, Math.floor(n / 900));
    for (let i = 0; i < n; i += step) {
      v.fromBufferAttribute(p, i).sub(md.centre).applyMatrix4(m4);
      if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y;
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let d = 0;
    for (let i = 0; i < n; i += step) {
      v.fromBufferAttribute(p, i).sub(md.centre).applyMatrix4(m4);
      d = Math.max(d, v.z + Math.abs(v.x - cx) * md.room / th, v.z + Math.abs(v.y - cy) * md.room / tv);
    }
    out.cx = cx; out.cy = cy; out.d = d;
    return out;
  }

  function draw(md, yaw, pitch, f, phase) {
    for (const id in models) models[id].mesh.visible = models[id] === md;
    pivot.rotation.set(pitch, yaw, 0);
    md.fx.setX(0, phase); md.fx.needsUpdate = true;
    camera.position.set(f.cx, f.cy, f.d);
    camera.rotation.set(0, 0, 0);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
  }

  const tmpFit = { cx: 0, cy: 0, d: 1 };
  function still(sp) {
    if (stills[sp.id]) return stills[sp.id];
    if (!init()) return null;
    try {
      stopLive();
      if (canvas.width !== W || canvas.height !== H) renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.updateProjectionMatrix();
      const md = model(sp), [yaw, pitch] = POSE[sp.id] || DEFAULT_POSE;
      draw(md, yaw, pitch, fit(md, yaw, pitch, W / H, tmpFit), 1.1);
      let out = canvas;
      if (INK_ON) { out = document.createElement('canvas'); out.width = W; out.height = H; inkOutline(out.getContext('2d'), canvas, W, H, 6); }   // ink: (6 of 440 px: about 2 CSS px on a phone page)
      const data = out.toDataURL('image/png');
      if (data.length < 2000) return null;     // an empty picture: something went wrong, keep the drawing
      // kept as a blob the page can point any number of <img>s at, rather than a long string in the markup
      const bin = atob(data.slice(data.indexOf(',') + 1)), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return (stills[sp.id] = URL.createObjectURL(new Blob([bytes], { type: 'image/png' })));
    } catch (_) { return null; }
  }

  function stopLive() {
    if (live) { cancelAnimationFrame(live.raf); live = null; }
  }

  const api = {
    get ok() { return !dead; },
    // the still for one species (made now if need be), or null
    get(id) { const sp = ALL_SPECIES.find((s) => s.id === id); return sp ? still(sp) : null; },
    has(id) { return !!stills[id]; },
    // make the next still that is missing; false when there is nothing left to make
    next() {
      if (dead) return false;
      const sp = SPECIES.find((s) => !stills[s.id]) || ALL_SPECIES.find((s) => !stills[s.id]);   // (this map's first)
      if (!sp) return false;
      return !!still(sp);
    },
    // Turn one model slowly on `target`, a 2D canvas in the page (its size in CSS pixels is read once). still: draw one frame only.
    spin(id, target, { still: once = false } = {}) {
      stopLive();
      const sp = ALL_SPECIES.find((s) => s.id === id);
      if (!sp || !target || !init()) return false;
      try {
        const md = model(sp), [yaw0, pitch] = POSE[sp.id] || DEFAULT_POSE;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(160, Math.min(900, Math.round(target.clientWidth * dpr))), h = Math.max(120, Math.min(700, Math.round(target.clientHeight * dpr)));
        target.width = w; target.height = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
        // room for the whole turn: the furthest the camera ever needs to be, looking at the middle of the model
        const f = { cx: 0, cy: 0, d: 0 };
        for (let i = 0; i < 16; i++) { fit(md, (i / 16) * Math.PI * 2, pitch, w / h, tmpFit); f.d = Math.max(f.d, tmpFit.d + Math.hypot(tmpFit.cx, tmpFit.cy) * 0.6); }
        f.d *= 1.07;   // and a little air round it
        const ctx = target.getContext('2d');
        const me = live = { id, yaw: yaw0, phase: 1.1, last: performance.now(), raf: 0 };
        const frame = (now) => {
          if (live !== me || dead) return;
          if (!target.isConnected) { stopLive(); return; }
          const dt = Math.min(0.1, (now - me.last) / 1000); me.last = now;
          me.yaw += dt * 0.55; me.phase += dt * 3.2;
          draw(md, me.yaw, pitch, f, me.phase);
          ctx.clearRect(0, 0, w, h);
          inkOutline(ctx, canvas, w, h, Math.max(2, w / 130));   // ink: (just drawImage with the ink off)
          if (!once) me.raf = requestAnimationFrame(frame);
        };
        frame(performance.now());
        if (once) live = null;
        return true;
      } catch (_) { stopLive(); return false; }
    },
    stop: stopLive,
  };
  return api;
}
