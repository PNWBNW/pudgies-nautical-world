// (a mended copy: suite/README.md says why)  Exit criterion: "first-time testers tame within three tries". A bot that plays imperfectly (leans the right way 80% of
// the time, 0.25 s after each tell starts; the other 20% it leans the wrong way) tames within 3 tries on 20 seeds; a bot
// that does nothing slides off, half the trust is kept, and the stallion waits at another patch. Tells are on the model,
// at least 0.6 s, never the same buck twice running, mostly twists. FEED in a breather adds 10%. Three bursts tame in
// 25 to 35 s. A dive buck is under for 2 s at most; the air never warns. The camera is fixed (your heading never changes).
// Also: the lean on keys (A/D, W/S, the arrows) and the right thumb both count.
// node harness.js ch3c/part6/tame-bot.js [--mobile]   (SEEDS=n)
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part6/lib.js');
const N = +(process.env.SEEDS || 20);
function inPage([seed, mode]) {
  const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, tame = p.tame;
  let s = seed * 2654435761 >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  C.rand = rnd; p.stallion.reroll?.(seed * 7919);
  let s2 = (seed * 977 + 13) >>> 0; const brnd = () => { s2 = (s2 * 1103515245 + 12345) >>> 0; return s2 / 4294967296; };
  const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
  // the bot's thumb: the right stick (lookX/lookY) or keys (moveX/moveY)
  let lx = 0, ly = 0;
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); st.lookX = 0; st.lookY = 0; st.moveX = 0; st.moveY = 0; st.lookDX = 0; st.lookDY = 0; if (mode === 'keys') { st.moveX = lx; st.moveY = ly; } else { st.lookX = lx; st.lookY = ly; } };
  const out = { seed, tries: 0, tamed: false, tTame: null, tells: [], bucks: [], same: 0, maxUnder: 0, warn: false, yawMoved: 0, camMoved: 0, slides: 0, keptOk: true, waitOk: true, feedGain: null, bursts: [] };
  const w = p.stallion.wild[0], weeds = C.L.weeds, wd = weeds[1];
  w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); w.vel?.set(0, 0, 0);
  c.ch3.patch({ trust: mode === 'nothing' ? 0.4 : 0, talked: [...new Set([...(c.ch3.s.talked || []), 'tip-tame'])] });
  P.air = 30;
  const t0 = B.t;
  for (let tryN = 1; tryN <= 3 && !out.tamed; tryN++) {
    // the jump: you were just by it (the chase camera near), then you land on its back
    for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - Math.sin(P.yaw) * 2.5, w.pos.y + 0.6, w.pos.z - Math.cos(P.yaw) * 2.5); P.vel.set(0, 0, 0); B.tick(); }
    P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); P.vel.set(0, 0, 0); P.air = Math.max(P.air, 20);
    c.ch3.setStep('tame');
    out.bucks.push('|');
    const before = +c.ch3.s.trust || 0;
    tame.start(w, {});
    out.tries = tryN;
    const yaw0 = P.yaw; let cam0 = null;
    let under = 0, lastState = null, tellStart = 0, bk = null, leanNow = null, tryT = 0;
    while (tame.busy && tryT < 80) {
      const T = tame.state, ph = tame.phaseT;
      if (T !== lastState) {
        if (T === 'tell') { tellStart = B.t; bk = tame.buck; out.bucks.push(bk); leanNow = brnd() < 0.8 ? 1 : -1; }
        if (lastState === 'tell') out.tells.push(+(B.t - tellStart).toFixed(3));
        if (T === 'breather') out.bursts.push(+(B.t - t0).toFixed(1));
        if (T === 'breather' && mode === 'feed' && out.feedGain === null) {   // FEED: a grape from the flipper
          p.grapes.add(1); const tr = tame.trust; B.tick();
          const was = c.C.act.word; st.b.pressed = true; st.b.down = true; B.tick(); st.b.down = false; B.tick();
          out.feedGain = +(tame.trust - tr).toFixed(3); out.feedWord = was;
        }
        lastState = T;
      }
      if (T === 'rise') { cam0 = null; }
      if (cam0 === null && T === 'tell') cam0 = { x: d.camera.position.x, y: d.camera.position.y, z: d.camera.position.z, q: d.camera.quaternion.clone() };
      if (cam0 && (T === 'tell' || T === 'strike' || T === 'gap')) out.camMoved = Math.max(out.camMoved, Math.hypot(d.camera.position.x - cam0.x, d.camera.position.z - cam0.z));
      if (mode !== 'nothing' && (T === 'tell' && B.t - tellStart >= 0.25 || T === 'strike') && bk) { const [a, b2] = LEAN[bk]; lx = a * leanNow; ly = b2 * leanNow; }
      else { lx = 0; ly = 0; }
      B.tick(); tryT += 1 / 30;
      out.yawMoved = Math.max(out.yawMoved, Math.abs(Math.atan2(Math.sin(P.yaw - yaw0), Math.cos(P.yaw - yaw0))));
      if (B.warn) out.warn = true;
      if (P.pos.y < -1) { under += 1 / 30; out.maxUnder = Math.max(out.maxUnder, +under.toFixed(2)); } else under = 0;
    }
    lx = ly = 0;
    if (tame.state === 'tamed' || tame.state === 'naming' || (!tame.busy && c.ch3.ranch.stallion)) { out.tamed = true; out.tTame = tame.tamedAt; break; }
    if (!tame.busy) {   // slid off
      out.slides++;
      const kept = +c.ch3.s.trust;
      out.lastKept = kept; out.step = c.ch3.s.step;
      out.fav = p.stallion.fav === w;
      for (let i = 0; i < 30 * 6; i++) B.tick();
      out.wHome = w.home; out.wAt = [w.pos.x, w.pos.z].map((v) => +v.toFixed(1));
      out.away = Math.hypot(w.pos.x - wd.x, w.pos.z - wd.z);
      if (mode === 'nothing') break;
    }
  }
  for (let i = 1; i < out.bucks.length; i++) if (out.bucks[i] !== '|' && out.bucks[i] === out.bucks[i - 1]) out.same++;
  out.bucks = out.bucks.filter((b) => b !== '|');
  out.twists = out.bucks.filter((b) => b === 'left' || b === 'right').length / Math.max(1, out.bucks.length);
  out.minTell = Math.min(...out.tells); out.warn = B.warn;
  out.log = tame.log.slice(-4).map((l) => l.ev);
  d.input.poll = poll0;
  return out;
}
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const res = [];
  const one = async (seed, mode) => {
    await L.gotoWV(page, h, L.seed6('catch', { trust: 0 }));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    return page.evaluate(inPage, [seed, mode]);
  };
  for (let seed = 1; seed <= N; seed++) {
    const r = await one(seed, seed % 4 === 0 ? 'keys' : 'thumb');
    res.push(r);
    console.log(`seed ${seed}: tamed ${r.tamed} tries ${r.tries} t ${r.tTame && r.tTame.t} bursts ${r.bursts.join(',')} minTell ${r.minTell} same ${r.same} twists ${r.twists.toFixed(2)} under ${r.maxUnder} warn ${r.warn} yaw ${r.yawMoved.toFixed(3)} cam ${r.camMoved.toFixed(3)}`);
  }
  L.check('80% bot tames within 3 tries, every seed', res.every((r) => r.tamed && r.tries <= 3), res.filter((r) => !r.tamed).map((r) => r.seed).join(','));
  const firsts = res.filter((r) => r.tries === 1 && r.tTame);
  L.check('one-try tames take 25 to 35 s', firsts.every((r) => r.tTame.t >= 25 && r.tTame.t <= 35), firsts.map((r) => r.tTame.t).join(' '));
  L.check('tells at least 0.6 s', res.every((r) => r.minTell >= 0.6 - 1e-6), Math.min(...res.map((r) => r.minTell)));
  L.check('never the same buck twice running', res.every((r) => r.same === 0));
  const allB = res.flatMap((r) => r.bucks), tw = allB.filter((b) => b === 'left' || b === 'right').length / allB.length;
  L.check('mostly twists (over 60%)', tw > 0.6, tw.toFixed(2));
  L.check('heading never changes while it bucks', res.every((r) => r.yawMoved < 1e-6), Math.max(...res.map((r) => r.yawMoved)));
  L.check('camera fixed while it bucks (< 0.15 m sideways)', res.every((r) => r.camMoved < 0.15), Math.max(...res.map((r) => r.camMoved)).toFixed(3));
  L.check('air never warns (snorkel)', res.every((r) => !r.warn));
  L.check('a dive buck is under 2 s at most', res.every((r) => r.maxUnder <= 2), Math.max(...res.map((r) => r.maxUnder)));
  // the do-nothing bot
  const z = await one(5, 'nothing');
  console.log('nothing:', JSON.stringify({ slides: z.slides, kept: z.lastKept, step: z.step, fav: z.fav, home: z.wHome, at: z.wAt, away: z.awayFromOld, log: z.log }));
  L.check('do-nothing bot slides off', z.slides >= 1 && !z.tamed);
  L.check('half its trust kept (0.4 before, no good buck: 0.2)', Math.abs(z.lastKept - 0.2) < 0.001, z.lastKept);
  L.check('back to the catch, the stallion off to another patch and the one that comes there', z.step === 'catch' && z.fav && z.wHome !== 1 && z.away > 8, `${z.step} fav ${z.fav} home ${z.wHome} ${z.away && z.away.toFixed(1)} m from the old patch`);
  // FEED in a breather
  const f = await one(3, 'feed');
  console.log('feed:', f.feedWord, f.feedGain);
  L.check('FEED in a breather adds 10%', f.feedWord === 'FEED' && Math.abs(f.feedGain - 0.1) < 0.011, `${f.feedWord} ${f.feedGain}`);
  L.summary(h);
};
