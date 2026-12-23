// The sea snails (build-plan part 9; docs/CHAPTER3.md "Side quest: sea snails", "Care, chores and choices", "What gets
// saved", "Replay chapter three"). Hollis Quill keeps sea snails, and Pip and Tumble have been asking for one. Eight are
// out in the lagoon, each a small coloured shell with a curious face: on rocks, under the grape flats' ledges, in the
// tide pools, one in the Wet Barn. It is optional, and never needed to finish the chapter.
//   finding     gentle hands: you never pull a snail off a rock. Hold still within 1.2 m of one (under 0.3 m/s) for
//               1.5 s and it curls up and lets go on its own; swimming off cancels it, and it uncurls, nothing hurt.
//               A snail pip by the air bar while you carry any (they are saved in ch3.snailsCarried).
//   giving      talk to Hollis while carrying: the kids name each one ("Gumdrop", "Captain", "Sir Slime", ...), the card
//               shows how to keep it right in pictures, it goes into the tank on Hollis's porch rail (visible from the
//               water), and Hollis pays 5 pearl shells per snail, once per snail ever (ch3paid, across replays).
//   Old Wanderer  one of the 8: a big, old mama in the first snail pool with her tiny babies on the rocks round her.
//               The same hold-still, but she stays put and her babies curl round her; she counts as found (pays 5
//               once), and BUBBLE reads LEAVE HER: Pip or Tumble (the nearer, or on the next card) pipes up.
//   all 8       Pip and Tumble give you one of Gumdrop's babies: you pick its name tag (three suggestions, nothing typed),
//               it lives in the tank and waves an eyestalk when you swim past; Pip carves a snail-shell charm for your
//               saddle; Tumble and Hollis have the last word, looking out at the snail pools.
//   the ranch   colourful sea slugs graze on the corral posts.
// Every spoken line is the design's, word for word. Nothing scolds; nothing can be failed.
//   createSnails(C) -> { begin, end, update, pagesFor(id, q), goalHtml(esc), state(), TUNE, spots,
//                        and for tests: pickNow(id), findNow(), leaveNow(), giveNow(), nameBaby(i) }
// Saved (js/ch3state.js API only): ch3.snailsCarried, ranch.snailsGiven (in the order given: the kids' names go by it),
// ranch.wandererFound, ch3paid (pay), and in ch3.talked: 'tip-snail', 'mama' (the kids' line heard), 'baby-0..2' (the
// baby's name tag). Replay 3 deletes ch3 and ranch: the snails are back in their spots, the tank empty; ch3paid stays.
// Everything is made at create time (one instanced mesh each for the shells, the soft bodies, the eyestalks and the
// slugs; the tank's frame, glass and tag; the charm); no lights; nothing allocated per frame.
import * as THREE from '../vendor/three.module.min.js';
import { mergeColored, clamp, damp } from './util.js';
import { floorY } from './world.js';
import { SNAILS } from './ch3state.js';
import { LINES, PEOPLE } from './ch3story.js';

const TAU = Math.PI * 2;
const INK = '#10283c';
// the kids name them in the order they come (the design's three first; the rest proposed)
export const KEPT_NAMES = ['Gumdrop', 'Captain', 'Sir Slime', 'Pebble', 'Doodle', 'Sprinkles', 'Marigold'];
// the baby's name tag: one of these (proposed; nothing typed)
export const BABY_NAMES = ['Jellybean', 'Gumball', 'Sugarplum'];
// the words (docs/CHAPTER3.md "Side quest: sea snails"; nothing here is ours)
export const SNAIL_LINES = {
  mama: 'That one\'s a mama, she lives here!',
  lonely: 'Is the mama lonely out there?',
  home: 'Nope. She\'s home.',
};
// each snail's colours (shell, its stripe's tint on the shell, soft body); s8 is Old Wanderer: big, old, sun-faded
const LOOK = {
  s1: { shell: '#ff6f8e', body: '#ffc7a6', label: 'coral pink' },
  s2: { shell: '#ffc22a', body: '#ffd0a0', label: 'sunny yellow' },
  s3: { shell: '#9d6ae6', body: '#f2c4e8', label: 'lilac' },
  s4: { shell: '#2fc9a6', body: '#ffcfa8', label: 'mint' },
  s5: { shell: '#ff7d2e', body: '#ffd3b0', label: 'tangerine' },
  s6: { shell: '#3f8fff', body: '#ffc9b0', label: 'sky blue' },
  s7: { shell: '#ee4468', body: '#ffd2bc', label: 'rose' },
  s8: { shell: '#c29a58', body: '#e8c9a4', label: 'old gold' },
};
const BABY_TINTS = ['#ff8fb0', '#ffd24a', '#b394ff', '#5fdcbc', '#ffa66a', '#7fb4ff'];   // Old Wanderer's little ones
const SLUG_TINTS = ['#b06cff', '#ffcf3a', '#5fb8ff', '#ff6fae', '#7fe07a', '#ff9a4a'];

const CSS = `
#ch3-snail-pips { display: inline-flex; align-items: center; gap: 2px; margin-left: 8px; font-weight: 700; color: #fff; text-shadow: 0 1px 0 rgba(6, 34, 74, 0.5); }
#ch3-snail-pips.hidden { display: none; }
#ch3-snail-pips svg { width: 26px; height: 22px; display: block; }
#ch3-snail-pips b.hidden { display: none; }
#ch3-snail-pips.pop svg { animation: ch3pip 0.35s ease-out; }
@media (prefers-reduced-motion: reduce) { #ch3-snail-pips.pop svg { animation: none; } }
#story .ch3-snail-pic { display: block; margin: 0 0 6px; }
#story .ch3-snail-pic svg { display: block; width: min(100%, 300px); height: auto; margin: 0 auto; border-radius: 10px; }
#story .ch3-snail-tag { display: inline-flex; align-items: center; gap: 6px; margin: 0 0 4px; padding: 2px 10px; border-radius: 999px; background: #f4e7c8; color: #10283c; font-weight: 700; }
#story .ch3-snail-namers { display: flex; align-items: center; gap: 2px; margin: 0 0 4px; color: #fff; font-weight: 700; }
#story .ch3-snail-namers svg { width: 30px; height: 32px; display: block; }
#story .ch3-snail-namers b { margin-left: 6px; }
#story .ch3-snail-pay { display: inline-flex; align-items: center; gap: 4px; margin-left: 8px; color: #ffd9f2; font-weight: 700; }
#story .ch3-snail-tally { display: flex; flex-wrap: wrap; align-items: center; gap: 3px; margin: 2px 0 6px; }
#story .ch3-snail-tally svg { width: 26px; height: 22px; display: block; }
#story .ch3-snail-tally svg.off { opacity: 0.3; }
#ch3-baby-pick { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0 2px; pointer-events: auto; }
#ch3-baby-pick button { min-width: 92px; min-height: 46px; padding: 0 14px; border-radius: 999px; border: 2px solid #fff; background: linear-gradient(180deg, #ffe9a6, #f0a43a); color: #10283c; font: 700 17px/1 inherit; font-family: inherit; cursor: pointer; touch-action: manipulation; }
#ch3-baby-pick button:focus-visible { outline: 3px solid var(--sun, #ffd766); outline-offset: 2px; }
`;

