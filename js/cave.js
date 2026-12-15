// Cave systems: long tunnels and rooms under the sea floor. A system is a field of air (tubes along
// winding paths, rooms, and rock columns left standing in them) carved out of everything below the
// ground. The same field draws the walls, keeps the diver, the fish and the camera inside them, and
// carries a map of the passages so an out-of-air diver can always be led to air.
import * as THREE from '../vendor/three.module.min.js';
import { noise3 } from './solid.js';
import { mulberry32 } from './util.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const CORE_MIN = 1.05;     // every passage is at least this wide around its centre line, whatever the lumps do
const K_AIR = 1.3, GRID = 6;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// def: { name, nodes: [[id, x, y, z, r]], passages: [[id | [x, y, z, r], ...]], rooms: [{ name, kind, node, radii, blobs?, columns?, spikes? }],
//        mouths: [{ name, node, kind: 'wall' | 'hole' }], pockets: [{ name, node, level, r }] }
export function buildCave(def, floorDepth) {
  // def.core: every passage of this system is at least this wide round its centre line (the maze keeps its tunnels roomy);
  // def.lumps: how lumpy its walls are (1 = the old systems')
  const CORE = def.core ?? CORE_MIN, LUMPS = def.lumps ?? 1;
  const nodes = [], named = {}, air = [], rocks = [], portal = [];
  const addNode = (p, r, name) => { const n = { i: nodes.length, p, r, links: [], name: name || null, cost: Infinity, next: null }; nodes.push(n); if (name) named[name] = n; return n; };
  const link = (a, b) => { if (!a.links.includes(b)) { a.links.push(b); b.links.push(a); } };
  for (const [id, x, y, z, r] of def.nodes) addNode(V(x, y, z), r, id);
  let length = 0;
  for (const pas of def.passages) {
    const cp = pas.map((e) => (typeof e === 'string' ? [named[e].p.x, named[e].p.y, named[e].p.z, named[e].r] : e));
    let prev = typeof pas[0] === 'string' ? named[pas[0]] : addNode(V(cp[0][0], cp[0][1], cp[0][2]), cp[0][3]);
    for (let i = 0; i < cp.length - 1; i++) {
      const p0 = cp[Math.max(i - 1, 0)], p1 = cp[i], p2 = cp[i + 1], p3 = cp[Math.min(i + 2, cp.length - 1)];
      const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]), steps = Math.max(1, Math.ceil(len / 2.6));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        const cr = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
        const end = s === steps && typeof pas[i + 1] === 'string';
        const nx = end ? named[pas[i + 1]] : addNode(V(cr(0), cr(1), cr(2)), Math.max(1.25, p1[3] + (p2[3] - p1[3]) * t));
        link(prev, nx);
        air.push(['c', prev.p.x, prev.p.y, prev.p.z, nx.p.x, nx.p.y, nx.p.z, prev.r, nx.r]);
        length += prev.p.distanceTo(nx.p);
        prev = nx;
      }
    }
  }
  const segs = [];   // every stretch of passage, for the columns to keep clear of and for finding the way out
  for (const n of nodes) for (const m of n.links) if (m.i > n.i) segs.push([n, m]);
  const segDist = (p, a, b) => {
    const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = p.x - a.x, py = p.y - a.y, pz = p.z - a.z;
    const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
    return Math.hypot(px - bx * h, py - by * h, pz - bz * h);
  };
  const pathDist = (p) => { let d = 1e9; for (const [a, b] of segs) d = Math.min(d, segDist(p, a.p, b.p)); return d; };

  // rooms: a wide hollow round a named node, with a few bulges so no room is a plain egg, and rock left standing in it
  const rooms = [];
  const rr = mulberry32(def.seed || 77);
  for (const room of def.rooms) {
    const c = named[room.node].p, [rx, ry, rz] = room.radii;
    air.push(['e', c.x, c.y, c.z, rx, ry, rz]);
    for (const [dx, dy, dz, r] of room.blobs || []) air.push(['s', c.x + dx, c.y + dy, c.z + dz, r]);
    const made = { name: room.name, kind: room.kind, pos: c.clone(), radii: room.radii, radius: Math.max(rx, rz), node: named[room.node], crystals: room.crystals, plants: room.plants };
    rooms.push(made);
    // columns from floor to roof, away from the ways through
    for (let i = 0, tries = 0; i < (room.columns || 0) && tries < 200; tries++) {
      const a = rr() * 6.283, q = 0.3 + rr() * 0.5, dx = Math.cos(a) * rx * q, dz = Math.sin(a) * rz * q;
      const h = ry * Math.sqrt(Math.max(0.05, 1 - q * q)) + 1.2, r0 = 0.85 + rr() * 0.5;
      const mid = V(c.x + dx, c.y + (rr() - 0.5) * h * 0.5, c.z + dz);
      let clear = 1e9;
      for (let k = -3; k <= 3; k++) clear = Math.min(clear, pathDist(V(mid.x, c.y + (k / 3) * h, mid.z)));
      if (clear < r0 + CORE + 1.3 || rocks.some((s) => Math.hypot(s[1] - mid.x, s[3] - mid.z) < 3.2)) continue;
      rocks.push(['c', mid.x, c.y - h, mid.z, mid.x + (rr() - 0.5) * 0.8, mid.y, mid.z + (rr() - 0.5) * 0.8, r0 * 1.5, r0 * 0.62]);
      rocks.push(['c', mid.x + (rr() - 0.5) * 0.8, mid.y, mid.z + (rr() - 0.5) * 0.8, mid.x, c.y + h, mid.z, r0 * 0.62, r0 * 1.5]);
      i++;
    }
    // blunt spikes hanging from the roof and standing on the floor
    for (let i = 0, tries = 0; i < (room.spikes || 0) && tries < 300; tries++) {
      const a = rr() * 6.283, q = rr() * 0.78, dx = Math.cos(a) * rx * q, dz = Math.sin(a) * rz * q, up = rr() < 0.6 ? 1 : -1;
      const h = ry * Math.sqrt(Math.max(0.05, 1 - q * q)), len = 1.6 + rr() * Math.min(3.2, h * 0.55), r0 = 0.7 + rr() * 0.45;
      const base = V(c.x + dx, c.y + up * (h + 0.6), c.z + dz), tip = V(base.x, base.y - up * (len + 0.6), base.z);
      if (pathDist(tip) < CORE + 1.5 || pathDist(V(tip.x, (tip.y + base.y) / 2, tip.z)) < CORE + 1.5) continue;
      if (rocks.some((s) => Math.hypot(s[1] - base.x, s[3] - base.z) < 2)) continue;
      rocks.push(['c', base.x, base.y, base.z, tip.x, tip.y, tip.z, r0, 0.32]);
      i++;
    }
  }

  // ---------- the mouths: where a passage breaks out through the ground, dressed with boulders ----------
  const mouths = [];
  for (const m of def.mouths) {
    const out = named[m.node], inner = out.links[0];
    const dir = out.p.clone().sub(inner.p).normalize();
    // walk back in from the open end to where the passage goes under the ground
    const x = out.p.clone();
    let steps = 0;
    while (x.y > -floorDepth(x.x, x.z) && steps++ < 200) x.addScaledVector(dir, -0.25);
    const r = out.r;
    const side = Math.abs(dir.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(side).normalize();
    const pr = mulberry32(Math.round(x.x * 7 + x.z * 13) + 5), N = m.kind === 'hole' ? 7 : 8;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283 + pr() * 0.4, rad = r + 1.7 + pr() * 0.9, sz = 2.3 + pr() * 1.5;
      const c = x.clone().addScaledVector(side, Math.cos(a) * rad).addScaledVector(up, Math.sin(a) * rad).addScaledVector(dir, 0.6 + pr() * 1.6);
      if (m.kind === 'hole') c.y = -floorDepth(c.x, c.z) + sz * 0.15;
      portal.push(['s', c.x, c.y, c.z, sz]);
    }
    if (m.kind !== 'hole') portal.push(['c', x.x + up.x * (r + 2.2) - side.x * (r + 1), x.y + up.y * (r + 2.2) + 0.5, x.z + up.z * (r + 2.2) - side.z * (r + 1), x.x + up.x * (r + 2.2) + side.x * (r + 1), x.y + up.y * (r + 2.2) + 0.5, x.z + up.z * (r + 2.2) + side.z * (r + 1), 2.6, 2.6]);
    const a = x.clone().addScaledVector(dir, -5), b = x.clone().addScaledVector(dir, 7);
    // the open end must be clear water: push it out past the boulders
    mouths.push({ name: m.name, kind: m.kind, pos: out.p.clone(), at: x.clone(), dir, r, a, b, node: out, depth: -out.p.y });
  }
  // ---------- the air ----------
  const box = new THREE.Box3();
  const shapeBounds = (s, pad) => {
    if (s[0] === 'c') { const r = Math.max(s[7], s[8]) + pad; return [Math.min(s[1], s[4]) - r, Math.min(s[2], s[5]) - r, Math.min(s[3], s[6]) - r, Math.max(s[1], s[4]) + r, Math.max(s[2], s[5]) + r, Math.max(s[3], s[6]) + r]; }
    if (s[0] === 's') { const r = s[4] + pad; return [s[1] - r, s[2] - r, s[3] - r, s[1] + r, s[2] + r, s[3] + r]; }
    return [s[1] - s[4] - pad, s[2] - s[5] - pad, s[3] - s[6] - pad, s[1] + s[4] + pad, s[2] + s[5] + pad, s[3] + s[6] + pad];
  };
  for (const s of air) { const b = shapeBounds(s, 2.5); box.expandByPoint(V(b[0], b[1], b[2])); box.expandByPoint(V(b[3], b[4], b[5])); }
  const gkey = (i, j, k) => (i + 512) + (j + 512) * 1024 + (k + 512) * 1048576;
  const airGrid = new Map(), rockGrid = new Map();
  const bin = (grid, list, pad) => list.forEach((s, n) => {
    const b = shapeBounds(s, pad);
    for (let i = Math.floor(b[0] / GRID); i <= Math.floor(b[3] / GRID); i++) for (let j = Math.floor(b[1] / GRID); j <= Math.floor(b[4] / GRID); j++) for (let k = Math.floor(b[2] / GRID); k <= Math.floor(b[5] / GRID); k++) {
      const key = gkey(i, j, k); let c = grid.get(key); if (!c) grid.set(key, c = []); c.push(s);
    }
  });
  bin(airGrid, air, 3.6); bin(rockGrid, rocks, 1.2);
  const capsule = (s, x, y, z, out) => {
    const bx = s[4] - s[1], by = s[5] - s[2], bz = s[6] - s[3], px = x - s[1], py = y - s[2], pz = z - s[3];
    const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
    out.c = Math.hypot(px - bx * h, py - by * h, pz - bz * h); out.r = s[7] + (s[8] - s[7]) * h;
  };
  const cap = { c: 0, r: 0 };
  // < 0 in the water of the cave, > 0 in its rock (only meaningful below the ground and near the cave)
  function airDist(x, y, z) {
    const key = gkey(Math.floor(x / GRID), Math.floor(y / GRID), Math.floor(z / GRID)), list = airGrid.get(key);
    if (!list) {   // far from any passage: roughly how far
      let d = 1e9;
      for (let i = 0; i < nodes.length; i += 2) { const n = nodes[i].p; d = Math.min(d, Math.hypot(x - n.x, y - n.y, z - n.z)); }
      return Math.max(2.5, d - 3);
    }
    let a = 1e9, core = 1e9;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      let d;
      if (s[0] === 'c') { capsule(s, x, y, z, cap); d = cap.c - cap.r; if (cap.c - CORE < core) core = cap.c - CORE; }
      else if (s[0] === 's') d = Math.hypot(x - s[1], y - s[2], z - s[3]) - s[4];
      else {
        const px = x - s[1], py = y - s[2], pz = z - s[3];
        const k0 = Math.hypot(px / s[4], py / s[5], pz / s[6]), k1 = Math.hypot(px / (s[4] * s[4]), py / (s[5] * s[5]), pz / (s[6] * s[6]));
        d = k1 < 1e-6 ? -Math.min(s[4], s[5], s[6]) : (k0 * (k0 - 1)) / k1;
      }
      a = smin(a, d, K_AIR);
    }
    if (a > 3.2) return a;
    // lumps: big slow ones and small quick ones, calmed where a passage meets the open sea so its mouth is a clean ring
    let calm = 1;
    for (let i = 0; i < mouths.length; i++) { const q = mouths[i].at, dm = Math.hypot(x - q.x, y - q.y, z - q.z); if (dm < 13) calm = Math.min(calm, Math.max(0, (dm - 4.5) / 8.5)); }
    a += ((noise3(x * 0.15, y * 0.15, z * 0.15) - 0.5) * 2.1 * calm + (noise3(x * 0.52 + 9, y * 0.52, z * 0.52 - 4) - 0.5) * 0.75 * (0.35 + 0.65 * calm)) * LUMPS;
    const rl = rockGrid.get(key);
    if (rl) {
      let r = 1e9;
      for (let i = 0; i < rl.length; i++) { capsule(rl[i], x, y, z, cap); r = smin(r, cap.c - cap.r, 0.7); }
      if (r < 2) { r -= (noise3(x * 0.6 + 3, y * 0.35, z * 0.6 + 1) - 0.5) * 0.5; a = -smin(-a, r, 0.7); }
    }
    return Math.min(a, core);
  }

  const pb = new THREE.Box3();
  for (const s of portal) { const b = shapeBounds(s, 1.5); pb.expandByPoint(V(b[0], b[1], b[2])); pb.expandByPoint(V(b[3], b[4], b[5])); }
  box.union(pb);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  // < 0 inside one of the boulders round a mouth
  function portalDist(x, y, z) {
    if (x < pb.min.x || x > pb.max.x || y < pb.min.y || y > pb.max.y || z < pb.min.z || z > pb.max.z) return 1e9;
    let d = 1e9;
    for (let i = 0; i < portal.length; i++) {
      const s = portal[i];
      if (s[0] === 's') { const q = Math.hypot(x - s[1], y - s[2], z - s[3]) - s[4]; if (q < 3) d = smin(d, q, 1.5); }
      else { capsule(s, x, y, z, cap); const q = cap.c - s[7]; if (q < 3) d = smin(d, q, 1.5); }
    }
    return d > 2.5 ? d : d - (noise3(x * 0.3, y * 0.3, z * 0.3) - 0.5) * 1.3;
  }
  const inBox = (x, y, z) => x > box.min.x && x < box.max.x && y > box.min.y && y < box.max.y && z > box.min.z && z < box.max.z;
  // < 0 in rock, > 0 in water: rock is the ground and the boulders, less the air of the cave
  function sdf(x, y, z) {
    if (!inBox(x, y, z)) return 1e9;
    const na = -airDist(x, y, z);
    if (na > 1.6) return na;
    return Math.max(na, Math.min(y + floorDepth(x, z), portalDist(x, y, z)));
  }
  // how near a point is to a cave wall or a boulder's skin (the ground itself is drawn by the sea floor)
  const nearWall = (x, y, z) => Math.min(Math.abs(airDist(x, y, z)), Math.abs(portalDist(x, y, z)));
  // which way a wall faces (into the water)
  function normalAt(x, y, z, e, out) {
    if (Math.abs(airDist(x, y, z)) <= Math.abs(portalDist(x, y, z))) out.set(airDist(x - e, y, z) - airDist(x + e, y, z), airDist(x, y - e, z) - airDist(x, y + e, z), airDist(x, y, z - e) - airDist(x, y, z + e));
    else out.set(portalDist(x + e, y, z) - portalDist(x - e, y, z), portalDist(x, y + e, z) - portalDist(x, y - e, z), portalDist(x, y, z + e) - portalDist(x, y, z - e));
    return out.lengthSq() > 1e-10 ? out.normalize() : out.set(0, 1, 0);
  }
  // true in the water of the cave (so the sea floor's own "stay above the ground" rule is switched off there)
  const inAir = (x, y, z, margin = 0) => inBox(x, y, z) && airDist(x, y, z) < margin;

  // ---------- air pockets and the ways out ----------
  const pockets = [];
  for (const p of def.pockets || []) {
    const c = named[p.node], top = addNode(V(c.p.x, p.level - 0.45, c.p.z), 2);
    link(c, top); segs.push([c, top]);
    top.cost = 0; top.goal = 'pocket';
    pockets.push({ name: p.name, pos: V(c.p.x, p.level, c.p.z), y: p.level, r: p.r, disc: p.disc ?? p.r + 4, node: top });
  }
  for (const m of mouths) { m.node.cost = m.depth * 0.5; m.node.goal = 'exit'; }
  // each junction and bend learns which neighbour is nearer to air
  for (let changed = true; changed;) {
    changed = false;
    for (const [a, b] of segs) {
      const d = a.p.distanceTo(b.p);
      if (b.cost + d < a.cost - 1e-6) { a.cost = b.cost + d; a.next = b; changed = true; }
      if (a.cost + d < b.cost - 1e-6) { b.cost = a.cost + d; b.next = a; changed = true; }
    }
  }
  const tmp = V(0, 0, 0), sv = V(0, 0, 0);
  // Out of air at `pos`: the direction to drift (into `out`) and how far the nearest air still is. Null once outside.
  function escape(pos, out) {
    let best = null, bd = 1e9;
    for (let i = 0; i < segs.length; i++) { const d = segDist(pos, segs[i][0].p, segs[i][1].p); if (d < bd) { bd = d; best = segs[i]; } }
    if (!best) return null;
    let to = best[0].cost < best[1].cost ? best[0] : best[1];
    const from = to === best[0] ? best[1] : best[0];
    // on the last stretch to a pocket, straight to its surface; otherwise aim a little past the next bend
    let aim = to.p;
    if (to.next && pos.distanceTo(to.p) < 2.6) { to = to.next; aim = to.p; }
    else if (to.next) {
      // project onto the stretch and look ahead along it
      sv.subVectors(to.p, from.p); const len = sv.length() || 1;
      const t = Math.min(1, Math.max(0, tmp.subVectors(pos, from.p).dot(sv) / (len * len)));
      const ahead = Math.min(1, t + 3 / len);
      aim = tmp.copy(from.p).addScaledVector(sv, ahead);
      if (ahead >= 1) aim = to.p;
    }
    out.subVectors(aim, pos);
    const d = out.length();
    // at a mouth: on out through it and up, into open water
    const mo = to.goal === 'exit' && !to.next ? mouths.find((q) => q.node === to) : null;
    if (mo && (d < 2.6 || tmp.subVectors(pos, to.p).dot(mo.dir) > -0.5)) {
      out.copy(mo.dir); out.y += 0.45; out.normalize();
      return { left: Math.max(0, to.cost - 3 + d * 0.01 - tmp.subVectors(pos, to.p).dot(mo.dir)), goal: to };
    }
    if (d > 1e-3) out.multiplyScalar(1 / d); else out.set(0, 1, 0);
    return { left: to.cost + pos.distanceTo(to.p), goal: to };
  }
  // the pocket of air above `pos`, if it is in one's room
  function pocketOver(x, y, z) {
    for (const p of pockets) if (y < p.y + 0.6 && y > p.y - 12 && (x - p.pos.x) ** 2 + (z - p.pos.z) ** 2 < p.r * p.r && airDist(x, y, z) < 0.8) return p;
    return null;
  }

  return {
    name: def.name, kind: 'cave', box, sphere, sdf, airDist, nearWall, normalAt, portalDist, inAir, escape, pocketOver,
    air, rocks, portal, portalBox: pb, routes: [], nodes, named, segs, rooms, mouths, pockets, length, pathDist,
  };
}

