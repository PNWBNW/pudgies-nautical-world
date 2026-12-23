// verify2: (a) speech bubbles kept per panel at several sideways sizes; (b) an old completed-chapter-2 save: load + a
// short snorkel dive writes the same bytes as the live game would (run with GAME_ROOT=deep-dive for the reference, MODE=save).
const ORIGIN = 'http://game.local';
const fs = require('fs');
const save = { score: 4321, shells: 12, bait: 4, counts: {}, records: {}, firstDepth: {}, seen: {}, outfit: 'snorkel',
  story: { step: 5, done: true, hints: 0 }, brinewick: 'went', shellIds: [1, 2, 3], rimeShellIds: [4, 5],
  ch2: { step: 'done', clues: ['floe', 'wall', 'stone'], met: true, held: ['compass', 'tooth', 'horn', 'lens'], placed: ['compass', 'tooth', 'horn', 'lens'], wrong: 1, key: true, done: true },
  relics: { compass: true, tooth: true, horn: true, lens: true, key: true }, completed: { ch1: true, ch2: true } };
module.exports = async (page, h) => {
  await page.goto(ORIGIN + '/style.css');
  if (process.env.MODE === 'save') {
    await page.setViewportSize({ width: 844, height: 390 });
    for (const map of ['rime', 'reef']) {
      await page.evaluate(([s, m]) => { localStorage.clear(); localStorage.setItem('deep-breath-v1', JSON.stringify(s)); localStorage.setItem('deep-breath-map', m); }, [save, map]);
      await page.goto(h.url); await page.waitForFunction(() => window.__dive && document.querySelector('.map-card'), null, { timeout: 60000 }); await page.waitForTimeout(1500);
      const a = await page.evaluate(() => [localStorage.getItem('deep-breath-v1'), window.__dive.mapId]);
      await page.tap('#start'); await page.waitForTimeout(3000);
      const b = await page.evaluate(() => [localStorage.getItem('deep-breath-v1'), window.__dive.G.mode]);
      const norm = (s) => { const o = JSON.parse(s); return JSON.stringify(o); };
      const out = { map, afterLoad: a, afterDive: b };
      fs.writeFileSync(__dirname + `/oldsave-${map}-${process.env.TAG}.json`, JSON.stringify(out, null, 1));
      console.log(map, 'title map', a[1], 'mode after Dive in', b[1], 'save len', b[0] && b[0].length);
    }
    console.log('errors', JSON.stringify(h.log.filter((l) => /pageerror|^\[error\]/.test(l))));
    return;
  }
  for (const [w, hh] of [[844, 390], [926, 428], [667, 375], [568, 320], [1280, 720], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: hh });
    await page.goto(h.url + '?stills=blubber');
    await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
    const res = [];
    for (let i = 0; i < 15; i++) {
      await page.evaluate(() => { const s = window.__stillsPlayer; s.tap(); });   // finish the panel
      await page.waitForTimeout(280);
      const n = await page.evaluate(() => ({ i: window.__stillsPlayer.index, b: document.querySelectorAll('#stills .st-panel:last-child .st-b').length, who: document.querySelectorAll('#stills .st-panel:last-child .st-b .who').length }));
      if ([1, 9, 10, 11, 13].includes(n.i)) res.push(`p${n.i + 1}:${n.b}b/${n.who}name`);
      await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(280);
    }
    console.log(`${w}x${hh}: ${res.join(' ')}`);
  }
};
