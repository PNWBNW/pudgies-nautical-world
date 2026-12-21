// verify2: "a careful player catches one in under 3 minutes ... on the snorkel without an air warning", played the way a
// child would: from the spawn, on the snorkel, thumbs only (left stick forward, right stick to turn and tilt: no yaw
// writes, no teleports), seeing only what is on screen (ripe clusters, the weed patch, the BUBBLE word, the stallion,
// the lock ring). Goes to a flat, picks 3, swims at the weed until BUBBLE reads DROP, taps it 3 times, backs into the
// weed, waits for the stallion, creeps straight at it with a sloppy thumb (35 to 80%), and taps DASH when the ring shows.
// Breathes when the air gets low (dives from the surface for each cluster). A bolt is not a failure if it is still
// caught within 180 s. The air warning is the game's own (audio.lowAir calls).
// PATCH=0|1|2 (default 1), SEEDS=n (default 10)
const L = require('./vlib.js');
const PATCH = +(process.env.PATCH ?? 1), N = +(process.env.SEEDS || 10);
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const rows = [];
  for (let seed = +(process.env.FROM || 1); seed <= N; seed++) {
    await L.gotoWV(page, h, L.seed('grapes'));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate(([seed, PATCH]) => {
      const d = window.__dive, P = d.P, v = window.__v, V = v.V, parts = window.__ch3.parts, g = parts.grapes, sn = parts.sneak, C = window.__ch3.C;
      let s = (seed * 2654435761) >>> 0; C.rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      parts.stallion.reroll(seed * 104729);
      let rs = seed * 9973; const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
      const out = { seed, ph: [], bolts: 0 };
      const mark = (n) => out.ph.push(`${n}@${v.t.toFixed(0)}`);
      const surfY = () => d.world.surfaceAt(P.pos);
      const atTop = () => { const sy = surfY(); return sy !== null && sy - P.pos.y < d.TUNE.SURFACE_BAND; };
      const breathe = () => { // up to the top, then wait for a full breath
        v.swimTo(new V(P.pos.x + Math.sin(P.yaw) * 2, -0.2, P.pos.z + Math.cos(P.yaw) * 2), 1, 0.6, 12, () => atTop());
        v.run(8, () => P.air >= 28);
      };
      const lowAir = () => !atTop() && P.air < 12;
      const nlog = []; const t0 = v.tick; v.tick = (dt) => { t0(dt); const vi = sn.visit; if (vi && vi.noticed && (!nlog.length || nlog[nlog.length - 1].n !== vi.noticed || v.t - nlog[nlog.length - 1].t > 1)) nlog.push({ n: vi.noticed, t: +v.t.toFixed(1), st: vi.state, d: +(vi.d || 0).toFixed(1), hid: sn.isHidden(P), wd: +g.weedDensity(P.pos.x, P.pos.z).toFixed(2), sp: +P.vel.length().toFixed(2), al: +vi.alarm.toFixed(2) }); };
      out.nlog = nlog;
      const flat = g.clusters.filter((c) => c.flat === PATCH);
      const fc = { x: flat.reduce((a, c) => a + c.x, 0) / flat.length, z: flat.reduce((a, c) => a + c.z, 0) / flat.length };
      mark('start');
      v.swimTo(new V(fc.x, -0.3, fc.z), 1, 6, 120);
      mark('flat');
      let guard = 0;
      while (g.count < 3 && v.t < 170 && guard++ < 10) {
        const ripe = flat.filter((c) => c.ripe).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
        if (!ripe.length) break;
        const c = ripe[0], n0 = g.count;
        if (P.air < 25) breathe();
        v.swimTo(new V(c.x, -0.3, c.z), 1, 2.5, 25);           // over it, at the top
        v.swimTo(new V(c.x, c.y + 0.3, c.z), 0.9, 0.3, 12, () => g.count > n0 || lowAir());   // down to it
        (out.pk ||= []).push([g.clusters.indexOf(c), +c.y.toFixed(1), g.count > n0, +v.t.toFixed(0), +P.pos.y.toFixed(1), +Math.hypot(P.pos.x - c.x, P.pos.z - c.z).toFixed(1)]);
        breathe();
      }
      out.picked = g.count; mark('picked');
      // the weed: swim at the patch's middle until BUBBLE reads DROP
      const W = g.patches[PATCH], btn = () => document.querySelector('#btnB span')?.textContent;
      v.swimTo(new V(W.x, -0.3, W.z), 1, 1, 60, () => btn() === 'DROP');
      out.word = btn(); mark('drop word');
      for (let k = 0; k < 3; k++) { v.tapB(); v.run(0.45); }
      const pile = g.piles[PATCH]; out.pile = pile ? pile.n : 0; mark('dropped');
      if (!pile) return out;
      // back into the weed, toward the patch's middle, 4 to 9 m from the pile, at the top (breathing)
      const back = 4 + rnd() * 5, ux = W.x - pile.x, uz = W.z - pile.z, un = Math.hypot(ux, uz);
      const H = new V(pile.x + ux / un * back, -0.35, pile.z + uz / un * back);
      v.swimTo(H, 0.6, 0.8, 25);
      mark('hiding');
      const thr = 0.35 + rnd() * 0.45; out.thr = +thr.toFixed(2);
      let maxAlarm = 0, caught = false, tries = 0, hiddenRing = null;
      while (v.t < 180 && !caught && tries < 6) {
        tries++;
        // wait (facing the pile) until it is grazing
        v.run(60, () => { v.steer(new V(pile.x, P.pos.y, pile.z), 1.5); v.mY = 0; if (lowAir()) breathe(); return sn.visit && sn.visit.state === 'graze' || v.t > 180; });
        if (!(sn.visit && sn.visit.state === 'graze')) continue;
        mark('grazing');
        const b0 = sn.bolts;
        // creep straight at it; DASH the moment the ring shows
        v.run(40, () => {
          const vi = sn.visit; if (!vi || vi.state !== 'graze') return true;
          if (lowAir()) { breathe(); return false; }
          v.steer(vi.h.pos); v.mY = thr;
          maxAlarm = Math.max(maxAlarm, sn.alarm);
          if (v.lockShown()) { (out.rings ||= []).push({ name: document.getElementById('lockname').textContent, inReach: !!vi.inReach, d: +sn.bodyDist(vi.h, P.pos).toFixed(2), fish: !!d.G.lock, t: +v.t.toFixed(1), sp: +P.vel.length().toFixed(2) }); if (hiddenRing === null) hiddenRing = sn.isHidden(P); v.tapA(); v.mY = 0; return true; }
          return v.t > 180;
        });
        v.run(1.2);
        if (sn.caught > 0) { caught = true; break; }
        if (sn.bolts > b0) { out.bolts++; mark('bolted'); v.swimTo(H, 0.6, 0.8, 25); }
      }
      mark('end');
      Object.assign(out, { caught, t: +(sn.last ? sn.last.t - (window.__v0 || 0) : v.t).toFixed(1), tBot: +v.t.toFixed(1), coat: sn.last && sn.last.coat, offBalance: sn.last && sn.last.offBalance, maxAlarm: +maxAlarm.toFixed(2), hiddenRing,
        lowAir: v.lowAir, floats: v.floats, minAir: +v.minAir.toFixed(1), outfit: P.outfit, step: window.__ch3.ch3.s.step, log: sn.log.map((e) => e.ev + (e.why ? ":" + e.why : "") + (e.d !== undefined ? ":" + e.d : "")).join(",") });
      return out;
    }, [seed, PATCH]);
    console.log(JSON.stringify(r));
    if (seed === 1) await page.screenshot({ path: __dirname + `/shots/human-p${PATCH}${mobile ? '-m' : ''}.png` });
    rows.push(r);
  }
  for (const r of rows) {
    L.check(`patch ${PATCH} seed ${r.seed}: picked 3 and DROP read on BUBBLE, pile of 3`, r.picked === 3 && r.word === 'DROP' && r.pile === 3, JSON.stringify({ picked: r.picked, word: r.word, pile: r.pile }));
    L.check(`patch ${PATCH} seed ${r.seed}: caught in under 180 s (bot clock ${r.tBot})`, r.caught && r.tBot < 180, `${r.ph.join(' ')} bolts ${r.bolts} thr ${r.thr} maxAlarm ${r.maxAlarm} ringHidden ${r.hiddenRing} ${r.log}`);
    L.check(`patch ${PATCH} seed ${r.seed}: snorkel, no air warning, no floating up`, r.outfit === 'snorkel' && r.lowAir === 0 && r.floats === 0, `lowAir ${r.lowAir} minAir ${r.minAir}`);
  }
  L.summary(h);
};
