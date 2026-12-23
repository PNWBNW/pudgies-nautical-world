// part 7c copy: the folk swim now (docs/CHAPTER3.md 'Decided' 10); a swimmer (Dusty, the kids) comes up to the surface
// to talk once you are by them, so this waits for that (about a second) where the original talked at once.
// Part 4 exit: no card opens untapped except Ma Hattie's first hello. Two minutes and more of game time swimming past
// every cowboy, the kids, the three riders and the rules board, close enough to talk, with no tap and no key: the one
// card that ever shows is the hello. (Then the same tour again after a reload: no card at all.)
// node harness.js ch3c/part4/quiet.js [--mobile]
const L = require('../../../part4/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const watch = () => page.evaluate(() => { window.__cards = []; const c = document.getElementById('story'); let was = true; new MutationObserver(() => { const hid = c.classList.contains('hidden'); if (was && !hid) window.__cards.push(document.getElementById('story-title').textContent); was = hid; }).observe(c, { attributes: true, attributeFilter: ['class'] }); });
  const tour = async () => {
    let t = 0, inRange = [];
    const stay = async (name, x, y, z, secs) => { await L.put(page, x, y, z, 0, 0, 10); await L.run(page, secs); t += secs + 0.33; const s = await L.st(page); inRange.push(name + ':' + (s.word || '-') + '/' + s.marks.length + (s.open ? '(card)' : '')); };
    const sp = await page.evaluate(() => window.__dive.world.landmarks.spawn);
    await stay('spawn', sp.x, -0.4, sp.z, 6);
    for (const id of ['hattie', 'dusty', 'hollis', 'pip', 'tumble']) { const f = await L.who(page, id); await stay(id + ' far', f.ax, Math.min(-0.4, f.ay), f.az - 10, 4); await stay(id, f.ax, Math.min(-0.4, f.ay + 1), f.az - 2.5, 10); }
    const b = await page.evaluate(() => window.__dive.world.landmarks.pier.board);
    await stay('board', b.x, -0.4, b.z + 2.5, 10); await stay('board south', b.x, -0.4, b.z - 4, 6);
    for (const id of ['sunny', 'rosa', 'abe']) for (let k = 0; k < 7; k++) { const f = await L.who(page, id); await stay(id, f.x + 2, Math.min(-0.4, f.y), f.z + 1.5, 1.5); }
    return { t, inRange };
  };
  await L.gotoWV(page, h);
  await watch();
  await L.dive(page);
  let r = await tour();
  let cards = await page.evaluate(() => window.__cards);
  console.log('in range', r.inRange.join(' '));
  L.check(`${Math.round(r.t)} s of game time past everyone, no taps: at least 120 s`, r.t >= 120);
  L.check('everyone was in talking range on the way (TALK showed for all eight; the board showed its mark)', ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe'].every((id) => r.inRange.some((s) => s.startsWith(id + ':TALK'))) && r.inRange.some((s) => /^board:.*\/[1-3]/.test(s)), r.inRange.join(' '));
  L.check('the only card that opened is Ma Hattie\'s hello, once', cards.length === 1 && cards[0] === 'Ma Hattie Marlow', JSON.stringify(cards));
  let s = await L.st(page);
  L.check('nothing was learned but the hello', s.step === 'arrive' && JSON.stringify(s.talked) === '["hello","hattie"]', JSON.stringify(s.talked));
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await watch();
  await L.dive(page);
  r = await tour();
  cards = await page.evaluate(() => window.__cards);
  L.check(`after a reload, ${Math.round(r.t)} s more: no card at all`, cards.length === 0, JSON.stringify(cards));
  L.summary(h);
};
