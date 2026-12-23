// The Rime Coast: random swimming (3+ minutes) never inside rock or ice or under the floor; out of air from 200 spots always ends breathing.
const lib = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoQuery(page, h, process.env.Q || '?map=rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  await page.evaluate(() => localStorage.clear());
  await page.click('#start'); await page.waitForTimeout(300);
  await lib.inject(page);
  const N = +(process.env.N || 200), SEG = +(process.env.SEG || 14);
  const r = await page.evaluate(([N, SEG]) => {
    const d = window.__dive, w = d.world, W = bot.W;
    let s = 987654; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const L = w.landmarks;
    const spot = (kind) => {
      for (let k = 0; k < 500; k++) {
        let x, z;
        if (kind === 'ice') { x = L.seaIce.x0 + rnd() * (L.seaIce.x1 - L.seaIce.x0); z = -30 + rnd() * 120; }
        else if (kind === 'trench') { x = -200 + rnd() * 385; z = 0; const tz = (w.trench ? 0 : 0); z = undefined; }
        else { x = -208 + rnd() * 416; z = -175 + rnd() * 352; }
        if (z === undefined) { const m = w.trenchAt ? w.trenchAt(x) : null; z = m ? m.z + (rnd() - 0.5) * m.half * 1.6 : -20 + rnd() * 60; }
        const F = -W.floorY(x, z); if (F < 1.5) continue;
        const y = -(0.8 + rnd() * (F - 1.6));
        if (w.edge(x, z, new d.P.pos.constructor()) < 0) continue;
        const p = new d.P.pos.constructor(x, y, z);
        if (w.solidDist(p) < 1.5) continue;
        return [x, y, z];
      }
      return null;
    };
    // 1) random swimming
    const swim = { secs: 0, segs: 0, bad: 0, cam: 0, firsts: [], camFirsts: [], deepest: 0 };
    while (swim.secs < 186) {
      const p = spot(swim.segs % 3 === 0 ? 'ice' : swim.segs % 3 === 1 ? 'trench' : 'any'); if (!p) continue;
      bot.seed(1000 + swim.segs * 77);
      const o = bot.swim(p, SEG, 0.03);
      swim.secs += SEG; swim.segs++; swim.bad += o.nBad; swim.cam += o.nCam; swim.deepest = Math.max(swim.deepest, -p[1]);
      if (o.first) swim.firsts.push(o.first); if (o.firstCam) swim.camFirsts.push(o.firstCam);
    }
    // 2) out of air from N spots, a fifth of them under the sea ice
    const res = { n: 0, ok: 0, phased: 0, bad: 0, worst: 0, sumT: 0, fails: [], firsts: [], where: {} };
    for (let i = 0; i < N; i++) {
      const p = spot(i % 5 === 0 ? 'ice' : i % 5 === 1 ? 'trench' : 'any'); if (!p) continue;
      const o = bot.rescue(p, 150);
      res.n++; res.sumT += o.secs; res.worst = Math.max(res.worst, o.secs); res.where[o.where] = (res.where[o.where] || 0) + 1;
      if (o.where !== 'none') res.ok++; else res.fails.push(o.start.join(',') + ' -> ' + o.end.join(','));
      if (o.phased) res.phased++; res.bad += o.nBad; if (o.first) res.firsts.push(o.first);
    }
    res.mean = +(res.sumT / res.n).toFixed(1); res.worst = +res.worst.toFixed(1); delete res.sumT;
    return { swim, res };
  }, [N, SEG]);
  console.log('SWIM', JSON.stringify(r.swim));
  console.log('RESCUE', JSON.stringify(r.res));
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l)); console.log('errors', errs.length, errs.slice(0, 3));
};
