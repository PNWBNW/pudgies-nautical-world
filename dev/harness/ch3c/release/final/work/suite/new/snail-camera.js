// the camera's lean beside a snail: small steps in and out, none while a card is open, none with reduced motion, none upright-only trouble
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part9/lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  for (const [w, hh, calm] of [[844, 390, 0], [390, 844, 0], [844, 390, 1]]) {
    await page.emulateMedia({ reducedMotion: calm ? 'reduce' : 'no-preference' }); await page.setViewportSize({ width: w, height: hh });
    await L.gotoWV(page, h, L.seed9({})); await L.dive(page, 'snorkel'); await L.setup(page);
    const r = await page.evaluate(() => {
      const d = window.__dive, P = d.P, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === 's3'), c = S.centre('s3'), B = window.__b; S.TUNE.HOLD = 1e9;
      const hl = Math.hypot(s.up.x, s.up.z), hx = hl > 0.2 ? s.up.x / hl : 1, hz = hl > 0.2 ? s.up.z / hl : 0, at = { x: c.x + s.up.x * 0.75 + hx * 0.2, y: c.y + s.up.y * 0.75 + 0.1, z: c.z + s.up.z * 0.75 + hz * 0.2 };
      const yaw = Math.atan2(c.x - at.x, c.z - at.z);
      let last = d.camera.position.clone(), max = 0; const hold = (n, away = 0) => { max = 0; for (let i = 0; i < n; i++) { P.pos.set(at.x + away * hx, at.y, at.z + away * hz); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; B.tick(); max = Math.max(max, d.camera.position.distanceTo(last)); last.copy(d.camera.position); } return d.camera.position.clone(); };
      const o = S.TUNE.STILL; S.TUNE.STILL = -1; hold(80); const c0 = hold(5); S.TUNE.STILL = o; hold(70); const step = max; hold(80); const c1 = hold(10), settled = max;
      // a card opens here (any card): the view must be the plain one, and not move while it is up
      const Y = window.__ch3.parts.story; Y.talkTo('hollis'); const open = Y.open; hold(60); const talkMove = max, c2 = hold(1), stillOpen = Y.open; Y.hide?.();
      S.TUNE.STILL = -1; const c3 = hold(80), out = max;
      return { lean: +c0.distanceTo(c1).toFixed(2), step: +step.toFixed(3), settled: +settled.toFixed(3), open, stillOpen, talk: +c2.distanceTo(c1).toFixed(2), talkMove: +talkMove.toFixed(3), back: +c3.distanceTo(c0).toFixed(2), out: +out.toFixed(3) };
    });
    console.log('R', w, calm, JSON.stringify(r));
    check(`${w} calm=${calm}: ${calm ? 'no lean' : 'leans, gently'}`, calm ? r.lean < 0.05 : r.lean > 0.8 && r.step < 0.35, JSON.stringify(r));
    check(`${w} calm=${calm}: a card open: the view stays where it is`, r.open && r.stillOpen && r.talk < 0.06 && r.talkMove < 0.03, JSON.stringify([r.talk, r.talkMove]));
    check(`${w} calm=${calm}: back to where it was after`, r.back < 0.1);
  }
  L.summary(h);
};
