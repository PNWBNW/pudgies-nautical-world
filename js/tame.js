// Taming (build-plan part 6; docs/CHAPTER3.md "Taming"). You don't break a tide stallion, you make a friend of it: once
// the jump lands (js/sneak.js hands the stallion over: start(h, { offBalance })), it rises to the surface and bucks in
// bursts of 4 to 6, because it is scared. Each buck has a tell drawn on its body first (js/stallion.js setTell: head and
// tail curl left or right, the tail coils for a breach, the snout tips down for a dive), 0.6 s, and the rider leans
// against it: right thumb (or the left), A/D/W/S, the arrow keys. A lean in time keeps the needle on the calm arc over
// the rider central; late or wrong kicks it out; doing nothing lets it drift. At an edge for 0.5 s you slide off.
// Every burst ridden out fills a third of the trust ring; three = tamed (about 25 to 35 s). Between bursts there is a
// 3 s breather: BUBBLE reads FEED, and a grape from your flipper adds 10% trust.
//   Gentle first stallion (it is everyone's first: one per player): 0.6 s windows, mostly twists, never the same buck
//   twice running. Bucking stays in the top 3 m with the rider's head out; a dive buck is under for less than 2 s.
//   Slid off: you tumble off, it swims to another patch (stirred sand behind it), half its trust is kept, step 'catch'.
//   Tamed: it nuzzles you; a card offers three names (nothing is typed); it keeps its coat. Then you ride it home
//   (js/ride.js mount(h)). The camera is fixed while it bucks (your heading never changes).
//   createTame(C) -> { begin, end, update, control, pose, start(h, { offBalance }), busy, trust, needle, state, buck,
//                      lean, log, TUNE, slideOff(), name(n) }
// Saved (js/ch3state.js API only): ch3.s.trust (on a slide-off, half; tamed, 1), the step, 'tip-tame' in ch3.s.talked,
// and ranch.stallion { name, coat, energy } when it is named. Nothing per frame.
import * as THREE from '../vendor/three.module.min.js';
import { RIDE_SEAT } from './penguin.js';
import { floorY } from './world.js';
import { camDirector } from './ch3cam.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// names to choose from (the design's "Sunpatch", "Pickle", "Marble" and similar; nothing typed, so nothing typed is kept)
export const NAMES = ['Sunpatch', 'Pickle', 'Marble', 'Biscuit', 'Pebble', 'Clover', 'Dumpling', 'Sprout', 'Puddle', 'Noodle', 'Button', 'Jellybean', 'Maple', 'Barnacle', 'Breezy', 'Scallop', 'Taffy', 'Bubbles'];
// which way to lean against each buck (x: right +, y: forward +), and which way a missed one throws you on the needle
const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
const FALL = { left: -1, right: 1 };

