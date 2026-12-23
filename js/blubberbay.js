// Chapter three's opening: Blubber Bay, as 16 still pictures for js/stills.js (docs/CHAPTER3.md, "The cutscenes").
// The pictures (assets/stills/blubber/) are the approved set in the Pudgy Penguins style, each split into layers by the
// art build (ch3b/part1/art3/build.py): a back plate with the places behind its cut-outs filled in, and cut-outs made
// along the black outlines (a character, the hat, the key's bow, the dust puff, the note, the boots, the
// saddle, the two halves of the trade, the splash ring). A few light SVG layers are drawn here (lamp glow, glints, wave
// lines, the white behind the split panel), and loose specks drift over the top (snow outdoors, dust in the beam of
// light indoors: js/stills.js's drift layers). The layers move at their own depths while the camera drifts (parallax),
// and act out the shot list: the key turns, dust puffs, the note slides out and unfolds, the handwriting fades in line
// by line, boots tap, the saddle swings, the halves slide together, the hat pops on, the dive.
// Everything in the pictures is painted (the door's mark, the key's crystal, the pipe, the shop sign, the compasses'
// needles, the note's handwriting): nothing is drawn over them.
// Coordinates: every picture is 1376 x 768; the art build's crop boxes (CUTS) are in those source pixels. VIEW says how
// each picture sits on the 1600 x 800 stage: [scale, cx, cy], the source point at the middle of the stage. A phone
// held sideways shows about 1600 x 740 of the stage, so cx, cy and the camera are chosen to keep each panel's subject
// and its bubbles in that. A source point lands in the layer box (the stage plus its 80 / 40 overhang) at
// (880 + (x - cx) * s, 440 + (y - cy) * s), and on the stage 80 / 40 less.
// Depths: a cut-out sliding over its back plate uncovers the plate's filled-in rim (the scenery just outside the
// cut-out, carried in by the art build), so a cut-out's p is kept close enough to its plate's that the strip stays
// under about 9 source px (par * (p - plate's p) / scale).
// The words are the doc's shot list, as written. Panel 13 grants (the caller saves there); nothing here stores anything.

// <cuts> (made by the art build; crop boxes in source px)
const CUTS = {"key":[523,227,466,285],"p01":[0,0,1376,768],"p01-you":[700,104,429,585],"p02":[0,0,1376,768],"p02-brine":[286,159,485,528],"p03":[0,0,1376,768],"p04":[0,0,1376,768],"p04-bow":[764,227,225,285],"p04-puff":[637,491,138,158],"p05":[0,0,1376,768],"p05-hat":[315,147,229,322],"p06":[0,0,1376,768],"p06-hat":[318,167,778,471],"p07":[0,0,1376,768],"p07-fold":[771,277,174,165],"p07-open":[706,355,464,285],"p08":[0,0,1376,768],"p08-w1":[600,168,372,122],"p08-w2":[505,230,463,205],"p08-w3":[337,356,598,258],"p09":[0,0,1376,768],"p09-you":[283,93,634,613],"p10":[0,0,1376,768],"p10-boots":[722,336,171,157],"p10-tom":[852,173,375,517],"p11":[0,0,1376,768],"p11-tom":[287,84,365,601],"p11-you":[706,104,402,580],"p12":[0,0,1376,768],"p12-saddle":[603,98,278,496],"p12-tom":[283,111,348,608],"p13-a":[0,0,660,768],"p13-b":[716,0,660,768],"p14":[0,0,1376,768],"p14-tom":[250,84,465,601],"p14-you":[726,105,382,579],"p15":[0,0,1376,768],"p15-you":[393,63,598,705],"p16":[0,0,1376,768],"p16-ring":[266,548,549,185],"p16-you":[518,139,416,288]};
// </cuts>

