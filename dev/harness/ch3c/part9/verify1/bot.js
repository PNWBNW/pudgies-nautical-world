// MY snorkel bot: from the arrival spot, nearest-first order (not the builder's), the stick and the view only (window.__b:
// input.state's stick, the view turned as a thumb would). Each leg: at the top to over the snail, a breath, down to
// 0.9 m off its face, let go, wait; if it hasn't come in 3 s, nudge in; then straight up. The Wet Barn by its door and
// pocket. Fails on any air warning (under 6 s of air away from the top) or on a float-up.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await L.gotoWV(page, h, L.seedV('grapes'));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const order = await page.evaluate(() => {
    const S = window.__ch3.parts.snails, sp = window.__dive.world.landmarks.spawn; let at = { x: sp.x, z: sp.z }; const left = S.spots.slice(), out = [];
    while (left.length) { left.sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)); const n = left.shift(); out.push(n.id); at = n; }
    return out;
  });
  console.log('order', order.join(' '));
  const t0 = await page.evaluate(() => window.__b.t);
  for (const id of order) {
    const r = await page.evaluate((id) => {
      const B = window.__b, d = window.__dive, P = d.P, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === id), c = S.centre(id);
      const got = () => (id === 's8' ? S.state().wanderer : S.state().carried.includes(id));
      const a0 = B.minAir; B.minAir = 1e9; const tS = B.t;
      const hl = Math.hypot(s.up.x, s.up.z), hx = hl > 0.15 ? s.up.x / hl : 0, hz = hl > 0.15 ? s.up.z / hl : 0;
      const off = id === 's8' ? 1.0 : 0.9;
      const app = { x: c.x + s.up.x * off + hx * 0.1, y: Math.min(-0.55, c.y + s.up.y * off), z: c.z + s.up.z * off + hz * 0.1 };
      if (!s.barn) app.y = Math.max(app.y, -d.world.floorDepth(app.x, app.z) + 0.6);
      let tries = 0;
      if (s.barn) {
        const W = d.world.landmarks.wetBarn;
        B.swim({ x: W.door.x - 7, y: -0.25, z: W.door.z }, 1, 1.2, 150); B.wait(1.5, 0);
        B.swim({ x: W.door.x - 2.5, y: W.door.y, z: W.door.z }, 1, 0.7, 20);
        B.swim({ x: W.door.x + 2.5, y: W.door.y + 0.4, z: W.door.z }, 0.8, 0.7, 20);
        B.swim({ x: W.pocket.x, y: W.pocket.y - 0.2, z: W.pocket.z }, 0.8, 0.8, 20); B.wait(1.5, 0);
        B.swim(app, 0.5, 0.4, 20);
        for (; tries < 4 && !got(); tries++) { B.wait(2.5, 0); if (!got()) B.swim(c, 0.2, 0.8, 1.5); }
        B.swim({ x: W.pocket.x, y: W.pocket.y - 0.2, z: W.pocket.z }, 0.8, 0.8, 20); B.wait(1.5, 0);
        B.swim({ x: W.door.x + 2.5, y: W.door.y + 0.4, z: W.door.z }, 0.8, 0.7, 20);
        B.swim({ x: W.door.x - 2.5, y: W.door.y, z: W.door.z }, 1, 0.7, 20);
        B.swim({ x: W.door.x - 7, y: -0.25, z: W.door.z }, 1, 0.6, 20); B.wait(1.2, 0);
      } else {
        B.swim({ x: app.x + hx * 1.5, y: -0.25, z: app.z + hz * 1.5 }, 1, 1.0, 160); B.wait(1.5, 0);
        B.swim(app, 0.5, 0.4, 20);
        for (; tries < 4 && !got(); tries++) { B.wait(2.5, 0); if (!got()) B.swim(c, 0.2, 0.8, 1.5); }
        B.swim({ x: P.pos.x + hx * 1.2, y: -0.25, z: P.pos.z + hz * 1.2 }, 1, 0.4, 20); B.wait(1.2, 0);
      }
      const out = { id, got: got(), tries, secs: +(B.t - tS).toFixed(1), minAir: +B.minAir.toFixed(1), warn: B.warn, floats: B.floats };
      B.minAir = Math.min(B.minAir, a0);
      // LEAVE HER, as a player would (BUBBLE), so the next leg starts clean
      if (id === 's8') { out.word = window.__ch3.C.act.word; }
      window.__ch3.parts.story.hide?.();
      return out;
    }, id);
    console.log(JSON.stringify(r));
  }
  const s = await L.sst(page);
  const B = await page.evaluate(() => ({ t: window.__b.t, minAir: window.__b.minAir, warn: window.__b.warn, floats: window.__b.floats }));
  console.log(JSON.stringify(B), 'game secs', (B.t - t0).toFixed(0));
  check('bot found all 8 on the snorkel (7 carried + Old Wanderer)', s.carried.length === 7 && s.wanderer, JSON.stringify({ c: s.carried, w: s.wanderer }));
  check('no air warning', !B.warn, String(B.minAir));
  check('never floated up out of air', B.floats === 0, String(B.floats));
  L.summary(h);
};
