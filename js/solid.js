// Solid rock and ice you can swim inside: each mass is a signed distance field (rounded shapes joined
// softly, with air carved out of them), meshed once at start-up. The same field that draws a cave
// also keeps the diver, the fish and the camera out of its walls, so what you see is what is solid.
import * as THREE from '../vendor/three.module.min.js';
import { noise2 } from './util.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// A cheap lumpy 3D noise in 0..1 built from two slices of the 2D one.
export function noise3(x, y, z) {
  return noise2(x + y * 0.71 + 5.2, z - y * 0.63 + 1.7) * 0.6 + noise2(y * 1.1 + x * 0.4 - 3.1, z * 0.9 + x * 0.5 + 8.3) * 0.4;
}

// Shapes: ['s', x, y, z, r]   ['e', x, y, z, rx, ry, rz]   ['c', ax, ay, az, bx, by, bz, ra, rb?]
//         ['h', x, y0, z, y1, r, turn]: an upright six-sided column from y0 to y1 (r to its flats), turned about y
function shapeDist(s, x, y, z) {
  if (s[0] === 's') return Math.hypot(x - s[1], y - s[2], z - s[3]) - s[4];
  if (s[0] === 'h') {
    const c = Math.cos(s[6] || 0), sn = Math.sin(s[6] || 0), dx = x - s[1], dz = z - s[3];
    let px = Math.abs(dx * c - dz * sn), py = Math.abs(dx * sn + dz * c);
    const kx = -0.8660254, ky = 0.5, kz = 0.57735, r = s[5], m = 2 * Math.min(kx * px + ky * py, 0);
    px -= m * kx; py -= m * ky;
    const qx = px - Math.min(Math.max(px, -kz * r), kz * r), qy = py - r;
    const a = Math.hypot(qx, qy) * Math.sign(qy), hh = (s[4] - s[2]) / 2, b = Math.abs(y - (s[2] + s[4]) / 2) - hh;
    return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0));
  }
  if (s[0] === 'e') {
    const px = x - s[1], py = y - s[2], pz = z - s[3];
    const k0 = Math.hypot(px / s[4], py / s[5], pz / s[6]);
    const k1 = Math.hypot(px / (s[4] * s[4]), py / (s[5] * s[5]), pz / (s[6] * s[6]));
    return k1 < 1e-6 ? -Math.min(s[4], s[5], s[6]) : (k0 * (k0 - 1)) / k1;
  }
  const bx = s[4] - s[1], by = s[5] - s[2], bz = s[6] - s[3], px = x - s[1], py = y - s[2], pz = z - s[3];
  const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (s[8] === undefined ? s[7] : s[7] + (s[8] - s[7]) * h);
}
function shapeBox(s, box) {
  const grow = (x, y, z, rx, ry, rz) => { box.expandByPoint(new THREE.Vector3(x - rx, y - ry, z - rz)); box.expandByPoint(new THREE.Vector3(x + rx, y + ry, z + rz)); };
  if (s[0] === 's') grow(s[1], s[2], s[3], s[4], s[4], s[4]);
  else if (s[0] === 'e') grow(s[1], s[2], s[3], s[4], s[5], s[6]);
  else if (s[0] === 'h') { const r = s[5] * 1.16; grow(s[1], s[2], s[3], r, 0, r); grow(s[1], s[4], s[3], r, 0, r); }
  else { const r = Math.max(s[7], s[8] ?? 0); grow(s[1], s[2], s[3], r, r, r); grow(s[4], s[5], s[6], r, r, r); }
}

