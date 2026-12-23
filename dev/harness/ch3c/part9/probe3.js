const L = require('../part8/lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed6('graze', { talked: ['hello', 'hattie', 'dusty', 'hollis'], seenOpening: true }, { ...L.STAL('Pickle', 'coral', 1), snailsGiven: ['s1', 's2'] }));
  await L.dive(page, 'snorkel');
  await L.put(page, -3.5, -0.2, 28, 0, 0, 60);
  const o = await page.evaluate(() => { const d = window.__dive, S = window.__ch3.parts.snails, t = S.meshes.tankGroup; return { vis: t.visible, pos: t.position.toArray(), inScene: !!t.parent, above: d.topside?.above, camY: d.camera.position.y, st: S.state().tank, inTank: S.state().inTank, hooksTop: !!window.__ch3.C.hooks.topside }; });
  console.log(JSON.stringify(o));
};
