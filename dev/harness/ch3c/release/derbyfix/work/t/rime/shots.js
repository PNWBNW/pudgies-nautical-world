// Screenshots of the Rime Coast at 844x390. ONLY=name,name limits which.
const fs = require('fs');
module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/rime/';
  await page.setViewportSize({ width: 844, height: 390 });
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 60000 }); await page.waitForTimeout(1500);
  await page.click('#start'); await page.waitForTimeout(800);
  await page.evaluate(() => { window.__dive.setOutfit('scuba'); document.getElementById('story').classList.add('hidden'); });
  const L = await page.evaluate(() => JSON.parse(JSON.stringify(window.__dive.world.landmarks)));
  fs.writeFileSync(S + 'landmarks.json', JSON.stringify(L, null, 1));
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const shot = async (name, x, y, z, yaw, pitch = 0, steps = 90) => {
    if (only && !only.includes(name)) return;
    const r = await page.evaluate(([x, y, z, yaw, pitch, steps]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false;
      for (let i = 0; i < steps; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); }
      document.getElementById('story').classList.add('hidden');
      return { d: Math.round(-P.pos.y * 10) / 10, cam: d.camera.position.toArray().map((v) => Math.round(v * 10) / 10), solid: Math.round(d.world.solidDist(P.pos) * 10) / 10 }; }, [x, y, z, yaw, pitch, steps]);
    await page.waitForTimeout(400);
    await page.screenshot({ path: S + 's-' + name + '.png' });
    console.log(name, JSON.stringify(r));
  };
  const V = JSON.parse(process.env.VIEWS || 'null');
  if (V) { for (const v of V) await shot(...v); return; }
  const sp = L.spawn, cb = L.crownBerg, wp = L.warningPost, ice = L.seaIce, te = L.trenchEnd, pg = L.pupsPlayground;
  await shot('spawn', sp.x, sp.y, sp.z, sp.yaw);
  await shot('flats', -40, -5, -120, 0.6, -0.15);
  await shot('lip', 30, -16, -18, 0, -0.45);
  await shot('trench-mid', 40, -52, 6, 1.57, -0.05);
  const hole = ice.holes[2] || ice.holes[0];
  await shot('under-ice', hole.x - 6, -9, hole.z - 6, 0.78, 1.1);
  await shot('crown-below', cb.x, -36, cb.z - 26, 0, 0.75);
  await shot('crown-surface', cb.x, -0.6, cb.z - 45, 0, 0.05);
  await shot('post', wp.x, -7, wp.z - 24, 0, -0.1);
  await shot('end100', te.x - 12, -97, te.z, 1.57, -0.1);
  await shot('edge', -195, -8, 40, -1.57, 0);
  await shot('playground', pg.x + 20, -40, pg.z - 10, -1.2, -0.1);
};
