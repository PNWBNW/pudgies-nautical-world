// verify3: "first-time testers tame within three tries". A cohort of simulated first-timers (our own model, not the
// builder's bot): each watches the tell, reacts after a human delay, leans with an imperfect thumb (magnitude, cross-axis
// wobble), sometimes leans the WRONG way (with the curl: the classic first-timer mistake), sometimes not at all, holds the
// thumb a random while and lets go. Tries: a slide-off is a try; the stallion comes back (the bot re-catches it) with the
// trust the game kept. Profiles: FIRST (the exit criterion: everyone must tame within 3 tries), STRUGGLER (reported,
// with its own softer bar), and SLOWPOKE (react late, 0.55-1.0 s). Also: never-lean and always-wrong must NOT tame.
const L = require('./vlib.js');
const N = +(process.env.N || 20);
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed5('catch', { grapes: 2 }));
  const res = await page.evaluate(([N]) => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, parts = c3.parts, C = c3.C, st = d.input.state;
    const tame = parts.tame, S = parts.stallion, V = B.V;
    const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
    const MIRROR = { left: [-1, 0], right: [1, 0], breach: [0, -1], dive: [0, 1] };   // leaning WITH the tell
    let lx = 0, ly = 0; const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = ly; st.moveX = 0; st.moveY = 0; st.lookDX = 0; st.lookDY = 0; if (lx || ly) st.lookIdle = 0; };
    const PROF = {
      FIRST: { r: [0.3, 0.75], ok: 0.7, wrong: 0.15, hold: [0.25, 0.9], mag: [0.55, 1] },
      STRUGGLER: { r: [0.35, 0.85], ok: 0.6, wrong: 0.2, hold: [0.25, 1.0], mag: [0.5, 1] },
      SLOWPOKE: { r: [0.55, 1.0], ok: 0.75, wrong: 0.1, hold: [0.3, 1.0], mag: [0.6, 1] },
      NOTHING: { r: [0, 0], ok: 0, wrong: 0, hold: [0, 0], mag: [0, 0] },
      ALWAYSWRONG: { r: [0.3, 0.6], ok: 0, wrong: 1, hold: [0.3, 0.6], mag: [1, 1] },
      MASH: { mash: true, r: [0, 0], ok: 0, wrong: 0, hold: [0, 0], mag: [1, 1] },
    };
    function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    const W = C.L.weeds[0];
    function catchIt(h, rnd) {   // the bot gets on its back again (part 5 is verified elsewhere): a landed jump at the weed
      S.claim(h, 'tame');
      h.pos.set(W.x + 2, -1.6, W.z); h.yaw = rnd() * 6.28; h.pitch = 0;
      for (let k = 0; k < 4; k++) { P.pos.set(h.pos.x, h.pos.y + 1.2, h.pos.z); P.vel.set(0, 0, 0); P.yaw = 0.4; B.tick(); }
      c3.ch3.setStep('tame');
      return tame.start(h, { offBalance: rnd() < 0.3 });
    }
    function tester(profName, seed) {
      const pr = PROF[profName], rnd = rng(seed * 7919 + 13);
      let cs = seed * 2654435761 >>> 0; C.rand = () => { cs = (cs + 0x6D2B79F5) >>> 0; let t = cs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      c3.ch3.patch({ trust: 0 });
      parts.grapes.add?.(Math.max(0, 2 - parts.grapes.count));
      const h = S.wild[seed % S.wild.length];
      let tries = 0, tamedTry = null, tTry = 0, perTry = [], fed = 0, goods = 0, judged = 0, maxUnder = 0, lastSt = null, plan = null, at = 0;
      while (tries < 6 && tamedTry === null) {
        tries++; catchIt(h, rnd); tTry = 0;
        while (tame.busy && tTry < 150) {
          const ph = tame.state;
          if (ph === 'tamed' || ph === 'naming') { tamedTry = tries; break; }
          if (ph !== lastSt) {
            if (ph === 'tell') {
              at = B.t; const bk = tame.buck, u = rnd();
              const dir = u < pr.ok ? LEAN[bk] : u < pr.ok + pr.wrong ? MIRROR[bk] : null;
              const m = pr.mag[0] + rnd() * (pr.mag[1] - pr.mag[0]), wob = (rnd() - 0.5) * 0.5;
              plan = dir && { x: dir[0] * m + (dir[0] ? 0 : wob), y: dir[1] * m + (dir[1] ? 0 : wob), a: pr.r[0] + rnd() * (pr.r[1] - pr.r[0]), hold: pr.hold[0] + rnd() * (pr.hold[1] - pr.hold[0]) };
            }
            if (ph === 'breather' && parts.grapes.count > 0 && rnd() < 0.5) { B.wait(0.5); const t0 = tame.trust; B.press('b'); if (tame.trust > t0) fed++; }
            lastSt = ph;
          }
          const e = B.t - at;
          if (pr.mash) { if (Math.round(B.t * 30) % 4 === 0) { const k = Math.floor(rnd() * 4); lx = [1, -1, 0, 0][k]; ly = [0, 0, 1, -1][k]; } }
          else if (plan && e >= plan.a && e < plan.a + plan.hold) { lx = Math.max(-1, Math.min(1, plan.x)); ly = Math.max(-1, Math.min(1, plan.y)); } else { lx = 0; ly = 0; }
          B.tick(); tTry += 1 / 30;
        }
        lx = ly = 0;
        const inf = tame.info; if (inf) maxUnder = Math.max(maxUnder, inf.maxUnder);
        perTry.push(+tTry.toFixed(1));
        if (tamedTry === null) { if (tame.busy) tame.slideOff(); B.wait(1); }
      }
      for (const l of tame.log) if (l.ev === 'judge') { judged++; if (l.good) goods++; }
      tame.log.length = 0;
      if (tame.busy) { tame.slideOff(); B.wait(0.5); }
      if (C.parts.story.open) C.parts.story.hide();
      return { prof: profName, seed, tamedTry, tries, perTry, fed, acc: judged ? +(goods / judged).toFixed(2) : 0, maxUnder: +maxUnder.toFixed(2) };
    }
    const out = { FIRST: [], STRUGGLER: [], SLOWPOKE: [], NOTHING: [], ALWAYSWRONG: [], MASH: [] };
    for (let i = 1; i <= 10; i++) out.MASH.push(tester('MASH', 500 + i));
    for (let i = 1; i <= N; i++) out.FIRST.push(tester('FIRST', i));
    for (let i = 1; i <= N; i++) out.STRUGGLER.push(tester('STRUGGLER', 100 + i));
    for (let i = 1; i <= 10; i++) out.SLOWPOKE.push(tester('SLOWPOKE', 200 + i));
    for (let i = 1; i <= 3; i++) out.NOTHING.push(tester('NOTHING', 300 + i));
    for (let i = 1; i <= 3; i++) out.ALWAYSWRONG.push(tester('ALWAYSWRONG', 400 + i));
    d.input.poll = poll0;
    out.air = { minAir: +B.minAir.toFixed(1), warn: B.warn, floats: B.floats };
    return out;
  }, [N]);
  const sum = (arr) => {
    const w3 = arr.filter((r) => r.tamedTry !== null && r.tamedTry <= 3).length, first = arr.filter((r) => r.tamedTry === 1);
    const t1 = first.map((r) => r.perTry[0]).sort((a, b) => a - b);
    return { n: arr.length, within3: w3, firstTry: first.length, never: arr.filter((r) => r.tamedTry === null).length, firstTryTimes: t1.length ? `${t1[0]}..${t1[t1.length - 1]} med ${t1[Math.floor(t1.length / 2)]}` : '-', triesHist: arr.map((r) => r.tamedTry ?? 'x').join(''), acc: arr.map((r) => r.acc).join(' '), maxUnder: Math.max(...arr.map((r) => r.maxUnder)) };
  };
  for (const k of ['FIRST', 'STRUGGLER', 'SLOWPOKE', 'NOTHING', 'ALWAYSWRONG', 'MASH']) console.log(k, JSON.stringify(sum(res[k])));
  const F = sum(res.FIRST), S2 = sum(res.STRUGGLER), SP = sum(res.SLOWPOKE);
  L.check(`first-timers (react 0.3-0.75 s, 70% right, 15% wrong way, 15% nothing): all ${F.n} tame within 3 tries`, F.within3 === F.n, JSON.stringify(F));
  L.check('first-timers: most tame on the first try (>= 50%)', F.firstTry >= F.n / 2, `${F.firstTry}/${F.n}`);
  L.check('first-timers: a first-try tame takes about 15-45 s (doc "about 25 to 35 s"; median <= 40)', (() => { const t = res.FIRST.filter((r) => r.tamedTry === 1).map((r) => r.perTry[0]).sort((a, b) => a - b); return t.length && t[Math.floor(t.length / 2)] <= 40 && t[0] >= 15; })(), F.firstTryTimes);
  L.check(`strugglers (60% right, 20% wrong way): >= 85% within 3 tries`, S2.within3 >= Math.ceil(S2.n * 0.85), JSON.stringify(S2));
  L.check('slowpokes (react 0.55-1.0 s, 75% right): >= 80% within 3 tries', SP.within3 >= Math.ceil(SP.n * 0.8), JSON.stringify(SP));
  L.check('never leaning never tames (6 tries)', res.NOTHING.every((r) => r.tamedTry === null), JSON.stringify(sum(res.NOTHING)));
  L.check('always leaning the wrong way never tames', res.ALWAYSWRONG.every((r) => r.tamedTry === null), JSON.stringify(sum(res.ALWAYSWRONG)));
  L.check('mashing every way (a lean every 0.13 s) rarely tames: <= 2/10 within 3 tries', sum(res.MASH).within3 <= 2, JSON.stringify(sum(res.MASH)));
  L.check('a dive buck keeps the head under < 2 s', Math.max(F.maxUnder, S2.maxUnder) < 2, `${F.maxUnder} ${S2.maxUnder}`);
  L.check('snorkel: no air warning across the whole cohort', !res.air.warn && res.air.floats === 0, JSON.stringify(res.air));
  L.summary(h);
};
