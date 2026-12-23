// verify2: triangles and draw calls per frame for part 6's own views (the perf-waterville.js counting pattern):
// riding (the ride camera) past each corral, the pier, the town, the barn door, each weed patch with the wild herd,
// galloping; taming at each weed patch; the stall jobs inside the barn. Four headings each. Plus: no shader program
// compiled after the dive starts (tame, name, ride, gallop, stall, the saddle card).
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
  await L.boot(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled'] }, L.STAL('Taffy', 'sunpatch', 1)));
  await page.waitForTimeout(2000);
  const prog0 = await L.ev(page, () => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const rec = (label, r) => { if (r.tri > WT) { WT = r.tri; wtAt = label; } if (r.calls > WC) { WC = r.calls; wcAt = label; } };
  const W = await L.ev(page, () => window.__dive.world.landmarks);
  const ride = async (label, x, z, gallop = false) => {
    let wt = 0, wc = 0;
    for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await L.ev(page, ([x, z, yaw, gallop]) => { const d = window.__dive, B = window.__b, c = window.__ch3, R = c.parts.ride, T = window.__T; if (c.parts.story.open) c.parts.story.hide(); if (!R.mounted) { R.place('near'); R.mount(null, { seated: true }); } T.on = true; T.my = gallop ? 1 : 0; for (let i = 0; i < 45; i++) { R.h.pos.set(x, -0.4, z); d.P.pos.set(x, 0, z); d.P.air = 30; if (gallop && i === 20) d.input.state.a.pressed = true; B.tick(); } }, [x, z, yaw, gallop]);
      await L.ev(page, (yaw) => { const R = window.__ch3.parts.ride; }, yaw);
      await page.waitForTimeout(120);
      const r = await perFrame(); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    rec('ride ' + label, { tri: wt, calls: wc }); console.log('ride ' + label.padEnd(22), wt, wc);
  };
  for (const c of W.corrals) await ride('corral ' + c.id, c.x - c.r - 4, c.z);
  await ride('pier', W.pier.x, W.pier.z - 6);
  await ride('town', W.marlow.x, W.marlow.z - W.marlow.rz - 6);
  await ride('barn door', W.wetBarn.door.x - 6, W.wetBarn.door.z);
  for (const w of W.weeds) await ride('weed ' + w.id, w.x, w.z, true);
  await ride('derby arch gallop', W.derby.arch.x, W.derby.arch.z, true);
  // taming at each weed patch
  for (const [i, w] of W.weeds.entries()) {
    await L.ev(page, (i) => { const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C; const T = window.__T; T.on = false; if (p.ride.mounted) p.ride.dismount('t'); for (let k = 0; k < 5; k++) B.tick(); const wd = C.L.weeds[i], hs = p.stallion.wild[i % p.stallion.wild.length]; hs.pos.set(wd.x + 3, Math.max(-3, wd.floor + 1.4), wd.z); for (let k = 0; k < 10; k++) { P.pos.set(hs.pos.x - 3, hs.pos.y + 0.5, hs.pos.z); P.vel.set(0, 0, 0); B.tick(); } c.ch3.setStep('tame'); p.tame.start(hs, {}); for (let k = 0; k < 90; k++) B.tick(); }, i);
    await page.waitForTimeout(120);
    const r = await perFrame(); rec('tame weed ' + w.id, r); console.log('tame weed ' + w.id, r.tri, r.calls);
    await L.ev(page, () => { const p = window.__ch3.parts; p.tame.slideOff(); for (let k = 0; k < 5; k++) window.__b.tick(); window.__ch3.ch3.setStep('derby'); });
  }
  // the stall jobs
  await L.ev(page, () => { const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts; p.ride.place('stall'); const J = p.care.jobPoint; for (let i = 0; i < 60; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; B.tick(); } p.care.feedNow(); for (let i = 0; i < 30; i++) B.tick(); });
  await page.waitForTimeout(120);
  { const r = await perFrame(); rec('stall jobs', r); console.log('stall jobs', r.tri, r.calls); }
  const prog1 = await L.ev(page, () => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt, 'programs', prog0, '->', prog1);
  L.check('part 6 views within 600k tris', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('part 6 views within 260 draw calls', WC <= 260, `${WC} @ ${wcAt}`);
  L.check('no new shader programs after the dive started', prog1 === prog0, `${prog0} -> ${prog1}`);
  L.summary(h);
};
