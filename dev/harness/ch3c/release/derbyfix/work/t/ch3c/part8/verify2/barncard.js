// what opened a Barnaby card mid-race (perf2's run): replay its sequence and watch for any card opening during the race
const V = require('./v2lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  await V.rideToLine(page);
  for (const k of [0, 1, 2, 3]) await page.evaluate((k) => { const V = window.__v2; V.on = true; for (let i = 0; i < 40; i++) { V.my = 0; V.mx = k ? 0.9 : 0; V.tick(); } V.mx = 0; for (let i = 0; i < 20; i++) V.tick(); }, k);
  await V.rideToLine(page);
  await page.keyboard.press('KeyE');
  await page.evaluate(() => { for (let k = 0; k < 120; k++) window.__v2.tick(); });
  await page.evaluate(() => window.__v2.start({ seed: 4, help: true, chains: 6, react: 1 }));
  const r = await page.evaluate(() => {
    const V = window.__v2, c = window.__ch3, D = c.parts.derby; const ev = []; let was = false, word = null;
    const press0 = c.C.act.press; c.C.act.press = function (...a) { ev.push({ t: +V.t.toFixed(2), press: c.C.act.word, st: D.stateName, tangle: D.state().tangle.phase }); return press0.apply(this, a); };
    for (let k = 0; k < 750; k++) { V.drive(); V.my = 0.78; V.tick(); const o = c.parts.story.open; if (o && !was) ev.push({ t: +V.t.toFixed(2), opened: document.getElementById('story-title').textContent, st: D.stateName, word: c.C.act.word, prog: +D.me.prog.toFixed(1) }); was = o; if (c.C.act.word !== word) { word = c.C.act.word; ev.push({ t: +V.t.toFixed(2), word, prog: +D.me.prog.toFixed(1) }); } }
    for (let k = 0; k < 3600; k++) { V.drive(); V.tick(); const o = c.parts.story.open; if (o && !was) ev.push({ t: +V.t.toFixed(2), opened: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, st: D.stateName, word: c.C.act.word, prog: +D.me.prog.toFixed(1), done: D.me.done }); was = o; if (c.C.act.word !== word) { word = c.C.act.word; ev.push({ t: +V.t.toFixed(2), word, prog: +D.me.prog.toFixed(1), st: D.stateName }); } if (D.me.done && k > 0 && ev.length > 60) break; }
    return { ev, st: D.state().state, place: D.me.place, done: D.me.done };
  });
  console.log(JSON.stringify(r, null, 0));
};
