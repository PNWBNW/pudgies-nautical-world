// The 'wv-meet-hattie' frame over 40 s of the riders' loops: which folk are partly in view (skin drawn, the rest culled)?
const L = require('../../../part6/lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedStep('arrive')); await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => { const d = window.__dive, P = d.P, F = window.__ch3.parts.cowboys.folk, f = F.hattie, T = P.pos.constructor; d.input.state.enabled = false; d.ink.render = () => {};
    const x = f.pos.x + 3, y = Math.min(-0.3, f.pos.y), z = f.pos.z + 3, cam = d.camera, tally = {}, v = new T(); let lo = 1e9, hi = 0; const seen = {};
    const planes = () => { cam.updateMatrixWorld(); const m = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements; const o = []; for (const [i, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const n = new T(m[3] + s * m[i], m[7] + s * m[4 + i], m[11] + s * m[8 + i]), w = m[15] + s * m[12 + i], k = n.length(); o.push([n.divideScalar(k), w / k]); } return o; };
    const inView = (mesh, pl) => { const s = mesh.geometry.boundingSphere, c = v.copy(s.center).applyMatrix4(mesh.matrixWorld), rr = s.radius * mesh.matrixWorld.getMaxScaleOnAxis(); return pl.every(([n, w]) => n.dot(c) + w >= -rr); };
    for (let i = 0; i < 1200; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.PI * 1.25; P.pitch = 0; P.air = 250; d.step(1 / 30); if (i < 60 || i % 5) continue; window.__dive.scene?.updateMatrixWorld?.(); const pl = planes(); let tri = 0; const who = [];
      for (const g of Object.values(F)) { if (!g.mesh.visible) continue; g.mesh.updateMatrixWorld(true); const sk = g.far.visible ? g.far : g.near, a = inView(g.mesh, pl), b = inView(sk, pl); if (a) tri += g.mesh.geometry.attributes.position.count / 3; if (b) tri += sk.geometry.index.count / 3; if (a || b) who.push(g.id + (a && b ? '' : b ? '(skin only)' : '(gear only)')); }
      const k = who.join(' '); (seen[k] ??= [0, tri])[0]++; } return seen; });
  for (const k in r) console.log(r[k][0], 'frames', Math.round(r[k][1]), 'tris:', k);
};
