// Part 6's worst views: triangles and draw calls per frame (the perf-waterville.js counter), 844x390. Taming at each
// Whisper Weed patch (the fixed camera, several frames through the bucks), riding past corral #1 and round the
// lagoon (at the top and under, four headings, a gallop), the Wet Barn's stall with the jobs going (the food in the air,
// sparkles), corral #1 with your stallion resting there. Budget 600k / 260. And no shader program is built after the
// dive has started (everything part 6 draws was made at the start and warmed).
// node harness.js ch3c/part6/perf6.js [--mobile]
const L = require('./lib.js');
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
  await L.gotoWV(page, h, L.seed6('mend', { grapes: 6, talked: ['hello', 'hattie', 'dusty', 'saddled', 'tip-tame', 'tip-care'] }, L.STAL('Clover', 'coral', 1)));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.waitForTimeout(1500);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const note = (label, r) => { if (r.tri > WT) { WT = r.tri; wtAt = label; } if (r.calls > WC) { WC = r.calls; wcAt = label; } };
  const frames = async (label, n = 4, between = null) => {
    let wt = 0, wc = 0;
    for (let k = 0; k < n; k++) { if (between) await page.evaluate(between); await page.waitForTimeout(60); const r = await perFrame(); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls); }
    note(label, { tri: wt, calls: wc });
    console.log('  ' + label.padEnd(34), 'worst tri', wt, 'worst calls', wc);
  };
  const W = await page.evaluate(() => window.__dive.world.landmarks.weeds);
  // taming at each patch (the camera is the tame part's, fixed)
  for (let i = 0; i < W.length; i++) {
    await page.evaluate((i) => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, B = window.__b, wd = c.C.L.weeds[i]; const w = p.stallion.wild[i]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); d.input.state.enabled = false; for (let k = 0; k < 30; k++) { P.pos.set(w.pos.x - 2.5, w.pos.y + 0.6, w.pos.z); P.vel.set(0, 0, 0); P.yaw = i * 1.3; B.tick(); } P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); p.tame.start(w, {}); for (let k = 0; k < 60; k++) B.tick(); }, i);
    await frames('taming at weed ' + 'ABC'[i], 6, () => { const B = window.__b; for (let k = 0; k < 9; k++) B.tick(); });
    await page.evaluate(() => { const t = window.__ch3.parts.tame; if (t.busy) { t.tameNow(); for (let k = 0; k < 80; k++) window.__b.tick(); window.__ch3.parts.story.hide?.(); for (let k = 0; k < 5; k++) window.__b.tick(); } });
  }
  // riding: past corral #1 and round the lagoon, top and under, four headings, gallop
  const spots = await page.evaluate(() => { const L = window.__dive.world.landmarks, c1 = L.corrals.find((k) => k.id === 1); return [['corral #1', c1.x - 14, c1.z], ['corral #3', L.corrals[2].x - 14, L.corrals[2].z], ['marlow pier', L.pier.x, L.pier.z - 14], ['spawn', L.spawn.x, L.spawn.z], ['weed B', L.weeds[1].x + 8, L.weeds[1].z]]; });
  for (const [label, x, z] of spots) for (const under of [false, true]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
    await page.evaluate(([x, z, yaw, under]) => { const c = window.__ch3, R = c.parts.ride, d = window.__dive, B = window.__b, st = d.input.state; if (R.mounted) R.dismount(); R.place('near'); R.h.pos.set(x, under ? -3 : -0.85, z); R.h.yaw = yaw; R.mount(null, { seated: true }); st.enabled = true; const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = 0.5; st.lookIdle = under ? 0 : 2; st.lookX = 0; st.lookY = 0; }; for (let k = 0; k < 40; k++) { if (k === 20) st.a.pressed = true; B.tick(); if (under) R.h.pos.y = Math.min(R.h.pos.y, -3); } d.input.poll = poll0; st.enabled = false; }, [x, z, yaw, under]);
    const r = await perFrame(); note(`riding ${label} ${under ? 'under' : 'top'} yaw ${yaw}`, r);
  }
  console.log('  riding: worst so far', WT, WC);
  // the stall with the jobs going
  await page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, B = window.__b; if (p.ride.mounted) p.ride.dismount(); p.ride.place('stall'); p.ride.energy = 0.4; const J = p.care.jobPoint; for (let k = 0; k < 20; k++) { P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; B.tick(); } p.care.feedNow(); for (let k = 0; k < 10; k++) B.tick(); });
  await frames('stall: feeding', 4);
  await page.evaluate(() => { const p = window.__ch3.parts, B = window.__b; p.care.brushNow(); p.care.bedNow(); for (let k = 0; k < 10; k++) B.tick(); p.story.hide?.(); });
  await frames('stall: brushed, fresh bed', 3);
  // corral #1, resting, you by the rail
  await page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, B = window.__b, cr = c.C.L.corrals.find((k) => k.id === 1); p.ride.place('corral'); for (let k = 0; k < 40; k++) { P.pos.set(cr.x - 9, -1, cr.z); P.yaw = Math.PI / 2; P.vel.set(0, 0, 0); B.tick(); } });
  await frames('corral #1, resting', 3);
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt, ' programs', prog0, '->', prog1);
  L.check('busiest part-6 view within 600k tris', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('busiest part-6 view within 260 draw calls', WC <= 260, `${WC} @ ${wcAt}`);
  L.check('no shader program built after the dive started', prog1 === prog0, `${prog0} -> ${prog1}`);
  L.summary(h);
};
