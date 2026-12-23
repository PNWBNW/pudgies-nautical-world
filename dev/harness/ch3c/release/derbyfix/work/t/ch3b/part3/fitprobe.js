const L = require('./lib.js');
module.exports = async (page, h) => {
  const combos = {
    two: L.ch2Done(),
    twoHat: L.ch2Done({ relics: { ...L.RELICS2, hat: true } }),
    three: L.ch2Done({ ch3: { seenOpening: true } }),
    all: L.ch2Done({ ch3: { seenOpening: true, traded: true }, relics: { ...L.RELICS2, hat: true } }),
  };
  for (const [n, s] of Object.entries(combos)) {
    await L.goto(page, h, s, 'reef');
    for (const [w, hh] of [[844, 390], [844, 300], [568, 320], [1280, 720], [390, 844]]) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250);
      const r = await page.evaluate(() => { const o = document.getElementById('title'), p = document.querySelector('#title .panel'); return { sh: o.scrollHeight, ch: o.clientHeight, ph: Math.round(p.getBoundingClientRect().height) }; });
      console.log(n, `${w}x${hh}`, JSON.stringify(r), r.sh > r.ch + 1 ? 'OVER' : '');
    }
  }
};
