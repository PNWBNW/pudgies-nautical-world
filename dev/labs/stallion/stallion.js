// The tide stallion. A rideable seahorse breed: an arched neck and a soft horse's face with round cheeks, pointed ears,
// a mane of swept-back plumes with a line of white foam along each, a forelock, sea-fan fins at the shoulders that open
// like wings at a gallop, a barrel strong enough to sit on, a banded, curled tail, and a row of soft glow spots along
// the back that brighten when it is happy.
//
//   createStallion(opts) -> { group, update(dt, state), setSaddled(bool), setMood(name), setColor(name), setAccent(colour),
//                             lookAt(vec3 | null), setTell(name | null), setRidden(bool | null), seatAnchor, mouthAnchor,
//                             triangles, ... }
//   exports too: COATS, COAT_NAMES, WILD_COATS, TAME_COATS (both every coat), RIDER_ACCENTS, accentOn(colour, coat), MOODS
//
// ONE skinned mesh and one draw call, saddled or not: the tack is the tail of the index buffer and setSaddled moves the
// draw range. The skeleton (27 bones: the seat has its own) is made here, in code; every motion is procedural. The face (eyes, lids, blush,
// smile, the startled "o") lies in the skin and moves by per-vertex offsets and seven weights (two uniforms), not bones. Colours are flat vertex
// colours (a coat is a colour attribute; everything else is shared), no textures. MeshLambertMaterial, front faces
// only (the thin fins and the reins carry their own back faces). Forward is +Z, up is +Y, as the penguin. Metres.
//
// Ink: the body writes alpha 0.5 into the ink pass's picture (the "soft surface" mark the sand uses, inkstyle.js),
// so its low-poly facets draw no crease lines of their own and it keeps a clean outline; the fin ribs and the tack
// write 1 and keep theirs. The group and the mesh are tagged `userData.inkHero = true`, as the fish and the penguin.
import * as THREE from '../vendor/three.module.min.js';

const TAU = Math.PI * 2;
const SCALE = 0.74;                      // design units -> metres (the whole animal). See NOTES.md, "Size".

// ---------- coats ----------
// body, belly (chest, chin and muzzle), band (the tail's rings, the eyelids), fin (mane, spine stripe, fins, tail tip),
// fin2 (the accent: mane tips, the fins' outer band, inside the ears), tip (foam on the mane), spot (glow: on midnight,
// the stars). Every coat is met in the wild and can be tamed: the herds mix them all (WILD_COATS and TAME_COATS are both
// every coat, kept for the callers that read them). Each body stands apart from every other's (NOTES.md, "Coats").
export const COATS = {
  seagrass: { body: 0x84d29c, belly: 0xeef8dc, band: 0x6bbd88, fin: 0x3a8f82, fin2: 0x8fdcc8, tip: 0xf2fbf0, spot: 0x4fd0c6 },
  mist:     { body: 0xb5d6ed, belly: 0xf6fbff, band: 0x97c1de, fin: 0x4a8fd0, fin2: 0xb8e4f6, tip: 0xf4fbff, spot: 0x7ad8ee },
  kelp:     { body: 0xb7d25d, belly: 0xf8fad2, band: 0x9cb94e, fin: 0x4a9a3e, fin2: 0xd2ee86, tip: 0xfbffe6, spot: 0xcdea6a },
  coral:    { body: 0xff927c, belly: 0xfff0dc, band: 0xf2705f, fin: 0xdb4474, fin2: 0xffb0c0, tip: 0xfff6ee, spot: 0xffd86e },
  tide:     { body: 0x45b4d6, belly: 0xf0fbf4, band: 0x2b94c2, fin: 0x2a5fb0, fin2: 0xffc76a, tip: 0xffffff, spot: 0xbafff0 },
  sunpatch: { body: 0xffcb52, belly: 0xfff6d8, band: 0xf2a93a, fin: 0xee7f2a, fin2: 0xff9fb4, tip: 0xfffdf0, spot: 0xfff6c0 },
  pearl:    { body: 0xcdbaf4, belly: 0xfcf5ff, band: 0xb09ae6, fin: 0xee6aa8, fin2: 0xffb4d8, tip: 0xffffff, spot: 0x8ff2ea },
  mint:     { body: 0x6ff0bc, belly: 0xf4fff6, band: 0x4cd6a0, fin: 0x14a88a, fin2: 0xfff07a, tip: 0xffffff, spot: 0xfff6a0 },
  rose:     { body: 0xff9cc8, belly: 0xfff2f8, band: 0xf27aa8, fin: 0xd23f8c, fin2: 0xffe27a, tip: 0xfffaf4, spot: 0xfff0a0 },
  sky:      { body: 0x7fb4ff, belly: 0xf6fbff, band: 0x5f96ee, fin: 0xffffff, fin2: 0xffe066, tip: 0xffffff, spot: 0xfff8c8 },
  sunset:   { body: 0xffa04a, belly: 0xfff0dc, band: 0xff7a5a, fin: 0x8a4fd8, fin2: 0xff6fa8, tip: 0xfff4e6, spot: 0xffe066 },
  midnight: { body: 0x3a4aa0, belly: 0xb4c0f4, band: 0x26337e, fin: 0x6a5ae0, fin2: 0x9fd8ff, tip: 0xeef4ff, spot: 0xfff2a0 },
};
export const COAT_NAMES = Object.keys(COATS);
export const WILD_COATS = COAT_NAMES;   // (every coat is met wild)
export const TAME_COATS = COAT_NAMES;   // (and every coat can be tamed)
export const YOURS = 'pearl';            // setColor('yours')
// colours to tell riders apart from above (opts.accent, setAccent): six far apart from each other. On a coat too near
// one of them, the stallion shows it in a shade that stands clear of that coat (accentOn, below): the yellow rider's
// bonnet goes deep gold on a sunpatch coat, the orange one rust on coral and sunset. (White was one: it could not
// stand clear of the pale coats in any shade, so the blue is in its place.)
export const RIDER_ACCENTS = [0xffd23f, 0x7cf03c, 0xf0189c, 0x2a6bff, 0xff7a1a, 0x7038ff];
const COMMON = { eye: 0x14182c, shine: 0xffffff, blush: 0xff7f9c, leather: 0xd8362f, leather2: 0xa9231f, strap: 0x8a2420, trim: 0x18a7a0, shell: 0x7ff0e0 };
const SLOTS = ['body', 'belly', 'band', 'fin', 'fin2', 'tip', 'spot', 'eye', 'shine', 'blush', 'leather', 'leather2', 'strap', 'trim', 'shell'];
const SLOT = Object.fromEntries(SLOTS.map((s, i) => [s, i]));

