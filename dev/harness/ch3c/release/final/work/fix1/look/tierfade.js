// picking a race at the board: the fade, and who is where on each side of it; then a harder race ended worn out
const A = require('./lib.js');
module.exports = async (p0, h) => { const page = await A.at(h, 'land');
  await A.gotoWV(page, h, A.seedDone({ snailsCarried: [] }, {})); await A.dive(page, 'snorkel'); await A.setup(page); await page.evaluate(A.rbInPage);
  await page.evaluate(() => { for (let i = 0; i < 20; i++) window.__b.tick(); });
  const log = await page.evaluate(() => new Promise((res) => { const c = window.__ch3, F = c.parts.cowboys.folk, o = [], last = {}; const op = () => { const e = document.getElementById('ch3-fade'); return e ? +getComputedStyle(e).opacity : -1; };
    const ids = ['hattie', 'sunny', 'rosa', 'jinx', 'hollis', 'dusty']; for (const i of ids) if (F[i]) last[i] = F[i].pos.clone();
    const t0 = performance.now(); c.parts.derby.choose('crown'); const f = () => { for (const i of ids) if (F[i]) { const d = F[i].pos.distanceTo(last[i]); if (d > 1.5) o.push([Math.round(performance.now() - t0), i, +d.toFixed(1), op()]); last[i].copy(F[i].pos); } if (performance.now() - t0 < 3500) requestAnimationFrame(f); else { o.push(['end', op()]); res(o); } }; requestAnimationFrame(f); }));
  console.log('moves', JSON.stringify(log)); await page.waitForTimeout(900); await A.shot(page, 'tier-after-land');
  await A.toLine(page, 1);
  const r = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, B = window.__b, seen = []; window.__rb.start({ seed: 2, help: true, gallop: true }); D.startNow?.() ?? D.lineUp(); let k = 0; for (; k < 9000 && !D.me?.done; k++) { window.__rb.ticks(1); } window.__rb.stop(); R.energy = 0.03; try { R.setEnergy?.(0.03); } catch (e) {} 
    for (let i = 0; i < 900; i++) { B.tick(); const t = c.parts.story.open ? document.getElementById('story-title').textContent : ''; if (t && seen[seen.length - 1]?.[1] !== t) seen.push([i, t, R.riding, +(R.energy ?? -1).toFixed?.(2)]); if (i === 400 && c.parts.story.open) c.parts.story.hide(); } return { k, done: D.me?.done, st: D.state?.(), seen, energy: R.energy, riding: R.riding }; });
  console.log('worn', JSON.stringify([r.seen, r.energy, r.riding])); await A.shot(page, 'worn-land'); };
