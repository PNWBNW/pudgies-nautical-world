// Exit (part 10): Replay chapter three from a finished chapter (the ribbon, the harder derbies' bests, a stallion, snails):
// ch3 deleted and Waterville's species' counts, records, firstDepth and seen cleared; ranch deleted (the stallion, snails
// given, derby bests and tiers); the hat, saddle, bridle, ribbon, ch3paid, shells, bait, points and other maps' fish kept.
// The full cutscene plays (all 16 panels, tapped through) and the compass trade happens again. At most one stallion, the
// whole way: none of yours after the replay, one once a new one is tamed. The derby board is not offered until the chapter
// is done again.
const L = require('./lib.js');
const KEEPK = ['relics', 'look', 'ch3paid', 'watervilleShellIds', 'shells', 'bait', 'score', 'completed', 'story', 'ch2', 'shellIds', 'rimeShellIds'];
module.exports = async (page, h) => {
  const { check } = L;
  const s0 = L.seedDone({ snailsCarried: [] }, { snailsGiven: ['s1', 's2', 's4'], wandererFound: true, best: { coral: { place: 1, time: 141.2 }, reef: { place: 2, time: 190.3 }, crown: { place: 3, time: 201.7 } }, tiers: ['reef', 'crown'] });
  Object.assign(s0, { score: 9123, shells: 57, bait: 4, watervilleShellIds: [4, 5, 9], ch3paid: { snails: ['s1', 's2', 's4'], wanderer: true } });
  s0.relics = { ...s0.relics, hat: true, saddle: true, bridle: true, ribbon: true };
  s0.look = { hat: true };
  s0.counts = { ...(s0.counts || {}), pipkin: 4, sergeant: 2, turtle: 1 }; s0.records = { ...(s0.records || {}), pipkin: 30, sergeant: 120 }; s0.firstDepth = { ...(s0.firstDepth || {}), pipkin: 3, sergeant: 2 }; s0.seen = { ...(s0.seen || {}), pipkin: true, sergeant: true, turtle: true };
  await L.gotoWV(page, h, s0);
  const wvIds = await page.evaluate(() => window.__dive.ALL_SPECIES.filter((sp) => sp.map === 'waterville').map((sp) => sp.id));
  // a Waterville fish or two caught, so the clearing shows
  await page.evaluate((ids) => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); for (const id of ids.slice(0, 3)) { s.counts[id] = 2; s.records[id] = 40; s.firstDepth[id] = 3; s.seen[id] = true; } localStorage.setItem('deep-breath-v1', JSON.stringify(s)); }, wvIds);
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  const before = await L.read(page);
  check('(the seeded save loads as a finished chapter three)', before.ch3?.done && before.completed?.ch3 && before.ranch?.tiers?.length === 2, JSON.stringify(before.completed));
  // ---- from the title, two taps ----
  const btn = '#replays .replay[data-ch="3"]';
  check('Replay chapter three offered', await page.evaluate((b) => { const e = document.querySelector(b); return !!e && !e.classList.contains('hidden'); }, btn));
  await page.evaluate((b) => document.querySelector(b).click(), btn); await page.waitForTimeout(500);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate((b) => document.querySelector(b).click(), btn)]);
  await L.ready(page); await page.waitForTimeout(400);
  let s = await L.read(page);
  check('ch3 deleted', !('ch3' in s));
  check('ranch deleted (stallion, snails given, derby bests and tiers)', !('ranch' in s), Object.keys(s).join(','));
  for (const k of KEEPK) check(`${k} kept byte for byte`, JSON.stringify(s[k]) === JSON.stringify(before[k]), JSON.stringify(s[k]));
  check('the hat, saddle, bridle and ribbon kept', s.relics.hat && s.relics.saddle && s.relics.bridle && s.relics.ribbon && s.look.hat);
  check('Waterville\'s species cleared (counts, records, firstDepth, seen)', wvIds.every((id) => !s.counts[id] && !s.records[id] && !s.firstDepth[id] && s.seen[id] === false));
  check('other maps\' fish kept', s.counts.pipkin === 4 && s.records.pipkin === 30 && s.firstDepth.pipkin === 3 && s.seen.pipkin === true);
  check('the compass is back to trade', await page.evaluate(async () => !(await import('/js/satchel.js')).compassTraded()));
  // ---- the full cutscene, tapped all the way through ----
  await page.click('#start');
  await L.waitStills(page);
  const seen = new Set();
  let tradedAt = -1;
  for (let i = 0; i < 300; i++) {
    const st = await page.evaluate(async () => { const s = window.__dive.stills(); return { p: !!(s && s.playing), i: s ? s.index : -1, tr: (await import('/js/satchel.js')).compassTraded() }; });
    if (!st.p) break;
    seen.add(st.i);
    if (st.tr && tradedAt < 0) tradedAt = st.i;
    await page.evaluate(() => window.__dive.stills().tap()); await page.waitForTimeout(290);
  }
  await page.waitForTimeout(800);
  check('the full cutscene played (all 16 panels)', seen.size === 16, [...seen].join(','));
  s = await L.read(page);
  check('the compass trade happened again', s.ch3?.traded === true && s.ch3?.seenOpening === true && await page.evaluate(async () => (await import('/js/satchel.js')).compassTraded()), `traded at panel ${tradedAt}`);
  check('relics byte-identical after the re-grant', JSON.stringify(s.relics) === JSON.stringify(before.relics), JSON.stringify(s.relics));
  check('back at the start of the chapter', s.ch3.step === 'arrive' && !s.ch3.done && !s.ch3.derbyWon);
  check('completed.ch3 kept (Replay stays on the title)', s.completed?.ch3 === true);
  await page.evaluate(() => { window.__dive.input.state.enabled = true; });
  await L.setup(page);
  await L.run(page, 2);
  // ---- one stallion at most: none of yours now; the board not offered ----
  const yours = () => page.evaluate(() => { const S = window.__ch3.parts.stallion; return S.all.filter((x) => x.visible && (x.owner === 'ride' || x.kind === 'yours')).length; });
  check('no stallion of yours after the replay', (await yours()) === 0);
  const board = await page.evaluate(() => { const D = window.__ch3.parts.derby; const P = window.__dive.P; P.pos.set(D.board.x, -0.6, D.board.z + 2); P.vel.set(0, 0, 0); for (let k = 0; k < 20; k++) window.__b.tick(); const row = window.__ch3.C.act.rows.find((r) => r.id === 'derby-board'); return { vis: D.boardMesh.visible, picked: D.choose('reef'), near: row ? row.near(P) : null }; });
  check('the derby board is not offered before the chapter is done', !board.vis && !board.picked && board.near == null, JSON.stringify(board));
  // tame a new one (as the tame part does at the end), then take it home: still one
  await page.evaluate(() => { const c = window.__ch3; c.ch3.patchRanch({ stallion: { name: 'Pebble', coat: 'teal', energy: 1 } }); c.ch3.setStep('care'); for (let k = 0; k < 40; k++) window.__b.tick(); c.parts.story.hide?.(); });
  check('one stallion once a new one is tamed', (await yours()) <= 1, String(await yours()));
  await page.evaluate(() => { const c = window.__ch3; c.ch3.setStep('derby'); for (let k = 0; k < 40; k++) window.__b.tick(); });
  check('still one at the derby step', (await yours()) <= 1, String(await yours()));
  s = await L.read(page);
  check('the save holds one stallion (the new one)', s.ranch?.stallion?.name === 'Pebble' && !Array.isArray(s.ranch.stallion));
  L.summary(h);
};
