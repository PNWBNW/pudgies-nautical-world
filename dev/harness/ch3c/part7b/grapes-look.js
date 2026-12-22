// part 7b (2): ripe and young sea grape clusters read differently: in screenshots (deviceScaleFactor 1), the mean
// colour and brightness of a ripe cluster and of a young one on the same flat, close up (2.4 m, under water) and from
// the top (a snorkeller over the flat). Each cluster's pixels are found by taking the picture with it and without it
// (the game held still). Also the ink: the share of near-black pixels on a ripe cluster close up (every facet traced
// before; outlines only now). Run with GAME_ROOT=.../part7b/oldbuild for the before numbers (OLD=1 skips the checks).
const L = require('./lib.js');
// CIE76 colour difference of two sRGB colours (0..255)
function lab(c) {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = c.map(lin), X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const deltaE = (a, b) => { const A = lab(a), B = lab(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), OLD = !!process.env.OLD;
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('grapes', { grapes: 0 }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const rows = [];
  for (let fl = 0; fl < 3; fl++) for (const view of ['close', 'top']) {
    const info = await page.evaluate(([fl, view]) => {
      const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes, W = d.world, SOL = W.solids.withRocks || W.solids, V = P.pos.constructor;
      const ripe = g.clusters.find((c) => c.flat === fl && c.ripe), young = g.clusters.find((c) => c.flat === fl && c.young);
      return { ripe: g.clusters.indexOf(ripe), young: g.clusters.indexOf(young) };
    }, [fl, view]);
    for (const kind of ['ripe', 'young']) {
      const ci = info[kind];
      const at = await page.evaluate(([ci, view]) => {
        const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes, W = d.world, SOL = W.solids.withRocks || W.solids, V = P.pos.constructor, cam = d.camera;
        const c = g.clusters[ci];
        d.G.paused = false;
        const cy = c.y + 0.35;
        let best = null;
        for (let k = 0; k < 16; k++) {
          const a = k / 16 * 6.283, R = view === 'close' ? 2.4 : 3.2, x = c.x + Math.sin(a) * R, z = c.z + Math.cos(a) * R, y = view === 'close' ? cy + 0.9 : -0.4;
          if (SOL.dist(x, y, z) < 0.9 || -W.floorDepth(x, z) > y - 0.5) continue;
          // the camera sits behind the penguin: keep the way to the cluster clear of other clusters
          const other = g.clusters.some((o, j) => j !== ci && Math.hypot(o.x - c.x, o.z - c.z) < 3.5 && Math.hypot(o.x - x, o.z - z) < Math.hypot(c.x - x, c.z - z));
          const sc = SOL.dist(x, y, z) - (other ? 5 : 0);
          if (!best || sc > best.sc) best = { x, y, z, sc };
        }
        if (!best) return { err: 'no spot' };
        for (let i = 0; i < 40; i++) { P.pos.set(best.x, best.y, best.z); P.vel.set(0, 0, 0); P.air = 30; P.yaw = Math.atan2(c.x - P.pos.x, c.z - P.pos.z); P.pitch = Math.max(-1.0, Math.atan2(cy - P.pos.y, Math.hypot(c.x - P.pos.x, c.z - P.pos.z)) * 0.7); d.step(1 / 30); }
        d.G.paused = true; d.penguin.root.visible = false;   // (held still; the diver out of the picture, so nothing stands in front)
        const p = new V(c.x, cy, c.z).project(cam), q = new V(c.x, cy + 0.6, c.z).project(cam);
        const W2 = innerWidth, H2 = innerHeight, sx = (p.x + 1) / 2 * W2, sy = (1 - p.y) / 2 * H2, r = Math.max(30, Math.abs((q.y - p.y) / 2 * H2) * 1.6);
        return { rect: [Math.max(0, Math.round(sx - r)), Math.max(0, Math.round(sy - r)), Math.round(r * 2), Math.round(r * 2)], on: p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1, scale: +g.meshes?.length || 0 };
      }, [ci, view]);
      if (at.err) { rows.push({ fl, view, kind, err: at.err }); continue; }
      await L.freeze(page);
      const A = await L.canvasShot(page), A2 = await L.canvasShot(page);
      await page.evaluate((ci) => { const m = window.__dive.scene.getObjectByName('ch3-grapes'), M = new (window.__dive.camera.matrix.constructor)(); m.getMatrixAt(ci, M); window.__keepM = M; M.makeScale(0, 0, 0); m.setMatrixAt(ci, M); m.instanceMatrix.needsUpdate = true; }, ci);
      const Bs = await L.canvasShot(page);
      await page.evaluate((ci) => { const m = window.__dive.scene.getObjectByName('ch3-grapes'); m.setMatrixAt(ci, window.__keepM); m.instanceMatrix.needsUpdate = true; window.__dive.penguin.root.visible = true; }, ci);
      await L.thaw(page);
      // (the canvas is drawn at the device's pixel ratio, up to 2: the cluster's box in its pixels)
      const k = await page.evaluate(() => window.__dive.renderer.domElement.width / innerWidth);
      at.rect = at.rect.map((v) => Math.round(v * k));
      const dd = await L.diff(page, A, Bs, 24, at.rect), noise = await L.diff(page, A, A2, 24, at.rect);
      const dark = await page.evaluate(async ([a, b, rect]) => {   // near-black (ink) share of the cluster's own pixels
        const load = async (b64) => { const r = await fetch('data:image/png;base64,' + b64); const bm = await createImageBitmap(await r.blob()); const c = new OffscreenCanvas(bm.width, bm.height); const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return g.getImageData(0, 0, bm.width, bm.height); };
        const A = await load(a), B = await load(b); let n = 0, k = 0;
        for (let y = rect[1]; y < Math.min(A.height, rect[1] + rect[3]); y++) for (let x = rect[0]; x < Math.min(A.width, rect[0] + rect[2]); x++) {
          const i = (y * A.width + x) * 4; if (Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2])) <= 24) continue;
          n++; if (0.299 * A.data[i] + 0.587 * A.data[i + 1] + 0.114 * A.data[i + 2] < 60) k++;
        }
        return { n, ink: +(k / Math.max(1, n)).toFixed(3) };
      }, [A.toString('base64'), Bs.toString('base64'), at.rect]);
      require('fs').writeFileSync(`${__dirname}/shots/grapes-${'ABC'[fl]}-${view}-${kind}${mobile ? '-m' : ''}${OLD ? '-old' : ''}.png`, A);
      rows.push({ fl, view, kind, n: dd.n, noise: noise.n, mean: dd.a, luma: dd.la, ink: dark.ink, rect: at.rect, on: at.on });
    }
  }
  await page.evaluate(() => { window.__dive.G.paused = false; });
  for (const r of rows) console.log(JSON.stringify(r));
  if (!OLD) {
    for (let fl = 0; fl < 3; fl++) for (const view of ['close', 'top']) {
      const R = rows.find((r) => r.fl === fl && r.view === view && r.kind === 'ripe'), Y = rows.find((r) => r.fl === fl && r.view === view && r.kind === 'young');
      const tag = `flat ${'ABC'[fl]}, ${view === 'close' ? 'close up' : 'from the top'}`;
      if (!R || !Y || R.err || Y.err) { L.check(tag + ': set up', false, JSON.stringify([R, Y])); continue; }
      L.check(`${tag}: both clusters found on screen (${R.n} and ${Y.n} px, noise ${R.noise}/${Y.noise})`, R.n > 60 && Y.n > 40 && R.noise < R.n * 0.2 && Y.noise < Y.n * 0.2);
      const gR = R.mean[1] - (R.mean[0] + R.mean[2]) / 2, gY = Y.mean[1] - (Y.mean[0] + Y.mean[2]) / 2, rgR = R.mean[0] / Math.max(1, R.mean[1]), rgY = Y.mean[0] / Math.max(1, Y.mean[1]);
      const dE = deltaE(R.mean, Y.mean);
      L.check(`${tag}: ripe is brighter (luma ${R.luma} vs ${Y.luma})`, R.luma - Y.luma >= 15);
      L.check(`${tag}: ripe is greener, young duller and yellower (green lead ${gR.toFixed(0)} vs ${gY.toFixed(0)}; red/green ${rgR.toFixed(2)} vs ${rgY.toFixed(2)}; colour difference dE ${dE.toFixed(0)} (CIE76, 10 is plain to see))`, gR - gY >= 40 && rgY - rgR >= 0.25 && dE >= 20);
    }
    const close = rows.filter((r) => r.view === 'close' && r.kind === 'ripe' && !r.err);
    L.check(`the ink no longer traces the grapes' facets: near-black share on a ripe cluster close up ${close.map((r) => r.ink).join(', ')} (<= 0.12)`, close.length === 3 && close.every((r) => r.ink <= 0.12));
  }
  L.summary(h);
};
