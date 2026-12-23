// Part 10 (from part 8's perf8)'s worst views: triangles and draw calls per frame (WebGL counter), 844x390 (or --mobile). The line before the
// start (all six riders, Ma Hattie, the arch), the race camera at the 3-2-1 (six riders on screen), the race sampled every
// 4 s with the decent bot, a forced pack of six round you at the busiest spots (the north kelp, the jellies, rings, crates),
// the kelp lanes on foot and riding (the ride's own camera, after the chapter). Budget 600k / 260 (aim 480k / 210).
// No shader program is built from the board's pick (which builds the riders' under its card) to the end of the race.
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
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
  const progs = () => page.evaluate(() => window.__dive.renderer.info.programs.map((p) => p.name + '|' + p.cacheKey.length + '|' + p.cacheKey.slice(-200)));
  const fresh = async () => { await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(2000); return progs(); };
  let P0 = await fresh(); const built = [];
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const note = async (label) => {
    await page.waitForTimeout(60);
    const r = await perFrame();
    const v = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { shown: D.riders.filter((r) => r.h && r.h.group.visible).length, night: +D.nightK.toFixed(2), tier: D.tierNow }; });
    if (r.tri > WT) { WT = r.tri; wtAt = label; } if (r.calls > WC) { WC = r.calls; wcAt = label; }
    console.log('  ' + label.padEnd(44), 'tri', r.tri, 'calls', r.calls, JSON.stringify(v));
    return r;
  };
  // the pier and the derby board
  await page.evaluate(() => { const D = window.__ch3.parts.derby, P = window.__dive.P, B = window.__b; for (let i = 0; i < 40; i++) { P.pos.set(D.board.x, -0.3, D.board.z + 4); P.vel.set(0, 0, 0); P.yaw = Math.PI; B.tick(); } });
  await note('the pier, at the derby board');
  for (const tier of ['reef', 'crown']) {
    if (tier !== 'reef') P0 = await fresh();
    await page.evaluate(L.rbInPage);
    await page.evaluate((t) => window.__ch3.parts.derby.choose(t), tier);
    await page.waitForTimeout(300); P0 = await progs();   // (picking on the board builds the riders' shaders under its card: from here on, none)
    await L.toLine(page, 1);
    for (const yaw of [0, 3.14]) { await page.evaluate((y) => { const R = window.__ch3.parts.ride; R.yaw = y; R.h.yaw = y; for (let i = 0; i < 30; i++) window.__b.tick(); }, yaw); await note(`${tier}: at the line, facing ${yaw}`); }
    await page.evaluate(() => { window.__ch3.parts.derby.lineUp(); window.__rb.start({ still: true }); window.__rb.ticks(150); });
    await note(`${tier}: 3-2-1, six on the grid`);
    await page.evaluate(() => window.__rb.start({ seed: 4, help: true, rings: 0.8 }));
    for (let k = 0; k < 40; k++) {
      const st = await page.evaluate(() => { window.__rb.ticks(120); const D = window.__ch3.parts.derby; return { done: D.me.done, s: D.me.s.toFixed(0), lap: Math.floor(D.me.prog / D.LEN) + 1 }; });
      await note(`${tier}: race lap ${st.lap} s ${st.s}`);
      if (st.done) break;
    }
    // the pack round you at the busiest stretches (the Reef Cup's second lane; the night's lanterns and extra jellies)
    for (const [s, label] of [[86, 'north lane mouth'], [150, 'north kelp'], [176, 'jellies'], [252, 'rings'], [440, 'jellies 2'], [595, 'the arch']]) {
      await page.evaluate(([s, tier]) => {
        const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, B = window.__b;
        c.parts.story.hide?.(); for (let i = 0; i < 60; i++) { if (c.parts.story.open) window.__b.press('b'); B.tick(); }
        if (D.stateName !== 'race') { D.choose(tier); D.lineUp(); window.__rb.start({ still: true }); window.__rb.ticks(150); }
        const p = D.posAt(s, 0), q = D.sample(s); R.warp(p.x, p.z, Math.atan2(q.tx, q.tz)); D.me.prog = s; D.me.s = s;
        D.riders.forEach((r, i) => { r.prog = s + [6, 3, -3, 9, 1][i]; r.lat = [-3, 3, 0, 1.5, -1.5][i]; r.mode = 'race'; const pp = D.posAt(r.prog, r.lat); r.x = pp.x; r.z = pp.z; r.v = 0; r.acc = 0; });
        window.__rb.ticks(20);
      }, [s, tier]);
      await note(`${tier}: pack at s ${s} (${label})`);
    }
    const P1 = await progs(); for (const p of P1) if (!P0.includes(p)) built.push(tier + ': ' + p);
  }
  console.log('worst tri', WT, 'at', wtAt, '| worst calls', WC, 'at', wcAt, '| programs built', JSON.stringify(built));
  check('under budget (600k tris, 260 calls)', WT <= 600000 && WC <= 260, `${WT} / ${WC}`);
  check('aim (480k tris, 210 calls)', WT <= 480000 && WC <= 210, `${WT} / ${WC}`);
  check('no shader program built in the harder derbies (night included)', built.length === 0, built.join(' ; '));
  L.summary(h);
};
