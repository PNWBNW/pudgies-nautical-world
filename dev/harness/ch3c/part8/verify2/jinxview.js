// what you see while Jinx's card plays, for a player who lets go of the stick as they cross the arch (STOP=1) or rides on
// a few seconds (STOP=0); a screenshot per card, and the camera's distance to the arch's bunting
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const stop = process.env.STOP !== '0', tag = (stop ? 'stop' : 'on') + (MOB ? '-m' : '');
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  if (MOB) await page.evaluate(() => { window.__v2.look = true; });
  await V.rideToLine(page, MOB);
  await V.talkStart(page, MOB);
  const r = await V.race(page, { seed: 2, help: true, chains: 10, lanes: true, laneWander: 0.5, react: 1 });
  V.check('won', r.place === 1);
  if (!stop) await page.evaluate(() => { const V = window.__v2; for (let i = 0; i < 90; i++) { V.my = 1; V.mx = 0.3; V.tick(); } V.my = 0; V.mx = 0; });
  let n = 0;
  for (let T = 0; T < 120 && n < 6; T += 0.5) {
    const s = await page.evaluate(() => { const c = window.__ch3, V = window.__v2; for (let i = 0; i < 15; i++) V.tick(); return { open: c.parts.story.open, title: document.getElementById('story-title').textContent, step: c.ch3.s.step, cam: window.__dive.camera.position.toArray().map((v) => +v.toFixed(2)), me: c.parts.ride.h.pos.toArray().map((v) => +v.toFixed(2)), jinx: (() => { const f = c.parts.cowboys.folk.jinx; return [f.pos.x, f.pos.y, f.pos.z].map((v) => +v.toFixed(2)); })() }; });
    if (s.open) { n++; console.log('card', n, s.title, JSON.stringify(s)); await page.screenshot({ path: __dirname + `/shots/jv-${tag}-${n}.png` }); if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE'); await page.waitForTimeout(150); }
    if (!s.open && s.step === 'done') break;
  }
  V.summary(h);
};
