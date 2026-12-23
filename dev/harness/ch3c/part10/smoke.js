// smoke: a done save; the board shows; each tier picked and raced once by the decent bot
const L = require('./lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await L.run(page, 1);
  const b = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { vis: D.boardMesh?.visible, at: D.board, st: D.stateName, step: window.__ch3.ch3.s.step }; });
  console.log(JSON.stringify(b));
  for (const t of (process.env.TIERS || 'reef,crown').split(',')) {
    const r = await L.raceTier(page, t, { seed: 3, help: true });
    console.log(t, JSON.stringify({ tier: r.tier, laps: r.laps, night: r.night, place: r.place, time: r.time, rings: r.rings, brushes: r.brushes, tangle: r.tangle, order: r.order, picked: r.picked, lined: r.lined, T: r.T }));
    const pages = await page.evaluate(() => { const o = []; const c = window.__ch3; for (let i = 0; i < 300; i++) { if (c.parts.story.open) { o.push(document.getElementById('story-title').textContent + ' | ' + document.getElementById('story-text').textContent); window.__b.press('b'); } window.__b.tick(); } return { o, st: c.parts.derby.stateName, ranch: c.ch3.ranch, energy: c.parts.ride.energy, night: c.parts.derby.nightK }; });
    console.log(JSON.stringify(pages));
    await page.screenshot({ path: __dirname + `/shots/smoke-${t}.png`, scale: 'css' });
    await page.evaluate(() => { const R = window.__ch3.parts.ride; R.energy = 1; });
  }
  L.summary(h);
};
