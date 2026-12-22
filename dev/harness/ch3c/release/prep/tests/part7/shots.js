// Screenshots of mending day at DPR 1 (844x390 unless --mobile): the corral with everyone, a piece carried with PLANT
// on BUBBLE, half mended, the kelp and the strand, Sunny with the frayed gate, the supper card, the corral whole after.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), sfx = mobile ? '-m' : '';
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const shot = (n) => page.screenshot({ path: __dirname + '/shots/' + n + sfx + '.png', scale: 'css' });
  const cr = await page.evaluate(() => window.__dive.world.landmarks.corrals[2]);
  // from the surface, looking down at the ring and everyone working
  await L.put(page, cr.x, -2.2, cr.z + 16, Math.PI, -0.3, 60);
  await L.run(page, 1); await shot('m1-corral-top');
  await L.put(page, cr.x + 14, -2.6, cr.z + 4, -1.6, -0.25, 60);
  await L.run(page, 0.5); await shot('m2-corral-under');
  // a piece in your flipper, by a glowing spot
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.pickNow(0); });
  const g = await page.evaluate(() => { const m = window.__ch3.parts.mend, g = m.gaps[0]; return { x: g.x, y: g.y, z: g.z, a: g.a }; });
  const cr3 = cr;
  const ox = g.x + Math.cos(g.a) * 4.5, oz = g.z + Math.sin(g.a) * 4.5;
  await L.put(page, ox, g.y + 2.6, oz, Math.atan2(g.x - ox, g.z - oz), -0.35, 60);
  await L.run(page, 0.3); await shot('m3-carry-plant');
  console.log(JSON.stringify(await L.mst(page)));
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.plantNow(0); m.pickNow(1); m.plantNow(1); window.__ch3.parts.story.hide(); });
  await L.run(page, 1);
  await L.put(page, cr.x - 15, -1.8, cr.z - 2, 1.57, -0.3, 60);
  await L.run(page, 0.3); await shot('m4-half-mended');
  // the '?' goal on mending day
  await page.evaluate(() => document.getElementById('quest').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await page.waitForTimeout(400); await shot('m5-goal');
  await page.evaluate(() => window.__ch3.parts.story.hide());
  // the kelp and the strand by Saddle Key
  const k = await page.evaluate(() => { const m = window.__ch3.parts.mend, s = m.strandAt, K = window.__dive.world.landmarks.saddleKey, dx = s.x - K.x, dz = s.z - K.z, n = Math.hypot(dx, dz); return { x: s.x + dx / n * 8, z: s.z + dz / n * 8, yaw: Math.atan2(-dx, -dz) }; });
  await L.put(page, k.x, -2.0, k.z, k.yaw, -0.1, 60);
  await L.run(page, 0.3); await shot('m6-kelp');
  // Sunny at the frayed gate, with the strand
  await page.evaluate(() => window.__ch3.parts.mend.strandNow());
  const s = await page.evaluate(() => { const w = window.__ch3.parts.cowboys.where('sunny'); return { x: w.x, y: w.y, z: w.z }; });
  await L.put(page, s.x + 2, -2.4, s.z - 9, Math.atan2(-2, 9), -0.15, 30);
  await L.run(page, 0.2); await shot('m7-sunny-gate');
  // finish: the supper card
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.giveNow(); for (let i = 2; i < 5; i++) { m.pickNow(i); m.plantNow(); } });
  await L.run(page, 2.5);
  await page.waitForTimeout(300); await shot('m8-supper');
  await page.evaluate(() => window.__ch3.parts.story.next());
  await page.waitForTimeout(300); await shot('m9-supper-hattie');
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await L.put(page, cr.x, -2.2, cr.z + 16, Math.PI, -0.3, 60);
  await L.run(page, 1); await shot('m10-mended');
  L.summary(h);
};
