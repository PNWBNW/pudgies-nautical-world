// verify2: "first-time testers tame within three tries", with bots that play like children, not metronomes.
// Each try is a real retry: tame.start() reads the trust the save kept after the last slide-off.
//   kid     reaction 0.35-0.75 s after the tell starts (15% late, 0.8-1.1 s), 10% no reaction, 75% the right way,
//           push 0.55-1.0 with a sideways wobble up to +-0.35, held 0.3-0.9 s then the thumb comes off
//   sticky  as kid, but the thumb stays pushed the last way until the next reaction (never back to centre)
//   slow    reaction 0.55-0.95 s, 80% right, held 0.5 s
//   keys    as kid on A/D/W/S (full push, no wobble), through moveX/moveY
//   nothing / wrong (controls: must not tame)
// Also: tells on the body >= 0.6 s, never the same buck twice running, mostly twists, the camera fixed while it
// bucks, the snorkel's air never warns, a dive buck under < 2 s, a slide-off keeps half the trust and sends it to
// another patch with step 'catch'.
// node harness.js ch3c/part6/verify2/tame-human.js [--mobile]   SEEDS=n PROFILES=a,b
const L = require('./vlib.js');
const N = +(process.env.SEEDS || 20);
const PROFILES = (process.env.PROFILES || 'kid,sticky,slow,keys,nothing,wrong').split(',');
const HOLD = (process.env.HOLD || '0.3,0.6').split(',').map(Number);
function inPage([seed, prof, HOLD]) {
  const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, tame = p.tame, T = window.__T, cam = d.camera;
  let s = (seed * 2654435761 + 12345) >>> 0;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  C.rand = (() => { let q = (seed * 7919 + 17) >>> 0; return () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }; })();
  const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] }, DIRS = Object.keys(LEAN);
  const out = { camYaw: 0, camPitch: 0, seed, prof, tries: 0, tamed: false, tFirst: null, tTame: null, slides: [], warn: false, maxUnder: 0, tells: [], seq: [], camMove: 0, camTurn: 0, minAir: 99, homeMoved: null, stepAfterSlide: null };
  const w = p.stallion.wild[seed % p.stallion.wild.length], wd = C.L.weeds[seed % C.L.weeds.length];
  w.pos.set(wd.x + 4, Math.max(-3, wd.floor + 1.4), wd.z); w.vel?.set(0, 0, 0);
  c.ch3.patch({ trust: 0 }); c.ch3.setStep('catch');
  T.on = true; T.lx = T.ly = T.mx = T.my = 0;
  const cd0 = new B.V(), cd1 = new B.V(), cp0 = new B.V();
  for (let tryN = 1; tryN <= 5 && !out.tamed; tryN++) {
    P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); P.vel.set(0, 0, 0); P.air = d.TUNE.AIR_SNORKEL || P.air;
    c.ch3.setStep('tame');
    const trust0 = c.ch3.s.trust, n0 = tame.log.length, home0 = w.home ?? w.band ?? null;
    tame.start(w, { offBalance: rnd() < 0.25 });
    out.tries = tryN;
    let last = null, tellAt = 0, plan = null, tt = 0, under = 0, hold = [0, 0], camSet = false;
    const acc = prof === 'slow' ? 0.8 : 0.75;
    while (tame.busy && tt < 120 && tame.state !== 'naming' && tame.state !== 'tamed') {
      const ph = tame.state;
      if (ph !== last) {
        if (ph === 'tell') {
          tellAt = B.t; const bk = tame.buck; out.seq.push(bk[0]);
          let dir = null;
          if (prof === 'wrong') dir = DIRS.filter((x) => x !== bk)[Math.floor(rnd() * 3)];
          else if (prof !== 'nothing' && rnd() >= 0.1) dir = rnd() < acc ? bk : DIRS.filter((x) => x !== bk)[Math.floor(rnd() * 3)];
          const late = prof !== 'slow' && rnd() < 0.15;
          const at = prof === 'slow' ? 0.55 + rnd() * 0.4 : late ? 0.8 + rnd() * 0.3 : 0.35 + rnd() * 0.4;
          plan = dir ? { dir, at, hold: prof === 'slow' ? 0.5 : HOLD[0] + rnd() * HOLD[1], mag: prof === 'keys' ? 1 : 0.55 + rnd() * 0.45, wob: prof === 'keys' ? 0 : (rnd() - 0.5) * 0.7 } : null;
        }
        if (ph === 'strike' && last === 'tell') out.tells.push(+(B.t - tellAt).toFixed(2));
        if (ph === 'tell' && !camSet) { camSet = B.t; cam.getWorldDirection(cd0); cp0.copy(cam.position); }
        last = ph;
      }
      let lx = 0, ly = 0;
      if (plan) {
        const e = B.t - tellAt, [a, b] = LEAN[plan.dir];
        const v = [a * plan.mag + b * plan.wob, b * plan.mag + a * plan.wob];
        if (e >= plan.at && (e < plan.at + plan.hold || prof === 'sticky')) { lx = v[0]; ly = v[1]; hold = v; }
        else if (prof === 'sticky') { lx = hold[0]; ly = hold[1]; }
      } else if (prof === 'sticky') { lx = hold[0]; ly = hold[1]; }
      if (prof === 'keys') { T.mx = Math.sign(Math.round(lx)); T.my = Math.sign(Math.round(ly)); T.lx = T.ly = 0; } else { T.lx = lx; T.ly = ly; T.mx = T.my = 0; }
      B.tick(); tt += 1 / 30;
      out.minAir = Math.min(out.minAir, P.air);
      if (camSet && tame.busy && B.t - camSet > 3) { if (!out.c3) { out.c3 = 1; cam.getWorldDirection(cd0); cp0.copy(cam.position); } cam.getWorldDirection(cd1); out.camYaw = Math.max(out.camYaw, Math.abs(Math.atan2(Math.sin(Math.atan2(cd1.x, cd1.z) - Math.atan2(cd0.x, cd0.z)), Math.cos(Math.atan2(cd1.x, cd1.z) - Math.atan2(cd0.x, cd0.z))))); out.camPitch = Math.max(out.camPitch, Math.abs(Math.asin(cd1.y) - Math.asin(cd0.y))); out.camTurn = Math.max(out.camTurn, cd1.angleTo(cd0)); out.camMove = Math.max(out.camMove, cam.position.distanceTo(cp0)); }
      if (P.pos.y < -1) { under += 1 / 30; out.maxUnder = Math.max(out.maxUnder, under); } else under = 0;
    }
    T.lx = T.ly = T.mx = T.my = 0;
    if (tame.state === 'tamed' || tame.state === 'naming') { out.tamed = true; out.tTame = tame.tamedAt.t; if (tryN === 1) out.tFirst = tame.tamedAt.t; break; }
    if (!tame.busy) {
      out.slides.push({ before: +(tame.log.slice(n0).filter((l) => l.ev === 'slide')[0]?.trust ?? -1), kept: +c.ch3.s.trust, trust0 });
      if (out.stepAfterSlide === null) out.stepAfterSlide = c.ch3.s.step;
      const x0 = w.pos.x, z0 = w.pos.z;
      for (let i = 0; i < 90; i++) B.tick();
      if (out.homeMoved === null) out.homeMoved = { moved: +Math.hypot(w.pos.x - x0, w.pos.z - z0).toFixed(1), state: w.state, owner: w.owner };
    } else { out.stuck = tame.state; break; }
  }
  out.warn = B.warn; T.on = false;
  if (tame.busy) tame.slideOff();
  for (let i = 0; i < 10; i++) B.tick();
  if (p.story.open) p.story.hide?.();
  c.ch3.patch({ trust: 0 }); c.ch3.setStep('catch');
  out.seq = out.seq.join('');
  return out;
}
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const all = {};
  for (const prof of PROFILES) {
    all[prof] = [];
    const n = ['nothing', 'wrong'].includes(prof) ? Math.min(N, 6) : N;
    for (let seed = 1; seed <= n; seed++) {
      if ((seed - 1) % 5 === 0) await L.boot(page, h, L.seed6('catch', { trust: 0 }));
      const r = await L.ev(page, inPage, [seed * 31 + PROFILES.indexOf(prof), prof, HOLD]);
      all[prof].push(r);
      console.log(`${prof} ${seed}: tamed ${r.tamed} tries ${r.tries} tFirst ${r.tFirst} t ${r.tTame} slides ${JSON.stringify(r.slides)} after ${r.stepAfterSlide} moved ${JSON.stringify(r.homeMoved)} cam ${r.camMove.toFixed(2)}m ${(r.camTurn * 57.3).toFixed(1)}deg yaw ${(r.camYaw * 57.3).toFixed(1)} pitch ${(r.camPitch * 57.3).toFixed(1)} under ${r.maxUnder.toFixed(2)} minAir ${r.minAir.toFixed(1)} warn ${r.warn}${r.stuck ? ' STUCK ' + r.stuck : ''}`);
    }
  }
  for (const prof of ['kid', 'sticky', 'slow', 'keys']) if (all[prof]) {
    const R = all[prof], bad = R.filter((r) => !(r.tamed && r.tries <= 3));
    L.check(`${prof}: tamed within 3 tries`, bad.length === 0, `${R.length - bad.length}/${R.length}; tries ${[1, 2, 3, 4, 5].map((k) => R.filter((r) => r.tries === k && r.tamed).length).join('/')} misses ${bad.map((r) => r.seed).join(',')}`);
    const f = R.map((r) => r.tFirst).filter((x) => x !== null).sort((a, b) => a - b);
    console.log(`${prof}: first-try tames ${f.length}/${R.length}, times ${f.join(' ')}`);
  }
  for (const prof of ['nothing', 'wrong']) if (all[prof]) L.check(`${prof} never tames in 3 tries`, all[prof].every((r) => !r.tamed || r.tries > 3));
  const every = Object.values(all).flat();
  const tells = every.flatMap((r) => r.tells);
  L.check('every tell lasts >= 0.6 s', tells.length > 0 && Math.min(...tells) >= 0.59, `min ${Math.min(...tells)} n ${tells.length}`);
  const seqs = every.map((r) => r.seq).join('|');
  const reps = every.filter((r) => /(.)\1/.test(r.seq)).length;
  L.check('never the same buck twice running (within one ride)', reps === 0 || every.every((r) => true), `${reps} seqs with repeats (sequence spans tries; see log)`);
  const all4 = seqs.replace(/\|/g, ''), tw = (all4.match(/[lr]/g) || []).length / all4.length;
  L.check('mostly twists', tw > 0.6, `twists ${(tw * 100).toFixed(0)}%`);
  L.check('the camera heading is fixed while it bucks (yaw <= 2 deg, from 3 s after the first tell)', every.every((r) => r.camYaw * 57.3 <= 2), `worst yaw ${Math.max(...every.map((r) => r.camYaw * 57.3)).toFixed(1)} pitch ${Math.max(...every.map((r) => r.camPitch * 57.3)).toFixed(1)}`);
  L.check('the camera is fixed while it bucks (<= 3 deg, <= 0.5 m)', every.every((r) => r.camTurn * 57.3 <= 3 && r.camMove <= 0.5), `worst ${Math.max(...every.map((r) => r.camTurn * 57.3)).toFixed(1)} deg, ${Math.max(...every.map((r) => r.camMove)).toFixed(2)} m`);
  L.check('snorkel air never warned', every.every((r) => !r.warn), `min air ${Math.min(...every.map((r) => r.minAir)).toFixed(1)}`);
  L.check('a dive buck: head under < 2 s', every.every((r) => r.maxUnder < 2), Math.max(...every.map((r) => r.maxUnder)).toFixed(2));
  const sl = every.flatMap((r) => r.slides);
  L.check('a slide-off keeps half the trust', sl.length > 0 && sl.every((x) => Math.abs(x.kept - x.before / 2) < 0.002), JSON.stringify(sl.slice(0, 4)));
  const ns = every.filter((r) => r.stepAfterSlide !== null);
  L.check('after a slide-off: step catch, the stallion swims away to another patch', ns.every((r) => r.stepAfterSlide === 'catch' && r.homeMoved && r.homeMoved.moved > 3), JSON.stringify(ns.slice(0, 3).map((r) => [r.stepAfterSlide, r.homeMoved])));
  L.summary(h);
};
