// Submitted triangles and draw calls per frame in Waterville (the vfy/perf-rime.js pattern): every landmark, at the
// surface (y -0.3) and underwater, four headings x two pitches (0, -0.5), scuba, 844x390. Budget: 600k tris / 260 calls
// at the busiest view; aim 350k / 190 in free swim (the open-water spots, marked *).
// node harness.js ch3b/part2/perf-waterville.js [--mobile]
const L = require('../../part2/lib.js');
const HATSAVE = { ...L.ch2Done(), ch3: { step: 'arrive', seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false } };
HATSAVE.relics = { ...(HATSAVE.relics || {}), compass: true, tooth: true, horn: true, lens: true, key: true, hat: true, saddle: true, bridle: true };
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
  await L.gotoWV(page, h, HATSAVE); await page.waitForTimeout(1500);
  console.log('title', JSON.stringify(await perFrame()));
  await L.startDive(page, 'scuba'); console.log('HAT visible', await page.evaluate(() => window.__dive.penguin.hat.visible), 'mode', await page.evaluate(() => window.__dive.G.mode));
  let WT = 0, WC = 0, wtAt = '', wcAt = '', FT = 0, FC = 0, ftAt = '';
  const at = async (label, x, y, z, free = false) => {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.5]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 60; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
      await page.waitForTimeout(150);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    if (free) { if (wt > FT) { FT = wt; ftAt = label; } FC = Math.max(FC, wc); }
    console.log((free ? '* ' : '  ') + label.padEnd(26), 'worst tri', wt, 'worst calls', wc);
  };
  const W = await page.evaluate(() => window.__dive.world.landmarks);
  const both = async (label, x, z, under, free) => { await at(label + ' surface', x, -0.3, z, free); await at(label + ' under', x, under, z, free); };
  const { spawn, pier, wetBarn: b, saddleKey: k, blueDip: dip } = W;
  await both('spawn', spawn.x, spawn.z, -3, true);
  await both('pier land end', pier.x0 - 3, pier.z - 4, -2);
  await both('pier mid', pier.x, pier.z - 5, -3);
  await both('pier far end', pier.x1 - 4, pier.z, -3);
  await both('town (Marlow south)', W.marlow.x, W.marlow.z - W.marlow.rz - 6, -2.5);
  await at('Wet Barn door', b.door.x - 3, b.door.y, b.door.z);
  await at('Wet Barn inside', b.x, b.y + 1.5, b.z); await at('Wet Barn pocket', b.pocket.x, b.pocket.y - 0.3, b.pocket.z);
  for (const w of W.weeds) await both('weed ' + w.id, w.x, w.z, -Math.min(w.floor - 1.5, 6));
  for (const f of W.flats) await both('flat ' + f.id, f.x, f.z, -Math.max(f.y - 1.2, 1));
  for (const c of W.corrals) await both('corral ' + c.id, c.x, c.z - c.r - 3, -Math.max(c.y - 1.5, 1.2));
  await both('Saddle Key', k.x, k.z - k.r - 6, -2.5);
  await both('derby arch', W.derby.arch.x, W.derby.arch.z, -1.5);
  await both('Blue Dip', dip.x, dip.z, -12);
  await at('Blue Dip floor', dip.x, -(dip.floor - 2), dip.z);
  for (const [n, x, z] of [['W', -165, 0], ['E', 165, 20], ['N', 0, 165], ['S', 20, -165]]) await both('edge ' + n, x, z, -10, true);
  for (const [n, x, z] of [['open lagoon NW', -70, 90], ['open lagoon SE', 80, -40], ['open ranch', -20, -100]]) await both(n, x, z, -3, true);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt);
  console.log('FREE SWIM worst tri', FT, '@', ftAt, ' calls', FC);
  L.check('busiest view within 600k tris', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('busiest view within 260 draw calls', WC <= 260, `${WC} @ ${wcAt}`);
  console.log((FT <= 350000 && FC <= 190 ? 'AIM MET' : 'AIM MISSED') + ` free swim ${FT}/${FC} (aim 350k/190)`);
  L.summary(h);
};