// def: { name, kind: 'rock' | 'ice', solid: [shapes], air: [shapes], k (how softly the solid shapes join),
//        noise (metres of lumpiness), nf (its frequency), top, bottom (optional flat cuts) }
export function makeMass(def) {
  const solid = def.solid, air = def.air || [], k = def.k ?? 1.5, noise = def.noise ?? 0, nf = def.nf ?? 0.25, kAir = def.kAir ?? 1.2;
  const box = new THREE.Box3();
  for (const s of solid) shapeBox(s, box);
  box.expandByScalar(noise * 0.5 + 0.3);
  if (def.top !== undefined) box.max.y = Math.min(box.max.y, def.top + 0.3);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  // < 0 inside rock, > 0 in water; close to a true distance near the surface
  function sdf(x, y, z) {
    let d = 1e9;
    for (let i = 0; i < solid.length; i++) d = smin(d, shapeDist(solid[i], x, y, z), k);
    if (noise) d -= (noise3(x * nf, y * nf, z * nf) - 0.5) * noise;
    if (def.top !== undefined) d = Math.max(d, y - def.top);
    if (air.length) {
      let a = 1e9;
      for (let i = 0; i < air.length; i++) a = smin(a, shapeDist(air[i], x, y, z), kAir);
      if (noise) a += (noise3(x * nf * 1.7 + 9, y * nf * 1.7, z * nf * 1.7 - 4) - 0.5) * Math.min(noise, 0.9);
      d = -smin(-d, a, 0.8);
    }
    return d;
  }
  // how deep into the carved air a point is (< 0 inside a tunnel or chamber); 1e9 when the mass has none
  function airDist(x, y, z) {
    let a = 1e9;
    for (let i = 0; i < air.length; i++) a = Math.min(a, shapeDist(air[i], x, y, z));
    return a;
  }
  return { ...def, solid, air, box, sphere, sdf, airDist, routes: def.routes || [] };
}

const G = new THREE.Vector3();
export function gradient(mass, x, y, z, out = G, e = 0.12) {
  out.set(mass.sdf(x + e, y, z) - mass.sdf(x - e, y, z), mass.sdf(x, y + e, z) - mass.sdf(x, y - e, z), mass.sdf(x, y, z + e) - mass.sdf(x, y, z - e));
  const l = out.length();
  return l > 1e-6 ? out.multiplyScalar(1 / l) : out.set(0, 1, 0);
}

