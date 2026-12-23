// Exit (part 10): the derby board at the pier offers the Reef Cup and Tidal Crown only once the chapter is done; each
// derby as the tiers table has it (laps, rider pace, rubber-banding, extras); each keeps its own best time and place;
// each race checks the stallion is rested and costs about 0.35 energy; Ma Hattie at done offers the same picks.
// node harness.js ch3c/part10/board.js [--mobile]
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 1280, height: 720 });
  // ---- before the chapter's end (the derby step): no board ----
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 1);
  const pre = await page.evaluate(() => { const D = window.__ch3.parts.derby, P = window.__dive.P; P.pos.set(D.board.x, -0.6, D.board.z + 2.5); P.vel.set(0, 0, 0); for (let k = 0; k < 30; k++) window.__b.tick(); const row = window.__ch3.C.act.rows.find((r) => r.id === 'derby-board'); return { vis: D.boardMesh.visible, near: row ? row.near(P) : null, chose: D.choose('reef'), marks: [...document.querySelectorAll('.ch3-mark:not(.hidden)')].map((m) => m.getAttribute('aria-label')) }; });
  check('before the chapter is done: no derby board, nothing offered', !pre.vis && pre.near == null && !pre.chose && !pre.marks.includes('Read the derby board'), JSON.stringify(pre));
  // ---- the chapter done ----
  await L.gotoWV(page, h, L.seedDone());
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 1);
  await page.evaluate(() => { const D = window.__ch3.parts.derby, P = window.__dive.P; P.pos.set(D.board.x + 0.5, -0.6, D.board.z + 3); P.vel.set(0, 0, 0); P.yaw = Math.PI; for (let k = 0; k < 40; k++) window.__b.tick(); });
  await L.run(page, 0.6);
  const mk = await page.evaluate(() => { const m = [...document.querySelectorAll('.ch3-mark:not(.hidden)')].find((x) => x.getAttribute('aria-label') === 'Read the derby board'); if (!m) return null; const r = m.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, vis: window.__ch3.parts.derby.boardMesh.visible }; });
  check('at done: the board stands on the pier with its mark', !!mk && mk.vis, JSON.stringify(mk));
  await page.screenshot({ path: __dirname + `/shots/board-pier${MOB ? '-mobile' : ''}.png`, scale: 'css' });
  if (mk) { if (MOB) await page.touchscreen.tap(mk.x, mk.y); else await page.mouse.click(mk.x, mk.y); }
  await page.waitForTimeout(400);
  const cardA = await page.evaluate(() => ({ c: document.getElementById('story-title')?.textContent, b: [...document.querySelectorAll('#ch3-tier-pick button')].map((b) => b.dataset.tier + ':' + b.textContent), hid: document.getElementById('story').classList.contains('hidden') }));
  check('tapping the mark opens the board: three derbies, each with laps and its best', !cardA.hid && cardA.b.length === 3 && /Coral Derby2 laps.*Best: 1st, 2:21\.2/.test(cardA.b[0]) && /Reef Cup3 laps.*Not ridden yet/.test(cardA.b[1]) && /Tidal Crown3 laps/.test(cardA.b[2]), JSON.stringify(cardA));
  await page.screenshot({ path: __dirname + `/shots/board-card${MOB ? '-mobile' : ''}.png`, scale: 'css' });
  const words = (await page.evaluate(() => document.getElementById('story').textContent)).toLowerCase();
  check('the board\'s words: no "fail", "wrong" or "lost"', !/\bfail|\bwrong|\blost\b/.test(words));
  // pick the Reef Cup: a real tap on its button
  const rb = await page.evaluate(() => { const r = document.querySelector('#ch3-tier-pick button[data-tier="reef"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (MOB) await page.touchscreen.tap(rb.x, rb.y); else await page.mouse.click(rb.x, rb.y);
  await page.waitForTimeout(300);
  const reef = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { st: D.stateName, tier: D.tierNow, len: D.raceLen, laps: D.state().laps, LEN: D.LEN || null, gate: D.kelpGateMesh.visible, f2: D.float2Mesh.visible, pace: D.riders.map((r) => [r.id, +r.pace.toFixed(3), r.lanesNow]), open: window.__ch3.parts.story.open }; });
  check('the Reef Cup picked: 3 laps, at the line, the card closed', reef.st === 'line' && reef.tier === 'reef' && reef.laps === 3 && !reef.open, JSON.stringify(reef));
  check('Reef Cup: rider pace within 94-99%', reef.pace.every(([, p]) => p >= 0.94 - 1e-9 && p <= 0.99 + 1e-9), JSON.stringify(reef.pace));
  check('Reef Cup: the second course through the north kelp open (its stalks away, its floats out)', !reef.gate && reef.f2);
  check('Reef Cup: Jinx and Sunny ride the kelp lanes', reef.pace.filter(([, , l]) => l).map(([id]) => id).sort().join() === 'jinx,sunny');
  // the settings of each derby (keys 1 and 3 on the board)
  const tiers = {};
  for (const [key, id] of [['Digit1', 'coral'], ['Digit3', 'crown']]) {
    await page.evaluate(() => window.__ch3.parts.derby.openBoard()); await page.waitForTimeout(200);
    if (!MOB) await page.keyboard.press(key); else await page.evaluate((id) => window.__ch3.parts.derby.choose(id), id);
    await page.waitForTimeout(200);
    tiers[id] = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { tier: D.tierNow, laps: D.state().laps, gate: D.kelpGateMesh.visible, f2: D.float2Mesh.visible, pace: D.riders.map((r) => +r.pace.toFixed(3)), lanes: D.riders.filter((r) => r.lanesNow).map((r) => r.id).sort().join(), band: D.TIERS[D.tierNow].band, jel: D.JELLIES.filter((j) => j.extra).length }; });
  }
  check('the keys pick on the board (1 the Coral Derby, 3 the Tidal Crown)', tiers.coral.tier === 'coral' && tiers.crown.tier === 'crown', JSON.stringify([tiers.coral.tier, tiers.crown.tier]));
  check('Coral Derby (after): 2 laps, pace 86-92%, strong rubber-banding', tiers.coral.laps === 2 && tiers.coral.pace.every((p) => p >= 0.86 && p <= 0.92) && tiers.coral.band === 1 && tiers.coral.gate && !tiers.coral.f2);
  check('Tidal Crown: 3 laps, pace 98-103%, no rubber-banding, all three riders in the lanes, more jellies', tiers.crown.jel > 0 && tiers.crown.laps === 3 && tiers.crown.pace.every((p) => p >= 0.98 - 1e-9 && p <= 1.03 + 1e-9) && tiers.crown.band === 0 && tiers.crown.lanes === 'jinx,rosa,sunny', JSON.stringify(tiers.crown));
  // ---- the Tidal Crown, ridden: night, lanterns, more jellies; 0.35 energy; Jinx turns back; its own best ----
  const r1 = await L.raceTier(page, 'crown', { seed: 2, help: true, rings: 0.85, gallop: true }, 480, 1);
  const night = await page.evaluate(() => window.__ch3.parts.derby.log.filter((e) => /tier|lineup|go|jinx-turns|home|result/.test(e.ev)).map((e) => e.ev).join(','));
  check('Tidal Crown raced to the end', r1.place >= 1 && r1.tier === 'crown' && r1.night > 0.9, JSON.stringify({ place: r1.place, time: r1.time, night: r1.night }));
  const extras = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { lanterns: D.lanternCore.visible }; });
  check('at night: the lanterns on the buoys lit', extras.lanterns);
  check('Jinx turned back first for the tangled rider', /jinx-turns/.test(night) && night.indexOf('jinx-turns') < night.indexOf('home'), night);
  await page.screenshot({ path: __dirname + `/shots/crown-finish${MOB ? '-mobile' : ''}.png`, scale: 'css' });
  // the result card read; the riders home; the day back
  const res = await page.evaluate(() => { const o = []; const c = window.__ch3; for (let i = 0; i < 400; i++) { if (c.parts.story.open) { o.push(document.getElementById('story-title').textContent + ' | ' + document.getElementById('story-text').textContent); window.__b.press('b'); } window.__b.tick(); } return { o, st: c.parts.derby.stateName, ranch: c.ch3.ranch, energy: +c.parts.ride.energy.toFixed(3), night: +c.parts.derby.nightK.toFixed(2), lanterns: c.parts.derby.lanternCore.visible }; });
  check('the result card: the derby, the place and time, the best', res.o.length === 1 && /^Tidal Crown \| /.test(res.o[0]) && /Time \d:\d\d\.\d/.test(res.o[0]) && /Best: /.test(res.o[0]), JSON.stringify(res.o));
  check('no card says "fail", "wrong" or "lost"', !res.o.some((t) => /\bfail|\bwrong|\blost\b/i.test(t)));
  check('a race costs about 0.35 energy', Math.abs((1 - res.energy) - 0.35) < 0.03, String(res.energy));
  check('the crown kept its own best and tiers; the Coral Derby\'s best unchanged', res.ranch.best.crown && res.ranch.best.crown.place === r1.place && Math.abs(res.ranch.best.crown.time - r1.time) < 0.01 && res.ranch.best.coral.time === 141.2 && res.ranch.tiers.includes('crown'), JSON.stringify(res.ranch));
  check('the day comes back after the night race', res.night === 0 && !res.lanterns, JSON.stringify([res.night, res.lanterns]));
  // ---- a second race right away (0.65): allowed; a third (0.30): Ma Hattie says rest first ----
  await page.evaluate(() => window.__ch3.ch3.patchRanch({ best: { ...window.__ch3.ch3.ranch.best, reef: { place: 1, time: 100 } } }));   // (a best to keep)
  const r2 = await L.raceTier(page, 'reef', { seed: 1, help: true, rings: 0.75 }, 480);
  const res2 = await page.evaluate(() => { const c = window.__ch3; for (let i = 0; i < 400; i++) { if (c.parts.story.open) window.__b.press('b'); window.__b.tick(); } return { ranch: c.ch3.ranch, energy: +c.parts.ride.energy.toFixed(3) }; });
  check('two in a row: the second raced (rested enough at 0.65)', r2.lined && r2.place >= 1, JSON.stringify({ lined: r2.lined, place: r2.place, time: r2.time }));
  check('a better best kept (the Reef Cup\'s 1st in 1:40.0 stays)', res2.ranch.best.reef.place === 1 && res2.ranch.best.reef.time === 100, JSON.stringify(res2.ranch.best.reef));
  check('the second cost about 0.35 too', Math.abs((0.65 - res2.energy) - 0.35) < 0.03, String(res2.energy));
  // the third: through Ma Hattie, as a player does (TALK at the line, then her picks)
  await L.toLine(page);
  await page.evaluate(() => { const c = window.__ch3; c.parts.story.hide?.(); });
  const talk = await page.evaluate(() => { const c = window.__ch3, P = window.__dive.P, D = c.parts.derby, B = window.__b; for (let k = 0; k < 10; k++) B.tick(); const w = c.C.act.word; B.press('b'); for (let k = 0; k < 6; k++) B.tick(); return { w, t: document.getElementById('story-title').textContent, n: document.querySelectorAll('#ch3-tier-pick button').length, st: D.stateName }; });
  check('TALK to Ma Hattie after the chapter: her picks', talk.n === 3, JSON.stringify(talk));
  await page.evaluate(() => document.querySelector('#ch3-tier-pick button[data-tier="crown"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await page.waitForTimeout(200);
  const tired = await page.evaluate(() => { const c = window.__ch3; return { open: c.parts.story.open, t: document.getElementById('story-text').textContent, st: c.parts.derby.stateName, log: c.parts.derby.log.slice(-3).map((e) => e.ev).join(',') }; });
  check('a third in a row: Ma Hattie says the stallion needs a rest (no race)', tired.open && /refused/.test(tired.log) && tired.st === 'line', JSON.stringify(tired));
  await page.screenshot({ path: __dirname + `/shots/hattie-tired${MOB ? '-mobile' : ''}.png`, scale: 'css' });
  L.summary(h);
};
