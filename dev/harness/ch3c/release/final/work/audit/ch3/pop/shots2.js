// verify1/shots2.js: a gap before and after (same view), the folk at work, a loose piece on the sand from the side
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const G = await page.evaluate(() => { const m = window.__ch3.parts.mend, c = window.__ch3.C.L; return { cr: c.corrals.find((k) => k.id === 3), pieces: m.pieces, gaps: m.gaps }; });
  const look = async (name, x, y, z, tx, ty, tz) => {
    await page.evaluate(([x, y, z, tx, ty, tz]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; const yaw = Math.atan2(tx - x, tz - z), pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } d.penguin.root.visible = !window.__hideP; }, [x, y, z, tx, ty, tz]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${__dirname}/shots/${name}.png` });
  };
  const { cr } = G, g = G.gaps[0];
  await page.evaluate(() => { window.__hideP = true; const d = window.__dive, r0 = d.renderer.render.bind(d.renderer); d.renderer.render = (sc, cam) => { if (window.__hideP) d.penguin.root.visible = false; return r0(sc, cam); }; });
  // from inside the ring, looking out at gap 0 (the penguin 5 m in)
  const ix = cr.x + (g.x - cr.x) * 0.1, iz = cr.z + (g.z - cr.z) * 0.1;
  await look('w1-gap-before', ix - 3, -3.2, iz, g.x, g.y + 0.8, g.z);
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.pickNow(0); m.plantNow(0); window.__ch3.parts.story.hide(); });
  await look('w2-gap-after', ix - 3, -3.2, iz, g.x, g.y + 0.8, g.z);
  await page.evaluate(() => { window.__hideP = false; });
  // a loose piece from the side, the penguin off to the side
  const p = G.pieces[3];
  await look('w3-piece-side', p.x - 4, -3.8, p.z - 2.5, p.x + 2, p.y, p.z + 1.5);
  // the folk at work: from outside the ring, south-west, up a bit
  await look('w4-folk', cr.x - 16, -1.2, cr.z + 10, cr.x, -3.5, cr.z);
  await look('w5-folk-n', cr.x + 3, -1.2, cr.z + 18, cr.x, -3.5, cr.z);
  L.summary(h);
};
