// Where you and the riders are put at the line: does any part of a stallion (its skinned surface) or rider touch the lane rope, a buoy,
// the arch's posts, or the Wet Barn? Your grid slot, each rider's, and beside Ma Hattie after a lost race. Horizontal gaps, metres.
const V = require('../ch3c/part8/verify3/v3lib.js');
const TAG = process.env.TAG || 'x';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(async () => {
    const T3 = await import('./vendor/three.module.min.js'), w = window.__dive.world, c = window.__ch3, D = c.parts.derby, B = w.landmarks.derby.buoys, SOL = w.solids;
    const pil = SOL.masses.find((m) => m.name === 'pier pilings');
    window.__clip = (hh) => {
      const mesh = hh.s.mesh, pos = mesh.geometry.attributes.position, p = new T3.Vector3(), o = { rope: 9, buoy: 9, post: 9, barn: 9, reach: 0, half: 0 };
      hh.group.updateMatrixWorld(true); mesh.skeleton?.update?.();
      const seg = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t); };
      for (let i = 0; i < pos.count; i++) { mesh.getVertexPosition(i, p); p.applyMatrix4(mesh.matrixWorld);
        const f = (p.x - hh.pos.x) * Math.sin(hh.yaw) + (p.z - hh.pos.z) * Math.cos(hh.yaw), s = (p.x - hh.pos.x) * Math.cos(hh.yaw) - (p.z - hh.pos.z) * Math.sin(hh.yaw); o.reach = Math.max(o.reach, f); o.half = Math.max(o.half, Math.abs(s)); o.low = Math.min(o.low ?? 9, p.y - hh.pos.y);
        for (let k = 0; k < B.length; k++) { const bd = Math.hypot(p.x - B[k].x, p.z - B[k].z); if (bd > 20) continue; o.buoy = Math.min(o.buoy, bd - 0.46); o.rope = Math.min(o.rope, seg(p.x, p.z, B[k], B[(k + 2) % B.length]) - 0.05); }
        o.post = Math.min(o.post, pil.sdf(p.x, 0.2, p.z), pil.sdf(p.x, p.y, p.z)); for (const m of SOL.masses) if (/barn/.test(m.name)) o.barn = Math.min(o.barn, m.sdf(p.x, p.y, p.z)); }
      for (const k in o) o[k] = +o[k].toFixed(2); return o; };
  });
  const show = async (tag, at) => { const r = await page.evaluate((mine) => { const c = window.__ch3, D = c.parts.derby, o = {}; o.you = window.__clip(c.parts.ride.h); if (!mine) for (const r of D.riders) o[r.id] = window.__clip(r.h);
      const all = [c.parts.ride.h, ...D.riders.map((r) => r.h)]; let m = 99; for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) m = Math.min(m, Math.hypot(all[i].pos.x - all[j].pos.x, all[i].pos.z - all[j].pos.z)); o.nearestTwo = +m.toFixed(2); return o; }, false);
    console.log(tag, JSON.stringify(r)); for (const [id, o] of Object.entries(r)) if (typeof o === 'object') V.check(`${tag} ${id}: clear of rope, buoy, post, barn`, o.rope > 0.15 && o.buoy > 0.15 && o.post > 0.15 && o.barn > 0.1, JSON.stringify(o)); };
  await V.atLine(page, 1); await V.tapB(page);
  await page.evaluate(() => { for (let i = 0; i < 45; i++) window.__v3.tick(); });
  await show('grid'); await page.screenshot({ path: __dirname + `/shots/clip-grid-${TAG}.png` });
  // a lost race: called, the kind card read, back beside Ma Hattie
  await page.evaluate(() => { const V = window.__v3, D = window.__ch3.parts.derby; for (let i = 0; i < 120; i++) V.tick(); D.riders.forEach((r, i) => { r.prog = 1190 - i * 3; }); for (let i = 0; i < 32 * 30 && D.stateName === 'race'; i++) V.tick(); });
  console.log('state', JSON.stringify(await V.card(page)), (await V.dst(page)).place);
  const pg = await V.readCards(page, 40, true); console.log(JSON.stringify(pg));
  await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__v3.tick(); });
  console.log(JSON.stringify(await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride; const f = c.parts.cowboys.folk.hattie, P = window.__dive.P; return { word: c.C.act.word, st: D.stateName, P: [P.pos.x, P.pos.y, P.pos.z].map((k) => +k.toFixed(2)), at: [f.at.x, f.at.y, f.at.z].map((k) => +k.toFixed(2)), on: f.on, shown: f.shown, d: +Math.hypot(R.h.pos.x - D.lineSpot.x, R.h.pos.z - D.lineSpot.z).toFixed(2), hattieFloor: +window.__dive.world.floorDepth(D.lineSpot.x, D.lineSpot.z).toFixed(2) }; })));
  await show('beside'); await page.screenshot({ path: __dirname + `/shots/clip-beside-${TAG}.png` });
  V.summary(h);
};