const BW = 1760, BH = 880, OX = 80, OY = 40, SW = 1376, SH = 768;
const DIR = 'assets/stills/blubber/';
const f = (v) => +(+v).toFixed(1);
const pct = (v) => f(v * 100) + '%';
const VIEW = {
  '01': [1.18, 688, 356], '02': [1.18, 688, 355], '03': [1.18, 688, 392], '04': [1.18, 688, 406], '05': [1.18, 688, 384],
  '06': [1.18, 688, 400], '07': [1.18, 688, 400], '08': [1.18, 688, 400], '09': [1.18, 688, 394], '10': [1.18, 688, 372],
  '11': [1.17, 688, 392], '12': [1.17, 688, 409], '13': [1.25, 688, 384], '14': [1.17, 688, 389], '15': [1.18, 688, 372],
  '16': [1.18, 688, 400],
};
function fit(n) { const [s, cx, cy] = VIEW[n]; return { s, ox: BW / 2 - cx * s, oy: BH / 2 - cy * s }; }
const panelOf = (name) => (name === 'key' ? '04' : name.slice(1, 3));
// a picture layer from the art build, placed where it was cut from
function pic(name, o = {}) {
  const n = panelOf(name), { s, ox, oy } = fit(n), [x, y, w, h] = CUTS[name] || [0, 0, SW, SH];
  return { src: DIR + name + '.webp', box: [f(ox + x * s), f(oy + y * s), f(w * s), f(h * s)], p: 0, ...o };
}
// a point of panel n's picture: on the stage, in the layer box (as a transform-origin), inside a cut-out's own box
const st = (n, x, y) => { const { s, ox, oy } = fit(n); return [f(ox + x * s - OX), f(oy + y * s - OY)]; };
const boxO = (n, x, y) => { const { s, ox, oy } = fit(n); return `${pct((ox + x * s) / BW)} ${pct((oy + y * s) / BH)}`; };
const cutO = (name, x, y) => { const [cx, cy, w, h] = CUTS[name]; return `${pct((x - cx) / w)} ${pct((y - cy) / h)}`; };
// a part of panel n's picture as a drift layer's box (layer units)
const area = (n, x0, y0, x1, y1) => { const { s, ox, oy } = fit(n); return [f(ox + x0 * s), f(oy + y0 * s), f((x1 - x0) * s), f((y1 - y0) * s)]; };
// loose specks (js/stills.js): light snow over the whole frame, or a little dust turning in the beam of light
const snow = (n = 18) => ({ p: 1.2, drift: 'snow', n });
const dust = (panel, x0, y0, x1, y1, n = 14) => ({ p: 1.1, drift: 'dust', n, box: area(panel, x0, y0, x1, y1) });

// ---------- SVG layers (stage units; each covers the layer box) ----------
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 -40 1760 880" width="1760" height="880"><g>${body}</g></svg>`;
const INK = '#2a1d17';
// a lamp's warm glow (flat rings, no blur)
const glowSvg = ([x, y], r) => svg([1, 0.72, 0.46].map((k, i) => `<circle cx="${x}" cy="${y}" r="${f(r * k)}" fill="#ffe7a0" fill-opacity="${[0.12, 0.16, 0.24][i]}"/>`).join(''));
// a four-point glint
const star = ([x, y], r) => `<path d="M${x} ${f(y - r)}Q${f(x + r * 0.16)} ${f(y - r * 0.16)} ${f(x + r)} ${y}Q${f(x + r * 0.16)} ${f(y + r * 0.16)} ${x} ${f(y + r)}Q${f(x - r * 0.16)} ${f(y + r * 0.16)} ${f(x - r)} ${y}Q${f(x - r * 0.16)} ${f(y - r * 0.16)} ${x} ${f(y - r)}Z" fill="#fffbe8" stroke="${INK}" stroke-width="2" stroke-opacity=".35"/>`;
// light lines riding the sea
const wavesSvg = (lines) => svg(lines.map(([[x, y], w]) => `<path d="M${x} ${y}q${f(w / 4)} -8 ${f(w / 2)} 0t${f(w / 2)} 0" fill="none" stroke="#fff3d0" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>`).join(''));
// the white of the page behind the split panel
const WHITE = svg('<rect x="-80" y="-40" width="1760" height="880" fill="#fdfbf5"/>');

