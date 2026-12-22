// prefers-reduced-motion: the derby runs calm (no camera lean, no bobbing riders or dressing, no countdown pop), and
// still plays: a race from the line to home with the decent bot.
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
const { check } = L;
module.exports = async (page, h) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 844, height: 390 });   // (a phone held sideways, as the game is played; --mobile keeps the touch and the phone's pixel ratio)
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  check('calm() is on', await page.evaluate(() => window.__ch3.C.calm()));
  await L.toLine(page);
  await page.evaluate(L.rbInPage);
  const c1 = await page.evaluate(() => { const D = window.__ch3.parts.derby; D.startNow(); window.__rb.start({ still: true }); window.__rb.ticks(40); return { pop: document.getElementById('ch3-count').classList.contains('pop'), state: D.stateName }; });
  check('the 3-2-1 without its pop', c1.state === 'count' && !c1.pop, JSON.stringify(c1));
  const ys = await page.evaluate(() => { window.__rb.ticks(90); const D = window.__ch3.parts.derby, out = []; for (let i = 0; i < 20; i++) { window.__rb.ticks(1); out.push(D.riders.map((r) => +r.h.pos.y.toFixed(4)).join(',')); } return [...new Set(out)].length; });
  check('riders at the top, not bobbing (one height each, a still frame to frame)', ys === 1, String(ys));
  const r = await L.race(page, { seed: 2, help: true }, 300);
  check('raced and won, calm', r.place === 1, JSON.stringify({ place: r.place, time: r.time }));
  L.summary(h);
};
