// The Coral Derby, and after it (build-plan part 8; docs/CHAPTER3.md "8. The Coral Derby", "9. After the race", "HUD",
// "Performance", "Audio", the Build notes). Two laps round Saddle Key on the course part 2 laid (js/waterville.js: the
// buoys, the lane ropes and the driftwood arch at the pier's end), with what this part adds on it: current rings
// (rope-and-float hoops in chains of three on the straights), two kelp shortcuts (narrow lanes through kelp that brush
// you if you stray), three sandbars (ride over the lip at a run and leap; come at it slow or from the side and stall),
// two stretches of jellyfish (a bump is a wobble, never the game's sting), and grape crates (ride through one to hold one
// item: sea grapes, a bubble wall, a clam whistle; BUBBLE shows it and uses it, DASH stays the gallop).
//
// Before the start Ma Hattie, treading water at the line, checks every stallion, yours too, and won't start a tired one.
// Five riders race you, each on their own tide stallion (js/stallion.js through js/stallions.js) and in their own style:
// Jinx Tanner on Thunderfoot (quick off the line, every shortcut), Sunny Marlow on Biscuit (steady, every ring), Barnaby
// Gale on Old Molasses (slow start, strong finish), Rosa Driftwood on Comet (bubble walls), Little Abe Sprocket on
// Pebblefin (wobbly, cheerful, often last). They are the ranch folk themselves (js/cowboys.js, built on the player's
// own createPenguin), sat in the saddle; you stay yourself, full size, in your own saddle. Fair but friendly: each rider's
// pace is an average share of yours (86 to 92%), they gain a little when far behind you and ease off when far ahead,
// and a leader you are close behind in the last stretch tires a little. Nothing throws a rider off.
//
// On lap two Little Abe's Pebblefin is caught in a loop of old fishing line by the north kelp: ride by within 10 m and
// BUBBLE reads HELP. Help (2 s), and the line goes in your satchel; ride on, and Sunny circles back for Abe. Jinx sees it
// either way and says so after the race. First across the arch wins the blue ribbon, pinned on your stallion's bridle
// and kept in the satchel; every rider gets a cheer at the arch; second or lower, a kind card from Ma Hattie and a short
// rest, then race again. The race camera rides high over you (the sea made clear from above, js/surface.js setClear).
//   createDerby(C) -> { begin, end, update, pagesFor(id, q), camFor(...), racing, state(), TUNE, ... test hooks }
// Saved (js/ch3state.js API only, on events): ch3.tries (a race started), ch3.helpedAbe, ch3.derbyWon (the ribbon:
// relics.ribbon through ch3state's write), ranch.best.coral { place, time }, the step 'derby' -> 'done' after Jinx has
// spoken. Nothing of a race in progress is saved: a reload is back at the line.
import * as THREE from '../vendor/three.module.min.js';
import { mergeColored, mulberry32, addNoise } from './util.js';
import { floorY } from './world.js';
import { EXTRA_SVG } from './satchel.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (r, dt) => 1 - Math.exp(-r * dt);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const COARSE = !!window.matchMedia?.('(pointer: coarse)').matches;
// ch3 part 10: the derby board's three picks (big, two-thumb friendly)
const TIER_CSS = `
#ch3-tier-pick { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0 2px; pointer-events: auto; }
#ch3-tier-pick button { position: relative; flex: 1 1 150px; min-height: 52px; padding: 6px 12px; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 2px; border-radius: 14px; border: 2px solid #fff; color: #10283c; font: 700 16px/1.1 inherit; font-family: inherit; text-align: left; cursor: pointer; touch-action: manipulation; }
#ch3-tier-pick button small { font-weight: 600; font-size: 12.5px; opacity: 0.85; }
#story #ch3-tier-pick button b { color: #10283c; font-size: 16px; letter-spacing: 0; }   /* (over style.css '#story b', sun-yellow at 14px) */
#ch3-tier-pick button i { position: absolute; right: 8px; top: 6px; font-style: normal; font-size: 11px; opacity: 0.6; }
#ch3-tier-pick .ch3-tier-coral { background: linear-gradient(180deg, #ffd2c8, #ff8f7a); }
#ch3-tier-pick .ch3-tier-reef { background: linear-gradient(180deg, #c8fff4, #4fd1c5); }
#ch3-tier-pick .ch3-tier-crown { background: linear-gradient(180deg, #fff0b8, #f0b83a); }
#ch3-tier-pick button:focus-visible { outline: 3px solid var(--sun, #ffd766); outline-offset: 2px; }
@media (max-height: 420px) { #ch3-tier-pick button { min-height: 46px; flex-basis: 130px; padding: 4px 10px; font-size: 15px; } #story #ch3-tier-pick button b { font-size: 15px; } }
`;

// ---------- the words (docs/CHAPTER3.md, word for word) ----------
export const LINES = {
  tired: 'Not on a tired horse, partner. Go rest that stallion a spell.',
  kind: 'Not bad for a first ride. Let that stallion catch its breath, then again?',
  again: 'Let that stallion catch its breath, then again?',   // (the same words without the first sentence: it isn't a first ride any more)
  rode: 'Jinx Tanner rides over, squints at your hat, and goes quiet.',
  stopped: 'You stopped. Middle of the derby, you stopped for Abe.',
  pause: 'A long pause.',
  good: 'Huh. Good ride, partner.',
  tips: 'Jinx tips back that black hat.',
  hat: 'Say... where\'d you get that hat?',
  sunny: 'Sunny went back for Abe. Cost her second place. Didn\'t even blink.',
};
// the riders (CHAPTER3.md "The riders"): stallion, coat, the rider's colour on its bonnet (js/stallion.js RIDER_ACCENTS),
// pace (share of yours, an average round the lap), where on the grid, and their style
const RIDERS = [
  { id: 'jinx', horse: 'Thunderfoot', coat: 'midnight', accent: 0x7038ff, base: 0.92, grid: [0, -1], lat: -1.5, acc: 9, lanes: true, early: -0.018 },
  { id: 'sunny', horse: 'Biscuit', coat: 'sunpatch', accent: 0xffd23f, base: 0.9, grid: [0, 0], lat: 0, acc: 5, rings: true, early: 0.015 },
  { id: 'barnaby', horse: 'Old Molasses', coat: 'mist', accent: 0x2a6bff, base: 0.88, grid: [1, -1], lat: 3, acc: 3.2, late: true },
  { id: 'rosa', horse: 'Comet', coat: 'pearl', accent: 0xf0189c, base: 0.89, grid: [0, 1], lat: -3.5, acc: 5, walls: 2 },
  { id: 'abe', horse: 'Pebblefin', coat: 'mint', accent: 0x7cf03c, base: 0.86, grid: [1, 1], lat: 3.5, acc: 4, wobbly: true },
];
const ITEMS = { grapes: { word: 'GRAPES', name: 'Sea grapes' }, wall: { word: 'WALL', name: 'Bubble wall' }, whistle: { word: 'WHISTLE', name: 'Clam whistle' } };
const ITEM_IDS = Object.keys(ITEMS);
// ch3 part 10: the derbies (CHAPTER3.md "Derby tiers"): the story's Coral Derby, then, after the chapter, the harder
// ones on the derby board at the pier. pace: the riders' shares of yours (Abe's to Jinx's, the others between, as in
// the story's); band: how much of the fair-but-friendly rubber band; lanes: who rides the kelp lanes (their average
// still the pace); walls: bubble walls a race (Rosa loves them); north2: the Reef Cup's second lane through the north
// kelp; night: the Tidal Crown's night race (lantern buoys, more jellies); ref: "yours" in m/s, the player each
// harder derby is tuned for (ch3 part 10, measured over 3 laps): a rider on rings alone averages about 10, one who
// gallops now and then (a burst every 8 s) about 12.7, one who gallops on every straight about 14.4, and DASH tapped at
// every pip about 15.6 (a gallop costs no energy in a race, and a pip comes back every 3 s). So the Reef Cup is close
// for a rider who gallops now and then, and the Tidal Crown for one who gallops on every straight.
export const TIERS = {
  coral: { name: 'Coral Derby', laps: 2, pace: [0.86, 0.92], band: 1, lanes: ['jinx'], walls: { rosa: 2 } },
  reef: { name: 'Reef Cup', laps: 3, ref: 12.5, pace: [0.94, 0.99], band: 0.4, lanes: ['jinx', 'sunny'], walls: { rosa: 3, jinx: 1 }, north2: true },
  crown: { name: 'Tidal Crown', laps: 3, ref: 14, pace: [0.98, 1.03], band: 0, lanes: ['jinx', 'sunny', 'rosa'], walls: { rosa: 3, jinx: 2 }, night: true },
};
export const TIER_IDS = ['coral', 'reef', 'crown'];
const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];
const fmtTime = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };

