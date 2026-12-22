// Everything stands on something real: from each thing's foot, the nearest real face (the sand, a rock, an island, the
// pier, the barn: the meshes that were there before, never my own) is within 5 cm. The crabs, as they walk, too.
// And nothing of the barn's pokes through its walls.
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  const r = await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.min.js'), d = window.__dive, l = window.__ch3.parts.life, mine = new Set(l.meshes()), W = d.world, R = new THREE.Raycaster();
    const solid = []; const skin = (o) => o.isSkinnedMesh || o.isInstancedMesh || o.isPoints;
    const see = (o) => { if (mine.has(o)) return; if (o.isMesh && !skin(o) && o.geometry.attributes.position?.count > 11 && !o.material.transparent) solid.push(o); for (const c of o.children) see(c); };
    d.topside.group.updateMatrixWorld(true); see(d.scene); const S = solid.map((o) => { o.updateMatrixWorld(); o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); return [o, o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld)]; });
    const V = THREE.Vector3, p = new V(), q = new V(), hits = [];
    const gap = (x, y, z, nx, ny, nz) => { let best = 9; p.set(x, y, z); for (const [o, b] of S) { if (b.center.distanceTo(p) > b.radius + 0.3) continue; const side = o.material.side; o.material.side = THREE.DoubleSide; for (const s of [1, -1]) { q.set(nx * s, ny * s, nz * s); R.set(new V(x - q.x * 0.3, y - q.y * 0.3, z - q.z * 0.3), q); R.far = 0.6; hits.length = 0; R.intersectObject(o, false, hits); for (const t of hits) best = Math.min(best, Math.abs(t.distance - 0.3)); } o.material.side = side; } return best; };
    const by = {}, bad = [];
    for (const a of l.anchors) { if (a.on === 'prop' || a.loose) { by['(on another prop)'] = by['(on another prop)'] || [0, 0]; by['(on another prop)'][0]++; continue; } let g = gap(a.x, a.y, a.z, a.nx, a.ny, a.nz); if (g > 0.05 && a.on === 'wood' && a.ny > 0.9) g = Math.min(gap(a.x + 0.12, a.y, a.z, 0, 1, 0), gap(a.x - 0.12, a.y, a.z, 0, 1, 0));   /* (standing over a gap between two planks) */ const k = `${a.kind} (${a.on})`; const b = by[k] = by[k] || [0, 0]; b[0]++; b[1] = Math.max(b[1], +g.toFixed(3)); if (g > 0.05) bad.push([k, a.at, +a.x.toFixed(2), +a.y.toFixed(2), +a.z.toFixed(2), +g.toFixed(3)]); }
    // the crabs, on the move
    const P = d.P, crabs = l.kinds.crabs.list; let steps = 0, worst = 0, off = 0;
    const st = (n) => { for (let i = 0; i < n; i++) { P.air = 30; P.vel.set(0, 0, 0); d.step(1 / 30); } };
    for (const c of crabs.filter((_, i) => i % 2 === 0)) { const up = c.shore; for (let k = 0; k < 5; k++) { P.pos.set(c.x + (up ? 0 : 3), up ? -0.3 : Math.max(c.y + 1.4, -30), c.z + (up ? -9 : 0)); if (up) P.dived = true; P.yaw = Math.atan2(c.x - P.pos.x, c.z - P.pos.z); st(20); const g = gap(c.x, c.y, c.z, 0, 1, 0); steps++; worst = Math.max(worst, g); if (g > 0.05) off++; } }
    // the barn: nothing inside its walls' planks deeper than 3 cm, or through them
    const B = d.world.landmarks.wetBarn, G = l.dress.geometry.attributes.position; let poke = 0, seen = 0, eg = null; const T = 0.3;
    for (const c of l.chunks) if (/^barn/.test(c.name)) for (let i = c.v0; i < c.v1; i++) { const x = G.getX(i), y = G.getY(i), z = G.getZ(i); seen++; const inX = Math.min(x - B.x0, B.x1 - x), inZ = Math.min(z - B.z0, B.z1 - z), w = Math.min(inX, inZ); if (w > 0.03 && w < T - 0.03 && y > -6 && y < -1.9 && !(inX === w && x < B.x0 + T && z > -51.9 && z < -48.1 && y < -3.2)) { poke++; eg = eg || [x, y, z].map((v) => +v.toFixed(2)); } }
    return { n: l.anchors.length, by, bad: bad.length, eg: bad.slice(0, 14), steps, worst: +worst.toFixed(3), off, poke, seen, pokeAt: eg };
  });
  console.log(JSON.stringify(r.by)); if (r.bad) console.log(JSON.stringify(r.eg));
  L.check(`all ${r.n} things rest within 5 cm of a real face`, r.bad === 0, `${r.bad} off`);
  L.check('the crabs stay on the ground as they go', r.off === 0, `${r.steps} looks, worst ${r.worst} m`);
  L.check("nothing pokes into or through the Wet Barn's walls", r.poke === 0, `${r.seen} corners, ${r.poke} in the planks ${JSON.stringify(r.pokeAt)}`);
  L.summary(h);
};