// ---------- the rider's colour against the coat ----------
// accentOn(colour, coat) -> hex: the rider's colour as it shows on that coat. It keeps its hue and moves its lightness
// (CIE L*) the least it can until it stands ACCENT_GAP clear of the coat's body and band (CIE76 ΔE, lightness counted
// twice: it is lightness that tells under the ink and the water's light); a colour already clear comes back as it is.
// setAccent and setColor apply it, so a caller passes the rider's own colour and never thinks about the coat.
const ACCENT_GAP = 46;
const HAT_BROWNS = [0x8a5a2e, 0xb98247, 0x4a2e1d, 0xb98a52, 0x6b4226];   // (penguin.js: the brown hats, the player's and the ranch hands', brim, crown and band)
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), unlin = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const LABW = [0.95047, 1, 1.08883], labF = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), labFi = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
function hexLab(h) {
  const [r, g, b] = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => lin(v / 255));
  const X = labF((0.4124 * r + 0.3576 * g + 0.1805 * b) / LABW[0]), Y = labF(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = labF((0.0193 * r + 0.1192 * g + 0.9505 * b) / LABW[2]);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
function labHex([L, a, b]) {   // (null when out of the sRGB gamut)
  const Y = (L + 16) / 116, X = labFi(Y + a / 500) * LABW[0], Z = labFi(Y - b / 200) * LABW[2], Yl = labFi(Y);
  const rgb = [3.2406 * X - 1.5372 * Yl - 0.4986 * Z, -0.9689 * X + 1.8758 * Yl + 0.0415 * Z, 0.0557 * X - 0.204 * Yl + 1.057 * Z].map(unlin);
  if (rgb.some((v) => v < -0.002 || v > 1.002 || Number.isNaN(v))) return null;
  return rgb.reduce((h, v) => (h << 8) | Math.round(Math.min(1, Math.max(0, v)) * 255), 0);
}
const gapOf = (A, B) => Math.hypot((A[0] - B[0]) * 2, A[1] - B[1], A[2] - B[2]);
const ACC_MEMO = {};
export function accentOn(colour, coat) {
  const hex = new THREE.Color(colour).getHex(), c = COATS[coat === 'yours' ? YOURS : coat];
  if (!c) return hex;
  const key = hex + '|' + coat;
  if (ACC_MEMO[key] != null) return ACC_MEMO[key];
  const ground = [hexLab(c.body), hexLab(c.band)], [L, a, b] = hexLab(hex);
  const clear = (lab) => ground.every((g) => gapOf(lab, g) >= ACCENT_GAP);
  let out = hex;
  if (!clear([L, a, b])) {   // the nearest shade that is clear: lightness moved, and chroma given up only where the gamut makes it
    // (the hue may turn a little toward red, 20 degrees at most, where that keeps the colour vivid: orange on a coral coat goes a
    // deep red-orange, not a rust brown near the riders' hats; yellow on sunset a strong gold, not cream)
    let best = Infinity;
    const others = RIDER_ACCENTS.filter((x) => x !== hex).map(hexLab), apart = (lab) => others.every((o) => Math.hypot(lab[0] - o[0], lab[1] - o[1], lab[2] - o[2]) >= 40);   // (a turned hue keeps clear of the other riders' colours)
    const hats = HAT_BROWNS.map(hexLab), notHat = (lab) => hats.every((o) => Math.hypot(lab[0] - o[0], lab[1] - o[1], lab[2] - o[2]) >= 30);   // (and never a brown or an olive near the riders' hats: a bow should read as a bow)
    const hue = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360, dir = hue > 40 && hue < 200 ? -1 : 1;   // (turned toward red, never toward green: no olive golds)
    for (let dt = 0; dt <= 20; dt += 5) {
      const dh = dt * dir, ch = Math.cos(dh * Math.PI / 180), sh = Math.sin(dh * Math.PI / 180), a1 = a * ch - b * sh, b1 = a * sh + b * ch;
      for (let L2 = 10; L2 <= 97; L2 += 1) for (let k = 1; k >= 0.3; k -= 0.05) {
        const cost = Math.abs(L2 - L) * (L2 > L ? 1.3 : 1) + 80 * (1 - k) + dt * 0.9;   // (a deeper shade before a paler one: it keeps the colour)
        if (cost >= best) continue;
        const h = labHex([L2, a1 * k, b1 * k]);
        if (h != null && clear(hexLab(h)) && notHat(hexLab(h)) && (dt === 0 || apart(hexLab(h)))) { best = cost; out = h; }
      }
    }
    // (nothing vivid clears it (yellow on the sunpatch coat): the palest shade of it that does, a near-white bow, not a beige)
    for (let L2 = 97; L2 >= 80 && best === Infinity; L2 -= 1) for (let k = 0.3; k >= 0; k -= 0.05) {
      const h = labHex([L2, a * k, b * k]);
      if (h != null && clear(hexLab(h)) && notHat(hexLab(h))) { best = 0; out = h; break; }
    }
  }
  return (ACC_MEMO[key] = out);
}

// ---------- moods (targets the pose eases to) ----------
// lean: body pitch, nose up (rad). neck/head: arch back (+) or reach forward and down (-). tilt: head roll.
// crest: the mane, -1 lying flat .. 1 flared; flop: it falls to either side. ears: -1 drooped .. 1 perked; pin: laid
// flat back. lidU / lidD: the upper lid down, the lower lid up (a smiling eye). wide: the eye grows. mouth: -1 a big
// smile .. 1 no smile. gasp: the small round "o" of a startled mouth. blush: it grows (below 0 it shrinks). curl: tail, + tighter, -1 straight. fins: spread. glow: the spots.
// bob: idle heave (m) at bobRate. wig: the happy wiggle. drop: body height (m).
export const MOODS = {
  calm:    { lean: 0.08, neck: 0, head: 0, tilt: 0, crest: 0, flop: 0, ears: 0.2, pin: 0, lidU: 0, lidD: 0, wide: 0, mouth: 0, blush: 0, curl: 0, fins: 0.4, finRate: 13, glow: 0.35, bob: 0.06, bobRate: 1.5, wig: 0, drop: 0, gasp: 0 },
  curious: { lean: 0.08, neck: -0.22, head: 0.14, tilt: 0.3, crest: 0.35, flop: 0, ears: 1, pin: 0, lidU: 0, lidD: 0, wide: 0.45, mouth: -0.3, blush: 0.2, curl: 0.25, fins: 0.6, finRate: 16, glow: 0.55, bob: 0.05, bobRate: 1.8, wig: 0, drop: 0, gasp: 0 },
  happy:   { lean: 0.14, neck: 0.1, head: -0.05, tilt: 0, crest: 0.6, flop: 0, ears: 0.8, pin: 0, lidU: 0, lidD: 0, wide: 0.25, mouth: -0.5, blush: 1, curl: 0.7, fins: 0.9, finRate: 20, glow: 1.15, bob: 0.12, bobRate: 3.4, wig: 1, drop: 0.04, gasp: 0 },
  tired:   { lean: 0.0, neck: -0.3, head: 0.3, tilt: 0, crest: -1, flop: 1, ears: -0.15, pin: 0, lidU: 0.62, lidD: 0.3, wide: 0.2, mouth: -0.45, blush: 0.7, curl: -0.5, fins: 0.05, finRate: 5, glow: 0.05, bob: 0.035, bobRate: 0.9, wig: 0, drop: -0.14, gasp: 0 },
  spooked: { lean: 0.3, neck: 0.36, head: -0.32, tilt: 0, crest: -0.9, flop: 0, ears: 0.9, pin: 0.3, lidU: 0, lidD: 0, wide: 1, mouth: 0.6, blush: -1.6, curl: 1.5, fins: 1.3, finRate: 30, glow: 0.15, bob: 0.02, bobRate: 5, wig: 0, drop: 0.05, gasp: 1 },
};
const ALERT = { lean: 0.18, neck: 0.26, head: -0.2, tilt: 0, crest: 1, flop: 0, ears: 1, pin: 0, lidU: 0, lidD: 0, wide: 0.55, mouth: 0.5, blush: 0, curl: 0.15, fins: 0.7, finRate: 9, glow: 0.3, bob: 0.015, bobRate: 1.5, wig: 0, drop: 0.02, gasp: 0 };
export const MOOD_NAMES = Object.keys(MOODS);
// taming tells (CHAPTER3.md, Taming): drawn on the body for a moment before a buck
const RIDE_LIE = [1.1, 1, 0.8, 0.45, 0, 0];   // (ridden: the plumes between the ears lie back down the neck and do not stand up when it is happy or alert, so head-on they are not in front of the rider's face; see the mane in update)
const RIDE_CARRY = 0.9;   // (ridden and standing: how much lower and further forward the head is carried; see the neck in update)
export const TELLS = ['left', 'right', 'breach', 'dive'];

// ---------- the shape: a spine in the YZ plane, from the hip to the tip of the muzzle, then the tail by its curl ----------
// [z, y, dorsal radius, ventral radius, half width]   (design units; SCALE makes them metres)
const CP = [
  [-1.30, -0.08, 0.36, 0.40, 0.42],   // 0 hip
  [-0.78, 0.03, 0.50, 0.62, 0.66],    // 1 loin
  [-0.15, 0.14, 0.54, 0.76, 0.80],    // 2 barrel (the seat is on this)
  [0.56, 0.38, 0.50, 0.76, 0.72],     // 3 chest
  [1.09, 0.92, 0.40, 0.52, 0.48],     // 4 shoulder
  [1.25, 1.44, 0.31, 0.34, 0.35],     // 5 neck
  [1.43, 1.86, 0.37, 0.35, 0.43],     // 6 poll
  [1.86, 2.08, 0.58, 0.50, 0.73],     // 7 head (round, with cheeks)
  [2.31, 1.88, 0.36, 0.34, 0.42],     // 8 muzzle (wide and soft; the face slopes in to it, and the eyes lie on that slope)
  [2.58, 1.76, 0.30, 0.28, 0.375],    // 9
  [2.73, 1.70, 0.28, 0.26, 0.355],    // 10 tip (blunt)
];
const NCP = CP.length;
const crom = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
function spineRaw(c) {
  c = Math.max(0, Math.min(NCP - 1, c));
  const i = Math.min(NCP - 2, Math.floor(c)), t = c - i;
  const P = (k) => CP[Math.max(0, Math.min(NCP - 1, k))];
  const out = [];
  for (let k = 0; k < 5; k++) out.push(crom(P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k], t));
  return out;
}
const TAIL = { L: 3.0, turn: TAU * 1.2, pow: 1.55, r1: 0.07, N: 260, tab: null, phi0: 0 };
function tailTable() {
  if (TAIL.tab) return TAIL.tab;
  const a = spineRaw(0), b = spineRaw(0.02);
  TAIL.phi0 = Math.atan2(a[1] - b[1], a[0] - b[0]);   // leaving the hip, away from the head
  const tab = []; let z = a[0], y = a[1];
  const ds = TAIL.L / TAIL.N;
  for (let i = 0; i <= TAIL.N; i++) {
    const s = i * ds, phi = TAIL.phi0 + TAIL.turn * Math.pow(s / TAIL.L, TAIL.pow);
    tab.push([z, y, phi]);
    const pm = TAIL.phi0 + TAIL.turn * Math.pow((s + ds / 2) / TAIL.L, TAIL.pow);
    z += Math.cos(pm) * ds; y += Math.sin(pm) * ds;
  }
  return (TAIL.tab = tab);
}
const tailPhi = (s) => TAIL.phi0 + TAIL.turn * Math.pow(Math.max(0, s) / TAIL.L, TAIL.pow);
// sigma: 0..10 along the body (the control points), 0..-1 down the tail
function frame(sig) {
  if (sig >= 0) {
    const p = spineRaw(sig), a = spineRaw(sig - 0.01), b = spineRaw(sig + 0.01);
    let tz = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tz, ty) || 1; tz /= l; ty /= l;
    if (sig < 0.01) { tz = -Math.cos(tailTable() && TAIL.phi0); ty = -Math.sin(TAIL.phi0); }
    return { z: p[0], y: p[1], tz, ty, rd: p[2], rv: p[3], rx: p[4] };
  }
  const tab = tailTable(), f = Math.min(1, -sig), u = f * TAIL.N, i = Math.min(TAIL.N - 1, Math.floor(u)), t = u - i;
  const A = tab[i], B = tab[i + 1], phi = A[2] + (B[2] - A[2]) * t;
  const k = Math.pow(f, 0.85), h = CP[0];
  return { z: A[0] + (B[0] - A[0]) * t, y: A[1] + (B[1] - A[1]) * t, tz: -Math.cos(phi), ty: -Math.sin(phi),
    rd: h[2] + (TAIL.r1 - h[2]) * k, rv: h[3] + (TAIL.r1 - h[3]) * k, rx: h[4] + (TAIL.r1 - h[4]) * k };
}

// ---------- the skeleton ----------
// every bone is axis-aligned at rest, so a bone's rotation is a plain "bend in the plane (x), yaw (y), roll (z)"
const TAIL_F = [0, 0.12, 0.25, 0.39, 0.53, 0.67, 0.81];      // where each tail bone starts, as a part of the tail
const JOINT = { hip: 0.7, root: 1.6, chest: 2.6, neck1: 3.9, neck2: 5.0, head: 6.2, snout: 8.3 };
// the mane: [sigma, length, lean (0: straight out of the neck .. 1: along it, toward the head)]
const MANE = [[6.85, 0.8, -0.35], [6.35, 0.95, 0.1], [5.8, 0.95, 0.35], [5.25, 0.85, 0.5], [4.7, 0.7, 0.6], [4.15, 0.52, 0.6]];
const BONES = [];
const B = {};
function defBones() {
  if (BONES.length) return;
  const add = (name, parent, pos, extra = {}) => { B[name] = BONES.length; BONES.push({ name, parent: parent == null ? -1 : B[parent], pos, ...extra }); };
  const at = (sig) => { const f = frame(sig); return [0, f.y, f.z]; };
  add('root', null, at(JOINT.root));
  add('hip', 'root', at(JOINT.hip));
  TAIL_F.forEach((f, k) => add('tail' + (k + 1), k ? 'tail' + k : 'hip', at(-f), { curl: tailPhi((TAIL_F[k + 1] ?? 1) * TAIL.L) - tailPhi(f * TAIL.L) }));
  add('chest', 'root', at(JOINT.chest));
  add('neck1', 'chest', at(JOINT.neck1));
  add('neck2', 'neck1', at(JOINT.neck2));
  add('head', 'neck2', at(JOINT.head));
  add('snout', 'head', at(JOINT.snout));
}
// the body's bones along sigma, low to high, and where one hands over to the next: [sigma, below, above]
function chain(sig) {
  const names = ['tail7', 'tail6', 'tail5', 'tail4', 'tail3', 'tail2', 'tail1', 'hip', 'root', 'chest', 'neck1', 'neck2', 'head', 'snout'];
  const cuts = [];
  for (let k = 6; k >= 1; k--) cuts.push([-TAIL_F[k], 0.045, 0.045]);
  cuts.push([0, 0.04, 0.3], [JOINT.hip, 0.35, 0.35], [JOINT.chest, 0.4, 0.4], [JOINT.neck1, 0.4, 0.4], [JOINT.neck2, 0.45, 0.45], [JOINT.head, 0.4, 0.4], [JOINT.snout, 0.3, 0.3]);
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const out = [];
  for (let k = 0; k < names.length; k++) {
    const lo = k === 0 ? 1 : sm(cuts[k - 1][0] - cuts[k - 1][1], cuts[k - 1][0] + cuts[k - 1][2], sig);
    const hi = k === names.length - 1 ? 0 : sm(cuts[k][0] - cuts[k][1], cuts[k][0] + cuts[k][2], sig);
    const w = lo * (1 - hi);
    if (w > 0.001) out.push([B[names[k]], w]);
  }
  return out;
}
const owner = (sig) => chain(sig).sort((a, b) => b[1] - a[1])[0][0];

