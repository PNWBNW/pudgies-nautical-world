// verify1: old saves (pre chapter 3) load on every map; chapters' bytes kept; snorkel dive on Waterville after the opening.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const mobile = process.argv.includes('--mobile');
  if (mobile) await page.setViewportSize({ width: 844, height: 390 });
  const old = L.ch2Done();   // a finished chapter two, no ch3 / ranch / look / ch3paid keys
  const KEEP = ['story', 'ch2', 'relics', 'shellIds', 'rimeShellIds', 'completed', 'shells', 'score'];
  for (const map of ['reef', 'rime']) {
    await L.goto(page, h, old, map);
    const t = await page.evaluate(() => ({ map: window.__dive.mapId, cards: [...document.querySelectorAll('.map-card')].map((c) => [c.dataset.map, c.classList.contains('locked') || c.disabled, getComputedStyle(c.querySelector('.mlock') || c).display]), reps: [...document.querySelectorAll('#replays .replay:not(.hidden)')].map((b) => b.dataset.ch), hat: !document.getElementById('hat-toggle').hidden }));
    check(`old save on ${map}: title up, replays one and two, no hat toggle`, t.map === map && t.reps.join() === '1,2' && !t.hat, JSON.stringify(t));
    await L.startDive(page, 'snorkel'); await page.keyboard.down('w'); await page.waitForTimeout(2500); await page.keyboard.up('w');
    await page.evaluate(() => window.__dive.save()); const s = await L.read(page);
    const same = KEEP.filter((k) => JSON.stringify(s[k]) !== JSON.stringify(old[k]));
    check(`old save on ${map}: a dive keeps ${KEEP.join(', ')} identical; no ch3 keys appear`, same.length === 0 && !('ch3' in s) && !('ranch' in s) && !('look' in s), JSON.stringify({ same, keys: Object.keys(s) }));
  }
  // very old saves
  for (const [nm, sv] of [['score only', { score: 10 }], ['ch1 midway', { score: 10, shells: 1, story: { step: 2, done: false, hints: 0 } }], ['garbage', '{not json'], ['ch2 midway', { score: 500, shells: 9, story: { ...L.CH1 }, completed: { ch1: true }, ch2: { step: 'pups', clues: ['c1'], met: true, held: ['compass'], placed: [], wrong: 0, key: false, done: false }, relics: { compass: true } }]]) {
    await L.goto(page, h, sv, 'waterville');   // asks for Waterville without the right to it
    const t = await page.evaluate(() => ({ map: window.__dive.mapId, mode: window.__dive.G.mode }));
    check(`${nm}: loads, Waterville not open (on ${t.map})`, t.map !== 'waterville' && t.mode === 'title', JSON.stringify(t));
    await L.startDive(page, 'snorkel'); await page.waitForTimeout(800);
    check(`${nm}: dives`, await page.evaluate(() => window.__dive.G.mode === 'play'));
  }
  // Waterville on the old save: the real tap, the opening tapped through, then a snorkel swim
  await L.goto(page, h, old, 'waterville');
  check('old save: Waterville opens', await page.evaluate(() => window.__dive.mapId === 'waterville'));
  await page.evaluate(() => document.querySelector('.outfit-card[data-outfit="snorkel"]').click());
  const b = await page.locator('#start').boundingBox(); if (mobile) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await L.waitStills(page); await L.tapTo(page, Infinity);
  await page.waitForFunction(() => window.__dive.G.mode === 'play', null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const p0 = await page.evaluate(() => ({ outfit: window.__dive.P.outfit, pos: window.__dive.P.pos.toArray(), air: window.__dive.P.air, hat: window.__dive.penguin.hat.visible }));
  if (mobile) { // left stick: drag on the left half
    await page.evaluate(() => { const c = document.querySelector('canvas'); const mk = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true })); mk('pointerdown', 150, 260); mk('pointermove', 150, 200); window.__up = () => mk('pointerup', 150, 200); });
    await page.waitForTimeout(3000); await page.evaluate(() => window.__up());
  } else { await page.keyboard.down('w'); await page.waitForTimeout(3000); await page.keyboard.up('w'); }
  const p1 = await page.evaluate(() => ({ pos: window.__dive.P.pos.toArray(), air: window.__dive.P.air, mode: window.__dive.G.mode, info: [window.__dive.renderer.info.render.triangles, window.__dive.renderer.info.render.calls] }));
  const moved = Math.hypot(p1.pos[0] - p0.pos[0], p1.pos[1] - p0.pos[1], p1.pos[2] - p0.pos[2]);
  console.log('waterville snorkel:', JSON.stringify(p0), JSON.stringify(p1), moved.toFixed(1));
  check('Waterville on the snorkel: swims (moved), still playing, hat on', p0.outfit === 'snorkel' && moved > 2 && p1.mode === 'play' && p0.hat, moved.toFixed(2));
  await page.screenshot({ path: `${__dirname}/shots/waterville-swim${mobile ? '-m' : ''}.png` });
  const s = await L.read(page);
  const same = KEEP.filter((k) => k !== 'relics' && JSON.stringify(s[k]) !== JSON.stringify(old[k]));
  check('after the opening and a swim: story, ch2, shellIds, rimeShellIds, completed, shells, score identical; relics gained only hat, saddle, bridle (compass traded as designed)', same.length === 0 && s.relics.hat && s.relics.saddle && s.relics.bridle && ['tooth', 'horn', 'lens', 'key'].every((k) => s.relics[k] === true), JSON.stringify({ same, relics: s.relics, ch3: s.ch3 }));
  // back to the reef and the Rime with the new save: still fine
  for (const map of ['reef', 'rime']) { await L.setMap(page, map); await L.startDive(page, 'snorkel'); await page.waitForTimeout(1000); check(`then ${map} with the chapter-three save: dives`, await page.evaluate((m) => window.__dive.mapId === m && window.__dive.G.mode === 'play', map)); }
  L.summary(h);
};
