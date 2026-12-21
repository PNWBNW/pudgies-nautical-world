// The title with everything there at once (three replay buttons, the Hat toggle, three map cards) fits every screen:
// nothing scrolls, nothing is off screen, the toggle is under the outfit cards. Screenshots at deviceScaleFactor 1.
const L = require('./lib.js');
const SIZES = [[844, 390], [844, 300], [750, 342], [568, 320], [667, 375], [926, 428], [1280, 720], [390, 844], [1920, 1080]];
module.exports = async (page, h) => {
  const { check } = L;
  const full = L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true }, relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true } });
  for (const map of ['reef', 'waterville']) {
    await L.goto(page, h, full, map);
    for (const [w, hh] of SIZES) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(350);
      const r = await page.evaluate(() => {
        const o = document.getElementById('title');
        const els = [...document.querySelectorAll('.map-card, #start, .outfit-card, #hat-toggle, #replays .replay:not(.hidden)')];
        const rs = els.map((e) => ({ id: e.id || e.className, r: e.getBoundingClientRect() }));
        const bad = rs.filter(({ r }) => !(r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5)).map((x) => x.id);
        const hat = document.getElementById('hat-toggle').getBoundingClientRect(), cards = [...document.querySelectorAll('.outfit-card')].map((e) => e.getBoundingClientRect());
        return { over: o.scrollHeight > o.clientHeight + 1, bad, reps: document.querySelectorAll('#replays .replay:not(.hidden)').length, under: hat.top >= Math.max(...cards.map((c) => c.bottom)) - 1, hatH: hat.height };
      });
      check(`${map} ${w}x${hh}: fits (no scroll, all on screen), 3 replays, toggle under the outfits`, !r.over && !r.bad.length && r.reps === 3 && r.under, JSON.stringify(r));
      await page.screenshot({ path: __dirname + `/shots/title-${map}-${w}x${hh}.png` });
    }
  }
  L.summary(h);
};
