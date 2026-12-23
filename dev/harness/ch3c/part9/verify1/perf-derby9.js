// Part 8's worst views: triangles and draw calls per frame (WebGL counter), 844x390 (or --mobile). The line before the
// start (all six riders, Ma Hattie, the arch), the race camera at the 3-2-1 (six riders on screen), the race sampled every
// 4 s with the decent bot, a forced pack of six round you at the busiest spots (the north kelp, the jellies, rings, crates),
// the kelp lanes on foot and riding (the ride's own camera, after the chapter). Budget 600k / 260 (aim 480k / 210).
// No shader program is built from 2 s into the dive to the end of the race.
const L = require('../../part8/lib.js');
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
  await page.setViewportSize({ width: 844, height: 390 });   // (a phone held sideways, as the game is played; --mobile keeps the touch and the phone's pixel ratio)
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  { const sv = L.seed8({ talked: [...L.TALKED8, 'hollis', 'mama', 'baby-1'] }); sv.ranch.snailsGiven = ['s1','s2','s3','s4','s5','s6','s7']; sv.ranch.wandererFound = true; sv.ch3paid = { snails: ['s1','s2','s3','s4','s5','s6','s7'], wanderer: true }; await L.gotoWV(page, h, sv); }
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.waitForTimeout(2000);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const note = async (label) => {
    await page.waitForTimeout(60);
    const r = await perFrame();
    const vis = await page.evaluate(() => { const S = window.__ch3.parts.snails.state(); return window.__ch3.parts.derby.riders.filter((r) => r.h && r.h.group.visible).length + ' tank ' + S.tank + ' kept ' + S.inTank.filter(Boolean).length + ' charm ' + S.charm; });
    if (r.tri > WT) { WT = r.tri; wtAt = label; } if (r.calls > WC) { WC = r.calls; wcAt = label; }
    console.log('  ' + label.padEnd(40), 'tri', r.tri, 'calls', r.calls, 'riders shown', vis);
    return r;
  };
  await L.toLine(page);
  for (const yaw of [0, 1.57, 3.14, 4.71]) { await page.evaluate((y) => { const R = window.__ch3.parts.ride; R.yaw = y; R.h.yaw = y; for (let i = 0; i < 30; i++) window.__b.tick(); }, yaw); await note('at the line, facing ' + yaw); }
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.startNow(); window.__rb.start({ still: true }); window.__rb.ticks(45); });
  await note('3-2-1, the race camera, six on the grid');
  await page.evaluate(() => { window.__rb.ticks(60); });
  await note('go');
  await page.evaluate(() => window.__rb.start({ seed: 4, help: true }));
  for (let k = 0; k < 32; k++) {
    const st = await page.evaluate(() => { window.__rb.ticks(120); const D = window.__ch3.parts.derby; return { done: D.me.done, s: D.me.s.toFixed(0), lap: D.me.prog > D.LEN ? 2 : 1 }; });
    await note(`race lap ${st.lap} s ${st.s}`);
    if (st.done) break;
  }
  // a forced pack: the five riders round you, at the busiest stretches
  const pack = async (s, label) => {
    await page.evaluate((s) => {
      const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, B = window.__b;
      c.ch3.patch({ derbyWon: false, done: false }); c.ch3.setStep('derby'); c.parts.story.hide?.(); D.end(); D.begin();
      for (let i = 0; i < 3; i++) B.tick();
      D.startNow(); window.__rb.start({ still: true }); window.__rb.ticks(150);
      const p = D.posAt(s, 0), q = D.sample(s); R.warp(p.x, p.z, Math.atan2(q.tx, q.tz)); D.me.prog = s; D.me.s = s;
      D.riders.forEach((r, i) => { r.prog = s + [6, 3, -3, 9, 1][i]; r.lat = [-3, 3, 0, 1.5, -1.5][i]; r.mode = 'race'; const pp = D.posAt(r.prog, r.lat); r.x = pp.x; r.z = pp.z; r.v = 0; r.acc = 0; });
      window.__rb.ticks(20);
    }, s);
    for (const yawAdd of [0, 3.14]) { await page.evaluate((y) => { const R = window.__ch3.parts.ride; R.yaw = R.yaw + y; window.__rb.ticks(25); }, yawAdd); await note(`pack at s ${s} (${label}) ${yawAdd ? 'turned round' : ''}`); }
  };
  for (const [s, label] of [[90, 'north kelp, lane mouth'], [150, 'north kelp'], [176, 'jellies'], [230, 'tangle spot'], [252, 'rings'], [350, 'crates, east kelp'], [440, 'jellies 2'], [595, 'the arch']]) await pack(s, label);
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('worst tri', WT, 'at', wtAt, '| worst calls', WC, 'at', wcAt, '| programs', prog0, '->', prog1);
  check('under budget (600k tris, 260 calls)', WT <= 600000 && WC <= 260, `${WT} / ${WC}`);
  check('aim (480k tris, 210 calls)', WT <= 480000 && WC <= 210, `${WT} / ${WC}`);
  check('no shader program built in the derby', prog1 === prog0, `${prog0} -> ${prog1}`);
  L.summary(h);
};
