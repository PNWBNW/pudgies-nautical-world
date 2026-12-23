// verify2 edge cases (stepped, thumbs only after a placed start):
//  A. a hidden snorkeller in the creep zone, 5 m from a grazing stallion, ducking under and coming back up to breathe
//     with the stick inside the creep zone: is it noticed? does it bolt?
//  B. the fish lock ring while you creep in: how often a fish's ring shows (not the stallion's) within 8 m of it, and
//     what a DASH on that ring does (a child can't tell the rings apart)
//  C. grapes: one bunch brings nobody (30 s); DROP only in / within 2 m of a patch; the carry cap leaves the cluster
//     ripe; regrowth at 1/60 s frames and with a 0.5 s hitch is still 90 s; a greedy player stripping one flat over and
//     over for 6 minutes always finds ripe grapes within 90 s of looking (never dry)
//  D. the story: 2 carried -> catch; a landed jump -> tame; (part 6) it bucks; a rider who does nothing slides off -> catch, and it comes again
// (part 6's copy of part5/verify2/edge.js: with the tame part loaded a landed jump starts the taming, so the old 3 s shake-off is now the slide-off)
const L = require('../../part5/verify2/vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('grapes'));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, v = window.__v, V = v.V, parts = window.__ch3.parts, g = parts.grapes, sn = parts.sneak, C = window.__ch3.C, ch3 = window.__ch3.ch3;
    let s = 4242; C.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const out = {};
    const place = (x, y, z, yaw = 0, pitch = 0) => { for (let k = 0; k < 8; k++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; P.floatUp = false; d.step(1 / 30); } };
    const endVisit = () => { for (let k = 0; k < 100 && sn.visit; k++) v.run(1); };
    const pileAt = (pi, li, n = 3) => { endVisit(); for (const p of g.piles) if (p) g.clear(p); const lip = g.lips[pi][li]; place(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); g.set(6); for (let k = 0; k < n; k++) g.drop(P); return lip; };
    const graze = () => { place(P.pos.x + 60, -0.4, P.pos.z + 60); if (!sn.visit) sn.arriveNow(0.05); v.run(18, () => sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1); return sn.visit && sn.visit.state === 'graze'; };
    // ---------- D (first: the story from 'grapes') ----------
    out.D = { step0: ch3.s.step };
    g.set(0); g.add(1); out.D.after1 = ch3.s.step; g.add(1); out.D.after2 = ch3.s.step;
    // ---------- A ----------
    out.A = [];
    for (const pi of [0, 1, 2]) {
      const lip = pileAt(pi, 9 * pi + 4);
      if (!graze()) { out.A.push({ pi, skip: true }); continue; }
      const hh = sn.visit.h;
      // 5 m in from it, in the weed, at the top
      let ux = g.patches[pi].x - hh.pos.x, uz = g.patches[pi].z - hh.pos.z; const un = Math.hypot(ux, uz); ux /= un; uz /= un;
      let k = 6; while (k < 9 && g.weedDensity(hh.pos.x + ux * k, hh.pos.z + uz * k) < 0.5) k += 0.5;
      P.dived = true;
      place(hh.pos.x + ux * k, -0.35, hh.pos.z + uz * k, Math.atan2(-ux, -uz) + Math.PI / 2, 0);   // (side-on to it: the bobbing does not carry you toward it)
      sn.visit.alarm = 0;
      const b0 = sn.bolts; let maxA = 0, heard = 0, maxSp = 0, bobs = 0;
      // bob: look down (duck under) with the stick at 0.3 for 1.5 s, look up and come back up for 2 s; 6 times
      const yaw0 = P.yaw;
      for (let b = 0; b < 6 && sn.visit && sn.visit.state === 'graze'; b++) {
        bobs++;
        // duck: tip the view down with the stick let go (the duck-under carries you down), then a slow creep down 1 s
        v.run(0.6, () => { v.lY = -1; v.lX = 0; v.mY = 0; const vi = sn.visit; if (!vi || vi.state !== 'graze') return true; maxA = Math.max(maxA, vi.alarm); if (vi.noticed === 'heard') heard++; maxSp = Math.max(maxSp, P.vel.length()); });
        v.run(1.0, () => { v.lY = 0; v.lX = 0; v.mY = 0; const vi = sn.visit; if (!vi || vi.state !== 'graze') return true; maxA = Math.max(maxA, vi.alarm); if (vi.noticed === 'heard') heard++; maxSp = Math.max(maxSp, P.vel.length()); });
        // and back up for a breath: view up, stick in the creep zone
        v.run(2.4, () => { v.lY = 1; v.lX = 0; v.mY = 0.2; const vi = sn.visit; if (!vi || vi.state !== 'graze') return true; maxA = Math.max(maxA, vi.alarm); if (vi.noticed === 'heard') heard++; maxSp = Math.max(maxSp, P.vel.length()); });
        v.run(0.5, () => { v.lY = -Math.max(-1, Math.min(1, P.pitch * 2)); v.mY = 0; });
      }
      out.A.push({ pi, bobs, drift: +Math.hypot(P.pos.x - (hh.pos.x + ux * k), P.pos.z - (hh.pos.z + uz * k)).toFixed(1), bolted: sn.bolts > b0, maxA: +maxA.toFixed(2), heardFrames: heard, maxSp: +maxSp.toFixed(2), hidden: sn.isHidden(P), d: +sn.bodyDist(hh, P.pos).toFixed(1), why: (sn.log.filter((e) => e.ev === 'bolt').pop() || {}).why });
    }
    // ---------- B ----------
    out.B = [];
    for (const pi of [0, 1, 2]) for (const li of [3, 12, 21, 30]) {
      pileAt(pi, li);
      if (!graze()) { out.B.push({ pi, li, skip: true }); continue; }
      const hh = sn.visit.h;
      let ux = g.patches[pi].x - hh.pos.x, uz = g.patches[pi].z - hh.pos.z; const un = Math.hypot(ux, uz); ux /= un; uz /= un;
      place(hh.pos.x + ux * 9, -1.5, hh.pos.z + uz * 9, Math.atan2(-ux, -uz), 0);
      sn.visit.alarm = 0;
      let fishRing = 0, frames = 0, firstFish = null;
      v.run(20, () => {
        const vi = sn.visit; if (!vi || vi.state !== 'graze') return true;
        frames++;
        v.steer(hh.pos); v.mY = 0.5;
        const shown = v.lockShown(), name = document.getElementById('lockname').textContent;
        if (shown && d.G.lock && name !== parts.stallion.label(hh.coat)) { fishRing++; if (!firstFish) firstFish = { name, d: +sn.bodyDist(hh, P.pos).toFixed(1) }; }
        if (shown && name === parts.stallion.label(hh.coat)) return true;
        return false;
      });
      let dashResult = null;
      if (firstFish) {   // what a DASH on a fish's ring does: replay it: back off, wait for a fish ring, tap
        dashResult = 'no ring again';
        place(hh.pos.x + ux * 9, -1.5, hh.pos.z + uz * 9, Math.atan2(-ux, -uz), 0);
        if (sn.visit) sn.visit.alarm = 0;
        const b0 = sn.bolts, c0 = sn.caught;
        v.run(20, () => {
          const vi = sn.visit; if (!vi || vi.state !== 'graze') return true;
          v.steer(hh.pos); v.mY = 0.5;
          const shown = v.lockShown(), name = document.getElementById('lockname').textContent;
          if (shown && d.G.lock && name !== parts.stallion.label(hh.coat)) { v.tapA(); v.run(1.5); dashResult = sn.caught > c0 ? 'caught' : sn.bolts > b0 ? 'bolted:' + (sn.log.filter((e) => e.ev === 'bolt').pop() || {}).why : 'nothing'; return true; }
          if (shown) return true;
          return false;
        });
      }
      out.B.push({ pi, li, frames, fishRing, firstFish, dashResult });
    }
    // ---------- C ----------
    out.C = {};
    endVisit(); for (const p of g.piles) if (p) g.clear(p);
    // one bunch brings nobody
    const lip = g.lips[1][5];
    place(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); g.set(1); g.drop(P);
    const a0 = sn.arrivals; place(lip.x - lip.dx * 6, -0.4, lip.z - lip.dz * 6); v.run(30);
    out.C.oneBunchVisit = sn.arrivals > a0 || !!sn.visit;
    for (const p of g.piles) if (p) g.clear(p);
    // DROP word: in the patch / 1.5 m out / 3 m out / with no grapes
    const W = g.patches[1];
    const word = () => { d.step(1 / 30); return document.querySelector('#btnB span').textContent; };
    g.set(3); place(W.x, -0.4, W.z); out.C.wordIn = word();
    const e = (dist) => { const a = W.yaw; let k = 0; while (g.inPatch(W.x + Math.cos(a) * k, W.z - Math.sin(a) * k).edge <= 0 && k < 30) k += 0.05; return [W.x + Math.cos(a) * (k + dist), W.z - Math.sin(a) * (k + dist)]; };
    let [x1, z1] = e(1.5); place(x1, -0.4, z1); out.C.word15 = word(); out.C.edge15 = +g.inPatch(x1, z1).edge.toFixed(2);
    let [x3, z3] = e(3.2); place(x3, -0.4, z3); out.C.word32 = word();
    g.set(0); place(W.x, -0.4, W.z); out.C.wordNone = word();
    // the carry cap: at 6, a ripe cluster swum through stays ripe
    const c = g.clusters.find((c) => c.ripe);
    g.set(6); place(c.x, c.y + 0.25, c.z); v.run(1); out.C.capKeepsRipe = c.ripe && g.count === 6;
    // regrowth at 1/60 frames, and with a 0.5 s hitch
    g.set(0); place(c.x, c.y + 0.25, c.z); out.C.picked = !c.ripe && g.count === 1;
    place(c.x + 30, -0.4, c.z + 30);
    let T = 8 / 30 + 1 / 30; // (place's frames after the pick)
    for (; T < 60; T += 1 / 60) d.step(1 / 60);
    d.step(0.5); T += 0.5;
    for (; T < 88.5; T += 1 / 60) d.step(1 / 60);
    out.C.paleAt88 = !c.ripe;
    for (; T < 91; T += 1 / 60) d.step(1 / 60);
    out.C.ripeAt91 = c.ripe;
    // greedy: strip flat B again and again for 6 minutes; every time we come looking, how long until a ripe one?
    const fl = g.clusters.filter((c) => c.flat === 1 && !c.young);
    let waits = [], t = 0;
    while (t < 360) {
      g.set(0);
      let w = 0; while (!fl.some((c) => c.ripe) && w < 120) { v.run(1); w++; t++; }
      waits.push(w);
      for (const c of fl) if (c.ripe) { place(c.x, c.y + 0.25, c.z); if (g.count >= 6) g.set(0); }
      v.run(5); t += 5;
    }
    out.C.greedyWaits = waits; out.C.ripeEverywhere = [0, 1, 2].map((f) => g.ripe(f));
    // ---------- D (the catch and the shake-off) ----------
    endVisit(); for (const p of g.piles) if (p) g.clear(p);
    const lp = pileAt(1, 7);
    out.D.stepBeforeCatch = ch3.s.step;
    graze();
    const hh = sn.visit && sn.visit.h;
    if (hh) {
      out.D.homeBefore = hh.home;
      let ux = g.patches[1].x - hh.pos.x, uz = g.patches[1].z - hh.pos.z; const un = Math.hypot(ux, uz); ux /= un; uz /= un;
      place(hh.pos.x + ux * 7, -1.5, hh.pos.z + uz * 7, Math.atan2(-ux, -uz));
      sn.visit.alarm = 0;
      v.run(20, () => { const vi = sn.visit; if (!vi || vi.state !== 'graze') return true; v.steer(hh.pos); v.mY = 0.5; if (vi.inReach) { v.tapA(); return true; } });
      v.run(0.8);
      out.D.afterJump = ch3.s.step; out.D.toast = document.getElementById('toast')?.textContent || [...document.querySelectorAll('.toast')].map((t) => t.textContent).join('|');
      out.D.taming = !!parts.tame?.busy;
      v.run(40, () => !parts.tame?.busy);   // (nobody leans: it bucks, and you slide off)
      v.run(1);
      out.D.afterShake = ch3.s.step;
      out.D.rehomed = hh.state; out.D.homeAfter = hh.home; out.D.atPatch = 1; out.D.distFromPatch = +Math.hypot(hh.pos.x - g.patches[1].x, hh.pos.z - g.patches[1].z).toFixed(1); out.D.fav = parts.stallion.fav === hh;
    }
    out.log = sn.log.slice(-12);
    return out;
  });
  console.log(JSON.stringify(r.A)); console.log(JSON.stringify(r.B)); console.log(JSON.stringify(r.C)); console.log(JSON.stringify(r.D));
  L.check('D: 1 carried keeps grapes, 2 carried -> catch', r.D.step0 === 'grapes' && r.D.after1 === 'grapes' && r.D.after2 === 'catch', JSON.stringify(r.D));
  for (const a of r.A) L.check(`A patch ${a.pi}: hidden snorkeller bobbing for air (stick in the creep zone) never bolts it`, !a.skip && !a.bolted, JSON.stringify(a));
  for (const a of r.A) L.check(`A patch ${a.pi}: ... and is never noticed (hidden and creeping: "never noticed, right up to touching")`, !a.skip && a.maxA === 0, JSON.stringify(a));
  const fishy = r.B.filter((b) => b.fishRing > 0);
  L.check('B: no fish lock ring competes with the stallion while creeping in to it', fishy.length === 0, `${fishy.length} of ${r.B.length} approaches showed a fish ring: ${JSON.stringify(fishy.map((b) => [b.pi, b.li, b.fishRing, b.firstFish, b.dashResult]))}`);
  L.check('C: one bunch brings no stallion in 30 s', !r.C.oneBunchVisit);
  L.check('C: DROP in the patch and 1.5 m out; BUBBLE 3.2 m out and with no grapes', r.C.wordIn === 'DROP' && r.C.word15 === 'DROP' && r.C.word32 !== 'DROP' && r.C.wordNone !== 'DROP', JSON.stringify(r.C));
  L.check('C: at the carry cap a ripe cluster is not taken', r.C.capKeepsRipe);
  L.check('C: picked -> pale at 88.5 s (frames of 1/60 and a 0.5 s hitch), ripe by 91 s', r.C.picked && r.C.paleAt88 && r.C.ripeAt91, JSON.stringify(r.C));
  L.check('C: stripping a flat again and again for 6 min: ripe grapes are always back within 91 s', r.C.greedyWaits.every((w) => w <= 91), JSON.stringify(r.C.greedyWaits));
  L.check('D: a landed jump -> tame (it bucks), a toast naming the coat; doing nothing you slide off -> catch; it goes to another band (home != patch 1) and is the favourite', r.D.afterJump === 'tame' && r.D.taming && /tide stallion/.test(r.D.toast) && r.D.afterShake === 'catch' && r.D.homeAfter !== 1 && r.D.fav, JSON.stringify(r.D));
  L.summary(h);
};
