const L = require('../part4/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('arrive', { talked: ['hello', 'hattie'] }));
  await L.dive(page);
  for (let k = 0; k < 3; k++) {
    const f = await L.who(page, 'rosa');
    await L.put(page, f.x + 2, Math.min(-0.4, f.y), f.z + 1.5, 0, 0, 10); await L.run(page, 4);
    const o = await page.evaluate(() => { const c = window.__ch3, f = c.parts.cowboys.folk.rosa, P = window.__dive.P; return { P: P.pos.toArray().map(v=>+v.toFixed(2)), f: f.pos.toArray().map(v=>+v.toFixed(2)), at: f.at.toArray().map(v=>+v.toFixed(2)), shown: f.shown, on: f.on, near: f.row.near(P), room: f.room ? f.room(P) : null, word: c.C.act.word, rein: f.rider.rein }; });
    console.log(JSON.stringify(o));
  }
};
