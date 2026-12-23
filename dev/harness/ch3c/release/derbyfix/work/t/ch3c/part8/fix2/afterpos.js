// where everyone is after the race (you let go at the arch): you, the camera, each rider (s past the arch, lat), per second
const V = require('../verify2/v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const seed = +(process.env.SEED || 1);
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  await V.rideToLine(page, MOB);
  await V.talkStart(page, MOB);
  await V.race(page, { seed, help: seed !== 2, chains: 6, react: 1 });
  const snap = () => page.evaluate(() => { const D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, c = window.__dive.camera.position;
    const pj = (x, z) => { const p = D.project(x, z, 0); let s = p.s; if (s > D.LEN / 2) s -= D.LEN; return [+s.toFixed(1), +p.lat.toFixed(1)]; };
    return { st: D.stateName, after: D.state().after, open: window.__ch3.parts.story.open, me: pj(R.h.pos.x, R.h.pos.z), cam: pj(c.x, c.z), riders: D.riders.map((r) => `${r.id}:${r.mode}:${pj(r.x, r.z).join(',')}`).join(' ') }; });
  for (let k = 0; k < 40; k++) {
    const s = await snap(); console.log(k, JSON.stringify(s));
    if (k === 3 || k === 12) await page.screenshot({ path: __dirname + `/shots/afterpos-${seed}-${k}${MOB ? '-m' : ''}.png` });
    await page.evaluate(() => { const V = window.__v2, c = window.__ch3; for (let i = 0; i < 30; i++) V.tick(); });
    if (s.open && k > 4) { if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE'); }
    if (s.st === 'done' && k > 20) break;
  }
  await page.screenshot({ path: __dirname + `/shots/afterpos-${seed}-end${MOB ? '-m' : ''}.png` });
  V.summary(h);
};
