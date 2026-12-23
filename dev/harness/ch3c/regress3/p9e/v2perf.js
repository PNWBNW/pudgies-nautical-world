// verify2 perf: submitted triangles and draw calls per frame on Waterville with everything part 9 draws switched on
// (7 kept + the baby and its tag in the tank, Old Wanderer found, the slugs, the folk and their ripples, the charm on a
// ridden stallion), over a 40 m grid of the whole lagoon and the hand-picked busy spots, at the top (camera above the
// water) and 1.5 m down, four headings each. Budget 600k / 260. Also: no shader program compiled after the dive starts.
const L = require('../../part9/verify2/v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const seven = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];
  await L.gotoWV(page, h, L.seedV('done', { done: true, derbyWon: true, talked: ['hollis', 'mama', 'baby-0', 'ending', 'tip-board'] }, { snailsGiven: seven, wandererFound: true }, { snails: seven, wanderer: true }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const rows = [];
  const at = async (label, x, z, top, yy = null) => {
    let wt = 0, wc = 0;
    for (const yaw of [0, 1.57, 3.14, 4.71]) {
      const r0 = await page.evaluate(([x, z, top, yaw, yy]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; const fl = -d.world.floorDepth(x, z); const y = yy !== null ? yy : top ? -0.3 : Math.max(-1.5, fl + 0.7);
        for (let i = 0; i < 12; i++) { P.pos.set(x, top ? Math.max(fl + 0.7, -2.2) : y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; d.step(1 / 30); }
        for (let i = 0; i < 45; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = top ? 0 : -0.15; P.air = 30; d.step(1 / 30); }
        return d.topside ? d.topside.above : null; }, [x, z, top, yaw, yy]);
      await page.waitForTimeout(120);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    rows.push([label, wt, wc]);
  };
  const T = await page.evaluate(() => { const sn = window.__ch3.parts.snails, d = window.__dive, Lm = d.world.landmarks, c = window.__ch3.parts.cowboys.folk.hollis; return { tank: sn.TANK, h: { x: c.pos.x, z: c.pos.z }, s8: sn.centre('s8'), barn: Lm.wetBarn, corrals: Lm.corrals, key: Lm.saddleKey, spawn: Lm.spawn }; });
  // hand-picked
  await at('tank front, top', T.tank.x, T.tank.z - 4.5, true);
  await at('tank 10 m, top', T.tank.x + 2, T.tank.z - 10, true);
  await at('Hollis, top', T.h.x + 2, T.h.z - 2, true);
  await at('Hollis, 1.5 m', T.h.x + 4, T.h.z - 4, false);
  for (const [i, c] of T.corrals.entries()) { await at('corral ' + (i + 1) + ' out, 1.5 m', c.x + c.r + 3, c.z, false); await at('corral ' + (i + 1) + ', top', c.x + c.r + 6, c.z - 6, true); }
  await at('pool 1 (Old Wanderer)', T.s8.x + 2, T.s8.z, false);
  await at('barn inside', T.barn.x1 - 3, T.barn.z0 + 3, false, -3.5);
  await at('spawn, top', T.spawn.x, T.spawn.z, true);
  // the charm while riding near the key
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, B = window.__b; R.place('near'); R.mount(null, { seated: true }); for (let i = 0; i < 20; i++) B.tick(); });
  for (let k = 0; k < 2; k++) { await page.waitForTimeout(150); const r = await perFrame(); rows.push(['riding (charm)', r.tri, r.calls]); if (r.tri > WT) { WT = r.tri; wtAt = 'riding'; } if (r.calls > WC) { WC = r.calls; wcAt = 'riding'; } }
  const charm = await page.evaluate(() => window.__ch3.parts.snails.state().charm);
  await page.evaluate(() => { const R = window.__ch3.parts.ride; if (R.mounted) R.dismount(); });
  // the grid
  for (let x = -160; x <= 160; x += 40) for (let z = -160; z <= 160; z += 40) {
    const ok = await page.evaluate(([x, z]) => window.__dive.world.solidDist(new (window.__dive.P.pos.constructor)(x, -0.3, z)) > 0.6 && window.__dive.world.floorDepth(x, z) > 0.8, [x, z]);
    if (!ok) continue;
    await at(`grid ${x},${z} top`, x, z, true);
    await at(`grid ${x},${z} 1.5m`, x, z, false);
  }
  rows.sort((a, b) => b[1] - a[1]);
  for (const r of rows.slice(0, 12)) console.log(String(r[0]).padEnd(28), 'tri', r[1], 'calls', r[2]);
  console.log('max calls rows', JSON.stringify(rows.slice().sort((a, b) => b[2] - a[2]).slice(0, 4)));
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt, ' programs', prog0, '->', prog1, ' views', rows.length, 'charm', charm);
  check(`budget: worst ${WT} triangles (<= 600k) and ${WC} draw calls (<= 260)`, WT <= 600000 && WC <= 260);
  check('the charm was drawn while riding', charm);
  check('no shader program built after the dive started', prog1 === prog0, `${prog0} -> ${prog1}`);
  L.summary(h);
};
