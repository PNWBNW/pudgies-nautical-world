// verify2 old saves: (1) a save from a finished chapter 2 that never met chapter 3, as the live game writes it: on the
// reef it loads with Waterville open and no chapter 3 file fetched (snails.js never on the reef or the Rime Coast), the
// save written back unchanged; on Waterville the opening plays (Skip), the snails are all there and one can be picked up.
// (2) an early chapter 3 save written before part 9 (no snail fields at all, an odd ranch) loads, and the quest works.
const L = require('./v2lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const req = [];
  page.on('request', (r) => { const u = r.url(); if (/\/js\//.test(u)) req.push(u.replace(/^.*\/js\//, '')); });
  await page.setViewportSize({ width: 960, height: 540 });
  const old = L.ch2Done();
  const raw0 = JSON.stringify(old);
  await L.goto(page, h, old, 'reef');
  await page.waitForTimeout(800);
  check('reef: no chapter 3 part fetched (snails.js, chapter3.js)', !req.some((u) => /snails|chapter3|ch3story|cowboys/.test(u)), req.filter((u) => /ch3|snail/.test(u)).join(','));
  check('reef: Waterville open on the title', await page.evaluate(() => !document.querySelector('.map-card[data-map="waterville"]').classList.contains('locked')));
  check('reef: the old save is byte-identical after load', (await L.raw(page)) === raw0);
  req.length = 0;
  await L.setMap(page, 'rime'); await page.waitForTimeout(500);
  check('Rime Coast: no chapter 3 part fetched', !req.some((u) => /snails|chapter3/.test(u)), req.filter((u) => /ch3|snail/.test(u)).join(','));
  await L.setMap(page, 'waterville');
  check('Waterville: snails.js loaded', req.some((u) => /snails\.js/.test(u)));
  await page.click('#start');
  await L.waitStills(page);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  const skipped = await page.evaluate(() => !window.__dive.stills().playing);
  console.log('Escape skipped the first-time opening?', skipped);
  if (!skipped) await L.tapTo(page, Infinity, 300);
  await page.waitForFunction(() => !window.__dive.stills().playing, null, { timeout: 30000 });
  await page.waitForTimeout(600);
  await page.evaluate(() => { window.__dive.setOutfit('snorkel'); window.__dive.input.state.enabled = true; });
  await L.v2(page);
  let s = await L.S(page);
  check('the opening seen: the snails all on their rocks, nothing given, nothing paid', s.shown.every(Boolean) && !s.given.length && !s.paid.snails.length && !s.paid.wanderer, JSON.stringify(s.paid));
  let r = await page.evaluate(() => { const B = window.__b, P = window.__dive.P, sn = window.__ch3.parts.snails, a = B.spotFor('s2'), c = sn.centre('s2'); P.pos.set(a.x, a.y, a.z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - a.x, c.z - a.z); return B.hold('s2', 4); });
  let sv = await L.read(page);
  check('a first chapter 3 dive from an old save: s2 picked up and saved (ch3.snailsCarried)', r.tGot !== null && sv.ch3 && JSON.stringify(sv.ch3.snailsCarried) === '["s2"]', JSON.stringify(sv.ch3 && sv.ch3.snailsCarried));
  check('chapters 1 and 2 kept byte for byte', JSON.stringify(sv.story) === JSON.stringify(old.story) && JSON.stringify(sv.ch2) === JSON.stringify(old.ch2) && JSON.stringify(sv.completed) === JSON.stringify(old.completed));
  // (2) an early chapter 3 save: no snail fields, ranch missing snailsGiven, wandererFound a string, no ch3paid
  const early = L.ch2Done({ relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true }, look: { hat: true },
    ch3: { step: 'care', seenOpening: true, traded: true, talked: ['hello', 'hattie', 'dusty'], grapes: 2, trust: 1 },
    ranch: { stallion: { name: 'Biscuit', coat: 'teal', energy: 0.5 }, wandererFound: 'yes' } });
  await L.goto(page, h, early, 'waterville');
  await L.dive(page, 'snorkel'); await L.v2(page);
  s = await L.S(page);
  check('an early ch3 save loads: nothing carried, nothing given, the quest open', !s.carried.length && !s.given.length && s.shown.every(Boolean), JSON.stringify({ w: s.wanderer }));
  r = await page.evaluate(() => { const B = window.__b, P = window.__dive.P, sn = window.__ch3.parts.snails, a = B.spotFor('s5'), c = sn.centre('s5'); P.pos.set(a.x, a.y, a.z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - a.x, c.z - a.z); return B.hold('s5', 4); });
  check('... and a snail can be picked up', r.tGot !== null, JSON.stringify(r));
  sv = await L.read(page);
  check('... the stallion and step kept', sv.ranch.stallion.name === 'Biscuit' && sv.ch3.step === 'care', JSON.stringify(sv.ranch));
  L.summary(h);
};
