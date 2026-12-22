// A studio page for the slimmer penguins: the base's modules and this copy's side by side in one page (one three.js), lit
// as the reef, drawn through the game's own ink pass. const S = require('./studio.js'); await S.open(page, h);
const fs = require('fs'), path = require('path');
const BASE = path.resolve(process.env.BASE_DIR || __dirname + '/../../base'), NOW = path.resolve(process.env.NOW_DIR || __dirname + '/../build');   // (BASE_DIR, NOW_DIR: another pair, such as ch3-build and a trial merge)
const OUT = path.join(__dirname, 'shots'), ORIGIN = 'http://game.local';
const HTML = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style></head><body><canvas id="c"></canvas>
<script type="module">
import * as THREE from '/vendor/three.module.min.js';
import { createInk } from '/js/inkstyle.js';
import { createStallion } from '/js/stallion.js';
const M = {};
for (const k of ['base', 'now', ...(window.__vars || [])]) M[k] = { PG: await import('/__' + k + '/js/penguin.js'), CB: await import('/__' + k + '/js/cowboys.js') };
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(14, 1, 0.5, 260); scene.add(camera);
scene.background = new THREE.Color(0xbfe4ff);
const hemi = new THREE.HemisphereLight(0xcdf4ff, 0x1b4f86, 1.25), sun = new THREE.DirectionalLight(0xfff6d8, 1.5); sun.position.set(0.35, 1, 0.2); scene.add(hemi, sun);
const ink = createInk(renderer, scene, camera);
const E = new THREE.Euler(0, 0, 0, 'YXZ'), PI = Math.PI;
let items = [];
const clear = () => { for (const it of items) scene.remove(it.node); items = []; };
// folk: the real createCowboys() with a stub world, one set per module version
const FOLK = {};
function folkOf(k) {
  if (FOLK[k]) return FOLK[k];
  const C = { scene: new THREE.Scene(), world: { floorDepth: () => 30 }, ch3: { s: { talked: ['hello'] } }, hooks: {}, act: { add() {} }, calm: () => false, parts: {}, P: { pos: new THREE.Vector3(500, 0, 500), yaw: 0 }, L: {} };
  const api = M[k].CB.createCowboys(C); return (FOLK[k] = api);
}
// { mod, folk?: id, pose?: 'tread'|'twave'|'swim'|'sit', ph?, or outfit, hat, satchel, stance: 'prone'|'up'|'ride', args, t, look, on: coat (sat on a stallion) }
function build(c) {
  const node = new THREE.Group(); let pg = null, st = null, f = null;
  if (c.on) {
    st = createStallion({ coat: c.on, saddled: true, seed: 3 }); node.add(st.group);
  }
  if (c.folk) {
    f = folkOf(c.mod).folk[c.folk]; const q = f.poses[c.pose || f.pose], mesh = new THREE.Mesh(q.geo, f.mesh.material), sk = new THREE.Mesh(q.near, f.near.material); if (q.face) for (const k in q.face) f.near.material.userData.pgU[k].value.copy(q.face[k].value);   // (as setPose does)
   
    sk.matrixAutoUpdate = false; sk.matrix.copy(q.M); sk.userData.inkHero = mesh.userData.inkHero = true; mesh.add(sk); mesh.scale.copy(f.mesh.scale);
    if (q.geo.morphAttributes.position) { const p = c.ph ?? 0; mesh.morphTargetInfluences = sk.morphTargetInfluences = [Math.cos(p), Math.sin(p)]; }
    mesh.rotation.y = c.yaw || 0; mesh.userData.skin = sk; node.add(mesh); f = { f, mesh, sk };
  } else {
    pg = M[c.mod].PG.createPenguin(c.look ? M[c.mod].PG.LOOKS[c.look] : {}); pg.root.userData.inkHero = true;
    if (c.outfit) pg.setOutfit(c.outfit); if (c.hat) pg.setHat(true); if (c.satchel != null) pg.setSatchel(c.satchel);
    const stance = c.on ? 'ride' : c.stance || 'prone';
    E.set(stance === 'prone' ? (c.rx || 0) : stance === 'ride' ? -PI / 2 : -PI / 2 + 0.05, 0, 0); pg.root.quaternion.setFromEuler(E);
    if (st) { st.seatAnchor.add(pg.root); pg.root.position.set(0, M[c.mod].PG.RIDE_SEAT, -0.03); } else node.add(pg.root);
  }
  const step = () => { if (st) st.update(1 / 60, c.st || {}); if (pg) pg.update(1 / 60, c.args || {}); };
  const n = Math.round((c.t ?? 1.5) * 60); for (let i = 0; i < n; i++) step();
  return { c, node, pg, st, f, step };
}
// a picture: a grid of items (cols across), every one seen from the same angle
function sheet(list, { cam = [0, 0.05, 11], cols = 2, dx = 1.9, dy = 2.1, at = [0, 0, 0], fov = 14, plain = false } = {}) {
  clear();
  const [az, el, d] = cam, rows = Math.ceil(list.length / cols);
  camera.fov = fov; camera.position.set(at[0] + Math.sin(az) * Math.cos(el) * d, at[1] + Math.sin(el) * d, at[2] + Math.cos(az) * Math.cos(el) * d); camera.lookAt(...at);
  renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const R = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  list.forEach((c, i) => { const it = build(c); it.node.position.addScaledVector(R, ((i % cols) - (cols - 1) / 2) * dx).addScaledVector(U, ((rows - 1) / 2 - Math.floor(i / cols)) * dy); scene.add(it.node); items.push(it); });
  ink.patchScene(); if (plain) renderer.render(scene, camera); else { ink.render(); ink.render(); }
}
function meshStats(outfit, hat, mod) {
  clear(); const it = build({ mod, outfit, hat, t: 0.5, args: { speed: 3 } }); scene.add(it.node); items = [it];
  camera.fov = 14; camera.position.set(0, 1, -12); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, camera); const r = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; renderer.info.autoReset = true;
  let built = 0, meshes = 0; it.pg.root.traverse((o) => { if (o.isMesh) { meshes++; built += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  return { ...r, meshes, built };
}
// the signed volume of an indexed geometry's first nTri triangles in a space M, and its extent along each axis
function volume(geo, M4, nTri) {
  const P = geo.attributes.position, I = geo.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), box = new THREE.Box3(); let v = 0; const edges = new Map();
  const key = (p) => Math.round(p.x * 1e5) + ',' + Math.round(p.y * 1e5) + ',' + Math.round(p.z * 1e5);
  for (let t = 0; t < nTri * 3; t += 3) {
    a.fromBufferAttribute(P, I[t]).applyMatrix4(M4); b.fromBufferAttribute(P, I[t + 1]).applyMatrix4(M4); c.fromBufferAttribute(P, I[t + 2]).applyMatrix4(M4);
    v += a.dot(b.clone().cross(c)) / 6; box.expandByPoint(a); box.expandByPoint(b); box.expandByPoint(c);
    const k = [key(a), key(b), key(c)]; for (let e = 0; e < 3; e++) { const x = k[e], y = k[(e + 1) % 3]; if (x === y) continue; edges.set(x + '|' + y, (edges.get(x + '|' + y) || 0) + 1); }
  }
  let open = 0; for (const [e, n] of edges) { const [x, y] = e.split('|'); if ((edges.get(y + '|' + x) || 0) !== n) open++; }   // (closed: every edge is met by its twin)
  return { v, open, h: [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z] };
}
window.S = { THREE, M, build, sheet, meshStats, volume, folkOf, scene, camera, renderer, ink, clear, get items() { return items; }, createStallion, ready: true };
</script></body></html>`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json' };
// vars: { name: (penguin.js source) => source }: other versions of penguin.js to look at beside them (tuning)
async function open(page, h, vars = {}) {
  await h.context.route(ORIGIN + '/__*/**', (r) => serve(r)); await h.context.route(ORIGIN + '/__studio.html', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: HTML }));
  function serve(route) {
    const p = decodeURIComponent(new URL(route.request().url()).pathname), m = p.match(/^\/__(\w+)\/(.*)$/); if (!m) return route.fallback();
    const file = path.join(m[1] === 'base' ? BASE : NOW, m[2]); if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: 'nf' });
    let body = fs.readFileSync(file, 'utf8').replaceAll("'../vendor/three.module.min.js'", "'/vendor/three.module.min.js'");
    if (m[1] !== 'base') body = body.replaceAll('pg-skin4-', 'pg-skin4' + m[1] + '-');   // (its own shader: with the same cache key three.js would paint both versions with the first one's paint)
    if (vars[m[1]] && m[2] === 'js/penguin.js') body = vars[m[1]](body);
    route.fulfill({ status: 200, contentType: TYPES[path.extname(file)] || 'text/plain', body });
  }
  await page.addInitScript((v) => { window.__vars = v; }, Object.keys(vars));
  await page.goto(ORIGIN + '/__studio.html'); await page.waitForFunction(() => window.S && window.S.ready, null, { timeout: 90000 });
}
const shot = async (page, name, list, opt = {}, size = [900, 520]) => { await page.setViewportSize({ width: size[0], height: size[1] }); await page.evaluate(([l, o]) => window.S.sheet(l, o), [list, opt]); await page.screenshot({ path: path.join(OUT, name + '.png') }); };
let pass = 0, fail = 0;
const check = (name, ok, note = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (note !== '' ? ' : ' + note : '')); return ok; };
const summary = () => { console.log(`RESULT ${pass} passed, ${fail} failed`); if (fail) process.exitCode = 1; };
module.exports = { open, shot, check, summary, OUT, BASE, NOW };
