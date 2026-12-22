// Both new kinds found (as the lagoon spawns them: nothing is placed) and caught by a bot with a snorkeller's thumbs: the
// stick, DASH, and coming up for air. Kite Skipper: follow underneath, dash at the splashdown. Sweetheart Flutters: be
// there when they meet, one dash for both; and with one caught alone, the other comes looking. Then the card and the journal.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'), tag = mob ? 'm-' : '';
  if (mob) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, b = window.__b, G = d.G; b.states = {};
    const breathe = () => { if (P.air > 9) return; b.swim({ x: P.pos.x + Math.sin(P.yaw) * 4, y: 0.4, z: P.pos.z + Math.cos(P.yaw) * 4 }, 1, 0.9, 6); b.wait(2.2, 0.2); };
    const near = (id) => { let best = null, bd = 1e9; for (const f of d.fish.fish) if (f.sp.id === id && !f.dead && f.grow > 0.5) { const q = f.pos.distanceTo(P.pos); if (q < bd) { bd = q; best = f; } } return best; };
    // look for one: swim from place to place through the lagoon till one is within sight
    const tour = [[-98, -120], [-84, -100], [-20, -100], [0, 10], [40, 60], [-60, 60], [-100, 40], [-90, -80]];
    b.find = (id, max = 150) => { const t0 = b.t; let i = 0; while (b.t - t0 < max) { const f = near(id); if (f && f.pos.distanceTo(P.pos) < 40) return { f, took: +(b.t - t0).toFixed(1) }; breathe(); const q = tour[i % tour.length]; b.swim({ x: q[0], y: -1.6, z: q[1] }, 1, 3, 2); if (Math.hypot(P.pos.x - q[0], P.pos.z - q[1]) < 5) i++; } return null; };
    b.hunt = (id, max, until) => {
      const t0 = b.t, n0 = G.counts[id]; let dashes = 0; const v = new b.V(); b.bot = true;
      while (b.t - t0 < max && !until(n0)) {
        if (P.air < 8) { b.bot = false; breathe(); b.bot = true; }
        let f = near(id); if (!f) { b.bot = false; if (!b.find(id, 60)) break; b.bot = true; continue; }
        b.states[f.state] = 1;
        if (id === 'skipper') {   // one that has just come down, if any; else under the nearest
          for (const m of d.fish.fish) if (m.sp.id === id && !m.dead && (m.state === 'land' || m.state === 'fly')) { b.states[m.state] = 1; if (m.pos.distanceTo(P.pos) < f.pos.distanceTo(P.pos) + 8 && m.state === 'land') f = m; }
          if (f.state === 'fly') v.set(f.air.x0 + f.air.dx * f.air.len, -0.8, f.air.z0 + f.air.dz * f.air.len); else v.copy(f.pos);
        } else {
          const g = f.group; v.copy(f.pos);
          if (g.phase) { v.copy(g.meet.at); b.states[g.phase] = 1; }
        }
        v.y = Math.min(v.y, -0.75);
        const dist = b.aim(v, 0.4), q = P.pos.distanceTo(f.pos);
        const now = id === 'skipper' ? (f.state === 'land' && q < 5) || (f.state === 'calm' && q < 3) : f.group.phase === 'meet' ? q < 4.5 : f.group.phase !== 'part' && f.state !== 'seek' ? q < 2.6 : f.state === 'seek' && q < 3.4;
        if (now && P.cool <= 0 && P.dashT <= 0) { b.aim(f.pos, 1); b.press('a'); dashes++; for (let i = 0; i < 12; i++) b.tick(); }
        b.thr = dist < 1.2 ? 0.15 : 1; b.tick();
      }
      b.bot = false; return { took: +(b.t - t0).toFixed(1), n: G.counts[id] - n0, dashes };
    };
  });
  const card = () => page.evaluate(() => { const t = document.getElementById('flip') || document.querySelector('.flip, #newcard'); return t ? t.innerText.replace(/\s+/g, ' ').trim() : null; });
  for (const [id, name] of [['skipper', 'Kite Skipper'], ['flutter', 'Sweetheart Flutter']]) {
    const f = await page.evaluate((id) => { const r = window.__b.find(id); return r && { took: r.took, at: r.f.pos.toArray().map((q) => +q.toFixed(1)) }; }, id);
    L.check(`${name}: found swimming about, on the snorkel`, !!f, JSON.stringify(f));
    const r = await page.evaluate((id) => { const b = window.__b, d = window.__dive; b.states = {}; const s0 = d.G.score; const r = b.hunt(id, 120, (n0) => d.G.counts[id] > n0); return { ...r, states: Object.keys(b.states), score: d.G.score - s0, rec: d.G.records[id], first: d.G.firstDepth[id], floats: b.floats }; }, id);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${L.SHOTS}/${tag}catch-${id}.png` });
    L.check(`${name}: caught, scored, weighed`, r.n >= 1 && r.score > 0 && r.rec > 0 && r.first >= 1 && r.floats === 0, JSON.stringify(r));
    const s = await page.evaluate((id) => { const d = window.__dive, s = JSON.parse(localStorage.getItem('deep-breath-v1')); return { saved: s.counts[id], n: d.G.counts[id], toast: document.body.innerText.includes('New fish') }; }, id);
    L.check(`${name}: in the save`, s.saved === s.n && s.n >= 1, JSON.stringify(s));
  }
  // the pair's own tricks, staged: a pair in open water; go for one, both are had in the meeting
  const both = await page.evaluate(() => {
    const d = window.__dive, P = d.P, b = window.__b, out = [];
    for (let i = 0; i < 5; i++) { d.fish.reset(); P.pos.set(-98, -2, -126); P.vel.set(0, 0, 0); P.air = 30; P.yaw = 0; d.fish.spawnAt('flutter', -98 + i, 2.4, -114, [1.8, 3], 2); for (let k = 0; k < 20; k++) d.step(1 / 60); const n = d.G.counts.flutter; const g = d.fish.fish.find((f) => f.sp.id === 'flutter').group; const r = b.hunt('flutter', 14, (n0) => d.G.counts.flutter >= n0 + 2); out.push([r.n, r.took]); }
    return out;
  });
  L.check('Sweetheart Flutters: both of a pair, usually inside a few seconds of each other', both.filter((q) => q[0] >= 2).length >= 3, JSON.stringify(both));
  const seek = await page.evaluate(() => {
    const d = window.__dive, P = d.P, b = window.__b; d.fish.reset(); P.pos.set(-98, -2, -126); P.vel.set(0, 0, 0); P.air = 30; P.yaw = 0; d.fish.spawnAt('flutter', -98, 2.4, -112, [1.8, 3], 2);
    for (let k = 0; k < 40; k++) d.step(1 / 60);
    const f = d.fish.fish.filter((q) => q.sp.id === 'flutter'); d.fish.catchFish(f[0]); let best = 99, st = '';
    for (let k = 0; k < 480; k++) { P.pos.set(-98, -2, -126); P.vel.set(0, 0, 0); d.step(1 / 60); best = Math.min(best, f[1].pos.distanceTo(P.pos)); st = f[1].state; }
    return { best: +best.toFixed(2), st, label: d.fish.label(f[1]) };
  });
  L.check('one caught alone: its sweetheart comes looking for it, up to the diver', seek.best < 2.4 && seek.st === 'seek' && /sweetheart/.test(seek.label), JSON.stringify(seek));
  // the journal
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(900);
  const j = await page.evaluate(() => ({ count: document.getElementById('jcount').textContent, n: document.querySelectorAll('#jgrid .jcard').length, found: window.__dive.SPECIES.filter((q) => window.__dive.G.counts[q.id]).length }));
  L.check('journal: eleven pages in Waterville, the count with the new two in it', j.found >= 2 && j.count === `${j.found} of 11 found` && j.n === 11, JSON.stringify(j));
  await page.screenshot({ path: `${L.SHOTS}/${tag}journal.png` });
  for (const id of ['skipper', 'flutter']) {
    await page.evaluate((id) => document.querySelector(`#jgrid .jcard[data-id=${id}]`).click(), id); await page.waitForTimeout(900);
    const t = await page.evaluate((id) => { const s = window.__dive.SPECIES.find((q) => q.id === id), t = document.getElementById('jdetail').innerText.replace(/\s+/g, ' '), n = (q) => q.replace(/\s+/g, ' '); return { name: t.includes(s.name), blurb: t.includes(n(s.blurb)), tip: t.includes(n(s.tip)), hab: t.toLowerCase().includes(n(s.habitat).toLowerCase()), text: t.slice(0, 420) }; }, id);
    L.check(`journal page: ${id}`, t.name && t.blurb && t.tip && t.hab, t.text);
    await page.screenshot({ path: `${L.SHOTS}/${tag}page-${id}.png` });
    await page.evaluate(() => (document.querySelector('#jback, .jback, #jdetail .back, #jdetail button') || document.body).click()); await page.waitForTimeout(400);
  }
  L.summary(h);
};
