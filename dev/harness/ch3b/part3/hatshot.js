// close-ups of the hat on the penguin (ink on): snorkel and scuba, swimming and floating at the surface. DPR 1.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const save = L.ch2Done({ ch3: { seenOpening: true, traded: true }, relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true } });
  await page.setViewportSize({ width: 900, height: 420 });
  await L.goto(page, h, save, process.env.MAP || 'waterville');
  await L.startDive(page);
  const shots = [['snorkel', -2.5, 'swim', 0.9], ['scuba', -2.5, 'swim', 0.9], ['snorkel', -0.05, 'surface', 0.5], ['scuba', -0.05, 'surface', 2.4]];
  const tiles = [];
  for (const [o, y, name, ang] of shots) {
    await page.evaluate(([o, y, ang]) => {
      const d = window.__dive, P = d.P; d.setOutfit(o, false); d.input.state.enabled = false; d.story.say && document.getElementById('story').classList.add('hidden');
      const x = -40, z = -90;
      for (let i = 0; i < 90; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = 0.3; P.pitch = y > -1 ? 0 : 0.05; P.air = 30; d.step(1 / 30); }
      const c = d.camera, head = d.penguin.root.localToWorld(new d.P.pos.constructor(0, 0.35, 0.55));
      c.position.set(head.x + Math.sin(0.3 + ang) * 2.1, head.y + 0.55, head.z + Math.cos(0.3 + ang) * 2.1);
      c.lookAt(head); c.updateMatrixWorld();
      d.hud.show(false);
      d.G.journal = true; d.G.redraw = false;
      if (d.ink) d.ink.render(); else d.renderer.render(d.scene, c);
    }, [o, y, ang]);
    await page.waitForTimeout(150);
    const f = __dirname + `/shots/hat-close-${o}-${name}.png`;
    await page.screenshot({ path: f });
    tiles.push(f);
    await page.evaluate(() => { window.__dive.G.journal = false; window.__dive.hud.show(true); });
  }
  L.summary(h);
};
