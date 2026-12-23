// verify1/shots.js: stills to judge the look (844x390, or --mobile)
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const sfx = mobile ? '-m' : '';
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const G = await page.evaluate(() => { const m = window.__ch3.parts.mend, c = window.__ch3.C.L; return { cr: c.corrals.find((k) => k.id === 3), kelp: m.strandAt, gate: m.gate, pieces: m.pieces, gaps: m.gaps }; });
  const look = async (name, x, y, z, tx, ty, tz, extra) => {
    await page.evaluate(([x, y, z, tx, ty, tz]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; const yaw = Math.atan2(tx - x, tz - z), pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } }, [x, y, z, tx, ty, tz]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${__dirname}/shots/${name}${sfx}.png` });
  };
  const { cr } = G;
  await look('v1-corral-under', cr.x - 14, -2.6, cr.z + 2, cr.x, -4.5, cr.z);
  const p0 = G.pieces[2];
  await look('v2-piece-sand', p0.x - 3.5, -3.4, p0.z + 0.5, p0.x, p0.y, p0.z);
  await page.evaluate(() => window.__ch3.parts.mend.pickNow(2));
  const g = G.gaps[2];
  await look('v3-carry-to-glow', g.x - 5, -2.5, g.z, g.x, g.y + 0.5, g.z);
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.plantNow(2); window.__ch3.parts.story.hide(); m.pickNow(); m.plantNow(); window.__ch3.parts.story.hide(); });
  await look('v4-two-set', cr.x - 12, -2.5, cr.z, cr.x, -4.5, cr.z);
  await page.evaluate(() => { const B = window.__b; for (let i = 0; i < 30; i++) window.__dive.step(1/30); });
  await page.screenshot({ path: `${__dirname}/shots/v4b-toast${sfx}.png` });
  await look('v5-gate-frayed', G.gate.a.x + 2, -2.5, G.gate.a.z - 8, G.gate.a.x + 2, -3, G.gate.a.z);
  await look('v6-kelp', G.kelp.x - 6, -1.5, G.kelp.z - 4, G.kelp.x, -2, G.kelp.z);
  await page.evaluate(() => window.__ch3.parts.mend.strandNow());
  await look('v7-strand-carry', G.kelp.x - 6, -1.2, G.kelp.z - 8, G.kelp.x - 6, -1.2, G.kelp.z);
  await page.evaluate(() => { const B = window.__b; window.__ch3.parts.story.hide(); });
  // goal card
  await page.evaluate(() => { const q = document.getElementById('quest') || document.querySelector('#btnQuest'); });
  await page.click('#quest').catch(() => {});
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${__dirname}/shots/v8-goal${sfx}.png` });
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.giveNow(); window.__ch3.parts.story.hide(); for (let i = 0; i < 3; i++) { m.pickNow(); m.plantNow(); window.__ch3.parts.story.hide(); } });
  await look('v9-before-supper', cr.x - 12, -2.5, cr.z, cr.x, -4.5, cr.z);
  await page.evaluate(() => { for (let i = 0; i < 90; i++) window.__dive.step(1 / 30); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${__dirname}/shots/v10-supper${sfx}.png` });
  L.summary(h);
};
