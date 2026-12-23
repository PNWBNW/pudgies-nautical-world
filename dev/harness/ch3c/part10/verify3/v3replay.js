// verify3: Replay chapter three, end to end, with real taps (touch on --mobile).
// A finished chapter three where the game itself has written a harder derby's best (a Reef Cup ridden here, through the
// board), plus Waterville and other maps' fish, shells, bait, points, ch3paid, snails given. Then the title (a reload),
// the map left on the reef, Replay chapter three tapped twice: ch3 and ranch deleted; Waterville species' counts,
// records, firstDepth and seen cleared; everything the doc says a replay keeps kept byte for byte. Dive in: the full
// cutscene (16 panels), Skip offered, the compass back in the satchel and traded again at panel 13 (index 12); back at
// 'arrive', no stallion, no board, Ma Hattie's hello again (not the board), the snails back in their spots, the tank empty.
const V = require('./v3lib.js');
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = V;
  await V.guard(page);
  const tapEl = async (sel) => { const b = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e || e.offsetParent === null) return null; e.scrollIntoView?.({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel); if (!b) return false; if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); return true; };
  const s0 = L.seedDone({ snailsCarried: [] }, { snailsGiven: ['s1', 's3'], wandererFound: true, best: { coral: { place: 1, time: 139.9 } }, tiers: [] });
  Object.assign(s0, { score: 4321, shells: 33, bait: 6, watervilleShellIds: [2, 7], ch3paid: { snails: ['s1', 's3'], wanderer: true } });
  s0.look = { hat: true };
  await L.gotoWV(page, h, s0);
  const wvIds = await page.evaluate(() => window.__dive.ALL_SPECIES.filter((sp) => sp.map === 'waterville').map((sp) => sp.id));
  const otherIds = await page.evaluate(() => window.__dive.ALL_SPECIES.filter((sp) => sp.map !== 'waterville').slice(0, 4).map((sp) => sp.id));
  await page.evaluate(([wv, ot]) => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); s.counts = s.counts || {}; s.records = s.records || {}; s.firstDepth = s.firstDepth || {}; s.seen = s.seen || {};
    for (const id of wv) { s.counts[id] = 3; s.records[id] = 55; s.firstDepth[id] = 2; s.seen[id] = true; }
    ot.forEach((id, i) => { s.counts[id] = 5 + i; s.records[id] = 70 + i; s.firstDepth[id] = 4 + i; s.seen[id] = true; });
    localStorage.setItem('deep-breath-v1', JSON.stringify(s)); }, [wvIds, otherIds]);
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  // ---- in the game: a Reef Cup ridden through the board, so the game writes its best and its tier itself ----
  await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(300);
  await page.evaluate(() => { const c = window.__ch3; if (c.parts.end.open) c.parts.end.hide(); });
  const rr = await L.raceTier(page, 'reef', { seed: 4, help: false, rings: 0.9, gallop: true }, 420);
  await page.evaluate(() => { const B = window.__b, c = window.__ch3; for (let i = 0; i < 300; i++) { if (c.parts.story.open) { B.press('b'); } else B.tick(); } });
  await page.waitForTimeout(1500);   // (the game's own save on its timer)
  const before = await V.read(page);
  check('(set-up) the game wrote the Reef Cup best and tier', before.ranch?.best?.reef?.place >= 1 && before.ranch.tiers.includes('reef') && before.ranch.best.coral?.place === 1, JSON.stringify(before.ranch && { best: before.ranch.best, tiers: before.ranch.tiers, place: rr.place }));
  // ---- the title, the map left on the reef ----
  await page.evaluate(() => localStorage.setItem('deep-breath-map', 'reef'));
  await page.reload(); await L.ready(page); await page.waitForTimeout(500);
  const before2 = await V.read(page);
  check('(the reload keeps the save as the game wrote it)', JSON.stringify(before2.ranch) === JSON.stringify(before.ranch));
  const btn = '#replays .replay[data-ch="3"]';
  const offered = await page.evaluate((b) => { const e = document.querySelector(b); return !!e && !e.classList.contains('hidden') && !document.getElementById('replays').classList.contains('hidden'); }, btn);
  check('Replay chapter three offered on the title (map on the reef)', offered);
  await tapEl(btn); await page.waitForTimeout(700);
  const armed = await page.evaluate((b) => document.querySelector(b).textContent.trim(), btn);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), tapEl(btn)]);
  await L.ready(page); await page.waitForTimeout(600);
  console.log('armed text:', armed);
  const s = await V.read(page);
  const map = await page.evaluate(() => [localStorage.getItem('deep-breath-map'), window.__dive.mapId]);
  check('replay leads to Waterville', map[1] === 'waterville', JSON.stringify(map));
  check('ch3 deleted', !('ch3' in s), Object.keys(s).join(','));
  check('ranch deleted (stallion, snails given, wanderer, bests, tiers)', !('ranch' in s));
  for (const k of ['relics', 'look', 'ch3paid', 'watervilleShellIds', 'shells', 'bait', 'score', 'completed', 'story', 'ch2', 'shellIds', 'rimeShellIds', 'outfit'])
    check(`kept byte for byte: ${k}`, JSON.stringify(s[k]) === JSON.stringify(before2[k]), `${JSON.stringify(s[k])?.slice(0, 80)} vs ${JSON.stringify(before2[k])?.slice(0, 80)}`);
  check('hat, saddle, bridle, ribbon kept; hat on', s.relics.hat && s.relics.saddle && s.relics.bridle && s.relics.ribbon && s.look.hat === true);
  check('Waterville species: counts, records, firstDepth 0, seen false', wvIds.every((id) => s.counts[id] === 0 && s.records[id] === 0 && s.firstDepth[id] === 0 && s.seen[id] === false), JSON.stringify(wvIds.map((id) => [s.counts[id], s.records[id], s.firstDepth[id], s.seen[id]]).slice(0, 3)));
  check('other maps\' fish kept exactly', otherIds.every((id) => s.counts[id] === before2.counts[id] && s.records[id] === before2.records[id] && s.firstDepth[id] === before2.firstDepth[id] && s.seen[id] === true), JSON.stringify(otherIds.map((id) => s.counts[id])));
  check('completed.ch3 kept', s.completed.ch3 === true && s.completed.ch2 === true);
  // ---- Dive in: the cutscene in full, Skip offered, the trade again ----
  check('the compass back in the satchel before the dive', await page.evaluate(async () => !(await import('/js/satchel.js')).compassTraded()));
  await tapEl('.outfit-card[data-outfit="snorkel"]');
  await tapEl('#start');
  await V.waitStills(page);
  const seen = new Set(); let tradedAt = -1, skip = false, n = 0;
  for (let i = 0; i < 300; i++) {
    const st = await page.evaluate(async () => { const s = window.__dive.stills(); const sk = document.querySelector('#stills .st-skip'); return { p: !!(s && s.playing), i: s ? s.index : -1, tr: (await import('/js/satchel.js')).compassTraded(), skip: !!sk && !sk.hidden }; });
    if (!st.p) break;
    seen.add(st.i); if (st.skip) skip = true;
    if (st.tr && tradedAt < 0) tradedAt = st.i;
    // a real tap in the middle of the screen
    const vp = page.viewportSize(); if (MOB) await page.touchscreen.tap(vp.width / 2, vp.height * 0.55); else await page.mouse.click(vp.width / 2, vp.height * 0.55);
    n++; await page.waitForTimeout(300);
    if (i === 6) await page.screenshot({ path: __dirname + `/shots/replay-panel${MOB ? '-m' : ''}.png` });
  }
  await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 30000 });
  await page.waitForTimeout(600);
  check('the cutscene played in full: 16 panels', seen.size === 16, `${seen.size} panels, ${n} taps`);
  check('Skip offered on the replay', skip);
  check('the compass traded again at panel 13 (index 12)', tradedAt === 12, `at index ${tradedAt}`);
  const s2 = await V.read(page);
  check('the save after: traded, seen, step arrive, relics identical', s2.ch3?.traded === true && s2.ch3.seenOpening === true && s2.ch3.step === 'arrive' && !s2.ch3.done && !s2.ch3.derbyWon && JSON.stringify(s2.relics) === JSON.stringify(before2.relics), JSON.stringify({ step: s2.ch3?.step, tr: s2.ch3?.traded, r: s2.relics }));
  await page.evaluate(() => { window.__dive.input.state.enabled = true; });
  await L.setup(page);
  await L.run(page, 2);
  const w = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, D = p.derby, S = p.stallion, P = window.__dive.P;
    const row = c.C.act.rows?.find((r) => r.id === 'derby-board');
    const sn = p.snails.state();
    return { yours: S.all.filter((x) => x.visible && (x.owner === 'ride' || x.kind === 'yours')).length, ranch: c.ch3.ranch, board: D.boardMesh?.visible, near: row ? row.near({ pos: new P.pos.constructor(D.board.x, -0.3, D.board.z + 1.2) }) : 'norow', tier: D.tierNow, laps: D.state().laps, night: D.nightK,
      sn: { given: sn.given, carried: sn.carried, wanderer: sn.wanderer, paid: sn.paid, inTank: sn.inTank.filter(Boolean).length, shown: sn.shown.filter(Boolean).length, nShown: sn.shown.length, tank: sn.tank, baby: sn.baby } };
  });
  check('no stallion of yours; the ranch empty', w.yours === 0 && !w.ranch.stallion && Object.keys(w.ranch.best || {}).length === 0 && (w.ranch.tiers || []).length === 0 && !(w.ranch.snailsGiven || []).length, JSON.stringify(w.ranch));
  check('the derby board not shown and not offered', !w.board && w.near == null, JSON.stringify({ b: w.board, near: w.near }));
  check('the story derby set back to the Coral Derby, 2 laps, day', w.tier === 'coral' && w.laps === 2 && w.night === 0, JSON.stringify({ t: w.tier, l: w.laps, n: w.night }));
  check('snails back: none given, all wild ones shown, tank empty; ch3paid kept', w.sn.given.length === 0 && w.sn.carried.length === 0 && !w.sn.wanderer && w.sn.shown === w.sn.nShown && w.sn.inTank === 0 && w.sn.paid.snails.join() === 's1,s3', JSON.stringify(w.sn));
  // Ma Hattie at the pier: her hello again, not the board
  const hello = await page.evaluate(() => { const B = window.__b, c = window.__ch3, p = c.parts, V = B.V, ha = p.cowboys.folk.hattie.at; B.swim(new V(ha.x, -0.5, ha.z - 10), 1, 2.5, 60, 0.35); let k = 0; while (!p.story.open && k < 120) { B.tick(); k++; } return { open: p.story.open, title: document.getElementById('story-title').textContent, board: !!document.getElementById('ch3-tier-pick') }; });
  check('Ma Hattie\'s hello plays again (no board picks)', hello.open && hello.title === 'Ma Hattie Marlow' && !hello.board, JSON.stringify(hello));
  await page.screenshot({ path: __dirname + `/shots/replay-hello${MOB ? '-m' : ''}.png` });
  // ---- the replayed save loads again ----
  await page.reload(); await L.ready(page); await page.waitForTimeout(400);
  const s3 = await V.read(page);
  check('the replayed save reloads (step arrive, traded, no ranch stallion)', s3.ch3?.step === 'arrive' && s3.ch3.traded === true && !s3.ranch?.stallion);
  const G = await V.report(page);
  V.summary(h);
};
