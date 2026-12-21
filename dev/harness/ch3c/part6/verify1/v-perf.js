// Perf, part 6: triangles and draw calls per frame (the perf-waterville.js counter) while RIDING (mounted, the ride
// camera) past every landmark of Waterville at the top and 3 m under, eight headings, gallop; while TAMING at each weed
// patch (the fixed camera, through the bucks, the herd about); and at the stall (stallion in, the jobs' props up).
// Budget 600k / 260. Shader programs: none built after the dive's warm-up.
// node harness.js ch3c/part6/verify1/v-perf.js [--mobile]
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
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Pebble', 'coral', 1)));
  await L.dive(page, 'scuba'); await L.setup(page);
  await page.waitForTimeout(2000);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const note = (label, r) => { if (r.tri > WT) { WT = r.tri; wtAt = label; } if (r.calls > WC) { WC = r.calls; wcAt = label; } };
  const spots = await page.evaluate(() => { const L = window.__dive.world.landmarks; const out = []; for (const c of L.corrals) out.push(['corral #' + c.id, c.x, c.z]); out.push(['pier', L.pier.x, L.pier.z]); out.push(['barn door', L.wetBarn.door.x - 6, L.wetBarn.door.z]); out.push(['spawn', L.spawn.x, L.spawn.z]); L.weeds.forEach((w, i) => out.push(['weed ' + i, w.x, w.z])); (L.flats || []).forEach((f, i) => out.push(['flat ' + i, f.x, f.z])); return out; });
  console.log('spots', spots.length);
  for (const [label, x, z] of spots) {
    let wt = 0, wc = 0;
    for (const deep of [false, true]) for (let k = 0; k < 8; k++) {
      await page.evaluate(([x, z, yaw, deep, k]) => {
        const c = window.__ch3, R = c.parts.ride, d = window.__dive, B = window.__b, st = d.input.state;
        if (R.riding) R.dismount(); if (c.parts.story.open) c.parts.story.hide();
        R.place('near');
        // stand off 12 m, facing the spot (the busiest framing)
        const px = x - Math.sin(yaw) * 12, pz = z - Math.cos(yaw) * 12;
        R.h.pos.set(px, deep ? -3 : -0.85, pz); R.h.yaw = yaw; R.mount(null, { seated: true });
        const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = 0.4; st.lookY = deep ? -0.15 : 0; st.lookIdle = deep ? 0 : 2; };
        for (let i = 0; i < 40; i++) { if (k % 4 === 0 && i === 20) st.a.pressed = true; B.tick(); }
        d.input.poll = poll0;
      }, [x, z, k * Math.PI / 4, deep, k]);
      await page.waitForTimeout(80);
      const r = await perFrame(); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    note('riding @ ' + label, { tri: wt, calls: wc });
    console.log(('riding @ ' + label).padEnd(30), 'worst tri', wt, 'calls', wc);
  }
  // taming at each weed patch, the herd about
  const nW = await page.evaluate(() => window.__dive.world.landmarks.weeds.length);
  await page.evaluate(() => { const R = window.__ch3.parts.ride; if (R.riding) R.dismount(); });
  for (let i = 0; i < nW; i++) {
    let wt = 0, wc = 0;
    await page.evaluate((i) => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, wd = c.C.L.weeds[i]; if (p.tame.busy) p.tame.slideOff(); const w = p.stallion.wild[i % p.stallion.wild.length]; w.pos.set(wd.x + 4, Math.max(-3, wd.floor + 1.4), wd.z); for (let k = 0; k < 10; k++) { P.pos.set(w.pos.x - 2, w.pos.y + 0.6, w.pos.z); P.vel.set(0, 0, 0); d.step(1 / 30); } P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); p.tame.start(w, {}); }, i);
    for (let k = 0; k < 6; k++) { await page.evaluate(() => { const d = window.__dive; for (let n = 0; n < 25; n++) d.step(1 / 30); }); await page.waitForTimeout(60); const r = await perFrame(); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls); }
    note('taming @ weed ' + i, { tri: wt, calls: wc });
    console.log(('taming @ weed ' + i).padEnd(30), 'worst tri', wt, 'calls', wc);
  }
  await page.evaluate(() => { const p = window.__ch3.parts; if (p.tame.busy) p.tame.slideOff(); window.__ch3.ch3.setStep('derby'); });
  // the stall, jobs under way
  {
    let wt = 0, wc = 0;
    await page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, J = p.care.jobPoint; p.ride.place('stall'); for (let k = 0; k < 20; k++) { P.pos.copy(J); P.vel.set(0, 0, 0); d.step(1 / 30); } p.care.feedNow(); });
    for (let k = 0; k < 8; k++) { await page.evaluate((k) => { const d = window.__dive, P = d.P; P.yaw = k * Math.PI / 4; for (let n = 0; n < 6; n++) d.step(1 / 30); }, k); await page.waitForTimeout(60); const r = await perFrame(); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls); }
    note('stall', { tri: wt, calls: wc }); console.log('stall'.padEnd(30), 'worst tri', wt, 'calls', wc);
  }
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt, ' programs', prog0, '->', prog1);
  L.check('busiest part-6 view within 600k tris', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('busiest part-6 view within 260 calls', WC <= 260, `${WC} @ ${wcAt}`);
  L.check('no shader program built after the warm-up', prog1 === prog0, `${prog0} -> ${prog1}`);
  L.summary(h);
};
