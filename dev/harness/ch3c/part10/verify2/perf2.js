// verify2 perf: triangles and draw calls of real rendered frames (WebGL counters), sampled every half second of game time
// through a whole Reef Cup and a whole Tidal Crown (night, lanterns, extra jellies), the line-up and the 3-2-1 included,
// plus the pier at the derby board and the ending card's moment. 844x390 or --mobile. Budget 600k / 260.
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
  const frame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  let WT = 0, WC = 0, at = '', atc = '', n = 0;
  const note = async (label) => { const r = await frame(); n++; if (r.tri > WT) { WT = r.tri; at = label; } if (r.calls > WC) { WC = r.calls; atc = label; } return r; };
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(1500);
  await page.evaluate(() => { const D = window.__ch3.parts.derby, P = window.__dive.P, B = window.__b; for (let i = 0; i < 40; i++) { P.pos.set(D.board.x, -0.3, D.board.z + 5); P.vel.set(0, 0, 0); P.yaw = Math.PI; B.tick(); } });
  console.log('board', JSON.stringify(await note('the pier at the derby board')));
  await page.evaluate(L.rbInPage);
  for (const tier of ['reef', 'crown']) {
    await page.evaluate((t) => window.__ch3.parts.derby.choose(t), tier);
    await L.toLine(page, 1);
    for (let k = 0; k < 8; k++) { await page.evaluate((k) => { const R = window.__ch3.parts.ride; R.yaw = k * 0.785; R.h.yaw = R.yaw; for (let i = 0; i < 20; i++) window.__b.tick(); }, k); await note(`${tier} at the line, yaw ${k * 45}`); }
    await page.evaluate(() => { window.__ch3.parts.derby.lineUp(); window.__rb.start({ seed: 21, help: false, gallop: true, rings: 0.9 }); });
    let last = null;
    for (let k = 0; k < 400; k++) {
      const st = await page.evaluate(() => { window.__rb.ticks(15); const D = window.__ch3.parts.derby; return { st: D.stateName, done: D.me.done, s: Math.round(D.me.prog), night: D.nightK }; });
      const r = await note(`${tier} ${st.st} prog ${st.s} night ${st.night}`); last = st;
      if (st.done) break;
    }
    await page.evaluate(() => { window.__rb.stop(); const c = window.__ch3, B = window.__b; for (let i = 0; i < 300; i++) { if (c.parts.story.open) B.press('b'); B.tick(); } });
    console.log(tier, 'done', JSON.stringify(last), 'worst so far', WT, at, WC, atc);
  }
  console.log('samples', n, 'worst tri', WT, 'at', at, '| worst calls', WC, 'at', atc);
  check('busiest frames under budget (600k tris, 260 calls)', WT <= 600000 && WC <= 260, `${WT} / ${WC}`);
  check('(aim 480k / 210)', WT <= 480000 && WC <= 210, `${WT} / ${WC}`);
  L.summary(h);
};
