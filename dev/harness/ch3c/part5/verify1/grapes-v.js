// Exit: "unripe clusters can't be picked and the flats never run dry", plus picking, carrying, DROP, the pip, the save.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('grapes'));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, V = B.V, ch3 = window.__ch3.ch3;
    const out = {};
    const hover = (c, dy, secs) => { const n = Math.round(secs * 30); for (let i = 0; i < n; i++) { P.pos.set(c.x, c.y + 0.25 + dy, c.z); P.vel.set(0, 0, 0); P.air = 30; B.tick(); } };
    const pipVis = () => !document.getElementById('ch3-pips').classList.contains('hidden');
    out.pipAt0 = pipVis();
    out.total = g.clusters.length; out.ripe0 = g.ripe(); out.young = g.clusters.filter((c) => c.young).length;
    out.youngPerFlat = [0, 1, 2].map((f) => g.clusters.filter((c) => c.flat === f && c.young).length);
    out.depths = g.clusters.map((c) => c.y).reduce((a, y) => [Math.min(a[0], y), Math.max(a[1], y)], [9, -99]).map((v) => +v.toFixed(1));
    // the young: sit right on each for 1 s, and then wait 200 s beside one
    let pickedYoung = 0;
    for (const c of g.clusters.filter((c) => c.young)) { const b = g.count; hover(c, 0, 1); if (g.count > b) pickedYoung++; }
    out.pickedYoung = pickedYoung;
    const y0 = g.clusters.find((c) => c.young);
    hover(y0, 0, 200);
    out.youngStillYoung = g.clusters.filter((c) => c.young && !c.ripe).length; out.countAfterYoung = g.count;
    // pick radius: 1.3 m no, 1.1 m yes
    const c1 = g.clusters.find((c) => c.ripe);
    let b = g.count; hover(c1, 1.3, 1); out.at13 = g.count - b;
    b = g.count; hover(c1, 1.1, 0.2); out.at11 = g.count - b; out.toast = document.getElementById('toasts').textContent.slice(-30);
    out.pipAt1 = pipVis(); out.step1 = ch3.s.step; out.saved1 = ch3.s.grapes;
    // a picked one: pale, not picked again at 30, 60, 88 s; picked again after 90 s
    g.set(0);
    const again = [];
    for (const t of [30, 60, 88]) { b = g.count; hover(c1, 0, t === 30 ? 30 : 30 - (t === 88 ? 2 : 0)); again.push(g.count - b); }
    out.repickEarly = again; out.ripeAt88 = c1.ripe;
    b = g.count; hover(c1, 0, 3); out.repickAfter90 = g.count - b;
    // carry cap 6
    g.set(6); const rp = g.clusters.find((c) => c.ripe && c !== c1); hover(rp, 0, 1); out.at6 = g.count; out.capLeftRipe = rp.ripe;
    // greedy: every 2 s, teleport onto every ripe cluster on the map and take it, dumping the grapes; 10 minutes
    let minRipe = 99, dryFor = 0, maxDry = 0, minPerFlat = [99, 99, 99], maxWaitFlat = [0, 0, 0], dryFlat = [0, 0, 0];
    for (let t = 0; t < 600; t += 2) {
      for (const c of g.clusters) if (c.ripe) { g.set(0); P.pos.set(c.x, c.y + 0.25, c.z); P.vel.set(0, 0, 0); B.tick(1 / 60); }
      g.set(0);
      for (let i = 0; i < 59; i++) { P.pos.set(0, -0.3, -100); P.vel.set(0, 0, 0); B.tick(); }
      const rr = g.ripe(); minRipe = Math.min(minRipe, rr);
      for (let f = 0; f < 3; f++) { const n = g.ripe(f); minPerFlat[f] = Math.min(minPerFlat[f], n); if (n === 0) { dryFlat[f] += 2; maxWaitFlat[f] = Math.max(maxWaitFlat[f], dryFlat[f]); } else dryFlat[f] = 0; }
      if (rr === 0) { dryFor += 2; maxDry = Math.max(maxDry, dryFor); } else dryFor = 0;
    }
    out.greedy = { minRipe, maxDry, minPerFlat, maxWaitFlat, picked: g.picked, youngLeft: g.clusters.filter((c) => c.young && !c.ripe).length };
    // DROP: in a patch with grapes yes; 3 m out no; with none no
    const W = g.patches[0];
    g.set(3);
    P.pos.set(W.x, -0.35, W.z); P.vel.set(0, 0, 0); B.tick(); B.tick(); out.wordIn = window.__ch3.C.act.word;
    const zz = g.inPatch(W.x, W.z);
    // walk out along +x until 1.5 m and 3 m past the edge
    let e = 0; while (g.inPatch(W.x + e, W.z).edge < 1.5 && e < 40) e += 0.1; P.pos.set(W.x + e, -0.35, W.z); B.tick(); B.tick(); out.word15 = window.__ch3.C.act.word;
    while (g.inPatch(W.x + e, W.z).edge < 3 && e < 40) e += 0.1; P.pos.set(W.x + e, -0.35, W.z); B.tick(); B.tick(); out.word3 = window.__ch3.C.act.word; out.btn3 = document.querySelector('#btnB span').textContent;
    g.set(0); P.pos.set(W.x, -0.35, W.z); B.tick(); B.tick(); out.word0 = window.__ch3.C.act.word; out.pipAt0b = pipVis();
    // one bunch: no visit in 30 s
    g.set(1); P.pos.set(W.x, -0.35, W.z); B.tick(); B.tap('b'); const sn = B.parts.sneak; let T = 0, came = false;
    while (T < 30) { P.pos.set(W.x, -0.35, W.z); P.vel.set(0, 0, 0); B.tick(); T += 1 / 30; if (sn.visit) came = true; }
    out.onePile = g.piles[0] && g.piles[0].n; out.oneCame = came;
    out.savedEnd = ch3.s.grapes;
    g.set(4);
    return out;
  });
  console.log(JSON.stringify(r));
  // reload: the count is kept
  await page.waitForTimeout(300);
  const saved = await L.read(page);
  L.check('24 clusters, 18 ripe, 2 young on each flat, all 1.4 m or more down', r.total === 24 && r.ripe0 === 18 && r.youngPerFlat.join() === '2,2,2' && r.depths[1] <= -1.4, JSON.stringify(r.depths));
  L.check('young clusters are never picked, even sat on, and never ripen (200 s)', r.pickedYoung === 0 && r.youngStillYoung === 6 && r.countAfterYoung === 0);
  L.check('picked from 1.1 m, not from 1.3 m; toast "+1 sea grapes"', r.at13 === 0 && r.at11 === 1 && /\+1 sea grapes/.test(r.toast), r.toast);
  L.check('pip hidden at 0, shown carrying; saved count', !r.pipAt0 && r.pipAt1 && r.saved1 === 1 && !r.pipAt0b);
  L.check('a picked cluster is not picked again before 90 s, and is after', r.repickEarly.join() === '0,0,0' && !r.ripeAt88 && r.repickAfter90 === 1, JSON.stringify(r.repickEarly));
  L.check('carry cap 6 (a ripe one is left alone when full)', r.at6 === 6 && r.capLeftRipe);
  L.check('greedy stripping for 10 min: each flat is ripe again within 92 s at worst, the young never taken', r.greedy.maxWaitFlat.every((x) => x <= 92) && r.greedy.youngLeft === 6, JSON.stringify(r.greedy));
  L.check('DROP in the patch and 1.5 m out; not 3 m out; not with no grapes', r.wordIn === 'DROP' && r.word15 === 'DROP' && r.word3 !== 'DROP' && r.btn3 !== 'DROP' && r.word0 !== 'DROP', JSON.stringify([r.wordIn, r.word15, r.word3, r.btn3, r.word0]));
  L.check('one bunch makes no visit (30 s)', r.onePile === 1 && !r.oneCame);
  L.check('the carried count is saved (4)', saved && saved.ch3 && saved.ch3.grapes === 4, JSON.stringify(saved && saved.ch3));
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel');
  const after = await page.evaluate(() => ({ n: window.__ch3.parts.grapes.count, pip: document.getElementById('ch3-pips').textContent, vis: !document.getElementById('ch3-pips').classList.contains('hidden') }));
  L.check('after a reload: 4 carried, pip shows 4', after.n === 4 && /4/.test(after.pip) && after.vis, JSON.stringify(after));
  L.summary(h);
};
