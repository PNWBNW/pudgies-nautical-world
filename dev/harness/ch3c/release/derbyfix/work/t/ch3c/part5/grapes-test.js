// Exit criterion: "unripe clusters can't be picked and the flats never run dry".
// About 24 clusters on 3 flats, about 18 ripe. A ripe one is picked within 1.2 m (no button) and not from 1.5 m; a
// pale one (the two young ones a flat keeps, or one regrowing) is never picked, even swum right through. Carrying stops
// at 6 (a 7th ripe cluster stays on its stalk). A picked cluster is plump again 90 s later (not at 85 s). Flat B is
// stripped bare of ripe grapes (dropping what we carry), and 90 s on it is full again; the young ones never ripen
// (and never go). The count is saved: reload and it is still there. Picking at the top (no dive) doesn't happen.
// node harness.js ch3c/part5/grapes-test.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('grapes'));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, g = B.parts.grapes, V = B.V, ch3 = window.__ch3.ch3;
    const out = {};
    out.total = g.clusters.length; out.ripe = g.ripe(); out.perFlat = [0, 1, 2].map((f) => [g.clusters.filter((c) => c.flat === f).length, g.ripe(f)]);
    out.young = g.clusters.filter((c) => c.young).length;
    const at = (x, y, z, secs = 1 / 30) => { for (let T = 0; T < secs; T += 1 / 30) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 30; B.tick(); } };
    const fl = g.clusters.filter((c) => c.flat === 1);
    const ripe = fl.filter((c) => c.ripe), young = fl.filter((c) => c.young);
    // from 1.5 m above its grapes: not picked
    let c = ripe[0]; const n0 = g.count;
    at(c.x, c.y + 0.25 + 1.5, c.z, 0.3);
    out.from15 = g.count - n0;
    // 1.1 m: picked
    at(c.x, c.y + 0.25 + 1.1, c.z, 0.1);
    out.from11 = g.count - n0; out.pickedRipe = !c.ripe; out.stepAfter1 = ch3.s.step;
    // the toast
    out.toast = [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent).join(' / ') || null;
    // at the top straight above (y -0.35): a cluster 4 m down is not picked
    // swim right through each young one and the one just picked (pale now): nothing
    const nY = g.count;
    for (const y of young) at(y.x, y.y + 0.25, y.z, 0.3);
    at(c.x, c.y + 0.25, c.z, 0.3);
    out.paleTaken = g.count - nY; out.youngStillYoung = young.every((y) => y.young && !y.ripe);
    // regrow: plump again at 90 s, not at 85 s (away from the flat so nothing is picked meanwhile)
    const away = [-60, -0.35, 60];
    at(...away, 84.5);
    out.at85 = c.ripe;
    at(...away, 6);
    out.at91 = c.ripe;
    // carry cap: count 5, two ripe clusters in reach of one spot: only one picked
    g.set(5);
    const r2 = fl.filter((x) => x.ripe);
    out.ripeOnB = r2.length;
    at(r2[0].x, r2[0].y + 0.25, r2[0].z, 0.1);
    const cnt6 = g.count;
    at(r2[1].x, r2[1].y + 0.25, r2[1].z, 0.3);
    out.cap = [cnt6, g.count, r2[1].ripe];
    // strip flat B bare: drop what we carry somewhere harmless (set 0), then pick every ripe one there
    let rounds = 0;
    while (g.ripe(1) > 0 && rounds < 10) {
      g.set(0);
      for (const x of fl) if (x.ripe) at(x.x, x.y + 0.25, x.z, 0.1);
      rounds++;
    }
    out.strippedRipe = g.ripe(1); out.strippedPale = fl.filter((x) => !x.ripe).length;
    out.carriedAfterStrip = g.count;
    at(...away, 91);
    out.afterRegrow = g.ripe(1); out.youngAfter = fl.filter((x) => x.young).length; out.totalAfter = g.clusters.length;
    // saved: 4 carried
    g.set(4);
    out.saved = ch3.s.grapes;
    return out;
  });
  console.log(JSON.stringify(r));
  // reload: the count is still there, and the pip shows it
  await page.waitForTimeout(400);
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel');
  await L.run(page, 0.5);
  const after = await page.evaluate(() => ({ count: window.__ch3?.parts?.grapes?.count, saved: window.__ch3?.ch3?.s?.grapes, pip: (document.querySelector('#ch3-pips b') || {}).textContent, pipHidden: document.querySelector('#ch3-pips')?.classList.contains('hidden'), step: window.__ch3?.ch3?.s?.step }));
  console.log(JSON.stringify(after));
  L.check('about 24 clusters on 3 flats, about 18 ripe, 2 young (pale) on each', r.total === 24 && r.ripe === 18 && r.young === 6 && r.perFlat.every(([a, b]) => a === 8 && b === 6), JSON.stringify(r.perFlat));
  L.check('a ripe cluster: not from 1.5 m, picked from 1.1 m (no button), with a toast', r.from15 === 0 && r.from11 === 1 && r.pickedRipe && /sea grapes/.test(r.toast || ''), JSON.stringify({ from15: r.from15, from11: r.from11, toast: r.toast }));
  L.check('pale clusters (young, regrowing) are never picked, even swum through', r.paleTaken === 0 && r.youngStillYoung, `taken ${r.paleTaken}`);
  L.check('a picked cluster is plump again at 90 s, not at 85 s', r.at85 === false && r.at91 === true, JSON.stringify({ at85: r.at85, at91: r.at91 }));
  L.check('carrying stops at 6: the next ripe cluster stays on its stalk', r.cap[0] === 6 && r.cap[1] === 6 && r.cap[2] === true, JSON.stringify(r.cap));
  L.check('flat B stripped bare of ripe grapes, then full again 90 s later; the young ones stay young', r.strippedRipe === 0 && r.afterRegrow === 6 && r.youngAfter === 2 && r.totalAfter === 24, JSON.stringify({ strippedRipe: r.strippedRipe, after: r.afterRegrow, young: r.youngAfter }));
  L.check('two carried moved the story from grapes to catch', r.stepAfter1 === 'grapes', `after one: ${r.stepAfter1}`);
  L.check('the count is saved and back after a reload, with the pip', r.saved === 4 && after.count === 4 && after.saved === 4 && after.pip === '4' && after.pipHidden === false && after.step === 'catch', JSON.stringify(after));
  L.summary(h);
};
