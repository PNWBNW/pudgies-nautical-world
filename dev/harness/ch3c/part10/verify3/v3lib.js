// verify3 helpers: my own checks and an independent in-page guard (installed by addInitScript on every load).
// The guard watches, from the game's own objects, without trusting any test's bookkeeping:
//  - every write that moves the diver (P.pos) or your stallion (ride.h.pos) by more than 1.4 m at once, with the first
//    non-vendor stack frame, so a write from test code (not /js/) is a teleport by the test;
//  - calls into the game's shortcut APIs (warp, place, mount, choose, lineUp, startNow, patch, setStep...) from test code;
//  - the air warning as the game shows it: audio.lowAir() calls, #air.low, P.floatUp; the lowest air; the deepest point;
//  - the outfit; the number of stallions of yours; every ranch penguin's pose, depth and feet-to-floor (once a second).
const base = require('../../../ch3b/part3/lib.js');
let fails = 0, passes = 0;
function check(name, ok, info = '') { console.log((ok ? 'V3PASS ' : 'V3FAIL ') + name + (info ? '  ' + info : '')); if (!ok) fails++; else passes++; return ok; }
function summary(h) { const e = base.errors(h); check('no console errors or page errors', e.length === 0, e.slice(0, 4).join(' | ')); console.log(`V3RESULT ${fails ? 'FAIL' : 'PASS'} (${passes} passed, ${fails} failed)`); if (fails) process.exitCode = 1; }

function guardInPage() {
  const G = window.__V3 = { tp: [], api: [], lowAir: 0, airLowSeen: 0, floatUp: 0, minAir: 1e9, minY: 0, minYStep: '', outfits: {}, yoursMax: 0, folkBad: [], folkN: 0, frames: 0, steps: {}, installed: false, nStep: 0 };
  const firstFrame = () => {
    const lines = (new Error().stack || '').split('\n').slice(1);
    for (const l of lines) {
      if (/firstFrame|__v3|vendor\//.test(l)) continue;
      return l.trim();
    }
    return '?';
  };
  const fromGame = (fr) => /game\.local\/js\//.test(fr);
  const ctx = () => { const c = window.__ch3; return c ? { step: c.ch3.s.step, derby: c.parts.derby?.stateName, mounted: c.parts.ride?.mounted, mode: c.parts.ride?.mode, tangle: c.parts.derby?.state?.().tangle?.phase } : {}; };
  function guardVec(v, name) {
    if (!v || v.__v3) return; v.__v3 = true;
    const store = { x: v.x, y: v.y, z: v.z };
    for (const k of ['x', 'y', 'z']) Object.defineProperty(v, k, {
      get() { return store[k]; },
      set: function __v3set(n) {
        const o = store[k]; store[k] = n;
        if (Math.abs(n - o) > 1.4 && Number.isFinite(o)) {
          const fr = firstFrame();
          const rec = { name, k, d: +Math.abs(n - o).toFixed(2), fr: fr.slice(0, 140), game: fromGame(fr), ...ctx() };
          if (!rec.game) G.tp.push(rec); else if (G.gameJumps.length < 60) G.gameJumps.push(rec);
        }
      }, configurable: true, enumerable: true,
    });
  }
  G.gameJumps = [];
  function wrapApi(obj, keys, label) {
    if (!obj) return;
    for (const k of keys) {
      const f = obj[k]; if (typeof f !== 'function' || f.__v3) continue;
      const w = function __v3wrap(...a) { const fr = firstFrame(); if (!fromGame(fr)) G.api.push({ fn: label + '.' + k, fr: fr.slice(0, 120), ...ctx() }); return f.apply(this, a); };
      w.__v3 = true; obj[k] = w;
    }
  }
  let floorY = null;
  import('/js/world.js').then((m) => { floorY = m.floorY; }).catch(() => {});
  function sample() {
    const d = window.__dive, c = window.__ch3; if (!d || !d.P) return;
    const P = d.P;
    if (d.G?.mode === 'play') {
      G.minAir = Math.min(G.minAir, P.air);
      if (P.pos.y < G.minY) { G.minY = P.pos.y; G.minYStep = c ? c.ch3.s.step : ''; }
      if (P.floatUp) G.floatUp++;
      if (document.getElementById('air')?.classList.contains('low')) G.airLowSeen++;
      G.outfits[P.outfit] = (G.outfits[P.outfit] || 0) + 1;
      if (c) { G.steps[c.ch3.s.step] = (G.steps[c.ch3.s.step] || 0) + 1;
        const S = c.parts.stallion; if (S?.all) G.yoursMax = Math.max(G.yoursMax, S.all.filter((x) => x.visible && (x.owner === 'ride' || x.kind === 'yours')).length); }
    }
  }
  let lastFolk = 0;
  function folk() {
    const c = window.__ch3, d = window.__dive; if (!c || !floorY || d?.G?.mode !== 'play') return;
    const cb = c.parts.cowboys; if (!cb) return;
    for (const [id, f] of Object.entries(cb.folk)) {
      if (!f.on || !f.mesh?.visible) continue;
      const fy = floorY(f.pos.x, f.pos.z), feet = f.pos.y - (f.h || 1) * 0.5 - fy;
      G.folkN++;
      const bad = f.pose === 'stand' || (f.kind !== 'ride' && feet < 0.6);
      if (bad && G.folkBad.length < 40) G.folkBad.push({ id, kind: f.kind, pose: f.pose, y: +f.pos.y.toFixed(2), feet: +feet.toFixed(2), step: c.ch3.s.step, derby: c.parts.derby?.stateName });
    }
  }
  function install() {
    const d = window.__dive, c = window.__ch3;
    if (d?.P && !d.P.pos.__v3) {
      guardVec(d.P.pos, 'P.pos');
      if (d.audio && !d.audio.lowAir.__v3) { const f = d.audio.lowAir; d.audio.lowAir = function (...a) { if (d.G?.mode === 'play') G.lowAir++; return f.apply(this, a); }; d.audio.lowAir.__v3 = true; }
      const s0 = d.step; if (!s0.__v3) { d.step = function (...a) { const r = s0.apply(this, a); sample(); if ((++G.nStep % 30) === 0) folk(); return r; }; d.step.__v3 = true; }
    }
    if (c) {
      const p = c.parts;
      if (p.ride?.h?.pos) guardVec(p.ride.h.pos, 'ride.h.pos');
      wrapApi(p.ride, ['warp', 'place', 'mount', 'dismount'], 'ride');
      wrapApi(p.derby, ['choose', 'lineUp', 'startNow', 'enterTier', 'setTier', 'catchAbe', 'help', 'giveItem', 'openBoard'], 'derby');
      wrapApi(c.ch3, ['patch', 'patchRanch', 'setStep'], 'ch3');
      wrapApi(p.cowboys, ['place'], 'cowboys');
      G.installed = true;
    }
  }
  const raf = (now) => { G.frames++; try { install(); sample(); if (now - lastFolk > 1000) { lastFolk = now; folk(); } } catch (e) { G.err = String(e); } requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  setInterval(() => { try { install(); } catch (_) {} }, 200);
}
const guard = (page) => page.addInitScript(guardInPage);
const report = (page) => page.evaluate(() => { const G = window.__V3; return G ? { ...G, gameJumps: G.gameJumps.slice(0, 30) } : null; });
module.exports = { ...base, check, summary, guard, report, guardInPage };
