// part 7b copy of part5/fix1/nearmiss.js: the bubble line now reads "Your bubbles made it jump." (not "Bubbles! The ring made it jump.")
// fix1: the near miss, the spook lines, the ghost and the sounds.
//  1. Hidden and still in thick weed just out of reach (bodyDist 4.05 to 4.9 m, no ring), DASH aimed at its body: no
//     bolt, no "Too fast!": the dash carries you into reach and it is the jump, or the stallion only looks up.
//  2. The same spot, DASH aimed well away: a miss within 8 m: it bolts ('dash'), and the line is "Splash!", not "Too fast!".
//  3. A bubble ring near it: it bolts ('ring'), "Bubbles!". 4. Swimming at it in the open: it bolts ('seen'), "Too fast!".
//  5. The ghost: built at the title (in the scene, hidden), on (> 0.9) while it grazes and you hide within 18 m, gone when
//     it bolts. 6. Sounds through audio.synth: rustles creeping through the weed, crackles going fast in it, a snort.
const L = require('../part5/verify1/vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const rows = [];
  for (const how of ['near', 'away', 'ring', 'seen']) for (const pi of [0, 1, 2]) {
    await L.gotoWV(page, h, L.seedV('catch', { grapes: 3, talked: ['hello', 'hattie', 'dusty', 'tip-creep'] }));
    const atTitle = await page.evaluate(() => { const g = window.__dive.scene.getObjectByName('ch3-stallion-ghost'); return g ? { there: true, visible: g.visible } : { there: false }; });
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate(([how, pi]) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V, C = B.C;
      B.seedRand(7 + pi); B.parts.stallion.reroll(300 + pi);
      const snd = { rustle: 0, crackle: 0, snort: 0 }, syn = C.audio.synth, n0 = syn.noise;
      syn.noise = (o) => { if (o.dur === 0.28) snd.rustle++; else if (o.dur === 0.045) snd.crackle++; else if (o.dur === 0.2) snd.snort++; return n0(o); };
      const Wp = g.patches[pi];
      for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
      for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.3); }
      const pile = g.piles[pi]; if (!pile) return { how, pi, err: 'no pile' };
      // creep about in the weed a little first (rustles), then hold still at the hide while it comes
      let H = null, best = -1;
      for (let a = 0; a < 36; a++) { const x = pile.x + Math.cos(a / 36 * 6.283) * 7, z = pile.z + Math.sin(a / 36 * 6.283) * 7, dd = w.weedDensity(x, z); if (dd > best) { best = dd; H = new V(x, -0.35, z); } }
      B.go(H, 1, 3, 1.2, 0.4);   // (a quick swim first: through the weed with grapes down, that crackles)
      B.go(H, 0.5, 0.5, 12, 0.4);
      let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.copy(H); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
      if (!(sn.visit && sn.visit.state === 'graze')) return { how, pi, err: 'no graze' };
      const v = sn.visit, hb = v.h, b0 = sn.bolts, c0 = sn.caught;
      for (let i = 0; i < 45; i++) { P.pos.copy(H); P.vel.set(0, 0, 0); P.air = 30; B.face(hb.pos, 0.3); B.tick(); }
      const ghostHidden = sn.look(P).ghost, hidD = +sn.bodyDist(hb, P.pos).toFixed(2);
      const out = { how, pi, ghostHidden, hidD, hidden: sn.isHidden(P) };
      const toastsBefore = document.getElementById('toasts').textContent;
      if (how === 'near' || how === 'away') {
        let S = null;
        for (let rr = 4; rr <= 7.5 && !S; rr += 0.25) for (let k = 0; k < 72; k++) { const ang = k / 72 * 6.283, x = hb.pos.x + Math.sin(ang) * rr, z = hb.pos.z + Math.cos(ang) * rr; if (w.weedDensity(x, z) >= 0.6) { const p = new V(x, -0.35, z); const bd = sn.bodyDist(hb, p); if (bd > 4.1 && bd < 4.9) { S = p; break; } } }
        if (!S) return { ...out, err: 'no spot 4.1 to 4.9 m' };
        for (let i = 0; i < 20; i++) { P.pos.copy(S); P.vel.set(0, 0, 0); B.face(hb.pos, 1); if (how === 'away') P.yaw += 1.6; B.tick(); }
        out.from = +sn.bodyDist(hb, P.pos).toFixed(2); out.ringBefore = !!v.inReach; out.alarm0 = +sn.alarm.toFixed(2);
        B.tap('a'); B.idle(1.2);
      } else if (how === 'ring') {
        const S = new V(hb.pos.x + pile.dx * 5, hb.pos.y + 0.5, hb.pos.z + pile.dz * 5);
        for (let i = 0; i < 3; i++) { P.pos.copy(S); P.vel.set(0, 0, 0); B.face(hb.pos, 1); B.tick(); }
        g.set(0); B.tap('b'); B.idle(1.5);
      } else {
        const S = new V(hb.pos.x + pile.dx * 14, hb.pos.y, hb.pos.z + pile.dz * 14); P.pos.copy(S);
        B.go(hb.pos, 1, 1, 6, 1, () => sn.bolts > b0);
        B.idle(0.6);
      }
      const after = document.getElementById('toasts').textContent.slice(toastsBefore.length > 0 ? 0 : 0);
      const bolt = sn.log.filter((e) => e.ev === 'bolt').pop();
      out.bolted = sn.bolts > b0; out.why = bolt ? bolt.why : null; out.caught = sn.caught > c0;
      out.near = sn.log.filter((e) => e.ev === 'lunge' || e.ev === 'near').map((e) => e.ev + '@' + e.d);
      out.tooFast = /Too fast/.test(after); out.splash = /Splash!/.test(after); out.bubbles = /Your bubbles made it jump/.test(after) && !/ring made it/.test(after);
      out.alarm1 = +sn.alarm.toFixed(2);
      B.idle(2.5); out.ghostAfter = sn.look(P) ? sn.look(P).ghost : 0;
      out.snd = snd;
      return out;
    }, [how, pi]);
    r.atTitle = atTitle;
    console.log(JSON.stringify(r)); rows.push(r);
    const tag = `${how} patch ${'ABC'[pi]}`;
    if (r.err) { L.check(`${tag}: set up`, false, JSON.stringify(r)); continue; }
    L.check(`${tag}: the ghost is built at the title, hidden`, r.atTitle.there && !r.atTitle.visible, JSON.stringify(r.atTitle));
    L.check(`${tag}: hidden ${r.hidD} m from it while it grazes: the ghost is on (${r.ghostHidden})`, r.hidden && r.ghostHidden > 0.9);
    if (how === 'near') L.check(`${tag}: DASH aimed at it from ${r.from} m (no ring): no bolt, no "Too fast!" (${r.caught ? 'the dash carried in: caught' : 'it looked up: alarm ' + r.alarm1})`, !r.ringBefore && !r.bolted && !r.tooFast && !r.splash, JSON.stringify(r));
    if (how === 'away') L.check(`${tag}: DASH aimed away from ${r.from} m: it bolts ('${r.why}'), "Splash!", not "Too fast!"`, r.bolted && r.why === 'dash' && r.splash && !r.tooFast, JSON.stringify(r));
    if (how === 'ring') L.check(`${tag}: a bubble ring: it bolts ('${r.why}'), "Your bubbles made it jump.", not "Too fast!"`, r.bolted && r.why === 'ring' && r.bubbles && !r.tooFast, JSON.stringify(r));
    if (how === 'seen') L.check(`${tag}: full speed in the open: it bolts ('${r.why}'), "Too fast!", a snort (${r.snd.snort})`, r.bolted && r.why === 'seen' && r.tooFast && r.snd.snort >= 1, JSON.stringify(r));
    if (how !== 'near') L.check(`${tag}: after the bolt the ghost is gone (${r.ghostAfter})`, r.ghostAfter < 0.1);
    L.check(`${tag}: creeping through the weed rustles (${r.snd.rustle})`, r.snd.rustle >= 1);   // (A and C: the quick swim leaves a short creep, one rustle)
  }
  L.check('swimming fast through the weed with grapes down crackles (somewhere)', rows.some((r) => r.snd && r.snd.crackle >= 4), JSON.stringify(rows.map((r) => r.snd)));
  L.summary(h);
};
