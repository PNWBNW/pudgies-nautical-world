// verify3: triangles and draw calls per frame (counted at the WebGL calls, as perf-waterville.js does) at part 6's busiest
// views, with the real game cameras: galloping past corral #1 (the herd), the town and the pier, into the barn door;
// taming at each weed patch (the wild herd about); the stall jobs; the first mount, the first tame and the stall
// compile no new shader programs mid-dive. Eight headings for the ride views. Budget 600k / 260.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  else await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.boot(page, h, L.seed6('rideback', { talked: ['hello', 'hattie', 'dusty', 'tip-tame'], grapes: 2 }, L.STAL('Taffy', 'sunset', 1)));
  await page.waitForTimeout(1500);
  const prog0 = await L.ev(page, () => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const rec = (label, r) => { if (r.tri > WT) { WT = r.tri; wtAt = label; } if (r.calls > WC) { WC = r.calls; wcAt = label; } };
  const W = await L.ev(page, () => window.__dive.world.landmarks);
  const rideBy = async (label, x, z) => {
    let wt = 0, wc = 0;
    for (let k = 0; k < 8; k++) {
      const yaw = k * Math.PI / 4;
      await L.ev(page, ([x, z, yaw]) => {
        const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, R = c.parts.ride, T = window.__T;
        if (c.parts.story.open) c.parts.story.hide();
        if (!R.mounted) { P.pos.set(x, -0.3, z); R.place('near'); R.mount(null, { seated: true }); }
        T.on = true; T.my = 1; T.lx = 0;
        for (let i = 0; i < 40; i++) { T.lx = i < 14 ? 1 : 0; R.h.pos.set(x - Math.sin(yaw) * 0.1 * (40 - i), -0.4, z - Math.cos(yaw) * 0.1 * (40 - i)); P.air = 30; if (i === 25) d.input.state.a.pressed = true; B.tick(); }
      }, [x, z, yaw]);
      // (the ride's yaw follows the stallion's: set it through the rider's heading)
      await page.waitForTimeout(80);
      const r = await perFrame(); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    rec('ride ' + label, { tri: wt, calls: wc }); console.log(('ride ' + label).padEnd(26), wt, wc);
  };
  const c1 = W.corrals.find((c) => c.id === 1);
  await rideBy('corral #1', c1.x - c1.r - 5, c1.z);
  await rideBy('corral #1 near', c1.x, c1.z + c1.r + 3);
  await rideBy('pier', W.pier.x0 ?? W.pier.x, (W.pier.z ?? -50) - 6);
  await rideBy('town', W.marlow.x, W.marlow.z - (W.marlow.rz || 17) - 6);
  await rideBy('barn door', W.wetBarn.door.x - 7, W.wetBarn.door.z);
  await rideBy('derby arch', W.derby.arch.x, W.derby.arch.z);
  for (const w of W.weeds) await rideBy('weed ' + w.id, w.x, w.z);
  const prog1 = await L.ev(page, () => window.__dive.renderer.info.programs.length);
  // taming at each patch (the herd near)
  for (const [i, w] of W.weeds.entries()) {
    await L.ev(page, (i) => { const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, T = window.__T; T.on = false; if (p.ride.mounted) p.ride.dismount('t'); for (let k = 0; k < 5; k++) B.tick(); const wd = C.L.weeds[i], hs = p.stallion.wild[i % p.stallion.wild.length]; p.stallion.claim(hs, 'tame'); hs.pos.set(wd.x + 3, -1.6, wd.z); for (let k = 0; k < 6; k++) { P.pos.set(hs.pos.x - 2, -0.4, hs.pos.z); P.vel.set(0, 0, 0); B.tick(); } c.ch3.setStep('tame'); p.tame.start(hs, {}); for (let k = 0; k < 75; k++) B.tick(); }, i);
    await page.waitForTimeout(100);
    const r = await perFrame(); rec('tame ' + w.id, r); console.log(('tame ' + w.id).padEnd(26), r.tri, r.calls);
    await L.ev(page, () => { const p = window.__ch3.parts; p.tame.slideOff(); for (let k = 0; k < 5; k++) window.__b.tick(); window.__ch3.ch3.setStep('rideback'); });
  }
  const prog2 = await L.ev(page, () => window.__dive.renderer.info.programs.length);
  // the stall
  await L.ev(page, () => { const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, V = B.V, wb = c.C.L.wetBarn; c.ch3.setStep('care'); p.ride.place('stall'); P.pos.set(wb.door.x - 3, -3.6, wb.door.z); for (let i = 0; i < 4; i++) B.tick(); B.swim(new V(wb.door.x + 3, -4, wb.door.z), 0.8, 1, 20, 0.4); B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(1.5); p.care.feedNow(); B.wait(0.5); });
  await page.waitForTimeout(100);
  { const r = await perFrame(); rec('stall', r); console.log('stall'.padEnd(26), r.tri, r.calls); }
  const prog3 = await L.ev(page, () => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt, 'programs', prog0, prog1, prog2, prog3);
  L.check('part 6 views within 600k triangles', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('part 6 views within 260 draw calls', WC <= 260, `${WC} @ ${wcAt}`);
  L.check('no new shader programs from riding, galloping, taming or the stall', prog3 === prog0, `${prog0} -> ${prog1} -> ${prog2} -> ${prog3}`);
  L.summary(h);
};
