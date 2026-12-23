// Exit: "a careful player catches one in under 3 minutes ... done on the snorkel without an air warning".
// My own bot, from the spawn, on the snorkel, thumbs only (stick + view + BUBBLE + DASH through input.state): each run
// uses a different flat and patch (A, B, C in turn), swims along the top, dives for 3 ripe clusters (back up to breathe
// between), DROPs 3 at the patch from the side it arrives on, swims to a hiding place in thick weed 5 to 7 m from the
// pile, waits at the top breathing, then creeps toward the stallion through thick weed only (stick 0.5), sidestepping
// thin weed, until the lock ring is on it, and DASHes. Checks: on its back < 180 s, no air warning, never floated up,
// the lock ring showed with the coat's name, the catch toast, the step 'tame' then back to 'catch' (no tame part yet).
const L = require('./vlib.js');
const RUNS = +(process.env.RUNS || 6);
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const res = [];
  for (let run = +(process.env.FROM||0); run < RUNS; run++) {
    const pi = run % 3;
    await L.gotoWV(page, h, L.seedV('grapes'));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate(([pi, run]) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V, C = B.C;
      B.seedRand(100 + run); B.parts.stallion.reroll(5000 + run * 13);
      const out = { pi, run, ph: [] };
      const mark = (n) => out.ph.push(n + '@' + B.t.toFixed(0) + 's/air' + P.air.toFixed(0));
      const breathe = () => { B.go(new V(P.pos.x, -0.3, P.pos.z), 1, 0.5, 8, 0.6); B.idle(1.5); };
      const flat = g.clusters.filter((c) => c.flat === pi);
      const fc = { x: flat.reduce((a, c) => a + c.x, 0) / flat.length, z: flat.reduce((a, c) => a + c.z, 0) / flat.length };
      B.go(new V(fc.x, -0.35, fc.z), 1, 4, 120, 0.25); mark('flat');
      const toasts = [];
      for (let k = 0; k < 3; k++) {
        const ripe = flat.filter((c) => c.ripe).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
        if (!ripe.length) break;
        const c = ripe[0], before = g.count;
        B.go(new V(c.x, -0.35, c.z), 0.8, 1.2, 20, 0.35);
        B.on = true; B.my = 0.7; let T = 0;
        while (g.count === before && T < 10) { B.face(new V(c.x, c.y + 0.3, c.z), 0.3); B.tick(); T += 1 / 30; }
        B.on = false;
        const tt = document.getElementById('toasts'); if (tt) toasts.push(tt.textContent.slice(-40));
        breathe();
      }
      out.picked = g.count; out.pip = document.getElementById('ch3-pips')?.textContent; out.pipHidden = document.getElementById('ch3-pips')?.classList.contains('hidden');
      out.step1 = window.__ch3.ch3.s.step; out.toast = toasts.join('|'); mark('picked');
      const W = g.patches[pi];
      let dx = P.pos.x - W.x, dz = P.pos.z - W.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
      // into the patch from our side, to just inside its edge
      let e = 0; while (w.weedDensity(W.x + dx * e, W.z + dz * e) >= 0.3 && e < 15) e += 0.25;
      B.go(new V(W.x + dx * (e - 0.5), -0.35, W.z + dz * (e - 0.5)), 1, 1, 60, 0.3); mark('patch');
      out.word = C.act.word; out.btn = document.querySelector('#btnB span').textContent;
      for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.4); }
      const pile = g.piles[pi]; out.pile = pile ? pile.n : 0; out.left = g.count;
      // hide 5 to 7 m from the pile, in the thickest weed on the inside
      let H = null, best = -1;
      for (let a = 0; a < 36; a++) for (let rr = 5; rr <= 7; rr += 0.5) {
        const x = pile.x + Math.cos(a / 36 * 6.283) * rr, z = pile.z + Math.sin(a / 36 * 6.283) * rr, dd = w.weedDensity(x, z);
        if (dd > best) { best = dd; H = new V(x, -0.35, z); }
      }
      // get there slowly (creep zone: stick 0.5), along the top
      B.go(H, 0.5, 0.5, 30, 0.4); mark('hidden'); out.hideD = +best.toFixed(2);
      let T = 0;
      while (!(sn.visit && sn.visit.state === 'graze') && T < 40) { B.idle(1 / 30); T += 1 / 30; }
      mark('grazes'); out.coat = sn.visit && sn.visit.h.coat;
      // creep toward its body through thick weed only
      let maxA = 0, maxV = 0, ringSeen = false, ringName = ''; T = 0;
      B.on = true;
      while (sn.visit && sn.visit.state === 'graze' && !sn.visit.inReach && T < 40) {
        const hp = sn.visit.h.pos, lp = sn.visit.h.s.mouthAnchor.getWorldPosition(new V());
        const tgt = new V((hp.x + lp.x) / 2, Math.max(-0.35, Math.min(-0.35, hp.y)), (hp.z + lp.z) / 2);
        const base = Math.atan2(tgt.x - P.pos.x, tgt.z - P.pos.z);
        let go = null;
        for (const off of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3]) { const a = base + off; if (w.weedDensity(P.pos.x + Math.sin(a) * 0.8, P.pos.z + Math.cos(a) * 0.8) >= 0.55) { go = a; break; } }
        if (go === null) {   // no thick weed nearer at the top: go down through the weed, toward it
          const tg2 = new V(tgt.x, hp.y, tgt.z);
          const a = Math.atan2(tg2.x - P.pos.x, tg2.z - P.pos.z);
          if (w.weedDensity(P.pos.x + Math.sin(a) * 0.5, P.pos.z + Math.cos(a) * 0.5) >= 0.5) { B.face(tg2, 0.3); B.my = 0.5; } else B.my = 0;
          if (B.my === 0) { out.stuck = true; break; }
        } else { P.yaw += Math.atan2(Math.sin(go - P.yaw), Math.cos(go - P.yaw)) * 0.3; P.pitch *= 0.7; B.my = 0.5; }
        B.tick(); T += 1 / 30;
        maxA = Math.max(maxA, sn.alarm); maxV = Math.max(maxV, P.vel.length());
      }
      B.on = false; B.my = 0;
      B.tick();
      const lk = document.getElementById('lock'); ringSeen = lk && !lk.classList.contains('hidden'); ringName = document.getElementById('lockname').textContent;
      out.inReach = !!(sn.visit && sn.visit.inReach); out.preD = sn.visit && +sn.bodyDist(sn.visit.h, P.pos).toFixed(2); out.preV = +P.vel.length().toFixed(2); out.glance = sn.visit && sn.visit.glanceT; out.maxAlarm = +maxA.toFixed(2); out.creepV = +maxV.toFixed(2); out.ring = ringSeen; out.ringName = ringName;
      out.label = sn.visit && B.parts.stallion.label(sn.visit.h.coat);
      mark('reach');
      const c0 = sn.caught;
      B.tap('a'); B.idle(0.7);
      out.caught = sn.caught > c0; out.step2 = window.__ch3.ch3.s.step; out.catchToast = document.getElementById('toasts').textContent.slice(-60);
      out.riding = sn.riding; out.snlog = JSON.stringify(sn.log.slice(-6)); out.dist = sn.bodyDist(sn.visit ? sn.visit.h : B.parts.stallion.wild[0], P.pos); out.v = P.vel.length();
      mark('on back');
      out.t = +B.t.toFixed(1);
      B.idle(3);
      out.step3 = window.__ch3.ch3.s.step; out.afterRiding = sn.riding;
      out.minAir = +B.minAir.toFixed(1); out.warn = B.warn; out.floats = B.floats; out.outfit = P.outfit;
      return out;
    }, [pi, run]);
    console.log(JSON.stringify(r));
    if (run < 3) await page.screenshot({ path: `${__dirname}/shots/careful-${run}${mobile ? '-m' : ''}.png` });
    res.push(r);
  }
  for (const r of res) {
    const tag = `run ${r.run} patch ${'ABC'[r.pi]}`;
    L.check(`${tag}: picked 3 (pip shows 3), step grapes -> catch`, r.picked === 3 && /3/.test(r.pip || '') && !r.pipHidden && r.step1 === 'catch', `${r.picked} pip "${r.pip}" ${r.step1} toasts ${r.toast}`);
    L.check(`${tag}: BUBBLE read DROP; 3 dropped`, r.word === 'DROP' && r.btn === 'DROP' && r.pile === 3 && r.left === 0, `${r.word}/${r.btn} pile ${r.pile}`);
    L.check(`${tag}: crept to reach unnoticed, lock ring with the coat's name`, r.inReach && r.maxAlarm === 0 && r.ring && r.ringName === r.label, `alarm ${r.maxAlarm} v ${r.creepV} ring ${r.ring} "${r.ringName}" stuck ${!!r.stuck}`);
    L.check(`${tag}: caught (${r.coat}) in ${r.t} s < 180`, r.caught && r.t < 180 && r.step2 === 'tame' && /On its back/.test(r.catchToast), `${r.ph.join(' ')} | ${r.catchToast}`);
    L.check(`${tag}: no tame part: shaken off kindly, step back to catch`, r.step3 === 'catch' && !r.afterRiding);
    L.check(`${tag}: snorkel, no air warning, never floated up`, r.outfit === 'snorkel' && !r.warn && r.floats === 0, `minAir ${r.minAir}`);
  }
  L.summary(h);
};
