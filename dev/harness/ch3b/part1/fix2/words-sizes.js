// fix2: at every sideways size (and upright), every speech panel, once finished, shows all of the doc's words, the
// speaker's name, every bubble fully on screen (end pose and after the camera finishes), at a readable size.
const DOC = {
  2: 'Glass that holds a sun... You followed his story this far. Follow its light.',
  10: "Well, I'll be. That's X's hat. And that, if my one good eye don't lie, is my compass.",
  11: "He promised me this a long, long time back. Always said he'd bring it round. Looks like you finished his chore for him.",
  12: "A deal's a deal. Can't ride where you're goin' without these. Treat that critter kind, now.",
  14: "Head for warm water. There's a place called Waterville, where folks ride the rolling shores on seahorses. Tell 'em Tom sent you.",
};
let P = 0, F = 0;
const ok = (c, m, x = '') => { c ? P++ : F++; console.log((c ? 'PASS ' : 'FAIL ') + m + (x ? '  ' + x : '')); };
module.exports = async (page, h) => {
  for (const [w, hh, calm] of [[844, 390], [926, 428], [667, 375], [568, 320], [1280, 720], [1920, 1080], [390, 844], [844, 390, 1]]) {
    await page.setViewportSize({ width: w, height: hh });
    await page.emulateMedia({ reducedMotion: calm ? 'reduce' : 'no-preference' });
    await page.goto(h.url + '?stills=blubber');
    await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
    for (const n of Object.keys(DOC).map(Number)) {
      await page.waitForFunction((n) => { const s = window.__stillsPlayer; if (s.index < n - 1) s.tap(); return s.index === n - 1; }, n, { timeout: 30000, polling: 300 });
      await page.waitForTimeout(400);
      await page.evaluate(() => window.__stillsPlayer.tap());   // finish the words
      const r = await page.evaluate(() => new Promise((res) => setTimeout(() => {
        const el = document.querySelector('#stills .st-panel:last-child');
        const bs = [...el.querySelectorAll('.st-b')];
        const off = bs.some((b) => { const q = b.getBoundingClientRect(); return q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight; });
        const fs = Math.min(...bs.map((b) => b.getBoundingClientRect().height / b.offsetHeight * 38));
        res({ text: bs.map((b) => b.childNodes[b.childNodes.length - 1].textContent).join(' '), who: el.querySelectorAll('.st-b .who').length, first: !!(bs[0] && bs[0].querySelector('.who')), off, fs: +fs.toFixed(1) });
      }, 9500)));   // after the camera's whole move
      ok(r.text === DOC[n] && r.who === 1 && r.first && !r.off, `${w}x${hh}${calm ? ' calm' : ''} p${n}: all words, name on top, on screen`, `font ${r.fs}px` + (r.text === DOC[n] ? '' : ' ' + JSON.stringify(r.text)) + (r.off ? ' OFF' : ''));
    }
    await page.evaluate(() => window.__stillsPlayer.stop());
  }
  console.log(`WORDS: ${P} pass, ${F} fail`);
};
