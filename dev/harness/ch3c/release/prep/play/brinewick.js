// Why does ch2/full --mobile read 2 of Brinewick's 3 pages? Every pointerdown the page gets, when, trusted or not, and the page of
// the card before and after it; and how long frames take. Part 1: the test's own reader. Part 2 (ONE=1): one real tap per page.
const F = require('/tmp/claude-0/s/926375762468/scratchpad/ch2/flow.js'), L = require('/tmp/claude-0/s/926375762468/scratchpad/ch2/lib.js');
module.exports = async (page, h) => {
  const ctx = F.makeCtx(page, h);
  await F.open(ctx);
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const W = window.__w = { ev: [], gaps: [] };
    const pg = () => { const el = document.getElementById('story'); return el.classList.contains('hidden') ? 'closed' : [...document.querySelectorAll('#ch2-nav .ch2-dots i')].findIndex((i) => i.classList.contains('on')) + 1; };
    window.addEventListener('pointerdown', (e) => { const r = { sent: Math.round(e.timeStamp), ran: Math.round(performance.now()), trusted: e.isTrusted, on: e.target.dataset?.go || e.target.id || e.target.tagName, before: pg() }; W.ev.push(r); setTimeout(() => { r.after = pg(); }, 0); }, true);
    let l = performance.now(); const f = () => { const n = performance.now(); W.gaps.push(Math.round(n - l)); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
  });
  const t0 = Date.now(); let n = 0;
  if (process.env.ONE) {
    for (let i = 0; i < 3; i++) {
      const c = await page.evaluate(() => { const b = document.querySelector('#ch2-nav button[data-go="1"]').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, t: document.querySelector('#story-text').textContent.slice(0, 60), hid: document.getElementById('story').classList.contains('hidden') }; });
      console.log('page', i + 1, c.hid ? 'CLOSED' : c.t); n += c.hid ? 0 : 1;
      await page.touchscreen.tap(c.x, c.y); await page.waitForTimeout(6000);
    }
  } else { if (process.env.SHOT !== '0') await ctx.shot('01-x'); const p = await L.readCard(page); n = p.length; }
  const r = await page.evaluate(() => { const g = window.__w.gaps.slice().sort((a, b) => a - b); return { ev: window.__w.ev, frames: g.length, median: g[g.length >> 1], p90: g[Math.floor(g.length * 0.9)], max: g[g.length - 1], step: window.__dive.story.ch2.s.step, info: { tri: window.__dive.renderer.info.render.triangles, calls: window.__dive.renderer.info.render.calls, dpr: window.__dive.renderer.getPixelRatio() } }; });
  for (const e of r.ev) console.log(JSON.stringify(e));
  delete r.ev; console.log('PAGES READ', n, 'wall', Date.now() - t0, JSON.stringify(r));
};
