// The Knotted Halls' landmarks: things to steer by in the maze under the high sand (js/cave.js lays out its tunnels).
// An old anchor in the first hall, round stone faces in the hall of faces, a dais under the shard, and one keepsake in
// each dead end (a great glowing whelk, a starfish, a cairn with a pearl on top), with small glowing marks at the forks.
// Everything is original art, built from a few rounded shapes, and drawn with two meshes: stone and metal (lit, with a
// little light of their own so they read without a lamp) and the glowing bits (unlit). Each glowing bit also lights the
// walls round it (`lights`, baked into the cave walls like the crystals' light).
import * as THREE from '../vendor/three.module.min.js';
import { mergeColored } from './util.js';
import { castToWall } from './cave.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const V2 = (x, y) => new THREE.Vector2(x, y);
const UP = V(0, 1, 0);

// ---------- the pieces, each in its own frame: y is up off the floor or out of the wall ----------
function anchorParts() {
  const rust = '#a8694a', rust2 = '#8d573f', solid = [], glow = [];
  solid.push({ geo: new THREE.CylinderGeometry(0.2, 0.26, 3.8, 10), pos: [0.2, 0.32, 0], rot: [0, 0, Math.PI / 2 - 0.06], color: rust });   // the shank, lying on the floor
  solid.push({ geo: new THREE.TorusGeometry(1.15, 0.2, 8, 20, Math.PI), pos: [-1.75, 0.3, 0], rot: [Math.PI / 2, 0, Math.PI / 2], color: rust2 });   // the arms
  for (const s of [1, -1]) solid.push({ geo: new THREE.ConeGeometry(0.42, 0.8, 4), pos: [-1.75, 0.3, s * 1.15], rot: [s * Math.PI / 2, 0.4, 0], scale: [1, 1, 0.38], color: rust2, flat: true });   // flukes
  solid.push({ geo: new THREE.CylinderGeometry(0.13, 0.13, 2.4, 8), pos: [1.55, 0.6, 0], rot: [0.3, 0, 0], color: rust2 });   // the stock, half sunk in the silt
  for (const s of [1, -1]) solid.push({ geo: new THREE.SphereGeometry(0.2, 8, 6), pos: [1.55, 0.6 + s * 1.15 * Math.cos(0.3), -s * 1.15 * Math.sin(0.3)], color: rust2 });
  solid.push({ geo: new THREE.TorusGeometry(0.4, 0.09, 8, 18), pos: [2.35, 0.36, 0], rot: [0, 0, 0], color: rust });   // the ring
  for (let i = 0; i < 6; i++) solid.push({ geo: new THREE.TorusGeometry(0.2, 0.06, 6, 12), pos: [2.85 + i * 0.32, 0.08, Math.sin(i * 0.9) * 0.35], rot: [i % 2 ? Math.PI / 2 : 0.15, i * 0.3, 0], color: rust2 });   // a few links of chain
  // barnacles that glow, crusted along it
  const r = mulberry(91);
  for (let i = 0; i < 22; i++) {
    const t = r(), on = r() < 0.7 ? [-1.6 + t * 3.6, 0.5, (r() - 0.5) * 0.3] : [-1.75 + Math.cos(t * Math.PI) * 0.1, 0.5, Math.cos(t * Math.PI) * 1.15];
    glow.push({ geo: new THREE.SphereGeometry(0.07 + r() * 0.09, 6, 4), pos: on, color: r() < 0.5 ? '#7dffe0' : '#ffe27a' });
  }
  return { solid, glow, light: ['#8dffd0', 2.2] };
}
// a round stone face set into a wall: ring eyes, a small beak, a brow (`mood` changes the eyes)
function faceParts(mood) {
  const stone = '#b6a8d4', solid = [], glow = [], gold = '#ffd27a';
  solid.push({ geo: new THREE.CylinderGeometry(1.25, 1.4, 0.5, 26), pos: [0, 0.05, 0], color: stone });
  solid.push({ geo: new THREE.TorusGeometry(1.3, 0.12, 6, 28), pos: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0], color: '#cbbfe6' });
  solid.push({ geo: new THREE.ConeGeometry(0.22, 0.6, 12), pos: [0, 0.38, 0.12], rot: [Math.PI / 2, 0, 0], scale: [1.3, 1, 0.7], color: '#d9cff0' });   // the beak, pointing down the face
  for (const s of [1, -1]) {
    const eye = mood === 1 ? new THREE.TorusGeometry(0.24, 0.06, 6, 16, Math.PI) : new THREE.TorusGeometry(0.24, 0.06, 6, 16);
    glow.push({ geo: eye, pos: [s * 0.48, 0.33, -0.3], rot: [Math.PI / 2, 0, mood === 1 ? Math.PI : 0], color: gold });
    if (mood === 2) glow.push({ geo: new THREE.SphereGeometry(0.08, 8, 6), pos: [s * 0.48, 0.34, -0.3], color: '#fff2c4' });
    glow.push({ geo: new THREE.CylinderGeometry(0.035, 0.035, 0.5, 5), pos: [s * 0.48, 0.32, -0.68], rot: [0, 0, Math.PI / 2], color: gold });   // brows
  }
  for (let i = 0; i < 3; i++) glow.push({ geo: new THREE.SphereGeometry(0.06, 6, 4), pos: [(i - 1) * 0.3, 0.32, 0.75 + Math.abs(i - 1) * -0.06], color: gold });   // three dots under the beak
  return { solid, glow, light: ['#ffd27a', 2.4] };
}
// the shard's dais: a stepped round stone with a glowing ring cut in its top step
function daisParts() {
  const solid = [{ geo: new THREE.LatheGeometry([V2(0, 0), V2(2.5, 0), V2(2.55, 0.3), V2(2.0, 0.4), V2(2.0, 0.75), V2(1.45, 0.85), V2(1.45, 1.15), V2(0, 1.2)], 32), pos: [0, -0.25, 0], color: '#d7c6ea' }];
  const glow = [{ geo: new THREE.TorusGeometry(1.72, 0.05, 6, 48), pos: [0, 0.54, 0], rot: [Math.PI / 2, 0, 0], color: '#c9a0ff' }, { geo: new THREE.TorusGeometry(1.1, 0.04, 6, 40), pos: [0, 0.97, 0], rot: [Math.PI / 2, 0, 0], color: '#ffd766' }];
  const r = mulberry(7);
  for (let i = 0; i < 9; i++) {   // violet splinters round its foot
    const a = (i / 9) * 6.283 + r() * 0.4, rr = 2.7 + r() * 0.5;
    glow.push({ geo: new THREE.ConeGeometry(0.12 + r() * 0.08, 0.5 + r() * 0.6, 6), pos: [Math.cos(a) * rr, 0.2, Math.sin(a) * rr], rot: [(r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6], color: r() < 0.5 ? '#b28dff' : '#ff9ad8', flat: true });
  }
  return { solid, glow, light: ['#b28dff', 3] };
}
// a great whelk shell lying on its side, glowing from inside
function whelkParts() {
  const pts = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 7, r = 0.05 + 0.62 * t; pts.push(V(Math.cos(a) * r, 0.05 + (1 - t) * 1.5, Math.sin(a) * r)); }
  const curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.TubeGeometry(curve, 120, 0.1, 8, false), pa = tube.attributes.position;
  // fatten the whorls toward the mouth
  for (let i = 0; i < pa.count; i++) {
    const seg = Math.floor(i / 9) / 120, c = curve.getPointAt(Math.min(1, seg)), k = 1 + seg * 3.2;
    pa.setXYZ(i, c.x + (pa.getX(i) - c.x) * k, c.y + (pa.getY(i) - c.y) * k, c.z + (pa.getZ(i) - c.z) * k);
  }
  tube.computeVertexNormals();
  return {
    solid: [{ geo: new THREE.SphereGeometry(0.55, 12, 8), pos: [0.35, 0.3, 0.2], scale: [1.3, 0.55, 1], color: '#8b7f9e' }],
    glow: [{ geo: tube, pos: [0, 0, 0], rot: [0, 0, 1.25], scale: 1.2, color: '#ffc9a8' }, { geo: new THREE.TorusGeometry(0.42, 0.11, 8, 20), pos: [0.95, 0.55, 0.3], rot: [0.3, 0.9, 1.2], color: '#ffe0c8' }],
    light: ['#ffb38a', 2.6],
  };
}
// a five-armed starfish, plump and glowing, flat on the floor
function starParts() {
  const glow = [{ geo: new THREE.SphereGeometry(0.42, 14, 8), pos: [0, 0.12, 0], scale: [1, 0.45, 1], color: '#ff8fb0' }];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283;
    glow.push({ geo: new THREE.ConeGeometry(0.3, 1.25, 10), pos: [Math.cos(a) * 0.65, 0.12, Math.sin(a) * 0.65], rot: [0, -a, -Math.PI / 2], scale: [1, 1, 0.5], color: '#ff7aa2' });
    for (let k = 0; k < 3; k++) glow.push({ geo: new THREE.SphereGeometry(0.05, 6, 4), pos: [Math.cos(a) * (0.35 + k * 0.28), 0.24 - k * 0.03, Math.sin(a) * (0.35 + k * 0.28)], color: '#fff0c4' });
  }
  return { solid: [], glow, light: ['#ff8fb0', 2.4] };
}
// stones stacked into a little tower, a glowing pearl on top
function cairnParts() {
  const solid = [], r = mulberry(33);
  let y = 0;
  for (let i = 0; i < 5; i++) { const s = 0.72 - i * 0.11, h = s * 0.55; solid.push({ geo: new THREE.SphereGeometry(s, 14, 9), pos: [(r() - 0.5) * 0.12, y + h * 0.8, (r() - 0.5) * 0.12], scale: [1, 0.62, 1], rot: [0, r() * 3, 0], color: i % 2 ? '#a59cc0' : '#8e86ad' }); y += h * 1.45; }
  return { solid, glow: [{ geo: new THREE.SphereGeometry(0.26, 16, 10), pos: [0, y + 0.18, 0], color: '#dff8ff' }], light: ['#bff4ff', 2.6] };
}
// three scallop shells fanned out on a wall, glowing pink
function scallopParts() {
  const glow = [];
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * 0.75, x = Math.sin(a) * 0.55, z = -Math.cos(a) * 0.3;
    const fan = new THREE.CircleGeometry(0.45, 9, 0, Math.PI);
    glow.push({ geo: fan, pos: [x, 0.08, z], rot: [-Math.PI / 2, 0, a], color: i === 1 ? '#ffb3d1' : '#ff9ac4' });
    for (let k = 0; k < 5; k++) { const b = ((k + 0.5) / 5) * Math.PI; glow.push({ geo: new THREE.CylinderGeometry(0.025, 0.04, 0.42, 4), pos: [x + Math.cos(b + a) * 0.22, 0.1, z - Math.sin(b + a) * 0.22], rot: [Math.PI / 2, 0, -b - a + Math.PI / 2], color: '#ffe3ee' }); }
  }
  return { solid: [{ geo: new THREE.SphereGeometry(0.9, 12, 8), pos: [0, -0.32, -0.1], scale: [1.3, 0.45, 1], color: '#8e86ad' }], glow, light: ['#ff9ac4', 2] };
}
// a spiral cut into the rock, filled with teal light
function spiralParts() {
  const pts = [];
  for (let i = 0; i <= 50; i++) { const t = i / 50, a = t * Math.PI * 5, r = 0.08 + t * 0.85; pts.push(V(Math.cos(a) * r, 0.1, Math.sin(a) * r)); }
  return { solid: [{ geo: new THREE.CylinderGeometry(1.15, 1.25, 0.3, 22), pos: [0, -0.05, 0], color: '#9a90b8' }], glow: [{ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.06, 5, false), color: '#59f2ff' }], light: ['#59f2ff', 2] };
}
// sea-glass pebbles in a ring on the floor
function pebbleParts() {
  const glow = [], r = mulberry(5), tints = ['#8dffb0', '#59f2ff', '#b28dff', '#ffe27a'];
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, rr = 1.1 + r() * 0.25; glow.push({ geo: new THREE.SphereGeometry(0.16 + r() * 0.08, 8, 6), pos: [Math.cos(a) * rr, 0.08, Math.sin(a) * rr], scale: [1, 0.6, 1], color: tints[i % 4] }); }
  return { solid: [{ geo: new THREE.SphereGeometry(0.45, 10, 8), pos: [0, 0.1, 0], scale: [1, 0.5, 1], color: '#a59cc0' }], glow, light: ['#8dffb0', 1.8] };
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Where each one goes in the maze `m` (its nodes by name), and the two meshes. `light(pos, color, k)` adds a light the
// walls are baked with: call this before the walls are meshed.
export function dressMaze(m, light) {
  const placed = [], dir = V(0, 0, 0), hit = V(0, 0, 0), nrm = V(0, 0, 0);
  const node = (id) => m.named[id].p;
  // a point on the floor below (x, y, z), or on the wall that way: [pos, normal] or null
  const cast = (from, d, max = 14) => { dir.copy(d).normalize(); if (!castToWall(m, from, dir, max, hit)) return null; m.normalAt(hit.x, hit.y, hit.z, 0.3, nrm); return [hit.clone(), nrm.clone()]; };
  const floorAt = (id, dx = 0, dz = 0) => { const c = node(id); return cast(V(c.x + dx, c.y + 0.5, c.z + dz), V(0, -1, 0)); };
  // a bit of wall round a node, away from the passages that leave it, facing roughly `toward` (a heading)
  const wallAt = (id, toward, up = 0.4, reach = 6) => {
    const c = node(id);
    let best = null;
    for (let k = -6; k <= 6; k++) {
      const a = toward + k * 0.22, w = cast(V(c.x, c.y + up, c.z), V(Math.sin(a), 0, Math.cos(a)), reach);
      if (!w || Math.abs(w[1].y) > 0.55) continue;
      const clearOf = m.pathDist(w[0]);
      if (clearOf < 3.3) continue;
      if (!best || Math.abs(k) < best.k) best = { w, k: Math.abs(k) };
    }
    return best && best.w;
  };
  const put = (parts, at, yaw = 0, scale = 1, sink = 0) => {
    if (!at) return;
    const [p, n] = at;
    placed.push({ parts, pos: p.clone().addScaledVector(n, -sink), nrm: n.y > 0.6 && sink >= 0 ? n.clone().lerp(UP, 0.6).normalize() : n.clone(), yaw, scale });
  };
  const hall = (name) => m.rooms.find((r) => r.name === name);
  put(anchorParts(), floorAt('AH', -3.2, 2.2), 0.9, 1, 0.05);
  const hf = hall('Hall of Faces');
  if (hf) [[-1.9, 0], [2.6, 1], [0.6, 2]].forEach(([heading, mood]) => put(faceParts(mood), wallAt('HF', heading, 0.2 + mood * 0.5, hf.radius + 2.5), Math.PI, 1, 0.25));
  put(daisParts(), floorAt('SH'), 0.3, 1, 0.1);
  put(whelkParts(), floorAt('D1', -2.6, 1.6), 0.5, 1.1, 0.05);
  put(starParts(), floorAt('D2', -2.2, -1.2), 1.1, 1.2, 0);
  put(cairnParts(), floorAt('D3', -1.8, 1.6), 0.2, 1, 0.1);
  put(scallopParts(), wallAt('J1', 1.4, 0.3), Math.PI, 1, 0.15);
  put(spiralParts(), wallAt('J3', 1.6, 0.2), 0, 1, 0.1);
  put(pebbleParts(), floorAt('M1', 0, 0), 0, 1, 0);

  // into one stone mesh and one glowing mesh
  const solids = [], glows = [], q = new THREE.Quaternion(), qy = new THREE.Quaternion(), mtx = new THREE.Matrix4(), sc = V(1, 1, 1);
  const spots = [];
  for (const it of placed) {
    if (Math.abs(it.nrm.y) < 0.6) {
      // on a wall: out of the wall is the piece's up, and its top (-z) is turned to the sky
      const Y = it.nrm.clone().normalize(), Z = UP.clone().addScaledVector(Y, -Y.y).normalize().negate(), X = new THREE.Vector3().crossVectors(Y, Z);
      mtx.makeBasis(X, Y, Z).scale(sc.setScalar(it.scale)).setPosition(it.pos);
    } else {
      q.setFromUnitVectors(UP, it.nrm); qy.setFromAxisAngle(UP, it.yaw); q.multiply(qy);
      mtx.compose(it.pos, q, sc.setScalar(it.scale));
    }
    for (const [list, out] of [[it.parts.solid, solids], [it.parts.glow, glows]]) {
      if (!list.length) continue;
      const g = mergeColored(list); g.applyMatrix4(mtx); out.push(g);
    }
    const [col, k] = it.parts.light, c = new THREE.Color(col), lp = it.pos.clone().addScaledVector(it.nrm, 0.9);
    light(lp, c, k);
    spots.push(it.pos.clone());
  }
  return { solid: joinGeos(solids), glow: joinGeos(glows), spots };
}

function joinGeos(list) {
  if (!list.length) return null;
  const names = ['position', 'normal', 'color'], arrs = names.map(() => []);
  for (const g of list) names.forEach((n, i) => { const a = g.attributes[n].array; for (let k = 0; k < a.length; k++) arrs[i].push(a[k]); });
  const out = new THREE.BufferGeometry();
  names.forEach((n, i) => out.setAttribute(n, new THREE.Float32BufferAttribute(arrs[i], 3)));
  out.computeBoundingSphere();
  return out;
}