const CSS = `
body.ch3-race #air .label, body.ch3-race #air .bar, body.ch3-race #airnum, body.ch3-race #depth, body.ch3-race #depthmark, body.ch3-race #depthnum, body.ch3-race #scorebox, body.ch3-race #ch3-mount { display: none !important; }
#ch3-race { position: absolute; left: 50%; top: calc(8px + var(--sat, 0px)); transform: translateX(-50%); display: flex; align-items: center; gap: 6px; pointer-events: none; z-index: 3; }
#ch3-race.hidden, #ch3-count.hidden, #ch3-back.hidden, #ch3-fade.hidden { display: none; }
#ch3-lap { height: 34px; padding: 0 12px; display: flex; align-items: center; border-radius: 999px; background: rgba(6, 30, 72, 0.62); border: 2px solid rgba(255, 215, 102, 0.8); color: #fff; font: 800 15px/1 inherit; font-family: inherit; white-space: nowrap; }
#ch3-strip { display: flex; gap: 4px; padding: 3px 6px; border-radius: 999px; background: rgba(6, 30, 72, 0.45); }
#ch3-strip i { position: relative; display: block; width: 32px; height: 32px; transition: transform 0.35s; }
#ch3-strip i svg { display: block; width: 100%; height: 100%; }
#ch3-strip i.you::after { content: ''; position: absolute; inset: -3px; border-radius: 50%; border: 3px solid #ffd766; }
#ch3-strip i.done { opacity: 0.85; }
#ch3-count { position: absolute; left: 50%; top: 42%; transform: translate(-50%, -50%); pointer-events: none; font-weight: 900; font-size: 96px; line-height: 1; font-family: inherit; color: #fff; -webkit-text-stroke: 3px #10283c; text-shadow: 0 5px 0 rgba(6, 34, 74, 0.45); z-index: 4; }
#ch3-count.ch3-go { color: #ffd766; }
#ch3-count.pop { animation: ch3pop 0.5s ease-out; }
@keyframes ch3pop { from { transform: translate(-50%, -50%) scale(1.6); opacity: 0.2; } to { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
#ch3-back { position: absolute; left: 50%; top: calc(52px + var(--sat, 0px)); width: 64px; height: 64px; margin-left: -32px; pointer-events: none; z-index: 3; }
#ch3-back svg { width: 100%; height: 100%; display: block; }
#ch3-fade { position: absolute; inset: 0; background: #e8f8ff; opacity: 0; transition: opacity 0.3s; pointer-events: none; z-index: 5; }
#ch3-fade.on { opacity: 1; }
#story .ch3-pic { display: block; width: 84px; height: 84px; margin: 0 auto 4px; }
#story .ch3-n { font-style: italic; opacity: 0.9; }
@media (prefers-reduced-motion: reduce) { #ch3-count.pop { animation: none; } #ch3-strip i { transition: none; } }
@media (max-height: 420px) { #ch3-strip i { width: 28px; height: 28px; } #ch3-lap { height: 30px; font-size: 14px; } #ch3-count { font-size: 76px; } }
`;
// our own art: a little penguin face in a rider's colours (the order strip); the way back
function face(body, hat, band) {
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="23" r="15" fill="${body}" stroke="#10283c" stroke-width="2.2"/><ellipse cx="20" cy="26" rx="9.5" ry="9" fill="#fbfbf6"/><circle cx="16.5" cy="23.5" r="1.9" fill="#10283c"/><circle cx="23.5" cy="23.5" r="1.9" fill="#10283c"/><path d="M17.5 27.2h5l-2.5 3.2z" fill="#ff9a2e" stroke="#10283c" stroke-width="1.2" stroke-linejoin="round"/><ellipse cx="20" cy="11.5" rx="15" ry="3.6" fill="${hat}" stroke="#10283c" stroke-width="2"/><path d="M12 11c0-6 3-8.5 8-8.5s8 2.5 8 8.5z" fill="${hat}" stroke="#10283c" stroke-width="2" stroke-linejoin="round"/><path d="M12.4 9.2h15.2" stroke="${band}" stroke-width="2.2"/></svg>`;
}
const BACK_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="rgba(6,30,72,0.5)" stroke="#ffd766" stroke-width="3"/><path d="M32 12l15 20h-9v17H26V32h-9z" fill="#ffd766" stroke="#10283c" stroke-width="2.6" stroke-linejoin="round"/></svg>';

export function createDerby(C) {
  const { scene, hooks, hud, audio, fx, ch3 } = C;
  const L = C.L || {};
  const TUNE = {
    LAPS: 2,
    REF: 9,               // m/s: "yours", the riders' shares are of a cruise
    FRESH: 0.4,           // energy: Ma Hattie starts a stallion this rested or better (js/ride.js's TIRED: under it, tired)
    COST: 0.35,           // energy a race takes (two in a row, then a rest)
    BAND_NEAR: 25, BAND_FAR: 60, BAND_GAIN: 0.06, BAND_LOSE: 0.08,   // fair but friendly
    LAST: 150, LAST_R: 30, LAST_TIRE: 0.07,   // the first derby's last stretch: the leader, with you close behind, tires
    RING_R: 1.7, RING_ADD: 4, RING_T: 1,       // current rings: through within this of the middle, +4 m/s for 1 s
    GRAPES_ADD: 5, GRAPES_T: 2,
    BRUSH_K: 0.6, BRUSH_T: 0.8, BRUSH_GAP: 0.9, LANE_HALF: 1.7, LANE_IN: 3.2, FOREST_W: 11.5,
    JELLY_R: 1.5, WOBBLE_K: 0.65, WOBBLE_T: 1,
    WALL_R: 2.2, WALL_LIFE: 10, WHISTLE_R: 15, GLANCE_T: 0.7,
    CRATE_R: 1.7, CRATE_BACK: 6,
    BAR_LEAP_V: 6, BAR_STALL_K: 0.15, BAR_STALL_T: 1, BAR_ANGLE: 0.9,
    OFF_D: 9, OFF_K: 0.85, OFF_ARROW: 3, WRONG_T: 1.5, LOST_D: 32,
    HELP_R: 10, HELP_KEEP: 32, HELP_WAIT: 8, HELP_WINDOW: 6, HELP_T: 2, SUNNY_FREE: 2.5,
    TANGLE_S: 238,        // metres round the lap (lap two): by the north kelp's end
    GRID: [8, 13],        // metres behind the line: the two rows
    COUNT: 3,             // the 3-2-1
    TIMEOUT: 25, CAP: 360,          // seconds after the last rider is home, a race still out is called (you are last, kindly)
    AFTER_CAP: 30, JINX_WAIT: 20, JINX_NEAR: 60,   // ch3 part 8: after your win, a cap on Abe's tangle; Jinx comes once he is home and the rest are home or nearly (or, at most, this long after the ribbon's card)
    CAM_UP: 11, CAM_UP_STRAIGHT: 1.5, CAM_BACK: 8, CAM_DOWN: 55, CAM_LEAN: 2.4, CAM_RATE: 3.2,
  };
  const rand = mulberry32(0xde7b1);   // (its own: the shared C.rand's sequence is the other parts')
  const R = () => C.parts.ride, ST = () => C.parts.stallion, CB = () => C.parts.cowboys, SY = () => C.parts.story;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const camAt = new THREE.Vector3(), camLook = new THREE.Vector3();
  const api = { TUNE, LINES, log: [] };
  let now = 0;
  const say = (ev, o = {}) => { api.log.push({ ev, t: +now.toFixed(2), ...o }); if (api.log.length > 400) api.log.shift(); };

  // ---------- the course (js/waterville.js: 240 points evenly round the loop, from the arch, clockwise) ----------
  const CP = L.derby?.course || [];
  const N = CP.length;
  const ok = N > 8;
  const PX = new Float32Array(N), PZ = new Float32Array(N), TX = new Float32Array(N), TZ = new Float32Array(N);
  let LEN = 0;
  for (let i = 0; i < N; i++) { PX[i] = CP[i].x; PZ[i] = CP[i].z; }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; LEN += Math.hypot(PX[j] - PX[i], PZ[j] - PZ[i]); }
  for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, dx = PX[b] - PX[a], dz = PZ[b] - PZ[a], l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; }
  const SEG = ok ? LEN / N : 1;
  let RACE = TUNE.LAPS * LEN;   // ch3 part 10: (a let: the harder derbies are three laps)
  let tier = 'coral', TIER = TIERS.coral, laps = TUNE.LAPS, refNow = TUNE.REF;   // ch3 part 10: the derby being ridden (or at the line)
  const storyRace = () => ch3.s.step === 'derby';             // the chapter's own Coral Derby (the ribbon, the tangle, Jinx)
  const tangleOn = () => storyRace() || tier !== 'coral';     // the tangle: the story's, and every harder derby's
  const SURF = R()?.TUNE?.SURF ?? -0.4;
  const Q = { x: 0, z: 0, tx: 0, tz: 1 };   // (scratch: sample() writes here)
  const wrapS = (s) => ((s % LEN) + LEN) % LEN;
  const wrapD = (d) => { d = ((d % LEN) + LEN) % LEN; return d > LEN / 2 ? d - LEN : d; };
  function sample(s) {
    const f = ((s / SEG) % N + N) % N, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f);
    Q.x = lerp(PX[i], PX[j], t); Q.z = lerp(PZ[i], PZ[j], t);
    let tx = lerp(TX[i], TX[j], t), tz = lerp(TZ[i], TZ[j], t); const l = Math.hypot(tx, tz) || 1; Q.tx = tx / l; Q.tz = tz / l;
    return Q;
  }
  // (x, z) at s along the course, `lat` metres to its right (the inside: the course runs clockwise)
  function posAt(s, lat, out) { sample(s); return out.set(Q.x + Q.tz * lat, 0, Q.z - Q.tx * lat); }
  // the nearest point of the course to (x, z), searched near `s` (so a rider's progress only ever moves along it)
  const PJ = { s: 0, lat: 0, d: 0 };
  function project(x, z, s, back = 6, ahead = 14) {
    const i0 = Math.floor(wrapS(s) / SEG);
    let bd = Infinity;
    for (let k = -back; k <= ahead; k++) {
      const i = ((i0 + k) % N + N) % N, j = (i + 1) % N;
      const ax = PX[i], az = PZ[i], dx = PX[j] - ax, dz = PZ[j] - az, l2 = dx * dx + dz * dz || 1;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), px = ax + dx * t, pz = az + dz * t, d2 = (x - px) ** 2 + (z - pz) ** 2;
      if (d2 < bd) { bd = d2; PJ.s = (i + t) * SEG; const l = Math.sqrt(l2); PJ.lat = ((x - px) * (dz / l) - (z - pz) * (dx / l)); }
    }
    PJ.d = Math.sqrt(bd);
    return PJ;
  }
  // how sharply the course turns ahead of s (rad per metre, a little ahead): the camera climbs on the straights
  function bendAt(s) { sample(s + 6); const ax = Q.tx, az = Q.tz; sample(s + 26); return Math.abs(Math.atan2(ax * Q.tz - az * Q.tx, ax * Q.tx + az * Q.tz)) / 20; }

  // ---------- what stands on it (round the lap, in metres from the arch) ----------
  const RINGS = [];
  for (const [s, lats] of [[22, [-2.4, 0, 2.4]], [125, [2.4, 0, -2.4]], [252, [0, 2.6, 0]], [385, [-2.4, 0, 2.4]], [505, [2.4, 0, -2.4]]]) lats.forEach((lat, k) => RINGS.push({ s: s + k * 12, lat, flash: 0, got: -9 }));
  const CRATES = [];
  for (const s of [60, 350]) for (const lat of [-4, 0, 4]) CRATES.push({ s, lat, back: 0 });
  const BARS = [{ s: 100 }, { s: 300 }, { s: 480 }];
  const JELLIES = [];
  for (const [s0, s1, n] of [[160, 205, 5], [430, 462, 4]]) for (let k = 0; k < n; k++) JELLIES.push({ s: lerp(s0, s1, (k + 0.5) / n), c: (rand() - 0.5) * 6, a: 2 + rand() * 2.5, w: 0.5 + rand() * 0.4, ph: rand() * TAU, cool: 0, x: 0, z: 0, y: -0.6, squish: 0 });
  // ch3 part 10: the Tidal Crown's extra jellies (a third stretch, and a few more in the other two), from their own
  // dice so everything the story's derby rolls stays as it was; drawn and bumped only in the night race
  { const r2 = mulberry32(0x7c0de); for (const [s0, s1, n] of [[150, 215, 3], [420, 470, 3], [535, 572, 4]]) for (let k = 0; k < n; k++) JELLIES.push({ s: lerp(s0, s1, (k + 0.25 + r2() * 0.5) / n), c: (r2() - 0.5) * 6, a: 2 + r2() * 2.5, w: 0.5 + r2() * 0.4, ph: r2() * TAU, cool: 0, x: 0, z: 0, y: -0.6, squish: 0, extra: true }); }
  const jOn = (j) => !j.extra || TIER.night;
  // the kelp shortcuts: a straight lane from where it leaves the course to where it joins it again, through kelp
  const LANES = [{ id: 'north', s0: 75, s1: 225 }, { id: 'east', s0: 330, s1: 465 }].map((ln) => {
    posAt(ln.s0, 0, v1); posAt(ln.s1, 0, v2);
    const ax = v1.x, az = v1.z, dx = v2.x - ax, dz = v2.z - az, ch = Math.hypot(dx, dz) || 1;
    const o = { ...ln, ax, az, ux: dx / ch, uz: dz / ch, ch, ratio: (ln.s1 - ln.s0) / ch, f0: 1, f1: 0 };
    // the kelp grows where the lane is well off the course (so the course itself is never brushed)
    for (let u = 0; u <= 1; u += 0.01) { const x = ax + dx * u, z = az + dz * u; const d = project(x, z, lerp(ln.s0, ln.s1, u), 30, 30).d; if (d > 14) { o.f0 = Math.min(o.f0, u); o.f1 = Math.max(o.f1, u); } }
    return o;
  });
  const LANE_SAVE = LANES.reduce((a, l) => a + (l.s1 - l.s0 - l.ch), 0);
  // ch3 part 10: the Reef Cup's second course through the north kelp: a lane of its own, 7 to 9 m outside the north lane
  // and parallel to it, from 84 m to 210 m round (it saves about 11 m; the north lane 18). Its stalks are drawn in every
  // other race (so it is plain kelp then) and taken away for the Reef Cup, where yellow floats mark it
  const NORTH2 = (() => {
    posAt(84, 0, v1); posAt(210, 0, v2);
    const ax = v1.x, az = v1.z, dx = v2.x - ax, dz = v2.z - az, ch = Math.hypot(dx, dz) || 1;
    return { id: 'north2', s0: 84, s1: 210, ax, az, ux: dx / ch, uz: dz / ch, ch, ratio: (210 - 84) / ch, f0: 0, f1: 1 };
  })();
  let lanesNow = LANES;   // (the lanes open in this race: the Reef Cup adds NORTH2)
  const LN = { u: 0, w: 0, lane: null };
  function inLane(x, z, half = TUNE.LANE_IN) {
    for (const ln of lanesNow) {
      const rx = x - ln.ax, rz = z - ln.az, u = (rx * ln.ux + rz * ln.uz) / ln.ch, w = rx * ln.uz - rz * ln.ux;
      if (u > -0.01 && u < 1.01 && Math.abs(w) < half) { LN.u = u; LN.w = w; LN.lane = ln; return ln; }
    }
    return null;
  }
  // in the kelp itself (near a lane, off its clear middle, away from the course)
  function inKelp(x, z, dCourse) {
    if (dCourse < TUNE.OFF_D - 0.5) return false;
    // ch3 part 10: (on the clear middle of a lane open in this race: never the stalks, whatever forest it runs through)
    if (lanesNow !== LANES) for (const ln of lanesNow) {
      const rx = x - ln.ax, rz = z - ln.az, u = (rx * ln.ux + rz * ln.uz) / ln.ch, w = rx * ln.uz - rz * ln.ux;
      if (u > -0.01 && u < 1.01 && Math.abs(w) <= TUNE.LANE_HALF) return false;
    }
    for (const ln of LANES) {
      const rx = x - ln.ax, rz = z - ln.az, u = (rx * ln.ux + rz * ln.uz) / ln.ch, w = rx * ln.uz - rz * ln.ux;
      if (u > ln.f0 && u < ln.f1 && Math.abs(w) > TUNE.LANE_HALF && Math.abs(w) < TUNE.FOREST_W) return true;
    }
    return false;
  }

  // ---------- the meshes: built now, hidden (the title's warm-up compiles them); one instanced or merged mesh each ----------
  const meshes = [];
  const lit = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  function add(m, ink = 'hero') {
    if (ink === 'hero') m.userData.inkHero = true; else if (ink === 'flat') m.material.userData.inkFlat = true; else if (ink === 'soft') m.material.userData.inkSoft = true;
    m.visible = false; m.frustumCulled = true; scene.add(m); meshes.push(m); return m;
  }
  const dressing = [];   // what shows from derby day on
  // a current ring: a rope hoop, half under, with floats round it (two colours, red and cream)
  const ringGeo = (() => {
    const parts = [{ geo: new THREE.TorusGeometry(1.75, 0.07, 5, 28), color: '#f4ead2' }];
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; parts.push({ geo: new THREE.SphereGeometry(0.2, 8, 6), pos: [Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0], scale: [1, 1, 0.8], color: k % 2 ? '#fff4dc' : '#ff5a4a' }); }
    return mergeColored(parts);
  })();
  const ringMesh = add(new THREE.InstancedMesh(ringGeo, lit({ emissive: 0x332211 }), RINGS.length));
  dressing.push(ringMesh);
  // a grape crate, floating: slats, and a heap of sea grapes on top
  const crateGeo = (() => {
    const parts = [{ geo: new THREE.BoxGeometry(1.1, 0.7, 1.1), color: '#b8854f' }];
    for (const y of [-0.18, 0.18]) for (const s of [-1, 1]) { parts.push({ geo: new THREE.BoxGeometry(1.16, 0.12, 0.08), pos: [0, y, s * 0.55], color: '#8a5a34' }); parts.push({ geo: new THREE.BoxGeometry(0.08, 0.12, 1.16), pos: [s * 0.55, y, 0], color: '#8a5a34' }); }
    for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.12 + (k % 3) * 0.13; parts.push({ geo: new THREE.SphereGeometry(0.15, 7, 5), pos: [Math.cos(a) * r, 0.43 + (k % 2) * 0.06, Math.sin(a) * r], color: k % 3 ? '#8cff4a' : '#c8ff7a' }); }
    return mergeColored(parts);
  })();
  const crateMesh = add(new THREE.InstancedMesh(crateGeo, lit({ emissive: 0x1a2a0a }), CRATES.length));
  dressing.push(crateMesh);
  // a jellyfish: a soft round bell with a happy face, and frilly arms (friendly: they only bump)
  const jellyGeo = (() => {
    const parts = [{ geo: new THREE.SphereGeometry(0.62, 14, 8, 0, TAU, 0, Math.PI * 0.56), scale: [1, 0.85, 1], color: '#ffb2e0' },
      { geo: new THREE.CircleGeometry(0.6, 14), rot: [Math.PI / 2, 0, 0], pos: [0, 0.04, 0], color: '#ff8acb' }];
    for (const s of [-1, 1]) parts.push({ geo: new THREE.SphereGeometry(0.07, 6, 4), pos: [s * 0.2, 0.3, 0.47], color: '#2a1e3a' });
    parts.push({ geo: new THREE.TorusGeometry(0.1, 0.025, 4, 8, Math.PI), pos: [0, 0.2, 0.5], rot: [0, 0, Math.PI], color: '#2a1e3a' });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; parts.push({ geo: new THREE.CylinderGeometry(0.045, 0.02, 0.9, 4, 3), pos: [Math.cos(a) * 0.32, -0.42, Math.sin(a) * 0.32], rot: [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25], color: '#ffd0ec' }); }
    return mergeColored(parts);
  })();
  const jellyMesh = add(new THREE.InstancedMesh(jellyGeo, lit({ emissive: 0x552244 }), JELLIES.length));
  dressing.push(jellyMesh);
  // the sandbars: a long, low ridge of sand across the course, its top a little under the water
  const BAR_TOP = -1.55;
  const ridge = (u) => { const a = clamp((Math.abs(u) - 0.45) / 0.55, 0, 1); return 1 - a * a * (3 - 2 * a); };   // (1 along its middle, down to 0 at its ends)
  const barMesh = (() => {
    const parts = [];
    for (const b of BARS) {
      sample(b.s); b.x = Q.x; b.z = Q.z; b.yaw = Math.atan2(Q.tx, Q.tz);
      const fy = Math.min(floorY(Q.x, Q.z), BAR_TOP - 0.4), h = BAR_TOP - fy;
      // (half of a squashed cylinder lying across, 17 m long, its round side up; it runs down into the sand at both ends)
      const g = new THREE.CylinderGeometry(1, 1, 17, 12, 14, true, 0, Math.PI), gp = g.attributes.position;
      for (let i = 0; i < gp.count; i++) { const y = gp.getY(i), k = ridge(y / 8.5); gp.setX(i, gp.getX(i) * k - 0.06 / h); gp.setZ(i, gp.getZ(i) * (0.35 + 0.65 * k)); }
      g.computeVertexNormals();
      parts.push({ geo: g, pos: [Q.x, fy, Q.z], rot: [0, b.yaw, Math.PI / 2], scale: [h, 1, 2.6], color: '#f0d9a0' });
      for (let k = -3; k <= 3; k++) {   // (shells on its top)
        const off = k * 2.2 + (rand() - 0.5), fwd = rand() - 0.5, r = ridge(off / 8.5), up = Math.sqrt(Math.max(0, 1 - (fwd / (2.6 * (0.35 + 0.65 * r))) ** 2));
        parts.push({ geo: new THREE.SphereGeometry(0.22, 6, 4), pos: [Q.x + Q.tz * off + Q.tx * fwd, fy + h * r * up + 0.02, Q.z - Q.tx * off + Q.tz * fwd], scale: [1, 0.45, 1], color: k % 2 ? '#ffd3a8' : '#f6f0e2' });
      }
    }
    // (the sand of the floor round it: js/waterville.js; it stands still, and so does its noise)
    return add(new THREE.Mesh(mergeColored(parts), addNoise(lit(), 'diffuseColor.rgb = nzSand(diffuseColor.rgb, nzP.xz, length(vViewPosition), vec3(1.09, 0.97, 0.82), 0.8 - 0.36 * smoothstep(11.0, 20.0, length(vViewPosition)), 0.7);')), 'soft');
  })();
  dressing.push(barMesh);
  // the kelp: tall ribbon-leaved stalks either side of each lane, and small yellow floats marking its clear middle
  const kelpParts = (() => {
    const g = mergeColored([
      { geo: new THREE.CylinderGeometry(0.05, 0.09, 1, 4, 4), pos: [0, 0.5, 0], color: '#5c8a32' },
      { geo: new THREE.PlaneGeometry(0.34, 0.95, 1, 3), pos: [0.2, 0.62, 0], rot: [0, 0, -0.35], color: '#79b43c' },
      { geo: new THREE.PlaneGeometry(0.3, 0.8, 1, 3), pos: [-0.18, 0.36, 0.05], rot: [0, 0.4, 0.4], color: '#6aa236' },
      { geo: new THREE.PlaneGeometry(0.3, 0.7, 1, 3), pos: [0.05, 0.86, -0.15], rot: [0, -1.1, 0.25], color: '#8cc448' },
    ]);
    return g;
  })();
  const kelpAt = [];
  for (const ln of LANES) {
    for (let u = ln.f0; u <= ln.f1; u += 2.1 / ln.ch) for (const sd of [-1, 1]) for (let w = 2.4; w < TUNE.FOREST_W; w += 1.9 + rand() * 0.9) {
      const uu = u + (rand() - 0.5) * 1.2 / ln.ch, ww = sd * (w + (rand() - 0.5) * 0.6);
      const x = ln.ax + ln.ux * uu * ln.ch + ln.uz * ww, z = ln.az + ln.uz * uu * ln.ch - ln.ux * ww;
      if (project(x, z, lerp(ln.s0, ln.s1, uu), 40, 40).d < TUNE.OFF_D + 1) continue;
      const fy = floorY(x, z);
      kelpAt.push({ x, y: fy, z, h: -0.15 - fy, yaw: rand() * TAU, lean: (rand() - 0.5) * 0.12 });
    }
  }
  const kelpMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // ch3 part 10: the stalks standing in the Reef Cup's second lane go in a mesh of their own (shown in every other race)
  const inNorth2 = (k) => { const ln = NORTH2, rx = k.x - ln.ax, rz = k.z - ln.az, u = (rx * ln.ux + rz * ln.uz) / ln.ch, w = rx * ln.uz - rz * ln.ux; return u > -0.02 && u < 1.02 && Math.abs(w) < 2.4; };
  const kelpGate = kelpAt.filter(inNorth2), kelpKeep = kelpAt.filter((k) => !inNorth2(k));
  const kelpMesh = add(new THREE.InstancedMesh(kelpParts, kelpMat, Math.max(1, kelpKeep.length)), 'soft');
  const kelpGateMesh = add(new THREE.InstancedMesh(kelpParts, kelpMat, Math.max(1, kelpGate.length)), 'soft');
  for (const [mesh, list] of [[kelpMesh, kelpKeep], [kelpGateMesh, kelpGate]]) {
    list.forEach((k, i) => { eu.set(k.lean, k.yaw, k.lean * 0.6); q1.setFromEuler(eu); mesh.setMatrixAt(i, m4.compose(v1.set(k.x, k.y, k.z), q1, sc.set(1.3, k.h, 1.3))); });
    if (!list.length) mesh.setMatrixAt(0, m4.makeScale(0, 0, 0));
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
  }
  dressing.push(kelpMesh);
  const floatAt = [];
  for (const ln of LANES) for (let u = 0.04; u < 0.97; u += 7 / ln.ch) for (const sd of [-1, 1]) floatAt.push({ x: ln.ax + ln.ux * u * ln.ch + ln.uz * sd * 2.2, z: ln.az + ln.uz * u * ln.ch - ln.ux * sd * 2.2 });
  const floatMesh = add(new THREE.InstancedMesh(mergeColored([{ geo: new THREE.SphereGeometry(0.22, 8, 6), scale: [1, 0.8, 1], color: '#ffd23f' }, { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.3, 4), pos: [0, 0.25, 0], color: '#5a4a3a' }]), lit(), Math.max(1, floatAt.length)));
  floatAt.forEach((f, i) => floatMesh.setMatrixAt(i, m4.makeTranslation(f.x, 0.02, f.z)));
  floatMesh.instanceMatrix.needsUpdate = true; floatMesh.computeBoundingSphere();
  dressing.push(floatMesh);
  // ch3 part 10: the Reef Cup's second lane: its floats (the same yellow floats, shown only in that race)
  const float2At = [];
  { const ln = NORTH2; for (let u = 0.04; u < 0.97; u += 7 / ln.ch) for (const sd of [-1, 1]) float2At.push({ x: ln.ax + ln.ux * u * ln.ch + ln.uz * sd * 2.2, z: ln.az + ln.uz * u * ln.ch - ln.ux * sd * 2.2 }); }
  const float2Mesh = add(new THREE.InstancedMesh(floatMesh.geometry, floatMesh.material, Math.max(1, float2At.length)));
  float2At.forEach((f, i) => float2Mesh.setMatrixAt(i, m4.makeTranslation(f.x, 0.02, f.z)));
  float2Mesh.instanceMatrix.needsUpdate = true; float2Mesh.computeBoundingSphere();
  // bubble walls (yours and Rosa's): a loose wall of big bubbles, four at most at once
  const WALLS = [0, 1, 2, 3].map(() => ({ on: false, prog: 0, lat: 0, x: 0, z: 0, yaw: 0, t: 0, owner: null, pop: 0 }));
  const WB = 12;
  // (each bubble pale and glassy-bright, with a white glint, and inked like everything else so it reads over the sand)
  const wallMesh = add(new THREE.InstancedMesh(mergeColored([{ geo: new THREE.SphereGeometry(0.42, 10, 7), color: '#bdeeff' }, { geo: new THREE.SphereGeometry(0.11, 6, 4), pos: [-0.15, 0.22, 0.3], color: '#ffffff' }]), lit({ emissive: 0x3d7f96 }), WALLS.length * WB));
  wallMesh.frustumCulled = false;   // (its bubbles go wherever a wall is dropped: 48 small spheres, never culled as one)
  const wallOff = []; for (let k = 0; k < WB; k++) wallOff.push([(k % 6 - 2.5) * 0.72 + (rand() - 0.5) * 0.2, (k < 6 ? -0.25 : 0.45) + (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.4, 0.7 + rand() * 0.6, rand() * TAU]);
  // the old fishing line round Pebblefin, with its red-and-white float (a child of Abe's stallion while it is caught)
  const lineMesh = (() => {
    const pts = [];
    for (let k = 0; k <= 48; k++) { const a = (k / 48) * TAU * 3; pts.push(new THREE.Vector3(Math.cos(a) * (0.55 + 0.12 * Math.sin(a * 1.7)), -0.25 + Math.sin(a * 0.5) * 0.35, -0.15 + Math.sin(a) * (0.5 + 0.1 * Math.cos(a * 2.3)))); }
    const parts = [{ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, 0.018, 3, false), color: '#e9f2f4' },
      { geo: new THREE.SphereGeometry(0.13, 8, 6), pos: [0.75, 0.25, -0.55], scale: [1, 1.2, 1], color: '#ff5a4a' }, { geo: new THREE.SphereGeometry(0.135, 8, 3, 0, TAU, 0, Math.PI / 2), pos: [0.75, 0.3, -0.55], color: '#ffffff' }];
    const m = new THREE.Mesh(mergeColored(parts), lit({ emissive: 0x222222 }));
    m.userData.inkHero = true; m.visible = false; scene.add(m); meshes.push(m);
    return m;
  })();
  // ch3 part 10: the Tidal Crown's lantern buoys: a warm lantern on every other course buoy (js/waterville.js lays them,
  // 7 m either side of the line), a bright core and a soft glow round it; unlit and never outlined, shown only at night
  const LANTERNS = (L.derby?.buoys || []).filter((_, i) => i % 4 < 2 && (i >> 1) % 2 === 0);
  const lanternCore = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe3a0 }), Math.max(1, LANTERNS.length));
  // (the glow fades to nothing at its rim, seen from above as the race camera sees it: added light, black adds none)
  const glowGeo = new THREE.SphereGeometry(1.3, 20, 12), gn = glowGeo.attributes.normal, gcol = new Float32Array(gn.count * 3);
  for (let i = 0; i < gn.count; i++) { const g = Math.pow(Math.max(0, gn.getY(i)), 4.2); gcol[i * 3] = gcol[i * 3 + 1] = gcol[i * 3 + 2] = g; }
  glowGeo.setAttribute('color', new THREE.BufferAttribute(gcol, 3));
  const lanternGlow = new THREE.InstancedMesh(glowGeo, new THREE.MeshBasicMaterial({ color: 0xffa645, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }), Math.max(1, LANTERNS.length * 2));
  // (two to a lantern: the glow round it, and a wide, soft pool of its light lying on the water)
  LANTERNS.forEach((_, i) => { lanternGlow.setColorAt(i, new THREE.Color(1, 1, 1)); lanternGlow.setColorAt(LANTERNS.length + i, new THREE.Color(0.5, 0.42, 0.32)); });
  for (const m of [lanternCore, lanternGlow]) { m.material.userData.inkKind = 0; m.visible = false; m.frustumCulled = false; scene.add(m); meshes.push(m); }
  lanternGlow.renderOrder = 2;
  // (at night the rings and the grape crates carry a little light of their own, so you can still ride for them)
  const ringDay = ringMesh.material.emissive.clone(), ringLit = new THREE.Color('#a8794a'), crateDay = crateMesh.material.emissive.clone(), crateLit = new THREE.Color('#4a5a24');
  const lampLit = (k) => { ringMesh.material.emissive.copy(ringDay).lerp(ringLit, k); crateMesh.material.emissive.copy(crateDay).lerp(crateLit, k); };
  function drawLanterns(k) {
    const on = k > 0.02 && LANTERNS.length > 0;
    lanternCore.visible = lanternGlow.visible = on;
    if (!on) return;
    const tt = C.world?.time?.value || t, calm = C.calm();
    LANTERNS.forEach((b, i) => {
      const y = 0.78 + Math.sin(tt * 1.3 + b.x * 0.3 + b.z * 0.2) * 0.07, fl = calm ? 1 : 1 + Math.sin(t * 7 + i * 1.7) * 0.06;
      lanternCore.setMatrixAt(i, m4.makeTranslation(b.x, y, b.z));
      lanternGlow.setMatrixAt(i, m4.compose(v1.set(b.x, y, b.z), q1.identity(), sc.setScalar(k * fl)));
      lanternGlow.setMatrixAt(LANTERNS.length + i, m4.compose(v1.set(b.x, 0.12, b.z), q1.identity(), sc.set(3.6 * k * fl, 0.12, 3.6 * k * fl)));
    });
    lanternCore.instanceMatrix.needsUpdate = true; lanternGlow.instanceMatrix.needsUpdate = true;
    lanternGlow.material.opacity = 0.95 * k;   // ch3 part 10: (a big soft glow, so it reads from the race camera high over you)
  }

  // ch3 part 10: the derby board, on the pier's north rail a little short of the Wet Barn: a post and a painted board
  // (three bands in the derbies' colours, a blue rosette at the top), up from the chapter's end. Its mark reads it
  // (as the rules board's does): the derbies, each with its laps and your best
  const DB = L.pier ? { x: (L.pier.x0 + L.pier.x1) / 2 - 5, z: L.pier.board.z } : null;
  const boardMesh = (() => {
    if (!DB) return null;
    const parts = [
      { geo: new THREE.BoxGeometry(0.2, 2.2, 0.2), pos: [0, 1.95, 0], color: '#8a6a4c' },
      { geo: new THREE.BoxGeometry(2.3, 1.35, 0.12), pos: [0, 2.55, 0.08], color: '#e9dcc0' },
      { geo: new THREE.BoxGeometry(2.42, 0.12, 0.16), pos: [0, 3.27, 0.08], color: '#8a6a4c' },
      { geo: new THREE.BoxGeometry(2.42, 0.12, 0.16), pos: [0, 1.83, 0.08], color: '#8a6a4c' },
    ];
    ['#ff7a6a', '#2fb5b0', '#e8b33a'].forEach((c, k) => parts.push({ geo: new THREE.BoxGeometry(1.9, 0.26, 0.04), pos: [0, 2.82 - k * 0.36, 0.16], color: c }));
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; parts.push({ geo: new THREE.SphereGeometry(0.07, 6, 4), pos: [Math.cos(a) * 0.12, 3.33 + Math.sin(a) * 0.12, 0.2], scale: [1, 1, 0.4], color: k % 2 ? '#3d8cff' : '#6cb2ff' }); }
    parts.push({ geo: new THREE.CylinderGeometry(0.08, 0.08, 0.04, 10), rot: [Math.PI / 2, 0, 0], pos: [0, 3.33, 0.23], color: '#ffd23f' });
    const m = new THREE.Mesh(mergeColored(parts), lit());
    m.position.set(DB.x, 0, DB.z);
    m.material.userData.inkFlat = true; m.visible = false; scene.add(m); meshes.push(m);
    return m;
  })();

  // the blue ribbon: a rosette with two tails, pinned on your stallion's bridle (on its head, by the cheek strap)
  // ch3 part 8: (about 1.7 times its first size, and a brighter blue, so it reads in the ride's own view)
  const ribbonParts = () => {
    const parts = [];
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; parts.push({ geo: new THREE.SphereGeometry(0.085, 6, 4), pos: [Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0], scale: [1, 1, 0.35], color: k % 2 ? '#3d8cff' : '#6cb2ff' }); }
    parts.push({ geo: new THREE.CylinderGeometry(0.085, 0.085, 0.04, 12), rot: [Math.PI / 2, 0, 0], pos: [0, 0, 0.018], color: '#ffd23f' });
    for (const s of [-1, 1]) parts.push({ geo: new THREE.BoxGeometry(0.085, 0.29, 0.016), pos: [s * 0.06, -0.22, -0.008], rot: [0, 0, s * 0.25], color: '#3d8cff' });
    return parts;
  };
  const ribbonMat = lit({ emissive: 0x1d3f8c });
  const ribbonMesh = new THREE.Mesh(mergeColored(ribbonParts()), ribbonMat);
  ribbonMesh.userData.inkHero = true; ribbonMesh.visible = false; scene.add(ribbonMesh); meshes.push(ribbonMesh);
  // after the chapter's ending it hangs on the gate of corral #1, as the ending says: a kelp rope between two posts across
  // the gap in the ring (its gate side: js/waterville.js), the same ribbon on it, big enough to see from the top. Not solid
  const ribbonGate = (() => {
    const c = (L.corrals || []).find((k) => k.id === 1); if (!c) return null;
    const g = new THREE.Group(), z = c.z + c.r, W = 1.8, fy = (x) => -C.world.floorDepth(c.x + x, z), top = Math.max(fy(-W), fy(W)) + 1.95, wood = [];
    for (const s of [-1, 1]) { const y0 = fy(s * W) - 0.25, h = top + 0.2 - y0; wood.push({ geo: new THREE.CylinderGeometry(0.09, 0.12, h, 7), pos: [s * W, y0 + h / 2, 0], color: '#a07a54' }, { geo: new THREE.SphereGeometry(0.14, 7, 5), pos: [s * W, top + 0.24, 0], scale: [1, 0.7, 1], color: '#8a6a4c' }); }
    wood.push({ geo: new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-W, top, 0), new THREE.Vector3(0, top - 0.5, 0), new THREE.Vector3(W, top, 0)), 14, 0.06, 5, false), color: '#a8cc5a' });
    const gate = new THREE.Mesh(mergeColored(wood), lit()), rb = new THREE.Mesh(ribbonMesh.geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));   // (unlit: its blue and gold read from either side)
    rb.scale.setScalar(2.6); rb.position.set(0, top - 0.32, 0.12); rb.userData.inkHero = true;
    g.add(gate, rb); g.position.set(c.x, 0, z); g.name = 'ch3-gate-ribbon'; g.visible = false; scene.add(g); meshes.push(g);
    return g;
  })();
  const RIBBON_AT = { pos: new THREE.Vector3(-0.2, 0.06, 0.02), rot: new THREE.Euler(0, -Math.PI / 2, 0) };   // (on the head bone: its right cheek)
  let ribbonOn = null;

  // ---------- the riders: the ranch folk (js/cowboys.js) on their own stallions (made now, hidden) ----------
  const NAMES = { jinx: 'Jinx Tanner', sunny: 'Sunny Marlow', barnaby: 'Barnaby Gale', rosa: 'Rosa Driftwood', abe: 'Little Abe Sprocket' };
  const riders = RIDERS.map((o, i) => {
    const h = ST()?.make?.('rider', { coat: o.coat, saddled: true, seed: 401 + i * 13, accent: o.accent }) || null;
    if (h) { h.owner = 'derby'; h.wild = false; h.visible = false; h.tack = true; h.s.setRidden?.(true); h.moodName = 'happy'; }
    return { ...o, pace: o.base, lanesNow: !!o.lanes, lat0: o.lat, easy: false, debt: 0, back: false, coastTo: 0, homeLat: 0, name: NAMES[o.id], h, i, prog: 0, v: 0, lat: o.lat, latT: o.lat, yaw: 0, x: 0, z: 0, place: 0, done: false, t: 0, wob: 0, glance: 0, hop: 0, walls: o.walls || 0, wallCd: 8, tangled: false, freeT: 0, mode: 'race', finishT: 0, ph: i * 1.3, at: new THREE.Vector3() };
  });
  const byId = Object.fromEntries(riders.map((r) => [r.id, r]));
  const hp = (r) => r.prog - r.debt;   // (where a rider honestly is: Abe, put ahead for the tangle, owes the difference)
  // Jinx rides the kelp lanes: his pace there counts the lane's saving, so his average round the lap is still his share
  const jinxRaw = (LEN - LANE_SAVE) / LEN;

  // ---------- the HUD: the order strip and the lap, the 3-2-1, the way back, a fade for lining up ----------
  if (!document.getElementById('ch3-derby-css')) { const st = document.createElement('style'); st.id = 'ch3-derby-css'; st.textContent = CSS; document.head.appendChild(st); }
  const hudEl = document.getElementById('hud');
  const mk = (tag, id, cls = '') => { const e = document.createElement(tag); e.id = id; if (cls) e.className = cls; hudEl?.insertBefore(e, document.getElementById('quest')); return e; };
  const raceEl = mk('div', 'ch3-race', 'hidden');
  raceEl.innerHTML = '<span id="ch3-lap">Lap 1/2</span><span id="ch3-strip" role="img" aria-label="The order"></span>';
  const lapEl = raceEl.querySelector('#ch3-lap'), strip = raceEl.querySelector('#ch3-strip');
  const PEN = CB()?.CAST || {};
  const faceOf = (id) => { const c = PEN[id] || {}; return face(c.body || '#6f8fe6', c.hat || '#c27a3a', c.band || '#3b2a1c'); };
  const chips = {};
  for (const r of riders) { const e = document.createElement('i'); e.innerHTML = faceOf(r.id); e.title = r.name; chips[r.id] = e; strip.appendChild(e); }
  { const e = document.createElement('i'); e.className = 'you'; e.innerHTML = face('#22304e', '#8a5a2e', '#4a2e1d'); e.title = 'You'; chips.you = e; strip.appendChild(e); }
  const countEl = mk('div', 'ch3-count', 'hidden');
  const backEl = mk('div', 'ch3-back', 'hidden'); backEl.innerHTML = BACK_SVG;
  const fadeEl = mk('div', 'ch3-fade', 'hidden');

  // ---------- sounds (audio.js's synth; all made, as the rest) ----------
  const syn = audio.synth;
  const S = {
    beep: () => syn?.tone({ freq: 660, dur: 0.14, type: 'square', vol: 0.06 }),
    go: () => { syn?.tone({ freq: 990, dur: 0.3, type: 'square', vol: 0.06 }); [1318, 1975, 2637].forEach((f, i) => syn?.tone({ freq: f, dur: 1.4, type: 'sine', vol: 0.08 / (i + 1), delay: 0.02, attack: 0.002 })); },
    ring: () => syn?.noise({ dur: 0.45, vol: 0.12, from: 500, to: 3200, attack: 0.04 }),
    cheer: () => { syn?.noise({ dur: 1.1, vol: 0.12, from: 900, to: 2600, attack: 0.08 }); for (let i = 0; i < 6; i++) syn?.tone({ freq: 520 + rand() * 520, to: 700 + rand() * 600, dur: 0.22, type: 'triangle', vol: 0.035, delay: 0.05 + i * 0.09 }); },
    munch: () => { for (let i = 0; i < 3; i++) syn?.noise({ dur: 0.07, vol: 0.12, from: 2200, to: 700, delay: i * 0.12 }); },
    wobble: () => { syn?.tone({ freq: 320, to: 220, dur: 0.12, type: 'sine', vol: 0.08 }); syn?.tone({ freq: 260, to: 360, dur: 0.12, type: 'sine', vol: 0.07, delay: 0.12 }); },
    brush: () => syn?.noise({ dur: 0.3, vol: 0.08, from: 400, to: 900, attack: 0.03 }),
    whistle: () => syn?.tone({ freq: 1400, to: 2300, dur: 0.5, type: 'sine', vol: 0.08 }),
    wall: () => audio.bubble?.(),
    whoop: () => { syn?.tone({ freq: 500, to: 1100, dur: 0.25, type: 'triangle', vol: 0.08 }); syn?.tone({ freq: 900, to: 1500, dur: 0.3, type: 'triangle', vol: 0.07, delay: 0.24 }); },
    crate: () => { syn?.noise({ dur: 0.12, vol: 0.12, from: 1800, to: 500 }); syn?.tone({ freq: 784, to: 1046, dur: 0.18, type: 'triangle', vol: 0.07, delay: 0.05 }); },
    stall: () => audio.sandPuff?.(1),
  };

  // ---------- the state ----------
  // state: 'off' (not derby day) | 'line' (at the line, waiting) | 'lineup' (fading, lining up) | 'count' | 'race' |
  //        'after' (you are home, or called home; the cards) | 'done' (the chapter's race is won and told)
  let state = 'off', active = false, t = 0, countT = 0, fadeT = 0, raceT = 0, lastHomeT = -1, cheerT = -1, finCount = 0;
  const me = { prog: 0, s: 0, lat: 0, d: 0, done: false, place: 0, time: 0, rings: 0, brushes: 0, bumps: 0, items: 0, item: null, helped: false,
    home: false, near: false, easeT: 0, boostT: 0, boostAdd: 0, grapeT: 0, brushT: 0, brushGap: 0, wobT: 0, stallT: 0, offT: 0, wrongT: 0, kelpWas: false, e0: 1, x: 0, z: 0, lane: null };
  const resc = () => (tier === 'coral' || storyRace() ? byId.sunny : byId.jinx);   // ch3 part 10: who turns back for Abe: Sunny in the story's derby, Jinx in the harder ones
  const tangle = { t: 0, phase: 'none', at: new THREE.Vector3(), prog: 0, win: -1, entered: false, helpT: 0, missed: false, by: null, far: false };
  let after = null, afterT = 0;   // what the after-race is waiting for: { step, t }; the time since it began
  let lineSpot = null, gridAt = [];
  const GRID_LATS = [-1, 2.1, 5.2];   // (the grid's three across, kept off the Wet Barn's roof by the pier; ch3 part 8: and off the lane rope, 7 m out, and its buoys)

  // the line: Ma Hattie's spot (treading water just outside the lane, on the arch's north side) and the grid behind it.
  // ch3 part 10: (12 m before the arch and 13.5 out, 3.1 m of water under her: 8 m off the north post and 20 degrees off
  // the line from it, so seen from below nothing that stands out of the water sits right under her feet; at 3 m off
  // the post, from the north, its top lined up with her feet and she read as standing on it)
  const LINE_BACK = 12, LINE_LAT = 13.5;
  if (ok) {
    posAt(LEN - LINE_BACK, LINE_LAT, v1); sample(LEN - LINE_BACK);
    lineSpot = { x: v1.x, z: v1.z, yaw: Math.atan2(-Q.tz, Q.tx), turn: true };
    gridAt = [];
    for (const row of [0, 1]) for (const lat of GRID_LATS) { const s = LEN - TUNE.GRID[row]; posAt(s, lat, v1); sample(s); gridAt.push({ row, k: GRID_LATS.indexOf(lat) - 1, lat, s, x: v1.x, z: v1.z, yaw: Math.atan2(Q.tx, Q.tz) }); }
  }
  const gridSlot = (row, k) => gridAt.find((g) => g.row === row && g.k === k);

  // ---------- the riders: placing one (its stallion at the top, the rider in the saddle) ----------
  function seat(r, x, z, yaw, dt, lean = 0) {
    const h = r.h, f = CB()?.folk?.[r.id];
    if (!h) return;
    const calm = C.calm();
    const bob = calm ? 0 : Math.sin(t * (2 + r.v * 0.35) + r.ph) * 0.05;
    const hop = r.hop > 0 ? Math.sin((1 - r.hop / 0.7) * Math.PI) * 1.0 : 0;
    h.visible = true;
    h.pos.set(x, SURF + bob + hop, z);
    h.yaw = yaw; h.pitch = -0.2 + (r.hop > 0 ? -0.25 : 0) + clamp(r.v / 20, 0, 0.12); h.roll = calm ? 0 : (r.wob > 0 ? Math.sin(t * 18) * 0.25 : 0) + lean;
    h.speed = clamp(r.v / 14, 0, 1); h.moodName = 'happy'; h.eating = false; h.spooked = false; h.alert = 0;
    h.look = r.glance > 0 ? C.P.pos : null;
    h.group.rotation.set(h.pitch, h.yaw, h.roll); h.group.updateMatrixWorld(true);
    if (!f) return;
    h.s.seatAnchor.getWorldPosition(v2);
    f.mesh.position.copy(v2); f.mesh.rotation.set(h.pitch * 0.6, yaw, h.roll, 'YXZ');
    f.pos.copy(v2); f.yaw = yaw; f.at.set(v2.x, v2.y + f.h * 0.35, v2.z);
    f.drivenVis = true;
  }
  function takeRiders(on) {
    const cb = CB();
    for (const r of riders) {
      if (!r.h) continue;
      if (on) { cb?.drive?.(r.id, true); r.h.visible = true; }
      else { cb?.drive?.(r.id, false); r.h.visible = false; if (tangle.by === r.id) { lineMesh.visible = false; r.h.group.remove(lineMesh); scene.add(lineMesh); } }
    }
    ridersOut = on;
  }
  let ridersOut = false;
  function toGrid() {
    for (const r of riders) {
      const g = gridSlot(r.grid[0], r.grid[1]); if (!g) continue;
      r.prog = -TUNE.GRID[r.grid[0]]; r.lat = r.latT = g.lat; r.v = 0; r.yaw = g.yaw; r.x = g.x; r.z = g.z;
      r.done = false; r.place = 0; r.mode = 'wait'; r.wob = 0; r.glance = 0; r.hop = 0; r.walls = TIER.walls[r.id] || 0; r.wallCd = 8; r.tangled = false; r.freeT = 0; r.finishT = 0; r.easy = false; r.back = false; r.debt = 0;
    }
  }
  function talkable(on) { const cb = CB(); for (const r of riders) { const f = cb?.folk?.[r.id]; if (f) f.talkOK = on; } }

  // ---------- Ma Hattie at the line, and the course's dressing ----------
  let dressed = false, bounded = false;
  function dress(on) {
    dressed = on;
    for (const m of dressing) m.visible = on;
    if (!on) { wallMesh.visible = false; }
    else drawDressing(0, null);   // ch3 part 8: placed on the course the moment they show (never left at the origin)
    showCourse();
  }
  // ch3 part 10: the course as this derby has it (the Reef Cup's second lane open: its stalks away, its floats out)
  function showCourse() {
    kelpGateMesh.visible = dressed && !TIER.north2 && kelpGate.length > 0;
    float2Mesh.visible = dressed && !!TIER.north2;
  }
  // ch3 part 10: which derby: its laps, the riders' pace (Abe's share to Jinx's, the rest as in the story's, in between),
  // who rides the kelp lanes, and the lanes open
  function setTier(id) {
    if (!TIERS[id]) id = 'coral';
    tier = id; TIER = TIERS[id]; laps = TIER.laps; RACE = laps * LEN;
    refNow = TIER.ref || TUNE.REF;   // (the harder derbies' "yours": a rider who gallops, js TIERS, not a bare cruise)
    lanesNow = TIER.north2 ? [...LANES, NORTH2] : LANES;
    const [lo, hi] = TIER.pace;
    for (const r of riders) { r.pace = lo + (hi - lo) * clamp((r.base - 0.86) / 0.06, 0, 1); r.lanesNow = TIER.lanes.includes(r.id); }
    showCourse();
    say('tier', { tier: id, laps });
  }
  // ch3 part 10: the derby board (and Ma Hattie, once the chapter is done): the derbies, each with its laps and your best
  const pick = { up: false };
  function bestText(id) { const b = ch3.ranch.best?.[id]; return b ? `Best: ${ORD[b.place] || b.place}, ${fmtTime(b.time)}` : 'Not ridden yet'; }
  function boardPages(title) {
    const rows = TIER_IDS.map((id, i) => `<button type="button" data-tier="${id}" class="ch3-tier-${id}"><b>${esc(TIERS[id].name)}</b><small>${TIERS[id].laps} laps · ${esc(bestText(id))}</small>${COARSE ? '' : `<i>${i + 1}</i>`}</button>`).join('');
    return [{ title, html: `<span class="ch3-p">Harder races with better riders. Ma Hattie checks every stallion at the line.</span><span id="ch3-tier-pick">${rows}</span>` }];
  }
  function openBoard() {
    const sy = SY(); if (!sy) return;
    if (sy.open && sy.kind === 'board' && pick.up) { sy.hide(); return; }
    sy.paged(boardPages('The derby board'), 'board');
    pick.up = true; audio.stare?.();
    say('board');
  }
  function choose(id) {
    if (!TIERS[id] || !(state === 'off' || state === 'done' || state === 'line') || step() !== 'done') return false;
    const sy = SY(), viaHattie = sy?.speaker === 'hattie';
    sy?.hide?.(); pick.up = false;
    enterTier(id, true);
    say('chose', { tier: id, viaHattie });
    if (viaHattie) checkAtLine(); else hud.toast(`${esc(TIERS[id].name)} <small>Talk to Ma Hattie at the line to start the race.</small>`);
    return true;
  }
  // people changing places while you may be looking at them: behind a short fade, never a jump in plain sight
  let cut = null, tierWarm = false;   // { t, run }
  function fadeCut(run) {
    cut = { t: 0, run };
    fadeEl.classList.remove('hidden'); void fadeEl.offsetWidth; fadeEl.classList.add('on');
  }
  function cutStep(dt) {
    cut.t += dt;
    if (cut.t < 0.32) return;
    const { run } = cut; cut = null;
    run();
    if (state !== 'lineup') { fadeEl.classList.remove('on'); setTimeout(() => { if (!fadeEl.classList.contains('on')) fadeEl.classList.add('hidden'); }, 350); }   // (lining up already: that fade is lifted below)
  }
  // a derby after the chapter: the riders out on the grid, Ma Hattie at the line (behind a fade when it is picked)
  function enterTier(id, faded = false) {
    setTier(id);
    if (!dressed) dress(true);
    after = null; state = 'line';
    const out = () => {
      hattieToLine(true);
      takeRiders(true); toGrid(); talkable(state === 'line');
      // (the riders out for the first time since the dive began: their shaders built now, under the fade, not
      // in a frame of the race; js/warm.js through main.js's rewarm hook, as for the clear sea at the line)
      if (!tierWarm && hooks.rewarm) { tierWarm = true; drawDressing(0, null); hooks.rewarm(); }
    };
    if (faded) fadeCut(out); else out();
  }
  const qH = (line) => ({ title: C.parts.story?.PEOPLE?.hattie || 'Ma Hattie Marlow', html: `<span class="ch3-p ch3-q">"${esc(line)}"</span>` });
  // Ma Hattie's check (picked through her card): rested and ridden, the race; tired, her word; on foot, where to go
  function checkAtLine() {
    const tired = energyNow() < (R()?.TUNE?.TIRED ?? TUNE.FRESH);
    if (tired) { say('refused', { energy: +energyNow().toFixed(3), tier }); C.paged?.([qH(LINES.tired)], 'talk', 'hattie'); return; }
    if (!mounted()) { C.paged?.([{ title: TIER.name, html: `<span class="ch3-p">Saddle and bridle on; race the ${esc(TIER.name)}.</span>` }], 'talk', 'hattie'); return; }
    lineUp();
  }
  function hattieToLine(on) {
    const cb = CB(); if (!cb || !lineSpot) return;
    const f = cb.folk?.hattie;
    if (on && f && (Math.abs(f.spot.x - lineSpot.x) > 0.01 || Math.abs(f.spot.z - lineSpot.z) > 0.01 || !f.on)) cb.place('hattie', lineSpot);
    if (!on && f && Math.abs(f.spot.x - lineSpot.x) < 0.01 && Math.abs(f.spot.z - lineSpot.z) < 0.01) cb.place('hattie', cb.SPOTS?.hattie || null);
  }
  const step = () => ch3.s.step;
  const mounted = () => !!R()?.riding;
  const myH = () => R()?.h || null;

  // ---------- starting: Ma Hattie's check, lining up, the 3-2-1 ----------
  function energyNow() { const r = R(); return r ? r.energy : 1; }
  // TALK to Ma Hattie at the line (js/ch3story.js asks here): mounted and rested, the race; tired, her word; on foot, the goal
  function pagesFor(id, q) {
    // ch3 part 10: once the chapter is done, Ma Hattie runs the derby board's races (away from the line: the board)
    if (active && step() === 'done' && id === 'hattie' && (state === 'off' || state === 'done')) { pick.up = true; return boardPages(C.parts.story?.PEOPLE?.hattie || 'Ma Hattie Marlow'); }
    if (!active || state === 'off' || state === 'done') return undefined;
    if (state === 'count' || state === 'race' || state === 'lineup') return null;   // (racing: nobody stops to chat)
    if (id !== 'hattie') return undefined;
    if (state === 'after') return undefined;
    const tired = energyNow() < (R()?.TUNE?.TIRED ?? TUNE.FRESH);
    if (!mounted() && !tired) return [{ title: storyRace() ? 'The Coral Derby' : TIER.name, html: `<span class="ch3-p">${esc(storyRace() ? C.parts.story?.goalText?.() || '' : `Saddle and bridle on; race the ${TIER.name}.`)}</span>` }];
    if (tired) { say('refused', { energy: +energyNow().toFixed(3) }); return [q('hattie', LINES.tired)]; }   // (ridden up, or led: she checks the stallion either way)
    lineUp();
    return null;
  }
  function lineUp() {
    if (state !== 'line') return false;
    if (storyRace()) setTier('coral');   // (the chapter's own derby is always the Coral Derby)
    say('lineup', { energy: +energyNow().toFixed(3), tier });
    hud.toast(`${storyRace() ? 'The Coral Derby' : esc(TIER.name)} <small>Ma Hattie checks every stallion at the line.</small>`);
    state = 'lineup'; fadeT = 0;
    me.e0 = energyNow();
    fadeEl.classList.remove('hidden'); void fadeEl.offsetWidth; fadeEl.classList.add('on');
    setMods({ hold: true, flat: true, noUse: true, noOff: true });
    talkable(false);
    return true;
  }
  function placeMe() {
    const g = gridSlot(1, 0), rd = R(); if (!g || !rd) return;
    rd.warp?.(g.x, g.z, g.yaw);
    me.prog = -TUNE.GRID[1]; me.s = wrapS(me.prog); me.lat = 0; me.done = false; me.home = false; me.easeT = 0; me.place = 0; me.time = 0; me.rings = 0; me.brushes = 0; me.bumps = 0; me.item = null; me.items = 0; me.helped = false;
    me.boostT = me.grapeT = me.brushT = me.brushGap = me.wobT = me.stallT = me.offT = me.wrongT = 0; me.x = g.x; me.z = g.z;
  }
  function startCount() {
    state = 'count'; countT = 0; lastCount = -1;
    document.body.classList.add('ch3-race'); raceEl.classList.remove('hidden');
    for (const h of ST()?.wild || []) { if (!h.owner) h.visible = false; }   // (the wild herd keeps away from the race)
    hooks.topside?.setClear?.(1);
    paintStrip(true);
  }
  let lastCount = -1, roomWas = null, clearWarm = false;   // (the gait's beat, quicker with speed, is js/ride.js's own)
  const noRoom = () => false;
  function count(dt) {
    countT += dt;
    const n = TUNE.COUNT - Math.floor(countT);
    if (countT < TUNE.COUNT && n !== lastCount) { lastCount = n; showCount(String(n)); S.beep(); }
    if (countT >= TUNE.COUNT) go();
  }
  function showCount(txt, go = false) {
    countEl.textContent = txt; countEl.classList.toggle('ch3-go', go); countEl.classList.remove('hidden', 'pop'); void countEl.offsetWidth; if (!C.calm()) countEl.classList.add('pop');
  }
  function go() {
    state = 'race'; raceT = 0; finCount = 0; lastHomeT = -1; cheerT = -1;
    showCount('Go!', true); S.go();
    setMods({ hold: false, flat: true, noUse: true, noOff: true });
    for (const r of riders) { r.mode = 'race'; }
    for (const c of CRATES) c.back = 0;
    for (const rg of RINGS) rg.got = -9;
    for (const w of WALLS) w.on = false;
    tangle.phase = 'none'; tangle.win = -1; tangle.entered = false; tangle.helpT = 0; tangle.missed = false; tangle.by = null; tangle.far = false;
    if (storyRace()) ch3.patch({ tries: (ch3.s.tries || 0) + 1 });   // ch3 part 10: (tries: the story's derby)
    else if (tier !== 'coral' && !ch3.ranch.tiers.includes(tier)) ch3.patchRanch({ tiers: [...ch3.ranch.tiers, tier] });   // (the harder derbies ridden)
    say('go', { tries: ch3.s.tries, tier });
  }

  // ---------- the ride's mods (js/ride.js reads them each frame) ----------
  function setMods(o) { const m = R()?.mods; if (m) Object.assign(m, o); }
  function clearMods() { setMods({ mul: 1, add: 0, hold: false, flat: false, noUse: false, noOff: false, roll: 0, kick: 0 }); }

  // ---------- your race: where you are on the course, and what you ride through ----------
  function myRace(dt, P) {
    const h = myH(), rd = R();
    if (!h || !rd) return;
    const calm = C.calm();
    const x = h.pos.x, z = h.pos.z, prevS = me.s, prevProg = me.prog;
    // progress: along a lane, by the lane; else the nearest point of the course near where you were
    const ln = inLane(x, z);
    project(x, z, me.s);
    me.d = PJ.d; me.lane = ln;
    let s = me.s;
    if (ln) s = ln.s0 + clamp(LN.u, 0, 1) * (ln.s1 - ln.s0);
    else if (PJ.d < TUNE.LOST_D) { s = PJ.s; me.lat = PJ.lat; }
    if (!ln) me.lat = PJ.lat;
    const ds = wrapD(s - prevS);
    me.s = wrapS(s); me.prog += ds;
    me.x = x; me.z = z;
    // timers
    me.boostT = Math.max(0, me.boostT - dt); me.grapeT = Math.max(0, me.grapeT - dt); me.brushT = Math.max(0, me.brushT - dt); me.brushGap = Math.max(0, me.brushGap - dt);
    me.wobT = Math.max(0, me.wobT - dt); me.stallT = Math.max(0, me.stallT - dt);
    if (state === 'race' && !me.done) {
      // current rings
      const lapNow = Math.floor((me.prog - 1) / LEN);
      for (const rg of RINGS) if (rg.got !== lapNow && crossed(prevS, me.s, rg.s) && Math.abs(me.lat - rg.lat) < TUNE.RING_R && !ln) { rg.got = lapNow; me.rings++; me.boostT = TUNE.RING_T; kick(TUNE.RING_ADD * 0.6); rg.flash = 1; S.ring(); fx.bubbles?.(h.pos, 10, 0.12, 1); say('ring', { s: rg.s, n: me.rings }); }
      // grape crates
      for (const c of CRATES) if (c.back <= 0 && crossed(prevS, me.s, c.s) && Math.abs(me.lat - c.lat) < TUNE.CRATE_R && !ln) {
        c.back = TUNE.CRATE_BACK; S.crate(); fx.spark?.(v1.set(h.pos.x, 0.3, h.pos.z), 10, 0x9cff5a, 3);
        if (!me.item) { me.item = ITEM_IDS[Math.floor(rand() * ITEM_IDS.length)]; say('item', { item: me.item }); hud.toast(`${ITEMS[me.item].name} <small>${COARSE ? 'Tap BUBBLE to use it' : 'BUBBLE (E) uses it'}</small>`); }
      }
      // sandbars: over the lip at a run, a leap; slow, or from the side, a stall
      for (const b of BARS) if (crossed(prevS, me.s, b.s) && Math.abs(me.lat) < 9 && !ln) {
        const head = Math.abs(angDiff(rd.yaw, b.yaw));
        if (rd.speed >= TUNE.BAR_LEAP_V && head < TUNE.BAR_ANGLE) { rd.leap?.(4.4); say('leap', { s: b.s }); }
        else { me.stallT = TUNE.BAR_STALL_T; S.stall(); fx.puff?.(v1.set(h.pos.x, BAR_TOP, h.pos.z), 6, 0.8); say('stall', { s: b.s }); }
      }
      // jellyfish: a bump is a wobble (never the sting)
      for (const j of JELLIES) if (jOn(j) && j.cool <= 0 && (j.x - x) ** 2 + (j.z - z) ** 2 < TUNE.JELLY_R * TUNE.JELLY_R) { j.cool = 2; j.squish = 1; wobble('jelly'); me.bumps++; }
      // the kelp: off a lane's clear middle, the stalks brush you
      const kelp = inKelp(x, z, PJ.d);
      if (kelp && me.brushGap <= 0) brush();
      me.kelpWas = kelp;
      // bubble walls (Rosa's, or your own once you are past it)
      for (const w of WALLS) if (w.on && w.owner !== 'you' && crossedProg(prevProg, me.prog, w.prog) && Math.abs(me.lat - w.lat) < TUNE.WALL_R) { popWall(w); wobble('wall'); }
      // off the course (not in a lane): a little slower; three seconds of it, or riding the wrong way, and the arrow
      const off = !ln && PJ.d > TUNE.OFF_D;
      me.offT = off ? me.offT + dt : 0;
      sample(me.s);
      const fwdDot = Math.sin(rd.yaw) * Q.tx + Math.cos(rd.yaw) * Q.tz;
      me.wrongT = fwdDot < -0.25 && rd.speed > 1.5 ? me.wrongT + dt : Math.max(0, me.wrongT - dt * 2);
      // the ride's speed this frame
      let mul = 1, add = 0;
      if (me.boostT > 0) add += TUNE.RING_ADD;
      if (me.grapeT > 0) add += TUNE.GRAPES_ADD;
      if (me.brushT > 0) mul *= TUNE.BRUSH_K;
      if (me.wobT > 0) mul *= TUNE.WOBBLE_K;
      if (me.stallT > 0) mul *= TUNE.BAR_STALL_K;
      if (off) mul *= TUNE.OFF_K;
      const helping = tangle.phase === 'helping';
      setMods({ mul, add, hold: helping, roll: me.wobT > 0 && !calm ? Math.sin(t * 18) * 0.22 * (me.wobT / TUNE.WOBBLE_T) : 0 });
      // home: two laps round, under the arch
      if (me.prog >= RACE) finish(null);
    }
    // the way back (a gentle arrow)
    const lost = state === 'race' && !me.done && cheerT < 0 && (me.offT > TUNE.OFF_ARROW || me.wrongT > TUNE.WRONG_T);
    backEl.classList.toggle('hidden', !lost);
    if (lost) pointBack(P);
  }
  const crossed = (a, b, mark) => { const d1 = wrapD(mark - a), d2 = wrapD(mark - b); return d1 > 0 && d2 <= 0 && d1 < 40; };
  const crossedProg = (a, b, mark) => a < mark && b >= mark;
  function kick(dv) { const m = R()?.mods; if (m) m.kick = (m.kick || 0) + dv; }
  function wobble(why) { me.wobT = TUNE.WOBBLE_T; S.wobble(); say('wobble', { why }); }
  function brush() { me.brushT = TUNE.BRUSH_T; me.brushGap = TUNE.BRUSH_T + TUNE.BRUSH_GAP; me.brushes++; S.brush(); const h = myH(); if (h) fx.bubbles?.(h.pos, 6, 0.1, 0.8); say('brush', { n: me.brushes }); }
  let backAng = 0;
  function pointBack(P) {
    const h = myH(), rd = R(); if (!h || !rd) return;
    // the course a little ahead of where you are on it; the arrow turns to it, as seen from your heading
    posAt(me.s + 12, 0, v1);
    const want = Math.atan2(v1.x - h.pos.x, v1.z - h.pos.z), a = -angDiff(want, rd.yaw);
    backAng = Math.round(a * 180 / Math.PI / 5) * 5;
    backEl.style.transform = `rotate(${backAng}deg)`;
  }

  // ---------- items (BUBBLE in a race) ----------
  function useItem() {
    if (!me.item || state !== 'race' || me.done) return false;
    const it = me.item; me.item = null; me.items++;
    const h = myH();
    say('use', { item: it });
    if (it === 'grapes') { me.grapeT = TUNE.GRAPES_T; kick(TUNE.GRAPES_ADD * 0.6); S.munch(); if (h) { h.s.mouthAnchor.getWorldPosition(v1); fx.spark?.(v1, 8, 0x9cff5a, 2); } }
    else if (it === 'wall') { dropWall('you', me.prog - 3.5, me.lat); S.wall(); }
    else if (it === 'whistle') {
      S.whistle();
      for (const r of riders) { const gap = r.prog - me.prog; if (gap > 0 && gap < TUNE.WHISTLE_R && !r.done) { r.glance = TUNE.GLANCE_T; say('glance', { id: r.id }); } }
    }
    return true;
  }
  function dropWall(owner, prog, lat) {
    const w = WALLS.find((k) => !k.on) || WALLS.reduce((a, b) => (a.t > b.t ? a : b));
    w.on = true; w.owner = owner; w.prog = prog; w.lat = clamp(lat, -5.5, 5.5); w.t = 0; w.pop = 0;
    posAt(prog, w.lat, v1); w.x = v1.x; w.z = v1.z; sample(prog); w.yaw = Math.atan2(Q.tx, Q.tz);
    wallMesh.visible = true;
    say('wall', { owner, prog: +prog.toFixed(1) });
  }
  function popWall(w) { w.on = false; fx.bubbles?.(v1.set(w.x, -0.2, w.z), 16, 0.2, 1.6); audio.bubble?.(); }

  // ---------- the riders' race ----------
  function riderTarget(r) {
    let k = r.pace;   // ch3 part 10: (the derby's share: js TIERS)
    if (r.lanesNow) k *= jinxRaw;
    if (r.late) k *= r.prog < LEN ? 0.955 : 1.045;   // Barnaby: slow start, strong finish
    // ch3 part 8: the first derby: Sunny runs second up to the tangle, so riding back for Abe does cost her that place; Jinx
    // saves Thunderfoot for the last lap. Each has it back after it: their averages round the race, and when they are home, stay
    if (r.early && storyRace() && !ch3.s.derbyWon) k *= r.prog < LEN + TUNE.TANGLE_S ? 1 + r.early : 1 - r.early * (LEN + TUNE.TANGLE_S) / (LEN - TUNE.TANGLE_S);
    if (r.easy) return k * refNow;                  // Abe, freed: no catching up
    // fair but friendly: far behind you, a little quicker; far ahead, a little easier
    if (!me.done) {
      const gap = hp(r) - me.prog;
      const band = TIER.band;   // ch3 part 10: strong in the story's derby, gentle in the Reef Cup, none in the Tidal Crown
      if (gap < -TUNE.BAND_NEAR) k *= 1 + band * TUNE.BAND_GAIN * clamp((-gap - TUNE.BAND_NEAR) / (TUNE.BAND_FAR - TUNE.BAND_NEAR), 0, 1);
      else if (gap > TUNE.BAND_NEAR) k *= 1 - band * TUNE.BAND_LOSE * clamp((gap - TUNE.BAND_NEAR) / (TUNE.BAND_FAR - TUNE.BAND_NEAR), 0, 1);
      // the first derby's last stretch: the leader, with you close behind, tires a little
      if (storyRace() && !ch3.s.derbyWon && RACE - r.prog < TUNE.LAST && gap > 0 && gap < TUNE.LAST_R) {
        let lead = true; for (const o of riders) if (o !== r && !o.done && o.prog > r.prog) lead = false;
        if (lead) k *= 1 - TUNE.LAST_TIRE;
      }
    }
    if (r.wob > 0) k *= TUNE.WOBBLE_K;
    if (r.glance > 0) k *= 0.8;
    return k * refNow;
  }
  function riderStep(r, dt, P) {
    r.t += dt; r.wob = Math.max(0, r.wob - dt); r.glance = Math.max(0, r.glance - dt); r.hop = Math.max(0, r.hop - dt);
    // ch3 part 8: caught in the line (Abe), or freeing him (Sunny): held where they are, no sideways sway and no turning
    // (Abe's sway used to swing his heading, and with it the spot beside him Sunny rides to, so she circled it for ever)
    if (r.mode === 'tangled' || r.mode === 'freeing') {
      r.v = 0;
      if (r.mode === 'freeing') r.yaw += angDiff(byId.abe.yaw, r.yaw) * damp(3, dt);
      return;
    }
    const prev = r.prog;
    let want = 0;
    if (r.mode === 'race') want = riderTarget(r);
    else if (r.mode === 'home') { const left = r.coastTo - r.prog; want = left > 0.2 ? clamp(left * 0.6, 0, 6) : 0; }
    else if (r.mode === 'tangled' || r.mode === 'freeing') want = 0;
    else if (r.mode === 'escort') { const abe = byId.abe; want = abe.mode === 'home' ? (r.coastTo - r.prog > 0.2 ? 3 : 0) : Math.max(0, abe.v + (abe.prog - 1.2 - r.prog) * 0.8); }
    if (r.mode === 'detour') { detourStep(r, dt); return; }
    // Abe, freed after being put ahead of where he was (for the tangle): he takes it easy till he is back where he'd be
    if (r.debt > 0 && r.mode === 'race') { const full = want; want *= 0.45; r.debt = Math.max(0, r.debt - (full - want) * dt); }
    r.v += clamp(want - r.v, -6 * dt, r.acc * dt);
    // along the course (or a kelp lane: its saving counts)
    const sm = wrapS(r.prog);
    let rate = 1, laneU = -1, lane = null;
    if (r.lanesNow && r.mode === 'race') for (const ln of LANES) if (sm >= ln.s0 && sm < ln.s1) { rate = ln.ratio; laneU = (sm - ln.s0) / (ln.s1 - ln.s0); lane = ln; }
    r.prog += r.v * rate * dt;
    // where across the course: their own line; Sunny takes every ring; nobody runs into you or a jellyfish
    let latT = r.lat0 ?? r.lat;
    if (r.rings) { for (const rg of RINGS) { const d = wrapD(rg.s - sm); if (d > -2 && d < 16) { latT = rg.lat; break; } } }
    if (r.lanesNow) { for (const ln of LANES) { const d1 = wrapD(ln.s0 - sm), d2 = wrapD(sm - ln.s1); if ((d1 > -1 && d1 < 22) || (d2 > -1 && d2 < 18)) latT = 0; } }
    if (r.wobbly && !C.calm()) latT += Math.sin(r.t * 2.3 + r.ph) * 0.8;
    if (r.mode === 'escort') latT = byId.abe.lat - 2.4;
    if (r.mode === 'home') latT = r.homeLat;
    const gapMe = r.prog - me.prog;
    // (ch3 part 8: and after your finish, riding home past you where you stopped beyond the arch)
    if (state === 'race' && Math.abs(gapMe) < 3.5 && Math.abs(r.lat - me.lat) < 2.8) latT = me.lat + (r.lat >= me.lat ? 3 : -3);
    let latMax = 5.6;
    let latRate = 1.6;
    if ((state === 'after' || state === 'done') && me.home && me.near && gapMe > -24 && gapMe < 4) { latT = Math.max(latT, me.lat + 3.6); latMax = 7.5; latRate = 4.5; }   // (by you, stopped past the arch: on your far side from the camera)
    for (const j of JELLIES) { if (!jOn(j)) continue; const d = wrapD(j.s - sm); if (d > 0 && d < 6) { const jl = j.lat; if (Math.abs(latT - jl) < 1.8) latT = jl + (latT >= jl ? 2 : -2); } }
    r.latT = clamp(latT, -latMax, latMax);
    r.lat += clamp(r.latT - r.lat, -latRate * dt, latRate * dt);
    // where that is
    if (lane && laneU >= 0) { const u = clamp(laneU, 0, 1); v1.set(lane.ax + lane.ux * u * lane.ch + lane.uz * r.lat * 0.3, 0, lane.az + lane.uz * u * lane.ch - lane.ux * r.lat * 0.3); }
    else posAt(r.prog, r.lat, v1);
    const dx = v1.x - r.x, dz = v1.z - r.z;
    if (dx * dx + dz * dz > 1e-6) r.yaw += angDiff(Math.atan2(dx, dz), r.yaw) * damp(8, dt);
    r.x = v1.x; r.z = v1.z;
    // sandbars: a hop over each
    if (r.mode === 'race' && !(lane && laneU >= 0)) for (const b of BARS) if (crossed(wrapS(prev), wrapS(r.prog), b.s)) r.hop = 0.7;
    // Rosa's bubble walls: two a race, when you are close behind her
    if (r.walls > 0 && r.mode === 'race' && state === 'race') { r.wallCd -= dt; const gap = r.prog - me.prog; if (r.wallCd <= 0 && gap > 5 && gap < 22 && !me.done && r.prog > 40) { r.walls--; r.wallCd = 18; dropWall(r.id, r.prog - 2.5, r.lat); } }
    // walls dropped by others
    for (const w of WALLS) if (w.on && w.owner !== r.id && crossedProg(prev, r.prog, w.prog) && Math.abs(r.lat - w.lat) < TUNE.WALL_R) { popWall(w); r.wob = TUNE.WOBBLE_T; }
    // the tangle (lap two, by the north kelp): Pebblefin is caught
    if (r.id === 'abe' && r.mode === 'race' && tangle.phase === 'none' && state === 'race' && tangleOn() && !(storyRace() && ch3.s.derbyWon) && prev < LEN + TUNE.TANGLE_S && r.prog >= LEN + TUNE.TANGLE_S) catchAbe();
    // home: under the arch after two laps
    if (r.mode !== 'home' && !r.done && r.prog >= RACE) finish(r);
  }
  function placeRider(r, dt) { seat(r, r.x, r.z, r.yaw, dt, 0); }

  // ---------- the tangle ----------
  function catchAbe(at = null) {
    const abe = byId.abe; if (!abe.h) return;
    if (at !== null) { abe.debt = Math.max(0, at - abe.prog); abe.prog = at; posAt(abe.prog, 4.5, v1); abe.x = v1.x; abe.z = v1.z; abe.lat = abe.latT = 4.5; sample(abe.prog); abe.yaw = Math.atan2(Q.tx, Q.tz); }
    abe.mode = 'tangled'; abe.v = 0; tangle.t = 0;
    tangle.phase = 'caught'; tangle.prog = abe.prog; tangle.at.set(abe.x, SURF, abe.z); tangle.win = -1; tangle.entered = false; tangle.by = null;
    abe.h.group.add(lineMesh); lineMesh.position.set(0, 0, 0); lineMesh.visible = true;
    say('tangled', { prog: +abe.prog.toFixed(1), teleported: at !== null });
    tangle.early = false;
    // ch3 part 10: in the harder derbies Jinx is the first to turn back (you can still get there first and HELP)
    if (tier !== 'coral' && !storyRace()) {
      const j = resc();
      if (!j.done && j.mode === 'race') { j.mode = 'detour'; j.freeT = 0; j.detT = 0; j.back = false; tangle.early = true; hud.toast('Jinx Tanner turns back <small>Little Abe is caught in old fishing line</small>'); say('jinx-turns'); }
    }
    // you are already past him: Sunny will see to it
    if (me.prog > abe.prog + 4) missed('past');
  }
  // the lap-two scene: Abe is put in place ahead of you, out of sight, if he is not going to get there first himself
  function tangleSetup() {
    if (tangle.phase !== 'none' || !tangleOn() || (storyRace() && ch3.s.derbyWon) || state !== 'race') return;
    const abe = byId.abe, at = LEN + TUNE.TANGLE_S;
    if (me.prog < at - 110 || me.prog > at - 35) return;
    if (abe.prog >= me.prog) return;   // (ahead of you: he gets there first by himself)
    const cam = camRef; if (!cam) return;
    frust.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    posAt(at, 4.5, v1); v1.y = SURF;
    if (frust.containsPoint(v3.set(abe.x, SURF, abe.z)) || inView(v1)) return;
    catchAbe(at);
  }
  const frust = new THREE.Frustum(), sph = new THREE.Sphere();
  const inView = (p) => { sph.center.copy(p); sph.radius = 3; return frust.intersectsSphere(sph); };
  let camRef = null;
  const FAR_D = 14, FAR_FADE = 0.32;   // (tapped HELP further on than this: you are brought back under a fade)
  function tangleStep(dt) {
    // ch3 part 10: (Jinx, turned back first, got there before you: he frees Abe)
    if (tangle.phase === 'caught' && tangle.early && resc().mode === 'freeing') { tangle.phase = 'sunny'; tangle.missed = true; say('missed', { why: 'rescuer-first' }); }
    if (tangle.phase === 'caught') {
      const h = myH(); if (!h) return;
      const d = Math.hypot(h.pos.x - tangle.at.x, h.pos.z - tangle.at.z);
      // (ch3 part 8: or passing him anywhere inside the ropes: he waits toward the inside, so by the outer rope you are 11 m off)
      if ((d < TUNE.HELP_R || (me.d < 8 && Math.abs(me.prog - tangle.prog) < 5)) && !me.done) { if (!tangle.entered) { tangle.entered = true; tangle.win = 0; say('help-window'); } }
      if (tangle.entered) {
        tangle.win += dt;
        // ch3 part 8: HELP stays 6 s from the moment you are within 10 m, however far on you ride in that time (at racing
        // speed that is 60 m or more): the tap brings you back alongside him, with a short fade when you are well past
        if (tangle.win > TUNE.HELP_WINDOW) missed(d >= TUNE.HELP_KEEP ? 'rode-on' : 'waited');
      } else if (me.prog > tangle.prog + 12) missed('past');
      else if ((tangle.t += dt) > TUNE.HELP_WAIT && tangle.prog - me.prog > 60) missed('away');   // (you are far behind: Sunny sees to it)
    } else if (tangle.phase === 'helping') {
      tangle.helpT += dt;
      // alongside Pebblefin (your stallion eases over beside it, facing the way of the race), and the line comes off
      const h = myH(), rd = R();
      // (well past him when you tapped: a short fade, and you are beside him when it lifts)
      if (tangle.far) {
        if (tangle.helpT < FAR_FADE) return;
        tangle.far = false; tangle.helpT = 0;
        if (h && rd) {
          sample(tangle.prog); posAt(tangle.prog + 0.4, 2.1, v1);
          rd.warp(v1.x, v1.z, Math.atan2(Q.tx, Q.tz));
          me.prog = tangle.prog + 0.4; me.s = wrapS(me.prog); me.lat = 2.1;
        }
        fadeEl.classList.remove('on'); setTimeout(() => fadeEl.classList.add('hidden'), 350);
      }
      if (h && rd) {
        posAt(tangle.prog + 0.4, 2.1, v1); sample(tangle.prog);
        const k = damp(4, dt), want = Math.atan2(Q.tx, Q.tz);
        h.pos.x += (v1.x - h.pos.x) * k; h.pos.z += (v1.z - h.pos.z) * k;
        rd.yaw = rd.yaw + angDiff(want, rd.yaw) * k;
      }
      const k = clamp(tangle.helpT / TUNE.HELP_T, 0, 1);
      lineMesh.scale.setScalar(1 - k * 0.85);
      if (tangle.helpT >= TUNE.HELP_T) freeAbe('you');
    } else if (tangle.phase === 'self') {
      tangle.t += dt; lineMesh.scale.setScalar(1 - clamp(tangle.t / 4, 0, 1) * 0.85);
      if (tangle.t >= 4) freeAbe('abe');
    } else if (tangle.phase === 'sunny') {
      const sn = resc();
      if (sn.mode === 'freeing') {
        sn.freeT += dt; lineMesh.scale.setScalar(1 - clamp(sn.freeT / TUNE.SUNNY_FREE, 0, 1) * 0.85);
        if (sn.freeT >= TUNE.SUNNY_FREE) { freeAbe(sn.id); sn.mode = 'escort'; }
      }
    }
  }
  function help() {
    if (tangle.phase !== 'caught' || !tangle.entered || me.done) return false;
    tangle.phase = 'helping'; tangle.helpT = 0; me.helped = true;
    const h = myH();
    tangle.far = !!h && Math.hypot(h.pos.x - tangle.at.x, h.pos.z - tangle.at.z) > FAR_D;
    if (tangle.far) { fadeEl.classList.remove('hidden'); void fadeEl.offsetWidth; fadeEl.classList.add('on'); }
    if (storyRace()) ch3.patch({ helpedAbe: true });   // ch3 part 10: (the story's choice: Jinx's words after it)
    say('help');
    return true;
  }
  function missed(why) {
    if (tangle.phase !== 'caught') return;
    tangle.phase = 'sunny'; tangle.missed = true;
    if (storyRace()) ch3.patch({ helpedAbe: false });
    const sn = resc();
    if (sn.mode === 'detour' || sn.mode === 'freeing') { say('missed', { why, coming: sn.id }); return; }   // ch3 part 10: (Jinx turned back already)
    if (sn.done) { tangle.phase = 'self'; tangle.t = 0; say('missed', { why, sunnyHome: true }); return; }   // (Sunny is home already: Abe wriggles free, with a little time)
    sn.mode = 'detour'; sn.freeT = 0; sn.detT = 0;
    say('missed', { why, sunnyAhead: sn.prog > tangle.prog });
  }
  // Sunny circles back (or rides on to him) and frees Abe
  function detourStep(sn, dt) {
    const abe = byId.abe;
    if (sn.prog <= tangle.prog - 1 && !sn.back) {   // behind him still: ride on till she is there
      sn.v += clamp(riderTarget(sn) - sn.v, -6 * dt, sn.acc * dt);
      sn.prog += sn.v * dt; posAt(sn.prog, abe.lat - 2.4, v1);
    } else if (sn.prog > abe.prog + 10) {
      // ch3 part 8: well ahead of him: she rides back along the course, on its outside (never straight over the key)
      sn.back = true;
      sn.v += clamp(refNow * sn.pace - sn.v, -6 * dt, sn.acc * dt);
      sn.prog -= sn.v * dt; posAt(sn.prog, -6.5, v1);
    } else {
      sn.back = true;
      v2.set(abe.x - Math.sin(abe.yaw) * 1.2 + Math.cos(abe.yaw) * -2.4, 0, abe.z - Math.cos(abe.yaw) * 1.2 - Math.sin(abe.yaw) * -2.4);
      const dx = v2.x - sn.x, dz = v2.z - sn.z, d = Math.hypot(dx, dz);
      // ch3 part 8: never slower than a walk as she closes in (d * 1.5 alone crawled, and she never quite got there)
      sn.v += clamp(clamp(d * 1.5, 2.5, refNow * sn.pace) - sn.v, -6 * dt, sn.acc * dt);
      const stepL = Math.min(d, sn.v * dt);
      v1.set(sn.x + (d > 1e-4 ? (dx / d) * stepL : 0), 0, sn.z + (d > 1e-4 ? (dz / d) * stepL : 0));
      sn.detT = (sn.detT || 0) + dt;
      if (d - stepL < 0.6 || (d < 1.5 && sn.detT > 4)) { v1.copy(v2); sn.mode = 'freeing'; sn.freeT = 0; sn.v = 0; sn.prog = abe.prog - 1.2; sn.back = false; sn.detT = 0; sn.lat = abe.lat - 2.4; say('sunny-there'); }
    }
    const ddx = v1.x - sn.x, ddz = v1.z - sn.z;
    if (ddx * ddx + ddz * ddz > 1e-6) sn.yaw += angDiff(Math.atan2(ddx, ddz), sn.yaw) * damp(6, dt);
    sn.x = v1.x; sn.z = v1.z; sn.t += dt;
  }
  function freeAbe(by) {
    const abe = byId.abe;
    tangle.phase = 'free'; tangle.by = by;
    lineMesh.visible = false; lineMesh.scale.setScalar(1); abe.h?.group.remove(lineMesh); scene.add(lineMesh);
    abe.mode = 'race'; abe.v = 1; abe.easy = true;   // (a little shaken: he takes the rest of it easy, and cheerful)
    { const rs = resc(); if (rs.mode === 'detour' || rs.mode === 'freeing') { rs.mode = 'escort'; rs.back = false; } }   // ch3 part 10: (whoever turned back rides home with him)
    S.whoop();
    if (abe.h) fx.spark?.(v1.set(abe.x, 0.6, abe.z), 14, 0xffe27a, 3);
    if (by === 'you') hud.toast('Fishing line <small>Into your satchel, for the bin at the pier</small>');
    say('freed', { by });
  }

  // ---------- home under the arch: a cheer for everyone ----------
  function finish(r) {
    finCount++;
    S.cheer();
    posAt(0, 0, v1); fx.spark?.(v1.setY(1.5), 18, 0xffe27a, 4);
    if (!r) {
      me.done = true; me.home = true; me.easeT = 0; me.place = finCount; me.time = +raceT.toFixed(2);
      hud.toast('A cheer for you! <small>Home under the arch</small>');
      say('home', { who: 'you', place: me.place, time: me.time, rings: me.rings, brushes: me.brushes, bumps: me.bumps });
      endRace();
      return;
    }
    r.done = true; r.place = finCount; r.finishT = raceT; r.mode = 'home'; r.coastTo = r.prog + 18 + finCount * 4; r.homeLat = [-4.5, -1.5, 1.5, 4.5, 0][finCount % 5];
    hud.toast(`A cheer for ${esc(r.name)}! <small>Home under the arch</small>`);
    say('home', { who: r.id, place: r.place, time: +raceT.toFixed(2) });
    if (riders.every((o) => o.done)) lastHomeT = raceT;
  }
  // you are home (or the race is called): the result
  function endRace(called = false) {
    if (called) { me.done = true; me.place = finCount + 1; me.time = 0; say('called', { place: me.place }); }
    clearMods();
    const rd = R(); if (rd) { const e = Math.max(0, me.e0 - TUNE.COST); rd.energy = Math.min(rd.energy, e); rd.saveEnergy?.(); }
    // the best (place, then time), kept per derby (ch3 part 10: the harder ones too)
    const best = ch3.ranch.best?.[tier];
    const isBest = me.time > 0 && (!best || me.place < best.place || (me.place === best.place && me.time < best.time));
    if (isBest) ch3.patchRanch({ best: { ...(ch3.ranch.best || {}), [tier]: { place: me.place, time: me.time } } });
    backEl.classList.add('hidden');
    // ch3 part 10: a derby after the chapter: the result, a cheer, and your best; then everyone rides home
    if (!storyRace()) {
      state = 'after'; afterT = 0; after = { step: 'tier', t: 0 };
      const b = ch3.ranch.best?.[tier];
      const head = me.place === 1 ? 'First across the arch!' : me.time > 0 ? `${ORD[me.place]} across the arch.` : 'Everyone\'s home.';
      const lines = [`<span class="ch3-p">${head}${me.time > 0 ? ` Time ${fmtTime(me.time)}.` : ''}</span>`];
      if (isBest && best) lines.push('<span class="ch3-p">A new best!</span>');
      if (b) lines.push(`<span class="ch3-p ch3-n">${esc(bestText(tier))}</span>`);
      C.paged?.([{ title: TIER.name, html: lines.join('') }], 'talk', null, { stay: true });   // (read at a gallop past the arch: shut only by a tap)
      say('result', { place: me.place, helped: me.helped, tier, time: me.time });
      return;
    }
    state = 'after'; afterT = 0; after = { step: me.place === 1 ? 'ribbon' : 'kind', t: 0 };
    if (me.place === 1) {
      ch3.patch({ derbyWon: true });
      showRibbon(true);
      C.paged?.([{ title: 'The blue ribbon', html: `<span class="ch3-pic">${EXTRA_SVG.ribbon || ''}</span><span class="ch3-p">First across the arch! The blue ribbon is pinned on your stallion's bridle.</span>` }], 'talk', null);
    } else {
      C.paged?.([{ title: C.parts.story?.PEOPLE?.hattie || 'Ma Hattie Marlow', html: `<span class="ch3-p ch3-q">"${esc((ch3.s.tries || 0) > 1 ? LINES.again : LINES.kind)}"</span>` }], 'talk', 'hattie');
    }
    say('result', { place: me.place, helped: me.helped });
  }
  function afterStep(dt) {
    if (!after) return;
    after.t += dt;
    const open = !!SY()?.open;
    if (after.step === 'ribbon') {
      // Jinx rides over once he is home, Abe is free (Sunny's part is what he has seen), and the others are home or
      // nearly (ch3 part 8: never waiting on anyone for ever; a word while you wait)
      if (!open && after.t > 1.5) {
        const all = riders.every((r) => r.done), settled = !TANGLE_ON.includes(tangle.phase);
        if (after.closed === undefined) { after.closed = after.t; if (!all || !settled) hud.toast('Everyone\'s riding home <small>Wait by the arch a moment</small>'); }
        if (!settled && after.t > TUNE.AFTER_CAP) settleTangle();
        const near = riders.every((r) => r.done || RACE - r.prog < TUNE.JINX_NEAR);
        if (byId.jinx.done && !TANGLE_ON.includes(tangle.phase) && (all || near || after.t - after.closed > TUNE.JINX_WAIT)) { after = { step: 'jinx', t: 0 }; byId.jinx.mode = 'come'; say('jinx-comes', { all }); }
      }
    } else if (after.step === 'jinx') {
      if (comeStep(dt) || after.t > 12) { after = { step: 'jinx-card', t: 0 }; jinxCard(); }
    } else if (after.step === 'jinx-card') {
      // ch3 part 10: then the chapter is done, and its ending card (js/ch3end.js)
      if (!open) { after = null; state = 'done'; leaveRace(); ch3.setStep('done'); say('done'); C.parts.end?.show?.(); }
    } else if (after.step === 'tier') {
      // ch3 part 10: the result read: the riders ride home and stay by the arch a while, as after the chapter's race
      if (!open && after.t > 0.4) { after = null; state = 'done'; leaveRace(); say('tier-done', { tier }); }
    } else if (after.step === 'kind') {
      // ch3 part 8: then a quick fade, and you are back at the line beside Ma Hattie (wherever the race was called), the
      // riders on the grid; the rest card is read there
      if (!open && after.t > 0.5) { after = { step: 'fade', t: 0 }; fadeEl.classList.remove('hidden'); void fadeEl.offsetWidth; fadeEl.classList.add('on'); }
    } else if (after.step === 'fade') {
      if (after.t >= 0.32 && !after.moved) {
        after.moved = true;
        resetTangle(); toGrid(); placeAtLine(); leaveRace();
        fadeEl.classList.remove('on'); setTimeout(() => fadeEl.classList.add('hidden'), 350);
      }
      // (a frame or two on, once you are seated where you were put: a card shuts by itself away from where it opened)
      if (after.moved && after.t >= 0.45) {
        after = { step: 'rest', t: 0 };
        C.paged?.([{ title: 'A short rest', html: '<span class="ch3-p">Your stallion catches its breath by the arch. Talk to Ma Hattie at the line to race again.</span>' }], 'talk', null);
      }
    } else if (after.step === 'rest') {
      if (!open && after.t > 0.3) {
        after = null;
        const rd = R(); if (rd) { rd.energy = 1; rd.saveEnergy?.(); }
        state = 'line'; fadeT = 0; talkable(true);
        say('line');
      }
    }
  }
  const TANGLE_ON = ['caught', 'helping', 'sunny', 'self'];
  // ch3 part 8: (a cap, should anything still hold Abe a good while after your finish) Sunny is there and he is free
  function settleTangle() {
    if (tangle.phase === 'caught') missed('late');
    if (tangle.phase === 'helping') { freeAbe('you'); return; }
    if (tangle.phase === 'self') { freeAbe('abe'); return; }
    if (tangle.phase !== 'sunny') return;
    const sn = resc(), abe = byId.abe;
    if (sn.mode === 'detour') { sn.prog = abe.prog - 1.2; sn.lat = abe.lat - 2.4; posAt(sn.prog, sn.lat, v1); sn.x = v1.x; sn.z = v1.z; sn.yaw = abe.yaw; sn.back = false; }
    freeAbe(sn.id); sn.mode = 'escort';
    say('settled');
  }
  // (back to the line after a race lost: nothing of the tangle stays on Pebblefin)
  function resetTangle() {
    if (tangle.phase !== 'none' && tangle.phase !== 'free') { lineMesh.visible = false; lineMesh.scale.setScalar(1); byId.abe.h?.group.remove(lineMesh); scene.add(lineMesh); }
    tangle.phase = 'none';
  }
  // you, beside Ma Hattie at the line (within TALK of her, turned to her, clear of the grid's front row)
  function placeAtLine() {
    const rd = R(); if (!rd || !lineSpot) return;
    posAt(LEN - LINE_BACK + 3, LINE_LAT - 3, v1);   // ch3 part 10: (beside her, about 4 m off; the grid's front row 4 m off)
    const yaw = Math.atan2(lineSpot.x - v1.x, lineSpot.z - v1.z);
    rd.warp?.(v1.x, v1.z, yaw);
    if (!mounted() && C.P?.pos) { C.P.pos.set(v1.x + Math.sin(yaw) * 1.5, SURF, v1.z + Math.cos(yaw) * 1.5); C.P.vel?.set(0, 0, 0); }
    me.prog = -(LINE_BACK - 3); me.s = wrapS(me.prog); me.lat = LINE_LAT - 3; me.home = false; me.done = false;
  }
  // ch3 part 8: home under the arch, you ride on a few metres past it and stop there, so the camera behind you is
  // clear of the arch's pennants (and the riders still coming home go round you)
  const EASE_S = 11;   // (and no further: a card shuts by itself 14 m from where it opened, js/ch3story.js LEAVE_R)
  function easeOn(dt) {
    const h = myH(), rd = R(); if (!h || !rd) return;
    project(h.pos.x, h.pos.z, me.s);
    if (PJ.d < TUNE.LOST_D) { me.s = PJ.s; me.lat = PJ.lat; me.prog = RACE + wrapD(PJ.s); }
    me.near = PJ.d < 12 && Math.abs(wrapD(me.s)) < 60;   // (still by the course past the arch: the riders coming home go round you)
    if (me.easeT < 0 || state !== 'after') return;
    me.easeT += dt;
    const past = wrapD(me.s);
    const inp = hooks.input || {}, steering = !SY()?.open && (Math.abs(inp.moveY || 0) > 0.1 || Math.abs((inp.moveX || 0) + (inp.lookX || 0)) > 0.1);
    if (past >= EASE_S || past < -20 || PJ.d > 12 || me.easeT > 6 || steering) { me.easeT = -1; setMods({ add: 0 }); return; }
    // (to the outside of the course, the camera's side: the riders still coming home pass on your other side)
    posAt(EASE_S + 3, clamp(me.lat, -3, 0), v1);
    rd.yaw = rd.yaw + angDiff(Math.atan2(v1.x - h.pos.x, v1.z - h.pos.z), rd.yaw) * damp(3, dt);
    setMods({ add: clamp((EASE_S - past) * 0.4 + 1.5, 1.5, 4.5) });
  }
  // Jinx rides over beside you, at the top
  const JINX_SIDE = 3.5, JINX_AHEAD = 1.8;
  function comeStep(dt) {
    const j = byId.jinx, h = myH(); if (!h) return true;
    const rd = R(), yaw = rd ? rd.yaw : 0;
    // ch3 part 8: a little ahead on your left, the side the ride camera sits (js/ride.js CAM_TOP_SIDE), so it frames you
    // both; on the right he was almost exactly behind you on the camera's line, only his hat showing
    v2.set(h.pos.x - Math.cos(yaw) * JINX_SIDE + Math.sin(yaw) * JINX_AHEAD, 0, h.pos.z + Math.sin(yaw) * JINX_SIDE + Math.cos(yaw) * JINX_AHEAD);
    const dx = v2.x - j.x, dz = v2.z - j.z, d = Math.hypot(dx, dz);
    j.v = Math.min(6, d * 1.2);
    const stp = Math.min(d, j.v * dt);
    if (d > 1e-4) { j.x += (dx / d) * stp; j.z += (dz / d) * stp; }
    const face = d > 1.5 ? Math.atan2(dx, dz) : yaw;   // ch3 part 8: (alongside, facing the way you face: Thunderfoot's body clear of yours)
    j.yaw += angDiff(face, j.yaw) * damp(5, dt);
    j.glance = d < 4 ? 1 : 0;
    return d < 0.8;
  }
  function jinxCard() {
    const q = (s) => `<span class="ch3-p ch3-q">"${esc(s)}"</span>`, n = (s) => `<span class="ch3-p ch3-n">${esc(s)}</span>`;
    const name = C.parts.story?.PEOPLE?.jinx || 'Jinx Tanner';
    const helped = ch3.s.helpedAbe === true;
    const pages = helped
      ? [{ title: name, html: n(LINES.rode) + q(LINES.stopped) }, { title: name, html: n(LINES.pause) + q(LINES.good) }, { title: name, html: n(LINES.tips) + q(LINES.hat) }]
      : [{ title: name, html: n(LINES.rode) + q(LINES.sunny) }, { title: name, html: n(LINES.pause) + n(LINES.tips) + q(LINES.hat) }];
    C.paged?.(pages, 'talk', 'jinx');
    audio.stare?.();
    say('jinx', { helped });
  }
  function leaveRace() {
    document.body.classList.remove('ch3-race'); raceEl.classList.add('hidden'); countEl.classList.add('hidden'); backEl.classList.add('hidden');
    hooks.topside?.setClear?.(0);
    for (const h of ST()?.wild || []) if (!h.owner) h.visible = true;
    clearMods();
  }

  // ---------- the blue ribbon: on the bridle from the win, on corral #1's gate once the chapter has ended ----------
  function showRibbon(won) {
    const h = myH(), told = step() === 'done', on = won && !told;
    if (ribbonGate) ribbonGate.visible = won && told;
    const bone = h?.s?.bones?.head;
    if (on && bone) {
      if (ribbonOn !== bone) { bone.add(ribbonMesh); pinRibbon(h, bone); ribbonOn = bone; }
      ribbonMesh.visible = !!h.visible;
    } else ribbonMesh.visible = false;
  }

  // where on the head: on its right cheek, by the cheek strap (found once on the skinned surface itself, a third of the way
  // from the head's bone to the lips, the point furthest out to the right), facing out, its size kept whatever the bone's.
  // ch3 part 8: the right, the side js/ride.js's camera sits at the top (CAM_TOP_SIDE), so it shows as you ride
  function pinRibbon(h, bone) {
    const mesh = h.s.mesh, pos = mesh?.geometry?.attributes?.position;
    h.group.updateMatrixWorld(true);
    if (!mesh || !pos || !mesh.getVertexPosition || !h.s.mouthAnchor) { ribbonMesh.position.copy(RIBBON_AT.pos); ribbonMesh.rotation.copy(RIBBON_AT.rot); return; }
    mesh.skeleton?.update?.();
    const hp = bone.getWorldPosition(new THREE.Vector3()), mp = h.s.mouthAnchor.getWorldPosition(new THREE.Vector3());
    const c = hp.clone().lerp(mp, 0.35), r = hp.distanceTo(mp) * 0.45;
    const left = new THREE.Vector3(-Math.cos(h.yaw), 0, Math.sin(h.yaw)), p = new THREE.Vector3(), best = new THREE.Vector3();   // (the side it goes on: the right)
    let bd = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      mesh.getVertexPosition(i, p); p.applyMatrix4(mesh.matrixWorld);
      if (p.distanceToSquared(c) > r * r) continue;
      const d = p.dot(left) - p.distanceTo(c) * 0.15; if (d > bd) { bd = d; best.copy(p); }
    }
    if (bd === -Infinity) { ribbonMesh.position.copy(RIBBON_AT.pos); ribbonMesh.rotation.copy(RIBBON_AT.rot); return; }
    best.addScaledVector(left, 0.035);
    ribbonMesh.position.copy(bone.worldToLocal(best));
    const bq = bone.getWorldQuaternion(new THREE.Quaternion()), bs = bone.getWorldScale(new THREE.Vector3());
    const wq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), left);
    ribbonMesh.quaternion.copy(bq.invert().multiply(wq));
    ribbonMesh.scale.set(1 / (bs.x || 1), 1 / (bs.y || 1), 1 / (bs.z || 1));
  }

  // ---------- the order strip ----------
  let order = '';
  const rows = [...riders.map((r) => ({ id: r.id, r })), { id: 'you', r: me }];   // (one list, put in order again each time)
  const byOrder = (a, b) => (a.done && b.done ? a.place - b.place : a.done ? -1 : b.done ? 1 : b.prog - a.prog);
  function standings() {
    for (const o of rows) { o.done = o.r.done; o.place = o.r.place; o.prog = o.r === me ? me.prog : hp(o.r); }
    return rows.sort(byOrder);
  }
  function paintStrip(force = false) {
    const list = standings(), key = list.map((o) => o.id).join(',');
    const lap = clamp(Math.floor(Math.max(0, me.prog) / LEN) + 1, 1, laps);
    const lt = `Lap ${lap}/${laps}`; if (lapEl.textContent !== lt) lapEl.textContent = lt;
    if (key === order && !force) return;
    order = key;
    for (const o of list) { strip.appendChild(chips[o.id]); chips[o.id].classList.toggle('done', o.done); }
    strip.setAttribute('aria-label', 'The order: ' + list.map((o, k) => `${k + 1}. ${o.id === 'you' ? 'you' : NAMES[o.id]}`).join(', '));
  }

  // ---------- BUBBLE's words in a race: the item you hold, and HELP at the tangle ----------
  C.act.add({ id: 'derby-help', word: 'HELP', label: 'Help Little Abe', prio: 3,
    near() { return state === 'race' && tangle.phase === 'caught' && tangle.entered && !me.done ? 0 : null; },
    run() { help(); } });
  let itemWord = 'GRAPES';
  const itemRow = C.act.add({ id: 'derby-item', word: 'GRAPES', label: 'Use your item', prio: 2,
    near() { if (state !== 'race' || !me.item || me.done) return null; const w = ITEMS[me.item].word; if (w !== itemWord) { itemWord = w; itemRow.word = w; } return 0.001; },
    run() { useItem(); } });

  // ---------- the camera: high over you, 55 degrees down, leaning into turns, higher on the straights ----------
  let camLean = 0;
  function camFor(h, rider, yaw, speed, steerK, cam) {
    if (!(state === 'count' || state === 'race' || state === 'lineup' || (state === 'after' && afterT < 2))) return false;
    const calm = C.calm();
    const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
    const straight = 1 - clamp(bendAt(me.s) * 70, 0, 1);
    camLean += ((calm ? 0 : -steerK * TUNE.CAM_LEAN) - camLean) * 0.08;
    const up = TUNE.CAM_UP + TUNE.CAM_UP_STRAIGHT * straight;
    const lx = fwdZ * camLean, lz = -fwdX * camLean;   // (to the right of your heading as you steer right: the view leans in)
    const lead = speed / TUNE.CAM_RATE * 0.9;   // (the follow lags by speed / rate: aim that far ahead, so it sits where it should)
    camAt.set(rider.x - fwdX * (TUNE.CAM_BACK - lead) + lx * 0.5, rider.y + up, rider.z - fwdZ * (TUNE.CAM_BACK - lead) + lz * 0.5);
    const ahead = up / Math.tan(TUNE.CAM_DOWN * Math.PI / 180);
    camLook.set(camAt.x + fwdX * ahead + lx, rider.y, camAt.z + fwdZ * ahead + lz);
    cam.want(camAt, camLook, 0, TUNE.CAM_RATE, rider);
    return true;
  }

  // ---------- ch3 part 10: the Tidal Crown's night (js/waterville.js and js/surface.js setNight), lanterns on ----------
  let nightK = 0, nightSet = -1, raceK = 0;
  let lineFarT = 0;   // (a derby picked but not ridden: how long you have been well away from the line)
  function nightStep(dt) {
    const on = state === 'lineup' || state === 'count' || state === 'race' || state === 'after', want = TIER.night && on ? 1 : 0;
    if (raceK !== (on ? 1 : 0)) { raceK = clamp(raceK + (on ? dt : -dt), 0, 1); C.world?.setRace?.(raceK); }   // (the sand's ripples)
    if (want && state === 'lineup' && fadeT >= 0.3) nightK = 1;   // (under the lining-up fade: night at once)
    else nightK = clamp(nightK + (want ? 1 : -1) * dt * (want ? 1.5 : 0.5), 0, 1);
    if (Math.abs(nightK - nightSet) > 1e-3 || (nightK === 0 && nightSet !== 0)) { nightSet = nightK; C.world?.setNight?.(nightK); hooks.topside?.setNight?.(nightK); lampLit(nightK); }
    drawLanterns(nightK);
  }
  // the derby board's picks: a tap (or Enter on one), or the keys 1, 2, 3 while the card shows them
  const pickEv = (e) => {
    const b = e.target.closest?.('#ch3-tier-pick button'); if (!b) return;
    if (e.type === 'click' && e.detail !== 0) return;
    e.preventDefault(); e.stopPropagation(); choose(b.dataset.tier);
  };
  const storyText = document.getElementById('story-text');
  storyText?.addEventListener('pointerdown', pickEv); storyText?.addEventListener('click', pickEv);
  window.addEventListener('keydown', (e) => {
    if (!active || !document.getElementById('ch3-tier-pick') || !SY()?.open || !hooks.input?.enabled) return;
    const i = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code);
    if (i >= 0) { e.preventDefault(); choose(TIER_IDS[i % 3]); }
  });
  if (!document.getElementById('ch3-tier-css')) { const st = document.createElement('style'); st.id = 'ch3-tier-css'; st.textContent = TIER_CSS; document.head.appendChild(st); }
  // its mark (as the rules board's: read only if tapped; Tab and Enter on keys), from the chapter's end
  let boardRow = false;
  function addBoardRow() {
    if (boardRow || !DB || !C.act?.add) return;
    boardRow = true;
    const at = new THREE.Vector3(DB.x, -0.3, DB.z + 1.2), top = new THREE.Vector3(DB.x, 3.9, DB.z);
    C.act.add({
      id: 'derby-board', word: null, label: 'Read the derby board', glyph: 'board',
      near(p) { if (step() !== 'done' || !(state === 'off' || state === 'done' || state === 'line')) return null; const dx = p.pos.x - at.x, dy = p.pos.y - at.y, dz = p.pos.z - at.z, d2 = dx * dx + dy * dy + dz * dz; return d2 < 36 ? Math.sqrt(d2) : null; },
      run() { openBoard(); },
      mark(out) { out.copy(top); return true; },
    });
  }

  // ---------- each frame ----------
  function enterDerbyDay() {
    if (!ok) return;
    dress(true);
    hattieToLine(true);
    takeRiders(true); toGrid(); talkable(true);
    state = 'line';
  }
  // the derby was won and the page left before Jinx had his say: you are past the arch in the saddle, everyone home, and he
  // rides over (then the chapter's ending), never a second race
  function resumeWin() {
    enterDerbyDay();
    const rd = R(), h = myH();
    if (!rd || !h || !ch3.ranch.stallion) return;
    rd.mount?.(null, { seated: true });
    posAt(EASE_S, -1.5, v1); sample(EASE_S); rd.warp?.(v1.x, v1.z, Math.atan2(Q.tx, Q.tz));   // (where you came to rest after the race: past the arch, clear of its posts)
    me.prog = RACE + EASE_S; me.s = EASE_S; me.lat = -1.5; me.home = false;
    if (C.P?.pos) { C.P.pos.set(h.pos.x, h.pos.y + 0.5, h.pos.z); C.P.vel?.set(0, 0, 0); C.P.yaw = h.yaw; }
    for (const r of riders) r.done = true;
    me.done = true; me.easeT = -1;
    state = 'after'; afterT = 3; after = { step: 'ribbon', t: 0 };
    say('resume-win');
  }
  function update(dt, P, time, camera) {
    now = time;
    if (!active || !ok) return;
    camRef = camera;
    t += dt;
    const st = step();
    // derby day begins (supper's over: a new day, and your stallion fresh for it)
    // (once the supper card is shut, behind a fade: nobody you are looking at is gone the moment it opens)
    if (state === 'off' && st === 'derby' && !cut && !SY()?.open) fadeCut(() => {
      if (state !== 'off') return;
      C.parts.mend?.homeNow?.(); enterDerbyDay();
      const rd = R(); if (rd) { rd.energy = 1; rd.saveEnergy?.(); }
    });
    if (cut && dt > 0) cutStep(dt);
    nightStep(dt);   // ch3 part 10: the Tidal Crown's night, in and out
    if (boardMesh) boardMesh.visible = st === 'done';   // ch3 part 10: the derby board, from the chapter's end
    if (state === 'off') { if (dressed !== (st === 'done')) dress(st === 'done'); if (dressed) drawDressing(dt, camera); showRibbon(ch3.s.derbyWon); return; }
    // ch3 part 10: a derby picked on the board but not ridden: well away from the line, the riders go about their day
    if (state === 'line' && st === 'done') {
      lineFarT = Math.hypot(P.pos.x - (lineSpot?.x || 0), P.pos.z - (lineSpot?.z || 0)) > 90 ? lineFarT + dt : 0;
      if (lineFarT > 4) { takeRiders(false); hattieToLine(false); talkable(true); state = 'off'; lineFarT = 0; say('line-left'); }
    }
    if (!cut) hattieToLine(state !== 'done' || ridersOut);
    // the clear sea is drawn after the ink (js/inkstyle.js isAfter), so its program is a different one: built now, once,
    // at the line, rather than in the frame the 3-2-1 starts (js/warm.js through main.js's rewarm hook)
    if (!clearWarm && dt > 0 && hooks.rewarm && hooks.topside?.setClear) { clearWarm = true; const k = hooks.topside.clear || 0; hooks.topside.setClear(1); hooks.rewarm(); hooks.topside.setClear(k); }
    // a tip, once: Ma Hattie starts the race at the line
    if (state === 'line' && mounted() && lineSpot && Math.hypot(P.pos.x - lineSpot.x, P.pos.z - lineSpot.z) < 22 && !SY()?.open) C.tip?.('tip-line', 'Ma Hattie Marlow <small>Talk to her at the line to start the race.</small>');
    // lining up: the fade, then everyone on the grid, then the 3-2-1
    if (state === 'lineup') {
      fadeT += dt;
      if (fadeT >= 0.32 && fadeT - dt < 0.32) { placeMe(); toGrid(); }
      if (fadeT >= 0.4) { fadeEl.classList.remove('on'); if (fadeT >= 0.75) { fadeEl.classList.add('hidden'); startCount(); } }
    }
    if (state === 'count') { count(dt); if (dt > 0) myRace(dt, P); }
    if (state === 'race') {
      raceT += dt;
      if (raceT > 0.8 && !countEl.classList.contains('hidden')) countEl.classList.add('hidden');
      myRace(dt, P);
      tangleSetup();
      tangleStep(dt);
      // the race is called a while after the last rider is home (sat still, or far off): you are last, kindly
      if (!me.done && ((lastHomeT >= 0 && raceT - lastHomeT > TUNE.TIMEOUT) || raceT > TUNE.CAP)) {
        // ch3 part 8: every rider gets a cheer, last place too: called where you are, the cheer first, Ma Hattie's card after it
        if (cheerT < 0) {
          cheerT = raceT; backEl.classList.add('hidden'); S.cheer(); fx.spark?.(v1.set(P.pos.x, 1.2, P.pos.z), 18, 0xffe27a, 4);
          hud.toast('A cheer for you! <small>Every rider gets one, last place too</small>');
        } else if (raceT - cheerT > 2.2) endRace(true);
      }
    }
    // Ma Hattie is not talked to mid-race (her TALK would take BUBBLE from your item as you pass the line)
    const hf = CB()?.folk?.hattie, busy = state === 'lineup' || state === 'count' || state === 'race';
    if (hf) { if (busy && hf.room !== noRoom) { roomWas = hf.room; hf.room = noRoom; } else if (!busy && hf.room === noRoom) hf.room = roomWas; }
    // the riders
    if (ridersOut && dt > 0) {
      for (const r of riders) {
        if (state === 'line' || state === 'lineup' || state === 'count' || r.mode === 'wait') { if (r.mode !== 'wait') r.mode = 'wait'; r.v = 0; r.t += dt; const g = gridSlot(r.grid[0], r.grid[1]); if (g && state !== 'line') { r.x = g.x; r.z = g.z; r.yaw = g.yaw; } }
        else if (r.mode === 'come') comeStep(0);   // (moved in afterStep)
        else riderStep(r, dt, P);
        placeRider(r, dt);
      }
    }
    // ch3 part 8: the tangle goes on after you are home (Sunny frees Abe, or he wriggles free), so everyone gets home
    if (state === 'after' || (state === 'done' && ridersOut)) tangleStep(dt);
    if (state === 'race' || state === 'after') for (const r of riders) if (r.mode === 'tangled' && r.h) { r.h.speed = 0.1; r.h.turn = Math.sin(t * 3) * 0.3; }
    if (state === 'race' || state === 'count') paintStrip();
    const stripOff = !!SY()?.open || !document.body.classList.contains('ch3-race'); if (raceEl.classList.contains('hidden') !== stripOff) raceEl.classList.toggle('hidden', stripOff);
    if (state === 'done' && me.home && ridersOut) easeOn(dt);
    if (state === 'after') { afterT += dt; if (me.home) easeOn(dt); afterStep(dt); }
    if (state === 'after' && afterT > 2 && document.body.classList.contains('ch3-race')) leaveRace();
    // after the chapter's race: the riders stay a while by the arch, then go about their day once you are well away
    if (state === 'done' && ridersOut && Math.hypot(P.pos.x - (lineSpot?.x || 0), P.pos.z - (lineSpot?.z || 0)) > 70) { takeRiders(false); hattieToLine(false); }
    drawDressing(dt, camera);
    showRibbon(ch3.s.derbyWon);
  }
  // the dressing: rings flash, crates bob and come back, jellies drift and bob, walls wobble
  function drawDressing(dt, camera) {
    if (!dressed) return;
    const calm = C.calm();
    RINGS.forEach((rg, i) => {
      rg.flash = Math.max(0, rg.flash - dt * 2.5);
      posAt(rg.s, rg.lat, v1); sample(rg.s);
      const bob = calm ? 0 : Math.sin(t * 1.4 + i) * 0.05;
      eu.set(0, Math.atan2(Q.tx, Q.tz), 0); q1.setFromEuler(eu);
      ringMesh.setMatrixAt(i, m4.compose(v1.set(v1.x, -0.55 + bob, v1.z), q1, sc.setScalar(1 + rg.flash * 0.15)));
    });
    ringMesh.instanceMatrix.needsUpdate = true;
    CRATES.forEach((c, i) => {
      c.back = Math.max(0, c.back - dt);
      posAt(c.s, c.lat, v1);
      const sz = c.back > 0 ? (c.back < 0.6 ? 1 - c.back / 0.6 : 0) : 1;   // (taken: gone, and back again over its last 0.6 s)
      eu.set(calm ? 0 : Math.sin(t * 1.3 + i) * 0.08, i * 1.1 + (calm ? 0 : t * 0.2), 0); q1.setFromEuler(eu);
      crateMesh.setMatrixAt(i, m4.compose(v1.set(v1.x, -0.05 + (calm ? 0 : Math.sin(t * 1.7 + i * 2) * 0.06), v1.z), q1, sc.setScalar(Math.max(0.001, sz))));
    });
    crateMesh.instanceMatrix.needsUpdate = true;
    JELLIES.forEach((j, i) => {
      if (!jOn(j)) { posAt(j.s, j.c, v1); jellyMesh.setMatrixAt(i, m4.compose(v1.set(v1.x, j.y, v1.z), q1.identity(), sc.setScalar(0))); return; }   // ch3 part 10: (the night race's extras)
      j.cool = Math.max(0, j.cool - dt); j.squish = Math.max(0, j.squish - dt * 2);
      j.lat = clamp(j.c + (calm ? 0 : Math.sin(t * j.w * 0.4 + j.ph)) * j.a, -6, 6);
      posAt(j.s, j.lat, v1); j.x = v1.x; j.z = v1.z;
      const pulse = calm ? 1 : 1 + Math.sin(t * 2.4 + j.ph) * 0.08;
      eu.set(0, j.ph + t * (calm ? 0 : 0.2), 0); q1.setFromEuler(eu);
      jellyMesh.setMatrixAt(i, m4.compose(v1.set(j.x, j.y + (calm ? 0 : Math.sin(t * 1.2 + j.ph) * 0.12), j.z), q1, sc.set(pulse * (1 + j.squish * 0.3), (2 - pulse) * (1 - j.squish * 0.3), pulse * (1 + j.squish * 0.3))));
    });
    jellyMesh.instanceMatrix.needsUpdate = true;
    if (!bounded) { bounded = true; for (const mm of [ringMesh, crateMesh, jellyMesh]) mm.computeBoundingSphere(); jellyMesh.boundingSphere.radius += 8; }   // (from where they really are, the jellies' drift too)
    let anyWall = false;
    WALLS.forEach((w, wi) => {
      if (w.on) { w.t += dt; if (w.t > TUNE.WALL_LIFE) popWall(w); }
      for (let k = 0; k < WB; k++) {
        const o = wallOff[k], idx = wi * WB + k;
        if (!w.on) { wallMesh.setMatrixAt(idx, m4.makeScale(0, 0, 0)); continue; }
        anyWall = true;
        const grow = clamp(w.t / 0.3, 0, 1) * clamp((TUNE.WALL_LIFE - w.t) / 0.6, 0, 1), wob = calm ? 1 : 1 + Math.sin(t * 5 + o[4]) * 0.1;
        v1.set(o[0], o[1], o[2]).applyAxisAngle(v3.set(0, 1, 0), w.yaw + Math.PI / 2);
        wallMesh.setMatrixAt(idx, m4.compose(v2.set(w.x + v1.x, 0.05 + v1.y, w.z + v1.z), q1.identity(), sc.setScalar(o[3] * grow * wob)));
      }
    });
    wallMesh.visible = anyWall;
    if (anyWall) wallMesh.instanceMatrix.needsUpdate = true;
  }

  Object.assign(api, {
    begin() {
      active = true; t = 0;
      if (!ok) return;
      addBoardRow();   // ch3 part 10
      const st = step();
      state = 'off'; after = null; cut = null;
      if (st === 'derby') { if (ch3.s.derbyWon) resumeWin(); else enterDerbyDay(); }
      else dress(st === 'done');
      showRibbon(ch3.s.derbyWon);
    },
    end() {
      active = false;
      leaveRace(); fadeEl.classList.add('hidden'); fadeEl.classList.remove('on');
      if (ridersOut) takeRiders(false);
      state = 'off'; cut = null;
    },
    update, pagesFor, camFor,
    // (for tests)
    state() {
      return { tier, laps, night: +nightK.toFixed(2), state, prog: +me.prog.toFixed(2), s: +me.s.toFixed(2), lat: +me.lat.toFixed(2), d: +me.d.toFixed(2), done: me.done, place: me.place, time: me.time, rings: me.rings, brushes: me.brushes, bumps: me.bumps, item: me.item, helped: me.helped, raceT: +raceT.toFixed(2),
        tangle: { phase: tangle.phase, entered: tangle.entered, by: tangle.by, prog: +tangle.prog.toFixed(1) }, after: after ? after.step : null,
        riders: riders.map((r) => ({ id: r.id, prog: +r.prog.toFixed(2), lat: +r.lat.toFixed(2), v: +r.v.toFixed(2), mode: r.mode, done: r.done, place: r.place, x: +r.x.toFixed(2), z: +r.z.toFixed(2) })),
        order: standings().map((o) => o.id), LEN: +LEN.toFixed(2), word: C.act.word };
    },
    // ch3 part 10: the '?' after the chapter: the derby board
    goalHtml: (e) => `<span class="ch3-p">The derby board at the pier: the Reef Cup and the Tidal Crown.</span>`,
    lineUp: () => lineUp(),
    // ch3 part 10: the derbies after the chapter (for tests: the board's picks as a tap makes them)
    TIERS, TIER_IDS, NORTH2, choose, openBoard, enterTier, setTier, boardPages, board: DB, boardMesh, lanterns: LANTERNS, lanternCore, lanternGlow, kelpGateMesh, float2Mesh,
    startNow() { if (state === 'off' && step() === 'derby') enterDerbyDay(); if (state !== 'line') return false; lineUp(); return true; },
    brush, wobble, help, useItem, giveItem(it) { me.item = it; },
    catchAbe: (at) => catchAbe(at ?? LEN + TUNE.TANGLE_S),
    riders, RINGS, CRATES, BARS, JELLIES, LANES, LEN, gridAt, lineSpot, posAt: (s, lat) => { posAt(s, lat, v1); return { x: v1.x, z: v1.z }; },
    sample: (s) => { sample(s); return { ...Q }; }, project: (x, z, s) => ({ ...project(x, z, s) }), inLane: (x, z) => !!inLane(x, z), inKelp: (x, z, d) => inKelp(x, z, d),
    meshes, ribbonMesh, ribbonGate, lineMesh, kelpCount: kelpAt.length, me,
  });
  Object.defineProperties(api, {
    racing: { get: () => state === 'count' || state === 'race' || state === 'lineup' },
    stateName: { get: () => state },
    busy: { get: () => state === 'lineup' || state === 'count' || state === 'race' || state === 'after' },   // (js/ride.js: a worn-out stallion waits for the result)
    tierNow: { get: () => tier }, raceLen: { get: () => RACE }, nightK: { get: () => nightK },   // ch3 part 10
  });
  return api;
}
