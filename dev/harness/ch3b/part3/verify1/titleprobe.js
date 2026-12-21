// The title at 1280x720 and 844x390 with all three replays and the hat toggle: does the panel scroll, is the controls line visible? (and armed)
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const save = V.ch2Done({ relics: { ...V.RELICS2, hat: true, saddle: true, bridle: true }, ch3: { step: 'arrive', seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false } });
  for (const [w, hh] of [[1280, 720], [844, 390], [667, 375]]) {
    await page.setViewportSize({ width: w, height: hh });
    for (const m of ['reef', 'waterville']) {
      await V.goto(page, h, save, m);
      const probe = () => page.evaluate(() => { const t = document.getElementById('title'); const p = t.querySelector('.panel') || t.firstElementChild; const els = [...t.querySelectorAll('*')].filter((e) => e.offsetParent); const sc = [t, p, ...els].filter((e) => e.scrollHeight > e.clientHeight + 2 && getComputedStyle(e).overflowY !== 'visible').map((e) => (e.id || e.className) + ':' + (e.scrollHeight - e.clientHeight)); const ctl = [...t.querySelectorAll('p, .controls, .hint')].pop(); const r = ctl && ctl.getBoundingClientRect(); const st = document.getElementById('start').getBoundingClientRect(); return { scrolls: sc, startBottom: Math.round(st.bottom), lastText: ctl && ctl.innerText.slice(0, 30), lastBottom: r && Math.round(r.bottom), lastShown: r && getComputedStyle(ctl).display !== 'none', vh: innerHeight }; });
      console.log(w + 'x' + hh, m, 'idle', JSON.stringify(await probe()));
      await page.click('#replays .replay[data-ch="3"]'); await page.waitForTimeout(400);
      console.log(w + 'x' + hh, m, 'armed', JSON.stringify(await probe()));
    }
  }
};