// Surface nets: one vertex per cell the surface crosses, smooth normals from the field itself.
// keep(x, y, z) drops the parts nobody can see; color(x, y, z, normal, out) bakes a colour per vertex.
export function meshMass(mass, cell, color, keep) {
  const min = mass.box.min, max = mass.box.max;
  const nx = Math.ceil((max.x - min.x) / cell) + 2, ny = Math.ceil((max.y - min.y) / cell) + 2, nz = Math.ceil((max.z - min.z) / cell) + 2;
  const ox = min.x - cell, oy = min.y - cell, oz = min.z - cell;
  const sx = nx + 1, sy = ny + 1, sz = nz + 1;
  const val = new Float32Array(sx * sy * sz);
  for (let k = 0, n = 0; k < sz; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++, n++) val[n] = mass.sdf(ox + i * cell, oy + j * cell, oz + k * cell);
  const at = (i, j, k) => val[i + sx * (j + sy * k)];
  const vert = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [], nor = [], col = [], idx = [];
  const c = new THREE.Color(), nrm = new THREE.Vector3();
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let inside = 0;
    for (let q = 0; q < 8; q++) { v[q] = at(i + corner[q][0], j + corner[q][1], k + corner[q][2]); if (v[q] < 0) inside++; }
    if (inside === 0 || inside === 8) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of edges) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      px += corner[a][0] + (corner[b][0] - corner[a][0]) * t; py += corner[a][1] + (corner[b][1] - corner[a][1]) * t; pz += corner[a][2] + (corner[b][2] - corner[a][2]) * t; n++;
    }
    const x = ox + (i + px / n) * cell, y = oy + (j + py / n) * cell, z = oz + (k + pz / n) * cell;
    if (keep && !keep(x, y, z)) continue;
    vert[i + nx * (j + ny * k)] = pos.length / 3;
    pos.push(x, y, z);
    gradient(mass, x, y, z, nrm, cell * 0.45);
    nor.push(nrm.x, nrm.y, nrm.z);
    color(x, y, z, nrm, c);
    col.push(c.r, c.g, c.b);
  }
  const cv = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : vert[i + nx * (j + ny * k)]);
  const quad = (a, b, c2, d, flip) => {
    if (a < 0 || b < 0 || c2 < 0 || d < 0) return;
    if (flip) idx.push(a, c2, b, a, d, c2); else idx.push(a, b, c2, a, c2, d);
  };
  for (let k = 0; k < sz; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
    const v0 = at(i, j, k) < 0;
    if (i < nx && v0 !== (at(i + 1, j, k) < 0)) quad(cv(i, j - 1, k - 1), cv(i, j, k - 1), cv(i, j, k), cv(i, j - 1, k), !v0);
    if (j < ny && v0 !== (at(i, j + 1, k) < 0)) quad(cv(i - 1, j, k - 1), cv(i - 1, j, k), cv(i, j, k), cv(i, j, k - 1), !v0);
    if (k < nz && v0 !== (at(i, j, k + 1) < 0)) quad(cv(i - 1, j - 1, k), cv(i, j - 1, k), cv(i, j, k), cv(i - 1, j, k), !v0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

// ---------- big boulders ----------
// A boulder is an instanced rock mesh (js/reef.js 'rockL') put with a scale and a lean. Its unit mesh is star-shaped round
// its middle, so the rock is described exactly enough by how far its surface lies in each direction: a table over
// directions (`rockShape`, cast once from the mesh itself), stretched and turned by each instance's own matrix.
// field(q) = |q| - R(q/|q|) in the rock's own unit space; in the world d = field / |grad field| (close to a true
// distance near the surface, which is all that matters for pushing out and for sight lines).
const RW = 64, RH = 32;
export function rockShape(geo) {
  const p = geo.attributes.position, idx = geo.index ? geo.index.array : null, nt = idx ? idx.length / 3 : p.count / 3;
  const tri = new Float32Array(nt * 9);
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const i = idx ? idx[t * 3 + k] : t * 3 + k; tri[t * 9 + k * 3] = p.getX(i); tri[t * 9 + k * 3 + 1] = p.getY(i); tri[t * 9 + k * 3 + 2] = p.getZ(i); }
  const R = new Float32Array(RW * (RH + 1));
  let rMax = 0;
  for (let i = 0; i <= RH; i++) {
    const ph = (i / RH) * Math.PI, sp = Math.sin(ph), dy = Math.cos(ph);
    for (let j = 0; j < RW; j++) {
      const th = (j / RW) * Math.PI * 2, dx = sp * Math.cos(th), dz = sp * Math.sin(th);
      let best = 0;
      for (let t = 0; t < nt; t++) {   // a ray from the middle against every facet (Moller-Trumbore); the farthest hit
        const o = t * 9, ax = tri[o], ay = tri[o + 1], az = tri[o + 2];
        const e1x = tri[o + 3] - ax, e1y = tri[o + 4] - ay, e1z = tri[o + 5] - az, e2x = tri[o + 6] - ax, e2y = tri[o + 7] - ay, e2z = tri[o + 8] - az;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det, tx = -ax, ty = -ay, tz = -az, u = (tx * px + ty * py + tz * pz) * inv;
        if (u < -1e-6 || u > 1 + 1e-6) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < -1e-6 || u + v > 1 + 1e-6) continue;
        const d = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (d > best) best = d;
      }
      R[i * RW + j] = best;
      rMax = Math.max(rMax, best);
    }
  }
  return { R, rMax };
}
function shapeR(R, x, y, z, l) {   // the table's radius in the direction (x, y, z) / l
  const fi = (Math.acos(Math.max(-1, Math.min(1, y / l))) / Math.PI) * RH, i0 = Math.min(RH - 1, fi | 0), a = fi - i0;
  let fj = (Math.atan2(z, x) / (Math.PI * 2)) * RW; if (fj < 0) fj += RW;
  const j0 = (fj | 0) % RW, j1 = (j0 + 1) % RW, b = fj - (fj | 0);
  const r0 = R[i0 * RW + j0] * (1 - b) + R[i0 * RW + j1] * b, r1 = R[(i0 + 1) * RW + j0] * (1 - b) + R[(i0 + 1) * RW + j1] * b;
  return r0 * (1 - a) + r1 * a;
}
// One boulder from its instance matrix (16 numbers, column-major, as THREE.Matrix4.elements) and its shape.
export function makeBoulder(e, shape) {
  const m = new THREE.Matrix3().set(e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]), inv = m.clone().invert().elements;
  const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
  return { x: e[12], y: e[13], z: e[14], inv: Float64Array.from(inv), R: shape.R, bound: shape.rMax * Math.max(sx, sy, sz) };
}
function field(R, ax, ay, az) { const l = Math.hypot(ax, ay, az); return l < 1e-6 ? -shapeR(R, 0, 1, 0, 1) : l - shapeR(R, ax, ay, az, l); }
// distance from (x, y, z) to a boulder's surface (< 0 inside); `n`, if given, gets the outward normal
export function boulderDist(b, x, y, z, n) {
  const px = x - b.x, py = y - b.y, pz = z - b.z, M = b.inv, R = b.R;
  const qx = M[0] * px + M[3] * py + M[6] * pz, qy = M[1] * px + M[4] * py + M[7] * pz, qz = M[2] * px + M[5] * py + M[8] * pz;
  const f = field(R, qx, qy, qz), e = 0.015;
  const gx = (field(R, qx + e, qy, qz) - field(R, qx - e, qy, qz)) / (2 * e), gy = (field(R, qx, qy + e, qz) - field(R, qx, qy - e, qz)) / (2 * e), gz = (field(R, qx, qy, qz + e) - field(R, qx, qy, qz - e)) / (2 * e);
  // the gradient in the world: inverse-transpose of the instance's linear part
  const wx = M[0] * gx + M[1] * gy + M[2] * gz, wy = M[3] * gx + M[4] * gy + M[5] * gz, wz = M[6] * gx + M[7] * gy + M[8] * gz, wl = Math.hypot(wx, wy, wz);
  if (wl < 1e-9) { if (n) n.set(0, 1, 0); return f; }
  if (n) n.set(wx / wl, wy / wl, wz / wl);
  return f / wl;
}

