const V = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  const ha = await V.who(page, 'hattie');
  const info = () => page.evaluate(() => { const P = window.__dive.P, c = window.__ch3; return { step: c.ch3.s.step, talked: c.ch3.s.talked, up: c.parts.story.kind, open: c.parts.story.inOpenAir(P), leap: !!P.leap, fu: P.floatUp, surf: P.surf, y: P.pos.y, playing: c.C.hooks.playing?.(), w: c.parts.cowboys.where('hattie') }; });
  await V.put(page, ha.ax - 10, -0.3, ha.az - 6, 0, 0, 45);
  console.log(JSON.stringify(await info()));
  await page.evaluate(() => { window.__ch3.ch3.patch({ talked: [] }); window.__ch3.parts.story.hide(); });
  console.log(JSON.stringify(await info()));
  await V.put(page, -25, -0.3, -47.5, 0, 0, 45);
  console.log(JSON.stringify(await info()));
};