// speech hung beside the speaker (the top bubble's side tail points at `at`), or below them (tail: 'up': a tail on the
// top bubble's upper edge, tailAt px along it, points up at `at`)
const B = (who, say, at, side = 'r', extra = {}) => ({ who, say, at, side, dir: 'down', ...extra });
const breathe = (n, x, y) => ({ fxIdle: 'breathe', fxOrigin: boxO(n, x, y) });
const slide = (dx) => ({ k: [{ transform: `translateX(${dx}px)` }, { transform: `translateX(${f(-dx * 0.045)}px)`, offset: 0.8 }, { transform: 'translateX(0px)' }], o: { duration: 950, delay: 560, easing: 'ease-out' } });   // (after the cross-fade: the slide is seen whole)
const writeIn = (delay) => ({ k: [{ opacity: 0, transform: 'translate(-16px, -4px)' }, { opacity: 1, transform: 'translate(0px, 0px)' }], o: { duration: 900, delay, easing: 'ease-out' } });
// panel 13's halves meet at the middle of the stage (the picture's white gap is left out)
const half = (name, left) => { const [s, , cy] = VIEW['13'], [, , w, h] = CUTS[name]; return { src: DIR + name + '.webp', box: [f(left ? BW / 2 - w * s : BW / 2), f(BH / 2 - cy * s), f(w * s), f(h * s)], p: 0 }; };
// the key shown beside the door's mark in panel 3 is panel 4's key, smaller
const KEY3 = (() => { const [, , w, h] = CUTS.key || [0, 0, 467, 285], k = 0.62, [x, y] = st('03', 1010, 300); return [f(x + OX - (w * k) / 2), f(y + OY - (h * k) / 2), f(w * k), f(h * k)]; })();

