const V5 = require('../../part5/verify1/vlib.js');
module.exports = async (page, h) => {
  await V5.gotoWV(page, h, V5.seedV('catch', { grapes: 0 }));
  await V5.dive(page, 'snorkel'); await V5.setup(page);
  console.log(JSON.stringify(await page.evaluate(() => { const c = window.__dive.camera; const v = new c.position.constructor(); c.getWorldDirection(v); return { fov: c.fov, aspect: c.aspect, w: innerWidth, h: innerHeight, pitchDown: +(Math.asin(-v.y) * 57.3).toFixed(1) }; })));
};
