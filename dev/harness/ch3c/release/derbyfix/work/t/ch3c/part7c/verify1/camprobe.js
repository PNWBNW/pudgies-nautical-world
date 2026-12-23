// care step: swim into the Wet Barn's pocket beside Dusty (as a player does to talk to him), press TALK: does the camera move?
const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('care', { talked: process.env.JOBS ? L.TALKED7.slice(0, 3) : L.TALKED7.slice() }, L.STAL('Clover', 'lilac', process.env.JOBS ? 0.5 : 1)));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys && window.__ch3.parts.care, null, { timeout: 60000 });
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, st = c3.parts.story, V = B.V, wb = c3.C.L.wetBarn;
    B.wait(1); if (st.open) st.hide();
    const out = { step: c3.ch3.s.step, tries: [] };
    const f = cb.folk.dusty;
    const sx = f.spot ? f.spot.x : f.pos.x, sz = f.spot ? f.spot.z : f.pos.z;
    // a few places a player might be when they press TALK on Dusty: in the pocket at 1..4 m from his talk point, and by the stall
    const spots = [[sx - 3, -2.8, sz], [sx - 1.5, -2.8, sz + 1], [sx + 1.5, -2.8, sz], [sx + 2.5, -3.5, sz - 1], [wb.stall.x - 3, wb.stall.y + 0.5, wb.stall.z]];
    for (const [x, y, z] of spots) {
      P.pos.set(wb.door.x - 4, -0.4, wb.door.z); P.vel.set(0, 0, 0); B.wait(0.5);
      B.swim(new V(wb.door.x - 1, -3.8, wb.door.z), 1, 0.8, 20); B.swim(new V(wb.door.x + 3, -4.4, wb.door.z), 0.8, 0.8, 20);
      B.swim(new V(x, y, z), 0.8, 0.6, 20); B.wait(2.5);
      const rec = { at: [+P.pos.x.toFixed(1), +P.pos.y.toFixed(1), +P.pos.z.toFixed(1)], word: c3.C.act.word, best: c3.C.act.best?.id || null };
      if (rec.best === 'talk-dusty') {
        const c0 = d.camera.position.clone(); B.wait(0.5); rec.idle = +d.camera.position.distanceTo(c0).toFixed(3);
        const c1 = d.camera.position.clone(), p1 = P.pos.clone(); B.press('b'); rec.speaker = st.speaker; B.wait(1.5);
        rec.dC = +d.camera.position.distanceTo(c1).toFixed(3); rec.dP = +P.pos.distanceTo(p1).toFixed(3);
        let g = 0; while (st.open && g++ < 8) st.hide();
      }
      out.tries.push(rec);
    }
    return out;
  });
  console.log(JSON.stringify(r));
  L.check('talking to Dusty in the care step never moves the camera (beyond idle drift + 0.05)', r.tries.filter((t) => t.speaker).every((t) => t.dC <= t.idle * 3 + 0.05), JSON.stringify(r.tries));
  L.summary(h);
};
