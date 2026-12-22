// fix1: verify1/grapes2.js with the top views really surfaced (P.surfaced, camera in the air) at 2.5, 3.75 and 5 m
// verify1 (exit 2): ripe and young sea grape clusters differ clearly in on-screen mean colour and brightness, and the
// ink no longer traces each grape's facets. For each flat, close (4 m, under) and from the top: the canvas alone,
// held still; masks per kind from pictures with only that kind drawn against none drawn. Reports the mean sRGB and luma
// of each kind's pixels in the real picture, CIE76 dE, and the share of ink-dark pixels inside each mask's interior.
// OUT=name writes shots/grapes-<name>-*.png (run it on the old build too: GAME_ROOT=.../oldbuild OUT=old).
const L = require('../lib.js');
const fs = require('fs');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const out = (process.env.OUT || 'new') + (mobile ? '-m' : '');
  await L.gotoWV(page, h, L.seed5('grapes', { grapes: 0 }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const flats = await page.evaluate(() => window.__ch3.parts.grapes.clusters.reduce((a, c) => Math.max(a, c.flat), 0) + 1);
  const res = [];
  for (let fi = 0; fi < flats; fi++) for (const view of (process.env.VIEWS || 'close,top,over,down').split(',')) {
    const pose = await page.evaluate(([fi, view]) => {
      const d = window.__dive, P = d.P, B = window.__b, g = window.__ch3.parts.grapes, W = d.world, SOL = W.solids.withRocks || W.solids;
      const cs = g.clusters.filter((c) => c.flat === fi);
      let best = null;
      for (const a of cs) if (a.ripe) for (const b of cs) if (b.young && !b.ripe) { const dd = Math.hypot(a.x - b.x, a.z - b.z); if (!best || dd < best.dd) best = { a, b, dd }; }
      if (!best) return { err: 'no ripe+young pair' };
      const mx = (best.a.x + best.b.x) / 2, my = (best.a.y + best.b.y) / 2, mz = (best.a.z + best.b.z) / 2;
      // a spot: close = 4 m off the pair's middle, 1.6 m above it; top = 5 m off horizontally, at the surface
      let S = null;
      for (let k = 0; k < 24 && !S; k++) {
        const ang = k / 24 * 6.283, R = view === 'close' ? 4 : view === 'top' ? 5 : view === 'mid' ? 3.75 : 2.5;
        const x = mx + Math.sin(ang) * R, z = mz + Math.cos(ang) * R, y = view === 'close' ? my + 1.6 : -0.35;
        if (SOL.dist(x, y, z) > 1.2 && -W.floorDepth(x, z) < y - 0.5) S = { x, y, z };
      }
      if (!S) return { err: 'no spot' };
      B.bot = true; B.thr = 0;
      for (let i = 0; i < 60; i++) { P.pos.set(S.x, S.y, S.z); P.vel.set(0, 0, 0); P.air = 30; P.yaw = Math.atan2(mx - S.x, mz - S.z) + 0.25; P.pitch = view === 'close' ? Math.atan2(my - S.y, 4) : 0; B.tick(); }
      if (view !== 'close' && view !== 'down') {   // fix1: really at the top (P.surfaced, the camera in the air), as guide2's hold
        const yaw = Math.atan2(mx - S.x, mz - S.z) + 0.25;
        for (let i = 0; i < 8; i++) { P.pos.set(S.x, -2.5, S.z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; B.tick(); }
        B.thr = 0.5; for (let i = 0; i < 160 && !P.surfaced; i++) { P.pos.x = S.x; P.pos.z = S.z; P.yaw = yaw; P.pitch = 0.9; P.air = 30; B.tick(); } B.thr = 0;
        for (let i = 0; i < 40; i++) { P.pos.x = S.x; P.pos.z = S.z; P.vel.set(0, P.vel.y, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; B.tick(); }
      }
      B.bot = false;
      window.__mid = [mx, my, mz, S.x, S.z];
      return { ripe: g.clusters.indexOf(best.a), young: g.clusters.indexOf(best.b), dist: +best.dd.toFixed(1), depth: +my.toFixed(1), camY: +d.camera.position.y.toFixed(2), py: +P.pos.y.toFixed(2) };
    }, [fi, view]);
    if (pose.err) { L.check(`flat ${fi} ${view}: set up`, false, pose.err); continue; }
    await L.freeze(page);
    if (view === 'down') await page.evaluate(() => { const d = window.__dive, [mx, my, mz, sx, sz] = window.__mid, c = d.camera; const dx = mx - sx, dz = mz - sz, l = Math.hypot(dx, dz) || 1; c.position.set(mx - dx / l * 1.8, 1.2, mz - dz / l * 1.8); c.lookAt(mx, my, mz); c.updateMatrixWorld(); d.penguin && (d.penguin.root.visible = true); });
    // hide/show helpers on the instanced mesh
    await page.evaluate(() => {
      const d = window.__dive, m = d.scene.getObjectByName('ch3-grapes'), g = window.__ch3.parts.grapes, M = m.instanceMatrix.array.slice();
      window.__gr = { m, g, M, only(kind) { const Z = new m.matrixWorld.constructor().makeScale(0, 0, 0); m.instanceMatrix.array.set(M); g.clusters.forEach((c, i) => { const isR = !!c.ripe; if (kind === 'none' || (kind === 'ripe' && !isR) || (kind === 'young' && isR)) m.setMatrixAt(i, Z); }); m.instanceMatrix.needsUpdate = true; }, all() { m.instanceMatrix.array.set(M); m.instanceMatrix.needsUpdate = true; } };
    });
    const A = await L.canvasShot(page);
    await page.evaluate(() => window.__gr.only('none')); const N = await L.canvasShot(page);
    await page.evaluate(() => window.__gr.only('ripe')); const R = await L.canvasShot(page);
    await page.evaluate(() => window.__gr.only('young')); const Y = await L.canvasShot(page);
    await page.evaluate(() => window.__gr.all());
    await L.redraw(page);
    fs.writeFileSync(`${__dirname}/shots/gtop-${out}-f${fi}-${view}.png`, A);
    await L.thaw(page);
    // stats: mean colour of A over each mask; ink: share of A's pixels inside the mask's 2-px-eroded interior that are
    // much darker than the cluster's own median luma
    const st = await page.evaluate(async ([a, n, r, y]) => {
      const load = async (b64) => { const res = await fetch('data:image/png;base64,' + b64); const bm = await createImageBitmap(await res.blob()); const c = new OffscreenCanvas(bm.width, bm.height); const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return g.getImageData(0, 0, bm.width, bm.height); };
      const [A, N, R, Y] = await Promise.all([a, n, r, y].map(load)), W = A.width, H = A.height;
      const mask = (X) => { const m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const j = i * 4; if (Math.max(Math.abs(X.data[j] - N.data[j]), Math.abs(X.data[j + 1] - N.data[j + 1]), Math.abs(X.data[j + 2] - N.data[j + 2])) > 16) m[i] = 1; } return m; };
      const erode = (m) => { const o = new Uint8Array(W * H); for (let yy = 2; yy < H - 2; yy++) for (let xx = 2; xx < W - 2; xx++) { let ok = 1; for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2; dx++) if (!m[(yy + dy) * W + xx + dx]) { ok = 0; break; } o[yy * W + xx] = ok; } return o; };
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const lab = ([r, g, b]) => { const R = lin(r), G = lin(g), Bb = lin(b); let X = (0.4124 * R + 0.3576 * G + 0.1805 * Bb) / 0.95047, Yy = 0.2126 * R + 0.7152 * G + 0.0722 * Bb, Z = (0.0193 * R + 0.1192 * G + 0.9505 * Bb) / 1.08883; const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(Yy) - 16, 500 * (f(X) - f(Yy)), 200 * (f(Yy) - f(Z))]; };
      const stat = (m) => { let n = 0; const s = [0, 0, 0]; const lum = []; for (let i = 0; i < W * H; i++) if (m[i]) { n++; const j = i * 4; for (let k = 0; k < 3; k++) s[k] += A.data[j + k]; lum.push(0.299 * A.data[j] + 0.587 * A.data[j + 1] + 0.114 * A.data[j + 2]); } const mean = s.map((v) => v / Math.max(1, n)); lum.sort((p, q) => p - q); const med = lum[lum.length >> 1] || 0; const e = erode(m); let ni = 0, dark = 0; for (let i = 0; i < W * H; i++) if (e[i]) { ni++; const j = i * 4, l = 0.299 * A.data[j] + 0.587 * A.data[j + 1] + 0.114 * A.data[j + 2]; if (l < med * 0.45) dark++; } return { n, mean: mean.map((v) => +v.toFixed(1)), luma: +(0.299 * mean[0] + 0.587 * mean[1] + 0.114 * mean[2]).toFixed(1), lab: lab(mean).map((v) => +v.toFixed(1)), inner: ni, ink: +(100 * dark / Math.max(1, ni)).toFixed(2) }; };
      const r1 = stat(mask(R)), y1 = stat(mask(Y));
      const dE = Math.hypot(r1.lab[0] - y1.lab[0], r1.lab[1] - y1.lab[1], r1.lab[2] - y1.lab[2]);
      return { ripe: r1, young: y1, dE: +dE.toFixed(1) };
    }, [A, N, R, Y].map((b) => b.toString('base64')));
    const row = { fi, view, ...pose, ...st };
    res.push(row);
    console.log(JSON.stringify(row));
    const tag = `flat ${fi} ${view}`;
    if (process.env.OUT === 'old') continue;
    if (view !== 'close' && view !== 'down') L.check(`${tag}: really surfaced (camera y ${pose.camY})`, pose.camY > 0);
    L.check(`${tag}: both kinds on screen (${st.ripe.n} / ${st.young.n} px)`, st.ripe.n > 60 && st.young.n > 30);
    L.check(`${tag}: ripe brighter than young by >= 15 luma (${st.ripe.luma} vs ${st.young.luma})`, st.ripe.luma - st.young.luma >= 15);
    L.check(`${tag}: colours differ clearly, dE >= 20 (${st.dE})`, st.dE >= 20);
    L.check(`${tag}: young is yellower/paler: hue b*/a* (ripe ${st.ripe.lab}, young ${st.young.lab})`, st.young.lab[1] > st.ripe.lab[1]);
    L.check(`${tag}: ink inside the ripe cluster under 4% (${st.ripe.ink}% of ${st.ripe.inner} px)`, st.ripe.inner < 30 || st.ripe.ink < 4);
  }
  fs.writeFileSync(`${__dirname}/gtop-${out}.json`, JSON.stringify(res, null, 1));
  L.summary(h);
};