// ---------- building the geometry (once; shared by every stallion) ----------
const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const DEG = Math.PI / 180;
// the rings are not evenly divided: a narrow face along the top is the spine stripe, and one vertex runs under the belly
const RING = [80, 55, 30, 5, -20, -45, -68, -90, -112, -135, -160, -185, -210, -235, -260].map((d) => d * DEG);
const RING_TAIL = [77, 38, 0, -45, -90, -135, -180, -218, -257].map((d) => d * DEG);
// morph channels (a displacement per vertex, a weight per stallion): 0 the spots swell, 1 the eyes widen, 2 the blush
// grows, 3 the smile goes; 4 the upper lids open, 5 the lower lids open, 6 the startled "o" of a mouth closes (those three are built shut
// and morph open, and the lids bow out over the eye on the way: aBow)
const CH = { spot: 0, eye: 1, blush: 2, mouth: 3, lidU: 4, lidD: 5, gasp: 6, rein: 7 };
let BUILT = null;
function build() {
  if (BUILT) return BUILT;
  defBones();
  const mk = () => ({ pos: [], nrm: [], slot: [], fx: [], morph: [], bow: [], si: [], sw: [], tris: 0 });
  const body = mk(), tack = mk();
  const push = (b, v, slot, glow, cst, ink) => {
    b.pos.push(v.p[0] * SCALE, v.p[1] * SCALE, v.p[2] * SCALE); b.nrm.push(v.n[0], v.n[1], v.n[2]); b.slot.push(slot);
    b.fx.push(glow, cst, v.ink ?? ink);
    const m = v.puff ? V3.mul(v.puff, SCALE) : [0, 0, 0]; b.morph.push(m[0], m[1], m[2], v.ch ?? 0);
    const bo = v.bow ? V3.mul(v.bow, SCALE) : [0, 0, 0]; b.bow.push(bo[0], bo[1], bo[2]);
    const bw = v.bw.slice().sort((x, y) => y[1] - x[1]).slice(0, 4), tot = bw.reduce((s, x) => s + x[1], 0);
    for (let k = 0; k < 4; k++) { b.si.push(bw[k] ? bw[k][0] : 0); b.sw.push(bw[k] ? bw[k][1] / tot : 0); }
  };
  // a triangle, wound to agree with its vertices' normals (front faces only are drawn)
  const tri = (b, v0, v1, v2, slot, glow = 0, cst = 0, ink = 0) => {
    const fn = V3.cross(V3.sub(v1.p, v0.p), V3.sub(v2.p, v0.p));
    if (Math.hypot(fn[0], fn[1], fn[2]) < 1e-9) return;
    const flip = V3.dot(fn, V3.add(V3.add(v0.n, v1.n), v2.n)) < 0;
    push(b, v0, slot, glow, cst, ink); push(b, flip ? v2 : v1, slot, glow, cst, ink); push(b, flip ? v1 : v2, slot, glow, cst, ink);
    b.tris++;
  };
  const quad = (b, a, bb, c, d, slot, glow = 0, cst = 0, ink = 0) => { tri(b, a, bb, c, slot, glow, cst, ink); tri(b, a, c, d, slot, glow, cst, ink); };
  const back = (v) => ({ ...v, n: V3.mul(v.n, -1) });
  // a thin sheet seen from both sides: its faces twice, the second set turned round
  const tri2 = (b, v0, v1, v2, slot, ink = 0, cst = 0) => { tri(b, v0, v1, v2, slot, 0, cst, ink); tri(b, back(v0), back(v1), back(v2), slot, 0, cst, ink); };
  const quad2 = (b, a, bb, c, d, slot, ink = 0) => { tri2(b, a, bb, c, slot, ink); tri2(b, a, c, d, slot, ink); };
  // a point on the skin: sigma along, a round (90 deg: the back; 0 and 180: the flanks), off: out along the normal
  const surf = (sig, a, off = 0, k = 1, shift = 0) => {
    const f = frame(sig), ca = Math.cos(a), sa = Math.sin(a), r = (sa >= 0 ? f.rd : f.rv) * k;
    const N = [0, f.tz, -f.ty];                       // dorsal
    const T = [0, f.ty, f.tz];
    const n = V3.norm([ca / f.rx, N[1] * sa / r * k, N[2] * sa / r * k]);
    const p = [f.rx * k * ca + n[0] * off, f.y + N[1] * r * sa + T[1] * shift + n[1] * off, f.z + N[2] * r * sa + T[2] * shift + n[2] * off];
    return { p, n, T, N, bw: chain(sig), sig, a };
  };
  const SLOTID = (s) => SLOT[s];
  const sm01 = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  // a tube of rings [{ sig, k, shift }] round the angles `angs`, closed with a pole at either end if asked
  const tube = (b, rings, angs, slotFn, { poleEnd, poleStart, ink = 0 } = {}) => {
    const sides = angs.length;
    const grid = rings.map((r) => angs.map((a) => surf(r.sig, a, 0, r.k ?? 1, (r.shift ?? 0) + (r.under ? r.under * sm01((-Math.sin(a) - 0.75) / 0.2) : 0))));
    const mid = (j) => { const a0 = angs[j], a1 = j + 1 < sides ? angs[j + 1] : angs[0] - TAU; return (a0 + a1) / 2; };
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < sides; j++) {
      const j1 = (j + 1) % sides, sm = (rings[i].sig + rings[i + 1].sig) / 2;
      quad(b, grid[i][j], grid[i + 1][j], grid[i + 1][j1], grid[i][j1], SLOTID(slotFn(sm, mid(j), i)), 0, 0, ink);
    }
    const pole = (ri, shift, dir) => {
      const r = rings[ri], f = frame(r.sig);
      const v = { p: [0, f.y + f.ty * shift, f.z + f.tz * shift], n: [0, f.ty * dir, f.tz * dir], bw: chain(r.sig) };
      for (let j = 0; j < sides; j++) tri(b, v, grid[ri][j], grid[ri][(j + 1) % sides], SLOTID(slotFn(r.sig, mid(j), ri)), 0, 0, ink);
    };
    if (poleEnd != null) pole(rings.length - 1, poleEnd, 1);
    if (poleStart != null) pole(0, poleStart, -1);
  };
  const stripe = (a) => Math.abs(Math.sin(a) - 1) < 0.04 && Math.cos(a) * Math.cos(a) < 0.05;   // the narrow face along the top
  const under = (a, lim) => Math.sin(a) < lim;

  // --- body: hip to muzzle. Cream from the belly up the chest to the chin and over the end of the muzzle; a stripe
  //     in the mane's colour down the spine, for the camera overhead ---
  const mainSig = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.45, 3.9, 4.35, 4.8, 5.3, 5.8, 6.2, 6.6, 7, 7.4, 7.8, 8.2, 8.7, 9.2, 9.7, 10];
  // Under the jaw the spine turns tighter than the head is deep, so three rings met at one point there and folded
  // over each other (thin see-through slits at the throat, from below). Their undersides are slid along the head
  // to follow one another again: back a little at the throat, forward under the cheeks.
  const UNDER = { 6.6: -0.055, 7: 0.02, 7.4: 0.13 };
  const rings = mainSig.map((sig) => ({ sig, under: UNDER[sig] }));
  // the end of the muzzle: a soft dome. [k, shift]: the ring's size and how far forward it is
  const TIP = [[1, 0], [0.9, 0.075], [0.6, 0.15], [0, 0.185]];
  const tipShift = (k) => { for (let i = 0; i + 1 < TIP.length; i++) if (k >= TIP[i + 1][0]) return TIP[i][1] + (TIP[i + 1][1] - TIP[i][1]) * (TIP[i][0] - k) / (TIP[i][0] - TIP[i + 1][0]); return TIP[TIP.length - 1][1]; };
  // a point on that dome, by where it is across it (px, py: parts of the muzzle's half width and half height)
  const cap = (px, py, lift = 0.014) => { const k = Math.hypot(px, py); return surf(10, Math.atan2(py, px), 0, k, tipShift(k) + lift); };
  rings.push({ sig: 10, k: TIP[1][0], shift: TIP[1][1] }, { sig: 10, k: TIP[2][0], shift: TIP[2][1] });
  tube(body, rings, RING, (s, a) => {
    if (s > 8.95) return 'belly';
    if (stripe(a) && s < 6.3) return 'fin';
    return under(a, s > 6.9 ? -0.62 : s > 2.4 ? -0.3 : -0.45) && s < 8.3 ? 'belly' : 'body';
  }, { poleEnd: TIP[3][1] });
  // --- tail: starting inside the hip; bony bands down it, the stripe along its top, the tip dipped in the fin colour ---
  const tr = [{ sig: 0.4, k: 0.8 }, { sig: 0.02, k: 1.03 }];
  const NT = 13;
  for (let i = 1; i <= NT; i++) tr.push({ sig: -Math.pow(i / NT, 0.92) });
  tube(body, tr, RING_TAIL, (s, a, i) => (s < -0.88 ? 'fin' : stripe(a) ? 'fin' : under(a, -0.5) && s > -0.42 ? 'belly' : i >= 2 && i % 2 === 0 ? 'band' : 'body'), { poleEnd: -0.05 });

  // --- part helpers ---
  const extra = (name, parent, pos, more = {}) => { B[name] = BONES.length; BONES.push({ name, parent: B[parent], pos, ...more }); return B[name]; };
  // a small dome sitting on the skin (spots, blush, shells)
  const disc = (b, sig, a, r, slot, { glow = 0, off = 0.03, n = 6, ink = 0, sq = 1, bw, ch = null, grow = 1 } = {}) => {
    const c = surf(sig, a, off), rim0 = surf(sig, a, 0.004);
    const t1 = c.T, t2 = V3.norm(V3.cross(c.n, t1));
    const w = bw ?? c.bw;
    const cv = { p: c.p, n: c.n, bw: w };
    const rim = Array.from({ length: n }, (_, k) => { const th = (k / n) * TAU; const d = V3.add(V3.mul(t1, Math.cos(th) * r * sq), V3.mul(t2, Math.sin(th) * r)); return { p: V3.add(rim0.p, d), n: V3.norm(V3.add(c.n, V3.mul(V3.norm(d), 0.7))), bw: w, puff: ch != null ? V3.mul(d, grow) : null, ch }; });
    for (let k = 0; k < n; k++) tri(b, cv, rim[k], rim[(k + 1) % n], SLOTID(slot), glow, 0, ink);
  };
  // the outer half of an ellipsoid (eyes and their highlights). ax: out, up, forward axes (unit); rad: along each
  const dome = (b, c, ax, rad, seg, lat, slot, bw, cst = 0, c0 = c, widen = 0.24) => {
    const pt = (th, ph) => {   // ph: 0 at the pole (out) .. 90 deg at the rim
      const l = [Math.cos(ph), Math.sin(ph) * Math.sin(th), Math.sin(ph) * Math.cos(th)];
      const p = V3.add(c, V3.add(V3.add(V3.mul(ax[0], l[0] * rad[0]), V3.mul(ax[1], l[1] * rad[1])), V3.mul(ax[2], l[2] * rad[2])));
      const n = V3.norm(V3.add(V3.add(V3.mul(ax[0], l[0] / rad[0]), V3.mul(ax[1], l[1] / rad[1])), V3.mul(ax[2], l[2] / rad[2])));
      return { p, n, bw, puff: V3.mul(V3.sub(p, c0), widen), ch: CH.eye };
    };
    const pole = pt(0, 0);
    for (let i = 0; i < lat; i++) {
      const p0 = ((i) / lat) * 1.75, p1 = ((i + 1) / lat) * 1.75;   // a little past the equator, into the head
      for (let j = 0; j < seg; j++) {
        const t0 = (j / seg) * TAU, t1 = ((j + 1) / seg) * TAU;
        if (i === 0) tri(b, pole, pt(t0, p1), pt(t1, p1), SLOTID(slot), 0, cst);
        else quad(b, pt(t0, p0), pt(t0, p1), pt(t1, p1), pt(t1, p0), SLOTID(slot), 0, cst);
      }
    }
  };
  // a fan of ribs (the shoulder fins, the back fin): the ribs are valleys and keep an ink line, the ridges between do
  // not. Seen from both sides.
  const fan = (b, base, d, nrm, R, span, wedges, bone, pleat = 0.035) => {
    const h = V3.norm(V3.cross(nrm, d)), bw = [[bone, 1]], n = wedges * 2;
    const pt = (k, rf) => {
      const th = (k / n - 0.5) * span, rib = k % 2 === 0;
      const edge = 1 - 0.1 * Math.pow(Math.abs(k / n - 0.5) * 2, 2);
      const r = R * rf * (rf > 0.9 ? (rib ? 0.9 : 1.0) * edge : 1);
      const p = V3.add(base, V3.add(V3.add(V3.mul(d, Math.cos(th) * r), V3.mul(h, Math.sin(th) * r)), V3.mul(nrm, (rib ? -pleat : pleat) * rf)));
      return { p, n: nrm, bw, ink: rib ? 1 : 0 };
    };
    const root = { p: V3.sub(base, V3.mul(d, 0.06)), n: nrm, bw, ink: 0 };
    for (let k = 0; k < n; k++) {
      tri2(b, root, pt(k, 0.58), pt(k + 1, 0.58), SLOTID('fin'));
      quad2(b, pt(k, 0.58), pt(k, 1), pt(k + 1, 1), pt(k + 1, 0.58), SLOTID('fin2'));
    }
  };
  // a plume: a closed blade with a diamond section, tapering to a point and drooping toward its tip. `up` is the edge
  // the foam runs along; faces 0 and 3 touch that edge, 1 and 2 the other. (The mane, the forelock, the ears.)
  const plume = (b, o, dir, up, len, wid, thick, bw, slotFn, { droop = 0.22, skew = 0.34, st = [[0, 0.55], [0.4, 1], [0.76, 0.74]] } = {}) => {
    const side = V3.norm(V3.cross(dir, up));
    const ctr = (t) => V3.add(o, V3.add(V3.mul(dir, len * t), V3.mul(up, -len * droop * t * t)));
    const ringAt = ([t, w]) => {
      const c = ctr(t), hu = (wid * w) / 2, ht = (thick * w) / 2;
      const v = (du, ds, n) => ({ p: V3.add(c, V3.add(V3.mul(up, du), V3.mul(side, ds))), n: V3.norm(n), bw });
      return [v(hu, 0, V3.add(up, V3.mul(dir, 0.2))), v(hu * skew, ht, V3.add(side, V3.mul(up, 0.25))), v(-hu, 0, V3.mul(up, -1)), v(hu * skew, -ht, V3.add(V3.mul(side, -1), V3.mul(up, 0.25)))];
    };
    const rs = st.map(ringAt);
    const tip = { p: ctr(1), n: V3.norm(V3.add(dir, V3.mul(up, -droop * 2))), bw };
    for (let s = 0; s + 1 < rs.length; s++) for (let f = 0; f < 4; f++) quad(b, rs[s][f], rs[s + 1][f], rs[s + 1][(f + 1) % 4], rs[s][(f + 1) % 4], SLOTID(slotFn(s, f, rs.length)));
    for (let f = 0; f < 4; f++) tri(b, rs[rs.length - 1][f], rs[rs.length - 1][(f + 1) % 4], tip, SLOTID(slotFn(rs.length - 1, f, rs.length)));
  };

  // --- eyes: big dark ovals lying IN the skin of the face, on the slope from the cheeks in to the muzzle, so both
  //     show head-on and nothing stands out past the head's outline. A white highlight on the upper, nose-ward part
  //     (it shows from the front and from the side) and a small one low and back (it shows from below). The lids are
  //     sheets over the eye, built shut and morphed open: the upper one comes down turned, so it is level seen head-on
  //     (sleepy, a blink), with a dark lash along its edge; the lower one rises into a smiling arc. A blush under each eye ---
  const EYE = { sig: 7.85, a: 0.34, face: 0.7, rf: 0.19, ru: 0.235, wide: 1.15, lidTurn: -0.1, under: 0.65 };
  const LIDU = { off: 0.042, rim: [-0.2, -0.8], corner: [-0.4, -0.8], back: { corner: [0, -0.4], side: 0.9 }, open: 0.1, droop: 0.12, rows: [[0, 0.1, 0], [0.1, 0.8, 0.15], [0.45, 1, 1.1], [0.9, 1, 1.3], [1, 1, 1.3]] };   // the upper lid (see lid, below)
  const LIDD = { off: 0.03, rim: [0.1, -0.8], corner: [-0.4, -0.8], open: 0.1, rows: [[0, 0.1, 0], [0.1, 1.2, 0.3], [0.5, 1, 1.15], [1, 1, 1.15]] };   // the lower lid
  // a small flat frame laid on the skin at (sig, a): x toward the nose and level in the calm pose, y up, then turned by tilt
  const skinFrame = (sig0, a0, tilt = 0) => {
    const e = 0.01, c = surf(sig0, a0).p;
    const dS = V3.mul(V3.sub(surf(sig0 + e, a0).p, c), 1 / e), dA = V3.mul(V3.sub(surf(sig0, a0 + e).p, c), 1 / e);
    const Ls = Math.hypot(...dS), La = Math.hypot(...dA), rho = Math.atan2(-dS[1] / Ls, dA[1] / La) + tilt, co = Math.cos(rho), si = Math.sin(rho);
    return (s, x, y, off, sc = 1) => { const a = a0 + ((x * si + y * co) * sc) / La; return surf(sig0 + ((x * co - y * si) * sc) / Ls, s > 0 ? a : Math.PI - a, off); };
  };
  // The eye is drawn on an upright plane and cast onto the skin along a level line (EYE.face from straight ahead, out
  // to the side), not laid out in the skin's own (sig, a) directions. The face there is twisted and curved, and laid
  // in the skin an oval came out head-on as a teardrop leaning to the nose, and a level lid as a slant. Cast, the
  // eye's "up" is straight up and anything level in it is level from the front, the side and between, so a lid comes
  // down level whatever the camera (as long as the head is not pitched: the moods keep it near level, see MOODS).
  const eyeCast = (() => {
    const c = surf(EYE.sig, EYE.a).p, D = [Math.sin(EYE.face), 0, Math.cos(EYE.face)], e1 = [-D[2], 0, D[0]];   // e1: level, toward the nose
    const at = (sg, a) => { const d = V3.sub(surf(sg, a).p, c); return [V3.dot(d, e1), d[1]]; };
    const memo = new Map();
    return (x, y) => {   // the (sig, a) on the +x side whose point is at (x toward the nose, y up) on the plane
      const key = Math.round(x * 1e5) + ',' + Math.round(y * 1e5);
      if (memo.has(key)) return memo.get(key);
      let sg = EYE.sig, a = EYE.a;
      for (let it = 0; it < 20; it++) {
        const f = at(sg, a), rx = f[0] - x, ry = f[1] - y;
        if (rx * rx + ry * ry < 1e-12) break;
        const h = 1e-4, fs = at(sg + h, a), fa = at(sg, a + h), j00 = (fs[0] - f[0]) / h, j01 = (fa[0] - f[0]) / h, j10 = (fs[1] - f[1]) / h, j11 = (fa[1] - f[1]) / h, det = j00 * j11 - j01 * j10;
        sg -= (j11 * rx - j01 * ry) / det; a -= (-j10 * rx + j00 * ry) / det;
      }
      const r = [sg, a]; memo.set(key, r); return r;
    };
  })();
  const eyePt = (s, x, y, off = 0, sc = 1) => { const [sg, a] = eyeCast(x * sc, (y < 0 ? y * EYE.under : y) * sc); return surf(sg, s > 0 ? a : Math.PI - a, off); };   // (a little flatter underneath)
  const blushPt = skinFrame(8.22, -0.27);
  for (const s of [1, -1]) {
    const EN = 12;
    const ev = (x, y, off) => { const v = eyePt(s, x, y, off); return { ...v, puff: V3.sub(eyePt(s, x, y, off, EYE.wide).p, v.p), ch: CH.eye }; };
    const ring = (n, k, off) => Array.from({ length: n }, (_, i) => { const th = (i / n) * TAU; return ev(Math.cos(th) * EYE.rf * k, Math.sin(th) * EYE.ru * k, off); });
    // (a dome: the rim's 12 points, 6 between it and the middle: the eye is dark and flat-lit, the rim is what shows)
    const c0 = ev(0, 0, 0.016), r1 = ring(EN / 2, 0.6, 0.014), r2 = ring(EN, 1, 0.008);
    for (let i = 0; i < EN / 2; i++) { const j = (i + 1) % (EN / 2); tri(body, c0, r1[i], r1[j], SLOT.eye); tri(body, r1[i], r2[2 * i], r2[2 * i + 1], SLOT.eye); tri(body, r1[i], r2[2 * i + 1], r2[(2 * i + 2) % EN], SLOT.eye); tri(body, r1[i], r2[(2 * i + 2) % EN], r1[j], SLOT.eye); }
    // the highlight
    const H = { x: 0.405 * EYE.rf, y: 0.4 * EYE.ru, rx: 0.38 * EYE.rf, ry: 0.36 * EYE.ru };
    const hv = (x, y, off) => { const v = eyePt(s, H.x + x, H.y + y, off); return { ...v, puff: V3.sub(eyePt(s, H.x + x * 1.4, H.y + y * 1.4, off, EYE.wide).p, v.p), ch: CH.eye }; };
    const hc = hv(0, 0, 0.023);
    const hr = Array.from({ length: 8 }, (_, i) => { const th = (i / 8) * TAU; return hv(Math.cos(th) * H.rx, Math.sin(th) * H.ry, 0.019); });
    for (let i = 0; i < 8; i++) tri(body, hc, hr[i], hr[(i + 1) % 8], SLOT.shine, 0, 1);
    // ... and a small second one, low and toward the back of the eye: it is the one that shows from below, where the
    // first is turned away (without it the eyes were two black pads on the head's outline)
    { const G = { x: -0.36 * EYE.rf, y: -0.44 * EYE.ru, rx: 0.25 * EYE.rf, ry: 0.22 * EYE.ru }, gv = (x, y, off) => { const v = eyePt(s, G.x + x, G.y + y, off); return { ...v, puff: V3.sub(eyePt(s, G.x + x * 1.4, G.y + y * 1.4, off, EYE.wide).p, v.p), ch: CH.eye }; };
      const gc = gv(0, 0, 0.022), gr = Array.from({ length: 5 }, (_, i) => { const th = (i / 5) * TAU; return gv(Math.cos(th) * G.rx, Math.sin(th) * G.ry, 0.018); });
      for (let i = 0; i < 5; i++) tri(body, gc, gr[i], gr[(i + 1) % 5], SLOT.shine, 0, 1); }
    // the lids. `home`: 1 the upper lid (it lives along the eye's top edge), -1 the lower. rows: how far down (up) the eye
    // each row of the sheet lies when the lid is shut.
    // The lids are turned a little (EYE.lidTurn, both the same way): head-on the upper lid's edge then sits level and
    // soft; turned the other way (+0.2) a half-shut eye read sad, turned more this way (-0.22) cross.
    // Heights are in units of `off` (over the skin; below 0 under it). `rim`: [shut, open] for the root row, `corner`:
    // the same for the two corner points, which lie just under the skin, so the sheet has no edge standing off the skin
    // for the ink to draw (the boxes and worry lines of pass 2, the forehead creases of pass 3). The root sinks further
    // as the lid opens. `rows`: [r, shut, half]: where the row lies shut (0 the root, 1 the lid's edge), and how high it
    // stands shut and half open. The row just inside the root (r 0.1) lifts the sheet off the skin before the eye's top
    // edge, so shut it clears the eye and both highlights at every closure, widening and mood (pass5/clear.js: 0 eye
    // points through a lid, at least 1.7 mm over the eye; the old failure was a flat root band sagging under the eye's
    // top and highlight). Opening, every row runs back to the root and sinks under the skin (`open`), bowing out over
    // the eye on the way (aBow) as high as `half` asks; `droop` sags the upper lid's middle a little as it comes down,
    // so a half-shut eye is a soft curve, not a straight bar. `back`: the upper lid's back corner (away from the nose)
    // lies higher and the column next to it a little lower (`side`, of the full height): there the sheet stood up to 5 cm
    // off the skin next to a corner 2 cm under it, and the ink drew the fold between as a short stroke up the forehead
    // (tired, close, three-quarter). Lower still (0.6) the eye's dark rim showed through that column (pass6/fb-all.jpg).
    const LID = 1.3, cols = [-1, -0.55, 0, 0.55, 1];
    const lid = (home, { rows, off, rim: kR, corner: kC, back = null, open, droop = 0 }, ch, slotOf, turn = 0) => {
      const ea = EYE.rf * LID, eb = EYE.ru * LID, c = Math.cos(turn), sn = Math.sin(turn), X = Math.sqrt(ea * ea * c * c + eb * eb * sn * sn);
      const at = (xl, yl, o = off) => ({ ...eyePt(s, xl * c - yl * sn, xl * sn + yl * c, o), lx: xl * c - yl * sn, ly: xl * sn + yl * c });   // (the lid's own axes, turned in the eye's)
      const g = cols.map((f) => rows.map(([r, kS, kM]) => {
        const xl = f * X, qa = sn * sn / (ea * ea) + c * c / (eb * eb), qb = 2 * xl * c * sn * (1 / (eb * eb) - 1 / (ea * ea)), qc = xl * xl * (c * c / (ea * ea) + sn * sn / (eb * eb)) - 1;
        const d = Math.abs(f) === 1 ? 0 : Math.sqrt(Math.max(0, qb * qb - 4 * qa * qc)), top = (-qb + d) / (2 * qa), bot = (-qb - d) / (2 * qa);   // the eye's edge above and below, at this column
        const y0 = home > 0 ? top : bot, y1 = y0 + r * ((home > 0 ? bot : top) - y0);
        const rim = r === 0 || Math.abs(f) === 1, side = back && f < 0 && f > -1 ? back.side : 1 - 0.55 * f ** 4;   // (lower toward the corners: head-on nothing of the eye shows under the lid's side edges)
        const kE = back && f === -1 ? back.corner : Math.abs(f) === 1 ? kC : kR, oc = rim ? off * kE[0] : off * side * kS, oo = rim ? off * kE[1] : off * open, om = rim ? (oc + oo) / 2 : off * side * kM;
        const v = at(xl, y1, oc), o = at(xl, y0, oo), m = at(xl, (y0 + y1) / 2 - home * (rim ? 0 : droop * r * r * (1 - f * f) * eb), om), puff = V3.sub(o.p, v.p);
        return { ...v, puff, bow: V3.sub(m.p, V3.add(v.p, V3.mul(puff, 0.5))), ch };
      }));
      for (let i = 0; i + 1 < cols.length; i++) for (let r = 0; r + 1 < rows.length; r++) quad(body, g[i][r], g[i + 1][r], g[i + 1][r + 1], g[i][r + 1], SLOTID(slotOf(r)));
    };
    lid(1, LIDU, CH.lidU, (r) => (r === LIDU.rows.length - 2 ? 'eye' : 'body'), EYE.lidTurn);   // (the last band: the dark lash)
    lid(-1, LIDD, CH.lidD, () => 'body', EYE.lidTurn);
    { // the blush: a soft oval lying in the cheek, under the eye and beside the muzzle (it shows head-on too)
      const bv = (x, y, off) => { const v = blushPt(s, x, y, off); return { ...v, puff: V3.sub(blushPt(s, x, y, off, 1.3).p, v.p), ch: CH.blush }; };
      const c = bv(0, 0, 0.015), rim = Array.from({ length: 7 }, (_, i) => { const th = (i / 7) * TAU; return bv(Math.cos(th) * 0.15, Math.sin(th) * 0.088, 0.008); });
      for (let i = 0; i < 7; i++) tri(body, c, rim[i], rim[(i + 1) % 7], SLOT.blush);
    }
    // a nostril
    { const N = { x: 0.3 * s, y: 0.36, rx: 0.1, ry: 0.075 }, c = cap(N.x, N.y, 0.02); for (let i = 0; i < 4; i++) { const q = (k) => cap(N.x + Math.cos(k * TAU / 4) * N.rx, N.y + Math.sin(k * TAU / 4) * N.ry, 0.016); tri(body, c, q(i), q(i + 1), SLOT.eye); } }
  }
  // --- a smile along each side of the muzzle: its corner curls up into the cheek (and can be let down) ---
  for (const s of [1, -1]) {
    const A = (a) => (s > 0 ? a : Math.PI - a), ms = [8.6, 8.95, 9.35, 9.78], ma = [-0.14, -0.42, -0.6, -0.62], flat = [-0.5, -0.56, -0.6, -0.62], th = [0.07, 0.22, 0.24, 0.2];
    const pt = (i, lo) => { const v = surf(ms[i], A(ma[i] - (lo ? th[i] : 0)), 0.02), f = surf(ms[i], A(flat[i] - (lo ? th[i] : 0)), 0.02); return { ...v, puff: V3.sub(f.p, v.p), ch: CH.mouth }; };
    for (let i = 0; i + 1 < ms.length; i++) quad(body, pt(i, 0), pt(i + 1, 0), pt(i + 1, 1), pt(i, 1), SLOT.eye);
  }
  // ... and round the front of the muzzle, under the nose, so it smiles head-on too
  {
    // (on the smile's channel too: let down (spooked, a yawn) its lower edge rises to the upper and it thins away, so
    // from below a startled face shows the "o" alone, not the "o" over a wide grin; a big smile makes it a little deeper)
    const as = [-0.5, -1.05, -Math.PI / 2, -Math.PI + 1.05, -Math.PI + 0.5], at = (a, k) => cap(Math.cos(a) * k, Math.sin(a) * k);
    // (and its upper edge is on the "o"'s channel: as the "o" opens it drops onto the lower edge, past it, and the band
    // turns its back and is gone, so a gasp or a yawn is the "o" alone from every side)
    const lo = (a) => { const v = at(a, 0.64); return { ...v, puff: V3.mul(V3.sub(at(a, 0.86).p, v.p), 1), ch: CH.mouth }; };
    const up = (a) => { const v = at(a, 0.6), u = at(a, 0.88); return { ...v, puff: V3.sub(u.p, v.p), ch: CH.gasp }; };
    // (built as it is with the "o" open, the band upside down, so its normals are turned to wind it the right way round shut)
    for (let i = 0; i + 1 < as.length; i++) quad(body, back(up(as[i])), back(up(as[i + 1])), back(lo(as[i + 1])), back(lo(as[i])), SLOT.eye);
  }
  // ... and a small round "o" for when it is startled (shut, and so not there, the rest of the time)
  {
    const O = { y: -0.3, rx: 0.2, ry: 0.24 }, c = cap(0, O.y, 0.02), n = 6;
    const rim = Array.from({ length: n }, (_, i) => { const th = (i / n) * TAU, v = cap(Math.cos(th) * O.rx, O.y + Math.sin(th) * O.ry, 0.02); return { ...v, puff: V3.sub(c.p, v.p), ch: CH.gasp }; });
    for (let i = 0; i < n; i++) tri(body, { ...c, ch: CH.gasp }, rim[i], rim[(i + 1) % n], SLOT.eye);
  }
  // --- ears: tall pointed leaves, the coat outside and the accent inside; nothing like the mane ---
  for (const s of [1, -1]) {
    const o = surf(6.78, Math.PI / 2 - s * 0.8, -0.05);
    const bone = extra(s > 0 ? 'earL' : 'earR', 'head', o.p, { side: s });
    const d = V3.norm([s * 0.36, 0.9, -0.24]);
    let face = [s * 0.55, -0.1, 0.83]; face = V3.norm(V3.sub(face, V3.mul(d, V3.dot(face, d))));   // the open side: forward and out
    const wide = V3.cross(d, face);
    plume(body, o.p, d, wide, 0.7, 0.4, 0.12, [[bone, 1]], (sg, f) => ((s > 0 ? f < 2 : f >= 2) ? (sg === 0 ? 'fin' : 'fin2') : 'body'), { droop: 0, skew: 0, st: [[0, 0.72], [0.38, 1]] });
  }
  // --- the mane: plumes down the back of the neck, each on a bone of its own. White foam along the upper edge, the
  //     mane's colour under it, the accent on the tips ---
  const maneSlot = (sg, f, n) => (sg >= n - 1 ? 'fin2' : f === 0 || f === 3 ? 'tip' : 'fin');
  MANE.forEach(([sig, len, lean], i) => {
    const o = surf(sig, Math.PI / 2, -0.08);
    const d = V3.norm(V3.add(V3.add(V3.mul(o.N, 1), V3.mul(o.T, lean)), [i % 2 ? -0.2 : 0.2, 0, 0]));   // (splayed a little, left and right in turn: a tuft from the front, never a horn)
    const up = V3.norm(V3.sub(o.T, V3.mul(d, V3.dot(o.T, d))));   // toward the head, across the plume
    const bone = extra('mane' + i, BONES[owner(sig)].name, o.p, { axis: d });
    plume(body, o.p, d, up, len, len * 0.56, 0.27, [[bone, 1]], maneSlot, { droop: 0.3, st: [[0, 0.62], [0.3, 1], [0.62, 0.96], [0.86, 0.6]] });
  });
  // --- the forelock: one soft plume falling forward between the ears, turned and swept to one side ---
  {
    const o = surf(6.95, Math.PI / 2 - 0.12, -0.04);
    const d = V3.norm([0.3, -0.2, 0.93]);
    let up = [-0.9, 0.25, 0.3]; up = V3.norm(V3.sub(up, V3.mul(d, V3.dot(up, d))));   // it lies on the forehead: wide across it
    const bone = extra('forelock', 'head', o.p, { axis: d });
    plume(body, o.p, d, up, 0.56, 0.44, 0.2, [[bone, 1]], maneSlot, { droop: 0.2, st: [[0, 0.7], [0.4, 1], [0.76, 0.7]] });
  }
  // --- fins: a sea fan low on each shoulder (under the reins), one on the back behind the seat ---
  for (const s of [1, -1]) {
    const o = surf(3.2, s > 0 ? -0.06 : Math.PI + 0.06, -0.05);
    const d = V3.norm([s * 0.78, 0.2, -0.6]);
    let nrm = [s * 0.8, 0.45, 0.4]; nrm = V3.norm(V3.sub(nrm, V3.mul(d, V3.dot(nrm, d))));
    const bone = extra(s > 0 ? 'finL' : 'finR', 'chest', o.p, { d, nrm, side: s });
    fan(body, o.p, d, nrm, 1.02, 2.4, 5, bone);
  }
  {
    const o = surf(0.1, Math.PI / 2, -0.06), d = V3.norm(V3.add(V3.mul(o.N, 0.6), V3.mul(o.T, -0.8)));
    const bone = extra('dorsal', 'hip', o.p, { d, nrm: [1, 0, 0] });
    fan(body, o.p, d, [1, 0, 0], 0.5, 1.9, 4, bone, 0.03);
  }
  // --- glow spots along the back, either side of the stripe (none under the saddle) ---
  for (const [sig, r] of [[-0.24, 0.066], [-0.1, 0.085], [0.34, 0.1], [2.72, 0.11], [3.3, 0.1], [4.4, 0.085], [5.3, 0.075]]) {
    for (const s of [1, -1]) disc(body, sig, Math.PI / 2 - s * 0.74, r, 'spot', { glow: 1, n: 5, ch: CH.spot });
  }

  // --- the seat: a bone of its own on the trunk, turned each frame as the rider is (it keeps nearer upright than the
  //     body: see update). The rider sits on it (seatAnchor), and the foot rests and the reins' ends ride it, so they
  //     stay at the rider's feet and flippers whatever the body does. RIDER: where the seated penguin's parts are, in
  //     the seat's own axes and metres (x out to its left, y up its back, z forward), measured on js/penguin.js's
  //     ride pose (update({ ride: 1 }), its root RIDE_SEAT above the seat) ---
  const seatF = surf(1.3, Math.PI / 2, 0.1);
  const SEATB = extra('seat', 'root', seatF.p);
  const RIDER = { hand: [0.47, 0.78, 0.44], foot: [0.5, -0.035, 0.28] };
  const seatPt = (x, y, z, n = [0, 1, 0]) => ({ p: [seatF.p[0] + x / SCALE, seatF.p[1] + y / SCALE, seatF.p[2] + z / SCALE], n, bw: [[SEATB, 1]] });

  // --- tack: the saddle. The pad's border, the noseband, the bonnet over the poll with its straps and the bow on the
  //     tail are the rider's colour (opts.accent, a uniform: `cst` 2 marks them); with none given they are the saddle's teal ---
  const ACC = 2;
  const padS = [0.56, 0.68, 1.1, 1.52, 1.94, 2.06], padA = [-1.42, -1.28, -0.66, 0, 0.66, 1.28, 1.42];
  const padAt = (i, j, off) => surf(padS[i], Math.PI / 2 + padA[j], off);
  for (let i = 0; i + 1 < padS.length; i++) for (let j = 0; j + 1 < padA.length; j++) {
    const edge = i === 0 || i === padS.length - 2 || j === 0 || j === padA.length - 2;
    quad(tack, padAt(i, j, 0.05), padAt(i + 1, j, 0.05), padAt(i + 1, j + 1, 0.05), padAt(i, j + 1, 0.05), edge ? SLOT.trim : SLOT.leather2, 0, edge ? ACC : 0, 1);
  }
  const skirt = (a, b2) => quad(tack, padAt(...a, 0.05), padAt(...b2, 0.05), padAt(...b2, -0.02), padAt(...a, -0.02), SLOT.trim, 0, ACC, 1);
  for (let i = 0; i + 1 < padS.length; i++) { skirt([i, 0], [i + 1, 0]); skirt([i, padA.length - 1], [i + 1, padA.length - 1]); }
  for (let j = 0; j + 1 < padA.length; j++) { skirt([0, j], [0, j + 1]); skirt([padS.length - 1, j], [padS.length - 1, j + 1]); }
  // the seat: a cantle behind, a pommel in front
  const seatU = [0, 0.07, 0.28, 0.55, 0.8, 0.93, 1], seatH = [0.05, 0.14, 0.09, 0.05, 0.05, 0.14, 0.05], seatV = [-0.6, -0.35, 0, 0.35, 0.6], seatK = [0, 0.82, 1, 0.82, 0];
  const seatAt = (i, j) => surf(0.7 + seatU[i] * 1.22, Math.PI / 2 + seatV[j], 0.05 + (seatH[i] - 0.05) * seatK[j]);
  for (let i = 0; i + 1 < seatU.length; i++) for (let j = 0; j + 1 < seatV.length; j++) quad(tack, seatAt(i, j), seatAt(i + 1, j), seatAt(i + 1, j + 1), seatAt(i, j + 1), SLOT.leather, 0, 0, 1);
  // the girth, under the belly
  for (let j = 0; j < 5; j++) {
    const a0 = Math.PI / 2 + 1.36 + (j / 5) * (TAU - 2.72), a1 = Math.PI / 2 + 1.36 + ((j + 1) / 5) * (TAU - 2.72);
    quad(tack, surf(1.2, a0, 0.03), surf(1.46, a0, 0.03), surf(1.46, a1, 0.03), surf(1.2, a1, 0.03), SLOT.strap, 0, 0, 1);
  }
  // teal shells: a small one at each back corner of the pad; and at the front, a big one either side out under the
  // rider's foot, on a stiff flap of the pad that comes up to it (a foot rest: the penguin's feet stand out in front
  // to either side, above the barrel's sides)
  for (const s of [1, -1]) {
    disc(tack, 0.7, Math.PI / 2 - s * 1.0, 0.09, 'shell', { off: 0.1, n: 4, ink: 1 });
    const [fx, fy, fz] = RIDER.foot, n = V3.norm([s * 0.22, 1, 0.12]), NS = 7;
    const c = seatPt(s * fx, fy, fz, n);
    // a scallop: a flat fan of seven lobes, both faces, the ribs inked
    const t1 = V3.norm(V3.cross(n, [0, 0, 1])), t2 = V3.norm(V3.cross(t1, n));
    const rim = Array.from({ length: NS }, (_, k) => { const th = (k / NS) * TAU, rr = (k % 2 ? 0.86 : 1) * 0.2 / SCALE; const d = V3.add(V3.mul(t1, Math.cos(th) * rr * 1.1), V3.mul(t2, Math.sin(th) * rr * 0.95)); return { p: V3.add(c.p, d), n, bw: c.bw, ink: 1 }; });
    const top = { ...c, p: V3.add(c.p, V3.mul(n, 0.035 / SCALE)) };
    for (let k = 0; k < NS; k++) tri2(tack, top, rim[k], rim[(k + 1) % NS], SLOT.shell, 1);
    // the flap: from the pad's side, up and out to the shell's inner edge
    const lo = [surf(1.5, Math.PI / 2 - s * 1.0, 0.05), surf(1.95, Math.PI / 2 - s * 1.0, 0.05)];
    const hi = [rim.reduce((b, r) => (s * r.p[0] < s * b.p[0] && r.p[2] < c.p[2] ? r : b)), rim.reduce((b, r) => (s * r.p[0] < s * b.p[0] && r.p[2] >= c.p[2] ? r : b))];
    quad2(tack, { ...lo[0], n: [s, 0.3, 0] }, { ...lo[1], n: [s, 0.3, 0] }, { ...hi[1], n: [s, 0.3, 0] }, { ...hi[0], n: [s, 0.3, 0] }, SLOT.leather2, 1);
  }
  // the bridle: noseband, headstall and bonnet, a cheek strap either side with a shell at each end, the reins
  const band = (s0, s1, slot, off = 0.024, n = 10, from = 0, arc = TAU) => { for (let j = 0; j < n; j++) { const a0 = from + (j / n) * arc, a1 = from + ((j + 1) / n) * arc; quad(tack, surf(s0, a0, off), surf(s1, a0, off), surf(s1, a1, off), surf(s0, a1, off), SLOT[slot], 0, ACC, 1); } };
  band(8.62, 8.95, 'trim', 0.024, 8);
  for (const from of [-20, 150]) band(6.2, 6.42, 'trim', 0.024, 2, from * DEG, 50 * DEG);   // the headstall: a strap down either side, from the bonnet to the cheek strap's shell
  // ... and over the poll a bonnet (a racing horse's ear bonnet) in the rider's colour: from behind the ears to a
  // point on the forehead. It is the one piece of the rider's colour nothing ever hides from above: standing, the tail
  // and its bow hang under the rider. Its vertices sit over the body's own, so it never dips into the head.
  {
    const rows = [[6.2, [30, 55, 80, 100, 125, 150]], [6.6, [30, 55, 80, 100, 125, 150]], [7.0, [30, 55, 80, 100, 125, 150]], [7.28, [66, 66, 82, 98, 114, 114]]];
    const g = rows.map(([sg, as]) => as.map((a) => surf(sg, a * DEG, 0.03)));
    for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < 6; j++) quad(tack, g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1], SLOT.trim, 0, ACC, 1);
  }
  for (const s of [1, -1]) {
    const A = (a) => (s > 0 ? a : Math.PI - a);
    const cs = [6.3, 6.9, 7.5, 8.1, 8.78], ca = [-0.3, -0.62, -0.8, -0.7, -0.46];
    for (let i = 0; i + 1 < cs.length; i++) quad(tack, surf(cs[i], A(ca[i] + 0.08), 0.027), surf(cs[i + 1], A(ca[i + 1] + 0.08), 0.027), surf(cs[i + 1], A(ca[i + 1] - 0.08), 0.027), surf(cs[i], A(ca[i] - 0.08), 0.027), SLOT.strap, 0, 0, 1);   // (narrow and dark: bright red under the eyes read as ear-muffs from below)
    disc(tack, 8.78, A(-0.4), 0.11, 'shell', { off: 0.085, n: 6, ink: 1 });
    disc(tack, 6.31, A(-0.22), 0.085, 'shell', { off: 0.075, n: 4, ink: 1 });
    // a rein: from the noseband, up the side of the neck above the shoulder fin, back to the rider's flipper (it is
    // built held, and lets go to the pommel when no one rides: the channel `rein`)
    const n0 = surf(8.78, A(-0.4), 0.05), way = surf(4.75, Math.PI / 2 - s * 1.0, 0.07), hand = seatPt(s * RIDER.hand[0], RIDER.hand[1], RIDER.hand[2]);
    const pommel = surf(1.82, Math.PI / 2 - s * 0.3, 0.3).p;
    const legs = [[n0, way, 2], [way, hand, 2]], pts = [];
    for (const [a, c, n] of legs) for (let k = pts.length ? 1 : 0; k <= n; k++) {
      const u = k / n, p = V3.mix(a.p, c.p, u); p[1] -= Math.sin(u * Math.PI) * 0.05;
      const merged = {}; for (const [bi, w] of a.bw) merged[bi] = (merged[bi] || 0) + w * (1 - u); for (const [bi, w] of c.bw) merged[bi] = (merged[bi] || 0) + w * u;
      pts.push({ p, bw: Object.entries(merged).map(([bi, w]) => [Number(bi), w]).filter((x) => x[1] > 0.001), puff: c === hand ? V3.mul(V3.sub(pommel, hand.p), u) : null });
    }
    const wv = V3.mul(V3.norm([s * 0.5, 0.86, 0]), 0.034), rn = V3.norm([s * 0.86, -0.5, 0]);
    for (let k = 0; k + 1 < pts.length; k++) {
      const q = (pp, sgn) => ({ p: V3.add(pp.p, V3.mul(wv, sgn)), n: rn, bw: pp.bw, puff: pp.puff, ch: pp.puff ? CH.rein : 0 });
      quad2(tack, q(pts[k], -1), q(pts[k + 1], -1), q(pts[k + 1], 1), q(pts[k], 1), SLOT.strap, 1);
    }
  }

  // a bow on the tail, in the rider's colour: two wide loops and two trailing ends, behind the rider, where the camera
  // overhead sees it once the tail streams (it rides the tail's second bone; 1.5 m across)
  {
    const K = surf(-0.14, Math.PI / 2, 0.05), X = [1, 0, 0], N = K.N, D = V3.mul(K.T, -1), bw = K.bw;   // D: on down the tail
    const P = (x, n, d) => ({ p: V3.add(K.p, V3.add(V3.add(V3.mul(X, x), V3.mul(N, n)), V3.mul(D, d))), n: N, bw });
    for (const s of [1, -1]) {
      const tip = P(s * 1.0, 0.19, 0.0);
      tri2(tack, P(0, 0.03, 0), P(s * 0.82, 0.28, -0.35), tip, SLOT.trim, 1, ACC);
      tri2(tack, P(0, 0.03, 0), tip, P(s * 0.84, 0.07, 0.32), SLOT.trim, 1, ACC);
      tri2(tack, P(0, 0.03, 0.02), P(s * 0.48, -0.04, 0.64), P(s * 0.1, 0.02, 0.58), SLOT.trim, 1, ACC);
    }
    const kn = [P(0, 0.12, 0), P(0.12, 0.03, 0), P(0, 0.03, 0.13), P(-0.12, 0.03, 0), P(0, 0.03, -0.13)];
    for (let i = 1; i <= 4; i++) tri(tack, kn[0], kn[i], kn[i % 4 + 1], SLOT.trim, 0, ACC, 1);
  }

  const lips = surf(9.9, -Math.PI / 2 + 0.0, 0.0);
  BUILT = { body, tack, seat: { p: seatF.p }, mouth: [0, lips.p[1] + 0.06, lips.p[2] + 0.16] };
  return BUILT;
}