const CSS = `
#ch3-tame { position: absolute; left: 0; top: 0; width: 112px; height: 84px; margin: 0; pointer-events: none; will-change: transform; transition: opacity 0.3s; }
#ch3-tame.hidden { opacity: 0; }
#ch3-tame svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 2px 0 rgba(6, 34, 74, 0.4)); }
#ch3-tame .needle { transition: transform 0.08s linear; transform-origin: 56px 56px; }
#ch3-tame.edge .needle line { stroke: #ff8a5a; }
#ch3-name-pick { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0 2px; pointer-events: auto; }
#ch3-name-pick button { min-width: 92px; min-height: 46px; padding: 0 14px; border-radius: 999px; border: 2px solid #fff; background: linear-gradient(180deg, #ffe9a6, #f0a43a); color: #10283c; font: 700 17px/1 inherit; font-family: inherit; cursor: pointer; touch-action: manipulation; }
#ch3-name-pick button:focus-visible { outline: 3px solid var(--sun, #ffd766); outline-offset: 2px; }
`;
// the calm arc (a needle over a thin arc, green in the middle) inside the trust ring (fills a third a burst); our own art
const ARC_SVG = `<svg viewBox="0 0 112 84" aria-hidden="true">
<circle cx="56" cy="56" r="25" fill="rgba(6,30,72,0.42)"/>
<circle cx="56" cy="56" r="34" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="6"/>
<circle class="trust" cx="56" cy="56" r="34" fill="none" stroke="#ffd766" stroke-width="6" stroke-linecap="round" stroke-dasharray="213.6" stroke-dashoffset="213.6" transform="rotate(-90 56 56)"/>
<path d="M56 22v5M26.6 73l4.3-2.5M85.4 73l-4.3-2.5" stroke="#10283c" stroke-width="2.4"/>
<path d="M33 56a23 23 0 0 1 7-16.4" fill="none" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/>
<path d="M72 39.6A23 23 0 0 1 79 56" fill="none" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/>
<path d="M40 39.6A23 23 0 0 1 72 39.6" fill="none" stroke="#8ff07a" stroke-width="4" stroke-linecap="round"/>
<g class="needle"><line x1="56" y1="56" x2="56" y2="31" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="56" cy="56" r="4" fill="#fff" stroke="#10283c" stroke-width="1.6"/></g>
</svg>`;

