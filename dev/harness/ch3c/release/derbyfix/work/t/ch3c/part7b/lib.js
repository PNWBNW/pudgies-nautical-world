// part 7b helpers: on top of part 7's (seed7, setup, gotoWV, dive, check, summary, ...)
const L7 = require('../part7/lib.js');
// compare two screenshots (PNG buffers) in the page: the pixels that differ (any channel by more than `tol`), and the
// mean colour and brightness of those pixels in each image. `rect` = [x, y, w, h] (CSS px at deviceScaleFactor 1) or null
async function diff(page, a, b, tol = 24, rect = null) {
  return page.evaluate(async ([a, b, tol, rect]) => {
    const load = async (b64) => { const r = await fetch('data:image/png;base64,' + b64); const bm = await createImageBitmap(await r.blob()); const c = new OffscreenCanvas(bm.width, bm.height); const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return g.getImageData(0, 0, bm.width, bm.height); };
    const A = await load(a), B = await load(b);
    const [x0, y0, w, h] = rect || [0, 0, A.width, A.height];
    let n = 0; const sa = [0, 0, 0], sb = [0, 0, 0];
    for (let y = y0; y < Math.min(A.height, y0 + h); y++) for (let x = x0; x < Math.min(A.width, x0 + w); x++) {
      const i = (y * A.width + x) * 4, d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
      if (d > tol) { n++; for (let k = 0; k < 3; k++) { sa[k] += A.data[i + k]; sb[k] += B.data[i + k]; } }
    }
    const mean = (s) => s.map((v) => +(v / Math.max(1, n)).toFixed(1));
    const luma = (m) => +(0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]).toFixed(1);
    const ma = mean(sa), mb = mean(sb);
    return { n, a: ma, b: mb, la: luma(ma), lb: luma(mb) };
  }, [a.toString('base64'), b.toString('base64'), tol, rect]);
}
// hold the picture still (no frame drawn: G.journal, as the journal does), draw it again by hand after a change, and let go
const freeze = (page) => page.evaluate(() => { const d = window.__dive; d.G.paused = true; d.G.journal = true; d.G.redraw = false; });
const redraw = async (page) => { await page.evaluate(() => { const d = window.__dive; if (d.ink) d.ink.render(); else d.renderer.render(d.scene, d.camera); }); await page.waitForTimeout(120); };
const thaw = (page) => page.evaluate(() => { const d = window.__dive; d.G.journal = false; d.G.paused = false; });
// the canvas alone (no page overlays: the HUD's own animations stay out of it), drawn now and read straight back
const canvasShot = async (page) => Buffer.from(await page.evaluate(() => { const d = window.__dive; if (d.ink) d.ink.render(); else d.renderer.render(d.scene, d.camera); return d.renderer.domElement.toDataURL('image/png').split(',')[1]; }), 'base64');
// mean colours of several pictures over a mask: the pixels where pictures m1 and m2 differ by more than tol
async function masked(page, m1, m2, tol, pics) {
  return page.evaluate(async ([m1, m2, tol, pics]) => {
    const load = async (b64) => { const r = await fetch('data:image/png;base64,' + b64); const bm = await createImageBitmap(await r.blob()); const c = new OffscreenCanvas(bm.width, bm.height); const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return g.getImageData(0, 0, bm.width, bm.height); };
    const A = await load(m1), B = await load(m2), P = await Promise.all(pics.map(load));
    const sums = P.map(() => [0, 0, 0]); let n = 0;
    for (let i = 0; i < A.data.length; i += 4) {
      if (Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2])) <= tol) continue;
      n++; P.forEach((p, k) => { for (let c = 0; c < 3; c++) sums[k][c] += p.data[i + c]; });
    }
    return { n, means: sums.map((s) => s.map((v) => +(v / Math.max(1, n)).toFixed(1))) };
  }, [m1.toString('base64'), m2.toString('base64'), tol, pics.map((p) => p.toString('base64'))]);
}
module.exports = { ...L7, diff, freeze, redraw, thaw, canvasShot, masked };
