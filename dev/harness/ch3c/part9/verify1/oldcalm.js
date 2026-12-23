// A. Old saves: a chapter-2-finished save with no chapter 3 in it loads Waterville, the snails are all out, a dive writes
//    nothing new about snails, and ch2 / relics / story / shellIds / rimeShellIds / completed are byte-identical. A mid
//    chapter-3 save from before part 9 (ranch without snailsGiven / wandererFound, no ch3paid) loads and plays.
// B. Reduced motion: slugs and tank snails hold still; the pickup still works; the baby's wave is a still raise.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  const old = L.ch2Done();
  await L.gotoWV(page, h, old);
  const raw0 = JSON.parse(await L.raw(page));
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(() => window.__b.wait(3, 0.6));
  let s = await L.sst(page);
  check('A: pre-chapter-3 save: all 8 out, nothing carried/given/paid', s.shown.every(Boolean) && !s.given.length && !s.carried.length && !s.paid.snails.length);
  await page.evaluate(() => window.__dive.save());
  const raw1 = JSON.parse(await L.raw(page));
  const diff = ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed'].filter((k) => JSON.stringify(raw0[k]) !== JSON.stringify(raw1[k]));
  check('A: ch2, relics, story, shellIds, rimeShellIds, completed unchanged', diff.length === 0, diff.join());
  check('A: no ranch / ch3paid written by just diving', !('ch3paid' in raw1) && !(raw1.ranch && raw1.ranch.snailsGiven && raw1.ranch.snailsGiven.length), JSON.stringify({ r: raw1.ranch, p: raw1.ch3paid }));
  // a mid chapter 3 save from before part 9
  const mid = L.seedV('mend', { talked: ['hello', 'hattie', 'dusty'] });
  mid.ranch = { stallion: { name: 'Pickle', coat: 'coral', energy: 1 }, best: {}, tiers: [] };   // (no snail fields)
  delete mid.ch3.snailsCarried;
  await L.gotoWV(page, h, mid);
  await L.dive(page, 'snorkel'); await L.setup(page);
  s = await L.sst(page);
  check('A: an older chapter 3 save (no snail fields) loads; snails out', s.shown.every(Boolean) && s.step === 'mend');
  // B: reduced motion
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const full = L.seedV('done', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'mama', 'baby-2'], done: true }, { snailsGiven: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wandererFound: true }, { snails: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wanderer: true });
  await L.gotoWV(page, h, full);
  await L.dive(page, 'snorkel'); await L.setup(page);
  const calm = await page.evaluate(() => window.__ch3.C.calm());
  const T = await page.evaluate(() => window.__ch3.parts.snails.TANK);
  const snap = () => page.evaluate(() => { const S = window.__ch3.parts.snails.meshes, a = (m) => Array.from(m.instanceMatrix.array).map((v) => +v.toFixed(4)).join(); return { slug: a(S.slugMesh), shell: a(S.shellMesh) }; });
  await page.evaluate((T) => { const d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 8; i++) { P.pos.set(T.x + 1, -2.4, T.z - 6); P.vel.set(0, 0, 0); B.tick(); } B.swim({ x: T.x + 1, y: -0.2, z: T.z - 5.5 }, 1, 0.4, 10); B.wait(0.3, 0); }, T);
  // wait for any wave to finish, then compare two moments 4 s apart (no wave in between: the gap is 7 s)
  let waveSeen = false, raise = null;
  for (let k = 0; k < 20; k++) { await page.evaluate(() => window.__b.wait(0.25, 0)); const w = await page.evaluate(() => window.__ch3.parts.snails.state().wave); if (w >= 0) { waveSeen = true; if (w > 0.5 && w < 1.5 && raise === null) { raise = await page.evaluate(() => { const S = window.__ch3.parts.snails.meshes; return Array.from(S.stalkMesh.instanceMatrix.array.slice(16 * 2 * 15, 16 * 2 * 15 + 16)).map((v) => +v.toFixed(3)).join(); }); } } else if (waveSeen) break; }
  const a = await snap(); await page.evaluate(() => window.__b.wait(3, 0)); const b = await snap();
  check('B: reduced motion on', calm === true);
  check('B: slugs hold still', a.slug === b.slug);
  check('B: tank snails hold still (no crawl)', a.shell === b.shell);
  check('B: the baby still waves (a still raise)', waveSeen && raise !== null);
  // pickup still works with reduced motion
  await L.gotoWV(page, h, L.seedV('grapes'));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const got = await page.evaluate(() => { const B = window.__b, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === 's2'), c = S.centre('s2'), P = window.__dive.P; for (let i = 0; i < 6; i++) { P.pos.set(c.x + s.up.x * 0.8, Math.min(-0.5, c.y + s.up.y * 0.8), c.z + s.up.z * 0.8); P.vel.set(0, 0, 0); B.tick(); } let mid = null; for (let i = 0; i < 75; i++) { B.tick(); if (i === 30) mid = S.state().curls[1]; } return { got: S.state().carried.includes('s2'), mid }; });
  check('B: the pickup works, and the curl shows (calm)', got.got && got.mid > 0.2, JSON.stringify(got));
  L.summary(h);
};
