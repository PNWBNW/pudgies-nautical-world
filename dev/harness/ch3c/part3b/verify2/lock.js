// verify2: locks (not only checks) against card names; one- and two-replay saves armed; fresh save.
const L = require('../lib.js');
module.exports = async (page, h) => {
  let fail = 0, pass = 0; const ck = (n, ok, i = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + '  ' + i); ok ? pass++ : fail++; };
  const saves = { fresh: null, 'ch1-begun': { score: 10, shells: 1, story: { step: 2, done: false, hints: 0 }, shellIds: [1] },
    'ch1-done': { score: 300, shells: 4, story: { ...L.CH1 }, shellIds: [1, 2], completed: { ch1: true } },
    'ch2-mid': { score: 500, shells: 9, story: { ...L.CH1 }, shellIds: [1, 2], rimeShellIds: [3], completed: { ch1: true }, ch2: { step: 'pups', clues: ['floe'], met: true, held: ['compass'], placed: [], wrong: 0, key: false, done: false }, relics: { compass: true } } };
  const m = () => {
    const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const glyphs = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); return [...rg.getClientRects()]; };
    const out = { cover: [], outside: [], badges: [] };
    for (const c of document.querySelectorAll('.map-card')) { const cr = c.getBoundingClientRect();
      for (const b of c.querySelectorAll('.mdone, .mlock')) { if (getComputedStyle(b).display === 'none' || !b.getClientRects().length) continue; const br = b.getBoundingClientRect(); out.badges.push(c.dataset.map + ':' + b.classList[0] + '@' + Math.round(br.left - cr.left) + ',' + Math.round(br.top - cr.top) + ' ' + Math.round(br.width));
        if (br.left < 0 || br.top < 0) out.cover.push(c.dataset.map + ' badge off screen');
        for (const t of c.querySelectorAll('.mname, .msub')) for (const g of glyphs(t)) { const w = Math.min(br.right, g.right) - Math.max(br.left, g.left), hh = Math.min(br.bottom, g.bottom) - Math.max(br.top, g.top); if (w > 0.5 && hh > 0.5) out.cover.push(`${c.dataset.map} ${b.classList[0]} over ${t.className} ${w.toFixed(1)}x${hh.toFixed(1)}`); } }
      for (const t of c.querySelectorAll('.mname, .msub')) { if (getComputedStyle(t).display === 'none') continue; for (const g of glyphs(t)) if (g.left < cr.left || g.right > cr.right || g.top < cr.top || g.bottom > cr.bottom) out.outside.push(c.dataset.map + ' ' + t.className); if (t.scrollWidth > t.clientWidth + 1) out.outside.push(c.dataset.map + ' ' + t.className + ' clipped'); } }
    const s = box(document.getElementById('start')), o = document.getElementById('title');
    out.startOn = s.t >= 0 && s.b <= innerHeight && s.l >= 0 && s.r <= innerWidth; out.start = [s.l, s.t, s.r, s.b].map(Math.round).join(); out.scroll = o.scrollHeight - o.clientHeight;
    out.reps = [...document.querySelectorAll('#replays .replay:not(.hidden)')].filter((b) => b.getClientRects().length).map((b) => b.dataset.ch);
    out.names = [...document.querySelectorAll('.map-card .mname')].map((e) => e.textContent).join('|');
    const a = document.querySelector('#replays .replay.armed .rtxt'); if (a) { const r = box(a); out.q = { on: r.t >= 0 && r.b <= innerHeight && r.l >= 0 && r.r <= innerWidth, hitStart: !(r.r <= s.l || r.l >= s.r || r.b <= s.t || r.t >= s.b), text: a.textContent }; }
    return out; };
  for (const [name, save] of Object.entries(saves)) {
    await L.goto(page, h, save, 'reef');
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 5000))])); await page.waitForTimeout(300);
    for (const [w, hh] of [[667, 375], [844, 390], [1280, 720]]) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(350);
      const b = await page.evaluate(m);
      ck(`${name} ${w}x${hh}: no badge over a name, names inside cards; Dive in on screen`, b.cover.length === 0 && b.outside.length === 0 && b.startOn, JSON.stringify(b));
      for (const ch of b.reps) {
        await page.evaluate((ch) => { window.__dive.armReplay(null); document.querySelector(`#replays .replay[data-ch="${ch}"]`).click(); }, ch); await page.waitForTimeout(150);
        const a = await page.evaluate(m);
        ck(`${name} ${w}x${hh} armed ${ch}: Dive in on screen and unmoved, question on screen and clear of it, no extra scroll`, a.startOn && a.start === b.start && a.q && a.q.on && !a.q.hitStart && a.scroll <= Math.max(1, b.scroll), JSON.stringify({ start: a.start, was: b.start, q: a.q, scroll: a.scroll, was2: b.scroll }));
        if (w === 667) await page.screenshot({ path: __dirname + `/shots/lock-${name}-${w}x${hh}-armed${ch}.png` });
        await page.evaluate(() => window.__dive.armReplay(null));
      }
      if (w !== 1280) await page.screenshot({ path: __dirname + `/shots/lock-${name}-${w}x${hh}.png` });
    }
  }
  const e = L.errors(h); ck('no page/console errors', e.length === 0, e.slice(0, 3).join(' | '));
  console.log(`RESULT ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`); if (fail) process.exitCode = 1;
};
