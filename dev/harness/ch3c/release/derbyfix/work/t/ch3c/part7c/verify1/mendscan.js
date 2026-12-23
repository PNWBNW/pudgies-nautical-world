// Mending day played through (pieces picked and planted at each gap with you down at the ring beside the workers,
// Jinx turning 'hard', Abe's drops, the strand, the rope handed over, the supper card, then swimming off so they go
// home), every folk mesh scanned every 6th frame: none near the sand or on/in a solid, poses right, surface rules kept.
const L = require('../../part7/lib.js');
const scan = require('./scan.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.mend, null, { timeout: 60000 });
  await L.setup(page);
  await page.evaluate(scan.install);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, m = c3.parts.mend, st = c3.parts.story, cb = c3.parts.cowboys, V = B.V, S = window.__vs, w = d.world;
    S.reset(); S.run(3); if (st.open) st.hide();
    const cr = c3.C.L.corrals.find((k) => k.id === 3);
    const log = [];
    for (let i = 0; i < 5; i++) {
      const g = cr.gaps[i];
      const gy = Math.max(-w.floorDepth(g.x, g.z) + 1.0, -4);
      P.pos.set(g.x, gy, g.z); P.vel.set(0, 0, 0);
      m.pickNow(i); S.run(2); m.plantNow(i); if (st.open) { S.run(1); st.hide(); }
      S.run(3);
      if (P.air < P.airMax * 0.6) { P.pos.set(g.x, -0.4, g.z); S.run(3); }
      log.push({ i, jinx: cb.folk.jinx.idle, mended: c3.ch3.s.mended });
    }
    m.strandNow?.(); S.run(2); if (st.open) st.hide();
    m.giveNow?.(); let k = 0; while (!st.open && k++ < 150) S.run(1 / 30 * 1.01);
    const card = { open: st.open, title: document.getElementById('story-title').textContent };
    S.run(3); let gg = 0; while (st.open && gg++ < 10) st.hide();
    // swim away so they go home out of your sight, and come back
    const sp = c3.C.L.spawn || { x: -98, z: -130 };
    P.pos.set(sp.x, -0.4, sp.z); S.run(6);
    const where = cb.list.filter((f) => f.on).map((f) => f.id + ':' + f.pose);
    return { log, card, step: c3.ch3.s.step, where, scan: { n: S.n, floor: S.floor, solid: S.solid, onSolid: S.onSolid, pose: S.pose, surfBad: S.surfBad, talkBad: S.talkBad, riderBelow: S.riderBelow } };
  });
  console.log(JSON.stringify(r));
  const worst = Object.entries(r.scan.floor).sort((a, b) => a[1].d - b[1].d)[0];
  L.check(`mending day played: ${r.scan.n} scans, no folk vertex within 0.3 m of the sand (closest ${worst[0]} ${worst[1].d})`, r.scan.n > 100 && Object.values(r.scan.floor).every((x) => x.d >= 0.3), JSON.stringify(r.scan.floor));
  L.check('mending day played: no folk in or resting on a solid', !r.scan.solid.length && !r.scan.onSolid.length, JSON.stringify([r.scan.solid, r.scan.onSolid]));
  L.check('mending day played: poses right', !r.scan.pose.length, JSON.stringify(r.scan.pose));
  L.check('mending day played: surface rules kept', !r.scan.surfBad.length && !r.scan.talkBad.length, JSON.stringify([r.scan.surfBad, r.scan.talkBad]));
  L.check('mending day played: all five mended and the supper card', r.log[4].mended === 5 && r.card.open, JSON.stringify([r.log, r.card, r.step]));
  L.summary(h);
};
