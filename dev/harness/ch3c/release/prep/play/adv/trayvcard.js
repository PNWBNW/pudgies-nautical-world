// the '?' story card while the clam's tray is up: can its page buttons be reached?
const L = require('./lib.js');
module.exports = async (page0, h) => {
  for (const [w, hh] of [[844, 390], [844, 300], [390, 844], [1280, 720]]) {
    const tag = `${w}x${hh}`;
    const { context, page } = await L.ctx(h.browser, w, hh, w !== 1280);
    await L.seed(page, { story: L.CH1, ch2: { step: 'clam', clues: [], met: true, held: ['tooth', 'compass', 'lens', 'horn'], placed: [], wrong: 0 } }, 'rime');
    await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(500);
    await page.evaluate(() => { const d = __dive, c = d.story.clam, P = d.P; P.pos.set(c.pos.x + 3, c.pos.y + 1.2, c.pos.z + 3); for (let i = 0; i < 20; i++) { P.vel.set(0, 0, 0); d.step(1 / 30); } });
    await page.waitForTimeout(900);
    await page.evaluate(() => document.getElementById('quest').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await page.waitForTimeout(300);
    for (let i = 0; i < 4; i++) {
      const r = await page.evaluate(() => {
        const n = document.querySelector('#ch2-nav [data-go="1"]'), p = document.querySelector('#ch2-nav [data-go="-1"]'), x = document.getElementById('story-x');
        const hit = (e) => { const b = e.getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return t === e || e.contains(t) ? 'ok' : (t ? (t.id || t.className || t.tagName) : 'none'); };
        return { tray: __dive.story.clam.trayOpen, next: hit(n), prev: hit(p), x: hit(x), nextTxt: n.textContent };
      });
      console.log(tag, 'page', i + 1, JSON.stringify(r));
      L.ok(r.next === 'ok', `${tag} page ${i + 1}: the "${r.nextTxt}" button is tappable (hit: ${r.next}); prev ${r.prev}; x ${r.x}`);
      if (i === 1) await page.screenshot({ path: L.SHOT + `trayvcard-p2-${tag}.png` });
      await page.evaluate(() => document.querySelector('#ch2-nav [data-go="1"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await page.waitForTimeout(150);
    }
    // what a real tap at the Next button does with the tray up (page 1)
    await page.evaluate(() => document.getElementById('quest').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await page.waitForTimeout(300);
    const b = await page.evaluate(() => { const r = document.querySelector('#ch2-nav [data-go="1"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.mouse.click(b[0], b[1]); await page.waitForTimeout(200);
    if (w !== 1280) { try { await page.touchscreen.tap(b[0], b[1]); } catch (_) {} }
    const after = await page.evaluate(() => ({ tray: __dive.story.clam.trayOpen, mode: __dive.story.story2.mode }));
    console.log(tag, 'after a real tap on Next:', JSON.stringify(after));
    await context.close();
  }
  L.summary('TRAYVCARD');
};
