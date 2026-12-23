// prefers-reduced-motion: the snails still curl (slowly: it is the only sign the hold is working) and the baby still
// waves (a still raise of the eyestalk), but nothing crawls or sways: the tank's snails, the slugs and the ripples hold
// still. The pickup and LEAVE HER work the same.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await L.gotoWV(page, h, L.seed9({ talked: [...L.TALKED9, 'hollis', 'mama', 'baby-0'] }, { snailsGiven: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wandererFound: true }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  check('calm is on', await page.evaluate(() => window.__ch3.C.calm()));
  // the tank's snails: two frames apart, the same matrices
  await L.put(page, -3.5, -2.2, 27, 0, 0, 10); await L.put(page, -3.5, -0.3, 27, 0, 0, 2);
  const grab = () => page.evaluate(() => { const S = window.__ch3.parts.snails, m = S.meshes; window.__b.wait(0.6, 0); return [Array.from(m.shellMesh.instanceMatrix.array.slice(8 * 16, 16 * 16)).map((v) => +v.toFixed(4)).join(','), Array.from(m.slugMesh.instanceMatrix.array.slice(0, 64)).map((v) => +v.toFixed(4)).join(','), window.__ch3.parts.cowboys ? 1 : 0]; });
  const a = await grab(), b = await grab();
  check('the tank\'s snails hold still (no crawl)', a[0] === b[0]);
  check('the slugs hold still (no sway)', a[1] === b[1]);
  let waved = false; for (let k = 0; k < 12 && !waved; k++) { await page.evaluate(() => window.__b.wait(0.5, 0)); waved = (await L.sst(page)).log.some((e) => e.what === 'wave'); }
  check('the baby still waves (a still raise)', waved);
  // a pickup works the same
  await page.evaluate(() => { window.__ch3.ch3.patchRanch({ snailsGiven: ['s2', 's3', 's4', 's5', 's6', 's7'] }); window.__ch3.parts.snails.begin(); });
  await page.evaluate(() => { const d = window.__dive, P = d.P, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === 's1'), c = S.centre('s1'); P.pos.set(c.x + s.up.x * 0.8, Math.min(-0.6, c.y + s.up.y * 0.8), c.z + s.up.z * 0.8); P.vel.set(0, 0, 0); window.__b.wait(2.4, 0); });
  const s = await L.sst(page);
  check('the hold-still pickup works under reduced motion', s.carried.includes('s1'), JSON.stringify(s.carried));
  L.summary(h);
};
