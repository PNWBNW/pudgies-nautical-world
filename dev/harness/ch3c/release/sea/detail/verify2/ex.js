// Everything solid-looking on the map as triangles, and the lane's dressing and creatures, to data/scene.json (for float.js, see.js, lanes.js)
const L = require('../lib.js'), fs = require('fs');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  const r = await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.min.js'), d = window.__dive, l = window.__ch3.parts.life, C = window.__ch3.C, T = C.parts, mine = new Set(l.meshes());
    const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    d.scene.updateMatrixWorld(true); const V = new THREE.Vector3(), out = [], folk = new Set([d.penguin.root, ...T.cowboys.list.map((f) => f.mesh)]);
    (function go(o) { if (folk.has(o) || mine.has(o)) return;
      if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.material.transparent && o.geometry.attributes.position) { const P = o.geometry.attributes.position, X = o.geometry.index, N = X ? X.count : P.count, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { V.fromBufferAttribute(P, X ? X.getX(i) : i).applyMatrix4(o.matrixWorld); a[i * 3] = V.x; a[i * 3 + 1] = V.y; a[i * 3 + 2] = V.z; } out.push({ name: o.name || o.parent?.name, tris: N / 3, d: b64(a) }); }
      for (const c of o.children) go(c); })(d.scene);
    const G = l.dress.geometry, xyz = (p) => ({ x: p.x, y: p.y, z: p.z }), life = {};
    for (const k of Object.values(l.kinds)) life[k.name] = k.list.map((o) => ({ ...xyz(o), s: o.s, yaw: o.yaw, state: o.state, way: o.way, run: o.run && { ...o.run }, shore: o.shore }));
    return { base: out, pos: b64(G.attributes.position.array), idx: b64(l.IDX), idxT: l.IDX.constructor.name, chunks: l.chunks.map(({ name, how, from, n, v0, v1 }) => ({ name, how, from, n, v0, v1 })), anchors: l.anchors, life,
      course: C.L.derby.course.map(({ x, z }) => [x, z]), folk: T.cowboys.list.map((f) => ({ id: f.id, ...xyz(f.pos), h: f.h, vis: f.mesh.visible, spot: f.spot && xyz(f.spot) })), grapes: T.grapes.clusters.map(xyz), pieces: T.mend.pieces.map(xyz), gaps: T.mend.gaps.map(xyz), shells: C.world.shells.map((s) => xyz(s.home)), snails: C.L.snailSpots?.map(xyz), barn: C.L.wetBarn, pier: C.L.pier };
  });
  fs.writeFileSync(__dirname + '/data/scene.json', JSON.stringify(r)); console.log(r.idxT, r.base.length, r.base.map((b) => b.name + ':' + b.tris).join(' ').slice(0, 2500)); L.summary(h);
};