// ---------- our own pictures (flat SVG, the satchel's style) ----------
// a snail at (x, y), facing right, s its size (1: about 40 px long)
function snailG(x, y, s, shell, body, curl = 0, flip = false) {
  const st = (curl ? 0.35 : 1);
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">`
    + `<path d="M-20 4c0-5 8-7 18-7h9c7 0 11 4 11 8 0 3-2 4-5 4H-16c-3 0-4-2-4-5z" fill="${body}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`
    + `<g stroke="${INK}" stroke-width="1.6" stroke-linecap="round"><path d="M13 -2l${3 * st} ${-11 * st}M17 -1l${7 * st} ${-9 * st}"/></g>`
    + `<circle cx="${13 + 3 * st}" cy="${-2 - 11 * st}" r="3.4" fill="#fff" stroke="${INK}" stroke-width="1.4"/><circle cx="${17 + 7 * st}" cy="${-1 - 9 * st}" r="3.4" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`
    + `<circle cx="${14 + 3 * st}" cy="${-2 - 11 * st}" r="1.6" fill="${INK}"/><circle cx="${18 + 7 * st}" cy="${-1 - 9 * st}" r="1.6" fill="${INK}"/>`
    + `<path d="M18 4c1.5 1.4 3.5 1.4 5 0" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/><circle cx="21.5" cy="2.4" r="1.4" fill="#ff9aa8" opacity="0.8"/>`
    + `<circle cx="-4" cy="-8" r="12.5" fill="${shell}" stroke="${INK}" stroke-width="1.9"/>`
    + `<path d="M-4 -8m-1.5 0a1.5 1.5 0 1 1 3 0a4 4 0 1 1 -7 -1a7 7 0 1 1 13 2a10 10 0 1 1 -17 -5" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>`
    + `<path d="M-13 -14a11 11 0 0 1 9 -5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.55"/>`
    + '</g>';
}
// ch3 part 9 fix: a kid's face (Pip, Tumble: their own colours from js/cowboys.js), for the naming pages: who names it
function kidFace(body, hat, bandana) {
  return `<svg viewBox="-16 -20 32 34" aria-hidden="true">`
    + `<path d="M-10 9c2 3 18 3 20 0" fill="none" stroke="${bandana}" stroke-width="4" stroke-linecap="round"/>`
    + `<ellipse cx="0" cy="0" rx="11" ry="10.5" fill="${body}" stroke="${INK}" stroke-width="1.6"/>`
    + `<path d="M0 -3c-3-4-8-3-8 2 0 5 4 9 8 9s8-4 8-9c0-5-5-6-8-2z" fill="#fff"/>`
    + `<circle cx="-3.4" cy="0" r="1.6" fill="${INK}"/><circle cx="3.4" cy="0" r="1.6" fill="${INK}"/>`
    + `<path d="M-2.4 3.2l2.4 2.6 2.4-2.6z" fill="#ffa63a" stroke="${INK}" stroke-width="0.9" stroke-linejoin="round"/>`
    + `<ellipse cx="0" cy="-10" rx="13" ry="2.6" fill="${hat}" stroke="${INK}" stroke-width="1.4"/>`
    + `<path d="M-7 -10.5c0-6 2-8 7-8s7 2 7 8z" fill="${hat}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`
    + `<path d="M-6.6 -12h13.2" stroke="#fff" stroke-width="1.6"/>`
    + '</svg>';
}
const NAMERS = `<span class="ch3-snail-namers">${kidFace('#86aaf5', '#ef7fa8', '#ffd23f')}${kidFace('#58c0c8', '#7fcf6a', '#ff8a3a')}<b>Pip and Tumble</b></span>`;
export const SNAIL_PIP = (shell = '#ff7f98', body = '#ffe2cf') => `<svg viewBox="-24 -26 52 40" aria-hidden="true">${snailG(0, 4, 0.92, shell, body)}</svg>`;
// the tank: sand, a flat rock, a sprig of sea lettuce, clean water; snails inside (list of { shell, body, name })
function tankSvg(list, opts = {}) {
  const sn = list.slice(0, 9).map((o, i) => snailG(48 + (i % 5) * 26 + (i >= 5 ? 13 : 0), i >= 5 ? 74 : 98, 0.55, o.shell, o.body, 0, i % 2 === 1)).join('');
  const tags = opts.tag ? `<g><rect x="132" y="104" width="52" height="14" rx="4" fill="#f4e7c8" stroke="${INK}" stroke-width="1.3"/><text x="158" y="114.5" font-size="9" font-weight="700" text-anchor="middle" fill="${INK}" font-family="system-ui, sans-serif">${opts.tag}</text></g>` : '';
  return `<svg viewBox="0 0 200 124" role="img" aria-label="${opts.label || 'The tank on the porch rail: sand, a flat rock, a sprig of sea lettuce and clean water'}">`
    + '<rect width="200" height="124" fill="#ffe6b0"/><rect y="0" width="200" height="40" fill="#ffd28a"/>'
    + `<rect x="8" y="112" width="184" height="10" fill="#b08a62" stroke="${INK}" stroke-width="1.6"/>`
    + `<rect x="24" y="22" width="152" height="90" rx="4" fill="#bff0ff" stroke="${INK}" stroke-width="2.4"/>`
    + '<path d="M26 30h148" stroke="#ffffff" stroke-width="2" opacity="0.8"/>'
    + `<path d="M26 98c20-6 40 2 60-2s50-6 88 0v12H26z" fill="#f2d79a" stroke="${INK}" stroke-width="1.4"/>`
    + `<path d="M118 100c2-9 26-11 34-4 2 3 0 6-4 6h-26c-3 0-5-1-4-2z" fill="#9aa1ab" stroke="${INK}" stroke-width="1.5"/>`
    + `<path d="M40 102c-4-12 2-22-4-32M40 102c4-10 12-14 10-26M40 102c-8-6-14-10-14-20" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>`
    + '<path d="M40 102c-4-12 2-22-4-32M40 102c4-10 12-14 10-26M40 102c-8-6-14-10-14-20" fill="none" stroke="#7fd06a" stroke-width="2.6" stroke-linecap="round"/>'
    + sn + tags + '</svg>';
}
// the right food: the green on the glass and the sea lettuce (no grapes in the tank)
function foodSvg(look) {
  return `<svg viewBox="0 0 200 110" role="img" aria-label="A snail grazing the green on the glass, by a sprig of sea lettuce">`
    + '<rect width="200" height="110" fill="#bff0ff"/>'
    + '<g fill="#8fd16a" opacity="0.7"><circle cx="70" cy="40" r="9"/><circle cx="86" cy="34" r="7"/><circle cx="96" cy="48" r="8"/><circle cx="80" cy="54" r="6"/><circle cx="112" cy="42" r="5"/></g>'
    + `<path d="M0 92c30-4 60 4 100 0s70-4 100 0v18H0z" fill="#f2d79a" stroke="${INK}" stroke-width="1.4"/>`
    + `<path d="M160 96c-6-14 4-26-4-40M160 96c6-10 16-16 12-32M160 96c-10-6-18-12-18-24" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
    + '<path d="M160 96c-6-14 4-26-4-40M160 96c6-10 16-16 12-32M160 96c-10-6-18-12-18-24" fill="none" stroke="#7fd06a" stroke-width="3" stroke-linecap="round"/>'
    + `<g transform="rotate(-90 92 50)">${snailG(92, 50, 1.05, look.shell, look.body)}</g>`
    + '</svg>';
}
// gentle hands: a flipper held still beside a snail on its rock, the snail curling up on its own
function handsSvg(look) {
  return `<svg viewBox="0 0 200 110" role="img" aria-label="A flipper held still beside a snail on a rock; the snail curls up and lets go on its own">`
    + '<rect width="200" height="110" fill="#8fdcea"/><path d="M0 18c40-6 80 6 120 0s60-6 80 0V0H0z" fill="#c9f4ff"/>'
    + `<path d="M20 110c4-30 30-44 60-46s54 10 62 46z" fill="#9aa1ab" stroke="${INK}" stroke-width="1.8"/>`
    + snailG(84, 56, 1.1, look.shell, look.body, 1)
    + `<path d="M150 22c-12 6-22 22-22 40 0 6 8 8 12 2 6-10 14-22 22-30 4-6-6-16-12-12z" fill="#2a3550" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`
    + `<g fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0.85"><path d="M112 40a8 8 0 0 1 0 12"/><path d="M118 36a14 14 0 0 1 0 20"/></g>`
    + '</svg>';
}
// one of Gumdrop's babies, and its name tag
function babySvg(look, name) {
  return `<svg viewBox="0 0 200 110" role="img" aria-label="One of Gumdrop's babies${name ? ', with its name tag: ' + name : ''}">`
    + '<rect width="200" height="110" fill="#ffe6b0"/>'
    + `<path d="M40 104c10-22 110-22 120 0z" fill="#f2d79a" stroke="${INK}" stroke-width="1.6"/>`
    + snailG(76, 78, 1.25, look.shell, look.body) + snailG(132, 88, 0.6, '#ffd1dc', look.body)
    + (name ? `<g><rect x="104" y="44" width="70" height="18" rx="5" fill="#f4e7c8" stroke="${INK}" stroke-width="1.4"/><text x="139" y="57" font-size="11" font-weight="700" text-anchor="middle" fill="${INK}" font-family="system-ui, sans-serif">${name}</text></g>` : `<rect x="104" y="44" width="70" height="18" rx="5" fill="#f4e7c8" stroke="${INK}" stroke-width="1.4" stroke-dasharray="3 3"/>`)
    + '</svg>';
}
// the snail-shell charm Pip carves for your saddle
function charmSvg() {
  return '<svg viewBox="0 0 200 110" role="img" aria-label="A snail-shell charm, carved for your saddle">'
    + '<rect width="200" height="110" fill="#f6d9a8"/>'
    + `<path d="M100 6v34" stroke="#8a5a34" stroke-width="3"/><circle cx="100" cy="44" r="5" fill="#ffd23f" stroke="${INK}" stroke-width="1.6"/>`
    + `<circle cx="100" cy="72" r="24" fill="#f4e7c8" stroke="${INK}" stroke-width="2.4"/>`
    + `<path d="M100 72m-3 0a3 3 0 1 1 6 0a8 8 0 1 1 -14 -2a14 14 0 1 1 26 4a20 20 0 1 1 -34 -10" fill="none" stroke="#8a5a34" stroke-width="2.4" stroke-linecap="round"/>`
    + '</svg>';
}

