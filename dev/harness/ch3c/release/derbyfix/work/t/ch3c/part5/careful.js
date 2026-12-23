// Exit criterion: "a careful player catches one in under 3 minutes ... done on the snorkel without an air warning".
// A bot plays from the spawn on the snorkel, with the thumbs only (the view pointed as the right thumb does, the left
// stick pushed, BUBBLE and DASH tapped): swims to grape flat B, dives for 3 ripe clusters, swims to Whisper Weed B,
// drops 3 bunches (DROP), hides in the thick weed by the pile, waits, creeps (stick inside 60%) and DASHes once the lock
// ring is on the stallion (inside 3.5 m). 10 seeds (the herd's coats and every roll of the chapter's dice). Each run:
// on its back in under 180 s of game time, the air never under the warning mark, never floating up.
// node harness.js ch3c/part5/careful.js [--mobile]     (SEEDS=n to run fewer)
const L = require('./lib.js');
const N = +(process.env.SEEDS || 10);
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const results = [];
  for (let seed = 1; seed <= N; seed++) {
    await L.gotoWV(page, h, L.seed5('grapes'));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate((seed) => {
      const d = window.__dive, P = d.P, B = window.__b, parts = B.parts, g = parts.grapes, sn = parts.sneak, w = d.world, V = B.V;
      const C = window.__ch3.C;
      // a seed for everything the chapter rolls (when a stallion comes, its glances) and a new herd
      let s = seed * 2654435761 >>> 0; C.rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      parts.stallion.reroll(seed * 7919);
      const out = { seed, phases: [], coat: null };
      const mark = (n) => out.phases.push([n, +B.t.toFixed(1), +P.air.toFixed(1)]);
      const surfaceBreath = () => { B.swim(new V(P.pos.x, -0.3, P.pos.z), 1, 0.5, 8, 0.5); B.wait(1.2); };
      const flat = g.clusters.filter((c) => c.flat === 1);
      const fB = { x: flat.reduce((a, c) => a + c.x, 0) / flat.length, z: flat.reduce((a, c) => a + c.z, 0) / flat.length };
      mark('start');
      B.swim(new V(fB.x, -0.35, fB.z), 1, 5, 90, 0.25);
      mark('at flat');
      for (let k = 0; k < 3 && B.t < 170; k++) {
        const ripe = flat.filter((c) => c.ripe).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
        if (!ripe.length) break;
        const c = ripe[0], before = g.count;
        if (P.air < 25) surfaceBreath();
        B.swim(new V(c.x, -0.35, c.z), 1, 1.5, 20, 0.3);   // over it at the top
        let T = 0; B.bot = true; B.thr = 1;
        while (g.count === before && T < 9 && P.air > 9) { B.aim(new V(c.x, c.y + 0.25, c.z), 0.35); B.tick(); T += 1 / 30; }
        B.bot = false;
        surfaceBreath();
      }
      out.picked = g.count; mark('picked');
      // the patch: in on the side facing us, a metre inside its thick edge
      const W = g.patches[1];
      let dx = P.pos.x - W.x, dz = P.pos.z - W.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
      let e = 0; while (w.weedDensity(W.x + dx * e, W.z + dz * e) >= 0.5 && e < 15) e += 0.25;
      const Q = new V(W.x + dx * (e - 1), -0.35, W.z + dz * (e - 1));
      B.swim(new V(Q.x + dx * 8, -0.35, Q.z + dz * 8), 1, 2, 60, 0.3);
      B.swim(Q, 0.5, 0.8, 20, 0.3);
      mark('at the weed');
      out.word = C.act.word;
      for (let k = 0; k < 3 && g.count > 0; k++) { B.press('b'); B.wait(0.35); }
      const pile = g.piles[1]; out.pile = pile ? pile.n : 0;
      mark('dropped');
      // hide: the thickest weed within 2.5 m of the pile (on the inside)
      let H = null, best = -1;
      for (let a = 0; a < 24; a++) for (let rr = 0.75; rr <= 2.5; rr += 0.25) {
        const x = pile.x + Math.cos(a / 24 * 6.283) * rr, z = pile.z + Math.sin(a / 24 * 6.283) * rr, dd = w.weedDensity(x, z);
        const sc = dd - rr * 0.08; if (dd >= 0.6 && sc > best) { best = sc; H = new V(x, -0.35, z); }
      }
      out.hideDensity = +w.weedDensity(H.x, H.z).toFixed(2);
      B.swim(H, 0.5, 0.4, 20, 0.3);
      mark('hidden');
      let T = 0; B.bot = true; B.thr = 0;
      while (!(sn.visit && sn.visit.state === 'graze') && T < 40) { B.tick(); T += 1 / 30; if (P.air < 20 && P.pos.y < -1) { /* (at the top all along: breathing) */ } }
      B.bot = false;
      mark('it grazes');
      out.coat = sn.visit && sn.visit.h.coat;
      // creep in, staying in the thick weed, until the lock ring is on it
      T = 0; let maxAlarm = 0, maxSpeedCreep = 0; B.bot = true; B.thr = 0.45;
      while (sn.visit && sn.visit.state === 'graze' && !sn.visit.inReach && T < 30) {
        const lk = sn.look(P);
        const lp = sn.visit.h.s.mouthAnchor.getWorldPosition(new V());
        // the next step toward it, only if that step is still in thick weed
        const sx = P.pos.x + (lp.x - P.pos.x) * 0.1, sz = P.pos.z + (lp.z - P.pos.z) * 0.1;
        B.thr = w.weedDensity(sx, sz) >= 0.55 ? 0.45 : 0;
        B.aim(new V(lp.x, -0.35, lp.z), 0.3);
        B.tick(); T += 1 / 30; maxAlarm = Math.max(maxAlarm, sn.alarm); maxSpeedCreep = Math.max(maxSpeedCreep, P.vel.length());
        if (B.thr === 0 && T > 3) break;
      }
      B.bot = false;
      out.inReach = !!(sn.visit && sn.visit.inReach); out.maxAlarm = +maxAlarm.toFixed(2); out.creepSpeed = +maxSpeedCreep.toFixed(2);
      out.look = sn.look(P);
      mark('in reach');
      const c0 = sn.caught;
      B.press('a'); B.wait(0.8);
      out.caught = sn.caught > c0; out.caughtAt = sn.last && sn.last.t; out.offBalance = sn.last && sn.last.offBalance;
      mark('on its back');
      out.t = +B.t.toFixed(1); out.minAir = +B.minAir.toFixed(1); out.warn = B.warn; out.floats = B.floats; out.outfit = P.outfit; out.step = window.__ch3.ch3.s.step;
      out.log = sn.log;
      return out;
    }, seed);
    console.log(JSON.stringify({ ...r, log: undefined }));
    if (seed === 1) await page.screenshot({ path: __dirname + '/shots/careful-onback' + (process.argv.includes('--mobile') ? '-m' : '') + '.png', scale: 'css' });
    results.push(r);
  }
  for (const r of results) {
    L.check(`seed ${r.seed}: caught (${r.coat}) in ${r.t} s of game time`, r.caught && r.t < 180, JSON.stringify(r.phases));
    L.check(`seed ${r.seed}: on the snorkel, no air warning, never floating up`, r.outfit === 'snorkel' && !r.warn && r.floats === 0 && r.minAir >= 6, `minAir ${r.minAir}`);
    L.check(`seed ${r.seed}: picked 3, dropped 3 (DROP on BUBBLE), unnoticed while creeping`, r.picked === 3 && r.pile === 3 && r.word === 'DROP' && r.maxAlarm === 0, JSON.stringify({ picked: r.picked, pile: r.pile, word: r.word, maxAlarm: r.maxAlarm, creep: r.creepSpeed }));
  }
  L.summary(h);
};
