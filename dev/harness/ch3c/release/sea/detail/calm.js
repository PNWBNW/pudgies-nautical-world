// Reduced motion: what moves by itself is still or nearly so; the thin setting draws less
const L = require('./lib.js');
module.exports = async (page, h) => {
  const run = async (reduce) => {
    await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' }); await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
    return page.evaluate(() => {
      const d = window.__dive, P = d.P, l = window.__ch3.parts.life, K = l.kinds; d.input.state.enabled = false; const fx = window.__ch3.C.fx, real = fx.bubbles; let puffs = 0; const seen = new Set(K.clams.list.map((c) => c.x.toFixed(3)));
      fx.bubbles = function (p, ...a) { if (seen.has(p.x.toFixed(3))) puffs++; return real.call(fx, p, ...a); };
      const go = (x, y, z, yaw, n) => { for (let i = 0; i < n; i++) { P.pos.x = x; P.pos.z = z; if (y || i < 2) P.pos.y = y || -0.3; if (!y) P.dived = true; P.vel.set(0, 0, 0); P.air = 30; P.yaw = yaw; P.pitch = 0; d.step(1 / 30); } };
      let crab = 0, clam = 0; const s = K.crabs.list.filter((c) => !c.shore), at = s.map((c) => [c.x, c.z]);
      for (const c of s.slice(0, 6)) { const o = K.clams.list[0].k; go(c.x + 7, Math.max(c.y + 1.4, -20), c.z, -Math.PI / 2, 200); }
      s.forEach((c, i) => { crab = Math.max(crab, Math.hypot(c.x - at[i][0], c.z - at[i][1])); });
      const c = K.clams.list.find((q) => q.y < -2.6); let lo = 9, hi = -9; go(c.x + 6, c.y + 1, c.z, -Math.PI / 2, 120); for (let i = 0; i < 12; i++) { go(c.x + 6, c.y + 1, c.z, -Math.PI / 2, 25); lo = Math.min(lo, c.k); hi = Math.max(hi, c.k); } clam = hi - lo;
      go(-30, 0, -60, 0, 60); let far = 0; for (let i = 0; i < K.gulls.n; i++) if (K.gulls.mesh.instanceMatrix.array[i * 16 + 13] > 9) far++;
      const out = { sway: l.move.value, crab, clam, puffs, far };
      go(-40, -2.6, -80, Math.PI, 120); const tri = () => l.shown + Object.values(K).reduce((n, k) => n + k.n * k.tris, 0); out.full = tri(); l.setThin(true); go(-40, -2.6, -80, Math.PI, 3); out.thin = tri(); l.setThin(false); go(-40, -2.6, -80, Math.PI, 3); out.back = tri();
      return out;
    });
  };
  const a = await run(false), b = await run(true); console.log(JSON.stringify(a), JSON.stringify(b));
  L.check('as usual: crabs wander, clams breathe and puff, gulls circle', a.sway === 1 && a.crab > 0.3 && a.clam > 0.05 && a.far > 0, JSON.stringify(a));
  L.check('reduced motion: no wandering, no breathing, no puffs, no circling, sway an eighth or less', b.sway <= 0.125 && b.crab < 0.01 && b.clam < 0.01 && b.puffs === 0 && b.far === 0, JSON.stringify(b));
  L.check('the thin setting draws less, and gives it back', a.thin < a.full * 0.9 && Math.abs(a.back - a.full) < a.full * 0.1, `${a.full} -> ${a.thin} -> ${a.back}`);
  await page.goto(h.url + (h.url.includes('?') ? '&' : '?') + 'ink=0'); await page.waitForFunction(() => window.__ch3?.parts?.life, null, { timeout: 90000 });
  L.check('with the ink off (the one cheaper way the game has) it is thin by itself', await page.evaluate(() => window.__ch3.parts.life.thin), '');
  await page.evaluate(() => localStorage.setItem('ink', '1'));
  L.summary(h);
};
