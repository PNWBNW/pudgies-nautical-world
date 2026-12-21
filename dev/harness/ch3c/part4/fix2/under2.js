// fix2/under2.js: the porch folk are not drawn (nor marked) while the camera is under the water, and are once it is
// up; TALK still reaches Hollis by BUBBLE from the water off the porch. Dusty: no TALK through the Wet Barn's walls or
// roof, TALK inside it (by the air pocket). Ma Hattie still shows from under the pier.
const V = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await page.waitForTimeout(1000);
  await V.dive(page, 'scuba');
  await V.run(page, 0.5);
  const vis = () => page.evaluate(() => { const c = window.__ch3.parts.cowboys, d = window.__dive; return { cam: d.camera.position.y, hollis: c.folk.hollis.mesh.visible, pip: c.folk.pip.mesh.visible, tumble: c.folk.tumble.mesh.visible, hattie: c.folk.hattie.mesh.visible }; });
  const ho = await V.folk(page, 'hollis');
  for (const [nm, dz, y, pitch] of [['8m', -10, -2.5, 0.35], ['14m', -16, -3, 0.25]]) {
    await V.put(page, ho.x, y, ho.z + dz, 0, pitch, 40);
    const v = await vis(), s = await V.state(page);
    V.check(`under, ${nm} off the porch: Hollis, Pip and Tumble not drawn, no marks over them`, v.cam < 0 && !v.hollis && !v.pip && !v.tumble && !s.marks.some((m) => /Hollis|Pip|Tumble/.test(m)), JSON.stringify({ ...v, marks: s.marks }));
    await page.screenshot({ path: `${__dirname}/shots/under-porch-${nm}.png` });
  }
  // TALK by BUBBLE still works from the water off the porch, under it
  await V.put(page, ho.ax, -1.6, ho.az - 1.5, 0, 0.2, 30);
  let s = await V.state(page), v = await vis();
  V.check('under the water off the porch: BUBBLE reads TALK (Hollis), nobody drawn', s.word === 'TALK' && !v.hollis, JSON.stringify({ word: s.word, v }));
  await page.evaluate(() => { const d = window.__dive; d.input.state.b && 0; });
  await page.keyboard.press('e'); await page.waitForTimeout(150);
  s = await V.state(page);
  V.check('E there opens a card from the porch', s.open && ['hollis', 'pip', 'tumble'].includes(s.speaker), JSON.stringify({ open: s.open, sp: s.speaker }));
  for (let i = 0; i < 6 && (await V.state(page)).open; i++) { await page.click('#story-x'); await page.waitForTimeout(120); }
  // at the surface off the porch: drawn, marked
  await V.put(page, ho.ax, -0.3, ho.az - 2, 0, 0.15, 60);
  v = await vis(); s = await V.state(page);
  V.check('at the surface off the porch: drawn and marked', v.cam > 0 && v.hollis && v.pip && v.tumble && s.marks.some((m) => /Hollis/.test(m)), JSON.stringify({ ...v, marks: s.marks }));
  await page.screenshot({ path: `${__dirname}/shots/porch-surface.png` });
  // Ma Hattie from under the pier
  const ha = await V.folk(page, 'hattie');
  await V.put(page, ha.x - 6, -2.5, ha.z - 3, Math.PI / 2, 0.3, 40);
  v = await vis();
  V.check('Ma Hattie on the pier still drawn from under the water', v.cam < 0 && v.hattie, JSON.stringify(v));
  // the Wet Barn
  const info = await page.evaluate(() => { const b = window.__dive.world.landmarks.wetBarn, f = window.__ch3.parts.cowboys.folk.dusty; return { b, at: f.at.toArray() }; });
  const { b, at } = info;
  const outside = [[at[0], -3.9, b.z1 + 1.5, 'north wall'], [at[0], at[1], b.z0 - 0.6, 'south wall'], [b.x1 + 0.6, at[1], at[2], 'east wall'], [at[0], -1.2, at[2], 'over the roof']];
  for (const [x, y, z, nm] of outside) {
    await V.put(page, x, y, z, V.yawTo(x, z, at[0], at[2]), 0, 30);
    const p = await page.evaluate(() => window.__dive.P.pos.toArray());
    s = await V.state(page);
    const d = Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]);
    V.check(`outside the barn (${nm}, ${d.toFixed(1)} m from Dusty): no TALK, no mark`, s.word !== 'TALK' && !s.marks.includes('Talk to Dusty Reed'), `${p.map((q) => q.toFixed(1))} word=${s.word} marks=${JSON.stringify(s.marks)}`);
  }
  // inside: by the air pocket (breathing) and on the floor beside him
  for (const [x, y, z, nm] of [[b.pocket.x, b.pocket.y - 0.2, b.pocket.z, 'in the air pocket'], [at[0] - 3, at[1], at[2], 'on the barn floor']]) {
    await V.put(page, x, y, z, V.yawTo(x, z, at[0], at[2]), 0, 30);
    const p = await page.evaluate(() => window.__dive.P.pos.toArray());
    s = await V.state(page);
    V.check(`inside the barn (${nm}): TALK and Dusty's mark`, s.word === 'TALK' && s.marks.includes('Talk to Dusty Reed'), `${p.map((q) => q.toFixed(1))} word=${s.word} marks=${JSON.stringify(s.marks)}`);
  }
  V.summary(h);
};
