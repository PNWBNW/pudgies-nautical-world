const A = require('./lib.js');
module.exports = async (page, h) => {
  const s = A.L.seed7(); s.outfit = 'snorkel'; await A.boot(page, h, s); await A.dive(page);
  const t0 = await page.evaluate(() => { const o = R.plant; R.log = []; R.plant = () => { const a = __dive.P.air, w = o(); R.log.push({ a0: +a.toFixed(1), a1: +__dive.P.air.toFixed(1), w, last: R.last, st: __ch3.parts.mend.state(), best: __ch3.C.act.best?.id, open: __ch3.parts.story.open }); return w; }; const q = R.piece; R.piece = (i) => { const a = __dive.P.air; const h = q(i); R.log.push({ piece: i, held: h, a0: +a.toFixed(1), a1: +__dive.P.air.toFixed(1), last: R.last }); return h; }; });
  const r = await A.leg(page, 'mend'); console.log(JSON.stringify(await page.evaluate(() => R.log), null, 0)); await A.summary(page, h, 'dbgmend');
};
