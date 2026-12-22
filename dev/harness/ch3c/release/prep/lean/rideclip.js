// Exit criterion 3: the rider in the saddle, on the real js/stallion.js, base against now. Every rider vertex against the
// stallion's skinned triangles (parity), every stallion vertex against the egg (and how deep), 8 stallion poses x 8
// moments; you in both outfits with the hat, and the three folk who ride. And the flippers still hold the reins.
// bash slim/run.sh ch3c/release/slim/lean/rideclip.js [--mobile]
const S = require('./studio.js');
const poses = { calm: {}, happy: { mood: 'happy' }, tired: { mood: 'tired', state: { tired: 1 } }, gallop: { state: { speed: 1 } }, turnR: { state: { speed: 1, turn: 1 } }, bolt: { state: { spooked: true, speed: 1 } }, breach: { tell: 'breach', state: { alert: 0.6 } }, dive: { tell: 'dive', state: { alert: 0.6 } } };
module.exports = async (page, h) => {
  await S.open(page, h); await page.evaluate(require('./fitlib.js'));
  await page.evaluate(() => {
    const T = S.THREE, a = new T.Vector3();
    // (inside: an odd count of triangles crossed, along three skew lines that must agree)
    const parity = (P, I) => (x, y, z, dy, dz) => { let c = 0; for (let t = 0; t < I.length; t += 3) { const i0 = I[t] * 3, i1 = I[t + 1] * 3, i2 = I[t + 2] * 3; const ay = P[i0 + 1] - dy * (P[i0] - x) - y, az = P[i0 + 2] - dz * (P[i0] - x) - z, by = P[i1 + 1] - dy * (P[i1] - x) - y, bz = P[i1 + 2] - dz * (P[i1] - x) - z, cy = P[i2 + 1] - dy * (P[i2] - x) - y, cz = P[i2 + 2] - dz * (P[i2] - x) - z; const d0 = ay * bz - az * by, d1 = by * cz - bz * cy, d2 = cy * az - cz * ay; if (!((d0 > 0 && d1 > 0 && d2 > 0) || (d0 < 0 && d1 < 0 && d2 < 0))) continue; const A = d0 + d1 + d2, hx = (P[i2] * d0 + P[i0] * d1 + P[i1] * d2) / A; if (hx > x) c++; } return c & 1; };
    const inside = (f, v) => f(v.x, v.y, v.z, 0.013, 0.007) && f(v.x, v.y, v.z, -0.31, 0.17) && f(v.x, v.y, v.z, 0.21, -0.29);
    window.R = (mod, who, pose, outfit, sink = 0) => {
      const st = S.createStallion({ coat: 'pearl', saddled: true, seed: 3 }), K = F.skin(mod), g = st.group; let pg = null, egg, parts = [];
      if (pose.mood) st.setMood(pose.mood); if (pose.tell) st.setTell(pose.tell); if (pose.lookAt) st.lookAt(new T.Vector3(...pose.lookAt));
      if (who === 'you') { pg = S.M[mod].PG.createPenguin(); pg.setOutfit(outfit); pg.setHat(true); pg.root.rotation.set(-Math.PI / 2, 0, 0); pg.root.position.set(0, S.M[mod].PG.RIDE_SEAT - sink, -0.03); st.seatAnchor.add(pg.root); egg = pg.body.children.find((o) => o.userData.eggRatio); pg.root.traverse((o) => { if (o.isMesh) parts.push(o); }); }
      else { const f = S.folkOf(mod).folk[who], q = f.poses.sit, m = new T.Mesh(q.geo, f.mesh.material), s = new T.Mesh(q.near, f.near.material); s.matrixAutoUpdate = false; s.matrix.copy(q.M); m.scale.copy(f.mesh.scale); m.add(s); m.position.set(0, -sink, -0.03); st.seatAnchor.add(m); egg = s; parts = [m, s]; }
      const vis = (o) => { for (let q = o; q && q !== st.group; q = q.parent) if (!q.visible) return false; return true; };
      let worst = 0, sum = 0, eggN = 0, deep = 0, hand = 0, stallionInEgg = 0; const M = 8;
      for (let k = 0; k < M; k++) {
        for (let i = 0; i < 14; i++) { st.update(1 / 60, pose.state || {}); if (pg) pg.update(1 / 60, { ride: 1, speed: 4 }); }
        g.updateMatrixWorld(true); st.mesh.skeleton.update();
        const pp = st.mesh.geometry.attributes.position, P = new Float32Array(pp.count * 3); for (let i = 0; i < pp.count; i++) { st.mesh.getVertexPosition(i, a).applyMatrix4(st.mesh.matrixWorld); a.toArray(P, i * 3); }
        const dr = st.mesh.geometry.drawRange, I = st.mesh.geometry.index.array.slice(dr.start, Math.min(st.mesh.geometry.index.count, dr.start + dr.count)), f = parity(P, I), box = new T.Box3().setFromArray(P);
        let n = 0; for (const o of parts) { if (!vis(o) || o.material.transparent) continue; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { a.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); if (box.containsPoint(a) && inside(f, a)) n++; } }
        worst = Math.max(worst, n); sum += n;
        const inv = egg.matrixWorld.clone().invert(), sc = egg.matrixWorld.getMaxScaleOnAxis(); let e = 0; for (let i = 0; i < pp.count; i++) { a.fromArray(P, i * 3).applyMatrix4(inv); if (Math.abs(a.x) < 0.6 && Math.abs(a.y) < 0.6 && a.z > -0.9 && a.z < 0.8) { const d = F.dist(K, a) * sc; if (d < 0) { e++; deep = Math.max(deep, -d); } } } stallionInEgg = Math.max(stallionInEgg, e);
        if (pg) { // the rein's end, in the seat's own axes, to the nearest of the flippers
          for (const s of [-1, 1]) { const hp = new T.Vector3(0.47 * s, 0.78 - 0.035, 0.44 + 0.03); st.seatAnchor.localToWorld(hp); let bd = 9; for (const o of parts) { if (Math.abs(o.parent.position.x) < 0.3 || o.parent.position.z < 0) continue; const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) bd = Math.min(bd, a.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).distanceTo(hp)); } hand = Math.max(hand, bd); }
        }
      }
      st.dispose(); return { worst, avg: +(sum / M).toFixed(1), stallionInEgg, deep: +(deep * 100).toFixed(1), hand: +(hand * 100).toFixed(1) };
    };
  });
  // (the measure sees an overlap when there is one: the rider let down 8 cm)
  for (const who of ['you', 'sunny']) { const c = await page.evaluate((w) => R('now', w, {}, 'snorkel', 0.08), who); S.check(`control: ${who} sunk 8 cm is seen`, c.worst > 0 && c.stallionInEgg > 0 && c.deep > 1, JSON.stringify(c)); }
  for (const [who, outfit] of (process.env.WHO ? process.env.WHO.split(',').map((w) => [w]) : [['you', 'snorkel'], ['you', 'scuba'], ['sunny'], ['rosa'], ['abe']])) for (const [pn, pose] of Object.entries(poses)) {
    const [b, n] = await page.evaluate(([w, p, o]) => [R('base', w, p, o), R('now', w, p, o)], [who, pose, outfit]);
    S.check(`${who}${outfit ? '/' + outfit : ''} ${pn}`, n.worst <= b.worst && n.avg <= b.avg && n.stallionInEgg <= b.stallionInEgg && n.deep <= b.deep + 0.1 && (who !== 'you' || n.hand <= b.hand + 0.5), `rider in stallion ${b.worst}/${b.avg} -> ${n.worst}/${n.avg}, stallion in the egg ${b.stallionInEgg} (${b.deep} cm) -> ${n.stallionInEgg} (${n.deep} cm)${who === 'you' ? `, flipper to rein ${b.hand} -> ${n.hand} cm` : ''}`);
  }
  S.summary();
};
