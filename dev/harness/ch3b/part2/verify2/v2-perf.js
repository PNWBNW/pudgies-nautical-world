// Waterville triangles and draw calls: a 40 m grid over the whole lagoon (surface and 2 m down, 4 headings, level and
// looking down) plus every landmark, after fish have had time to spawn round each spot. Worst view must be < 600k / 260.
const V = require('./vlib.js');
const mob = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  await V.installCounter(page);
  if (!mob || process.env.LAND) await page.setViewportSize({ width: 844, height: 390 });   // (LAND=1 --mobile: a phone held sideways, DPR 3)
  await V.load(page, h, V.REAL.save, 'waterville');
  console.log('title', JSON.stringify(await V.perFrame(page)));
  await V.dive(page, 'scuba');
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const at = async (label, x, y, z, pitches = [0, -0.5]) => {
    let wt = 0, wc = 0;
    await page.evaluate(([x, y, z]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 80; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 250; d.step(1 / 15); } }, [x, y, z]);
    for (const pitch of pitches) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; for (let i = 0; i < 25; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
      const r = await V.perFrame(page);
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    return [wt, wc];
  };
  const grid = [];
  for (let x = -160; x <= 160; x += 40) for (let z = -160; z <= 160; z += 40) {
    const s = await at(`grid ${x},${z} surface`, x, -0.4, z, [0.1, -0.5]);
    const u = await at(`grid ${x},${z} -2`, x, -2, z, [0, -0.5]);
    grid.push([x, z, s[0], s[1], u[0], u[1]]);
  }
  grid.sort((a, b) => Math.max(b[2], b[4]) - Math.max(a[2], a[4]));
  console.log('top grid spots', JSON.stringify(grid.slice(0, 6)));
  const L = await page.evaluate(() => window.__dive.world.landmarks);
  const spots = [['marlow S shore', L.marlow.x, -1, L.marlow.z - 22], ['marlow surface', L.marlow.x - 25, -0.4, L.marlow.z], ['barn inside', L.wetBarn.x, -4, L.wetBarn.z], ['barn door', L.wetBarn.door.x - 3, -4, L.wetBarn.door.z],
    ['pocket', L.wetBarn.x, -2.3, L.wetBarn.z], ['pier', L.pier.x, -1, L.pier.z - 4], ['saddle', L.saddleKey.x + 10, -1, L.saddleKey.z], ['dip floor', L.blueDip.x, -22, L.blueDip.z], ['dip rim', L.blueDip.x - 22, -4, L.blueDip.z]];
  for (const c of L.corrals) spots.push(['corral ' + c.id, c.x, -2.5, c.z], ['corral ' + c.id + ' inside', c.x, c.y + 1.5, c.z]);
  for (const w of L.weeds) spots.push(['weed ' + w.id, w.x, -2, w.z]);
  for (const f of L.flats) spots.push(['flat ' + f.id, f.x, -1.5, f.z]);
  for (const s of L.snailSpots) spots.push(['snail ' + s.id, s.x, Math.min(-0.6, s.y + 1.5), s.z]);
  for (const [lab, x, y, z] of spots) { const r = await at(lab, x, y, z); console.log(lab.padEnd(20), r[0], r[1]); }
  // where the most fish gather: spawn a crowd near corral 1 to stress the busiest view
  const crowd = await page.evaluate(() => { const d = window.__dive, c = d.world.landmarks.corrals[0]; let n = 0; for (const sp of d.SPECIES) for (let k = 0; k < 3; k++) { try { d.fish.spawnAt(sp.id, c.x + (k - 1) * 3, 2.5, c.z + 4); n++; } catch (_) {} } return n; });
  const cr = await at('corral 1 + 27 extra fish', L.corrals[0].x, -2.5, L.corrals[0].z - 8);
  console.log('crowd', crowd, cr);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt);
  V.check(`busiest Waterville view under 600k triangles (${WT} @ ${wtAt})`, WT < 600000);
  V.check(`busiest Waterville view under 260 draw calls (${WC} @ ${wcAt})`, WC < 260);
  V.summary(h, 'v2-perf' + (mob ? ' mobile' : ''));
};
