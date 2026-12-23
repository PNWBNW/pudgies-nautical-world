const L = require('../part8/lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed8({ derbyWon: true, done: true, helpedAbe: true }, 1, 'done'));
  await L.dive(page, 'snorkel');
  const o = await page.evaluate(() => {
    const d = window.__dive, w = d.world, Lm = w.landmarks, c = window.__ch3, D = c.parts.derby, cb = c.parts.cowboys;
    return { pier: Lm.pier, arch: Lm.derby && { arch: Lm.derby.arch, keys: Object.keys(Lm.derby) }, line: D.lineSpot, hattie: cb.SPOTS?.hattie, hat: { ...cb.folk.hattie.spot }, corral: Lm.corrals?.[0], barn: Lm.wetBarn && Lm.wetBarn.door, spawn: Lm.spawn, lanes: D.LANES.map((l) => ({ s0: l.s0, s1: l.s1, ratio: l.ratio, keys: Object.keys(l) })), LEN: D.LEN, step: c.ch3.s.step, st: D.stateName, folk: Object.keys(cb.folk) };
  });
  console.log(JSON.stringify(o, null, 1));
};
