// Part 7's worst views: triangles and draw calls per frame (the perf-waterville.js counter), 844x390. Mending day with
// all ten people (and the three riders' stallions) at corral #3: round the ring at the top and under, four headings x two
// pitches, carrying a piece (glows brighter), with three set and two loose; the kelp by Saddle Key with the strand;
// Sunny at the gate; and the free-swim spots (spawn, edges, open water) while mending day is on (aim 350k / 190).
// Budget 600k / 260. No shader program is built from 2 s into the dive to the supper card.
// node harness.js ch3c/part7/perf7.js [--mobile]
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
  if (0) await 0; if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.waitForTimeout(2000);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '', FT = 0, FC = 0, ftAt = '';
  const at = async (label, x, y, z, free = false) => {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.5]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 45; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
      await page.waitForTimeout(100);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    if (free) { if (wt > FT) { FT = wt; ftAt = label; } FC = Math.max(FC, wc); }
    console.log((free ? '* ' : '  ') + label.padEnd(34), 'worst tri', wt, 'worst calls', wc);
  };
  const G = await page.evaluate(() => { const m = window.__ch3.parts.mend, cr = window.__ch3.C.L.corrals.find((k) => k.id === 3); return { cr: { x: cr.x, z: cr.z, r: cr.r }, kelp: m.strandAt, gate: m.gate }; });
  const { cr } = G;
  const ring = async (tag) => {
    for (const a of [0, 1.57, 3.14, 4.71]) {
      const x = cr.x + Math.cos(a) * (cr.r + 6), z = cr.z + Math.sin(a) * (cr.r + 6);
      await at(`${tag} ring ${a} top`, x, -0.3, z);
      await at(`${tag} ring ${a} under`, x, -2.6, z);
    }
    await at(`${tag} in the corral`, cr.x, -2.4, cr.z);
  };
  // everyone out, nothing set yet
  
  // carrying a piece (the glows brighten, the piece in your flipper), three set
  await page.evaluate(() => { const m = window.__ch3.parts.mend; for (const i of [0, 1, 2]) { m.pickNow(i); m.plantNow(i); } window.__ch3.parts.story.hide?.(); m.pickNow(3); });
  
  await at('kelp by Saddle Key', G.kelp.x - 3, -2, G.kelp.z - 3);
  await at('kelp by Saddle Key top', G.kelp.x - 3, -0.3, G.kelp.z - 3);
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.plantNow(3); m.pickNow(4); m.plantNow(4); window.__ch3.parts.story.hide?.(); m.strandNow(); });
  await at('Sunny at the gate, the strand', G.gate.a.x, -1.5, G.gate.a.z - 7);
  // free swim with mending day on
  const W = await page.evaluate(() => window.__dive.world.landmarks);
  await at('spawn surface', W.spawn.x, -0.3, W.spawn.z, true); await at('spawn under', W.spawn.x, -3, W.spawn.z, true);
  for (const [n, x, z] of [['edge W', -165, 0], ['edge E', 165, 20], ['edge N', 0, 165], ['edge S', 20, -165], ['open lagoon NW', -70, 90], ['open lagoon SE', 80, -40], ['open ranch', -20, -100]]) { await at(n + ' surface', x, -0.3, z, true); await at(n + ' under', x, -3, z, true); }
  const progA = await page.evaluate(() => window.__dive.renderer.info.programs.length); console.log('programs before the rope is handed over', prog0, progA); L.check('none built before the supper card', progA === prog0, prog0 + ' -> ' + progA);
  await page.evaluate(() => { const H = window.__ch3.C.hooks, f = H.rewarm, n = () => window.__dive.renderer.info.programs.length; window.__rw = []; H.rewarm = () => { const a = n(), t = performance.now(); const r = f(); window.__rw.push([a, n(), Math.round(performance.now() - t) + ' ms', window.__ch3.ch3.s.step, window.__ch3.parts.story.open]); return r; }; });
  // hand the rope over: the supper card
  await page.evaluate(() => { const m = window.__ch3.parts.mend, p = window.__ch3.parts; m.giveNow(); let k = 0; while (!p.story.open && k < 120) { window.__b.tick(); k++; } });
  await page.waitForTimeout(300); console.log('REWARM', JSON.stringify(await page.evaluate(() => window.__rw)));
  const card = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, title: document.getElementById('story-title').textContent }));
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt, ' programs', prog0, '->', prog1);
  console.log('FREE SWIM worst tri', FT, '@', ftAt, ' calls', FC);
  L.check('busiest mending-day view within 600k tris', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('busiest mending-day view within 260 draw calls', WC <= 260, `${WC} @ ${wcAt}`);
  L.check('free swim on mending day within 350k / 190', FT <= 350000 && FC <= 190, `${FT}/${FC} @ ${ftAt}`);
  L.check('the supper card reached', card.open && card.title === 'Supper on the pier', JSON.stringify(card));
  L.check('no shader program built from 2 s into the dive to the supper card', prog1 === prog0, `${prog0} -> ${prog1}`);
  L.summary(h);
};
