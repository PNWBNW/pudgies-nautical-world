// Edges: Q and the Hop-off pill mid-race do nothing; a reload mid-race is back at the line (fresh, nothing half-saved);
// a hand-edited 'derby' save with no stallion loads without errors; a 'done' save: no race, no riders taken, the course
// dressing out, the rosette on; the save bytes of ch2/story/relics untouched by a derby-day dive without a race.
const V = require('./vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const seed = V.seed8();
  await V.gotoWV(page, h, seed);
  const raw0 = await V.raw(page);
  await V.dive(page, 'snorkel');
  await V.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 90; i++) window.__b.tick(); });
  const s1 = await V.read(page), s0 = JSON.parse(raw0);
  check('a derby-day dive (no race): ch2, story, relics, shells byte-identical', ['ch2', 'story', 'relics', 'shellIds', 'rimeShellIds', 'completed'].every((k) => JSON.stringify(s1[k]) === JSON.stringify(s0[k])));
  await V.talkHattie(page, 1);
  await page.evaluate(V.vbInPage);
  await page.evaluate(() => { window.__vb.start({ seed: 1, rings: 0.5 }); window.__vb.ticks(400); });
  await page.keyboard.down('KeyQ'); await page.waitForTimeout(80); await page.keyboard.up('KeyQ');
  await page.evaluate(() => window.__vb.ticks(30));
  const pill = await page.evaluate(() => { const e = document.getElementById('ch3-mount'); return e ? getComputedStyle(e).display : 'none'; });
  const q = await page.evaluate(() => ({ riding: window.__ch3.parts.ride.riding, st: window.__ch3.parts.derby.stateName }));
  check('mid-race: Q does not hop you off; the pill is hidden', q.riding && q.st === 'race' && pill === 'none', JSON.stringify({ ...q, pill }));
  const sMid = await V.read(page);
  // reload mid-race
  await page.reload(); await V.ready(page); await page.waitForTimeout(400);
  await V.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__b.tick(); });
  const rl = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; return { st: D.stateName, step: c.ch3.s.step, tries: c.ch3.s.tries, e: c.parts.ride.energy, race: document.body.classList.contains('ch3-race'), riders: D.riders.map((r) => r.mode) }; });
  check('reload mid-race: back at the line, step derby, fresh stallion, no race HUD', rl.st === 'line' && rl.step === 'derby' && rl.e === 1 && !rl.race && rl.riders.every((m) => m === 'wait'), JSON.stringify(rl));
  check('mid-race save: only tries changed in ch3 (1)', sMid.ch3.tries === 1 && sMid.ch3.derbyWon === false && sMid.ch3.step === 'derby');
  const tk = await V.talkHattie(page, 1);
  check('after the reload the race starts again', tk.state === 'lineup');
  // a hand-edited derby save with no stallion
  await V.gotoWV(page, h, V.seed6('derby', { talked: V.TALKED8.slice(), mended: 5 }, null));
  await V.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__b.tick(); });
  const ns = await page.evaluate(() => { const c = window.__ch3; return { step: c.ch3.s.step, st: c.parts.derby.stateName }; });
  console.log('no-stallion derby save ->', JSON.stringify(ns));
  // a done save (won)
  await V.gotoWV(page, h, V.seed8({ step: 'done', done: true, derbyWon: true, helpedAbe: true, tries: 1 }, 1, 'done'));
  const rawD = await V.raw(page);
  await V.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { const R = window.__ch3.parts.ride; if (!R.riding) { R.place('near'); R.mount(null, { seated: true }); } for (let i = 0; i < 60; i++) window.__b.tick(); });
  const dn = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, cb = c.parts.cowboys; return { st: D.stateName, drv: ['jinx', 'sunny', 'barnaby', 'rosa', 'abe'].some((id) => cb.driven(id)), rib: D.ribbonMesh.visible, dress: D.meshes.filter((m) => m.visible).length, word: c.C.act.word }; });
  check('done save: no race, nobody taken, rosette on', dn.st === 'off' && !dn.drv && dn.rib, JSON.stringify(dn));
  const sD = await V.read(page), s0D = JSON.parse(rawD);
  console.log('DBG', JSON.stringify(sD.relics), JSON.stringify(s0D.relics), sD.ch3.step, sD.ch3.derbyWon);
  check('done save: ch3 and relics unchanged by the dive', JSON.stringify(sD.relics) === JSON.stringify(s0D.relics) && sD.ch3.step === 'done' && sD.ch3.derbyWon === true);
  V.summary(h);
};
