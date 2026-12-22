// Addendum 12: Hollis, Pip, Tumble and Ma Hattie seen from 1 to 2 m deep, from every side a player comes from: water
// under their feet in each. Also the snails up close. Screenshots at DPR 1 into shots/.
const L = require('../part8/lib.js');
const fs = require('fs');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('graze', { talked: ['hello', 'hattie', 'dusty', 'hollis'], seenOpening: true }));
  await L.dive(page, 'snorkel');
  await page.evaluate(() => { const h = document.getElementById('hud'); });
  const shot = async (name) => { await page.screenshot({ path: __dirname + '/shots/' + name + '.png' }); };
  // under the feet: from the folk's feet to the sand, and the clear water under (sampled straight down from the feet)
  const feet = (id) => page.evaluate((id) => {
    const cb = window.__ch3.parts.cowboys, f = cb.folk[id], w = window.__dive.world;
    // the lowest point of their body as drawn now (every vertex of the near skin and its parts, in the world)
    const V = window.__dive.P.pos.constructor, v = new V(); let sole = 1e9;
    f.mesh.updateMatrixWorld(true);
    f.mesh.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.position || (f.far && (o === f.far || o.parent === f.far))) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); if (v.y < sole) sole = v.y; } });
    return { id, x: +f.pos.x.toFixed(2), y: +f.pos.y.toFixed(2), z: +f.pos.z.toFixed(2), sole: +sole.toFixed(2), floor: +(-w.floorDepth(f.pos.x, f.pos.z)).toFixed(2), gap: +(sole + w.floorDepth(f.pos.x, f.pos.z)).toFixed(2), u: f.u ?? 1 };
  }, id);
  const at = (id) => page.evaluate((id) => { const f = window.__ch3.parts.cowboys.SPOTS[id]; return { x: f.x, z: f.z }; }, id);
  const H = await at('hollis'), Hat = await at('hattie');
  const sides = [['s', 0, -1], ['e', 1, 0], ['w', -1, 0], ['n', 0, 1], ['sw', -0.7, -0.7], ['se', 0.7, -0.7]];
  const rows = [];
  for (const [nm, dx, dz] of sides) {
    // 7 m off, 1.5 m deep, facing them (the kids come up when you are near the top: they are at 8 m)
    const R = 7, x = H.x - 2 + dx * R, z = H.z + dz * R, yaw = Math.atan2(H.x - 2 - x, H.z - z);
    await L.put(page, x, -1.5, z, yaw, 0.05, 90);
    const f = [await feet('hollis'), await feet('pip'), await feet('tumble')];
    rows.push({ side: nm, f });
    await shot('folk-' + nm);
  }
  // kids up: near the top close by (rise), from the south-west at 0.4 m
  await L.put(page, H.x - 7, -0.35, H.z - 5, Math.atan2(5, 5), 0, 120);
  rows.push({ side: 'top', f: [await feet('hollis'), await feet('pip'), await feet('tumble')] });
  await shot('folk-top');
  for (const [nm, dx, dz] of sides.slice(0, 4)) {
    const R = 7, x = Hat.x + dx * R, z = Hat.z + dz * R, yaw = Math.atan2(Hat.x - x, Hat.z - z);
    await L.put(page, x, -1.5, z, yaw, 0.05, 90);
    rows.push({ side: 'hattie-' + nm, f: [await feet('hattie')] });
    await shot('hattie-' + nm);
  }
  for (const r of rows) console.log(r.side, JSON.stringify(r.f));
  const minGap = Math.min(...rows.flatMap((r) => r.f.map((x) => x.gap)));
  L.check('at least 1.5 m of water under every treading penguin\'s feet', minGap >= 1.5, 'min gap ' + minGap);
  // the snails, close: each from 1.2 m off its face
  const sp = await page.evaluate(() => window.__ch3.parts.snails.spots.map((s) => ({ id: s.id, x: s.x, y: s.y, z: s.z, ux: s.up.x, uy: s.up.y, uz: s.up.z })));
  for (const s of sp) {
    const off = s.id === 's8' ? 2.6 : 1.1;
    let x = s.x + s.ux * off, y = s.y + s.uy * off + 0.25, z = s.z + s.uz * off;
    if (Math.abs(s.uy) > 0.8) { x = s.x + off; z = s.z + off * 0.4; y = s.y + 0.6; }
    y = Math.min(y, -0.4);
    await L.put(page, x, y, z, Math.atan2(s.x - x, s.z - z), Math.atan2(y - s.y, Math.hypot(s.x - x, s.z - z)) * 0.6, 40);
    await shot('snail-' + s.id);
  }
  L.summary(h);
};
