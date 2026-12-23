// verify3: old saves load. (1) A pre-chapter-3 save from a completed chapter 2, as the live game writes it: the title
// loads it without rewriting it, offers Waterville, and the first Dive in plays the opening (no Skip the first time),
// then the story starts at 'arrive'; no board, no ending card. (2) A part 8/9-era finished save (done, ribbon, coral
// best only, no tiers, the ending unread): it loads, the card shows once, the board then offers all three, tiers empty.
const V = require('./v3lib.js');
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = V;
  await V.guard(page);
  const old = JSON.stringify(V.ch2Done({ counts: { pipkin: 3 }, records: { pipkin: 22 }, firstDepth: { pipkin: 3 }, seen: { pipkin: true }, bait: 2, outfit: 'snorkel', muted: false }));
  await V.goto(page, h, old, 'waterville');
  await page.waitForTimeout(800);
  const raw1 = await V.raw(page);
  check('the old save is not rewritten on load (byte for byte)', raw1 === old, raw1 === old ? '' : raw1.slice(0, 200));
  const t = await page.evaluate(() => ({ map: window.__dive.mapId, mode: window.__dive.G.mode, wv: [...document.querySelectorAll('[data-map="waterville"]')].map((e) => e.className + '|' + e.textContent.trim().slice(0, 40)) }));
  check('Waterville loads on the title', t.map === 'waterville' && t.mode !== 'play', JSON.stringify(t));
  await page.click('#start');
  await V.waitStills(page);
  const skip0 = await page.evaluate(() => { const s = document.querySelector('#stills .st-skip'); return !!s && !s.hidden; });
  check('the first Dive in plays the opening, no Skip the first time', !skip0);
  await V.tapTo(page, Infinity, 300);
  await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 30000 });
  await page.waitForTimeout(800);
  const a = await page.evaluate(() => { const c = window.__ch3; return { step: c.ch3.s.step, board: c.parts.derby.boardMesh.visible, end: c.parts.end.open }; });
  check('story at arrive; no board; no ending card', a.step === 'arrive' && !a.board && !a.end, JSON.stringify(a));
  const sv = await V.read(page);
  check('the save keeps chapter 1 and 2 as they were', JSON.stringify(sv.ch2) === JSON.stringify(JSON.parse(old).ch2) && JSON.stringify(sv.story) === JSON.stringify(JSON.parse(old).story) && sv.counts.pipkin === 3 && sv.completed.ch2 && !sv.completed.ch3, JSON.stringify(sv.completed));
  // (2) a part 8/9-era finished save
  const s8 = L.seedDone(); s8.ch3.talked = s8.ch3.talked.filter((x) => x !== 'ending'); delete s8.ranch.tiers; s8.ranch.best = { coral: { place: 1, time: 150.5 } };
  await L.gotoWV(page, h, s8); await L.dive(page, 'snorkel'); await L.setup(page);
  await page.waitForFunction(() => window.__ch3.parts.end.open, null, { timeout: 15000 });
  await page.evaluate(() => window.__ch3.parts.end.hide());
  const b = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; D.openBoard(); return { tiers: c.ch3.ranch.tiers, picks: [...document.querySelectorAll('#ch3-tier-pick button')].map((x) => x.textContent) }; });
  check('a part 8/9 done save: card once, then the board with all three, tiers empty', b.picks.length === 3 && Array.isArray(b.tiers) && b.tiers.length === 0 && /2:30\.5/.test(b.picks[0]), JSON.stringify(b));
  V.summary(h);
};
