const OUT = process.env.OUT;
const V = [['r1-spawn', [0, -1.2, 16], [0, -2, 40]], ['r2-slope', [20, -14, 60], [40, -30, 100]], ['r3-wall', [0, -40, 140], [0, -70, 180]], ['r4-kelp', [-40, -6, 30], [-60, -8, 60]]];
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.click('#start'); await page.waitForTimeout(800);
  await page.evaluate(() => { const x = document.getElementById('story-x'); x && x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); window.__dive.story.ghost.stop(); document.getElementById('story').classList.add('hidden'); });
  for (const [name, p, look] of V) {
    const info = await page.evaluate(([p, look]) => {
      const d = window.__dive, P = d.P;
      d.setOutfit('scuba', false); d.G.paused = false;
      const aim = () => { const dx = look[0] - P.pos.x, dy = look[1] - P.pos.y, dz = look[2] - P.pos.z; P.yaw = Math.atan2(dx, dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
      for (let i = 0; i < 90; i++) { P.pos.set(p[0], p[1], p[2]); P.vel.set(0, 0, 0); P.air = 250; aim(); d.step(1 / 30); }
      d.G.paused = true; document.getElementById('hud').style.visibility = 'hidden';
      for (const f of d.fish.fish) if (f.mesh) f.mesh.visible = false;
      return d.camera.position.toArray().map((v) => +v.toFixed(2));
    }, [p, look]);
    await page.waitForTimeout(400);
    const st = await page.evaluate(() => { const r = window.__dive.renderer; return [r.info.render.triangles, r.info.render.calls]; });
    await page.screenshot({ path: OUT + name + '.png' });
    console.log(name, JSON.stringify(info), st);
    await page.evaluate(() => { window.__dive.G.paused = false; document.getElementById('hud').style.visibility = ''; });
  }
};
