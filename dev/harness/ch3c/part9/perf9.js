// Part 9's busiest views: triangles and draw calls per frame (WebGL counter), 844x390 (or --mobile). A full tank (all 7,
// the baby and its tag), the folk treading with their ripples: Saddle Key from the top at Hollis's spot and from the
// porch side, looking all round; under the water at the folk; corral #2's slugs; Old Wanderer and her babies in pool 1
// (under and at the top); the Wet Barn's rail. Budget 600k / 260 (aim 480k / 210). No shader program is built after
// 2 s into the dive (the snails, the tank, the ripples are all made at load).
const L = require('./lib.js');
const { check } = L;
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
  await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.gotoWV(page, h, L.seed9({ talked: [...L.TALKED9, 'hollis', 'mama', 'baby-2', 'saddled'] }, { snailsGiven: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wandererFound: true }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.waitForTimeout(2000);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const note = async (label) => {
    await page.waitForTimeout(60);
    const r = await perFrame();
    const v = await page.evaluate(() => { const S = window.__ch3.parts.snails.state(); return { tank: S.tank, above: window.__dive.topside.above }; });
    if (r.tri > WT) { WT = r.tri; wtAt = label; } if (r.calls > WC) { WC = r.calls; wcAt = label; }
    console.log('  ' + label.padEnd(46), 'tri', r.tri, 'calls', r.calls, JSON.stringify(v));
  };
  // at (x, z): dived once, then up to the top (the camera up out of the water) or held at depth y, looking round
  const view = async (label, x, z, y = null) => {
    for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, z, y, yaw]) => {
        const d = window.__dive, P = d.P, B = window.__b;
        for (let i = 0; i < 6; i++) { P.pos.set(x, -2.2, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; B.tick(); }
        for (let i = 0; i < 50; i++) { P.pos.set(x, y ?? -0.3, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = y === null ? 0 : -0.2; B.tick(); }
      }, [x, z, y, yaw]);
      await note(`${label}, facing ${yaw}`);
    }
  };
  const H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.hollis);
  await view('Hollis\'s spot, at the top', H.x, H.z - 3);
  await view('off the porch, at the top', -3.5, 29);
  await view('under the folk, 1.6 m', H.x + 2, H.z - 6, -1.6);
  await view('corral #2 (slugs), 2 m', 17 + 7.5, 30, -2.2);
  const w = await page.evaluate(() => window.__ch3.parts.snails.centre('s8'));
  await view('Old Wanderer, 1.2 m', w.x + 2, w.z + 2, -1.0);
  await view('Old Wanderer, at the top', w.x + 2, w.z + 2);
  await view('the Wet Barn rail', -45.5, -52.5, -4.0);
  await view('Saddle Key from the north-east, at the top', 12, 52);
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('worst tri', WT, 'at', wtAt, '| worst calls', WC, 'at', wcAt, '| programs', prog0, '->', prog1);
  check('under budget (600k tris, 260 calls)', WT <= 600000 && WC <= 260, `${WT} / ${WC}`);
  check('aim (480k tris, 210 calls)', WT <= 480000 && WC <= 210, `${WT} / ${WC}`);
  check('no shader program built after the dive starts', prog1 === prog0, `${prog0} -> ${prog1}`);
  L.summary(h);
};