// one vertex set and one index for every stallion: the animal's triangles first, the tack's after them
let SHARED = null;
function shared() {
  if (SHARED) return SHARED;
  const built = build(), A = { pos: [], nrm: [], fx: [], morph: [], bow: [], si: [], sw: [], slot: [] }, index = [], seen = new Map();
  const r = (x) => Math.round(x * 2e4);
  for (const b of [built.body, built.tack]) {
    for (let i = 0; i < b.slot.length; i++) {
      const key = [b.slot[i], ...b.pos.slice(i * 3, i * 3 + 3).map(r), ...b.nrm.slice(i * 3, i * 3 + 3).map((x) => Math.round(x * 200)), ...b.fx.slice(i * 3, i * 3 + 3).map(r), ...b.morph.slice(i * 4, i * 4 + 4).map(r), ...b.bow.slice(i * 3, i * 3 + 3).map(r), ...b.si.slice(i * 4, i * 4 + 4), ...b.sw.slice(i * 4, i * 4 + 4).map((x) => Math.round(x * 500))].join(',');
      let at = seen.get(key);
      if (at == null) {
        at = A.slot.length; seen.set(key, at); A.slot.push(b.slot[i]);
        A.pos.push(...b.pos.slice(i * 3, i * 3 + 3)); A.nrm.push(...b.nrm.slice(i * 3, i * 3 + 3)); A.fx.push(...b.fx.slice(i * 3, i * 3 + 3));
        A.morph.push(...b.morph.slice(i * 4, i * 4 + 4)); A.bow.push(...b.bow.slice(i * 3, i * 3 + 3)); A.si.push(...b.si.slice(i * 4, i * 4 + 4)); A.sw.push(...b.sw.slice(i * 4, i * 4 + 4));
      }
      index.push(at);
    }
  }
  SHARED = {
    slot: A.slot, bodyCount: built.body.tris * 3, allCount: index.length, vertices: A.slot.length,
    index: new THREE.BufferAttribute(new Uint16Array(index), 1),
    attrs: {
      position: new THREE.Float32BufferAttribute(A.pos, 3), normal: new THREE.Float32BufferAttribute(A.nrm, 3), aFx: new THREE.Float32BufferAttribute(A.fx, 3),
      aMorph: new THREE.Float32BufferAttribute(A.morph, 4), aBow: new THREE.Float32BufferAttribute(A.bow, 3), skinIndex: new THREE.Uint16BufferAttribute(A.si, 4), skinWeight: new THREE.Float32BufferAttribute(A.sw, 4),
    },
  };
  return SHARED;
}
// what every pose stays inside (mesh space, metres): frustum culling stays on
const BOUND_C = [0, 0.3 * SCALE, 0], BOUND_R = 4.5 * SCALE;
const GEO = {};   // 'coat|saddled' -> geometry
const COLORS = {};
function geometryFor(coat, saddled) {
  const key = coat + (saddled ? '|s' : '|b');
  if (GEO[key]) return GEO[key];
  const sh = shared();
  if (!COLORS[coat]) {
    const pal = { ...COMMON, ...COATS[coat] }, col = new THREE.Color();
    const lin = SLOTS.map((s) => { col.setHex(pal[s]); return [col.r, col.g, col.b]; });
    const c = new Float32Array(sh.slot.length * 3);
    sh.slot.forEach((s, i) => c.set(lin[s], i * 3));
    COLORS[coat] = new THREE.BufferAttribute(c, 3);
  }
  const g = new THREE.BufferGeometry();
  for (const k in sh.attrs) g.setAttribute(k, sh.attrs[k]);
  g.setAttribute('color', COLORS[coat]);
  g.setIndex(sh.index);
  g.setDrawRange(0, saddled ? sh.allCount : sh.bodyCount);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...BOUND_C), BOUND_R);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...BOUND_C).subScalar(BOUND_R), new THREE.Vector3(...BOUND_C).addScalar(BOUND_R));
  return (GEO[key] = g);
}

