// verify1 (part 10): triangles and draw calls per frame (a WebGL counter), 844x390 or --mobile, at the views part 10
// adds: the pier at done with the board, the folk and the riders out on the grid (eight headings, two pitches, on foot
// at the surface and 1.5 m down); at the line mounted (eight headings); the whole Tidal Crown at night with a galloping
// rider (every second), and the riders home by the arch after it. Budget 600k / 260.
const L = require('../lib.js');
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
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const note = async (label) => { await page.waitForTimeout(40); const r = await perFrame(); if (r.tri > WT) { WT = r.tri; wtAt = label; } if (r.calls > WC) { WC = r.calls; wcAt = label; } return r; };
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.evaluate(L.rbInPage); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__ch3.parts.derby.choose('crown'));
  const D0 = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { b: D.board, ls: D.lineSpot }; });
  // on foot round the pier and the grid
  for (const [lab, x, y, z] of [['pier board', D0.b.x, -0.4, D0.b.z + 6], ['pier board 1.5m', D0.b.x, -1.5, D0.b.z + 6], ['line', D0.ls.x - 6, -0.4, D0.ls.z], ['line 1.5m', D0.ls.x - 6, -1.5, D0.ls.z], ['grid far', D0.ls.x + 14, -0.4, D0.ls.z - 10]]) {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.4]) for (let k = 0; k < 8; k++) {
      await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; for (let i = 0; i < 20; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; window.__b.tick(); } }, [x, y, z, k * Math.PI / 4, pitch]);
      const r = await note(`${lab} yaw ${k} pitch ${pitch}`); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    console.log(lab.padEnd(18), 'worst tri', wt, 'calls', wc);
  }
  // mounted at the line, eight headings
  await L.toLine(page, 1);
  { let wt = 0, wc = 0; for (let k = 0; k < 8; k++) { await page.evaluate((y) => { const R = window.__ch3.parts.ride; R.yaw = y; R.h.yaw = y; for (let i = 0; i < 30; i++) window.__b.tick(); }, k * Math.PI / 4); const r = await note(`mounted line yaw ${k}`); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls); } console.log('mounted line'.padEnd(18), 'worst tri', wt, 'calls', wc); }
  // the Crown at night, galloping
  await page.evaluate(() => { window.__ch3.parts.derby.lineUp(); window.__rb.start({ seed: 5, help: false, rings: 0.9, gallop: true }); });
  let rt = 0, rc = 0, n = 0, night = 0;
  for (let k = 0; k < 240; k++) {
    const st = await page.evaluate(() => { window.__rb.ticks(30); const D = window.__ch3.parts.derby; return { done: D.me.done, night: D.nightK }; });
    const r = await note(`crown race ${k}s`); rt = Math.max(rt, r.tri); rc = Math.max(rc, r.calls); n++; night = Math.max(night, st.night);
    if (st.done) break;
  }
  console.log('crown race'.padEnd(18), 'worst tri', rt, 'calls', rc, 'samples', n, 'night', night);
  // home by the arch: the riders stay a while; the camera turned round
  await page.evaluate(() => window.__rb.stop());
  { let wt = 0, wc = 0; for (let k = 0; k < 16; k++) { await page.evaluate(() => { const c = window.__ch3, B = window.__b; for (let i = 0; i < 30; i++) { if (c.parts.story.open && i % 10 === 0) B.press('b'); else B.tick(); } }); const r = await note(`after race ${k}`); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls); } console.log('after race'.padEnd(18), 'worst tri', wt, 'calls', wc); }
  console.log('WORST tri', WT, '@', wtAt, '| calls', WC, '@', wcAt);
  check('under budget at part 10\'s busiest views (600k tris, 260 calls)', WT <= 600000 && WC <= 260, `${WT} / ${WC}`);
  check('(aim 480k / 210)', WT <= 480000 && WC <= 210, `${WT} / ${WC}`);
  L.summary(h);
};