// ---------- the 3D snail (unit: about a metre from tail to head; scaled down to ~0.2 m) ----------
// its own space: +z the way it faces, +y away from what it clings to (the foot on y 0)
const SHELL_C = new THREE.Vector3(0, 0.42, -0.06);
function shellGeometry() {
  // a spiral tube in the y-z plane, wide at the opening (by the foot) and narrowing to the centre, a little proud to
  // one side; pale and deep stripes along it (the instance colour tints them)
  const NU = 30, NV = 9, turns = 2.15, k = 0.24;
  const pts = [], rad = [];
  for (let i = 0; i <= NU; i++) {
    const t = (i / NU) * turns * TAU, f = Math.exp(-k * t);
    const R = 0.27 * f;
    pts.push(new THREE.Vector3(0.05 * (1 - f), SHELL_C.y - R * Math.cos(t), SHELL_C.z - R * Math.sin(t)));
    rad.push(Math.max(0.018, 0.155 * f));
  }
  const pos = [], nor = [], col = [], idx = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), B = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i <= NU; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(NU, i + 1)];
    T.subVectors(b, a).normalize(); N.crossVectors(T, X).normalize(); B.crossVectors(N, T).normalize();
    for (let j = 0; j <= NV; j++) {
      const v = (j / NV) * TAU;
      n.copy(N).multiplyScalar(Math.cos(v)).addScaledVector(B, Math.sin(v));
      p.copy(pts[i]).addScaledVector(n, rad[i]);
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z);
      const stripe = Math.sin(v * 2 + i * 0.25) > 0.55 ? 1.0 : 0.78, tip = i > NU - 4 ? 1.08 : 1;
      col.push(stripe * tip, stripe * tip, stripe * tip);
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a0 = i * (NV + 1) + j, b0 = a0 + NV + 1;
    idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
  }
  // the opening's lip: a pale ring
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const lip = mergeColored([{ geo: new THREE.TorusGeometry(0.15, 0.03, 5, 12), pos: [0.0, SHELL_C.y - 0.27, SHELL_C.z], rot: [0, Math.PI / 2, 0], color: '#ffffff' }]);
  const flat = g.toNonIndexed();
  const merged = new THREE.BufferGeometry();
  for (const key of ['position', 'normal', 'color']) {
    const A = flat.attributes[key].array, Bv = lip.attributes[key].array, out = new Float32Array(A.length + Bv.length);
    out.set(A); out.set(Bv, A.length); merged.setAttribute(key, new THREE.BufferAttribute(out, 3));
  }
  merged.computeBoundingSphere();
  return merged;
}
// the soft body: the foot, the head raised in front of the shell, a smile and rosy cheeks, two little feelers
function bodyGeometry() {
  const parts = [
    { geo: new THREE.CapsuleGeometry(0.16, 0.66, 4, 10), rot: [Math.PI / 2, 0, 0], pos: [0, 0.085, 0.02], scale: [1.2, 0.55, 1], color: '#ffffff' },
    { geo: new THREE.CapsuleGeometry(0.11, 0.12, 4, 8), rot: [0.5, 0, 0], pos: [0, 0.2, 0.36], color: '#ffffff' },
    { geo: new THREE.SphereGeometry(0.15, 12, 9), pos: [0, 0.31, 0.45], scale: [1.05, 1, 1], color: '#ffffff' },
    { geo: new THREE.TorusGeometry(0.055, 0.013, 4, 10, Math.PI), pos: [0, 0.285, 0.588], rot: [0.25, 0, Math.PI], color: '#10283c' },
    { geo: new THREE.SphereGeometry(0.03, 6, 4), pos: [0.085, 0.29, 0.565], scale: [1, 0.7, 0.5], color: '#ff9aa8' },
    { geo: new THREE.SphereGeometry(0.03, 6, 4), pos: [-0.085, 0.29, 0.565], scale: [1, 0.7, 0.5], color: '#ff9aa8' },
    { geo: new THREE.ConeGeometry(0.022, 0.12, 5), pos: [0.07, 0.2, 0.6], rot: [1.9, 0, -0.3], color: '#ffffff' },
    { geo: new THREE.ConeGeometry(0.022, 0.12, 5), pos: [-0.07, 0.2, 0.6], rot: [1.9, 0, 0.3], color: '#ffffff' },
  ];
  return mergeColored(parts);
}
// one eyestalk (its base at the origin, up +y): a stalk, a big round eye with its pupil looking ahead, a highlight
function stalkGeometry() {
  return mergeColored([
    { geo: new THREE.CylinderGeometry(0.02, 0.028, 0.24, 6), pos: [0, 0.12, 0], color: '#ffffff' },
    { geo: new THREE.SphereGeometry(0.072, 10, 8), pos: [0, 0.27, 0], color: '#ffffff' },
    { geo: new THREE.SphereGeometry(0.04, 8, 6), pos: [0, 0.275, 0.045], color: '#0c1220' },
    { geo: new THREE.SphereGeometry(0.014, 5, 4), pos: [0.016, 0.298, 0.078], color: '#ffffff' },
  ]);
}
// where the two stalks stand on the head, and how they lean (out and a little ahead)
const STALKS = [{ x: 0.06, y: 0.42, z: 0.46, rz: -0.32 }, { x: -0.06, y: 0.42, z: 0.46, rz: 0.32 }];
// a sea slug (nudibranch): a soft body, a crown of frilly gills down its back, two horns (unit: a metre long)
function slugGeometry() {
  const parts = [{ geo: new THREE.CapsuleGeometry(0.09, 0.62, 4, 8), rot: [Math.PI / 2, 0, 0], pos: [0, 0.06, 0], scale: [1.1, 0.6, 1], color: '#ffffff' }];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const z = -0.26 + i * 0.1;
    parts.push({ geo: new THREE.ConeGeometry(0.035, 0.14, 5), pos: [s * 0.05, 0.14, z], rot: [-0.3, 0, -s * 0.5], color: i % 2 ? '#ffb347' : '#ffffff' });
  }
  for (const s of [-1, 1]) parts.push({ geo: new THREE.ConeGeometry(0.025, 0.14, 5), pos: [s * 0.045, 0.14, 0.34], rot: [0.5, 0, -s * 0.3], color: '#ffd23f' });
  return mergeColored(parts);
}