export function createTame(C) {
  const { hooks, hud, audio, fx, ch3 } = C;
  const TUNE = {
    RISE: 1.4,          // seconds to come up to the surface before the first buck
    TELL: 0.6,          // the tell, drawn on its body (the design's 0.6 s window: a gentle first stallion)
    STRIKE: 0.6,        // the buck itself
    GAP: 0.3,           // between bucks
    BURST: [4, 6],      // bucks in a burst
    BREATHER: 3,        // seconds between bursts (BUBBLE reads FEED)
    PRE: 0.4, POST: 0.25,   // the lean counts from PRE s before the strike to POST s into it
    LEAN_MIN: 0.45,     // a lean is a push this far (0..1) along its way, and more than across it
    PULL: 0.65,         // a lean in time takes this share of the needle back toward the middle
    KICK: 0.36,         // no lean in time: the needle is kicked out this far
    WRONG: 0.4,         // the wrong lean: this far
    DRIFT: 0.07,        // per second the needle drifts out on its own
    EDGE: 0.98, EDGE_T: 0.5,   // at the edge this long: you slide off
    OFF_BALANCE: 0.4,   // the needle starts this far out after a jump mid-glance
    FEED: 0.1,          // trust a grape adds in a breather
    TWISTS: 0.75,       // the share of twists among the bucks (the rest: breach and dive)
    SURF: -1.5,         // the stallion's middle while it bucks (its rider's head out of the water)
    DIVE_DROP: 1.3,     // metres a dive buck takes it down
    NUZZLE: 1.3,        // seconds of the nuzzle before the names
  };
  if (!document.getElementById('ch3-tame-css')) { const st = document.createElement('style'); st.id = 'ch3-tame-css'; st.textContent = CSS; document.head.appendChild(st); }
  const arcEl = document.createElement('div');
  arcEl.id = 'ch3-tame'; arcEl.className = 'hidden'; arcEl.innerHTML = ARC_SVG; arcEl.setAttribute('aria-hidden', 'true');
  const hudEl = document.getElementById('hud');
  hudEl?.insertBefore(arcEl, document.getElementById('quest'));
  const needleEl = arcEl.querySelector('.needle'), trustEl = arcEl.querySelector('.trust');
  const cam = camDirector(C);

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), seat = new THREE.Vector3(), seatQ = new THREE.Quaternion(), qx = new THREE.Quaternion(), qy = new THREE.Quaternion();
  const AX = new THREE.Vector3(1, 0, 0), rx = new THREE.Quaternion().setFromAxisAngle(AX, -Math.PI / 2);
  const base = new THREE.Vector3(), camAt = new THREE.Vector3(), camLook = new THREE.Vector3(), riderAt = new THREE.Vector3();
  // the ride: { h, state: 'rise' | 'tell' | 'strike' | 'gap' | 'breather' | 'tamed' | 'naming', t, buck, burstN, burstI, ... }
  let T = null, active = false, now = 0, lastBuck = null, fedNow = false;
  const leanV = { x: 0, y: 0 };   // the rider's lean this frame (-1..1 each), read in control()
  const api = { TUNE, log: [], tries: 0, tamedAt: null };
  const say = (ev, o = {}) => { api.log.push({ ev, t: +now.toFixed(2), ...o }); };

  // ---------- sounds (audio.js's synth, as the pups' and sneak's are) ----------
  const syn = audio.synth;
  function creak(k) { syn?.noise({ dur: 0.35, vol: 0.12 * k, from: 1600, to: 300, attack: 0.02 }); syn?.tone({ freq: 140, to: 95, dur: 0.25, type: 'triangle', vol: 0.06 * k }); }
  function chime(i) { [0, 4, 7].forEach((s, j) => syn?.tone({ freq: 523.25 * Math.pow(2, (s + i * 2) / 12), dur: 0.3, type: 'sine', vol: 0.09, delay: j * 0.07 })); }
  function whinny() { syn?.tone({ freq: 760, to: 1380, dur: 0.16, type: 'triangle', vol: 0.07 }); syn?.tone({ freq: 1380, to: 640, dur: 0.34, type: 'triangle', vol: 0.06, delay: 0.15 }); syn?.noise({ dur: 0.3, vol: 0.05, from: 900, to: 2400, delay: 0.05 }); }
  function munch() { for (let i = 0; i < 3; i++) syn?.noise({ dur: 0.06, vol: 0.09, from: 1800, to: 700, delay: i * 0.16 }); }

  // ---------- the bucks: never the same twice running, mostly twists ----------
  function pickBuck() {
    const opts = ['left', 'right', 'breach', 'dive'].filter((b) => b !== lastBuck);
    const w = opts.map((b) => (b === 'left' || b === 'right' ? TUNE.TWISTS / 2 : (1 - TUNE.TWISTS) / 2));
    let r = C.rand() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < opts.length; i++) { r -= w[i]; if (r <= 0) return opts[i]; }
    return opts[opts.length - 1];
  }
  function newBurst() {
    T.burstN = TUNE.BURST[0] + Math.floor(C.rand() * (TUNE.BURST[1] - TUNE.BURST[0] + 1));
    T.burstI = 0; T.burstBase = T.trust;
    nextBuck();
  }
  function nextBuck() {
    T.buck = pickBuck(); lastBuck = T.buck;
    T.state = 'tell'; T.t = 0; T.good = false; T.wrong = false; T.judged = false;
    T.h.s.setTell(T.buck); T.h.tell = T.buck;
    say('tell', { buck: T.buck });
  }

  // ---------- start: js/sneak.js hands the stallion over when the jump lands ----------
  function start(h, opts = {}) {
    if (!h) return false;
    const P = C.P;
    const tr = clamp(+ch3.s.trust || 0, 0, 0.99);
    T = { h, state: 'rise', t: 0, trust: tr, needle: opts.offBalance ? (C.rand() < 0.5 ? -1 : 1) * TUNE.OFF_BALANCE : 0, edgeT: 0, buck: null, yaw0: h.yaw, pyaw: P.yaw,
      burstN: 0, burstI: 0, burstBase: tr, bursts: 0, startAt: now, good: false, wrong: false, judged: false, offBalance: !!opts.offBalance, y0: h.pos.y, x0: h.pos.x, z0: h.pos.z, swayY: 0, fed: 0, maxUnder: 0, underT: 0 };
    lastBuck = null; fedNow = false;
    api.tries++;
    if (C.parts.stallion?.claim) C.parts.stallion.claim(h, 'tame');
    h.owner = 'tame'; h.eating = false; h.look = null; h.spooked = false; h.moodName = 'calm';
    // where its middle bucks: at the surface, never into the floor
    const fy = floorY(h.pos.x, h.pos.z);
    T.ySurf = Math.max(TUNE.SURF, fy + 1.15);
    base.set(h.pos.x, T.ySurf, h.pos.z);
    // the camera: fixed behind and above, looking at the rider (your heading stays as it is)
    const yaw = P.yaw;
    camAt.set(base.x - Math.sin(yaw) * 7.2, 1.7, base.z - Math.cos(yaw) * 7.2);
    camLook.set(base.x + Math.sin(yaw) * 1.2, base.y + 1.6, base.z + Math.cos(yaw) * 1.2);
    // Dusty's word, before the first try (once ever)
    C.tip?.('tip-tame', '"It ain\'t mad at you, it\'s scared of you." <small>Lean against each buck. Watch its head and tail.</small>');
    arcEl.classList.remove('hidden', 'edge');
    say('start', { trust: +tr.toFixed(3), offBalance: !!opts.offBalance });
    whinny();
    return true;
  }

  // ---------- the lean: right thumb or left, keys, a mouse drag ----------
  function readLean(inp) {
    let x = (inp.lookX || 0) + (inp.moveX || 0), y = (inp.lookY || 0) + (inp.moveY || 0);
    if (inp.lookDX) x += clamp(inp.lookDX / 25, -1, 1);
    if (inp.lookDY) y += clamp(-inp.lookDY / 6, -1, 1);   // (the up and down arrows arrive as a look drag: up is -)
    leanV.x = clamp(x, -1, 1); leanV.y = clamp(y, -1, 1);
  }
  function leaning(b) {
    const [lx, ly] = LEAN[b], along = leanV.x * lx + leanV.y * ly, across = Math.abs(leanV.x * ly) + Math.abs(leanV.y * lx);
    return along >= TUNE.LEAN_MIN && along > across ? 1 : along <= -TUNE.LEAN_MIN && -along > across ? -1 : across >= TUNE.LEAN_MIN ? -1 : 0;
  }

  // ---------- each frame, before main.js moves the penguin (the story's control seam) ----------
  function control(dt, P, inp) {
    if (!T) return null;
    readLean(inp);
    // BUBBLE: the context word (FEED in a breather); main.js doesn't read it while the story steers
    if (inp.b.pressed) C.act.press?.(P, inp);
    step(dt, P);
    if (!T) return null;   // (slid off this frame: you swim again)
    // the rider sits the seat: where it will be, from its last pose (the stallion part draws it after this)
    const h = T.h;
    h.group.rotation.set(h.pitch, h.yaw, h.roll); h.group.updateMatrixWorld(true);
    h.s.seatAnchor.getWorldPosition(seat); h.s.seatAnchor.getWorldQuaternion(seatQ);
    riderAt.copy(seat).add(v1.set(0, RIDE_SEAT, -0.03).applyQuaternion(seatQ));
    P.vel.subVectors(riderAt, P.pos).multiplyScalar(1 / Math.max(dt, 1e-3));
    P.yaw = T.pyaw; P.pitch = 0;   // (the camera is fixed: your heading never changes)
    return { move: true };
  }
  function step(dt, P) {
    const h = T.h;
    T.t += dt;
    const calmK = 1 - 0.4 * T.trust;   // the bursts get gentler as trust fills
    let yawOff = 0, pitch = 0.05, roll = 0, dy = 0, spd = 0.18;
    switch (T.state) {
      case 'rise': {
        const u = clamp(T.t / TUNE.RISE, 0, 1), s = u * u * (3 - 2 * u);
        h.pos.y = T.y0 + (T.ySurf - T.y0) * s;
        h.pos.x = T.x0; h.pos.z = T.z0;
        spd = 0.3;
        if (T.t >= TUNE.RISE) newBurst();
        break;
      }
      case 'tell': {
        // a small wind-up the other way, as an animal gathers itself; the tell itself is on its head and tail
        const u = T.t / TUNE.TELL, dir = T.buck === 'left' ? -1 : T.buck === 'right' ? 1 : 0;
        yawOff = dir * 0.08 * Math.sin(u * Math.PI * 0.5) * calmK;
        if (T.buck === 'breach') dy = -0.15 * u; else if (T.buck === 'dive') pitch = -0.12 * u;
        judge(P);
        if (T.t >= TUNE.TELL) { T.state = 'strike'; T.t = 0; creak(calmK); fx.bubbles?.(v1.copy(h.pos).setY(Math.min(-0.2, h.pos.y + 1)), 6, 0.14, 0.9); }
        break;
      }
      case 'strike': {
        const u = clamp(T.t / TUNE.STRIKE, 0, 1), s = Math.sin(u * Math.PI) * calmK;
        if (T.buck === 'left') { yawOff = 0.75 * s; roll = -0.22 * s; }
        else if (T.buck === 'right') { yawOff = -0.75 * s; roll = 0.22 * s; }
        else if (T.buck === 'breach') { pitch = -0.7 * s; dy = 0.55 * s; }
        else { pitch = 0.6 * s; dy = -TUNE.DIVE_DROP * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * (u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3 * 0.6); }
        spd = 0.55;
        judge(P);
        if (T.t >= TUNE.STRIKE) { T.state = 'gap'; T.t = 0; h.s.setTell(null); h.tell = null; }
        break;
      }
      case 'gap': {
        if (T.buck === 'dive') dy = -TUNE.DIVE_DROP * 0.4 * (1 - T.t / TUNE.GAP);
        if (T.t >= TUNE.GAP) {
          T.burstI++;
          if (T.trust >= 0.999) { tamed(); break; }
          if (T.burstI >= T.burstN) {   // a burst ridden out: a third of the trust ring
            T.bursts++;
            T.trust = Math.min(1, Math.max(T.trust, T.burstBase + 1 / 3));
            chime(T.bursts); say('burst', { trust: +T.trust.toFixed(3) });
            if (T.trust >= 0.999) { tamed(); break; }
            T.state = 'breather'; T.t = 0; fedNow = false; h.moodName = 'calm';
          } else nextBuck();
        }
        break;
      }
      case 'breather': {
        spd = 0.12;
        if (T.t >= TUNE.BREATHER) newBurst();
        break;
      }
      case 'tamed': case 'naming': {
        spd = 0.08; h.moodName = 'happy'; h.alert = 0; h.mood.fear = 0;
        if (T.state === 'tamed' && T.t >= TUNE.NUZZLE) askName();
        if (T.state === 'naming' && !C.parts.story?.open && T.t > 0.3) name(T.names[0]);   // (shut without a pick: the first)
        break;
      }
      default: break;
    }
    if (!T) return;
    // the needle drifts out on its own; at the edge too long, you slide off
    if (T.state === 'tell' || T.state === 'strike' || T.state === 'gap') {
      const sg = T.needle === 0 ? (C.rand() < 0.5 ? -1 : 1) : Math.sign(T.needle);
      T.needle = clamp(T.needle + sg * TUNE.DRIFT * dt, -1, 1);
    } else T.needle *= 1 - Math.min(1, dt * 1.5);   // (a breather: you settle)
    if (Math.abs(T.needle) >= TUNE.EDGE) { T.edgeT += dt; if (T.edgeT >= TUNE.EDGE_T) { slideOff(P); return; } } else T.edgeT = 0;
    // the stallion: where its middle is, and its body
    h.pos.x += (T.x0 - h.pos.x) * Math.min(1, dt * 3); h.pos.z += (T.z0 - h.pos.z) * Math.min(1, dt * 3);
    if (T.state !== 'rise') { T.swayY += ((T.ySurf + dy) - T.swayY) * Math.min(1, dt * 10); h.pos.y = T.swayY; } else T.swayY = h.pos.y;
    h.pos.y = Math.max(h.pos.y, floorY(h.pos.x, h.pos.z) + 1.1);
    h.yaw = T.yaw0 + yawOff;
    h.pitch += (pitch - h.pitch) * Math.min(1, dt * 12);
    h.roll += (roll - h.roll) * Math.min(1, dt * 12);
    h.speed = spd; h.turn = clamp(yawOff * 1.3, -1, 1);
    if (T.state !== 'tamed' && T.state !== 'naming') { h.alert = clamp(1 - T.trust, 0.15, 1); h.mood.fear = h.alert; h.moodName = T.trust > 0.6 ? 'curious' : 'calm'; }
    // how long the rider's head is under (a dive buck): never long enough to worry the air
    if (P.pos.y < -1) { T.underT += dt; T.maxUnder = Math.max(T.maxUnder, T.underT); } else T.underT = 0;
  }
  // the lean against this buck: in its window (PRE before the strike to POST into it)
  function judge(P) {
    if (T.judged) return;
    const at = T.state === 'tell' ? T.t - TUNE.TELL : T.t;   // (seconds from the strike)
    if (at >= -TUNE.PRE) {
      const l = leaning(T.buck);
      if (l > 0) T.good = true; else if (l < 0) T.wrong = true;
    }
    if (T.state === 'strike' && (T.good || at >= TUNE.POST)) {
      T.judged = true;
      if (T.good) {
        T.needle *= 1 - TUNE.PULL;
        T.trust = Math.min(T.burstBase + 1 / 3, T.trust + 1 / (3 * T.burstN));
        audio.stare?.();
      } else {
        const side = FALL[T.buck] ?? (T.needle === 0 ? (C.rand() < 0.5 ? -1 : 1) : Math.sign(T.needle));
        T.needle = clamp(T.needle + side * (T.wrong ? TUNE.WRONG : TUNE.KICK), -1, 1);
      }
      say('judge', { buck: T.buck, good: T.good, wrong: !T.good && T.wrong, needle: +T.needle.toFixed(2), trust: +T.trust.toFixed(3) });
    }
  }
  // FEED in a breather: a grape from your flipper (js/grapes.js), 10% trust
  function feed() {
    if (!T || T.state !== 'breather' || fedNow) return false;
    if (!C.parts.grapes?.take?.(1)) return false;
    fedNow = true; T.fed++;
    T.trust = Math.min(1, T.trust + TUNE.FEED);
    munch(); T.h.eating = true; setTimeout(() => { if (T) T.h.eating = false; }, 900);
    C.fx?.spark?.(T.h.s.mouthAnchor.getWorldPosition(v2), 6, 0x9ee86a, 1.5);
    say('feed', { trust: +T.trust.toFixed(3) });
    if (T.trust >= 0.999) tamed();
    return true;
  }
  C.act.add({ id: 'tame-feed', word: 'FEED', prio: 5, near: () => (T && T.state === 'breather' && !fedNow && (C.parts.grapes?.count || 0) > 0 ? 0 : null), run: () => feed() });

  function slideOff(P) {
    const h = T.h;
    say('slide', { trust: +T.trust.toFixed(3), kept: +(T.trust / 2).toFixed(3) });
    h.s.setTell(null); h.tell = null; h.roll = 0; h.pitch = 0;
    // you tumble off, up and away from it
    v1.set(Math.sin(h.yaw), 0, Math.cos(h.yaw));
    P.vel.copy(v1).multiplyScalar(-2.5).add(v2.set(Math.cos(h.yaw), 0, -Math.sin(h.yaw)).multiplyScalar(Math.sign(T.needle || 1) * -1.5)); P.vel.y = 3;
    audio.splash?.(); fx.bubbles?.(P.pos, 16, 0.16, 1.2);
    // half its trust is kept; it swims to another patch (it is the one that comes there next)
    ch3.patch({ trust: +(T.trust / 2).toFixed(3) });
    const away = nearestPatch(h);
    if (C.parts.sneak?.rehome) C.parts.sneak.rehome(h, away); else C.parts.stallion?.rehome?.(h);
    if (ch3.s.step === 'tame') ch3.setStep('catch');
    hud.toast('Whoa there! <small>It wasn\'t ready yet. Follow the stirred sand, drop grapes there and try again.</small>');
    T = null; arcEl.classList.add('hidden');
  }
  function nearestPatch(h) {
    let bi = -1, bd = Infinity;
    (C.L.weeds || []).forEach((w, i) => { const d = Math.hypot(w.x - h.pos.x, w.z - h.pos.z); if (d < bd) { bd = d; bi = i; } });
    return bi;
  }
  function tamed() {
    T.state = 'tamed'; T.t = 0; T.trust = 1;
    const h = T.h;
    h.s.setTell(null); h.tell = null;
    api.tamedAt = { t: +(now - T.startAt).toFixed(2), tries: api.tries };
    say('tamed', { after: +(now - T.startAt).toFixed(2) });
    whinny(); chime(3);
    fx.spark?.(v1.copy(h.pos).setY(h.pos.y + 1.5), 14, 0xffe27a, 2.2);
    ch3.patch({ trust: 1 });
    // the nuzzle: its head turns back to you
    h.look = C.P.pos; h.moodName = 'happy';
  }
  function askName() {
    T.state = 'naming'; T.t = 0;
    arcEl.classList.add('hidden');   // (the card asks now)
    const pool = NAMES.slice(), names = [];
    for (let i = 0; i < 3; i++) names.push(pool.splice(Math.floor(C.rand() * pool.length), 1)[0]);
    T.names = names;
    const label = C.parts.stallion?.label?.(T.h.coat) || T.h.coat;
    const html = `<span class="ch3-p">It trusts you now. What will you call your ${label.replace(/[&<>]/g, '')} tide stallion?</span>`
      + `<span id="ch3-name-pick">${names.map((n, i) => `<button type="button" data-name="${n}" data-i="${i + 1}">${n}</button>`).join('')}</span>`;
    C.card('Tamed!', html);
    say('names', { names });
  }
  // the name, from one of the three (nothing typed); then home you ride
  function name(n) {
    if (!T || (T.state !== 'naming' && T.state !== 'tamed')) return false;
    if (T.names && !T.names.includes(n)) n = T.names[0];
    const h = T.h;
    if (C.parts.story?.open) C.parts.story.hide?.();
    ch3.patchRanch({ stallion: { name: String(n).slice(0, 24), coat: h.coat, energy: 1 } });
    ch3.setStep('rideback');
    say('named', { name: n, coat: h.coat });
    const label = C.parts.stallion?.label?.(h.coat) || h.coat;
    hud.toast(`${n} <small>${label} tide stallion</small>`);
    arcEl.classList.add('hidden');
    h.look = null;
    T = null;
    if (C.parts.ride?.mount) C.parts.ride.mount(h, { seated: true });
    else { C.parts.stallion?.release?.(h, false); }
    return true;
  }
  // a tap on a name (a pointer, or Enter on a focused one), or the keys 1, 2, 3
  const cardText = document.getElementById('story-text');
  const pick = (e) => {
    const b = e.target.closest?.('#ch3-name-pick button'); if (!b || !T || T.state !== 'naming') return;
    if (e.type === 'click' && e.detail !== 0) return;
    e.preventDefault(); e.stopPropagation(); name(b.dataset.name);
  };
  cardText?.addEventListener('pointerdown', pick); cardText?.addEventListener('click', pick);
  window.addEventListener('keydown', (e) => {
    if (!T || T.state !== 'naming' || !hooks.input?.enabled) return;
    const i = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code);
    if (i >= 0) { e.preventDefault(); name(T.names[i % 3]); }
  });

  // ---------- after main.js has placed everything: the rider in the seat, the arc over the rider, the camera ----------
  const pv = new THREE.Vector3();
  let shownNeedle = -99, shownTrust = -1;
  function update(dt, P, time, camera) {
    now = time;
    if (!active || !T) { if (!C.parts.ride) cam.tick(dt, camera); return; }
    const h = T.h, pg = hooks.penguin;
    if (pg) {
      h.group.updateMatrixWorld(true);
      h.s.seatAnchor.getWorldPosition(seat); h.s.seatAnchor.getWorldQuaternion(seatQ);
      // the rider leans with your thumb (sideways in the pose itself; forward and back a little at the hips)
      qx.setFromAxisAngle(AX, clamp(leanV.y, -1, 1) * 0.1);
      pg.root.quaternion.copy(seatQ).multiply(qx).multiply(rx);
      pg.root.position.copy(seat).add(v1.set(0, RIDE_SEAT, -0.03).applyQuaternion(seatQ));
      pg.root.updateMatrixWorld(true);
    }
    // the camera: fixed behind and above (it eases only as the stallion rises), looking at the rider
    camLook.y += ((h.pos.y + 1.4) - camLook.y) * Math.min(1, dt * 2);
    cam.want(camAt, camLook, 0, 3, pv.copy(h.pos).setY(h.pos.y + 1));
    if (!C.parts.ride) cam.tick(dt, camera);
    // the arc over the rider
    if (camera && pg) {
      pv.copy(pg.root.position).setY(pg.root.position.y + 1.3).project(camera);
      const W = window.innerWidth, H = window.innerHeight;
      const x = clamp((pv.x * 0.5 + 0.5) * W - 56, 6, W - 118), y = clamp((-pv.y * 0.5 + 0.5) * H - 84, 6, H - 90);
      arcEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
    const nd = Math.round(T.needle * 60);
    if (nd !== shownNeedle) { shownNeedle = nd; needleEl.style.transform = `rotate(${nd}deg)`; arcEl.classList.toggle('edge', Math.abs(T.needle) > 0.75); }
    const tr = Math.round(T.trust * 100);
    if (tr !== shownTrust) { shownTrust = tr; trustEl.setAttribute('stroke-dashoffset', (213.6 * (1 - T.trust)).toFixed(1)); }
  }
  // the rider's seated pose (main.js passes it into the penguin's update): sideways with your thumb, and with the needle
  function pose() { return T ? { ride: 1, lean: clamp(leanV.x * 0.7 + T.needle * 0.35, -1, 1) } : null; }

  Object.assign(api, {
    begin() {
      active = true;
      // a reload mid-taming: nobody is under you, so it is the catch again, with the trust that was saved
      if (ch3.s.step === 'tame' && !T) ch3.setStep('catch');
    },
    end() { active = false; arcEl.classList.add('hidden'); },
    update, control, pose, start, feed, name, slideOff: () => { if (T) slideOff(C.P); },
    // (for tests: skip the rise; set the needle; finish now)
    tameNow() { if (!T) return false; T.trust = 1; tamed(); return true; },
  });
  Object.defineProperties(api, {
    busy: { get: () => !!T },
    state: { get: () => (T ? T.state : null) },
    trust: { get: () => (T ? T.trust : +ch3.s.trust || 0) },
    needle: { get: () => (T ? T.needle : 0) },
    buck: { get: () => (T ? T.buck : null) },
    phaseT: { get: () => (T ? T.t : 0) },
    h: { get: () => (T ? T.h : null) },
    lean: { get: () => ({ x: leanV.x, y: leanV.y }) },
    info: { get: () => (T ? { state: T.state, t: T.t, buck: T.buck, needle: T.needle, trust: T.trust, bursts: T.bursts, burstI: T.burstI, burstN: T.burstN, edgeT: T.edgeT, maxUnder: T.maxUnder, names: T.names || null, fed: T.fed } : null) },
  });
  return api;
}
