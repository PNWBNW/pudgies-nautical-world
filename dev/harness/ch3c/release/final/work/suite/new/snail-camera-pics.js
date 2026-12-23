// held still beside a snail: the camera leans so you see it past your penguin; talking, reduced motion: the view stays
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part9/lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed9({})); await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(() => { window.__ch3.parts.snails.TUNE.HOLD = 1e9; });
  const ids = await page.evaluate(() => window.__ch3.parts.snails.spots.map((s) => s.id));
  let better = 0, worse = 0;
  for (const id of ids) {
    const r = await page.evaluate((id) => {
      const d = window.__dive, P = d.P, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === id), c = S.centre(id), B = window.__b;
      const hl = Math.hypot(s.up.x, s.up.z), hx = hl > 0.2 ? s.up.x / hl : 1, hz = hl > 0.2 ? s.up.z / hl : 0;
      const app = { x: c.x + s.up.x * 0.75 + hx * 0.2, y: Math.min(-1.2, c.y + s.up.y * 0.75 + 0.1), z: c.z + s.up.z * 0.75 + hz * 0.2 };
      app.y = Math.max(app.y, -d.world.floorDepth(app.x, app.z) + 0.7);
      const yaw = Math.atan2(c.x - app.x, c.z - app.z), pitch = Math.max(-0.7, Math.atan2(c.y - app.y, Math.hypot(c.x - app.x, c.z - app.z)));
      const hold = (n) => { for (let i = 0; i < n; i++) { P.pos.set(app.x, app.y, app.z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; B.tick(); } };
      const cam = () => { const C = d.camera.position, a = P.pos.clone().sub(C), b = c.clone ? c.clone().sub(C) : new B.V(c.x, c.y, c.z).sub(C); return [+a.angleTo(b).toFixed(3), +C.distanceTo(P.pos).toFixed(2)]; };
      const pk = window.__ch3.parts.snails.peek; P.vel.set(3, 0, 0);
      const o = S.TUNE.STILL; S.TUNE.STILL = -1; hold(45); const a = cam(); S.TUNE.STILL = o; hold(50); const b = cam();
      return { id, a, b, t: S.state().target, at: [app.x, app.y, app.z].map((v) => +v.toFixed(1)) };
    }, id);
    await page.evaluate(() => { window.__dive.G.paused = true; }); await page.waitForTimeout(120); await page.screenshot({ path: __dirname + `/../shots/pk-${id}.png` }); await page.evaluate(() => { window.__dive.G.paused = false; });
    console.log(JSON.stringify(r)); if (r.b[0] > r.a[0] + 0.03) better++; if (r.b[0] < r.a[0] - 0.02) worse++;
  }
  check('the camera shows the snail further out from your penguin at most of them, and nowhere worse', better >= 4 && worse === 0, `${better} better, ${worse} worse`);
  L.summary(h);
};
