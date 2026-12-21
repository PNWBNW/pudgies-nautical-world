// verify3/grapes3.js — exit: "unripe clusters can't be picked and the flats never run dry", plus the doc's numbers.
const L = require('./v3.js');
module.exports = async (page, h) => {
  if (!L.mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 0 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, Q = window.__q, parts = window.__ch3.parts, g = parts.grapes;
    const pin = (x, y, z, secs) => { for (let T = 0; T < secs; T += 1 / 30) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); } };
    const away = () => pin(0, -0.4, 0, 0.1);
    const out = {};
    const cl = g.clusters;
    out.n = cl.length; out.ripe = g.ripe(); out.young = cl.filter((c) => c.young).length;
    out.perFlat = [0, 1, 2].map((f) => [cl.filter((c) => c.flat === f).length, g.ripe(f), cl.filter((c) => c.flat === f && c.young).length]);
    out.depths = [Math.min(...cl.map((c) => c.y)), Math.max(...cl.map((c) => c.y))].map((v) => +v.toFixed(2));
    // young: sit right on each one, and sweep round it, for a long time: never picked
    g.set(0); away();
    let youngPicked = 0;
    for (const c of cl.filter((c) => c.young)) {
      const n0 = g.count;
      for (const [ox, oy, oz] of [[0, 0.25, 0], [0.3, 0.1, 0], [-0.3, 0.5, 0.2], [0, 0.9, -0.3]]) pin(c.x + ox, c.y + oy, c.z + oz, 1);
      if (g.count > n0 || c.ripe) youngPicked++;
    }
    out.youngPicked = youngPicked;
    // ripe: not from 1.3 m, yes from 1.1 m (from where the bunch sits, c.y + 0.25), a toast
    const c0 = cl.find((c) => c.ripe && !c.young);
    g.set(0); away();
    pin(c0.x + 1.3, c0.y + 0.65, c0.z, 0.5); out.at13 = g.count; out.d13 = +Math.hypot(P.pos.x - c0.x, P.pos.y - c0.y - 0.25, P.pos.z - c0.z).toFixed(2);
    // approach slowly (2 cm a frame) from 2 m off, at the height the floor lets the penguin be: the distance at the pick
    out.pickD = [];
    for (const c of cl.filter((c) => c.ripe && c !== c0).slice(0, 8)) {
      g.set(0); away();
      for (let k = 0; k <= 100; k++) { const dx = 2 - k * 0.02; pin(c.x + dx, c.y + 0.7, c.z, 1 / 30); if (g.count > 0) { out.pickD.push(+Math.hypot(P.pos.x - c.x, P.pos.y - c.y - 0.25, P.pos.z - c.z).toFixed(2)); break; } }
      if (g.count === 0) out.pickD.push(null);
    }
    g.set(0); away();
    pin(c0.x, c0.y + 0.65, c0.z, 0.2); out.at11 = g.count; out.d11 = +Math.hypot(P.pos.x - c0.x, P.pos.y - c0.y - 0.25, P.pos.z - c0.z).toFixed(2);
    out.toast = [...document.querySelectorAll('#toasts *, .toast')].map((e) => e.textContent).join('|').slice(0, 200);
    // the one just picked is pale: touching it again gives nothing
    pin(c0.x, c0.y + 0.25, c0.z, 1); out.again = g.count;
    // regrow: unripe at 88 s after the pick, ripe by 91 s
    away();
    for (let T = 0; T < 86; T += 1 / 30) d.step(1 / 30);
    out.at88 = c0.ripe;
    for (let T = 0; T < 4; T += 1 / 30) d.step(1 / 30);
    out.at91 = c0.ripe;
    // carry cap: at 6 a ripe one stays on the rock
    g.set(6); const c1 = cl.find((c) => c.ripe && c !== c0);
    pin(c1.x, c1.y + 0.25, c1.z, 1); out.cap = [g.count, c1.ripe];
    // never run dry: strip every ripe cluster on every flat, six times over (9+ minutes), and watch the counts
    const curve = [];
    let dryMax = 0, dryT = 0;
    for (let cycle = 0; cycle < 6; cycle++) {
      for (const c of cl) if (c.ripe) { g.set(0); pin(c.x, c.y + 0.25, c.z, 0.1); }
      const left = g.ripe();
      for (let T = 0; T < 92; T += 1 / 30) {
        d.step(1 / 30);
        if (g.ripe() === 0) { dryT += 1 / 30; dryMax = Math.max(dryMax, dryT); } else dryT = 0;
      }
      curve.push([left, g.ripe(), cl.filter((c) => c.young && !c.ripe).length]);
    }
    out.curve = curve; out.dryMax = +dryMax.toFixed(1);
    // the pip: shows the count while carrying, hidden at 0
    g.set(4); d.step(1 / 30);
    const pip = document.getElementById('ch3-pips');
    out.pip4 = pip && !pip.classList.contains('hidden') ? pip.textContent.trim() : null;
    const rc = pip.getBoundingClientRect(); out.pipRect = [rc.x, rc.y, rc.width, rc.height].map(Math.round);
    g.set(0); d.step(1 / 30); out.pip0 = pip.classList.contains('hidden');
    g.set(5); d.step(1 / 30); d.save?.();
    return out;
  });
  console.log(JSON.stringify(r));
  L.check('24 clusters, 18 ripe, 6 young (8/6/2 per flat)', r.n === 24 && r.ripe === 18 && r.young === 6 && r.perFlat.every((f) => f[0] === 8 && f[1] === 6 && f[2] === 2), JSON.stringify(r.perFlat));
  L.check('they grow 1.4 to 5 m down (the flats are 2 to 5 m)', r.depths[0] >= -5.2 && r.depths[1] <= -1.4, JSON.stringify(r.depths));
  L.check('young (pale) clusters are never picked, even sitting on them', r.youngPicked === 0, `${r.youngPicked}`);
  L.check('ripe: not picked from ~1.35 m, picked on reaching 1.2 m (8 clusters), with "+1 sea grapes"', r.at13 === 0 && r.at11 === 1 && r.pickD.every((x) => x !== null && x <= 1.21 && x >= 1.1) && /sea grapes/.test(r.toast), JSON.stringify([r.at13, r.d13, r.pickD, r.toast]));
  L.check('a just-picked (pale) cluster gives nothing', r.again === 1, `${r.again}`);
  L.check('ripe again 90 s after the pick (not at 88 s, yes by 91 s)', r.at88 === false && r.at91 === true, JSON.stringify([r.at88, r.at91]));
  L.check('carry cap 6: a full satchel leaves a ripe cluster ripe', r.cap[0] === 6 && r.cap[1] === true, JSON.stringify(r.cap));
  L.check('stripped six times over: 18 ripe again each time within 92 s; the young never ripen', r.curve.every((c) => c[0] === 0 && c[1] === 18 && c[2] === 6), JSON.stringify(r.curve));
  L.check('no stretch with zero ripe longer than 90 s', r.dryMax <= 90.1, `${r.dryMax}`);
  L.check('the grape pip shows the count while carrying, hidden at 0', r.pip4 === '4' && r.pip0 === true, JSON.stringify([r.pip4, r.pip0, r.pipRect]));
  await page.screenshot({ path: `${L.SHOTS}/grapes3-pip${L.mobile ? '-m' : ''}.png` });
  // the count is saved: reload, it is still 5
  await page.waitForTimeout(400);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')).ch3.grapes);
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel');
  const after = await page.evaluate(() => ({ n: window.__ch3.parts.grapes.count, pip: document.getElementById('ch3-pips').textContent.trim(), hid: document.getElementById('ch3-pips').classList.contains('hidden') }));
  L.check('the carried count is saved and comes back after a reload', saved === 5 && after.n === 5 && after.pip === '5' && !after.hid, JSON.stringify({ saved, after }));
  L.summary(h);
};