// Everything solid in one place, for the diver, the fish and the camera.
// `withRocks` is the same, with the big boulders solid too (addBoulders); the diver, the camera and the seal pups use it.
// (The plain one leaves them out, so what is placed by it while the world is built, and the fish, are as they were.)
export function createSolids() {
  const masses = [], boulders = [], grid = new Map(), CELL = 16, NONE = [];
  const key = (ix, iz) => ix * 65536 + iz;
  const near = (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || NONE;
  const g = new THREE.Vector3();
  // the nearest boulder's distance, if it is under `best` (else `best`); `hit.boulder` names it
  function rockDist(x, y, z, best, hit) {
    const list = near(x, z);
    for (let i = 0; i < list.length; i++) {
      const b = list[i], far = Math.hypot(x - b.x, y - b.y, z - b.z) - b.bound;
      if (far > 3 || far >= best) continue;
      const d = boulderDist(b, x, y, z);
      if (d < best) { best = d; if (hit) { hit.mass = null; hit.boulder = b; } }
    }
    return best;
  }
  const api = {
    masses, boulders,
    add(mass) { masses.push(mass); return mass; },
    // big boulders (makeBoulder): each goes in every cell of the grid its reach (and a margin) overlaps
    addBoulders(list) {
      for (const b of list) {
        boulders.push(b);
        const r = b.bound + 3.5;
        for (let ix = Math.floor((b.x - r) / CELL); ix <= Math.floor((b.x + r) / CELL); ix++) for (let iz = Math.floor((b.z - r) / CELL); iz <= Math.floor((b.z + r) / CELL); iz++) {
          const k = key(ix, iz); let c = grid.get(k); if (!c) grid.set(k, (c = [])); c.push(b);
        }
      }
    },
    // Distance to the nearest wall (negative inside one). `hit.mass` is the mass it belongs to.
    dist(x, y, z, hit) {
      let best = 1e9, bm = null;
      for (let i = 0; i < masses.length; i++) {
        const m = masses[i], s = m.sphere, far = Math.hypot(x - s.center.x, y - s.center.y, z - s.center.z) - s.radius;
        if (far > 3 || far >= best) continue;
        const d = m.sdf(x, y, z);
        if (d < best) { best = d; bm = m; }
      }
      if (hit) hit.mass = bm;
      return best;
    },
    isSolid(p, margin = 0) { return api.dist(p.x, p.y, p.z) < margin; },
    gradientAt(mass, p, out) { return gradient(mass, p.x, p.y, p.z, out); },
    // Move `pos` so it sits at least `rad` from every wall; takes the into-the-wall part out of `vel`.
    push(pos, rad, vel) {
      let pushed = false;
      for (let pass = 0; pass < 3; pass++) {
        let any = false;
        for (let i = 0; i < masses.length; i++) {
          const m = masses[i], s = m.sphere;
          if (pos.distanceTo(s.center) - s.radius > rad + 0.5) continue;
          const d = m.sdf(pos.x, pos.y, pos.z);
          if (d >= rad) continue;
          gradient(m, pos.x, pos.y, pos.z, g);
          pos.addScaledVector(g, Math.min(rad - d, 2.5));
          if (vel) { const into = vel.dot(g); if (into < 0) vel.addScaledVector(g, -into); }
          any = pushed = true;
        }
        if (!any) break;
      }
      return pushed;
    },
    // The mass that roofs over `pos` (rock or ice somewhere straight above it), or null under open water.
    roofOver(pos) {
      for (let i = 0; i < masses.length; i++) {
        const m = masses[i], b = m.box;
        if (pos.x < b.min.x || pos.x > b.max.x || pos.z < b.min.z || pos.z > b.max.z || pos.y > b.max.y) continue;
        for (let y = pos.y + 0.8; y < Math.min(b.max.y, -0.1); y += 0.7) if (m.sdf(pos.x, y, pos.z) < 0.15) return m;
      }
      return null;
    },
    // How far along the way from `a` to `b` a ball of radius `rad` gets before it touches a wall (0..1).
    clearTo(a, b, rad) {
      const len = a.distanceTo(b), steps = Math.max(1, Math.ceil(len / 0.4));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        if (api.dist(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t) < rad) return (i - 1) / steps;
      }
      return 1;
    },
  };
  // the same, with the boulders
  const full = {
    masses, boulders,
    dist(x, y, z, hit) {
      if (hit) hit.boulder = null;
      const d = api.dist(x, y, z, hit);
      return boulders.length ? rockDist(x, y, z, d, hit) : d;
    },
    isSolid(p, margin = 0) { return full.dist(p.x, p.y, p.z) < margin; },
    gradientAt(mass, p, out) { return gradient(mass, p.x, p.y, p.z, out); },
    // the walls first, exactly as the plain push (so nothing changes away from the boulders); then the boulders,
    // and the walls once more only after a boulder has moved it
    push(pos, rad, vel) {
      let pushed = api.push(pos, rad, vel);
      const list = near(pos.x, pos.z);
      for (let pass = 0; pass < 3 && list.length; pass++) {
        let any = false;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (Math.hypot(pos.x - b.x, pos.y - b.y, pos.z - b.z) - b.bound > rad + 0.5) continue;
          const d = boulderDist(b, pos.x, pos.y, pos.z, g);
          if (d >= rad) continue;
          pos.addScaledVector(g, Math.min(rad - d, 2.5));
          if (vel) { const into = vel.dot(g); if (into < 0) vel.addScaledVector(g, -into); }
          any = true;
        }
        if (!any) break;
        pushed = true;
        api.push(pos, rad, vel);
      }
      return pushed;
    },
    roofOver: (pos) => api.roofOver(pos),
    clearTo(a, b, rad) {
      const len = a.distanceTo(b), steps = Math.max(1, Math.ceil(len / 0.4));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        if (full.dist(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t) < rad) return (i - 1) / steps;
      }
      return 1;
    },
  };
  api.withRocks = full;
  return api;
}