// Walk from `from` along `dir` until rock; returns the point on the wall (or null if `max` metres of water).
export function castToWall(mass, from, dir, max = 30, out = new THREE.Vector3()) {
  out.copy(from);
  for (let gone = 0; gone < max;) {
    const d = -mass.airDist(out.x, out.y, out.z);
    if (d < 0.06) return out;
    const step = Math.max(0.08, d * 0.7);
    out.addScaledVector(dir, step); gone += step;
  }
  return null;
}

// Surface nets over the walls, in blocks so only the nearby stretch of cave is drawn.
// keep(x, y, z) drops what nobody sees; color(x, y, z, normal, rgb, glow) bakes a colour and a glow per vertex.
export function meshCave(mass, cell, size, color, keep) {
  const out = [];
  const f = mass.sdf, near = mass.nearWall, per = Math.round(size / cell), B = 4;
  const i0 = Math.floor(mass.box.min.x / cell), j0 = Math.floor(mass.box.min.y / cell), k0 = Math.floor(mass.box.min.z / cell);
  const i1 = Math.ceil(mass.box.max.x / cell), j1 = Math.ceil(mass.box.max.y / cell), k1 = Math.ceil(mass.box.max.z / cell);
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8), c = new THREE.Color(), glow = new THREE.Color(), nrm = new THREE.Vector3();
  // lattice cells run from -1 (shared with the block before) to per - 1
  const n = per + 1, sN = n + 1;
  const val = new Float32Array(sN * sN * sN), vert = new Int32Array(n * n * n), live = new Uint8Array(n * n * n);
  const reach = B * cell * 0.87 + 1.6;
  for (let ck = k0; ck < k1; ck += per) for (let cj = j0; cj < j1; cj += per) for (let ci = i0; ci < i1; ci += per) {
    // which cells could hold a wall: test the middle of each small block
    live.fill(0);
    let any = false;
    for (let bk = -1; bk < per; bk += B) for (let bj = -1; bj < per; bj += B) for (let bi = -1; bi < per; bi += B) {
      if (near((ci + bi + B / 2) * cell, (cj + bj + B / 2) * cell, (ck + bk + B / 2) * cell) > reach) continue;
      any = true;
      for (let k = bk; k < Math.min(bk + B, per); k++) for (let j = bj; j < Math.min(bj + B, per); j++) for (let i = bi; i < Math.min(bi + B, per); i++) live[(i + 1) + n * ((j + 1) + n * (k + 1))] = 1;
    }
    if (!any) continue;
    val.fill(NaN);
    const at = (i, j, k) => {   // lattice point i, j, k in -1..per
      const q = (i + 1) + sN * ((j + 1) + sN * (k + 1));
      let d = val[q];
      if (d !== d) d = val[q] = f((ci + i) * cell, (cj + j) * cell, (ck + k) * cell);
      return d;
    };
    vert.fill(-1);
    const pos = [], nor = [], col = [], glo = [], idx = [];
    for (let k = -1; k < per; k++) for (let j = -1; j < per; j++) for (let i = -1; i < per; i++) {
      const q = (i + 1) + n * ((j + 1) + n * (k + 1));
      if (!live[q]) continue;
      let inside = 0;
      for (let e = 0; e < 8; e++) { v[e] = at(i + corner[e][0], j + corner[e][1], k + corner[e][2]); if (v[e] < 0) inside++; }
      if (inside === 0 || inside === 8) continue;
      let px = 0, py = 0, pz = 0, m = 0;
      for (const [a, b] of edges) {
        if ((v[a] < 0) === (v[b] < 0)) continue;
        const t = v[a] / (v[a] - v[b]);
        px += corner[a][0] + (corner[b][0] - corner[a][0]) * t; py += corner[a][1] + (corner[b][1] - corner[a][1]) * t; pz += corner[a][2] + (corner[b][2] - corner[a][2]) * t; m++;
      }
      const x = (ci + i + px / m) * cell, y = (cj + j + py / m) * cell, z = (ck + k + pz / m) * cell;
      if (keep && !keep(x, y, z)) continue;
      vert[q] = pos.length / 3;
      pos.push(x, y, z);
      mass.normalAt(x, y, z, cell * 0.5, nrm);
      nor.push(nrm.x, nrm.y, nrm.z);
      glow.setRGB(0, 0, 0);
      color(x, y, z, nrm, c, glow);
      col.push(c.r, c.g, c.b); glo.push(glow.r, glow.g, glow.b);
    }
    if (!pos.length) continue;
    const cv = (i, j, k) => (i < -1 || j < -1 || k < -1 ? -1 : vert[(i + 1) + n * ((j + 1) + n * (k + 1))]);
    const quad = (a, b, c2, d, flip) => {
      if (a < 0 || b < 0 || c2 < 0 || d < 0) return;
      if (flip) idx.push(a, c2, b, a, d, c2); else idx.push(a, b, c2, a, c2, d);
    };
    const lv = (i, j, k) => live[(i + 1) + n * ((j + 1) + n * (k + 1))];
    // each lattice edge that starts inside this block (0..per-1) and crosses the wall makes one quad
    for (let k = 0; k < per; k++) for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) {
      if (!lv(i, j, k) && !lv(i - 1, j - 1, k - 1) && !lv(i - 1, j, k) && !lv(i, j - 1, k) && !lv(i, j, k - 1) && !lv(i - 1, j - 1, k) && !lv(i - 1, j, k - 1) && !lv(i, j - 1, k - 1)) continue;
      const a0 = at(i, j, k), s0 = a0 < 0;
      if (s0 !== (at(i + 1, j, k) < 0)) quad(cv(i, j - 1, k - 1), cv(i, j, k - 1), cv(i, j, k), cv(i, j - 1, k), !s0);
      if (s0 !== (at(i, j + 1, k) < 0)) quad(cv(i - 1, j, k - 1), cv(i - 1, j, k), cv(i, j, k), cv(i, j, k - 1), !s0);
      if (s0 !== (at(i, j, k + 1) < 0)) quad(cv(i - 1, j - 1, k), cv(i, j - 1, k), cv(i, j, k), cv(i - 1, j, k), !s0);
    }
    if (!idx.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aGlow', new THREE.Float32BufferAttribute(glo, 3));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    out.push(geo);
  }
  return out;
}

