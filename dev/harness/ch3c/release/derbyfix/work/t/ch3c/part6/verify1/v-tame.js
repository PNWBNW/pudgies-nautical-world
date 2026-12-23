// Adversarial taming check: "first-time testers tame within three tries", with bots that play like people, not metronomes.
// Profiles (per buck): kid = 12% no reaction, reaction 0.30-0.80 s after the tell starts (15% late: 0.8-1.2 s), 72% the
// right way else a random wrong way, thumb push 0.5-1.0 with a sideways wobble, held 0.2-0.5 s; novice = like kid but
// try 1 is 55% right, try 2 70%, try 3 80%; keys = kid on A/D/W/S (full push). Controls: nothing (never leans), wrong
// (always the wrong way), mash (random direction every 0.3 s). Each try starts with the trust ch3.s.trust holds (half
// kept after a slide-off), as the real retry does.
// node harness.js ch3c/part6/verify1/v-tame.js [--mobile]   SEEDS=n  PROFILES=kid,novice,...
const L = require('./vlib.js');
const N = +(process.env.SEEDS || 20);
const PROFILES = (process.env.PROFILES || 'kid,novice,keys,nothing,wrong,mash').split(',');
function inPage([seed, prof, wi]) {
  const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, tame = p.tame, T = window.__T;
  let s = (seed * 2246822519 + 7) >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  C.rand = (() => { let q = (seed * 9301 + 49297) >>> 0; return () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }; })();
  const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
  const DIRS = Object.keys(LEAN);
  const out = { seed, prof, tries: 0, tamed: false, tTame: null, judges: [], slides: 0, kept: [], warn: false, maxUnder: 0 };
  const w = p.stallion.wild[wi % p.stallion.wild.length], wd = C.L.weeds[seed % C.L.weeds.length];
  w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); w.vel?.set(0, 0, 0);
  c.ch3.patch({ trust: 0 });
  T.on = true; T.mx = T.my = T.lx = T.ly = 0;
  for (let tryN = 1; tryN <= 5 && !out.tamed; tryN++) {
    P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); P.vel.set(0, 0, 0); P.air = 30;
    c.ch3.setStep('tame');
    const n0 = tame.log.length;
    tame.start(w, { offBalance: rnd() < 0.3 });
    out.tries = tryN;
    let last = null, tellAt = 0, plan = null, tt = 0, under = 0, mashT = 0, mashV = [0, 0];
    const acc = prof === 'novice' ? [0.55, 0.7, 0.8, 0.8, 0.8][tryN - 1] : 0.72;
    while (tame.busy && tt < 90 && tame.state !== 'naming' && tame.state !== 'tamed') {
      const ph = tame.state;
      if (ph !== last) {
        if (ph === 'tell') {
          tellAt = B.t;
          const bk = tame.buck;
          let dir = null;
          if (prof === 'wrong') dir = DIRS.filter((x) => x !== bk)[Math.floor(rnd() * 3)];
          else if (prof === 'kid' || prof === 'novice' || prof === 'keys') {
            if (rnd() >= 0.12) dir = rnd() < acc ? bk : DIRS.filter((x) => x !== bk)[Math.floor(rnd() * 3)];
          }
          const late = rnd() < 0.15;
          plan = dir ? { dir, at: late ? 0.8 + rnd() * 0.4 : 0.3 + rnd() * 0.5, hold: 0.2 + rnd() * 0.3, mag: prof === 'keys' ? 1 : 0.5 + rnd() * 0.5, wob: prof === 'keys' ? 0 : (rnd() - 0.5) * 0.7 } : null;
        }
        last = ph;
      }
      let lx = 0, ly = 0;
      if (prof === 'mash') { mashT -= 1 / 30; if (mashT <= 0) { mashT = 0.3; mashV = LEAN[DIRS[Math.floor(rnd() * 4)]]; } lx = mashV[0]; ly = mashV[1]; }
      else if (plan) {
        const e = B.t - tellAt;
        if (e >= plan.at && e < plan.at + plan.hold) {
          const [a, b] = LEAN[plan.dir];
          lx = a * plan.mag + b * plan.wob; ly = b * plan.mag + a * plan.wob;
        }
      }
      if (prof === 'keys') { T.mx = Math.sign(lx); T.my = Math.sign(ly); T.lx = T.ly = 0; } else { T.lx = lx; T.ly = ly; T.mx = T.my = 0; }
      B.tick(); tt += 1 / 30;
      if (P.pos.y < -1) { under += 1 / 30; out.maxUnder = Math.max(out.maxUnder, under); } else under = 0;
    }
    T.lx = T.ly = T.mx = T.my = 0;
    const lg = tame.log.slice(n0);
    out.judges.push(lg.filter((l) => l.ev === 'judge').map((l) => (l.good ? 'G' : l.wrong ? 'W' : '-')).join(''));
    if (tame.state === 'tamed' || tame.state === 'naming') { out.tamed = true; out.tTame = tame.tamedAt.t; break; }
    if (!tame.busy) { out.slides++; out.kept.push(+c.ch3.s.trust); for (let i = 0; i < 30; i++) B.tick(); }
    else { out.stuck = tame.state; break; }
  }
  out.warn = B.warn;
  T.on = false;
  // leave it in a clean state for the next seed on this page (slide off, forget the trust)
  if (tame.busy) tame.slideOff();
  for (let i = 0; i < 10; i++) B.tick();
  if (c.parts.story.open) c.parts.story.hide?.();
  c.ch3.patch({ trust: 0 }); c.ch3.setStep('catch');
  return out;
}
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const all = {};
  for (const prof of PROFILES) {
    all[prof] = [];
    const n = ['wrong'].includes(prof) ? Math.min(N, 10) : N;
    for (let seed = 1; seed <= n; seed++) {
      if ((seed - 1) % 5 === 0) {
        await L.gotoWV(page, h, L.seed6('catch', { trust: 0 }));
        await L.dive(page, 'snorkel');
        await L.setup(page);
        await L.run(page, L.installThumbs);
      }
      const r = await L.run(page, inPage, [seed, prof, seed]);
      all[prof].push(r);
      console.log(`${prof} seed ${seed}: tamed ${r.tamed} tries ${r.tries} t ${r.tTame} slides ${r.slides} kept ${r.kept.join(',')} judges ${r.judges.join(' | ')} under ${r.maxUnder.toFixed(2)} warn ${r.warn}${r.stuck ? ' STUCK ' + r.stuck : ''}`);
    }
  }
  for (const prof of ['kid', 'novice', 'keys']) if (all[prof]) {
    const R = all[prof], bad = R.filter((r) => !(r.tamed && r.tries <= 3));
    L.check(`${prof}: tamed within 3 tries on every seed`, bad.length === 0, `${R.length - bad.length}/${R.length}; misses: ${bad.map((r) => r.seed + ':' + r.tries).join(' ')}`);
    const tries = R.map((r) => r.tries); console.log(`${prof}: tries histogram`, [1, 2, 3, 4, 5].map((k) => tries.filter((x) => x === k).length).join('/'));
  }
  if (all.nothing) L.check('nothing-bot never tames within 3 tries (the mechanic matters)', all.nothing.every((r) => !r.tamed || r.tries > 3), all.nothing.map((r) => `${r.seed}:${r.tamed ? 'T' + r.tries : 'x'}`).join(' '));
  if (all.wrong) L.check('always-wrong bot never tames in 3 tries', all.wrong.every((r) => !r.tamed || r.tries > 3), all.wrong.map((r) => `${r.seed}:${r.tamed ? 'T' + r.tries : 'x'}`).join(' '));
  if (all.mash) L.check('button-mash bot does not tame within 3 tries on most seeds (<= 30%)', all.mash.filter((r) => r.tamed && r.tries <= 3).length <= 3, all.mash.map((r) => `${r.seed}:${r.tamed ? 'T' + r.tries : 'x'}`).join(' '));
  const every = Object.values(all).flat();
  L.check('snorkel: air never warned while taming', every.every((r) => !r.warn));
  L.check('head under at most 2 s in a dive buck', every.every((r) => r.maxUnder <= 2.01), Math.max(...every.map((r) => r.maxUnder)).toFixed(2));
  L.summary(h);
};
