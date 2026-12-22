// part 7c copy: the folk swim now (docs/CHAPTER3.md 'Decided' 10); a swimmer (Dusty, the kids) comes up to the surface
// to talk once you are by them, so this waits for that (about a second) where the original talked at once.
// Part 4 saves: a Waterville dive with talking (the hello, Dusty, the board, a rider) leaves ch2, relics, story,
// shellIds, rimeShellIds, completed, ch2clam, brinewick byte for byte; the only thing chapter three wrote is `ch3`
// (step and talked), in the design's shape with no new keys; `ranch` and `ch3paid` are not invented; a dive with no
// talking writes nothing of chapter three into a save that had none.
// node harness.js ch3c/part4/bytes.js [--mobile]
const L = require('../../../part4/lib.js');
const KEEP = ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed', 'ch2clam', 'brinewick', 'look'];
const SHAPE = ['step', 'seenOpening', 'traded', 'talked', 'grapes', 'trust', 'snailsCarried', 'mended', 'helpedAbe', 'derbyWon', 'tries', 'done'];
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const save0 = {
    score: 4321, shells: 17, counts: { pipkin: 3, krill: 2 }, records: { pipkin: 22, krill: 9 }, firstDepth: { pipkin: 2, krill: 3 }, seen: { pipkin: true, krill: true }, bait: 2, outfit: 'snorkel', muted: false,
    story: { step: 5, done: true, hints: 1 }, shellIds: [3, 1, 4, 15, 9], rimeShellIds: [2, 6, 5],
    ch2: { step: 'done', clues: ['floe', 'wall', 'stone'], met: true, held: [], placed: [], wrong: 1, key: true, done: true },
    relics: { compass: true, tooth: true, horn: true, lens: true, key: true, hat: true, saddle: true, bridle: true }, ch2clam: { open: true, placed: ['a', 'b', 'c'] }, brinewick: 'went',
    completed: { ch1: true, ch2: true }, look: { hat: true },
    ch3: { step: 'arrive', seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false },
  };
  const want = Object.fromEntries(KEEP.map((k) => [k, JSON.stringify(save0[k])]));
  const read = () => page.evaluate((KEEP) => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); return { s: Object.fromEntries(KEEP.map((k) => [k, JSON.stringify(s[k])])), ch3: s.ch3, keys: Object.keys(s), ranch: 'ranch' in s, paid: 'ch3paid' in s }; }, KEEP);
  const same = (got, when) => { const bad = KEEP.filter((k) => got.s[k] !== want[k]); L.check(`${when}: ${KEEP.join(', ')} byte-identical`, bad.length === 0, bad.map((k) => `${k}: ${got.s[k]} vs ${want[k]}`).join(' | ')); };
  await L.goto(page, h, save0, 'waterville');
  await L.dive(page);
  let r = await read(); same(r, 'after the dive starts');
  L.check('nothing of chapter three changed yet', JSON.stringify(r.ch3) === JSON.stringify(save0.ch3), JSON.stringify(r.ch3));
  // the hello, Dusty, the board, a rider
  const near = async (id, dz) => { const f = await L.who(page, id); await L.put(page, f.ax, Math.min(-0.4, f.ay + 0.6), f.az + dz, 0); if (id === 'dusty') await L.run(page, 2); };
  await near('hattie', -10); await page.evaluate(() => window.__ch3.parts.story.hide());
  await near('dusty', -2.5); await page.keyboard.press('KeyE'); await page.waitForTimeout(200); await page.evaluate(() => window.__ch3.parts.story.hide());
  const b = await page.evaluate(() => window.__dive.world.landmarks.pier.board);
  await L.put(page, b.x, -0.4, b.z + 2.5, Math.PI);
  await page.evaluate(() => { const m = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].find((x) => /board/.test(x.getAttribute('aria-label'))); m.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch' })); });
  await page.waitForTimeout(200);
  let c = await L.card(page);
  L.check('the rules board, tapped: five rules', c && c.title === 'Ma Hattie\'s ranch rules' && ['Critters eat before cowpokes do.', 'Gentle hands, quiet voice.', 'Take some, leave some.', 'Everybody helps, everybody eats.', 'Win fair, lose kind.'].every((t) => c.text.includes(t)), JSON.stringify(c));
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await near('sunny', 2); await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
  c = await L.card(page);
  L.check('Sunny, asked: the hat', c && c.title === 'Sunny Marlow' && c.text === '"That hat... nah. Couldn\'t be."', JSON.stringify(c));
  r = await read(); same(r, 'after talking');
  L.check('ch3: step grapes; talked hello, hattie, dusty, board, sunny', r.ch3.step === 'grapes' && JSON.stringify(r.ch3.talked) === '["hello","hattie","dusty","board","sunny"]', JSON.stringify(r.ch3));
  L.check('ch3 keeps the design\'s shape: no new keys', JSON.stringify(Object.keys(r.ch3)) === JSON.stringify(SHAPE), JSON.stringify(Object.keys(r.ch3)));
  const rest = { ...r.ch3, step: 'arrive', talked: [] };
  L.check('and nothing else in ch3 moved', JSON.stringify(rest) === JSON.stringify(save0.ch3), JSON.stringify(rest));
  L.check('no ranch, no ch3paid invented; no other new top-level key', !r.ranch && !r.paid && r.keys.every((k) => k in save0 || ['watervilleShellIds'].includes(k)), JSON.stringify(r.keys));
  // Main menu (a save and a reload), then again
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => document.getElementById('jhome').click())]); await L.ready(page); await page.waitForTimeout(500);
  r = await read(); same(r, 'after Main menu (reload)');
  L.check('ch3 as it was', r.ch3.step === 'grapes' && r.ch3.talked.length === 5, JSON.stringify(r.ch3));
  // a save with no chapter three at all: a dive with no talking writes none of it
  const old = { score: 120, shells: 2, counts: { pipkin: 1 }, records: { pipkin: 12 }, story: { step: 5, done: true, hints: 0 }, shellIds: [0], ch2: { done: true, step: 'done' }, relics: { compass: true, key: true }, completed: { ch1: true, ch2: true } };
  await L.goto(page, h, old, 'waterville'); await L.dive(page); await L.run(page, 5);
  await page.evaluate(() => window.__dive.save());
  const o = await page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
  L.check('an old save, a quiet dive: no ch3, ranch or ch3paid written; ch2 and relics as they were', !('ch3' in o) && !('ranch' in o) && !('ch3paid' in o) && JSON.stringify(o.ch2) === JSON.stringify(old.ch2) && JSON.stringify(o.relics) === JSON.stringify(old.relics), JSON.stringify(Object.keys(o)));
  L.summary(h);
};
