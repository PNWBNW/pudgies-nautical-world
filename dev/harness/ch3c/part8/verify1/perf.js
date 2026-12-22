// Triangles and draw calls per frame (WebGL counter, as vfy/perf-rime.js), 844x390 (--mobile: the phone's DPR).
// Views: the line from the ride camera at 8 headings (six riders + Ma Hattie + arch + barn); the 3-2-1 race camera with
// six on the grid; the first 4 s after Go (all six bunched); a real race sampled each 2 s; packs of six forced round you
// at 10 spots (both ways); after the race by the arch (Jinx over). Budget 600k / 260. Riders on screen counted.
const V = require('./vlib.js');
const { check } = V;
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
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  await page.waitForTimeout(1500);
  let WT = 0, WC = 0, at = '', atc = '', maxOn = 0;
  const onScreen = () => page.evaluate(() => { const d = window.__dive, cam = d.camera, D = window.__ch3.parts.derby; const fr = new (Object.getPrototypeOf(cam.frustumCulled === undefined ? cam : cam).constructor === undefined ? Object : Object)(); let n = 0; for (const r of D.riders) { if (!r.h || !r.h.visible) continue; const p = r.h.group.position.clone().project(cam); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1) n++; } return n; });
  const note = async (label) => { await page.waitForTimeout(50); const r = await perFrame(); const n = await onScreen(); if (n === 5) maxOn = 5; if (r.tri > WT) { WT = r.tri; at = label; } if (r.calls > WC) { WC = r.calls; atc = label; } console.log('  ' + label.padEnd(36), 'tri', r.tri, 'calls', r.calls, 'riders on screen', n); return r; };
  await V.toLine(page, 1);
  for (let k = 0; k < 8; k++) { await page.evaluate((y) => { const R = window.__ch3.parts.ride; R.yaw = y; R.h.yaw = y; for (let i = 0; i < 30; i++) window.__b.tick(); }, k * Math.PI / 4); await note('line, heading ' + k); }
  await V.pressB(page);
  await page.evaluate(V.vbInPage);
  await page.evaluate(() => { window.__vb.start({ seed: 9, rings: 0.6 }); window.__vb.ticks(45); });
  await note('3-2-1, six on the grid');
  await page.evaluate(() => window.__vb.ticks(60)); await note('go');
  for (let k = 0; k < 4; k++) { await page.evaluate(() => window.__vb.ticks(30)); await note('just after go +' + (k + 1)); }
  for (let k = 0; k < 70; k++) { const s = await page.evaluate(() => { window.__vb.ticks(60); return window.__ch3.parts.derby.me.done; }); await note('race ' + k); if (s) break; }
  await note('home');
  await page.evaluate(() => { for (let i = 0; i < 600; i++) window.__b.tick(); }); await note('after, by the arch');
  // packs
  const pack = async (s) => {
    await page.evaluate((s) => {
      const c = window.__ch3, D = c.parts.derby, R = c.parts.ride; c.parts.story.hide?.();
      c.ch3.patch({ derbyWon: false, done: false }); c.ch3.setStep('derby'); D.end(); D.begin(); for (let i = 0; i < 3; i++) window.__b.tick();
      D.startNow(); window.__vb.start({ still: true }); window.__vb.ticks(140);
      const p = D.posAt(s, 0), q = D.sample(s); R.warp(p.x, p.z, Math.atan2(q.tx, q.tz)); D.me.prog = s; D.me.s = s;
      D.riders.forEach((r, i) => { r.prog = s + [5, 2.5, -2.5, 7, 1][i]; r.lat0 = r.lat = [-3, 3, 0, 1.5, -1.5][i]; r.mode = 'race'; const pp = D.posAt(r.prog, r.lat); r.x = pp.x; r.z = pp.z; r.v = 0; r.acc = 0; });
      window.__vb.ticks(15);
    }, s);
    for (const yawAdd of [0, Math.PI]) { await page.evaluate((y) => { const R = window.__ch3.parts.ride; R.yaw = R.yaw + y; window.__vb.ticks(20); }, yawAdd); await note(`pack s${s}${yawAdd ? ' back' : ''}`); }
  };
  for (const s of [5, 60, 100, 140, 180, 238, 252, 300, 350, 440, 520, 590]) await pack(s);
  console.log('WORST tri', WT, '@', at, '| calls', WC, '@', atc, '| five riders on screen seen:', maxOn === 5);
  check('six riders on screen at some measured view', maxOn === 5);
  check('under budget 600k tris / 260 calls', WT <= 600000 && WC <= 260, `${WT} / ${WC}`);
  V.summary(h);
};
