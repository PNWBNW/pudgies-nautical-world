// Exit: "Old Wanderer can't be carried, and finding her pays once". She lives in the first snail pool, her babies on
// the rock round her. Hold still by her: her babies curl round her, she stays put; she counts as found (5 pearl shells,
// once), and BUBBLE reads LEAVE HER. Press it: the nearer of Pip and Tumble, "That one's a mama, she lives here!".
// Again: nothing paid. Reload: still found. Replay: found again pays nothing (ch3paid.wanderer). Never pressed: the
// line comes with the next card from Hollis, Pip or Tumble. No baby of hers can be carried.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await L.gotoWV(page, h, L.seed9({}));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const by = (off = 0.9) => page.evaluate((off) => {
    const d = window.__dive, P = d.P, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === 's8'), c = S.centre('s8');
    const x = c.x + 1.0 * off, z = c.z + 0.7 * off, y = Math.min(-0.5, c.y + 0.6);
    for (let i = 0; i < 4; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - x, c.z - z); P.pitch = -0.3; d.step(1 / 30); }
    return { reach: +S.reach('s8').toFixed(2) };
  }, off);
  let s = await L.sst(page);
  check('she can\'t be carried (no way in: take refuses her)', await page.evaluate(() => window.__ch3.parts.snails.pickNow('s8')) === false && !(await L.sst(page)).carried.includes('s8'));
  const sh0 = s.shells;
  console.log('by her', JSON.stringify(await by()));
  await page.evaluate(() => window.__b.wait(0.9, 0));
  s = await L.sst(page);
  const babiesMid = Math.max(...s.babies);
  check('holding still by her: her babies curl round her, she stays as she is', babiesMid > 0.5 && s.curls[7] === 0, JSON.stringify({ babies: s.babies, her: s.curls[7] }));
  await page.evaluate(() => window.__b.wait(1.2, 0));
  s = await L.sst(page);
  check('found: she counts, not carried, still where she lives', s.wanderer && !s.carried.includes('s8') && s.shown[7], JSON.stringify(s));
  check('5 pearl shells for finding her', s.shells === sh0 + 5 && s.paid.wanderer, `${sh0} -> ${s.shells}`);
  check('BUBBLE reads LEAVE HER by her', s.word === 'LEAVE HER' && await page.evaluate(() => document.querySelector('#btnB span').textContent) === 'LEAVE HER', s.word);
  // press it (BUBBLE)
  await page.evaluate(() => { window.__b.press('b'); for (let i = 0; i < 6; i++) window.__b.tick(); });
  const c = await L.card(page);
  s = await L.sst(page);
  check('LEAVE HER: Pip or Tumble pipes up, word for word', c && (c.title === 'Pip' || c.title === 'Tumble') && c.text.includes("That one's a mama, she lives here!"), JSON.stringify(c));
  check('remembered (talked: mama)', s.talked.includes('mama'));
  // hold still by her again: nothing more
  await page.evaluate(() => { window.__ch3.parts.story.hide(); window.__b.wait(0.2, 0); });
  await by(); await page.evaluate(() => window.__b.wait(2.5, 0));
  s = await L.sst(page);
  check('by her again: nothing more paid, nothing carried', s.shells === sh0 + 5 && s.carried.length === 0, String(s.shells));
  let sv = await L.read(page);
  check('saved: ranch.wandererFound, ch3paid.wanderer', sv.ranch.wandererFound === true && sv.ch3paid.wanderer === true);
  // none of her babies come off
  check('her babies can\'t be carried either (they are hers: no pickup)', s.carried.length === 0 && s.babies.length >= 4);
  // reload: still found
  await page.reload(); await L.ready(page); await L.dive(page, 'snorkel'); await L.setup(page);
  s = await L.sst(page);
  check('reload: still found, still paid once', s.wanderer && s.paid.wanderer && s.shells === sh0 + 5);
  // replay: found again pays nothing
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => window.__dive.replayChapter(3))]);
  await L.ready(page); await page.waitForTimeout(400);
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.snails, null, { timeout: 60000 });
  await page.click('#start'); await L.waitStills(page); await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 20000 });
  await page.evaluate((o) => window.__dive.setOutfit(o), 'snorkel'); await L.setup(page);
  s = await L.sst(page);
  check('replay: not yet found on the new ranch, ch3paid.wanderer kept', !s.wanderer && s.paid.wanderer, JSON.stringify(s.paid));
  const sh1 = s.shells;
  await by(); await page.evaluate(() => window.__b.wait(2.5, 0));
  s = await L.sst(page);
  check('found again after replay: counts, pays nothing', s.wanderer && s.shells === sh1, `${sh1} -> ${s.shells}`);
  // never pressed LEAVE HER: the line comes with the next card from the kids
  await page.evaluate(() => window.__b.wait(0.1, 0));
  const H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.pip);
  await L.put(page, H.x, -0.3, H.z - 1.5, 0, 0, 40);
  const ok = await page.evaluate(() => window.__ch3.parts.story.talkTo('pip'));
  const pages = await L.readCard(page);
  console.log(JSON.stringify(pages.map((p) => p.title + ': ' + p.text)));
  check('swum off without LEAVE HER: the kids say it with their next card', ok && pages[0] && pages[0].text.includes("That one's a mama, she lives here!") && pages.some((p) => p.text.includes('Is it a boy snail or a girl snail?')));
  L.summary(h);
};
