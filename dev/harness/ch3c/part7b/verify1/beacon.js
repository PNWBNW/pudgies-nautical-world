// verify1 (exit 6, extra): how far off the beacon over corral #3 shows on screen, at the top, facing it (0.25 rad off the
// middle so the diver isn't in front): pixels that change with the guide on vs off. From the barn door, the spawn, and
// points 60..150 m away. Also: shown only on mending day, gone once five pieces are set.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const G = await page.evaluate(() => { const c = window.__ch3, cr = c.C.L.corrals.find((k) => k.id === 3); c.parts.story.hide?.(); return { cr: { x: cr.x, z: cr.z }, door: c.C.L.wetBarn.door, spawn: [-98, -130] }; });
  const spots = [['barn door top', G.door.x - 4, G.door.z - 6], ['spawn', -98, -130], ['door A', G.door.x - 3, G.door.z], ['door B', G.door.x - 6, G.door.z - 3], ['door C', G.door.x - 8, G.door.z - 8], ['door D', G.door.x - 2, G.door.z - 4]];
  for (const D of [60, 90, 107, 125, 150]) spots.push([`${D} m west`, G.cr.x - D * 0.97, G.cr.z - D * 0.24]);
  for (const D of [60, 107]) spots.push([`${D} m north`, G.cr.x - D * 0.2, G.cr.z + D * 0.98]);
  const rows = [];
  for (const [name, x, z] of spots) {
    await page.evaluate(([x, z, tx, tz]) => { const d = window.__dive, P = d.P, B = window.__b; B.bot = true; B.thr = 0; const yw = () => Math.atan2(tx - P.pos.x, tz - P.pos.z) + 0.25; for (let i = 0; i < 8; i++) { P.pos.set(x, -2.5, z); P.vel.set(0, 0, 0); P.air = 30; P.yaw = yw(); P.pitch = 0; B.tick(); } B.thr = 0.5; for (let i = 0; i < 120 && !P.surfaced; i++) { P.air = 30; P.yaw = yw(); P.pitch = 0.9; B.tick(); } B.thr = 0; for (let i = 0; i < 60; i++) { P.air = 30; P.yaw = yw(); P.pitch = 0; B.tick(); } B.bot = false; }, [x, z, G.cr.x, G.cr.z]);
    await L.freeze(page);
    const on = await L.canvasShot(page);
    await page.evaluate(() => { const m = window.__ch3.parts.mend.meshes; window.__gv = [m.floats.visible, m.lamps.visible, m.beacon.visible]; m.beacon.visible = false; });
    const off = await L.canvasShot(page);
    await page.evaluate(() => { const m = window.__ch3.parts.mend.meshes; [m.floats.visible, m.lamps.visible, m.beacon.visible] = window.__gv; });
    await L.redraw(page);
    require('fs').writeFileSync(`${__dirname}/shots/beacon-${name.replace(/ /g, '_')}${mobile ? '-m' : ''}.png`, on);
    await L.thaw(page);
    const dd = await L.diff(page, on, off, 12);
    const camY = await page.evaluate(() => [+window.__dive.camera.position.y.toFixed(2), !!window.__dive.P.surfaced, +window.__dive.P.pos.y.toFixed(2)]);
    const dist = Math.hypot(G.cr.x - x, G.cr.z - z);
    rows.push({ name, dist: +dist.toFixed(0), px: dd.n, camY });
    console.log(JSON.stringify({ name, dist: +dist.toFixed(0), px: dd.n, mean: dd.a, camY }));
  }
  L.check(`beacon shows from the barn door top (${rows[0].px} px)`, rows[0].px >= 80);
  L.check(`beacon shows from 107 m (${rows.find((r) => r.name === '107 m west').px} px)`, rows.find((r) => r.name === '107 m west').px >= 30);
  console.log('NOTE spawn: ' + JSON.stringify(rows[1]));
  L.summary(h);
};
