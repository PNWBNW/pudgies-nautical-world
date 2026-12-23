const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(L.rbInPage);
  for (const seed of [11, 12]) {
  await page.evaluate(() => window.__ch3.parts.derby.choose('reef'));
  await L.toLine(page, 1);
  await page.evaluate(() => window.__ch3.parts.derby.lineUp());
  await page.evaluate((s) => window.__rb.start({ seed: s, help: false, rings: 0.9, gallop: true }), seed);
  const log = [];
  for (let T = 0; T < 600; T++) {
    const r = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, B = window.__b; const o = []; for (let i = 0; i < 15; i++) { const d0 = D.me.done; window.__rb.ticks(1); if (D.me.done || d0) o.push(`${D.stateName}/${D.state().after}/${c.parts.story.open ? c.parts.story.kind + ':' + document.getElementById('story-title').textContent : '-'}/e${c.parts.ride.energy.toFixed(3)}/G${window.__dive.G.paused ? 'P' : ''}`); } return { o, done: D.me.done }; });
    log.push(...r.o); if (log.length > 240) break;
  }
  await page.evaluate(() => window.__rb.stop());
  const uniq = log.filter((x, i) => i === 0 || x.replace(/\/e[\d.]+/, '') !== log[i - 1].replace(/\/e[\d.]+/, ''));
  console.log(MOB ? 'mobile' : 'desktop', seed, JSON.stringify(uniq), log[log.length - 1]);
  await page.evaluate(() => { const c = window.__ch3, B = window.__b; for (let i = 0; i < 400; i++) { if (c.parts.story.open) B.press('b'); B.tick(); } });
  }
  L.summary(h);
};
