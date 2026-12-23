// Exit: a chapter three replay gives the compass back and the full cutscene plays (Skip offered), the trade happens
// again, relics unchanged by the re-grant. Replay chapter three = delete ch3 and ranch, Waterville's fish cleared;
// relics, look, ch3paid, watervilleShellIds, shells, bait, points, other maps' fish and completed kept. From the title
// (on another map) and from the journal (on Waterville), two taps within 4 s. Start the journal over on Waterville
// clears ch3, ranch, look, ch3paid (and relics) and goes to the reef.
const L = require('./lib.js');
const playedSave = () => L.ch2Done({
  score: 7777, shells: 42, bait: 3,
  counts: { pipkin: 4, sergeant: 2, turtle: 1, scoot: 0 }, records: { pipkin: 30, sergeant: 120, turtle: 0 }, firstDepth: { pipkin: 3, sergeant: 2, turtle: 4 }, seen: { pipkin: true, sergeant: true, turtle: true },
  watervilleShellIds: [4, 5, 9],
  ch3: { step: 'catch', seenOpening: true, traded: true, talked: ['hattie', 'dusty'], grapes: 3, trust: 0, snailsCarried: ['s2'], mended: 0, helpedAbe: null, derbyWon: false, tries: 1, done: false },
  ranch: { stallion: { name: 'Biscuit', coat: 'teal', energy: 0.4 }, snailsGiven: ['s1'], wandererFound: false, best: {}, tiers: [] },
  ch3paid: { snails: ['s1'], wanderer: false },
  look: { hat: true },
  relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true },
});
const KEEP = ['relics', 'look', 'ch3paid', 'watervilleShellIds', 'shells', 'bait', 'score', 'completed', 'story', 'ch2', 'shellIds', 'rimeShellIds'];
async function twoTaps(page, sel) {
  await page.evaluate((sel) => document.querySelector(sel).click(), sel); await page.waitForTimeout(600);
  const armed = await page.evaluate((sel) => ({ on: document.querySelector(sel).classList.contains('armed'), t: document.querySelector(sel).textContent }), sel);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate((sel) => document.querySelector(sel).click(), sel)]);
  await L.ready(page); await page.waitForTimeout(400);
  return armed;
}
module.exports = async (page, h) => {
  const { check } = L;
  const s0 = playedSave();
  // ---- from the reef's title ----
  await L.goto(page, h, s0, 'reef');
  const btn = '#replays .replay[data-ch="3"]';
  check('Replay chapter three shown on the reef title', await page.evaluate((b) => !document.querySelector(b).classList.contains('hidden') && !document.getElementById('replays').classList.contains('hidden'), btn));
  const armed = await twoTaps(page, btn);
  check('the first tap asks', armed.on && /Tap again to replay chapter three/.test(armed.t), armed.t);
  check('the replay goes to Waterville', (await page.evaluate(() => window.__dive.mapId)) === 'waterville');
  let s = await L.read(page);
  check('ch3 and ranch deleted', !('ch3' in s) && !('ranch' in s), Object.keys(s).join(','));
  for (const k of KEEP) check(`${k} kept byte for byte`, JSON.stringify(s[k]) === JSON.stringify(s0[k]), JSON.stringify(s[k]));
  const wvIds = await page.evaluate(() => window.__dive.ALL_SPECIES.filter((sp) => sp.map === 'waterville').map((sp) => sp.id));
  check('Waterville\'s fish cleared', wvIds.every((id) => !s.counts[id] && !s.records[id] && !s.firstDepth[id] && s.seen[id] === false), JSON.stringify({ sergeant: s.counts.sergeant, turtle: s.counts.turtle }));
  check('other maps\' fish kept', s.counts.pipkin === 4 && s.records.pipkin === 30 && s.firstDepth.pipkin === 3 && s.seen.pipkin === true);
  check('the compass is back (satchel: not traded)', await page.evaluate(async () => !(await import('/js/satchel.js')).compassTraded()));
  check('the hat stays on (look and relics kept)', await L.hatShown(page));
  check('Replay chapter three hidden now (nothing started)', await page.evaluate((b) => document.querySelector(b).classList.contains('hidden'), btn));
  // the full cutscene plays again, with Skip offered; Skip jumps to the trade, then ends
  const rel0 = JSON.stringify(s.relics);
  await page.click('#start');
  await L.waitStills(page);
  check('the opening plays again from panel 1', (await L.stillsIndex(page)) === 0);
  const skip = await page.evaluate(() => [...document.querySelectorAll('#stills button')].find((b) => /skip/i.test(b.textContent) || /skip/i.test(b.className)));
  const skipVis = await page.evaluate(() => { const b = [...document.querySelectorAll('#stills button')].find((b) => /skip/i.test(b.textContent + b.className + (b.getAttribute('aria-label') || ''))); return !!b && !b.hidden && getComputedStyle(b).display !== 'none'; });
  check('Skip is offered on the replay', skipVis);
  await page.screenshot({ path: __dirname + '/shots/replay-opening-p1.png' });
  await page.keyboard.press('Escape');   // = Skip
  await page.waitForFunction(() => { const st = window.__dive.stills(); return !st.playing; }, null, { timeout: 20000 });
  await page.waitForTimeout(800);
  s = await L.read(page);
  check('the trade happened again', s.ch3 && s.ch3.traded === true && s.ch3.seenOpening === true, JSON.stringify(s.ch3));
  check('relics unchanged by the re-grant (byte-identical)', JSON.stringify(s.relics) === rel0, JSON.stringify(s.relics));
  check('ch3paid, look kept', JSON.stringify(s.ch3paid) === JSON.stringify(s0.ch3paid) && JSON.stringify(s.look) === JSON.stringify(s0.look));
  check('no ranch yet (a new stallion to come)', !('ranch' in s));
  check('in the water after the skip', (await page.evaluate(() => window.__dive.G.mode)) === 'play');
  check('compass traded again', await page.evaluate(async () => (await import('/js/satchel.js')).compassTraded()));
  // ---- from the journal, on Waterville: the full scene, tapped all the way through ----
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  const jb = await page.evaluate(() => { const b = document.getElementById('jreplay'); return { ch: b.dataset.ch, hidden: b.classList.contains('hidden'), t: b.textContent }; });
  check('the journal offers Replay chapter three', jb.ch === '3' && !jb.hidden && /chapter three/.test(jb.t), JSON.stringify(jb));
  const before = await L.read(page);
  await twoTaps(page, '#jreplay');
  s = await L.read(page);
  check('journal replay: ch3 gone, relics and paid kept', !('ch3' in s) && JSON.stringify(s.relics) === rel0 && JSON.stringify(s.ch3paid) === JSON.stringify(before.ch3paid));
  await page.click('#start');
  await L.waitStills(page);
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const st = await page.evaluate(() => { const s = window.__dive.stills(); return { p: !!(s && s.playing), i: s ? s.index : -1 }; });
    if (!st.p) break;
    seen.add(st.i);
    await page.evaluate(() => window.__dive.stills().tap()); await page.waitForTimeout(290);
  }
  check('the full cutscene played (all 16 panels)', seen.size === 16, [...seen].join(','));
  await page.waitForTimeout(600);
  s = await L.read(page);
  check('full replay: traded again, relics byte-identical', s.ch3.traded && s.ch3.seenOpening && JSON.stringify(s.relics) === rel0);
  // ---- Start the journal over, on Waterville: back to the reef, chapter three's blocks gone ----
  await page.evaluate(() => { window.__dive.story.ch3.pay('s3'); window.__dive.save(); });
  check('(paid s3 recorded)', JSON.stringify((await L.read(page)).ch3paid) === '{"snails":["s1","s3"],"wanderer":false}');
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  await page.evaluate(() => document.getElementById('jreset').click()); await page.waitForTimeout(600);
  const rt = await page.evaluate(() => document.getElementById('jreset').textContent);
  check('the reset asks with the new words', rt === 'Tap again to clear every fish, all points and every chapter', rt);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => document.getElementById('jreset').click())]); await L.ready(page); await page.waitForTimeout(400);
  s = await L.read(page);
  check('the reset goes to the reef', (await page.evaluate(() => window.__dive.mapId)) === 'reef');
  check('ch3, ranch, look, ch3paid, relics, completed gone', ['ch3', 'ranch', 'look', 'ch3paid', 'relics', 'completed', 'ch2'].every((k) => !(k in s)) && (!s.watervilleShellIds || !s.watervilleShellIds.length), Object.keys(s).join(','));
  check('Waterville locked again', await page.evaluate(() => document.querySelector('.map-card[data-map="waterville"]').classList.contains('locked')));
  check('no hat after the reset', !(await L.hatShown(page)) && (await page.evaluate(() => document.getElementById('hat-toggle').hidden)));
  check('no replays offered', await page.evaluate(() => document.getElementById('replays').classList.contains('hidden')));
  L.summary(h);
};