// one material per stallion (its glow and its face are uniforms); they all share one program
function makeMaterial(uni, hatch) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = uni.uGlow; sh.uniforms.uLift = uni.uLift; sh.uniforms.uMorph = uni.uMorph; sh.uniforms.uMorph2 = uni.uMorph2; sh.uniforms.uAccent = uni.uAccent;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFx;\nattribute vec4 aMorph;\nattribute vec3 aBow;\nuniform vec4 uMorph;\nuniform vec4 uMorph2;\nvarying vec3 vFx;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = aFx;\nfloat tsW = aMorph.w < 0.5 ? uMorph.x : aMorph.w < 1.5 ? uMorph.y : aMorph.w < 2.5 ? uMorph.z : aMorph.w < 3.5 ? uMorph.w : aMorph.w < 4.5 ? uMorph2.x : aMorph.w < 5.5 ? uMorph2.y : aMorph.w < 6.5 ? uMorph2.z : uMorph2.w;   // spots, eyes, blush, smile, upper lids, lower lids, the "o", the reins let go\nif (aMorph.w > 0.5 && aMorph.w < 1.5) { float tsF = 1.0 - clamp((1.0 - uMorph2.x) * 4.0, 0.0, 1.0); tsW *= tsF * tsF; }   // a wide eye is back to its own size by the time the upper lid is a quarter shut: the lids are cut for that size\ntransformed += aMorph.xyz * tsW + aBow * (4.0 * tsW * (1.0 - tsW));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFx;\nuniform float uGlow;\nuniform float uLift;\nuniform vec3 uAccent;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vFx.y > 1.5) diffuseColor.rgb = uAccent;   // the rider\'s colour (the saddle blanket, the tail ribbon)')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (uLift + vFx.x * uGlow + (vFx.y > 1.5 ? 0.16 : vFx.y));')
      .replace('#include <opaque_fragment>', hatch ? '#include <opaque_fragment>' : 'vec3 tsFlat = outgoingLight;   // (the ink pass hatches the darkest band just here; the stallion stays flat)\n#include <opaque_fragment>\ngl_FragColor.rgb = tsFlat;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = vFx.z > 0.5 ? 1.0 : 0.5;   // ink: a soft surface (no facet lines), but for the ribs and the tack');
  };
  m.customProgramCacheKey = () => 'tide-stallion-3' + (hatch ? '-h' : '');
  return m;
}

