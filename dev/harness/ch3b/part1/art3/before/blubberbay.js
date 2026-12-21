// Chapter three's opening: Blubber Bay, as 16 still pictures for js/stills.js (docs/CHAPTER3.md, "The cutscenes").
// Painted panels in assets/stills/blubber/, each split into 2 to 4 layers by the art build
// (ch3b/part1/fix2/art/build.py): a back plate, cut-outs (a character, the hat, the key's bow, the note, the saddle, the
// two halves of the trade) and light SVG layers drawn here (lamp glow, compass needles, glints, waves, snow, dust,
// bubbles). The layers move at their own depths while the camera drifts (parallax), and act out the shot list: the key
// turns, the note slides out and unfolds, needles tremble and swing, boots tap, the saddle swings, the halves slide
// together, the hat pops on.
// Coordinates: the art build's crop boxes (CUTS) are in source pixels of each painted picture (1376 x 768; panel 1 is
// 1584 x 672). A picture covers the 1760 x 880 layer box (the 1600 x 800 stage and its overhang), so a source point
// lands in the box at (ox + x * s, oy + y * s) and on the stage 80 / 40 less (see fit()).
// The words are the doc's shot list, as written. Panel 13 grants (the caller saves there); nothing here stores anything.

// <cuts> (made by the art build; crop boxes in source px)
const CUTS = {"key":[510,176,553,331],"p01":[0,0,1584,672],"p01-fore":[295,48,1289,624],"p02":[0,0,1376,768],"p02-brine":[207,186,504,541],"p03":[0,0,1376,768],"p03-post":[217,36,182,681],"p04":[0,0,1376,768],"p04-bow":[681,176,382,331],"p04-puff":[586,426,179,117],"p05":[0,0,1376,768],"p05-hat":[931,158,336,295],"p06":[0,0,1376,768],"p06-hat":[233,122,980,527],"p07":[0,0,1376,768],"p07-fold":[811,248,229,176],"p07-open":[551,438,721,283],"p08":[0,0,1376,768],"p08-paper":[232,74,911,623],"p09":[0,0,1376,768],"p09-you":[190,122,859,562],"p10":[0,0,1376,768],"p10-boots":[613,326,276,187],"p10-tom":[824,128,399,471],"p11":[0,0,1376,768],"p11-tom":[249,58,465,635],"p11-you":[733,237,410,451],"p12":[0,0,1376,768],"p12-saddle":[523,338,374,399],"p12-tom":[293,32,635,736],"p13-a":[0,0,690,768],"p13-b":[686,0,690,768],"p14":[0,0,1376,768],"p14-pier":[0,261,842,507],"p14-you":[731,261,436,436],"p15":[0,0,1376,768],"p15-you":[388,63,614,705],"p16":[0,0,1376,768],"p16-you":[415,122,582,495]};
// </cuts>

const BW = 1760, BH = 880, OX = 80, OY = 40;
const DIR = 'assets/stills/blubber/';
const f = (v) => +(+v).toFixed(1);
const pct = (v) => f(v * 100) + '%';
const srcSize = (n) => (n === '01' ? [1584, 672] : [1376, 768]);
function fit(n) { const [w, h] = srcSize(n), s = Math.max(BW / w, BH / h); return { s, ox: (BW - w * s) / 2, oy: (BH - h * s) / 2 }; }
const panelOf = (name) => (name === 'key' ? '04' : name.slice(1, 3));
// a picture layer from the art build, placed where it was cut from (or at box, in layer-box units)
function pic(name, o = {}) {
  const n = panelOf(name), { s, ox, oy } = fit(n), [x, y, w, h] = CUTS[name] || [0, 0, ...srcSize(n)];
  return { src: DIR + name + '.webp', box: [f(ox + x * s), f(oy + y * s), f(w * s), f(h * s)], p: 0, ...o };
}
// a point of panel n's picture: on the stage, in the layer box (as a transform-origin), inside a cut-out's own box
const st = (n, x, y) => { const { s, ox, oy } = fit(n); return [f(ox + x * s - OX), f(oy + y * s - OY)]; };
const boxO = (n, x, y) => { const { s, ox, oy } = fit(n); return `${pct((ox + x * s) / BW)} ${pct((oy + y * s) / BH)}`; };
const cutO = (name, x, y) => { const [cx, cy, w, h] = CUTS[name]; return `${pct((x - cx) / w)} ${pct((y - cy) / h)}`; };