export function createSnails(C) {
  const { scene, world, ch3, hud, hooks, audio, fx } = C;
  const L = C.L || {};
  const TUNE = {
    REACH: 1.2,          // metres: hold still this near a snail ...
    STILL: 0.3,          // ... going slower than this (m/s) ...
    HOLD: 1.5,           // ... for this long: it curls up and lets go
    LEAVE_R: 3,          // metres from Old Wanderer: LEAVE HER, once you have held still by her
    SEE: 70,             // metres: snails and slugs further from the camera are not drawn
    TANK_SEE: 90,        // metres: the tank
    WAVE_R: 9,           // metres from the tank: the baby waves an eyestalk as you swim past
    WAVE_T: 2.4, WAVE_GAP: 7,   // seconds: one wave, and the rest between waves
    SIZE: 0.21,          // metres: a snail, tail to head
    BIG: 2.7,            // Old Wanderer is this many times bigger; her babies BABY times
    BABY: 0.42,
    TANK_S: 1.6,         // the tank itself, against its plan below: big enough to see who is in it from the water
    TANK_BIG: 1.6, TANK_BABY: 0.95,   // the kept ones in the tank (and the baby) are drawn bigger still
    TANK_BRIGHT: 1.75,   // ... and their colours this much brighter behind the glass (its front is the side away from the sun)
    TIP_R: 3,            // metres: the hold-still tip, the first time you are near one
    PAY: 5,              // pearl shells per snail (and for finding Old Wanderer)
    SLUG: 0.52, SLUG_UP: 0.55,   // a sea slug's length, and how high on its post (up off the sand)
    FRONT: 0.6,          // metres: your flippers, out in front of your middle (reach is measured from the nearer)
  };
  if (!document.getElementById('ch3-snail-css')) { const st = document.createElement('style'); st.id = 'ch3-snail-css'; st.textContent = CSS; document.head.appendChild(st); }
  const fy = (x, z) => floorY(x, z);
  const _p = new THREE.Vector3();
  const SD = (x, y, z) => (world.solidDist ? world.solidDist(_p.set(x, y, z)) : 9);
  const normalAt = (x, y, z, out) => { const e = 0.04; return out.set(SD(x + e, y, z) - SD(x - e, y, z), SD(x, y + e, z) - SD(x, y - e, z), SD(x, y, z + e) - SD(x, y, z - e)).normalize(); };

  // ---------- where they live (the ids and order are js/waterville.js snailSpots': saved-facing) ----------
  // Each spot is worked out on the rock itself: the face of a ledge or a rim met by swimming at it, or the top of a
  // ledge; the foot on the surface (up = the rock's normal there), the head along it.
  const spotsL = L.snailSpots || [];
  const pools = L.pools || [{ x: -52, z: -124, r: 9 }, { x: 40, z: -128, r: 8 }];
  const flats = L.flats || [];
  const key = L.saddleKey || { x: 0, z: 40 };
  const barn = L.wetBarn;
  const marlow = L.marlow || { x: 0, z: -58 };
  // march from (x, z) toward (tx, tz) at height y until the rock: the point on its face (or null)
  function faceToward(x, z, tx, tz, y, maxD = 14) {
    const dx = tx - x, dz = tz - z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
    for (let s = 0; s < Math.min(len, maxD); s += 0.05) {
      const px = x + ux * s, pz = z + uz * s;
      if (SD(px, y, pz) < 0.01) {
        let a = s - 0.05, b = s;
        for (let k = 0; k < 10; k++) { const m = (a + b) / 2; if (SD(x + ux * m, y, z + uz * m) < 0.01) b = m; else a = m; }
        return new THREE.Vector3(x + ux * a, y, z + uz * a);
      }
    }
    return null;
  }
  // the top of the rock at (x, z), or the sand
  function topAt(x, z) {
    const f = fy(x, z);
    for (let y = 0.5; y > f; y -= 0.04) if (SD(x, y, z) < 0.01) { let a = y + 0.04, b = y; for (let k = 0; k < 10; k++) { const m = (a + b) / 2; if (SD(x, m, z) < 0.01) b = m; else a = m; } return { y: a, rock: true }; }
    return { y: f, rock: false };
  }
  const nearestFlat = (id) => flats.find((f) => f.id === id) || null;
  // a perch: { x, y, z, up (normal), dir (along the surface) }
  function perch(p, up, toward) {
    const u = up.clone().normalize();
    const d = (toward || new THREE.Vector3(0, 0, 1)).clone().addScaledVector(u, -u.dot(toward || new THREE.Vector3(0, 0, 1)));
    if (d.lengthSq() < 1e-4) d.set(1, 0, 0).addScaledVector(u, -u.x);
    d.normalize();
    return { x: p.x, y: p.y, z: p.z, up: u, dir: d };
  }
  const v0 = new THREE.Vector3(), up0 = new THREE.Vector3(0, 1, 0);
  // a face of rock met by swimming from (fromX, fromZ) toward (tx, tz) at a height: `h` over the sand there (or, with
  // `y`, that height exactly); kept only where the rock shows over the sand (a snail tucked low, under the overhang)
  function onFace(fromX, fromZ, tx, tz, h, side = 1, y = null) {
    for (let k = 0; k < 12; k++) {
      const yy = (y ?? fy(fromX, fromZ) + h) + k * 0.1;
      const c = faceToward(fromX, fromZ, tx, tz, yy);
      if (!c) continue;
      const over = yy - fy(c.x, c.z);
      if (over < 0.12) continue;
      c.addScaledVector(normalAt(c.x, c.y, c.z, v0), 0.012);
      const n = normalAt(c.x, c.y, c.z, new THREE.Vector3());
      const along = new THREE.Vector3(-n.z, 0, n.x).multiplyScalar(side || 1).add(new THREE.Vector3(0, 0.35, 0));
      return perch(c, n, along);
    }
    return null;
  }
  function onTop(x, z, dirYaw = 0) {
    const t = topAt(x, z);
    const n = t.rock ? normalAt(x, t.y - 0.02, z, new THREE.Vector3()) : new THREE.Vector3(0, 1, 0);
    if (n.y < 0.3) n.set(0, 1, 0);
    return perch(new THREE.Vector3(x, t.y + 0.005, z), n, new THREE.Vector3(Math.sin(dirYaw), 0, Math.cos(dirYaw)));
  }
  // the rim rocks of a pool (the masses js/waterville.js made: 'pool rim'), nearest first to (x, z)
  const rims = (pool) => (world.solids?.masses || []).filter((m) => m.name === 'pool rim' && m.sphere && Math.hypot(m.sphere.center.x - pool.x, m.sphere.center.z - pool.z) < pool.r + 3).map((m) => m.sphere.center);
  const ledges = (f) => (world.solids?.masses || []).filter((m) => m.name === 'flat ledge' && m.sphere && f && Math.hypot(m.sphere.center.x - f.x, m.sphere.center.z - f.z) < f.r + 4).map((m) => m.sphere.center);
  const fallback = (s) => perch(new THREE.Vector3(s.x, (s.y ?? fy(s.x, s.z)) + 0.005, s.z), up0, new THREE.Vector3(0, 0, 1));
  const PLAN = {
    // on the rocky footing of Marlow Island, its south shore, about 1.5 m down (on the way in from where you arrive)
    s1: () => onFace(marlow.x - 12, marlow.z - 26, marlow.x - 12, marlow.z, 0, 1, -0.85),
    // on Saddle Key's footing, south-east of the porch (near Hollis: a first one close to home)
    s2: () => onFace(key.x + 9, key.z - 12, key.x + 1, key.z - 1, 0, -1, -0.85),
    // under a ledge on grape flat B (its low face, out of the light)
    s3: () => { const f = nearestFlat('B'), c = ledges(f)[1] || ledges(f)[0]; return c ? onFace(c.x, c.z - 7, c.x, c.z, 0.3, 1) : null; },
    // under a ledge on grape flat C
    s4: () => { const f = nearestFlat('C'), c = ledges(f)[1] || ledges(f)[0]; return c ? onFace(c.x + 7, c.z - 2, c.x, c.z, 0.3, -1) : null; },
    // in the second snail pool, on a rim rock's inner face
    s5: () => { const p = pools[1], r = rims(p)[0]; return r ? onFace(p.x, p.z, r.x, r.z, 0.5) : null; },
    // on top of a ledge on grape flat A
    s6: () => { const f = nearestFlat('A'), c = ledges(f)[0]; return c ? onTop(c.x + 0.4, c.z + 0.2, 1.2) : null; },
    // in the Wet Barn: on the top rail of the stalls, near the air pocket (a snorkeller breathes up there)
    s7: () => (barn ? perch(new THREE.Vector3(barn.x1 - 3.3, barn.y + 1.5 + 0.005, barn.z0 + 1.6), up0, new THREE.Vector3(0, 0, 1)) : null),
    // Old Wanderer: on the first pool's floor, beside the rim rock nearest where you arrive, her babies on that rock
    s8: () => {
      const p = pools[0], sp = L.spawn || { x: -98, z: -130 };
      const rs = rims(p).sort((a, b) => Math.hypot(a.x - sp.x, a.z - sp.z) - Math.hypot(b.x - sp.x, b.z - sp.z));
      const r = rs[0]; if (!r) return null;
      const c = faceToward(p.x, p.z, r.x, r.z, fy(p.x, p.z) + 0.25);
      if (!c) return null;
      const back = new THREE.Vector3(p.x - c.x, 0, p.z - c.z).normalize();
      const at = c.clone().addScaledVector(back, 0.55);
      const o = onTop(at.x, at.z, Math.atan2(-back.z, back.x));
      o.rock = { x: r.x, z: r.z, c, back };
      return o;
    },
  };
  const spots = SNAILS.map((id, i) => {
    const s = spotsL[i] || { x: 0, z: 0 };
    let pr = null;
    try { pr = PLAN[id]?.() || null; } catch (e) { pr = null; }
    if (!pr) pr = fallback(s);
    const look = LOOK[id];
    return { id, i, wanderer: id === 's8', barn: !!s.barn, ...pr, look, size: TUNE.SIZE * (id === 's8' ? TUNE.BIG : 1) };
  });
  const byId = Object.fromEntries(spots.map((s) => [s.id, s]));
  const WAND = byId.s8;
  // her little ones on the rock round her (and on the pool floor by her): faces met by swimming at the rock from beside her
  const wbabies = [];
  if (WAND?.rock) {
    const { c, back } = WAND.rock, side = new THREE.Vector3(-back.z, 0, back.x);
    const OFF = [[-0.75, 0.25], [-0.4, 0.6], [0.05, 0.85], [0.45, 0.5], [0.8, 0.2], [0.3, 0.05]];
    for (let k = 0; k < OFF.length; k++) {
      const [s, h] = OFF[k];
      const from = c.clone().addScaledVector(side, s).addScaledVector(back, 1.2);
      const pr = onFace(from.x, from.z, from.x - back.x * 3, from.z - back.z * 3, h, k % 2 ? 1 : -1);
      if (pr) wbabies.push({ ...pr, tint: BABY_TINTS[k % BABY_TINTS.length] });
    }
  }

  // ---------- the tank on Hollis's porch rail (js/surface.js drew a glass-blue box here: it is ours now) ----------
  const TANK = (L.saddleKey?.tank) ? { x: L.saddleKey.tank.x, y: 0.9, z: L.saddleKey.tank.z + 0.0, w: 1.6, h: 0.82, d: 1.0 } : { x: -3.5, y: 0.9, z: 34.5, w: 1.6, h: 0.82, d: 1.0 };
  const tankGroup = new THREE.Group(); tankGroup.name = 'ch3-snail-tank'; tankGroup.visible = false;
  const woodMat = new THREE.MeshLambertMaterial({ vertexColors: true }); woodMat.userData.inkFlat = true;   // ink: planks, rock: hard planes
  {
    const { w, h, d } = TANK, P0 = 0.12, wood = '#a8743f', woodD = '#8a5a34';
    const parts = [];
    const bx = (x, y, z, sx, sy, sz, color) => parts.push({ geo: new THREE.BoxGeometry(sx, sy, sz), pos: [x, y, z], color });
    // the rail it stands on: two posts and a plank shelf
    bx(0, P0 / 2, 0, w + 0.3, P0, d + 0.2, wood);
    for (const s of [-1, 1]) bx(s * (w / 2 + 0.05), -0.4, 0, 0.12, 0.8, d * 0.6, woodD);
    // the frame: four corner posts, a rim round the top, the base
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(sx * (w / 2 - 0.03), P0 + h / 2, sz * (d / 2 - 0.03), 0.06, h, 0.06, woodD);
    for (const sz of [-1, 1]) bx(0, P0 + h, sz * (d / 2 - 0.03), w, 0.05, 0.06, woodD);
    for (const sx of [-1, 1]) bx(sx * (w / 2 - 0.03), P0 + h, 0, 0.06, 0.05, d, woodD);
    // inside: sand, a flat rock, a plank step, a sprig of sea lettuce
    parts.push({ geo: new THREE.BoxGeometry(w - 0.08, 0.1, d - 0.08), pos: [0, P0 + 0.05, 0], color: '#f2d79a' });
    parts.push({ geo: new THREE.CylinderGeometry(0.26, 0.3, 0.08, 7), pos: [0.55, P0 + 0.13, 0.1], scale: [1, 1, 0.75], color: '#9aa1ab' });
    bx(0.3, P0 + 0.42, -0.29, 0.92, 0.05, 0.3, wood); for (const s of [-1, 1]) bx(0.3 + s * 0.42, P0 + 0.25, -0.3, 0.06, 0.32, 0.22, woodD);   // a plank step at the back
    for (let k = 0; k < 5; k++) parts.push({ geo: new THREE.SphereGeometry(0.11, 6, 4), pos: [-0.5 + (k % 2) * 0.1, P0 + 0.2 + k * 0.07, -0.22 + (k % 3) * 0.05], scale: [1, 1.5, 0.3], rot: [0, k * 0.9, (k - 2) * 0.25], color: k % 2 ? '#7fd06a' : '#9ae07a' });
    const frame = new THREE.Mesh(mergeColored(parts), woodMat);
    frame.userData.inkHero = false;
    tankGroup.add(frame);
    // the glass (see-through: after the ink) and the water in it
    const glassMat = new THREE.MeshLambertMaterial({ color: 0xbff0ff, transparent: true, opacity: 0.1, depthWrite: false });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, h - 0.02, d - 0.04), glassMat);
    glass.position.set(0, P0 + h / 2, 0); glass.renderOrder = 7;
    tankGroup.add(glass);
  }
  // the baby's name tag: a little plank on the front of its shelf, its name painted on (a canvas: drawn once it is picked)
  const tagCanvas = document.createElement('canvas'); tagCanvas.width = 128; tagCanvas.height = 48;
  const tagTex = new THREE.CanvasTexture(tagCanvas); tagTex.colorSpace = THREE.SRGBColorSpace;
  function paintTag(name) {
    const g = tagCanvas.getContext('2d'); if (!g) return;
    g.fillStyle = '#f4e7c8'; g.fillRect(0, 0, 128, 48);
    g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(2, 2, 124, 44);
    g.fillStyle = INK; g.font = '700 26px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(tagName = name || '', 64, 26);
    tagTex.needsUpdate = true;
  }
  let tagName = '';
  paintTag('');
  document.fonts?.load?.('700 26px Fredoka').then(() => paintTag(tagName), () => {});   // (painted again once the game's font is in)
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ map: tagTex }));
  tag.position.set(-0.02, 0.06, TANK.d / 2 + 0.112);   // (on the shelf's edge, under the baby)
   tag.visible = false;
  tankGroup.add(tag);
  tankGroup.position.set(TANK.x, TANK.y, TANK.z); tankGroup.scale.setScalar(TUNE.TANK_S);
  tankGroup.rotation.y = Math.PI;   // ch3 part 9 fix: its front (+z here) to the water you swim past, south
  tankGroup.updateMatrixWorld(true);
  scene.add(tankGroup);
  // where the kept snails sit in the tank (its own space): on the sand, on the glass, on the rock, on the lettuce
  const TB = 0.12 + 0.1;
  const TANK_SLOTS = [
    // (side on to the water, on the sand, the rock and a plank step at the back: from out there you know each by its shell)
    { p: [-0.2, TB, 0.12], up: [0, 1, 0], dir: [1, 0, 0.12] },
    { p: [0.55, TB + 0.08, 0.1], up: [0, 1, 0], dir: [-1, 0, 0.15] },     // on the rock
    { p: [0.02, TB + 0.36, -0.28], up: [0, 1, 0], dir: [1, 0, 0.1] },     // on the step ...
    { p: [-0.6, TB, 0.16], up: [0, 1, 0], dir: [1, 0, -0.1] },
    { p: [0.58, TB + 0.36, -0.28], up: [0, 1, 0], dir: [-1, 0, 0.1] },
    { p: [0.17, TB, 0.06], up: [0, 1, 0], dir: [1, 0, 0.1] },
    { p: [0.3, TB + 0.36, -0.28], up: [0, 1, 0], dir: [1, 0, -0.1] },
  ];
  const BABY_SLOT = { p: [-0.02, TB, 0.37], up: [0, 1, 0], dir: [0.6, 0, 1] };   // over its name tag, looking out at you

  // ---------- the snails: one instanced mesh each for the shells, the bodies and the eyestalks ----------
  // instances: the 8 out in the lagoon, then the 7 in the tank, the baby, Old Wanderer's little ones
  const N_WILD = spots.length, N_TANK = TANK_SLOTS.length, I_TANK = N_WILD, I_BABY = I_TANK + N_TANK, I_WB = I_BABY + 1;
  const N = I_WB + wbabies.length;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const shellMesh = new THREE.InstancedMesh(shellGeometry(), mat, N);
  const bodyMesh = new THREE.InstancedMesh(bodyGeometry(), mat, N);
  const stalkMesh = new THREE.InstancedMesh(stalkGeometry(), mat, N * 2);
  for (const m of [shellMesh, bodyMesh, stalkMesh]) { m.userData.inkHero = true; m.frustumCulled = false; m.name = 'ch3-snails'; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  // each instance's state: where it is (q: its own frame), its colours, how curled (0..1), its eyestalk wave
  const inst = [];
  const qUp = new THREE.Quaternion(), mBasis = new THREE.Matrix4(), xA = new THREE.Vector3(), yA = new THREE.Vector3(), zA = new THREE.Vector3();
  function frameQ(up, dir, out) {
    yA.copy(up).normalize(); zA.copy(dir).addScaledVector(yA, -yA.dot(dir)).normalize(); xA.crossVectors(yA, zA).normalize();
    mBasis.makeBasis(xA, yA, zA); return out.setFromRotationMatrix(mBasis);
  }
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const o = { i, pos: new THREE.Vector3(), q: new THREE.Quaternion(), size: TUNE.SIZE, curl: 0, curlT: 0, wave: 0, waveT: -1, show: false, crawl: 0, ph: i * 1.37, slot: null };
    if (i < N_WILD) { const s = spots[i]; o.pos.set(s.x, s.y, s.z); frameQ(s.up, s.dir, o.q); o.size = s.size; o.look = s.look; }
    else if (i >= I_WB) { const b = wbabies[i - I_WB]; o.pos.set(b.x, b.y, b.z); frameQ(b.up, b.dir, o.q); o.size = TUNE.SIZE * TUNE.BABY; o.look = { shell: b.tint, body: '#fff0e4' }; }
    else { o.look = LOOK.s1; o.size = TUNE.SIZE * TUNE.TANK_S * (i === I_BABY ? TUNE.TANK_BABY : TUNE.TANK_BIG); o.slot = i === I_BABY ? BABY_SLOT : TANK_SLOTS[i - I_TANK]; }
    inst.push(o);
    shellMesh.setColorAt(i, col.set(o.look.shell)); bodyMesh.setColorAt(i, col.set(o.look.body));
    stalkMesh.setColorAt(i * 2, col.set(o.look.body)); stalkMesh.setColorAt(i * 2 + 1, col);
  }
  // the tank's slots in the world (the tank never moves)
  const tankQ = tankGroup.quaternion.clone();
  const tankM = new THREE.Matrix4().compose(new THREE.Vector3(TANK.x, TANK.y, TANK.z), tankQ, new THREE.Vector3(TUNE.TANK_S, TUNE.TANK_S, TUNE.TANK_S));
  function slotTo(o, k) {
    const s = o.slot; if (!s) return;
    o.pos.set(...s.p).applyMatrix4(tankM);
    frameQ(v0.set(...s.up), new THREE.Vector3(...s.dir), o.q).premultiply(tankQ);
  }
  for (let i = I_TANK; i < I_WB; i++) slotTo(inst[i], i);
  const m4 = new THREE.Matrix4(), mR = new THREE.Matrix4(), mL = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler(), vS = new THREE.Vector3(), vP = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  // set one snail's three parts: curled k (0..1: the body drawn back under the shell, the eyestalks pulled in), a wave
  function draw(o, k, wave, crawl, calm) {
    if (!o.show) {
      shellMesh.setMatrixAt(o.i, ZERO); bodyMesh.setMatrixAt(o.i, ZERO); stalkMesh.setMatrixAt(o.i * 2, ZERO); stalkMesh.setMatrixAt(o.i * 2 + 1, ZERO);
      return;
    }
    mR.compose(o.pos, o.q, vS.setScalar(o.size));
    if (crawl) mR.multiply(mL.makeTranslation(0, 0, crawl));
    // the shell: tips forward a touch as it curls, as if it hunkers down
    eu.set(-0.18 * k, 0, 0); qq.setFromEuler(eu);
    m4.compose(vP.set(0, -0.02 * k, 0.04 * k), qq, vS.setScalar(1)); shellMesh.setMatrixAt(o.i, m4.premultiply(mR));
    // the body: drawn back under the shell
    m4.compose(vP.set(0, 0, -0.2 * k), qq.identity(), vS.set(1 - 0.3 * k, 1 - 0.35 * k, 1 - 0.55 * k)); bodyMesh.setMatrixAt(o.i, m4.premultiply(mR));
    for (let s = 0; s < 2; s++) {
      const st = STALKS[s];
      let rz = st.rz, rx = 0.22 - 0.5 * k;
      if (wave > 0 && s === 0) { rz += (calm ? -0.35 : -0.4 + Math.sin(wave * 9) * 0.45) * Math.min(1, wave * 3, (TUNE.WAVE_T - wave) * 3); rx += 0.25; }
      eu.set(rx, 0, rz); qq.setFromEuler(eu);
      m4.compose(vP.set(st.x * (1 - 0.3 * k), st.y - 0.12 * k, st.z - 0.36 * k), qq, vS.set(1, Math.max(0.12, 1 - 0.88 * k), 1));
      stalkMesh.setMatrixAt(o.i * 2 + s, m4.premultiply(mR));
    }
  }

  // ---------- the sea slugs on the corral posts (the ring's own corals: js/reef.js placed them) ----------
  const slugSpots = [];
  {
    const T = world.reef?.T || {};
    // the first coral face straight in from outside the ring at a height (its own triangles, only as the map is made):
    // how far out from the post's middle it is, or null
    const ta = new THREE.Vector3(), tb = new THREE.Vector3(), tc = new THREE.Vector3(), ro = new THREE.Vector3(), rd = new THREE.Vector3(), hit = new THREE.Vector3(), ray = new THREE.Ray(), tm = new THREE.Matrix4();
    function faceOut(near, c, out, y, side) {
      ro.set(c.x + out.x * 3 - out.z * side, y, c.z + out.z * 3 + out.x * side); ray.set(ro, rd.copy(out).negate());
      let best = null;
      for (const n of near) {
        const G = n.t.mesh?.geometry || n.t.near, P = G?.attributes.position, I = G?.index, M = n.t.matA || n.t.mats; if (!P || !M) continue;
        tm.fromArray(M, n.k * 16);
        for (let i = 0, m = I ? I.count : P.count; i < m; i += 3) {
          ta.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(tm); tb.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(tm); tc.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(tm);
          if (ray.intersectTriangle(ta, tb, tc, false, hit)) { const d = 3 - hit.distanceTo(ro); if (best === null || d > best) best = d; }
        }
      }
      return best;
    }
    for (const cr of L.corrals || []) {
      const found = [];
      for (const nm of ['staghorn', 'pillar', 'tubes']) {
        const t = T[nm], tp = t && (t.posA || t.pos); if (!tp) continue;
        for (let k = 0; k < t.n; k++) {
          const x = tp[k * 4], y = tp[k * 4 + 1], z = tp[k * 4 + 2], b = tp[k * 4 + 3];
          const d = Math.hypot(x - cr.x, z - cr.z);
          if (Math.abs(d - cr.r) < 0.7) found.push({ x, y, z, b, t, k, a: Math.atan2(z - cr.z, x - cr.x) });
        }
      }
      found.sort((p, q) => p.a - q.a);
      const want = 4, step = Math.max(1, Math.floor(found.length / want));
      for (let k = 0; k < want && k * step < found.length; k++) {
        // (low on a post, on its outer side, the side you swim past, its whole foot lying on the coral: of this part of the
        // ring's posts, the one with the flattest face; never one a swell knocks loose on mending day)
        let c = null, out = null, at = 0, bs = Infinity;
        for (let j = k * step; j < Math.min(found.length, (k + 1) * step); j++) {
          const f = found[j], o = new THREE.Vector3(f.x - cr.x, 0, f.z - cr.z).normalize(), y = fy(f.x, f.z) + TUNE.SLUG_UP;
          if ((cr.gaps || []).some((g) => Math.hypot(g.x - f.x, g.z - f.z) < 1.9)) continue;
          const near = found.filter((n) => (n.x - f.x) ** 2 + (n.z - f.z) ** 2 < 9), D = [0, 0.13, -0.13].map((dy) => faceOut(near, f, o, y + dy, 0)), S = [0.06, -0.06].map((s) => faceOut(near, f, o, y, s));
          if ([...D, ...S].includes(null)) continue;
          const all = [...D, ...S], hi = Math.max(...all), spread = hi - Math.min(...all);
          if (spread < bs) { bs = spread; c = f; out = o; at = hi; }
        }
        if (!c) continue;
        slugSpots.push({ x: c.x + out.x * at, y: fy(c.x, c.z) + TUNE.SLUG_UP, z: c.z + out.z * at, out, spread: +bs.toFixed(3), side: new THREE.Vector3(-out.z, 0, out.x), tint: SLUG_TINTS[slugSpots.length % SLUG_TINTS.length], ph: slugSpots.length * 1.9, cr });
      }
    }
  }
  const slugMesh = new THREE.InstancedMesh(slugGeometry(), mat, Math.max(1, slugSpots.length));
  slugMesh.userData.inkHero = true; slugMesh.frustumCulled = false; slugMesh.name = 'ch3-slugs'; slugMesh.count = slugSpots.length;
  slugSpots.forEach((s, k) => slugMesh.setColorAt(k, col.set(s.tint).multiplyScalar(1.35)));
  scene.add(slugMesh);
  const slugQ = new THREE.Quaternion();
  function drawSlugs(time, calm, cam, all) {
    for (let k = 0; k < slugSpots.length; k++) {
      const s = slugSpots[k];
      if (!all && (s.x - cam.x) ** 2 + (s.z - cam.z) ** 2 > TUNE.SEE * TUNE.SEE) { slugMesh.setMatrixAt(k, ZERO); continue; }
      // grazing up the post, its foot on the coral (up = out from the ring), head up, swaying a little
      const sway = calm ? 0 : Math.sin(time * 0.6 + s.ph) * 0.25;
      frameQ(s.out, v0.set(0, 1, 0).addScaledVector(s.side, sway), slugQ);
      m4.compose(vP.set(s.x, s.y + (calm ? 0 : Math.sin(time * 0.25 + s.ph) * 0.06), s.z), slugQ, vS.setScalar(TUNE.SLUG));
      slugMesh.setMatrixAt(k, m4);
    }
    slugMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- the charm for your saddle ----------
  const charm = new THREE.Mesh(mergeColored([
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), pos: [0, 0.08, 0], color: '#8a5a34' },
    { geo: new THREE.SphereGeometry(0.02, 6, 4), pos: [0, 0.0, 0], color: '#ffd23f' },
    { geo: new THREE.TorusGeometry(0.045, 0.022, 6, 12), pos: [0, -0.06, 0], color: '#f4e7c8' },
    { geo: new THREE.SphereGeometry(0.028, 8, 6), pos: [0, -0.06, 0], color: '#e0c48a' },
  ]), mat);
  charm.userData.inkHero = true; charm.visible = false; charm.name = 'ch3-snail-charm'; charm.frustumCulled = false;
  scene.add(charm);

  // ---------- the pip by the air bar ----------
  const pip = hud.airSlot ? hud.airSlot('ch3-snail-pips') : document.createElement('span');
  pip.innerHTML = SNAIL_PIP() + '<b class="hidden">1</b>';
  pip.classList.add('hidden'); pip.setAttribute('role', 'img'); pip.setAttribute('aria-label', 'no snail carried');
  const pipN = pip.querySelector('b'), pipSvg = () => pip.querySelector('svg');
  function paintPip(pop) {
    const n = carried().length;
    if (n) { const lk = LOOK[carried()[n - 1]]; const old = pipSvg(); if (old) old.outerHTML = SNAIL_PIP(lk.shell, lk.body); }
    pipN.textContent = String(n); pipN.classList.toggle('hidden', n < 2);
    pip.classList.toggle('hidden', !(active && n > 0));
    pip.setAttribute('aria-label', n === 1 ? 'a sea snail' : n + ' sea snails');
    if (pop) { pip.classList.remove('pop'); void pip.offsetWidth; pip.classList.add('pop'); }
  }

  // ---------- the state (saved: ch3.snailsCarried, ranch.snailsGiven, ranch.wandererFound, ch3paid, talked) ----------
  let active = false, time = 0, target = null, dwell = 0, leaveOK = false, leftNow = false, waveGap = 0, tipNear = false, log = [];
  const has = (id) => ch3.s.talked.includes(id);
  const remember = (...ids) => { const add = ids.filter((id) => !has(id)); if (add.length) ch3.patch({ talked: [...ch3.s.talked, ...add] }); };
  const carried = () => ch3.s.snailsCarried;
  const given = () => ch3.ranch.snailsGiven;
  const found = () => given().length + (ch3.ranch.wandererFound ? 1 : 0);
  const taken = (id) => carried().includes(id) || given().includes(id);
  const babyName = () => { for (let k = 0; k < BABY_NAMES.length; k++) if (has('baby-' + k)) return BABY_NAMES[k]; return null; };
  const allFound = () => found() >= SNAILS.length;
  const babyDue = () => allFound() && !babyName();
  const charmed = () => allFound();   // (all eight found this time through: a Replay starts without it)
  const nameOf = (k) => KEPT_NAMES[k] || ('Snail ' + (k + 1));
  const say = (what, o = {}) => { log.push({ t: +time.toFixed(2), what, ...o }); if (log.length > 200) log.shift(); };
  const busy = () => !!(C.parts.ride?.mounted || C.parts.tame?.busy || C.parts.sneak?.riding || C.parts.derby?.racing);
  // pearl shells: once per snail ever (ch3paid): the shells go on first, then the record (one save holds both)
  function payFor(id) {
    const paid = id === 'wanderer' ? ch3.paid.wanderer : ch3.paid.snails.includes(id);
    if (paid) return 0;
    if (hooks.shellPop) hooks.shellPop(TUNE.PAY); else hooks.addScore?.(0);
    ch3.pay(id);
    return TUNE.PAY;
  }
  // what the save says, shown: the wild ones not carried or given, the tank's kept ones in the order given, the baby
  const lit = (c) => col.set(c).multiplyScalar(TUNE.TANK_BRIGHT);   // a kept one's colour, brighter behind the glass
  function fromSave() {
    for (let i = 0; i < N_WILD; i++) { const o = inst[i]; o.show = spots[i].wanderer || !taken(spots[i].id); }
    const g = given();
    for (let k = 0; k < N_TANK; k++) {
      const o = inst[I_TANK + k], id = g[k];
      o.show = !!id;
      if (id) { o.look = LOOK[id]; shellMesh.setColorAt(o.i, lit(o.look.shell)); bodyMesh.setColorAt(o.i, lit(o.look.body)); stalkMesh.setColorAt(o.i * 2, lit(o.look.body)); stalkMesh.setColorAt(o.i * 2 + 1, col); }
    }
    const bn = babyName(), b = inst[I_BABY];
    b.show = !!bn;
    if (bn) { const gum = LOOK[g[0]] || LOOK.s1; b.look = { shell: new THREE.Color(gum.shell).lerp(new THREE.Color('#ffffff'), 0.35).getStyle(), body: gum.body }; shellMesh.setColorAt(b.i, lit(b.look.shell)); bodyMesh.setColorAt(b.i, lit(b.look.body)); stalkMesh.setColorAt(b.i * 2, lit(b.look.body)); stalkMesh.setColorAt(b.i * 2 + 1, col); }
    tag.visible = !!bn; paintTag(bn || '');
    for (let i = I_WB; i < N; i++) inst[i].show = true;
    for (const m of [shellMesh, bodyMesh, stalkMesh]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    paintPip(false);
  }
  // picked up: into your flippers (the pip), saved at once
  function take(id) {
    if (taken(id) || byId[id]?.wanderer) return false;
    ch3.patch({ snailsCarried: [...carried(), id] });
    inst[byId[id].i].show = false;
    const s = byId[id];
    fx?.spark?.(v0.set(s.x, s.y + 0.1, s.z), 8, 0xffe27a, 2);
    audio.socketChime?.();
    paintPip(true);
    hud.toast(`A sea snail <small>Bring it to Hollis on Saddle Key</small>`);
    say('take', { id });
    target = null; dwell = 0;
    return true;
  }
  // Old Wanderer: she stays put; found (once on the ranch's books), paid once ever
  function findHer() {
    const first = !ch3.ranch.wandererFound;
    if (first) ch3.patchRanch({ wandererFound: true });
    const paid = payFor('wanderer');
    leaveOK = true; leftNow = false;
    if (first) hud.toast(`Old Wanderer <small>${paid ? '+' + paid + ' pearl shells' : 'She stays where she lives'}</small>`);
    say('wanderer', { first, paid });
    target = null; dwell = 0;
    return true;
  }
  // LEAVE HER: you swim on; the nearer of Pip and Tumble pipes up
  function nearestKid() {
    const cb = C.parts.cowboys, P = C.P;
    const d = (id) => { const w = cb?.where?.(id); return w ? Math.hypot(w.x - P.pos.x, w.z - P.pos.z) : Infinity; };
    return d('tumble') < d('pip') ? 'tumble' : 'pip';
  }
  function leaveHer() {
    leaveOK = false; leftNow = true;
    const kid = nearestKid();
    if (C.parts.story && C.paged) C.paged([qLine(kid, SNAIL_LINES.mama)], 'talk', kid);
    remember('mama');
    say('leave', { kid });
    return true;
  }
  let qLine = (who, line) => ({ title: PEOPLE[who] || who, html: `<span class="ch3-p ch3-q">"${String(line).replace(/[&<>]/g, '')}"</span>` });

  // ---------- giving (Hollis's card, while carrying) ----------
  const pic = (svg) => `<span class="ch3-snail-pic">${svg}</span>`;
  function giveAll(q) {
    const list = carried().slice();
    if (!list.length) return null;
    const pages = [];
    if (!has('hollis')) for (const t of LINES.hollis) pages.push(q('hollis', t));
    let g = given().slice(), paidAll = 0;
    for (const id of list) {
      const k = g.length, nm = nameOf(k), lk = LOOK[id];
      g.push(id);
      const paid = payFor(id);
      paidAll += paid;
      const lesson = k === 0 ? tankSvg([lk], { label: 'The right home: sand, a flat rock, a sprig of sea lettuce, clean water changed every day' })
        : k === 1 ? foodSvg(lk) : k === 2 ? handsSvg(lk)
        : tankSvg(g.map((x) => LOOK[x]), { label: 'The tank on the porch rail, ' + (k + 1) + ' snails in it' });
      pages.push({ title: nm, html: pic(lesson) + NAMERS + `<span class="ch3-snail-tag">${SNAIL_PIP(lk.shell, lk.body)}${nm}</span>` + (paid ? `<span class="ch3-snail-pay">+${paid} pearl shells</span>` : '') });
      if (k === 0) { pages.push(q('pip', LINES.pip)); pages.push(q('tumble', LINES.tumble)); }
      if (k === 1) pages.push(q('tumble', LINES.kids));
    }
    ch3.patch({ snailsCarried: [] });
    ch3.patchRanch({ snailsGiven: g });
    fromSave();
    say('give', { list, paid: paidAll, given: g.slice() });
    if (babyDue()) pages.push(...babyPages(q));
    return pages;
  }
  // all 8 found: one of Gumdrop's babies, its name tag (picked here: the card waits on this page), the charm, the last word
  function babyPages(q) {
    const g = given(), gum = LOOK[g[0]] || LOOK.s1;
    const pick = `<span id="ch3-baby-pick">${BABY_NAMES.map((n, i) => `<button type="button" data-i="${i}">${n}</button>`).join('')}</span>`;
    const pages = [
      { title: 'Pip and Tumble', html: pic(babySvg(gum, '')) },
      { title: 'One of Gumdrop\'s babies', html: pic(babySvg(gum, '')) + pick, wait: () => babyDue() },
      { title: 'One of Gumdrop\'s babies', get html() { return pic(babySvg(gum, babyName() || '')) + pic(tankSvg([...g.map((x) => LOOK[x])], { tag: babyName() || '', label: 'The tank, with the baby and its name tag' })); } },
      { title: 'Pip', html: pic(charmSvg()) },
      q('tumble', SNAIL_LINES.lonely),
      q('hollis', SNAIL_LINES.home),
    ];
    return pages;
  }
  function nameBaby(i) {
    if (!babyDue()) return false;
    i = clamp(i | 0, 0, BABY_NAMES.length - 1);
    remember('baby-' + i);
    fromSave();
    say('baby', { name: BABY_NAMES[i] });
    if (C.parts.story?.open) C.parts.story.next?.();
    return true;
  }
  // a tap on a name (a pointer, or Enter on a focused one), or the keys 1, 2, 3, while the card asks
  const cardText = document.getElementById('story-text');
  const pickEv = (e) => {
    const b = e.target.closest?.('#ch3-baby-pick button'); if (!b || !babyDue()) return;
    if (e.type === 'click' && e.detail !== 0) return;
    e.preventDefault(); e.stopPropagation(); nameBaby(+b.dataset.i);
  };
  cardText?.addEventListener('pointerdown', pickEv); cardText?.addEventListener('click', pickEv);
  window.addEventListener('keydown', (e) => {
    if (!active || !babyDue() || !document.getElementById('ch3-baby-pick') || !hooks.input?.enabled) return;
    const i = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code);
    if (i >= 0) { e.preventDefault(); nameBaby(i % 3); }
  });

  // the cards (js/ch3story.js asks here first): Hollis while carrying; the baby once all 8 are found; the kids' line
  // about Old Wanderer on the next card with any of the three, if LEAVE HER wasn't pressed
  function pagesFor(id, q) {
    qLine = q;
    if (!active || C.parts.derby?.racing) return null;
    if (id !== 'hollis' && id !== 'pip' && id !== 'tumble') return null;
    const pre = [];
    if (ch3.ranch.wandererFound && !has('mama')) { pre.push(q(id === 'hollis' ? nearestKid() : id, SNAIL_LINES.mama)); remember('mama'); }
    if (id === 'hollis' && carried().length) return [...pre, ...giveAll(q)];
    if (babyDue()) return [...pre, ...babyPages(q)];
    if (!pre.length) return null;
    // then what they would have said anyway (js/ch3story.js's own lines, or mending day's)
    const own = C.parts.mend?.pagesFor?.(id, q);
    if (own) return [...pre, ...own];
    if (id === 'hollis') return [...pre, ...(hollisPages(q) || LINES.hollis.map((t) => q('hollis', t)))];
    if (id === 'pip') return [...pre, q('pip', LINES.pip), q('tumble', LINES.tumble)];
    return [...pre, q('tumble', LINES.kids)];
  }
  // ch3 part 9 fix: Hollis's own card once any are given: his first line, then the tank as it is now and the tally
  // (no new words: the invitation to bring one by has been taken up)
  const escT = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function hollisPages(q) {
    const g = given(); if (!g.length) return null;
    const bn = babyName() || '';
    return [q('hollis', LINES.hollis[0]),
      { title: PEOPLE.hollis || 'Hollis Quill', html: pic(tankSvg(g.map((x) => LOOK[x]), { tag: bn, label: 'The tank on the porch rail, ' + g.length + (g.length === 1 ? ' snail' : ' snails') + ' in it' + (bn ? ', and the baby' : '') })) + goalHtml(escT) }];
  }
  // '?': the snails found, once the quest is known (Hollis met, or one found)
  function goalHtml(esc) {
    if (!(has('hollis') || found() || carried().length)) return '';
    const icons = spots.map((s) => {
      const on = s.wanderer ? ch3.ranch.wandererFound : given().includes(s.id);
      return SNAIL_PIP(s.look.shell, s.look.body).replace('<svg ', `<svg class="${on ? '' : 'off'}" `);
    }).join('');
    return `<span class="ch3-p">${esc('Sea snails for the ranch kids: ' + found() + ' of ' + SNAILS.length + '.')}</span><span class="ch3-snail-tally" role="img" aria-label="${found()} of ${SNAILS.length} snails found">${icons}</span>`;
  }

  // ---------- LEAVE HER on BUBBLE ----------
  const wandC = WAND ? new THREE.Vector3(WAND.x, WAND.y, WAND.z).addScaledVector(WAND.up, TUNE.SIZE * TUNE.BIG * 0.35) : null;
  const leaveRow = {
    id: 'snail-leave', word: 'LEAVE HER', label: 'Leave Old Wanderer where she lives', prio: 3,
    near(P) {
      if (!leaveOK || !wandC || !active) return null;
      const dx = P.pos.x - wandC.x, dy = P.pos.y - wandC.y, dz = P.pos.z - wandC.z, d2 = dx * dx + dy * dy + dz * dz;
      return d2 < TUNE.LEAVE_R * TUNE.LEAVE_R ? Math.sqrt(d2) : null;
    },
    run() { leaveHer(); },
  };
  let rowIn = false;

  // ---------- each frame ----------
  // where the snail you are holding still beside is, for js/main.js's camera (it leans a little to one side, so your own
  // penguin isn't in front of it), or null: nobody is talked to then, and with reduced motion the view stays as it is
  const peekV = new THREE.Vector3();
  // (a card open: 'hold', the view stays as it is; talking never moves the camera)
  const peek = () => (!active || C.calm() ? null : C.parts.story?.open ? 'hold' : target && dwell > 0.15 ? centreOf(target, peekV) : null);
  const cam = new THREE.Vector3(), sc = new THREE.Vector3();
  const centreOf = (s, out) => out.set(s.x, s.y, s.z).addScaledVector(s.up, s.size * 0.4);
  // how near you are: from you or your flippers out in front (the rock keeps your middle half a metre off it, and a
  // snail tucked under a ledge is a reach away), whichever is nearer
  const front = new THREE.Vector3();
  const reachTo = (P, c) => { front.copy(P.pos).addScaledVector(P.head || P.fwd || v0.set(0, 0, 0), TUNE.FRONT); return Math.min(P.pos.distanceTo(c), front.distanceTo(c)); };
  function pickable(s) { return s.wanderer || !taken(s.id); }
  function update(dt, P, t, camera) {
    if (!active) return;
    time += dt;
    const calm = C.calm();
    if (camera) cam.copy(camera.position); else cam.copy(P.pos);
    // hold still: the nearest snail within reach, you slower than STILL, the card shut, not riding or racing
    let best = null, bd = Infinity;
    const can = !busy() && !C.parts.story?.open && !P.floatUp;
    if (can) for (const s of spots) {
      if (!pickable(s) || (s.wanderer && (leaveOK || leftNow))) continue;   // (by her, found: LEAVE HER is the word now)
      const r = s.wanderer ? TUNE.REACH + 0.25 : TUNE.REACH;   // (measured to her shell's middle: she is big)
      const d = reachTo(P, centreOf(s, sc));
      if (d < r && d < bd) { best = s; bd = d; }
      if (!tipNear && d < TUNE.TIP_R && !s.wanderer) { tipNear = true; C.tip?.('tip-snail', 'Gentle hands <small>Hold still beside a snail: it lets go on its own</small>'); }
    }
    const speed = P.vel.length();
    if (best !== target) { target = best; dwell = 0; }
    if (target && speed < TUNE.STILL && dt > 0) dwell += dt;
    else if (target && speed >= TUNE.STILL) dwell = 0;   // (swimming off: it uncurls, nothing hurt)
    if (target && dwell >= TUNE.HOLD) {
      if (target.wanderer) findHer(); else take(target.id);
    }
    // LEAVE HER: only while you are by her; once you swim off, the next stay starts it over
    if (wandC && leaveOK && P.pos.distanceTo(wandC) > TUNE.LEAVE_R + 1.5) leaveOK = false;
    if (wandC && leftNow && P.pos.distanceTo(wandC) > TUNE.LEAVE_R + 3) leftNow = false;
    // the curls: the one you wait by curls up over the 1.5 s; the rest ease back; Old Wanderer stays as she is and her
    // babies curl round her while you are by her (and a little after)
    const herK = WAND && (target === WAND || leaveOK) ? 1 : 0;
    for (let i = 0; i < N_WILD; i++) {
      const o = inst[i], s = spots[i];
      const want = s.wanderer ? 0 : target === s ? clamp(dwell / TUNE.HOLD, 0, 1) : 0;
      o.curl = want > o.curl ? want : Math.max(want, o.curl - dt * 1.6);
    }
    for (let i = I_WB; i < N; i++) { const o = inst[i]; o.curl = herK > o.curl ? Math.min(herK, o.curl + dt * 1.6) : Math.max(herK, o.curl - dt * 0.8); }
    // the tank: drawn while you can see it (from above the water, not too far); the baby waves as you swim past
    const above = hooks.topside ? !!hooks.topside.above : cam.y > 0;
    const tankNear = (cam.x - TANK.x) ** 2 + (cam.z - TANK.z) ** 2 < TUNE.TANK_SEE * TUNE.TANK_SEE;
    tankGroup.visible = above && tankNear;
    const b = inst[I_BABY];
    if (b.waveT >= 0) { b.waveT += dt; if (b.waveT > TUNE.WAVE_T) { b.waveT = -1; waveGap = TUNE.WAVE_GAP; } }
    else if (b.show && (waveGap -= dt) <= 0 && Math.hypot(P.pos.x - TANK.x, P.pos.z - TANK.z) < TUNE.WAVE_R) { b.waveT = 0; say('wave'); }
    // draw them: the wild ones within sight, the tank's while it shows
    const see2 = TUNE.SEE * TUNE.SEE;
    for (let i = 0; i < N; i++) {
      const o = inst[i];
      const inTank = i >= I_TANK && i < I_WB;
      const vis0 = o.show;
      if (inTank ? !tankGroup.visible : (o.pos.x - cam.x) ** 2 + (o.pos.z - cam.z) ** 2 > see2) o.show = false;
      const crawl = inTank && !calm && i !== I_BABY ? Math.sin(time * 0.12 + o.ph) * 0.35 : 0;
      draw(o, o.curl, i === I_BABY && o.waveT >= 0 ? o.waveT : 0, crawl, calm);
      o.show = vis0;
    }
    shellMesh.instanceMatrix.needsUpdate = true; bodyMesh.instanceMatrix.needsUpdate = true; stalkMesh.instanceMatrix.needsUpdate = true;
    drawSlugs(time, calm, cam, false);
    // the charm on your saddle (beside the seat, hanging at its flank), once Pip has carved it
    const h = C.parts.ride?.h;
    if (charmed() && h && h.visible && h.group?.visible && h.tack && h.s?.seatAnchor) {
      h.s.seatAnchor.updateWorldMatrix(true, false);
      h.s.seatAnchor.getWorldPosition(v0);
      const cy = Math.cos(h.yaw), sy = Math.sin(h.yaw);
      charm.position.set(v0.x + cy * 0.34, v0.y - 0.16, v0.z - sy * 0.34);
      charm.rotation.set(0, h.yaw, calm ? 0 : Math.sin(time * 2.2) * 0.15);
      charm.visible = true;
    } else charm.visible = false;
  }

  const api = {
    TUNE, spots, wbabies, slugSpots, TANK, KEPT_NAMES, BABY_NAMES, hollisPages,
    meshes: { shellMesh, bodyMesh, stalkMesh, slugMesh, tankGroup, charm, tag },
    begin() {
      active = true; time = 0; target = null; dwell = 0; leaveOK = false; leftNow = false;
      tipNear = has('tip-snail');
      if (!rowIn) { rowIn = true; C.act.add(leaveRow); }
      fromSave();
      // (everything drawn once now, so the first frames don't wait)
      for (const o of inst) draw(o, 0, 0, 0, true);
      shellMesh.instanceMatrix.needsUpdate = true; bodyMesh.instanceMatrix.needsUpdate = true; stalkMesh.instanceMatrix.needsUpdate = true;
      drawSlugs(0, true, cam, true);
    },
    end() { active = false; pip.classList.add('hidden'); charm.visible = false; },
    update, pagesFor, goalHtml, peek,
    // for tests
    state() {
      return { carried: carried().slice(), given: given().slice(), wanderer: ch3.ranch.wandererFound, paid: { snails: ch3.paid.snails.slice(), wanderer: ch3.paid.wanderer }, found: found(),
        target: target ? target.id : null, dwell: +dwell.toFixed(2), leaveOK, baby: babyName(), babyDue: babyDue(), charm: charm.visible, charmed: charmed(), tank: tankGroup.visible,
        curls: inst.slice(0, N_WILD).map((o) => +o.curl.toFixed(2)), babies: inst.slice(I_WB).map((o) => +o.curl.toFixed(2)), wave: inst[I_BABY].waveT, word: C.act.word,
        shown: inst.slice(0, N_WILD).map((o) => o.show), inTank: inst.slice(I_TANK, I_WB).map((o) => o.show), log: log.slice(-30) };
    },
    pickNow: (id) => take(id),
    findNow: () => findHer(),
    leaveNow: () => (leaveOK ? leaveHer() : false),
    giveNow: () => { const q = (who, line) => ({ title: who, html: line }); return giveAll(q); },
    nameBaby,
    centre: (id) => { const s = byId[id]; return s ? centreOf(s, new THREE.Vector3()) : null; },
    reach: (id) => { const s = byId[id]; return s ? reachTo(C.P, centreOf(s, new THREE.Vector3())) : null; },
  };
  return api;
}
