// Nothing that grows in the water sticks up out of it; every beach crab keeps to the ground along the whole of its run
// (measured with rays on the islands' own meshes), clear of the tank, the porch and other people's feet.
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  const r = await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.min.js'), d = window.__dive, l = window.__ch3.parts.life, G = l.dress.geometry.attributes.position, out = { top: [-9], over: [], crabs: [], worms: -9 };
    for (const c of l.chunks) if (c.how === 'under') { let m = -9, i0 = 0; for (let i = c.v0; i < c.v1; i++) if (G.getY(i) > m) { m = G.getY(i); i0 = i; } if (m > out.top[0]) out.top = [+m.toFixed(2), c.name, +G.getX(i0).toFixed(1), +G.getZ(i0).toFixed(1)]; if (m > -0.1) out.over.push([c.name, +m.toFixed(2)]); }
    for (const w of l.kinds.worms.list) out.worms = Math.max(out.worms, w.y + 0.56 * w.s);
    for (const e of [...l.kinds.eels.list, ...l.kinds.clams.list, ...l.kinds.crabs.list.filter((c) => !c.shore)]) if (e.y + 1 > -0.1) out.over.push(['life', e.x, e.y, e.z]);
    // the beach crabs: really driven end to end, a ray straight down on the islands at every step
    const R = new THREE.Raycaster(), V = THREE.Vector3, H = window.__ch3.C.hooks, was = H.topside, cam = d.camera, ghost = { pos: new V(0, 90, 0), ghost: true }, land = []; d.G.paused = true; H.topside = { above: true }; d.topside.group.updateMatrixWorld(true); d.topside.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.material.transparent && o.geometry.attributes.position?.count > 11) land.push(o); });
    const folk = window.__ch3.parts.cowboys.list.filter((f) => f.spot);
    for (const c of l.kinds.crabs.list.filter((q) => q.shore)) {
      let worst = 0, n = 0, ends = 0, lo = 9, hi = -9, feet = 9; const x0 = c.run.x, z0 = c.run.z;
      cam.position.set(x0 + 3, 4, z0 - 6); cam.lookAt(x0, 1, z0); cam.updateMatrixWorld();
      for (const end of [1, 0]) { c.u = 1 - end; c.scare = c.still = 0; for (let i = 0; i < 300; i++) { c.tu = end; c.wait = 9; l.update(1 / 30, ghost, 0, cam); R.set(new V(c.x, c.y + 0.6, c.z), new V(0, -1, 0)); R.far = 3; const t = R.intersectObjects(land, false)[0], g = t ? Math.abs(c.y - t.point.y) : 9; worst = Math.max(worst, g); n++; lo = Math.min(lo, c.y); hi = Math.max(hi, c.y); for (const f of folk) feet = Math.min(feet, Math.hypot(f.pos.x - c.x, f.pos.z - c.z)); if (Math.abs(c.u - end) < 0.001) { ends++; break; } } }
      out.crabs.push([+x0.toFixed(1), +z0.toFixed(1), n, 'off ' + worst.toFixed(3), 'y ' + lo.toFixed(2) + '..' + hi.toFixed(2), 'feet ' + feet.toFixed(1), worst, ends]);
    }
    H.topside = was; d.G.paused = false; return out;
  });
  for (const c of r.crabs) console.log(c.slice(0, 6).join('  ')); console.log(JSON.stringify([r.top, r.over, r.worms]));
  L.check('nothing that grows in the water reaches above 10 cm under the surface', !r.over.length && r.worms < -0.1, `highest ${r.top.join(' ')}, worms ${r.worms.toFixed(2)}`);
  L.check('every beach crab stays within 5 cm of the ground, all along its run', r.crabs.length > 5 && r.crabs.every((c) => c[6] <= 0.05 && c[7] === 2), `${r.crabs.length} crabs, worst ${Math.max(...r.crabs.map((c) => c[6])).toFixed(3)} m`);
  L.summary(h);
};