// ---------- SVG layers (stage units; each covers the layer box) ----------
const svg = (body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 -40 1760 880" width="1760" height="880">`
  + (defs ? `<defs>${defs}</defs>` : '') + `<g>${body}</g></svg>`;
const FULL = 'x="-80" y="-40" width="1760" height="880"';
const INK = '#2a1d17';
// a small seeded random, so the snow and the dust land the same every time
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// snow (or dust) in a tall tile (440 high, so no rows line up into stripes) that repeats down the layer: the snow
// layer falls one tile every 15 s (the 'fall' loop), seamlessly
const TILE = 440;
function flecks(seed, n, col, rMax, op = 0.9) {
  const R = rng(seed);
  let dots = '';
  for (let i = 0; i < n; i++) dots += `<circle cx="${f(R() * 300)}" cy="${f(R() * TILE)}" r="${f(1.5 + R() * rMax)}"/>`;
  return { defs: `<pattern id="fl" width="300" height="${TILE}" patternUnits="userSpaceOnUse"><g fill="${col}" fill-opacity="${op}" stroke="none">${dots}</g></pattern>`, body: `<rect x="-80" y="${-40 - TILE}" width="1760" height="${880 + TILE}" fill="url(#fl)" stroke="none"/>` };
}
const SNOW = (seed) => ({ p: 1.3, idle: 'fall', svg: (() => { const s = flecks(seed, 26, '#ffffff', 3.2); return svg(s.body, s.defs); })() });
const MOTES = (seed) => ({ p: 1.1, idle: 'motes', svg: (() => { const s = flecks(seed, 20, '#fff2c0', 2.2, 0.7); return svg(s.body, s.defs); })() });
// a lamp's warm glow (flat rings, no blur)
const glowSvg = ([x, y], r) => svg([1, 0.72, 0.46].map((k, i) => `<circle cx="${x}" cy="${y}" r="${f(r * k)}" fill="#ffe7a0" fill-opacity="${[0.16, 0.2, 0.3][i]}"/>`).join(''));
// a four-point glint
const star = ([x, y], r) => `<path d="M${x} ${f(y - r)}Q${f(x + r * 0.16)} ${f(y - r * 0.16)} ${f(x + r)} ${y}Q${f(x + r * 0.16)} ${f(y + r * 0.16)} ${x} ${f(y + r)}Q${f(x - r * 0.16)} ${f(y + r * 0.16)} ${f(x - r)} ${y}Q${f(x - r * 0.16)} ${f(y - r * 0.16)} ${x} ${f(y - r)}Z" fill="#fffbe8" stroke="${INK}" stroke-width="2" stroke-opacity=".35"/>`;
// a compass needle on a clean face (the art build paints the face): red north half, pale south half, a brass pin
const needleSvg = ([x, y], len, rot) => svg(`<g transform="translate(${x} ${y}) rotate(${rot})">`
  + `<path d="M0 ${f(-len)}L${f(len * 0.2)} 0L${f(-len * 0.2)} 0Z" fill="#d2452f" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
  + `<path d="M0 ${f(len)}L${f(len * 0.2)} 0L${f(-len * 0.2)} 0Z" fill="#f4ecd8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
  + `<circle r="${f(len * 0.17)}" fill="#d8a84a" stroke="${INK}" stroke-width="2"/></g>`);
// the light through the dusty window, a flat band
const beamSvg = (pts) => svg(`<path d="M${pts.map((q) => q.join(' ')).join('L')}Z" fill="#ffe3a0" fill-opacity=".16"/>`);
// light lines riding the sea
const wavesSvg = (lines) => svg(lines.map(([x, y, w]) => `<path d="M${x} ${y}q${f(w / 4)} -10 ${f(w / 2)} 0t${f(w / 2)} 0" fill="none" stroke="#fff3d0" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>`).join(''));
// bubbles rising (a tile repeating every 140 up, so it can rise forever)
const bubblesSvg = (x0, x1) => {
  const R = rng(5); let c = '';
  for (let i = 0; i < 7; i++) c += `<circle cx="${f(R() * 160)}" cy="${f(R() * 140)}" r="${f(4 + R() * 9)}"/>`;
  return svg(`<rect x="${x0}" y="-40" width="${x1 - x0}" height="880" fill="url(#bb)"/>`, `<pattern id="bb" width="160" height="140" patternUnits="userSpaceOnUse"><g fill="#e8fbff" fill-opacity=".35" stroke="#ffffff" stroke-opacity=".8" stroke-width="2">${c}</g></pattern>`);
};

const B = (who, say, at, side = 'r', extra = {}) => ({ who, say, at, side, dir: 'down', ...extra });

// ---------- the panels ----------
export const BLUBBER_BAY = [
  // 1 the Berg at dusk: the town and the boats far off, the player and the lamp near, the lamp coming on, snow
  { label: 'Blubber Bay at dusk.', par: [-50, 0], cam: { from: [50, 0, 1.06], to: [-50, -6, 1.1], ms: 10000 }, wipe: 'fade',
    layers: [pic('p01', { p: 0.55 }), pic('p01-fore', { p: 1 }),
      { p: 1, svg: glowSvg(st('01', 1245, 195), 150), idle: 'pulse', fx: { k: [{ opacity: 0 }, { opacity: 1 }], o: { duration: 1800, delay: 900, easing: 'ease-in' } } }, SNOW(3)],
    words: [{ cap: 'Back at the Berg, the Shardbearer\'s key is heavy in your satchel.' }] },
  // 2 Brinewick on his porch, pointing his pipe at the harbour lamp; push in, the lamp's glow pulses
  { label: 'Old Brinewick on his porch.', par: [-40, 0], cam: { from: [0, 0, 1.02], to: [-30, 10, 1.1], ms: 9000 }, wipe: 'brush',
    layers: [pic('p02', { p: 0.5 }), pic('p02-brine', { p: 1, fxIdle: 'breathe', fxOrigin: boxO('02', 400, 705) }),
      { p: 0.5, svg: glowSvg(st('02', 1090, 255), 130), idle: 'pulse' }, SNOW(5)],
    words: [B('Brinewick', 'Glass that holds a sun...', [591, 112], 'r', { max: 620 }), B('Brinewick', 'You followed his story this far. Follow its light.', [591, 112], 'r', { max: 620 })] },
  // 3 the lane and the Lamp House door, the mark carved over it; zoom to the mark, then the key comes up beside it
  { label: 'The Lamp House door.', par: [-30, 0], cam: { from: [0, 0, 1.02], to: [0, 210, 1.38], ms: 4200 }, wipe: 'page',
    layers: [pic('p03', { p: 0.4 }), pic('p03-post', { p: 1 }),
      { ...pic('key'), box: [980, 290, 400, 239], p: 0.4, fxOrigin: '67% 46%',
        fx: { k: [{ opacity: 0, transform: 'translate(160px, 260px) rotate(-14deg) scale(.8)' }, { opacity: 1, transform: 'translate(0px, 0px) rotate(-4deg) scale(1)' }], o: { duration: 900, delay: 2300 } } },
      SNOW(7)],
    words: [{ cap: 'The same mark.' }], wordsAt: 2600 },
  // 4 the key in the lock: it turns (the bow swings round to edge-on), a thunk, dust puffs
  { label: 'The key in the lock.', par: [-30, -10], cam: { from: [0, 0, 1.02], to: [0, 0, 1.1], ms: 6000 }, wipe: 'iris', cue: 'click',
    layers: [pic('p04', { p: 0.3 }),
      pic('p04-bow', { p: 0.3, fxOrigin: boxO('04', 905, 345), fx: { k: [{ transform: 'scaleY(1)' }, { transform: 'scaleY(1)', offset: 0.3 }, { transform: 'scaleY(.12)', offset: 0.82 }, { transform: 'scaleY(.2)' }], o: { duration: 1150, easing: 'cubic-bezier(.5,0,.6,1)' } } }),
      pic('p04-puff', { p: 0.3, fxOrigin: boxO('04', 610, 470), fx: { k: [{ opacity: 0, transform: 'translate(0px, 0px) scale(.4)' }, { opacity: 1, transform: 'translate(-14px, -8px) scale(1)', offset: 0.4 }, { opacity: 0.85, transform: 'translate(-40px, -30px) scale(1.15)' }], o: { duration: 1600, delay: 1050, easing: 'ease-out' } } }),
      { ...SNOW(23), p: 1.2 }],
    words: [{ cap: 'Click.' }], wordsAt: 1150 },
  // 5 a dusty room, a stripe of light, the hat on its peg; iris open, dust motes
  { label: 'A dusty room. A hat on a peg.', par: [-40, 10], cam: { from: [0, 0, 1.04], to: [-90, 20, 1.14], ms: 9000 }, wipe: 'iris',
    layers: [pic('p05', { p: 0.4 }), pic('p05-hat', { p: 0.7, idle: 'sway', origin: cutO('p05-hat', 1185, 215) }),
      { p: 0.4, idle: 'pulse', svg: beamSvg([st('05', 850, 150), st('05', 1045, 110), st('05', 900, 620), st('05', 520, 600)]) }, MOTES(11)],
    words: [{ cap: 'Nobody has been in here for a very long time.' }] },
  // 6 the hat, close up: big, battered, a band of tiny shells; slow zoom, the brim rocks
  { label: 'The hat, close up.', par: [-40, 0], cam: { from: [0, 0, 1.0], to: [0, -10, 1.14], ms: 9000 }, wipe: 'fade',
    layers: [pic('p06', { p: 0.4 }), pic('p06-hat', { p: 0.8, idle: 'rock', origin: cutO('p06-hat', 720, 625) }), MOTES(13)],
    words: [{ cap: 'The Shardbearer\'s hat.' }] },
  // 7 the folded note slides out of the hatband, and opens on the table
  { label: 'A folded note slides out of the hatband and unfolds.', par: [-30, 0], cam: { from: [0, 0, 1.02], to: [-70, -40, 1.1], ms: 6000 }, wipe: 'fade', hold: 2600,
    layers: [pic('p07', { p: 0.4 }),
      pic('p07-fold', { p: 0.6, fxOrigin: boxO('07', 925, 335), fx: { k: [{ transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 }, { transform: 'translate(70px, -110px) rotate(9deg)', opacity: 1, offset: 0.45 }, { transform: 'translate(10px, 150px) rotate(-6deg) scale(.7)', opacity: 0 }], o: { duration: 1500, delay: 300, easing: 'ease-in-out' } } }),
      pic('p07-open', { p: 0.6, fxOrigin: boxO('07', 910, 580), fx: { k: [{ opacity: 0, transform: `translate(${f((925 - 910) * 1.28)}px, ${f((300 - 580) * 1.28)}px) scale(.22, .12)` }, { opacity: 1, transform: 'translate(0px, -40px) scale(.6, .35)', offset: 0.35 }, { opacity: 1, transform: 'translate(0px, 0px) scale(1, 1)' }], o: { duration: 1300, delay: 1100, easing: 'ease-out' } } }),
      MOTES(17)] },
  // 8 the note, in PNW.X's hand, writing itself in (the paper still; the table drifts under it)
  { label: 'The note.', par: [-30, -12], cam: { from: [0, 0, 1.0], to: [0, 0, 1.05], ms: 9000 }, wipe: 'fade',
    layers: [pic('p08', { p: 0.6 }), pic('p08-paper', { p: 0 })],
    note: { lines: ['Note to self:', 'trade Tom Finley the compass.', 'Don\'t forget this time.', '\u2014 X'], at: [400, 170, 820], rot: -2 } },
  // 9 you, the hat in one flipper and the compass in the other; the needle trembles
  { label: 'You, with the hat and the compass.', par: [-40, 0], cam: { from: [0, 0, 1.02], to: [0, -16, 1.1], ms: 9000 }, wipe: 'fade',
    layers: [pic('p09', { p: 0.4 }), pic('p09-you', { p: 0.8, fxIdle: 'breathe', fxOrigin: boxO('09', 735, 675) }),
      { p: 0.8, fxIdle: 'breathe', fxOrigin: boxO('09', 735, 675), idle: 'tremble', origin: boxO('09', 969, 364), svg: needleSvg(st('09', 969, 364), 26, 62) }, MOTES(19)],
    words: [{ cap: 'He never got round to it. You can.' }] },
  // 10 Tom Finley outside the general store, boots up on a barrel; his boots tap, his gold tooth glints
  { label: 'Tom Finley outside the general store.', par: [-30, 0], cam: { from: [0, 0, 1.04], to: [-20, 0, 1.08], ms: 9000 }, wipe: 'brush', cue: 'page',
    layers: [pic('p10', { p: 0.35 }), pic('p10-tom', { p: 0.7, fxIdle: 'breathe', fxOrigin: boxO('10', 1000, 592) }),
      pic('p10-boots', { p: 0.7, idle: 'tap', origin: cutO('p10-boots', 705, 492) }),
      { p: 0.7, fxIdle: 'breathe', fxOrigin: boxO('10', 1000, 592), idle: 'glint', svg: svg(star(st('10', 916, 290), 26)) }],
    words: [B('Tom', 'Well, I\'ll be. That\'s X\'s hat.', st('10', 880, 255), 'l', { max: 640 }), B('Tom', 'And that, if my one good eye don\'t lie, is my compass.', st('10', 880, 255), 'l', { max: 640 })] },
  // 11 Tom turning the compass over; the needle swings and settles
  { label: 'Tom turns the compass over.', par: [-30, 0], cam: { from: [0, 0, 1.0], to: [-10, 0, 1.05], ms: 9000 }, wipe: 'fade',
    layers: [pic('p11', { p: 0.35 }), pic('p11-tom', { p: 0.7, fxIdle: 'breathe', fxOrigin: boxO('11', 450, 680) }),
      pic('p11-you', { p: 0.7, fxIdle: 'breathe', fxOrigin: boxO('11', 950, 675) }),
      { p: 0.7, fxIdle: 'breathe', fxOrigin: boxO('11', 450, 680), origin: boxO('11', 645, 327), svg: needleSvg(st('11', 645, 327), 21, 20),
        act: { k: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(95deg)', offset: 0.22 }, { transform: 'rotate(-60deg)', offset: 0.45 }, { transform: 'rotate(30deg)', offset: 0.65 }, { transform: 'rotate(-12deg)', offset: 0.82 }, { transform: 'rotate(0deg)' }], o: { duration: 2800, delay: 500 } } }],
    words: [B('Tom', 'He promised me this a long, long time back. Always said he\'d bring it round.', st('11', 579, 113), 'r', { max: 900 }), B('Tom', 'Looks like you finished his chore for him.', st('11', 579, 113), 'r', { max: 900 })] },
  // 12 Tom hauls the seahorse saddle and bridle off the wall; it swings, the bit sparkles
  { label: 'Tom takes a seahorse saddle and bridle down off the wall.', par: [30, 0], cam: { from: [0, 0, 1.02], to: [10, 0, 1.08], ms: 9000 }, wipe: 'page',
    layers: [pic('p12', { p: 0.35 }), pic('p12-tom', { p: 0.7, fxIdle: 'breathe', fxOrigin: boxO('12', 640, 768) }),
      pic('p12-saddle', { p: 0.7, fxIdle: 'breathe', fxOrigin: boxO('12', 640, 768), origin: cutO('p12-saddle', 640, 360),
        act: { k: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(5deg)', offset: 0.25 }, { transform: 'rotate(-3.5deg)', offset: 0.5 }, { transform: 'rotate(2deg)', offset: 0.72 }, { transform: 'rotate(-.8deg)', offset: 0.88 }, { transform: 'rotate(0deg)' }], o: { duration: 3000, delay: 400 } } }),
      { p: 0.7, idle: 'glint', svg: svg(star(st('12', 578, 668), 30) + star(st('12', 1026, 650), 16)) }],
    words: [B('Tom', 'A deal\'s a deal. Can\'t ride where you\'re goin\' without these.', st('12', 800, 240), 'r', { max: 600 }), B('Tom', 'Treat that critter kind, now.', st('12', 800, 240), 'r', { max: 600 })] },
  // 13 the trade: the split panel slides together. The game grants and saves here.
  { label: 'The trade.', cam: { from: [0, 0, 1.08], to: [0, 0, 1.0], ms: 1600 }, wipe: 'fade', grant: true, wordsAt: 1200,
    layers: [pic('p13-a', { fx: { k: [{ transform: 'translateX(-480px)' }, { transform: 'translateX(12px)', offset: 0.8 }, { transform: 'translateX(0px)' }], o: { duration: 950, easing: 'ease-out' } } }),
      pic('p13-b', { fx: { k: [{ transform: 'translateX(480px)' }, { transform: 'translateX(-12px)', offset: 0.8 }, { transform: 'translateX(0px)' }], o: { duration: 950, easing: 'ease-out' } } }),
      { idle: 'glint', svg: svg(star(st('13', 690, 250), 34) + star(st('13', 640, 470), 22) + star(st('13', 735, 560), 26)), fx: { k: [{ opacity: 0 }, { opacity: 1 }], o: { duration: 400, delay: 850 } } }],
    words: [{ cap: 'Compass traded. Saddle and bridle received.' }] },
  // 14 Tom points out to sea, the sunset behind; pan along his flipper, the waves roll
  { label: 'Tom points out to sea.', par: [-50, 0], cam: { from: [-70, 40, 1.0], to: [70, 40, 1.0], ms: 9000 }, wipe: 'brush',
    layers: [pic('p14', { p: 0.3 }),
      { p: 0.5, idle: 'shimmer', svg: wavesSvg([[st('14', 560, 420)[0], st('14', 560, 420)[1], 160], [st('14', 1180, 470)[0], st('14', 1180, 470)[1], 200], [st('14', 300, 470)[0], st('14', 300, 470)[1], 120], [st('14', 1050, 600)[0], st('14', 1050, 600)[1], 220], [st('14', 1250, 360)[0], st('14', 1250, 360)[1], 140]]) },
      pic('p14-pier', { p: 0.7 }), pic('p14-you', { p: 1.1, fxIdle: 'breathe', fxOrigin: boxO('14', 900, 690) })],
    words: [B('Tom', 'Head for warm water. There\'s a place called Waterville, where folks ride the rolling shores on seahorses.', st('14', 330, 262), 'r', { max: 1180, dir: 'up' }), B('Tom', 'Tell \'em Tom sent you.', st('14', 330, 262), 'r', { max: 1180, dir: 'up' })] },
  // 15 you put the hat on: pop-zoom, a bounce, a glint
  { label: 'You put the hat on.', par: [0, -20], cam: { from: [0, 40, 1.0], to: [0, 20, 1.08], ms: 1400 }, wipe: 'fade',
    layers: [pic('p15', { p: 0.3 }),
      pic('p15-you', { p: 0.7, fxOrigin: boxO('15', 690, 768), fx: { k: [{ transform: 'scale(.84)' }, { transform: 'scale(1.08)', offset: 0.55 }, { transform: 'scale(.97)', offset: 0.8 }, { transform: 'scale(1)' }], o: { duration: 750, delay: 150 } }, idle: 'breathe', origin: '50% 100%' }),
      { p: 0.7, idle: 'glint', svg: svg(star(st('15', 952, 214), 30)), fx: { k: [{ opacity: 0 }, { opacity: 1 }], o: { duration: 300, delay: 820 } } }],
    words: [{ cap: 'It\'s a little big. It\'ll do.' }], wordsAt: 900 },
  // 16 you dive off the pier: wipe down into the water
  { label: 'You dive off the pier.', par: [0, -30], cam: { from: [0, -30, 1.1], to: [0, 20, 1.02], ms: 4000 }, wipe: 'down', hold: 2200,
    layers: [pic('p16', { p: 0.3 }),
      pic('p16-you', { p: 0.8, fxOrigin: boxO('16', 700, 400), fx: { k: [{ transform: 'translate(240px, -300px) rotate(6deg)' }, { transform: 'translate(0px, 0px) rotate(0deg)' }], o: { duration: 1300, delay: 300, easing: 'cubic-bezier(.3,.6,.4,1)' } }, idle: 'bob' }),
      { p: 1.1, idle: 'rise', svg: bubblesSvg(st('16', 800, 0)[0], st('16', 1040, 0)[0]) }] },
];