const LID_MIN = 0.25, LID_OFF = 0.18;   // the upper lid is shown open or at least this far shut (see update)
const ACCENT_DEFAULT = COMMON.trim;       // no rider's colour given: the saddle's own teal
const SEAT_BACK = [0.05, 0.22, 0.03, 0.2, 0.15];   // the rider's lean back (rad): standing, per radian of neck arch, mane flared, the breach tell, the startle
const AXX = new THREE.Vector3(1, 0, 0);
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth01 = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let a = (Math.round(seed * 9973) + 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function createStallion(opts = {}) {
  const built = build(), sh = shared();
  const group = new THREE.Group();
  group.name = 'tide-stallion';
  group.userData.inkHero = true;   // ink: bold outline
  if (opts.scale) group.scale.setScalar(opts.scale);
  const pose = new THREE.Group();   // the idle bob and the startle's squash, under the game's own placing of `group`
  group.add(pose);

  // bones (rest: axis-aligned, placed along the spine)
  const bones = BONES.map((d) => { const b = new THREE.Bone(); b.name = d.name; return b; });
  BONES.forEach((d, i) => {
    const p = d.parent < 0 ? [0, 0, 0] : BONES[d.parent].pos;
    bones[i].position.set((d.pos[0] - p[0]) * SCALE, (d.pos[1] - p[1]) * SCALE, (d.pos[2] - p[2]) * SCALE);
    if (d.parent < 0) pose.add(bones[i]); else bones[d.parent].add(bones[i]);
  });
  const bn = (name) => bones[B[name]];
  pose.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const uni = { uMorph: { value: new THREE.Vector4(0, 0, 0, 0) }, uMorph2: { value: new THREE.Vector4(1, 1, 1, 0) }, uAccent: { value: new THREE.Color(ACCENT_DEFAULT) }, uGlow: { value: 0.4 }, uLift: { value: opts.lift ?? 0.44 } };
  const material = makeMaterial(uni, !!opts.hatch);
  material.userData.uniforms = uni;   // (for tools: the face's weights, the glow, the accent)
  let coat = COATS[opts.coat] ? opts.coat : opts.coat === 'yours' ? YOURS : 'seagrass', saddled = !!opts.saddled, accent = ACCENT_DEFAULT;
  const mesh = new THREE.SkinnedMesh(geometryFor(coat, saddled), material);
  mesh.name = 'stallion'; pose.add(mesh); mesh.bind(skeleton, new THREE.Matrix4()); mesh.userData.inkHero = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(...BOUND_C), BOUND_R);   // (set, so three never recomputes it from the bones)
  mesh.boundingBox = new THREE.Box3(new THREE.Vector3(...BOUND_C).subScalar(BOUND_R), new THREE.Vector3(...BOUND_C).addScalar(BOUND_R));

  // the seat: y up the rider's back, z the way the stallion faces; rides the trunk, and stays more upright than it
  const seatAnchor = new THREE.Object3D();
  seatAnchor.name = 'seat';
  const seatBone = bn('seat');   // (on the trunk at the saddle's top; update() turns it)
  seatBone.add(seatAnchor);
  const seatY0 = 0.035, seatZ0 = -0.03;   // (the rider sits 3 cm back of the bone, in the dip of the seat: nothing of the egg sinks into it, verify/inside2.js)
  seatAnchor.position.set(0, seatY0, seatZ0);
  // the lips: where a sea grape goes
  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.name = 'mouth';
  const sp0 = BONES[B.snout].pos;
  mouthAnchor.position.set(0, (built.mouth[1] - sp0[1]) * SCALE, (built.mouth[2] - sp0[2]) * SCALE);
  bn('snout').add(mouthAnchor);

  // ---------- motion ----------
  const seed = opts.seed ?? 0, rnd = rng(seed + 1);
  let mood = 'calm', tell = null, t = seed * 7.3 + rnd() * 20, phase = rnd() * TAU, jolt = 0, wasSpooked = false;
  let blinkAt = 1 + rnd() * 3.5, blink = 0, yawnAt = 3 + rnd() * 5, yawn = 0;
  const flickAt = [1 + rnd() * 4, 2 + rnd() * 5], flick = [0, 0];
  const P = { ...MOODS.calm };
  const S = { speed: 0, turn: 0, eat: 0, tellL: 0, tellB: 0, tellD: 0, lookYaw: 0, lookPitch: 0, look: 0, spook: 0 };
  const lookTarget = new THREE.Vector3(); let looking = false;
  const tgt = {};
  const tailBones = TAIL_F.map((_, k) => bn('tail' + (k + 1))), tailCurl = TAIL_F.map((_, k) => BONES[B['tail' + (k + 1)]].curl);
  const maneBones = MANE.map((_, i) => bn('mane' + i)), maneAxis = MANE.map((_, i) => new THREE.Vector3(...BONES[B['mane' + i]].axis));
  const foreAxis = new THREE.Vector3(...BONES[B.forelock].axis);
  const finDefs = ['finL', 'finR', 'dorsal'].map((n) => { const d = BONES[B[n]]; const dv = new THREE.Vector3(...d.d), nv = new THREE.Vector3(...d.nrm); return { bone: bn(n), twist: dv.clone(), flap: dv.clone().cross(nv).normalize(), sweep: nv.clone().multiplyScalar(Math.sign(nv.clone().cross(dv).z) || 1), side: d.side || 0 }; });
  const bend = (b, a, yaw = 0, roll = 0) => b.rotation.set(-a, yaw, roll);

  let seatBack = 0, ridden = opts.ridden ?? null, held = 0, lidOn = false;
  function update(dt, state = {}) {
    dt = Math.min(0.1, Math.max(0, dt || 0));
    t += dt;
    const spooked = !!state.spooked, alert = clamp(state.alert || 0, 0, 1), tired = clamp(state.tired || 0, 0, 1);
    if (spooked && !wasSpooked) jolt = 1;
    wasSpooked = spooked;
    jolt *= Math.exp(-dt * 5);
    // where the pose is heading: the mood, pushed toward alert / tired by the state, and spooked over all
    const base = MOODS[mood], tiredLid = Math.min(1, tired * 2);   // (the lids come down early: half tired is plainly heavy-lidded)
    for (const k in base) {
      let v = base[k];
      v += (MOODS.tired[k] - v) * (k === 'lidU' || k === 'lidD' ? tiredLid : tired);
      v += (ALERT[k] - v) * alert;
      if (spooked) v = MOODS.spooked[k];
      tgt[k] = v;
    }
    const ease = 1 - Math.exp(-dt * (spooked ? 16 : 5));
    for (const k in tgt) P[k] += (tgt[k] - P[k]) * ease;
    const e2 = 1 - Math.exp(-dt * 6);
    S.speed += (clamp(state.speed || 0, 0, 1) - S.speed) * e2;
    S.turn += (clamp(state.turn || 0, -1, 1) - S.turn) * e2;
    S.eat += ((state.eating && !spooked ? 1 : 0) - S.eat) * (1 - Math.exp(-dt * 4));
    S.spook += ((spooked ? 1 : 0) - S.spook) * (1 - Math.exp(-dt * 12));
    S.tellL += (((tell === 'left' ? 1 : tell === 'right' ? -1 : 0)) - S.tellL) * (1 - Math.exp(-dt * 10));
    S.tellB += ((tell === 'breach' ? 1 : 0) - S.tellB) * (1 - Math.exp(-dt * 10));
    S.tellD += ((tell === 'dive' ? 1 : 0) - S.tellD) * (1 - Math.exp(-dt * 10));
    const sp = S.speed, eat = S.eat, tired01 = clamp(P.flop, 0, 1), still = 1 - sp;
    const gal = sp * sp * (3 - 2 * sp);   // the gallop's shape comes in over the top half of the speed
    phase += dt * (1.4 + sp * 9.5) * (1 - 0.25 * tired01);
    const g = Math.sin(phase), gc = Math.cos(phase);
    const wig = P.wig * (1 - sp * 0.6), wz = Math.sin(t * 10.5);

    // looking at a point: yaw and pitch for the neck and head, from where the head is now
    if (looking) {
      bn('head').getWorldPosition(v1); group.worldToLocal(v2.copy(lookTarget)); group.worldToLocal(v1);
      v2.sub(v1);
      const yaw = clamp(Math.atan2(v2.x, v2.z), -1.25, 1.25), pitch = clamp(Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), -0.7, 0.6);
      S.lookYaw += (yaw - S.lookYaw) * e2; S.lookPitch += (pitch - S.lookPitch) * e2;
    } else { S.lookYaw *= 1 - e2; S.lookPitch *= 1 - e2; }

    // the body: heave and rock; at a gallop it leans forward and levels out
    const bob = Math.sin(t * P.bobRate) * P.bob * (1 - sp * 0.7) + Math.abs(Math.sin(t * P.bobRate * 1.5)) * 0.1 * wig;
    pose.position.y = (bob + P.drop - S.tellB * 0.28 + g * 0.12 * sp + jolt * 0.12) * SCALE;
    pose.scale.set(1 - jolt * 0.1, 1 + jolt * 0.16, 1 - jolt * 0.08);   // the startle: a squash and a stretch
    const carry = held * still * RIDE_CARRY * (1 - 0.33 * tired01);   // (see the neck, below; tired, the neck is low already)
    const lean = P.lean * still - carry * 0.25 - gal * 0.34 + gc * 0.13 * sp - eat * 0.16 + jolt * 0.2 - S.tellD * 0.3 + S.tellB * 0.12;
    bend(bn('root'), lean, S.turn * 0.1 + wz * 0.06 * wig, -S.turn * 0.3 * (0.4 + sp * 0.6) + Math.sin(t * 10.5 + 1.2) * 0.1 * wig + Math.sin(t * 0.8) * 0.02 - S.tellL * 0.12);
    seatBone.rotation.x = lean * 0.62;   // (the rider keeps most of the way upright: a jockey's lean at full speed)
    seatBack = 0;   // set below, once the neck's arch is known
    // neck and head: stay level over a leaning body, reach forward at speed, down to eat
    const keep = -(P.lean * still) * 0.8;
    // ridden and standing, it carries its head lower and further forward (the head kept level), so the rider shows over
    // it head-on; at speed the gallop's own reach does that already
    const nk = P.neck - gal * 0.2 - eat * 1.05 + g * 0.16 * sp - S.tellD * 0.7 + jolt * 0.2 - carry;
    // the rider sits back as the neck arches back and the mane flares (standing, startled, the breach tell), so its face
    // stays out of the mane; nothing at a gallop
    seatBack = clamp(still * (SEAT_BACK[0] + SEAT_BACK[1] * Math.max(0, nk) + SEAT_BACK[2] * Math.max(0, P.crest)) + S.tellB * SEAT_BACK[3] + jolt * SEAT_BACK[4], 0, 0.45);
    seatBone.rotation.x -= seatBack;
    // a tired stallion yawns now and then: eyes shut, the round "o" open, the head tipped up (sleepy head-on too)
    if (tired01 > 0.6 && !spooked && eat < 0.3) { yawnAt -= dt; if (yawnAt < 0 && yawn <= 0) { yawn = 1; yawnAt = 7 + rnd() * 6; } }
    yawn = Math.max(0, yawn - dt / 2.2);
    const yawnK = Math.sin(Math.min(1, (1 - yawn) * 1.15) * Math.PI) * (yawn > 0 ? 1 : 0) * clamp(tired01 * 2 - 1, 0, 1) * (spooked ? 0 : 1);
    const chew = eat * (Math.sin(t * 9) * 0.05 + Math.max(0, Math.sin(t * 1.3)) * 0.1);
    const yawN = S.lookYaw * (1 - eat * 0.6) + S.turn * 0.4 + S.tellL * 0.7, sway = Math.sin(t * 0.9) * 0.02;
    bend(bn('chest'), keep * 0.2 + nk * 0.14, yawN * 0.1, 0);
    bend(bn('neck1'), keep * 0.3 + nk * 0.4, yawN * 0.28, sway + S.tellL * 0.2);
    bend(bn('neck2'), keep * 0.25 + nk * 0.3 + S.lookPitch * 0.4 + chew, yawN * 0.3, P.tilt * 0.4);
    bend(bn('head'), keep * 0.25 + P.head + nk * 0.12 + gal * 0.46 + eat * 1.16 + yawnK * 0.3 + carry * 0.85 + S.lookPitch * 0.6 - S.tellD * 0.25 + Math.sin(t * 5.2) * 0.05 * wig, yawN * 0.34, P.tilt * 0.6 + wz * 0.07 * wig);
    const nib = eat * Math.sin(t * 14), munch = eat * Math.abs(Math.sin(t * 7));
    bn('head').scale.set(1 + munch * 0.06, 1, 1);   // cheeks puff as it munches
    bn('snout').scale.set(1 + nib * 0.07, 1 - nib * 0.06, 1 + nib * 0.03);
    bend(bn('snout'), nib * 0.04, 0, 0);

    // the tail: hangs, curls or streams out behind, with a wave running down it
    const curl = P.curl * still * (1 - S.spook * sp) - gal * 0.97 + S.tellB * 1.2 - jolt * 0.2;
    bend(bn('hip'), -lean * 0.5 + (curl < 0 ? curl * 0.22 : 0) + gal * 0.34 + g * 0.08 * sp, -S.turn * 0.12, 0);
    const tailSide = -S.turn * 0.22 + S.tellL * 0.38;
    for (let k = 0; k < tailBones.length; k++) {
      const c = curl < 0 ? curl * tailCurl[k] * 0.9 : curl * (0.045 + 0.02 * k);
      const wave = Math.sin(phase - 1.2 - k * 0.75) * (0.1 + 0.055 * k) * sp + Math.sin(t * 1.3 - k * 0.5) * 0.03 * still;
      const wag = Math.sin(t * 10.5 - k * 0.55) * 0.13 * wig;
      bend(tailBones[k], c + wave, (tailSide * 0.5 + wag) * (k < 4 ? 1 : 0.5), tailSide * 0.5 + wag * 0.6);
    }

    // the mane: flares when alert, streams back at a gallop, lies flat when scared, flops to either side when tired
    const flare = P.crest >= 0 ? -P.crest * 0.45 : -P.crest * 1.1;   // + lies down the neck, - stands
    const rip = 0.06 + 0.12 * sp + 0.06 * Math.max(0, P.crest) + 0.1 * wig - 0.04 * tired01;
    for (let i = 0; i < maneBones.length; i++) {
      const lie = clamp(Math.max(0, flare) + Math.min(0, flare) * (1 - held * Math.min(1, RIDE_LIE[i] * 2)) + gal * 0.7 + held * RIDE_LIE[i], -0.5, 1.15) + Math.sin(t * 2.1 - i * 0.8) * 0.05 + Math.sin(phase * 2 - i * 0.9) * 0.07 * sp + (spooked ? Math.sin(t * 31 + i) * 0.03 : 0);
      q1.setFromAxisAngle(AXX, -lie);
      q2.setFromAxisAngle(maneAxis[i], Math.sin(t * (3.2 + sp * 7) - i * 0.95) * rip + S.turn * 0.25 + tired01 * (i % 2 ? -0.5 : 0.5));
      maneBones[i].quaternion.copy(q1).multiply(q2);
      maneBones[i].rotation.z += (i % 2 ? -1 : 1) * (tired01 * 0.22 + Math.max(0, P.crest) * 0.12);   // (tired: it falls to either side; flared: it spreads)
    }
    // (the forelock: ridden, it is swept back as at a gallop and does not stand up when happy, so head-on it does not
    // stand in front of the rider's face: the head is carried low and forward then, the rider just over it)
    q1.setFromAxisAngle(AXX, Math.max(0, P.crest) * -0.35 * (1 - held) - Math.max(gal, held * 0.8) * 0.9 + tired01 * 0.3 + Math.sin(t * 2.3) * 0.04);
    q2.setFromAxisAngle(foreAxis, Math.sin(t * 3.1) * 0.08 + wz * 0.1 * wig);
    bn('forelock').quaternion.copy(q1).multiply(q2);
    // fins: a fast flutter always; at a gallop they open out like wings and beat
    for (const f of finDefs) {
      const own = f.side ? f.side * 0.6 : 2.1;
      const flap = Math.sin(t * P.finRate + own) * (0.09 + 0.05 * P.fins) * (1 - gal * 0.5) + (f.side ? g * 0.3 * sp - gal * 0.1 : gc * 0.12 * sp) + (f.side ? S.tellD * 0.5 : 0);
      const sweep = (P.fins - 0.4) * (f.side ? 0.55 : -0.4) + (f.side ? gal * 0.5 : -sp * 0.5) + Math.sin(t * P.finRate * 0.5 + own) * 0.04;
      q1.setFromAxisAngle(f.flap, flap); q2.setFromAxisAngle(f.sweep, sweep);
      f.bone.quaternion.copy(q1).multiply(q2);
      if (f.side) f.bone.quaternion.multiply(q1.setFromAxisAngle(f.twist, -f.side * (gal * 0.85 + S.spook * 0.3)));   // (wings: they turn flat to the water)
    }
    // ears: perk, droop, pin back; now and then a flick, each ear in its own time
    for (let e = 0; e < 2; e++) {
      flickAt[e] -= dt * (1 + 2 * alert); if (flickAt[e] < 0) { flickAt[e] = 1.5 + rnd() * 4.5; flick[e] = 1; }
      flick[e] = Math.max(0, flick[e] - dt * 3.6);
      const n = e ? 'earR' : 'earL', s = BONES[B[n]].side, ev = P.ears, pin = clamp(P.pin + gal * 0.55, 0, 1);
      const fl = flick[e] > 0 ? Math.sin(flick[e] * Math.PI) * 0.4 : 0;
      bn(n).rotation.set((ev > 0 ? ev * 0.34 : ev * 0.3) * (1 - pin) - pin * 1.25 - fl * 0.5, -s * pin * 0.25, -s * ((0.2 - ev * (ev > 0 ? 0.26 : 0.95)) * (1 - pin * 0.7)) + s * fl * 0.3);
    }
    // eyes: lids, a blink on its own clock, wide when startled
    blinkAt -= dt; if (blinkAt < 0) { blinkAt = (mood === 'happy' ? 1.4 : 2.2) + rnd() * 3.4; blink = 1; }
    blink = Math.max(0, blink - dt * (tired01 > 0.5 ? 4 : 7));
    const bl = spooked ? 0 : Math.sin(Math.min(1, blink) * Math.PI);
    // (eating: content, the eyes all but shut, two soft curves over the blush and the smile, "mmm". Head down over the
    // food, open eyes are seen from above and read wide and startled; half shut from both lids they read narrow, cross)
    const lidU0 = Math.max(P.lidU, eat * 0.95);
    // (a lid only just starting to close is its sheet bunched on the brow over the eye, and the ink drew it as a raised,
    // worried brow: so the upper lid is never shown less than a quarter shut. It stays open until it would be a quarter
    // shut, then is a quarter shut at once, as the first frame of a blink is anyway, and opens again below 0.18:
    // slight tiredness keeps the eyes open, the first and last frames of a blink skip the bunched sheet)
    const lu0 = clamp(Math.max(lidU0 + bl * (1 - lidU0), yawnK * 0.95), 0, 1);
    lidOn = lu0 >= (lidOn ? LID_OFF : LID_MIN);
    const lu = lidOn ? Math.max(lu0, LID_MIN) : 0;
    // (the lower lid gives way as the upper one shuts, so a shut eye is the upper lid's curve alone; 0.6 at most: past it
    // the lower lid's sheet no longer clears the eye's highlights, pass5/clear.js)
    const ld = clamp(P.lidD + bl * 0.2 + eat * 0.45, 0, 0.6) * (1 - 0.6 * smooth01((lu - 0.75) / 0.25));
    const rid = ridden ?? seatAnchor.children.some((c) => c.visible);   // (setRidden, or anything shown sat on the seat: a hidden rider is not riding)
    held += ((rid ? 1 : 0) - held) * (1 - Math.exp(-dt * 6));
    uni.uMorph2.value.set(1 - lu, 1 - ld, 1 - clamp(P.gasp + jolt * 0.4 + yawnK * 1.2, 0, 1), 1 - held);
    // the spots, the eyes, the blush, the smile
    const glow = Math.max(0, P.glow * (1 + 0.22 * Math.sin(t * (2 + 4 * wig))));
    uni.uGlow.value = glow * 1.6;
    uni.uMorph.value.set(clamp(-0.3 + glow * 0.85, -0.3, 0.8), P.wide + jolt * 0.3, P.blush + eat * 0.7, clamp(P.mouth - eat * 0.45 + yawnK * 1.2, -1, 1));   // (eating: a smile and a blush, content)
  }

  const applyGeo = () => { mesh.geometry = geometryFor(coat, saddled); };
  const api = {
    group, update, seatAnchor, mouthAnchor, mesh, bones: Object.fromEntries(bones.map((b) => [b.name, b])),
    triangles: built.body.tris + built.tack.tris, trianglesBody: built.body.tris, trianglesTack: built.tack.tris, vertices: sh.vertices,
    setSaddled(on) { saddled = !!on; applyGeo(); seatAnchor.position.y = seatY0 - (saddled ? 0 : 0.07 * SCALE); },
    setMood(name) { if (MOODS[name]) mood = name; },
    setColor(name) { const c = name === 'yours' ? YOURS : name; if (!COATS[c]) return; coat = c; applyGeo(); uni.uAccent.value.setHex(accentOn(accent, coat)); },
    lookAt(p) { if (p) { lookTarget.copy(p); looking = true; } else looking = false; },
    setTell(name) { tell = TELLS.includes(name) ? name : null; },
    setRidden(on) { ridden = on == null ? null : !!on; },   // reins held (true) or let go to the pommel (false); null: held while anything visible is on seatAnchor
    setAccent(c) { accent = c ?? ACCENT_DEFAULT; uni.uAccent.value.setHex(accentOn(accent, coat)); },   // the rider's colour (a hex number, a CSS colour or a THREE.Color; shown in a shade clear of the coat, accentOn); null: the saddle's teal
    get mood() { return mood; }, get coat() { return coat; }, get saddled() { return saddled; },
    dispose() { material.dispose(); skeleton.dispose(); },   // (the skeleton's: its bone texture)   // (the geometry is shared by every stallion: it stays)
  };
  api.setSaddled(saddled);
  api.setAccent(opts.accent ?? null);
  update(0, {});
  return api;
}
