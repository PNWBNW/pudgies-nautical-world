// verify1/perf.js: triangles and draw calls per frame on mending day, at a grid round corral #3 (3 radii x 8 headings x
// 3 pitches, surface and under), from the ranch between the corrals, and at the kelp; carrying a piece with Abe's drop
// in progress. Budget 600k / 260. Programs: none built from the dive to the supper card.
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
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.waitForTimeout(1500);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const at = async (label, x, y, z, pitches = [0.25, 0, -0.5], yaws = [0, 0.785, 1.57, 2.36, 3.14, 3.93, 4.71, 5.5]) => {
    let wt = 0, wc = 0;
    for (const pitch of pitches) for (const yaw of yaws) {
      await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 30; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
      await page.waitForTimeout(60);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    console.log('  ' + label.padEnd(30), wt, wc);
  };
  const G = await page.evaluate(() => { const m = window.__ch3.parts.mend, c = window.__ch3.C.L; m.pickNow(0); return { cr: c.corrals.find((k) => k.id === 3), cr1: c.corrals.find((k) => k.id === 1), kelp: m.strandAt }; });
  const { cr } = G;
  for (const R of [3, 12, 24]) for (const a of [0, 1.57, 3.14, 4.71]) {
    const x = cr.x + Math.cos(a) * R, z = cr.z + Math.sin(a) * R;
    await at(`R${R} a${a} top`, x, -0.3, z, [0, -0.5]);
    await at(`R${R} a${a} 3m`, x, -3, z, [0.25, -0.3]);
  }
  await at('between corrals top', 0, -0.3, -92, [0, -0.3]);
  await at('ranch over corral1', G.cr1.x + 10, -0.3, G.cr1.z, [0, -0.3]);
  await at('kelp', G.kelp.x - 3, -1.5, G.kelp.z - 3, [0, -0.3]);
  // the supper card
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.plantNow(); for (let i = 0; i < 4; i++) { window.__ch3.parts.story.hide(); m.pickNow(); m.plantNow(); } window.__ch3.parts.story.hide(); m.strandNow(); m.giveNow(); for (let i = 0; i < 90; i++) window.__dive.step(1 / 30); });
  await page.waitForTimeout(300);
  const prog1 = await page.evaluate(() => ({ n: window.__dive.renderer.info.programs.length, step: window.__ch3.ch3.s.step, open: window.__ch3.parts.story.open }));
  console.log(`WORST tri ${WT} at ${wtAt}; calls ${WC} at ${wcAt}; programs ${prog0} -> ${prog1.n}`);
  L.check('under 600k triangles', WT <= 600000, String(WT));
  L.check('under 260 draw calls', WC <= 260, String(WC));
  L.check('no new shader program to the supper card', prog1.n === prog0 && prog1.step === 'derby' && prog1.open, JSON.stringify(prog1));
  L.summary(h);
};
