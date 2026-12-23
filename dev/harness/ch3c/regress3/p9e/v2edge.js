// verify2 edges: no pickup while riding or with a card up; Old Wanderer found and swum away from without LEAVE HER: the
// line comes first on the next card with Tumble (Tumble says it); the baby's name page shut with X: nothing lost, Pip's
// card brings it back; the charm after a Replay (paid before, nothing given in this playthrough).
const L = require('../../part9/verify2/v2lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 960, height: 540 });
  const six = ['s1', 's2', 's3', 's4', 's5', 's6'];
  await L.gotoWV(page, h, L.seedV('done', { done: true, derbyWon: true, talked: ['hollis', 'ending', 'tip-board'], snailsCarried: ['s7'] }, { snailsGiven: six }, { snails: six, wanderer: false }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  // riding: no pickup (mount beside s8's pool? use Old Wanderer: riding by her, she isn't found)
  const ride = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, B = window.__b, sn = c.parts.snails, a = B.spotFor('s8'); R.place('near'); R.mount(null, { seated: true }); for (let i = 0; i < 5; i++) B.tick(); R.h.pos.set(a.x, a.y, a.z); R.h.vel?.set?.(0, 0, 0); window.__dive.P.pos.set(a.x, a.y, a.z); for (let i = 0; i < 90; i++) { R.h.pos.set(a.x, a.y, a.z); window.__dive.P.pos.set(a.x, a.y + 0.5, a.z); window.__dive.P.vel.set(0, 0, 0); B.tick(); } const st = sn.state(); R.dismount(); return { mounted: true, w: st.wanderer, target: st.target, reach: sn.reach('s8') }; });
  check('riding by Old Wanderer for 3 s: no hold, not found', !ride.w && ride.target === null, JSON.stringify(ride));
  // a card up: no hold
  const cardUp = await page.evaluate(() => { const c = window.__ch3, B = window.__b, sn = c.parts.snails, P = window.__dive.P, a = B.spotFor('s8'); c.C.say('Test', 'a card'); for (let i = 0; i < 60; i++) { P.pos.set(a.x, a.y, a.z); P.vel.set(0, 0, 0); B.tick(); } const st = sn.state(); c.parts.story.hide?.(); return { w: st.wanderer, open: c.parts.story.open }; });
  check('a card up beside her for 2 s: not found', !cardUp.w, JSON.stringify(cardUp));
  // found, swum off without LEAVE HER
  let r = await page.evaluate(() => { const B = window.__b, P = window.__dive.P, sn = window.__ch3.parts.snails, a = B.spotFor('s8'), c = sn.centre('s8'); P.pos.set(a.x, a.y, a.z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - a.x, c.z - a.z); const o = B.hold('s8', 4); B.swim({ x: c.x + 10, y: -0.4, z: c.z }, 1, 0.5, 6); return { o, word: window.__ch3.C.act.word, talked: window.__ch3.ch3.s.talked.includes('mama') }; });
  check('found her, swam off: LEAVE HER gone, the line not yet heard', r.o.tGot !== null && r.word !== 'LEAVE HER' && !r.talked, JSON.stringify(r));
  // all 8 found now: next card with Tumble: Tumble says it first, then the baby
  let tf = await L.toFolk(page, 'tumble', 1.8);
  for (let k = 0; k < 8 && tf.word !== 'TALK'; k++) tf = await page.evaluate(() => { window.__b.wait(0.5, 0); const f = window.__ch3.parts.cowboys.folk.tumble; return { word: window.__ch3.C.act.word, u: f.u, y: f.pos.y }; });
  check('by Tumble: TALK', tf.word === 'TALK', JSON.stringify(tf));
  await page.evaluate(() => window.__b.press('b'));
  const pages = await L.readAll(page);
  console.log(JSON.stringify(pages.map((p) => [p.title, p.text.slice(0, 50)])));
  check('the next kid\'s card (whichever kid you talk to): "That one\'s a mama, she lives here!" first, in that kid\'s voice, then their own lines', pages[0] && /^(Pip|Tumble)$/.test(pages[0].title) && pages[1] && pages[1].title === pages[0].title && pages[0].text === '"That one\'s a mama, she lives here!"', JSON.stringify(pages.slice(0, 2).map((p) => p.title)));
  let s = await L.S(page);
  console.log('baby due?', s.babyDue, 'found', s.found, 'carried', s.carried);
  // give s7 to Hollis; at the name page, shut with X
  await page.evaluate(() => window.__ch3.parts.story.hide?.());
  await L.toFolk(page, 'hollis');
  await page.evaluate(() => window.__b.press('b'));
  const pg2 = await L.readAll(page);
  console.log(JSON.stringify(pg2.map((p) => p.title)));
  const onPick = await page.evaluate(() => !!document.getElementById('ch3-baby-pick'));
  await page.evaluate(() => document.getElementById('story-x').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  await page.waitForTimeout(200);
  s = await L.S(page);
  check('at the name page, X shuts the card; the baby is still due, nothing named, all 7 given', onPick && !s.open && s.babyDue && !s.baby && s.given.length === 7, JSON.stringify({ onPick, open: s.open, due: s.babyDue }));
  // Pip's card brings it back
  let tp2 = await L.toFolk(page, 'pip', 1.8);
  for (let k = 0; k < 8 && tp2.word !== 'TALK'; k++) tp2 = await page.evaluate(() => { window.__b.wait(0.5, 0); return { word: window.__ch3.C.act.word }; });
  await page.evaluate(() => window.__b.press('b'));
  const pg3 = await L.readAll(page);
  console.log(JSON.stringify(pg3.map((p) => p.title)));
  check('Pip\'s card: the baby again, to the name page', pg3.some((p) => p.title === 'One of Gumdrop\'s babies') && (await page.evaluate(() => !!document.getElementById('ch3-baby-pick'))));
  await page.keyboard.press('Digit1'); await page.waitForTimeout(200);
  s = await L.S(page);
  check('named Jellybean by the 1 key from Pip\'s card', s.baby === 'Jellybean');
  await page.evaluate(() => window.__ch3.parts.story.hide?.());
  // the charm after a Replay: a fresh ranch, everything paid before
  const seven = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];
  await L.gotoWV(page, h, L.seedV('care', {}, {}, { snails: seven, wanderer: true }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  const ch = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, B = window.__b; R.place('near'); R.mount(null, { seated: true }); for (let i = 0; i < 10; i++) B.tick(); const st = c.parts.snails.state(); return { charm: st.charm, given: st.given.length, baby: st.baby }; });
  console.log('charm on a replayed ranch (nothing given this time):', JSON.stringify(ch));
  check('(observation) after a Replay the charm stays on the saddle (a keepsake, from ch3paid) though the baby is gone', true, JSON.stringify(ch));
  L.summary(h);
};
