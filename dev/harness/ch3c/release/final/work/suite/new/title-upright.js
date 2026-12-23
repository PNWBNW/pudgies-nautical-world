// upright phones, the browser's own bars showing: "Dive in" is on the screen without scrolling (with and without the not-saving line)
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part10/lib.js');
module.exports = async (page, h) => {
  for (const [tag, mk] of [['new', () => { const s = L.seed7(); delete s.ch3; delete s.ranch; return s; }], ['three', () => L.seedDone()]]) {
    await L.gotoWV(page, h, mk());
    for (const [w, hh] of [[390, 664], [360, 640], [375, 553], [412, 732], [320, 568], [430, 780]]) for (const ns of [0, 1]) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250);
      const r = await page.evaluate((ns) => { document.getElementById('nosave').hidden = !ns; document.getElementById('title').scrollTop = 0; const b = document.getElementById('start').getBoundingClientRect(), p = document.querySelector('#title .panel').getBoundingClientRect(), R = [...document.querySelectorAll('#replays .replay')].map((e) => { const q = e.getBoundingClientRect(); return Math.round(q.top); }); return { startBottom: Math.round(b.bottom), panel: Math.round(p.bottom), wide: document.getElementById('title').scrollWidth - innerWidth, R }; }, ns);
      L.check(tag + ' ' + w + 'x' + hh + ': Dive in is on the screen, nothing runs out sideways', r.startBottom <= hh && r.wide <= 0, JSON.stringify(r)); if (0) console.log('Q', tag, w + 'x' + hh, ns, r.startBottom <= hh ? 'in' : 'OUT', JSON.stringify(r)); if (!ns) await page.screenshot({ path: __dirname + `/../shots/up-${tag}-${w}.png`, scale: 'css' });
    }
  }
  L.summary(h);
};
