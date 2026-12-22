// my own simple player: snorkel, no teleport, no spawnAt. Swims a loop of the reef from the spawn; when a wanted kind is within 30 m goes for it;
// dashes when the aim ring is on it and it is within 3.6 m (what a child does). Breathes at the top.
const L = require('./lib.js');
module.exports = async (page, h) => {
  if (L.mob) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  const t = L.mob ? 'm-' : '';
  const j0 = await page.evaluate(() => ({ n: window.__dive.SPECIES.length }));
  for (const [id, name] of [['skipper', 'Kite Skipper'], ['flutter', 'Sweetheart Flutter']]) {
    const r = await page.evaluate((id) => {
      const d = window.__dive, P = d.P, b = window.__b, G = d.G, T0 = b.t, V = b.V, log = { seen: null, caught: null, dashes: 0, labels: {}, states: {}, floats0: b.floats, score0: G.score };
      const way = [[-98, -112], [-80, -96], [-40, -100], [0, -104], [30, -60], [5, -8], [-30, 20], [-60, 60], [-95, 60], [-105, 20], [-90, -40]]; let wi = 0; const v = new V(); let breath = false, cool = 0;
      b.bot = true;
      while (b.t - T0 < 240 && !(G.counts[id] > 0)) {
        if (P.air < 7) breath = true; if (breath && P.air > 17) breath = false;
        let f = null, fd = 30; for (const q of d.fish.fish) if (q.sp.id === id && !q.dead && q.grow > 0.5) { const e = q.pos.distanceTo(P.pos); if (e < fd) { fd = e; f = q; } }
        if (f) { if (log.seen === null) log.seen = +(b.t - T0).toFixed(1); log.states[f.state] = 1; v.copy(f.pos); if (f.state === 'fly') v.y = -0.8; const lb = d.fish.label(f); if (lb && G.lock === f) log.labels[lb] = 1; }
        else { const w = way[wi % way.length]; v.set(w[0], -1.8, w[1]); if (Math.hypot(P.pos.x - w[0], P.pos.z - w[1]) < 4) wi++; }
        if (breath) v.y = 0.3;
        b.aim(v, 0.25); b.thr = 1; cool -= 1 / 30;
        if (f && !breath && fd < 3.6 && G.lock && G.lock.sp.id === id && cool <= 0 && f.state !== 'fly' && P.cool <= 0) { b.press('a'); log.dashes++; cool = 0.5; } else b.tick();
      }
      b.bot = false; log.caught = G.counts[id] > 0 ? +(b.t - T0).toFixed(1) : null; log.floats = b.floats - log.floats0; log.rec = G.records[id]; log.first = G.firstDepth[id]; log.pts = G.score - log.score0;
      return log;
    }, id);
    console.log(name, JSON.stringify(r)); await page.waitForTimeout(350); await page.screenshot({ path: `${L.SHOTS}/${t}card-${id}.png` });
    L.check(name + ' found and caught from a plain swim, snorkel', r.caught !== null && r.floats === 0);
    const s = await L.read(page); L.check(name + ' in the save with record and depth', s.counts[id] >= 1 && s.records[id] === r.rec && s.firstDepth[id] >= 1, JSON.stringify([s.counts[id], s.records[id], s.firstDepth[id]]));
  }
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(1200);
  const j = await page.evaluate(() => ({ c: document.getElementById('jcount').textContent, all: [...document.querySelectorAll('#journal *')].map((e) => e.children.length ? '' : e.textContent).filter((q) => /in all/.test(q)), n: document.querySelectorAll('#jgrid .jcard').length, found: window.__dive.SPECIES.filter((q) => window.__dive.G.counts[q.id]).length, tabs: [...document.querySelectorAll('#journal [data-tab], #jtabs button')].map((e) => e.innerText.replace(/\s+/g, ' ')) }));
  L.check('journal: 11 cards and the right count', j.n === 11 && j.c === `${j.found} of 11 found`, JSON.stringify(j));
  await page.screenshot({ path: `${L.SHOTS}/${t}journal.png` });
  for (const id of ['skipper', 'flutter']) {
    await page.evaluate((id) => document.querySelector(`#jgrid .jcard[data-id=${id}]`).click(), id); await page.waitForTimeout(1200);
    const q = await page.evaluate((id) => { const s = window.__dive.SPECIES.find((q) => q.id === id), el = document.getElementById('jdetail'), tx = el.innerText, r = el.getBoundingClientRect(); return { ok: [s.name, s.blurb, s.tip].map((k) => tx.replace(/\s+/g, ' ').includes(k)), tx: tx.replace(/\n+/g, ' | '), over: [...el.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }).length }; }, id);
    L.check('page ' + id, q.ok.every(Boolean) && q.over === 0, JSON.stringify(q)); await page.screenshot({ path: `${L.SHOTS}/${t}page-${id}.png` });
    await page.evaluate(() => document.querySelector('#jback, .jback, #jdetail button')?.click()); await page.waitForTimeout(400);
  }
  L.summary(h);
};
