// Exit: "Pearl shells are paid once per snail, even across a replay" and "Snails given and Old Wanderer found stay that
// way on Replay". Carrying two, talk to Hollis: the kids name them (Gumdrop, Captain), the pictures show the keeping,
// 5 pearl shells each, saved (ch3paid). Talk again: nothing more. Reload: the tank keeps them. Replay chapter three:
// ch3 and ranch go (the snails back in their spots, the tank empty: the design's Replay), ch3paid stays; the same two
// found and given again are named again, and pay nothing; a third, never paid, pays 5.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await L.gotoWV(page, h, L.seed9({ snailsCarried: ['s1', 's2'] }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  let s = await L.sst(page);
  check('carrying two: the snail pip shows "2"', await page.evaluate(() => { const p = document.getElementById('ch3-snail-pips'); return !p.classList.contains('hidden') && p.querySelector('b').textContent === '2'; }), JSON.stringify(s.carried));
  const sh0 = s.shells;
  // swim up by Hollis and TALK (BUBBLE)
  const H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.hollis);
  await L.put(page, H.x, -0.3, H.z - 2.2, 0, 0, 30);
  const w = await page.evaluate(() => window.__ch3.C.act.word);
  await page.evaluate(() => { window.__b.press('b'); for (let i = 0; i < 6; i++) window.__b.tick(); });
  const pages = await L.readCard(page);
  s = await L.sst(page);
  console.log(JSON.stringify(pages.map((p) => p.title + ': ' + p.text.slice(0, 60))));
  check('TALK by Hollis while carrying opens the giving card', w === 'TALK' && pages.length >= 4, w + ' ' + pages.length);
  check('the kids name them in turn: Gumdrop, Captain', pages.some((p) => p.title === 'Gumdrop') && pages.some((p) => p.title === 'Captain'));
  check('Pip and Tumble\'s lines are the design\'s', pages.some((p) => p.text.includes('Is it a boy snail or a girl snail?')) && pages.some((p) => p.text.includes("It's a SNAIL snail.")) && pages.some((p) => p.text.includes('No sea grapes, those are for the stallions!')));
  check('given: into the tank, out of your flippers, the pip gone', s.given.join() === 's1,s2' && s.carried.length === 0 && await page.evaluate(() => document.getElementById('ch3-snail-pips').classList.contains('hidden')), JSON.stringify(s.given));
  check('5 pearl shells each: +10', s.shells === sh0 + 10, `${sh0} -> ${s.shells}`);
  let sv = await L.read(page);
  check('saved: ch3paid.snails [s1, s2], ranch.snailsGiven, the shells', JSON.stringify(sv.ch3paid?.snails) === '["s1","s2"]' && sv.ranch.snailsGiven.join() === 's1,s2' && sv.shells === s.shells, JSON.stringify(sv.ch3paid) + ' ' + sv.shells);
  // talk again: his usual words, nothing paid
  await page.evaluate(() => { window.__ch3.parts.story.hide(); window.__b.tick(); window.__b.press('b'); for (let i = 0; i < 6; i++) window.__b.tick(); });
  const again = await L.readCard(page);
  s = await L.sst(page);
  check('talking again pays nothing more', s.shells === sh0 + 10 && !again.some((p) => p.title === 'Gumdrop'), JSON.stringify(again.map((p) => p.title)));
  // the tank, seen from the water: the two kept ones shown
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await L.put(page, -3.5, -2.2, 24, 0, 0, 10);   // (dived once: coming up, the camera comes up out of the water)
  await L.put(page, -3.5, -0.3, 24, 0, 0, 2);
  await page.evaluate(() => window.__b.wait(1.5, 0));
  s = await L.sst(page);
  const above = await page.evaluate(() => [window.__dive.topside.above, +window.__dive.camera.position.y.toFixed(2)]);
  check('the tank shows from the top of the water, the two kept ones in it', above[0] && s.tank && s.inTank.filter(Boolean).length === 2, JSON.stringify(above) + JSON.stringify(s.inTank));
  // reload: they stay given
  await page.reload(); await L.ready(page); await L.dive(page, 'snorkel'); await L.setup(page);
  s = await L.sst(page);
  check('reload: still given, still paid, the wild spots of s1 and s2 empty', s.given.join() === 's1,s2' && s.paid.snails.join() === 's1,s2' && !s.shown[0] && !s.shown[1] && s.shells === sh0 + 10, JSON.stringify(s));
  // Replay chapter three
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => window.__dive.replayChapter(3))]);
  await L.ready(page); await page.waitForTimeout(400);
  sv = await L.read(page);
  check('replay: ch3 and ranch gone, ch3paid kept', !('ch3' in sv) && !('ranch' in sv) && JSON.stringify(sv.ch3paid?.snails) === '["s1","s2"]', JSON.stringify(sv.ch3paid));
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.snails, null, { timeout: 60000 });
  await page.click('#start');
  await L.waitStills(page); await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 20000 });
  await page.evaluate((o) => window.__dive.setOutfit(o), 'snorkel'); await L.setup(page);
  s = await L.sst(page);
  check('after replay: every snail back in its spot, the tank empty', s.shown.every(Boolean) && s.given.length === 0 && !s.wanderer && s.inTank.every((x) => !x), JSON.stringify(s));
  const sh1 = s.shells;
  // find s1 again (hold still beside it), and s3; give both
  for (const id of ['s1', 's3']) {
    const c = await page.evaluate((id) => { const S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === id), c = S.centre(id); return { x: c.x + s.up.x * 0.75, y: Math.min(-0.3, c.y + s.up.y * 0.75), z: c.z + s.up.z * 0.75 }; }, id);
    await L.put(page, c.x, c.y, c.z, 0, 0, 2);
    await page.evaluate(() => window.__b.wait(2.2, 0));
  }
  s = await L.sst(page);
  check('found again (hold still): s1 and s3 carried', s.carried.join() === 's1,s3', JSON.stringify(s.carried));
  await page.evaluate(() => { window.__ch3.parts.story.hide(); });
  await L.put(page, H.x, -0.3, H.z - 2.2, 0, 0, 30);
  await page.evaluate(() => { window.__b.press('b'); for (let i = 0; i < 6; i++) window.__b.tick(); });
  const p2 = await L.readCard(page);
  s = await L.sst(page);
  console.log(JSON.stringify(p2.map((p) => p.title)));
  check('given again: named again from Gumdrop', p2.some((p) => p.title === 'Gumdrop') && p2.some((p) => p.title === 'Captain'));
  check('s1 pays nothing the second time round; s3 (never paid) pays 5', s.shells === sh1 + 5 && s.paid.snails.join() === 's1,s2,s3', `${sh1} -> ${s.shells} ${JSON.stringify(s.paid)}`);
  sv = await L.read(page);
  check('saved after: ch3paid [s1, s2, s3], given [s1, s3]', JSON.stringify(sv.ch3paid?.snails) === '["s1","s2","s3"]' && sv.ranch.snailsGiven.join() === 's1,s3');
  L.summary(h);
};
