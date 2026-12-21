// Bubbles on screen when the scene is started at a short / small sideways size (no resize): every panel, every bubble.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const { ok } = V;
  await V.seed(page, V.ch2DoneSave(), 'rime');
  for (const [w, hh] of [[844, 300], [667, 375], [568, 320], [844, 390], [932, 430]]) {
    await page.setViewportSize({ width: w, height: hh });
    await page.goto(h.url + '?stills=blubber');
    await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
    const bad = [];
    for (let i = 0; i < 16; i++) {
      await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 8000 });
      await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(300);   // finish: all words out
      const m = await page.evaluate(() => { const b = [...document.querySelectorAll('#stills')].pop(); const vw = innerWidth, vh = innerHeight; const out = [];
        for (const e of b.querySelectorAll('.st-panel:last-child .st-b')) { const q = e.getBoundingClientRect(); if (q.left < -1 || q.top < -1 || q.right > vw + 1 || q.bottom > vh + 1) out.push([e.textContent.slice(0, 30), Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)]); }
        const sk = b.querySelector('.st-skip'); const cap = b.querySelector('.st-cap'), c = cap.getBoundingClientRect();
        // a bubble under the caption?
        for (const e of b.querySelectorAll('.st-panel:last-child .st-b')) { const q = e.getBoundingClientRect(); if (cap.textContent && q.bottom > c.top && q.top < c.bottom && q.right > c.left && q.left < c.right) out.push(['under caption', e.textContent.slice(0, 20)]); }
        return out; });
      if (m.length) bad.push([i + 1, m]);
      if ((w === 844 && hh === 300) || w === 568) await page.screenshot({ path: V.SHOTS + `small-${w}x${hh}-p${String(i + 1).padStart(2, '0')}.png` });
      await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(280);
    }
    ok(bad.length === 0, `${w}x${hh}: every bubble fully on screen on every panel`, JSON.stringify(bad));
  }
  const e = V.errs(h); ok(e.length === 0, 'no page/console errors', JSON.stringify(e));
  V.finish('LAYOUT2');
};
