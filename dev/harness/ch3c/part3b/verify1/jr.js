// verify1: the journal's replay question on Waterville (the longer chapter three words) fits; the data-label/::after rules don't leak into the journal.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const mobile = process.argv.includes('--mobile');
  const relics = { ...L.RELICS2, hat: true, saddle: true, bridle: true };
  const sv = L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true }, relics });
  for (const map of ['waterville', 'rime']) {
    if (mobile) await page.setViewportSize({ width: 844, height: 390 }).catch(() => {});
    await L.goto(page, h, sv, map); await L.startDive(page, 'snorkel'); await page.waitForTimeout(600);
    for (const [w, hh] of (mobile ? [[844, 390]] : [[667, 375], [844, 390], [1280, 720], [390, 844]])) {
      if (!mobile) await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
      await page.evaluate(() => { window.__dive.armReplay(null); if (!window.__dive.G.journal) document.getElementById('menu').click(); }); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const vis = (b) => b && !b.classList.contains('hidden') && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden';
        const b = [document.getElementById('jreplay'), document.getElementById('jreplay2')].find(vis); if (!b) return null;
        b.scrollIntoView({ block: 'nearest' }); b.click();
        const br = b.getBoundingClientRect(), q = b.querySelector('.rtxt'), rg = document.createRange(); rg.selectNodeContents(q); const g = [...rg.getClientRects()];
        const after = getComputedStyle(b, '::after').content, pos = getComputedStyle(q).position;
        const inBtn = g.every((c) => c.left >= br.left - 0.5 && c.right <= br.right + 0.5 && c.top >= br.top - 0.5 && c.bottom <= br.bottom + 0.5);
        const inView = g.every((c) => c.left >= 0 && c.right <= innerWidth && c.top >= 0 && c.bottom <= innerHeight);
        const x = document.getElementById('jclose').getBoundingClientRect(); const top = document.elementFromPoint((x.left + x.right) / 2, (x.top + x.bottom) / 2);
        const mid = document.elementFromPoint((br.left + br.right) / 2, (br.top + br.bottom) / 2);
        return { id: b.id, ch: b.dataset.ch, text: q.textContent, after, pos, inBtn, inView, lines: new Set(g.map((c) => Math.round(c.top))).size, br: [br.left, br.top, br.right, br.bottom].map(Math.round), close: !!top && !!top.closest('#jclose'), closeIn: x.top >= 0 && x.bottom <= innerHeight && x.width > 0, onTop: !!mid && b.contains(mid) };
      });
      if (!r) { check(`${map} ${w}x${hh}: a journal replay button shows`, false); continue; }
      check(`${map} ${w}x${hh}: journal question whole, in its button, on screen, on top; close still tappable; title rules not applied (${r.id}, ${r.lines} lines)`, r.inBtn && r.inView && r.onTop && r.pos === 'static' && (r.after === 'none' || r.after === 'normal') && (r.close || !r.closeIn), JSON.stringify(r));
      if (map === 'waterville') check(`${map} ${w}x${hh}: it names the bridle`, /the hat, saddle, bridle and ribbon stay/.test(r.text), r.text);
      if (mobile || (w === 667 || w === 390)) await page.screenshot({ path: `${__dirname}/shots/journal-${map}-${w}x${hh}${mobile ? '-m' : ''}.png` });
      await page.evaluate(() => window.__dive.armReplay(null));
    }
  }
  L.summary(h);
};