// ---------- the panels ----------
export const BLUBBER_BAY = [
  // 1 the Berg at dusk: the harbour and its lamp behind (the lamp is part of the back plate), you near; the lamp's glow comes up, snow drifts;
  // the camera tilts up from your feet to the very top of the lamp (a phone on its side can't show both)
  { label: 'Blubber Bay at dusk.', par: [-30, 0], cam: { from: [18, -34, 1.03], to: [-30, 0, 1.02], ms: 6000 }, wipe: 'fade',
    layers: [pic('p01', { p: 0.25 }),
      { p: 0.25, svg: glowSvg(st('01', 405, 150), 130), idle: 'pulse', fx: { k: [{ opacity: 0 }, { opacity: 1 }], o: { duration: 1800, delay: 900, easing: 'ease-in' } } },
      pic('p01-you', { p: 0.6, ...breathe('01', 900, 680) }), snow(20)],
    words: [{ cap: 'Back at the Berg, the Shardbearer\'s key is heavy in your satchel.' }] },
  // 2 Brinewick on his porch, pointing his pipe at the harbour lamp; the camera tilts up to the lamp (as in 1), its glow pulses
  { label: 'Old Brinewick on his porch.', par: [-24, 0], cam: { from: [0, -34, 1.03], to: [-14, 0, 1.02], ms: 6000 }, wipe: 'brush',
    layers: [pic('p02', { p: 0.3 }), { p: 0.3, svg: glowSvg(st('02', 1228, 150), 120), idle: 'pulse' },
      pic('p02-brine', { p: 0.48, ...breathe('02', 480, 690) }), snow(18)],
    words: [B('Brinewick', 'Glass that holds a sun...', st('02', 600, 106), 'r', { max: 620 }), B('Brinewick', 'You followed his story this far. Follow its light.', st('02', 600, 106), 'r', { max: 620 })] },
  // 3 the Lamp House door, the mark over it; zoom to the mark, then the key comes up beside it (the same crystal)
  { label: 'The Lamp House door.', par: [-20, 0], cam: { from: [0, 0, 1.02], to: [-150, 150, 1.36], ms: 4200 }, wipe: 'page',
    layers: [pic('p03', { p: 0.3 }),
      { ...pic('key'), box: KEY3, p: 0.3, fxOrigin: `${pct((KEY3[0] + KEY3[2] / 2) / BW)} ${pct((KEY3[1] + KEY3[3] / 2) / BH)}`,
        fx: { k: [{ opacity: 0, transform: 'translate(150px, 230px) rotate(-24deg) scale(.8)' }, { opacity: 1, transform: 'translate(0px, 0px) rotate(-10deg) scale(1)' }], o: { duration: 900, delay: 2300 } } },
      snow(18)],
    words: [{ cap: 'The same mark.' }], wordsAt: 2600 },
  // 4 the key in the lock: once the iris has opened it turns half a turn (the round bow swings through edge-on and back
  // to face-on, so the panel rests on the key as painted: bow and crystal in line with the shaft), a thunk, dust puffs
  { label: 'The key in the lock.', par: [-16, -6], cam: { from: [0, 0, 1.02], to: [0, -34, 1.06], ms: 6000 }, wipe: 'iris', cue: 'click',   // (drifts up: the caption stays clear of the puff)
    layers: [pic('p04', { p: 0.4 }),
      pic('p04-bow', { p: 0.4, fxOrigin: boxO('04', 880, 363), fx: { k: [{ transform: 'scaleY(1)', easing: 'ease-in' }, { transform: 'scaleY(.14)', offset: 0.46, easing: 'ease-out' }, { transform: 'scaleY(1.03)', offset: 0.9 }, { transform: 'scaleY(1)' }], o: { duration: 820, delay: 1150, easing: 'linear' } } }),
      pic('p04-puff', { p: 0.4, fxOrigin: boxO('04', 648, 500), fx: { k: [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.1)', offset: 0.5 }, { opacity: 1, transform: 'scale(1)' }], o: { duration: 900, delay: 1800, easing: 'ease-out' } } })],
    words: [{ cap: 'Click.' }], wordsAt: 1550 },
  // 5 a dusty room, a stripe of light, the hat on its peg; iris open, the hat sways, dust turns in the light
  { label: 'A dusty room. A hat on a peg.', par: [20, 0], cam: { from: [0, 0, 1.03], to: [50, 8, 1.1], ms: 9000 }, wipe: 'iris',
    layers: [pic('p05', { p: 0.3 }), pic('p05-hat', { p: 0.36, idle: 'rock', origin: cutO('p05-hat', 436, 172) }), dust('05', 330, 150, 1000, 520, 16)],
    words: [{ cap: 'Nobody has been in here for a very long time.' }] },
  // 6 the hat, close up: big, battered, a band of tiny shells, a folded note in the band; slow zoom, the brim rocks
  { label: 'The hat, close up.', par: [-16, 0], cam: { from: [0, 0, 1.0], to: [0, -8, 1.07], ms: 9000 }, wipe: 'fade',
    layers: [pic('p06', { p: 0.3 }), pic('p06-hat', { p: 0.9, idle: 'rock', origin: cutO('p06-hat', 700, 640) }), dust('06', 480, 60, 1180, 400, 12)],
    words: [{ cap: 'The Shardbearer\'s hat.' }] },
  // 7 the folded note slides out of the hatband, and opens on the table (the written note, as painted)
  { label: 'A folded note slides out of the hatband and unfolds.', par: [-12, 0], cam: { from: [0, -8, 1.07], to: [-40, -30, 1.12], ms: 6000 }, wipe: 'fade', hold: 2900,
    layers: [pic('p07', { p: 0.3 }),
      pic('p07-fold', { p: 0.3, fxOrigin: boxO('07', 850, 400), fx: { k: [{ transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 }, { transform: 'translate(46px, -104px) rotate(8deg)', opacity: 1, offset: 0.45 }, { transform: 'translate(88px, 96px) rotate(-10deg) scale(.34)', opacity: 1, offset: 0.8 }, { transform: 'translate(88px, 96px) rotate(-10deg) scale(.34)', opacity: 1, offset: 0.99 }, { transform: 'translate(88px, 96px) rotate(-10deg) scale(.34)', opacity: 0 }], o: { duration: 1500, delay: 300, easing: 'ease-in-out' } } }),   // (stays solid, small, where the written note opens over it; gone once it is covered)
      pic('p07-open', { p: 0.3, fxOrigin: boxO('07', 925, 500), fx: { k: [{ opacity: 0, transform: 'translate(-10px, -20px) scale(.3, .22)' }, { opacity: 1, transform: 'translate(-6px, -17px) scale(.42, .31)', offset: 0.1 }, { opacity: 1, transform: 'translate(0px, -12px) scale(.62, .45)', offset: 0.3 }, { opacity: 1, transform: 'translate(0px, 0px) scale(1, 1)' }], o: { duration: 1100, delay: 1550, easing: 'ease-out' } } }),
      dust('07', 480, 60, 1180, 400, 10)] },
  // 8 the note, in PNW.X's hand, writing itself in: the painted handwriting, in three strips, fades in over the blank paper
  { label: 'The note, in the Shardbearer\'s hand: "Note to self: trade Tom Finley the compass. Don\'t forget this time. \u2014 X"',
    cam: { from: [0, 0, 1.0], to: [0, 0, 1.05], ms: 9000 }, wipe: 'fade', hold: 4300,
    layers: [pic('p08'), pic('p08-w1', { fx: writeIn(500) }), pic('p08-w2', { fx: writeIn(1600) }), pic('p08-w3', { fx: writeIn(2900) })] },
  // 9 you, the hat in one flipper and the compass in the other; a glint on the compass glass
  { label: 'You, with the hat and the compass.', par: [-20, 0], cam: { from: [0, 0, 1.02], to: [10, -4, 1.05], ms: 9000 }, wipe: 'fade',
    layers: [pic('p09', { p: 0.3 }), pic('p09-you', { p: 0.75, ...breathe('09', 480, 700) }),
      { p: 0.75, ...breathe('09', 480, 700), idle: 'glint', svg: svg(star(st('09', 462, 438), 15)) }, dust('09', 640, 110, 1260, 620, 14)],
    words: [{ cap: 'He never got round to it. You can.' }] },
  // 10 Tom Finley outside the general store, boots up on a barrel; his boots tap, his gold tooth glints
  { label: 'Tom Finley outside the general store.', par: [-20, 0], cam: { from: [0, 0, 1.03], to: [-24, 0, 1.07], ms: 9000 }, wipe: 'brush', cue: 'page',
    layers: [pic('p10', { p: 0.3 }), pic('p10-tom', { p: 0.7, ...breathe('10', 1050, 600) }),
      pic('p10-boots', { p: 0.7, idle: 'tap', origin: cutO('p10-boots', 874, 452) }),
      { p: 0.7, ...breathe('10', 1050, 600), idle: 'glint', svg: svg(star(st('10', 1043, 319), 13)) }, snow(18)],
    words: [B('Tom', 'Well, I\'ll be. That\'s X\'s hat.', st('10', 968, 146), 'l', { max: 640 }), B('Tom', 'And that, if my one good eye don\'t lie, is my compass.', st('10', 968, 146), 'l', { max: 640 })] },
  // 11 Tom turning the compass over (a glint on it); you hold the hat. The words stand side by side in one low strip along
  // the bottom (over the snow and the feet), so the compass, the hat and both bodies stay clear on a phone; the camera
  // holds still, so the strip sits as low as the screen allows
  { label: 'Tom turns the compass over.', par: [-14, 0], cam: { from: [0, 0, 1.0], to: [0, 0, 1.0], ms: 9000 }, wipe: 'fade',
    layers: [pic('p11', { p: 0.3 }), pic('p11-you', { p: 0.8, ...breathe('11', 900, 685) }), pic('p11-tom', { p: 0.85, ...breathe('11', 470, 680) }),
      { p: 0.85, ...breathe('11', 470, 680), idle: 'glint', svg: svg(star(st('11', 548, 398), 15)) }, snow(16)],
    words: [B('Tom', 'He promised me this a long, long time back. Always said he\'d bring it round.', st('11', 430, 600), 'r', { max: 850, row: 1500, tail: 'up', tailAt: 378 }), B('Tom', 'Looks like you finished his chore for him.', st('11', 430, 600), 'r', { max: 460, row: 1500, tail: 'up', tailAt: 378 })] },
  // 12 Tom hauls the seahorse saddle and bridle off the peg; they swing, a shell on the saddle sparkles
  { label: 'Tom takes a seahorse saddle and bridle down off the wall.', par: [8, 0], cam: { from: [0, 0, 1.0], to: [0, 0, 1.0], ms: 9000 }, wipe: 'page',   // (held still, like 11: Tom is whole, hat to boots, on a phone)
    layers: [pic('p12', { p: 0.3 }),
      pic('p12-saddle', { p: 0.8, origin: cutO('p12-saddle', 780, 126),
        act: { k: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(2.6deg)', offset: 0.25 }, { transform: 'rotate(-2deg)', offset: 0.5 }, { transform: 'rotate(1.2deg)', offset: 0.72 }, { transform: 'rotate(-.5deg)', offset: 0.88 }, { transform: 'rotate(0deg)' }], o: { duration: 3000, delay: 400 } } }),
      pic('p12-tom', { p: 0.8, ...breathe('12', 470, 715) }),
      { p: 0.8, idle: 'glint', svg: svg(star(st('12', 678, 350), 17) + star(st('12', 852, 318), 11)) }],
    words: [B('Tom', 'A deal\'s a deal. Can\'t ride where you\'re goin\' without these.', st('12', 912, 200), 'r', { max: 400 }), B('Tom', 'Treat that critter kind, now.', st('12', 912, 200), 'r', { max: 400 })] },
  // 13 the trade: the split panel slides together (the white between the halves closes). The game grants and saves here.
  { label: 'The trade.', cam: { from: [0, 0, 1.06], to: [0, 0, 1.0], ms: 2000 }, wipe: 'fade', grant: true, wordsAt: 1500,
    layers: [{ svg: WHITE }, { ...half('p13-a', true), fx: slide(-300) }, { ...half('p13-b', false), fx: slide(300) },
      { idle: 'glint', svg: svg(star([800, 150], 30) + star([776, 640], 20)), fx: { k: [{ opacity: 0 }, { opacity: 1 }], o: { duration: 400, delay: 1450 } } }],
    words: [{ cap: 'Compass traded. Saddle and bridle received.' }] },
  // 14 Tom points out to sea, the sunset behind; pan along his flipper, the waves roll
  { label: 'Tom points out to sea.', par: [-16, 0], cam: { from: [12, 0, 1.02], to: [-12, 0, 1.02], ms: 9000 }, wipe: 'brush',
    layers: [pic('p14', { p: 0.3 }),
      { p: 0.3, idle: 'shimmer', svg: wavesSvg([[st('14', 70, 432), 90], [st('14', 150, 476), 110], [st('14', 1140, 436), 120], [st('14', 1250, 500), 100], [st('14', 652, 424), 60], [st('14', 1190, 548), 90]]) },
      pic('p14-you', { p: 0.8, ...breathe('14', 900, 685) }), pic('p14-tom', { p: 0.85, ...breathe('14', 470, 680) }), snow(14)],
    words: [B('Tom', 'Head for warm water. There\'s a place called Waterville, where folks ride the rolling shores on seahorses.', st('14', 440, 600), 'r', { max: 1080, row: 1560, tail: 'up', tailAt: 440 }), B('Tom', 'Tell \'em Tom sent you.', st('14', 440, 600), 'r', { max: 1080, row: 1560, tail: 'up', tailAt: 440 })] },
  // 15 you put the hat on: pop-zoom, a bounce, a glint
  { label: 'You put the hat on.', par: [0, -10], cam: { from: [0, 34, 1.0], to: [0, 60, 1.05], ms: 1400 }, wipe: 'fade',   // (the camera sinks as it pushes in: the hat's crown stays whole on a phone)
    layers: [pic('p15', { p: 0.3 }),
      pic('p15-you', { p: 0.7, fxOrigin: boxO('15', 700, 768), fx: { k: [{ transform: 'scale(.86)' }, { transform: 'scale(1.03)', offset: 0.55 }, { transform: 'scale(.98)', offset: 0.8 }, { transform: 'scale(1)' }], o: { duration: 750, delay: 150 } }, idle: 'breathe', origin: '50% 100%' }),
      { p: 0.7, idle: 'glint', svg: svg(star(st('15', 918, 142), 26)), fx: { k: [{ opacity: 0 }, { opacity: 1 }], o: { duration: 300, delay: 820 } } }, snow(14)],
    words: [{ cap: 'It\'s a little big. It\'ll do.' }], wordsAt: 900 },
  // 16 you dive off the pier: wipe down, the leap out over the water, the splash ring opening below
  { label: 'You dive off the pier.', par: [0, -16], cam: { from: [0, -16, 1.08], to: [0, 10, 1.02], ms: 4000 }, wipe: 'down', hold: 2200,
    layers: [pic('p16', { p: 0.3 }),
      pic('p16-ring', { p: 0.3, fxOrigin: boxO('16', 540, 640), fx: { k: [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1.04)', offset: 0.7 }, { opacity: 1, transform: 'scale(1)' }], o: { duration: 900, delay: 1100, easing: 'ease-out' } } }),
      pic('p16-you', { p: 0.8, fxOrigin: boxO('16', 720, 290), fx: { k: [{ transform: 'translate(300px, 80px) rotate(16deg)' }, { transform: 'translate(120px, -56px) rotate(8deg)', offset: 0.55 }, { transform: 'translate(0px, 0px) rotate(0deg)' }], o: { duration: 1300, delay: 300, easing: 'cubic-bezier(.3,.6,.4,1)' } }, idle: 'bob' }),
      snow(12)] },
];
