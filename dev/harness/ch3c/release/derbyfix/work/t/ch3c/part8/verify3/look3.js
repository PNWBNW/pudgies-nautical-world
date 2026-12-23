// Screenshots through one race (verify3's bot, helping): the 3-2-1 with six riders, early pack, a ring chain, the
// jellies, the HELP moment by Abe, helping, home under the arch, Jinx beside you with his card. Also the BUBBLE word and
// HUD state at each (air bar hidden while racing; lap pill; the order strip).
const V = require('./v3lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await V.atLine(page, 1);
  await page.waitForTimeout(300);
  await page.screenshot({ path: __dirname + `/shots/look-00-line${MOB ? '-m' : ''}.png` });
  await V.tapB(page);
  await page.evaluate(() => { for (let i = 0; i < 45; i++) window.__v3.tick(); });
  await page.waitForTimeout(200);
  const hud = () => page.evaluate(() => { const vis = (id) => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && !e.classList.contains('hidden'); }; return { word: document.querySelector('#btnB span')?.textContent, race: vis('ch3-race'), lap: document.getElementById('ch3-lap')?.textContent, airBar: (() => { const e = document.querySelector('#air .bar'); return !!e && getComputedStyle(e).display !== 'none'; })(), hop: vis('ch3-mount'), count: vis('ch3-count') ? document.getElementById('ch3-count').textContent : null, st: window.__ch3.parts.derby.stateName }; });
  console.log('count', JSON.stringify(await hud()));
  await page.screenshot({ path: __dirname + `/shots/look-01-count${MOB ? '-m' : ''}.png` });
  const H1 = await hud();
  V.check('racing HUD: the strip and lap show, air bar and Hop off hidden', H1.race && !H1.airBar && !H1.hop, JSON.stringify(H1));
  await page.evaluate((o) => window.__v3.start(o), { seed: 6, help: true, react: 1.2, ringP: 0.8, wide: 1.5 });
  const want = [[4, 'early'], [26, 'jellies'], [62, 'rings-east']];
  for (const [t, tag] of want) {
    await page.evaluate((t) => { const V = window.__v3, D = window.__ch3.parts.derby; let n = 0; while (D.state().raceT < t && n++ < 9000) V.ticks(1); }, t);
    await page.waitForTimeout(200);
    console.log(tag, JSON.stringify(await hud()));
    await page.screenshot({ path: __dirname + `/shots/look-02-${tag}${MOB ? '-m' : ''}.png` });
  }
  // the HELP moment
  const hw = await page.evaluate(() => { const V = window.__v3, c = window.__ch3; let n = 0; const o = V.o; o.help = false; while (c.C.act.word !== 'HELP' && n++ < 9000) V.ticks(1); for (let i = 0; i < 6; i++) V.ticks(1); return n; });
  await page.waitForTimeout(200);
  const H2 = await hud();
  console.log('help', hw, JSON.stringify(H2));
  V.check('HELP on BUBBLE by Abe', H2.word === 'HELP', JSON.stringify(H2));
  await page.screenshot({ path: __dirname + `/shots/look-03-help${MOB ? '-m' : ''}.png` });
  if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE');
  await page.waitForTimeout(300);
  await page.evaluate(() => { const V = window.__v3; V.o.help = true; V.ticks(30); });
  const ph = await page.evaluate(() => window.__ch3.parts.derby.state().tangle.phase);
  V.check(`a real ${MOB ? 'tap' : 'E'} on HELP: helping`, ph === 'helping' || ph === 'free', ph);
  await page.screenshot({ path: __dirname + `/shots/look-04-helping${MOB ? '-m' : ''}.png` });
  await page.evaluate(() => { const V = window.__v3; V.ticks(45); });
  await page.screenshot({ path: __dirname + `/shots/look-05-freed${MOB ? '-m' : ''}.png` });
  await page.evaluate(() => { const V = window.__v3, D = window.__ch3.parts.derby; let n = 0; while (!D.me.done && n++ < 9000) V.ticks(1); V.ticks(10); V.stop(); });
  await page.waitForTimeout(200);
  await page.screenshot({ path: __dirname + `/shots/look-06-home${MOB ? '-m' : ''}.png` });
  // read the ribbon card, then wait for Jinx's card
  for (let k = 0; k < 400; k++) {
    const r = await page.evaluate(() => { const c = window.__ch3, V = window.__v3; if (c.parts.story.open) { const t = document.getElementById('story-title').textContent; if (/Jinx/.test(t)) return 'jinx'; V.on = true; V.tapB = true; for (let i = 0; i < 8; i++) V.tick(); V.on = false; return 'read'; } for (let i = 0; i < 15; i++) V.tick(); return 'wait'; });
    if (r === 'jinx') break;
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: __dirname + `/shots/look-07-jinx${MOB ? '-m' : ''}.png` });
  V.summary(h);
};
