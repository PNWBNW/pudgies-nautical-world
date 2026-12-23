const V = require('./vlib.js');
module.exports = async (page, h) => {
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello','hattie','dusty'] })); await page.waitForTimeout(1000);
  await V.dive(page, 'snorkel');
  const r = await page.evaluate(() => { const d = window.__dive, P = d.P, inp = d.input.state, out = [];
    P.pos.set(-98, -2, -110); P.vel.set(0,0,0);
    for (let i = 0; i < 300; i++) { P.yaw = 0; P.pitch = 0; inp.moveY = 1; inp.moving = true; d.step(1/30); if (i % 30 === 0) out.push(P.pos.toArray().map(v=>+v.toFixed(2)).join(',') + ' v=' + P.vel.length().toFixed(2) + ' surf=' + P.surfaced); }
    return out; });
  console.log(r.join('\n'));
};
