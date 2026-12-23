const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('catch', { trust: 0 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, c = window.__ch3, p = c.parts, C = c.C, B = window.__b;
    const w = p.stallion.wild[0], wd = C.L.weeds[1];
    w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z);
    P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z);
    c.ch3.setStep('tame'); p.tame.start(w, {});
    const out = [];
    for (let i = 0; i < 30 * 8; i++) { B.tick(); if (i % 6 === 0) out.push([+B.t.toFixed(1), p.tame.state, d.camera.position.x.toFixed(2), d.camera.position.y.toFixed(2), d.camera.position.z.toFixed(2), C.cam.k.toFixed(3), P.pos.y.toFixed(2)].join(' ')); }
    return out;
  });
  console.log(r.join('\n'));
};
