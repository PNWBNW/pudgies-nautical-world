// The derby's top-down camera spike (CHAPTER3.md, Performance): the camera ~12 m up and 8 m back, 55 degrees down, a
// ~2k-triangle bold stand-in rider at 1 m depth following the course, topside.setClear(1). Shots with ink on and ink
// off, the rider's contrast against the water round it (rider shown vs hidden, same frame), and triangles / draw calls
// along the course. Passes when the rider stands out (WCAG-style luminance ratio >= 1.6, or a colour distance >= 60)
// at every sample, ink on and off, and the view stays within 600k tris / 260 calls (aim 350k / 190).
// node harness.js ch3b/part2/spike.js [--mobile]   (shots: ch3b/part2/shots/spike-*.png; desktop at DPR 1)
const L = require('./lib.js');
const SHOTS = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch3b/part2/shots/';
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), tag = mobile ? 'mobile' : 'desktop';
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  const frames = (n) => page.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  // the rider's pixels: where shown and hidden differ; their mean colour against a ring of water round them
  const contrast = (a, b, win) => page.evaluate(async ([a, b, win]) => {
    const img = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
    const [A, B] = [await img(a), await img(b)], w = A.width, hh = A.height, c = document.createElement('canvas'); c.width = w; c.height = hh;
    const g = c.getContext('2d'); g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, w, hh).data; g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, w, hh).data;
    let n = 0, x0 = w, x1 = 0, y0 = hh, y1 = 0; const fg = [0, 0, 0];
    const mask = new Uint8Array(w * hh);
    const cx = win.x * w, cy = win.y * hh, cr = win.r * w;
    for (let i = 0, p = 0; p < w * hh; p++, i += 4) { if (Math.hypot(p % w - cx, ((p / w) | 0) - cy) > cr) continue; const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); if (d > 45) { mask[p] = 1; n++; fg[0] += da[i]; fg[1] += da[i + 1]; fg[2] += da[i + 2]; const x = p % w, y = (p / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    if (!n) return { px: 0 };
    const pad = Math.max(6, (x1 - x0) * 0.6), bg = [0, 0, 0]; let m = 0;
    for (let y = Math.max(0, (y0 - pad) | 0); y < Math.min(hh, y1 + pad); y++) for (let x = Math.max(0, (x0 - pad) | 0); x < Math.min(w, x1 + pad); x++) { const p = y * w + x; if (mask[p]) continue; const i = p * 4; bg[0] += db[i]; bg[1] += db[i + 1]; bg[2] += db[i + 2]; m++; }
    for (let k = 0; k < 3; k++) { fg[k] /= n; bg[k] /= Math.max(1, m); }
    const lum = (c) => { const l = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
    const la = lum(fg), lb = lum(bg), ratio = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    return { px: n, share: +(n / (w * hh) * 100).toFixed(2), box: [x0, y0, x1, y1], fg: fg.map(Math.round), bg: bg.map(Math.round), ratio: +ratio.toFixed(2), dist: Math.round(Math.hypot(fg[0] - bg[0], fg[1] - bg[1], fg[2] - bg[2])) };
  }, [a.toString('base64'), b.toString('base64'), win]);
  let WT = 0, WC = 0;
  for (const ink of ['1', '0']) {
    await L.seed(page, h, L.ch2Done(), 'waterville');
    await page.evaluate((ink) => localStorage.setItem('ink', ink), ink);
    await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
    await page.waitForTimeout(600); await L.startDive(page, 'snorkel');
    await page.evaluate(() => { document.getElementById('story').classList.add('hidden'); window.__dive.input.state.enabled = false; });
    const tris = await page.evaluate(() => { const d = window.__dive; d.story.spike(true, { at: 0 }); let t = 0; d.story.rider.traverse((o) => { if (o.isMesh) { const g = o.geometry, n = g.index ? g.index.count : g.attributes.position.count; t += (n / 3) * (o.isInstancedMesh ? o.count : 1); } }); return { t: Math.round(t), clear: d.topside.clear, hero: (() => { let k = 0; d.story.rider.traverse((o) => { if (o.userData.inkHero) k++; }); return k; })() }; });
    if (ink === '1') { L.check('the stand-in rider is about 2k triangles', tris.t >= 1200 && tris.t <= 3000, JSON.stringify(tris)); L.check('the rider is ink-hero and the water is clear', tris.hero > 0 && tris.clear > 0.5, JSON.stringify(tris)); }
    const n = await page.evaluate(() => window.__dive.world.landmarks.derby.course.length);
    for (const at of [8, Math.round(n * 0.3), Math.round(n * 0.55), Math.round(n * 0.8)]) {
      await page.evaluate((at) => window.__dive.story.spike(true, { at }), at);
      await frames(40);
      // freeze the frame: nothing moves while paused, the scene is still drawn
      const geo = await page.evaluate(() => { const d = window.__dive, c = d.camera, r = d.story.rider.position; d.G.paused = true; const dy = c.position.y - r.y, dh = Math.hypot(c.position.x - r.x, c.position.z - r.z); const fw = new d.camera.position.constructor(); c.getWorldDirection(fw); const s0 = r.clone().project(c), s1 = r.clone().add(new r.constructor(1.6, 0, 0)).project(c); const win = { x: (s0.x + 1) / 2, y: (1 - s0.y) / 2, r: Math.max(0.02, Math.hypot(s1.x - s0.x, s1.y - s0.y) / 2 * 1.6) }; return { win, up: +dy.toFixed(1), back: +dh.toFixed(1), down: +(Math.asin(-fw.y) * 180 / Math.PI).toFixed(0), riderY: +r.y.toFixed(2) }; });
      await frames(3);
      const pf = await perFrame(); WT = Math.max(WT, pf.tri); WC = Math.max(WC, pf.calls);
      const A = await page.screenshot(); const file = `${SHOTS}spike-${tag}-ink${ink}-${at}.png`; if (!mobile || at === 8) require('fs').writeFileSync(file, A);
      await page.evaluate(() => { window.__dive.story.rider.visible = false; }); await frames(3);
      const B = await page.screenshot();
      await page.evaluate(() => { const d = window.__dive; d.story.rider.visible = true; d.G.paused = false; });
      const c = await contrast(A, B, geo.win); delete geo.win;
      console.log(`ink ${ink} at ${at}`, JSON.stringify(geo), JSON.stringify(pf), JSON.stringify(c));
      if (ink === '1' && at === 8) L.check('the camera is ~12 m up, ~8 m back, ~55 deg down; the rider at 1 m depth', Math.abs(geo.up - 12) < 2 && Math.abs(geo.back - 8) < 3 && Math.abs(geo.down - 55) < 6 && Math.abs(geo.riderY + 1) < 0.2, JSON.stringify(geo));
      L.check(`ink ${ink === '1' ? 'on' : 'off'}, course ${at}: the rider reads against the water`, c.px > 0 && (c.ratio >= 1.6 || c.dist >= 60), JSON.stringify(c));
    }
  }
  console.log('SPIKE worst tri', WT, 'calls', WC);
  L.check('the spike view stays within 600k tris / 260 calls', WT <= 600000 && WC <= 260, `${WT}/${WC}`);
  console.log((WT <= 350000 && WC <= 190 ? 'AIM MET' : 'AIM MISSED') + ` spike ${WT}/${WC} (aim 350k/190)`);
  L.summary(h);
};
