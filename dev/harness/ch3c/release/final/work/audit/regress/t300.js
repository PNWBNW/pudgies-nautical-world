const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part3b/lib.js');
module.exports = async (page, h) => {
  const relics = { compass: true };
  const two = { score: 500, shells: 9, story: { ...L.CH1 }, shellIds: [1, 2], rimeShellIds: [3], completed: { ch1: true }, ch2: { step: 'pups', clues: ['floe','wall','stone'], met: true, held: ['compass'], placed: [], wrong: 0, key: false, done: false }, relics };
  await page.setViewportSize({ width: 844, height: 300 });
  for (const map of ['reef', 'rime']) { await L.goto(page, h, two, map); await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 5000))]));
  for (const [w, hh] of [[844, 300], [844, 320], [844, 335], [844, 342], [812, 290], [740, 300], [667, 331], [932, 330], [1024,300]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
    console.log(map, w, hh, JSON.stringify(await page.evaluate(() => { const b = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }; const t = document.getElementById('title'); return { start: b('#start'), h: innerHeight, over: t.scrollHeight - t.clientHeight, panel: b('#title .panel') }; })));
    if (w === 844 && hh === 300) await page.screenshot({ path: '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/audit/regress/shots/t300-' + map + '-' + process.env.N + '.png' }); } }
};
