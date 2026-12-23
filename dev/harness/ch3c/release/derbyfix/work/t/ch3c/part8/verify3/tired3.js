// Exit criterion: Ma Hattie never starts a tired stallion. Each case is a real BUBBLE press (tap on --mobile, E on a
// desktop) by Ma Hattie at the line. Tired (under ride.js's TIRED) ridden or led on foot: her line, word for word from the
// doc, and no line-up, no tries. Rested ridden: the line-up. Rested on foot: no race (a goal card). Also a save that
// reloads at the line with a tired stallion, and a stallion that is nearly-but-not-quite rested (0.3999).
const fs = require('fs');
const V = require('./v3lib.js');
const MOB = process.argv.includes('--mobile');
const DOC = fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const line = (DOC.match(/won't start a tired one \("([^"]+)"\)/) || [])[1];
  V.check('doc: the tired line found', !!line, line);
  const press = async () => { if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE'); await page.waitForTimeout(450); };
  const closeCard = async () => { for (let i = 0; i < 6 && (await V.card(page)); i++) { await press(); } };
  // a save that reloads at the line with a tired stallion (0.2)
  await V.L.gotoWV(page, h, V.L.seed8({}, 0.2)); await V.L.dive(page, 'snorkel'); await V.setup(page);
  const e0 = await page.evaluate(() => window.__ch3.parts.ride.energy);
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, D = c.parts.derby, V = window.__v3, e = R.energy; if (R.mounted) R.dismount(); R.place('near'); const ls = D.lineSpot; R.h.pos.set(ls.x - 3, -0.4, ls.z + 2.5); R.h.yaw = Math.atan2(ls.x - R.h.pos.x, ls.z - R.h.pos.z); R.mount(null, { seated: true }); R.energy = e; for (let i = 0; i < 20; i++) V.tick(); });
  await press();
  let c = await V.card(page), s = await V.dst(page);
  console.log('reload tired', JSON.stringify({ e0, card: c, st: s.state, tries: s.tries }));
  V.check(`reloaded at the line, stallion at ${e0.toFixed(2)}: her line, no race`, e0 < 0.4 && c && c.text.includes(line) && s.state === 'line' && s.tries === 0, JSON.stringify({ e0, c, st: s.state }));
  await closeCard();
  for (const [e, foot, want] of [[0, false, 'no'], [0.15, false, 'no'], [0.3, false, 'no'], [0.39, false, 'no'], [0.3999, false, 'no'], [0.2, true, 'no'], [0.3999, true, 'no'], [1, true, 'goal'], [0.4, false, 'go'], [0.41, false, 'go'], [1, false, 'go']]) {
    await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
    await V.atLine(page, e);
    if (foot) {
      // hop off beside your stallion and swim to her (leading it)
      await page.evaluate((e) => { const c = window.__ch3, R = c.parts.ride, D = c.parts.derby, V = window.__v3, P = window.__dive.P, ls = D.lineSpot; R.dismount(); for (let i = 0; i < 40; i++) V.tick(); R.energy = e; for (let i = 0; i < 60; i++) { P.pos.set(ls.x - 1.8, -0.5, ls.z + 1.2); P.vel.set(0, 0, 0); P.yaw = Math.atan2(ls.x - P.pos.x, ls.z - P.pos.z); V.tick(); } }, e);
    }
    const pre = await page.evaluate(() => ({ word: window.__ch3.C.act.word, riding: window.__ch3.parts.ride.riding, e: window.__ch3.parts.ride.energy }));
    await press();
    c = await V.card(page); s = await V.dst(page);
    const tag = `energy ${e} ${foot ? 'on foot (led)' : 'ridden'} [word ${pre.word}]`;
    console.log(tag, JSON.stringify({ card: c, st: s.state, tries: s.tries, pre }));
    if (want === 'no') V.check(`${tag}: her line word for word, no race`, c && c.text.includes(line) && /Hattie/.test(c.title) && s.state === 'line', JSON.stringify({ c, st: s.state }));
    else if (want === 'goal') V.check(`${tag}: rested on foot: no race (a card, not a start)`, c && s.state === 'line' && !c.text.includes(line), JSON.stringify({ c, st: s.state }));
    else V.check(`${tag}: rested, ridden: the line-up`, ['lineup', 'count'].includes(s.state) && !(c && c.text.includes(line)), JSON.stringify({ c, st: s.state }));
    if (want === 'no') {
      // and pressing on doesn't sneak a start either: read the card, press again (still tired)
      await closeCard(); await press(); s = await V.dst(page);
      V.check(`${tag}: a second press still doesn't start it`, s.state === 'line', s.state);
    }
    if (e === 0.3 && !foot) await page.screenshot({ path: __dirname + `/shots/tired-line${MOB ? '-m' : ''}.png` });
  }
  V.summary(h);
};
