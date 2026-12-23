// verify2: the journal's replay button on Waterville / Rime (phone on its side): asking, text whole and names the bridle.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  let fail = 0, pass = 0; const ck = (n, ok, i = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + '  ' + i); ok ? pass++ : fail++; };
  const relics = { ...L.RELICS2, hat: true, saddle: true, bridle: true };
  const full = L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true }, relics });
  for (const [map, ch, word] of [['waterville', 3, 'the hat, saddle, bridle and ribbon stay'], ['rime', 2, 'relics stay']]) {
    if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
    await L.goto(page, h, full, map); await L.startDive(page, 'snorkel'); await page.waitForTimeout(800);
    for (const [w, hh] of mobile ? [[0, 0]] : [[667, 375], [844, 390], [1280, 720]]) {
      if (!mobile) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300); }
      await page.evaluate(() => { window.__dive.armReplay?.(null); if (!window.__dive.G.journal) document.getElementById('menu').click(); }); await page.waitForTimeout(500);
      const b = page.locator('#jreplay');
      const before = await page.evaluate(() => { const r = document.getElementById('jclose').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(); });
      await b.click(); await page.waitForTimeout(250);
      const r = await page.evaluate(() => {
        const b = document.getElementById('jreplay'), br = b.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(b.querySelector('.rtxt') || b); const g = [...rg.getClientRects()];
        const inBtn = g.every((c) => c.left >= br.left - 1 && c.right <= br.right + 1 && c.top >= br.top - 1 && c.bottom <= br.bottom + 1);
        const vis = g.every((c) => { const e = document.elementFromPoint((c.left + c.right) / 2, (c.top + c.bottom) / 2); return e && b.contains(e); });
        const x = document.getElementById('jclose').getBoundingClientRect(), xe = document.elementFromPoint((x.left + x.right) / 2, (x.top + x.bottom) / 2);
        return { text: b.textContent.trim(), armed: b.classList.contains('armed'), inBtn, vis, inView: br.top >= 0 && br.bottom <= innerHeight && br.left >= 0 && br.right <= innerWidth, close: [x.left, x.top, x.right, x.bottom].map(Math.round).join(), closeTop: !!xe && !!xe.closest('#jclose'), closeIn: x.bottom <= innerHeight && x.top >= 0, vw: innerWidth + 'x' + innerHeight, px: parseFloat(getComputedStyle(b.querySelector('.rtxt') || b).fontSize), mode: window.__dive.G.mode, sv: !!JSON.parse(localStorage.getItem('deep-breath-v1')).ch3 };
      });
      ck(`journal ${map} ${r.vw}: asking, whole, visible, names "${word}", Back to the water unmoved and tappable, nothing replayed`, r.armed && r.text.includes(word) && r.text.startsWith('Tap again to replay chapter ' + ['', 'one', 'two', 'three'][ch]) && r.inBtn && r.vis && r.inView && r.close === before && r.closeTop && r.closeIn && r.sv && r.px >= 11, JSON.stringify(r));
      await page.screenshot({ path: __dirname + `/shots/jr3-${map}-${r.vw}${mobile ? '-m' : ''}.png` });
      await page.waitForTimeout(4300);
      const z = await page.evaluate(() => ({ armed: document.getElementById('jreplay').classList.contains('armed'), t: document.getElementById('jreplay').textContent.trim(), close: (() => { const r = document.getElementById('jclose').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(); })() }));
      ck(`journal ${map} ${r.vw}: 4 s on, the label is back`, !z.armed && /^Replay chapter/.test(z.t) && z.close === before, JSON.stringify(z));
    }
  }
  const e = L.errors(h); ck('no page/console errors', e.length === 0, e.slice(0, 3).join(' | '));
  console.log(`RESULT ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`); if (fail) process.exitCode = 1;
};
