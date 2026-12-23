// verify2: the herd (addendum 3). 20 rerolls: 7 different coats each time, 3/2/2 over the bands; over 600 rerolls every
// coat turns up and none is rarer (each within 20% of the mean). Choosing a favourite with the thumbs: swim slowly
// toward one band, look at a stallion 15 m off: a toast names its coat; drop a pile at the nearest patch: that one comes.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 4 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, v = window.__v, V = v.V, parts = window.__ch3.parts, st = parts.stallion, g = parts.grapes, sn = parts.sneak;
    const rolls = [], tally = {};
    for (let i = 0; i < 600; i++) { st.reroll(1000 + i); const coats = st.wild.map((w) => w.coat); coats.forEach((c) => { tally[c] = (tally[c] || 0) + 1; }); if (i < 20) rolls.push({ distinct: new Set(coats).size, bands: [0, 1, 2].map((b) => st.wild.filter((w) => w.home === b).length).join('/') }); }
    st.reroll(77);
    // favourite: from 18 m off band 1's middle, slowly in and look at the nearest
    const hm = st.homes[1];
    const tgt = st.wild.filter((w) => w.home === 1).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0];
    for (let k = 0; k < 8; k++) { P.pos.set(tgt.pos.x + 16, Math.max(-1.5, tgt.pos.y), tgt.pos.z); P.vel.set(0, 0, 0); P.yaw = -Math.PI / 2; P.air = 30; d.step(1 / 30); }
    let favAt = null;
    v.run(6, (T) => { v.steer(tgt.pos); v.mY = 0.15; if (st.fav === tgt) { favAt = T; return true; } });
    const toasts = [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent);
    // a pile at the patch nearest the favourite's band; who comes?
    for (const p of g.piles) if (p) g.clear(p);
    const lip = g.lips[1][10];
    for (let k = 0; k < 6; k++) { P.pos.set(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.drop(P); g.drop(P); g.drop(P);
    v.run(20, () => !!sn.visit);
    return { rolls, tally, favAt, fav: st.fav && st.fav.coat, tgt: tgt.coat, label: st.label(tgt.coat), toasts, visitor: sn.visit && sn.visit.h.coat };
  });
  console.log(JSON.stringify(r));
  L.check('20 herds: 7 different coats each, bands 3/2/2', r.rolls.every((x) => x.distinct === 7 && x.bands.split('/').sort().join('/') === '2/2/3'), JSON.stringify(r.rolls.slice(0, 5)));
  const vals = Object.values(r.tally), mean = vals.reduce((a, b) => a + b, 0) / 12;
  L.check('600 herds: all 12 coats turn up, none rarer (within 20% of the mean)', vals.length === 12 && vals.every((x) => Math.abs(x - mean) / mean < 0.2), JSON.stringify(r.tally));
  L.check('looking at one slowly from 16 m makes it the favourite, with a toast naming its coat', r.fav === r.tgt && r.toasts.some((t) => t.includes(r.label) && /tide stallion/.test(t)), JSON.stringify({ favAt: r.favAt, fav: r.fav, tgt: r.tgt, toasts: r.toasts }));
  L.check('the favourite is the one that comes to the pile', r.visitor === r.tgt, JSON.stringify({ visitor: r.visitor, tgt: r.tgt }));
  L.summary(h);
};
