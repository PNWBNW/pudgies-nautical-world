// Sandbar from the side at a run and slow head-on: a stall. Rosa drops bubble walls when you ride close behind her.
const V = require('./vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  await V.talkHattie(page, 1);
  await page.evaluate(V.vbInPage);
  // ride behind Rosa: a slow stick for the first 60 s (thr 0.8)
  const rosa = await page.evaluate(() => { const vb = window.__vb, D = window.__ch3.parts.derby, st = window.__dive.input.state; vb.start({ seed: 3, rings: 0 }); vb.ticks(120); let n = 0; for (let i = 0; i < 1800; i++) { vb.drive(); const r = D.riders.find((x) => x.id === 'rosa'); const gap = r.prog - D.me.prog; vb.thr = gap > 12 ? 1 : gap < 8 ? 0.6 : 0.85; window.__b.tick(); } return { walls: D.log.filter((e) => e.ev === 'wall'), wob: D.log.filter((e) => e.ev === 'wobble') }; });
  console.log(JSON.stringify(rosa));
  check('Rosa drops bubble walls when you ride close behind her', rosa.walls.some((w) => w.owner === 'rosa'), JSON.stringify(rosa.walls));
  const side = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, vb = window.__vb; const res = {};
    for (const [name, ang, thr, back] of [['side', 1.25, 1, 6], ['slow', 0, 0.25, 2.5]]) {
      const b = D.BARS[2]; const q = D.sample(b.s); const fy = Math.atan2(q.tx, q.tz) + ang; const p = D.posAt(b.s, 0);
      R.warp(p.x - Math.sin(fy) * back, p.z - Math.cos(fy) * back, fy); D.me.s = b.s - 3; D.me.prog = D.LEN + b.s - 3; vb.o = { manual: true }; vb.thr = thr; vb.steer = 0;
      const n0 = D.log.length; let mx = 0; for (let i = 0; i < 60; i++) { window.__b.tick(); mx = Math.max(mx, R.speed); }
      res[name] = { evs: D.log.slice(n0).map((e) => e.ev), sp: R.speed, mx };
    } return res; });
  console.log(JSON.stringify(side));
  check('a sandbar from the side at a run: a stall, no leap', side.side.evs.includes('stall') && !side.side.evs.includes('leap'), JSON.stringify(side.side));
  check('a sandbar slow, head on: a stall', side.slow.evs.includes('stall') && !side.slow.evs.includes('leap'), JSON.stringify(side.slow));
  V.summary(h);
};
