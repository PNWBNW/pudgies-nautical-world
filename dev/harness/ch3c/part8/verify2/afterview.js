// The view right after the race's cards, for a player who lets go as they cross the arch (seeds 1..3): screenshots
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const seed of [1, 2, 3]) {
    await V.L.gotoWV(page, h, V.L.seed8());
    await V.L.dive(page, 'snorkel');
    await V.setup(page);
    await V.rideToLine(page, MOB);
    await V.talkStart(page, MOB);
    await V.race(page, { seed, help: seed !== 2, chains: 6, react: 1 });
    await V.readOn(page, 120, MOB);
    const s = await page.evaluate(() => { const V = window.__v2; for (let i = 0; i < 45; i++) V.tick(); const c = window.__dive.camera.position, R = window.__ch3.parts.ride.h.pos, a = window.__ch3.parts.derby.posAt(0, 0); return { cam: [c.x, c.y, c.z].map((v) => +v.toFixed(1)), me: [R.x, R.z].map((v) => +v.toFixed(1)), arch: [a.x, a.z].map((v) => +v.toFixed(1)), camToArch: +Math.hypot(c.x - a.x, c.z - a.z).toFixed(1) }; });
    console.log(seed, JSON.stringify(s));
    await page.screenshot({ path: __dirname + `/shots/after-${seed}${MOB ? '-m' : ''}.png` });
  }
  V.summary(h);
};