// ---------- the two systems ----------
// Laid out in a frame that looks in from the wall: u metres inward, v metres to the side, then the depth.
function frame(bearingDeg, wallR) {
  const a = (bearingDeg * Math.PI) / 180, dx = Math.cos(a), dz = Math.sin(a);
  return (u, v, depth, r) => [dx * (wallR - u) - dz * v, -depth, dz * (wallR - u) + dx * v, r];
}
export function caveDefs() {
  const A = frame(300, 98.5), B = frame(205, 146);
  const N = (f, id, u, v, d, r) => [id, ...f(u, v, d, r)];
  return [{
    name: 'Moonpool Caverns', seed: 311,
    nodes: [
      N(A, 'M', -7, 0, 42.5, 4.3), N(A, 'J1', 14, -3, 44, 3.2), N(A, 'GA', 36, 0, 47.5, 3.4), N(A, 'MP', 50, 8, 27, 3),
      N(A, 'PH', 60, 36, 31, 2.4), N(A, 'CG', 34, -30, 52, 3.2), N(A, 'J2', 22, -33, 55, 2.5), N(A, 'VR', 12, -40, 57, 3),
      N(A, 'X2', -9, -57, 53.5, 3.3), N(A, 'NK', 32, 54, 41.5, 2.2),
    ],
    passages: [
      ['M', A(4, 1.5, 42.5, 3.8), 'J1'],
      ['J1', A(25, 2.5, 46.5, 3), 'GA'],
      ['GA', A(40, 4, 42.5, 2.6), A(43, 6, 37, 2.3), A(46, 7, 32, 2.4), 'MP'],
      ['MP', A(54, 16, 28.5, 1.5), A(52, 24, 30.5, 1.45), A(56, 30, 31, 1.8), 'PH'],
      ['GA', A(36, -12, 49.5, 1.55), A(33, -19, 51, 1.45), A(35, -25, 52.2, 2.2), 'CG'],
      ['CG', A(27, -39, 53.5, 2.7), 'J2'],
      ['J2', A(17, -34, 56, 2.5), 'VR'],
      ['VR', A(4, -46, 56, 2.6), A(-2, -52, 54.5, 2.8), 'X2'],
      ['GA', A(40, 12, 47.5, 2.4), A(36, 22, 46, 2), A(28, 28, 44.5, 2.2), A(22, 36, 44, 1.9), A(26, 46, 42.5, 2), 'NK'],
      ['J1', A(10, -12, 47, 2), A(16, -20, 51, 1.8), A(14, -27, 53.5, 2), 'J2'],
    ],
    rooms: [
      { name: 'Glow Garden', kind: 'glow', node: 'GA', radii: [11, 6.5, 10], blobs: [[6, 2, -5, 5], [-6, -1, 5, 5.5]], columns: 3, spikes: 9 },
      { name: 'Moon Pool', kind: 'pool', node: 'MP', radii: [8.5, 5.5, 8.5], blobs: [[4, -2, 4, 4]], spikes: 2 },
      { name: 'Pearl Hoard', kind: 'hoard', node: 'PH', radii: [6.5, 4.2, 6], spikes: 4 },
      { name: 'Crystal Gallery', kind: 'crystal', node: 'CG', radii: [12, 8, 10.5], blobs: [[-7, 2, 5, 6], [7, -2, -5, 5.5]], columns: 4, spikes: 11 },
      { name: 'Vent Room', kind: 'vent', node: 'VR', radii: [8, 5, 8], columns: 1, spikes: 5 },
      { name: 'The Nook', kind: 'nook', node: 'NK', radii: [5, 3.6, 5], spikes: 3 },
    ],
    mouths: [{ name: 'The Maw', node: 'M', kind: 'wall' }, { name: 'Back Door', node: 'X2', kind: 'wall' }],
    pockets: [{ name: 'Moon Pool', node: 'MP', level: -24.5, r: 10 }],
  }, {
    name: 'Abyss Warren', seed: 977,
    nodes: [
      N(B, 'W0', -7, 0, 84.5, 3.9), N(B, 'WG', 24, 0, 82, 3), N(B, 'BV', 34, 24, 79.5, 2.4), N(B, 'S2', 34, -9, 56.5, 3), N(B, 'DE', 18, -25, 84.5, 2.2),
    ],
    passages: [
      ['W0', B(5, 2, 84, 3.2), B(14, -2, 83, 2.8), 'WG'],
      ['WG', B(30, 10, 81, 1.6), B(28, 18, 80, 1.5), 'BV'],
      ['WG', B(30, -6, 76, 2.3), B(33, -8, 70, 2.2), B(34, -9, 64, 2.4), 'S2'],
      ['WG', B(23, -11, 83, 2), B(17, -17, 84, 1.8), 'DE'],
    ],
    rooms: [
      { name: 'Worm Garden', kind: 'vent', node: 'WG', radii: [9, 5.5, 9], blobs: [[-5, 1, 5, 4.5]], columns: 2, spikes: 7 },
      { name: 'Black Pearl Vault', kind: 'hoard', node: 'BV', radii: [6, 4, 6], spikes: 4 },
      { name: 'Silt Pocket', kind: 'nook', node: 'DE', radii: [4.5, 3.2, 4.5], spikes: 2 },
    ],
    mouths: [{ name: 'Warren Mouth', node: 'W0', kind: 'wall' }, { name: 'The Sink', node: 'S2', kind: 'hole' }],
    pockets: [],
  }, {
    // The Knotted Halls: the last echo's maze, under the high ground beside the canyon. In from the top through a round
    // throat 24 m down; tunnels that fork, loop back and run out in nooks; the shard in the deepest hall, 47 m down. An
    // old back way runs on down under the slope and breaks out by the ruins on the trench floor, 97 m down.
    // Laid out in plain x, y, z. Every tunnel is roomy (core: 1.8 m round its centre line at the least) and calm-walled.
    name: 'Knotted Halls', seed: 4519, core: 1.8, lumps: 0.6,
    nodes: [
      ['E', -35, -20.5, 79, 2.6], ['AH', -37, -34.5, 89.5, 2.6], ['J1', -35.5, -38, 99, 2.3], ['HF', -42, -41, 107.5, 2.6],
      ['M1', -37.5, -44.5, 114, 2.3], ['SH', -30.5, -46.5, 116.5, 2.6], ['L1', -27, -37, 95, 2.2], ['J3', -29, -42.5, 108, 2.3],
      ['D1', -53, -38.5, 96, 2.2], ['D2', -51.5, -40.5, 103.5, 2.2], ['D3', -43, -47.5, 120, 2.2],
      ['BH', -30, -76, 150, 2.6], ['X', -3, -97.5, 193, 2.8],
    ],
    passages: [
      ['E', [-35.5, -28, 80.5, 2.4], 'AH'],                                   // the throat: straight down into the first hall
      ['AH', [-36.5, -36, 94, 2.3], 'J1'],                                    // on, the way the bubbles go
      ['AH', [-45, -36.5, 92, 2.2], [-49.5, -38, 94.5, 2.2], 'D1'],          // west: a nook with nothing in it but a shell
      ['AH', [-31, -35.5, 91, 2.2], 'L1'],                                    // east, round the long way...
      ['L1', [-26.5, -39.5, 101.5, 2.2], 'J3'],                               // ...down past the bubbling bend...
      ['J1', [-32, -40.5, 104, 2.2], 'J3'],                                   // (a short cut across: the loop closes here)
      ['J1', [-39, -39.5, 103, 2.3], 'HF'],                                   // the hall of faces
      ['HF', [-47.5, -40.5, 104.5, 2.2], 'D2'],                               // west again: a second nook, a dead end
      ['HF', [-40, -43, 111.5, 2.3], 'M1'],
      ['M1', [-40.5, -46, 117.5, 2.2], 'D3'],                                 // south: the third nook, the deepest dead end
      ['M1', [-34, -46, 115.5, 2.4], 'SH'],                                     // and the shard's hall
      ['J3', [-29.5, -45, 113, 2.3], 'SH'],                                   // ...which the long way reaches too
      // the back way: down under the slope, a breath in the hollow half way, out by the ruins
      ['SH', [-28.5, -54, 122.5, 2.3], [-28.5, -60.5, 127, 2.3], [-29, -67, 133, 2.3], [-29.5, -72, 141, 2.3], 'BH'],
      ['BH', [-30.5, -82, 162, 2.3], [-28, -88.5, 175, 2.3], [-21, -95.8, 187, 2.4], [-12, -97.8, 191, 2.6], 'X'],
    ],
    rooms: [
      { name: 'Anchor Hall', kind: 'vent', node: 'AH', radii: [6.5, 3.4, 6], blobs: [[2.5, -0.6, -2.5, 3.2]], spikes: 3, crystals: 4, plants: 10 },
      { name: 'Hall of Faces', kind: 'crystal', node: 'HF', radii: [7, 4, 6.2], blobs: [[0, 2.4, 0, 3.6], [-3, -0.6, 3, 3.4]], spikes: 4, crystals: 12, plants: 6 },
      { name: "Shardbearer's Rest", kind: 'hoard', node: 'SH', radii: [6.5, 4.4, 5.6], blobs: [[2.5, -1, -2, 3.4]], spikes: 4, crystals: 8, plants: 4 },
      { name: 'Whelk Nook', kind: 'nook', node: 'D1', radii: [4, 2.8, 4], spikes: 1 },
      { name: 'Glimmer Nook', kind: 'nook', node: 'D2', radii: [4, 2.9, 3.8], spikes: 1 },
      { name: 'Silent Nook', kind: 'nook', node: 'D3', radii: [4, 3, 4], spikes: 1 },
      { name: 'Breath Hollow', kind: 'pool', node: 'BH', radii: [5, 4, 5], blobs: [[0, 3.4, 0, 3.4]] },
    ],
    mouths: [{ name: 'Lantern Throat', node: 'E', kind: 'hole' }, { name: 'Ruin Door', node: 'X', kind: 'wall' }],
    pockets: [{ name: 'Hall of Faces', node: 'HF', level: -37.3, r: 4.5, disc: 5 }, { name: 'Breath Hollow', node: 'BH', level: -71.2, r: 3.6, disc: 4.5 }],   // (disc: the still water drawn at the top)
  }];
}
