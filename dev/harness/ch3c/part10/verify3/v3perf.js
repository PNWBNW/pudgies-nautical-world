// verify3 perf: triangles and draw calls per real frame (WebGL counter) at the part's new views: the pier at the board,
// the Reef Cup and the Tidal Crown (night, lanterns, extra jellies) at the line, sampled through the whole race every
// 3 s, a pack of all six squeezed round you at the night jellies and the Reef Cup's second lane, and after the race
// with every rider home by the arch. Budget 600k triangles / 260 calls.
const V = require('./v3lib.js');
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = V;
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
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  let WT = 0, WC = 0, at = '';
  const note = async (label) => { await page.waitForTimeout(80); const r = await perFrame(); if (r.tri > WT) { WT = r.tri; at = label; } WC = Math.max(WC, r.calls); console.log(label.padEnd(40), r.tri, r.calls); return r; };
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(1500);
  for (const [yaw, k] of [[Math.PI, 's'], [0, 'n'], [Math.PI / 2, 'e'], [-Math.PI / 2, 'w']]) {
    await page.evaluate((yaw) => { const D = window.__ch3.parts.derby, P = window.__dive.P; for (let i = 0; i < 30; i++) { P.pos.set(D.board.x, -0.4, D.board.z + 5); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0.1; window.__dive.step(1 / 30); } }, yaw);
    await note('pier at the board ' + k);
  }
  await page.evaluate(L.rbInPage);
  for (const tier of ['reef', 'crown']) {
    await page.evaluate((t) => window.__ch3.parts.derby.choose(t), tier);
    await L.toLine(page, 1);
    await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__b.tick(); });
    await note(tier + ' at the line');
    await page.evaluate(() => { window.__rb.start({ seed: 3, help: false, rings: 0.9, gallop: true }); window.__ch3.parts.derby.lineUp(); });
    for (let k = 0; k < 70; k++) {
      const st = await page.evaluate(() => { window.__rb.ticks(90); const D = window.__ch3.parts.derby; return { st: D.stateName, done: D.me.done }; });
      await note(`${tier} race ${k * 3}s ${st.st}`);
      if (st.done) break;
    }
    // a pack: everyone round you at the busiest bits (night jellies / the second lane)
    for (const s of tier === 'crown' ? [160, 440, 550] : [100, 150, 200]) {
      await page.evaluate((s) => { const D = window.__ch3.parts.derby; D.riders.forEach((r, i) => { const p = D.posAt(s + 3 + (i % 3) * 2, -3 + (i % 3) * 3); r.x = p.x; r.z = p.z; if (r.h) { r.h.pos.set(p.x, r.h.pos.y, p.z); r.h.visible = true; } }); const R = window.__ch3.parts.ride, p = D.posAt(s, 0); R.h.pos.set(p.x, R.h.pos.y, p.z); for (let i = 0; i < 4; i++) window.__dive.step(1 / 30); }, s);
      await note(`${tier} pack at ${s}`);
    }
    await page.evaluate(() => { window.__rb.stop(); const B = window.__b, c = window.__ch3; for (let i = 0; i < 300; i++) { if (c.parts.story.open) B.press('b'); else B.tick(); } });
    await note(`${tier} after, riders home`);
    await page.reload(); await L.ready(page); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(1200); await page.evaluate(L.rbInPage);
    await page.evaluate(() => { const c = window.__ch3; if (c.parts.end.open) c.parts.end.hide(); });
  }
  console.log('WORST tri', WT, '@', at, 'calls', WC);
  check('the busiest view within budget (600k triangles, 260 calls)', WT <= 600000 && WC <= 260, `${WT} / ${WC}`);
  V.summary(h);
};
