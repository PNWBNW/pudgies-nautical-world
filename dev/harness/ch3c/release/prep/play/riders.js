// After a reload: where Sunny, Rosa and Abe really are against the waterline, all round their loops, with nobody near; then with a
// snorkeller swimming up at the top (do they come up, can they be talked to); pictures from above, and from under the water.
const path = require('path'), S = '/tmp/claude-0/s/926375762468/scratchpad/';
const L = require(S + 'ch3c/part4/lib.js'); const OUT = __dirname + '/shots/riders-';
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'); await page.setViewportSize(mob ? { width: 844, height: 390 } : { width: 1280, height: 720 });
  await L.gotoWV(page, h, L.seedStep('care', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page);
  await L.run(page, 2); await page.reload(); await page.waitForFunction(() => window.__dive && window.__dive.G, null, { timeout: 90000 }); await page.waitForTimeout(500); await L.dive(page); await L.run(page, 3);
  const r = await page.evaluate(() => {
    const d = window.__dive, cb = window.__ch3.parts.cowboys, P = d.P, B = cb.B, w = d.world, out = {};
    out.probe = B.sit.probe; const hold = [P.pos.x, P.pos.y, P.pos.z];
    const st = {}; for (const id of ['sunny', 'rosa', 'abe']) st[id] = { seat: [9, -9], mid: [9, -9], hat: [9, -9], underAll: 0, n: 0, mountFloor: 9, real: 0, mountVis: 0 };
    for (let i = 0; i < 30 * 70; i++) { P.pos.set(...hold); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); if (i % 6) continue;
      for (const id in st) { const f = cb.folk[id], s = st[id], wy = d.world.surfaceAt ? 0 : 0; const mid = f.pos.y + (B.sit.probe.top + B.sit.probe.under) * 0.5 * f.h;
        if (i % 60 === 0 || !f.bb) { f.mesh.updateMatrixWorld(true); f.mesh.geometry.computeBoundingBox(); const bb = f.mesh.geometry.boundingBox; f.bb = bb; }
        const hat = f.pos.y + f.bb.max.y * f.mesh.scale.y; const up = (a, v) => { a[0] = Math.min(a[0], v); a[1] = Math.max(a[1], v); };
        up(s.seat, f.pos.y); up(s.mid, mid); up(s.hat, hat); s.n++; if (hat < 0) s.underAll++; if (f.rider.real) s.real++; if (f.rider.mount.visible) s.mountVis++;
        const m = f.rider.mount; m.geometry.boundingBox || m.geometry.computeBoundingBox(); s.mountFloor = Math.min(s.mountFloor, m.position.y + m.geometry.boundingBox.min.y * m.scale.y + w.floorDepth(m.position.x, m.position.z)); } }
    for (const id in st) for (const k of ['seat', 'mid', 'hat']) st[id][k] = st[id][k].map((v) => +v.toFixed(2)); out.st = st; return out;
  });
  console.log(JSON.stringify(r.probe)); for (const id in r.st) console.log(id, JSON.stringify(r.st[id]));
  for (const id of ['sunny', 'rosa', 'abe']) {
    for (const [nm, dy, dist, top] of [['below', -1.6, 6, 0], ['top', -0.35, 6, 1], ['near', -0.35, 3.5, 1]]) {
      const q = await page.evaluate(([id, dy, dist, top]) => { const d = window.__dive, f = window.__ch3.parts.cowboys.folk[id], P = d.P; let res;
        const place = () => { const a = f.yaw + 1.5; P.pos.set(f.pos.x + Math.sin(a) * dist, dy, f.pos.z + Math.cos(a) * dist); P.yaw = a + Math.PI; P.pitch = top ? 0.3 : 0.05; P.vel.set(0, 0, 0); P.air = 30; };
        place(); for (let i = 0; i < 100; i++) { if (i < 60) place(); else { P.vel.set(0, 0, 0); P.yaw = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z); } d.step(1 / 30); }
        const B = window.__ch3.parts.cowboys.B; res = { surfaced: P.surfaced, u: +f.rider.u.toFixed(2), mid: +(f.pos.y + (B.sit.probe.top + B.sit.probe.under) * 0.5 * f.h).toFixed(2), talk: f.row.near(P), word: window.__ch3.C.act.word, y: +P.pos.y.toFixed(2) }; return res; }, [id, dy, dist, top]);
      console.log(id, nm, JSON.stringify(q)); await page.screenshot({ path: OUT + id + '-' + nm + (mob ? '-m' : '') + '.png' });
    }
  }
};
