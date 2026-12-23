import json
B='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/ink/build/js/'
D=json.load(open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/ink/work/splat.json'))
def sub(fn,pairs):
    t=open(B+fn).read()
    for a,b in pairs:
        assert t.count(a)==1,(fn,t.count(a),a[:70]); t=t.replace(a,b)
    open(B+fn,'w').write(t)
h=open(B+'hud.js').read()
i=h.index('  // ink in the eyes: a dark blot'); j=h.index('  let shellTimer = 0;')
new='''  // ink on the mask: three splats and a few drops over part of the view, under the meters and buttons. They pop on, slide down a
  // little, drip, shrink and go. The shapes are drawn once, here, and after that only moved, scaled and faded.
  const inkEl = document.createElement('div');
  inkEl.id = 'inkblind';
  inkEl.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;display:none';
  const INK_FILL = '#2c1d6e', INK_LINE = '#080419', INK_SHINE = '#d9d0ff';
  // each splat: its outline, its two drips: x, how far down each reaches before it runs, how fat its end is
  const SPLATS = [
    ['%s', [[80, 150, 10], [113, 132, 7]]],
    ['%s', [[76, 132, 7], [109, 152, 10]]],
    ['%s', [[91, 134, 8], [121, 148, 10]]],
  ];
  const DROP = 'M100 22C118 58 158 84 158 124A58 58 0 0 1 42 124C42 84 82 58 100 22Z';
  const dripPath = ([x, y, r]) => `M${x - r} 60C${x - r * 0.4} ${y - r * 3} ${x - r} ${y - r * 2} ${x - r} ${y - r}A${r} ${r} 0 0 0 ${x + r} ${y - r}C${x + r} ${y - r * 2} ${x + r * 0.4} ${y - r * 3} ${x + r} 60Z`;
  const inkSvg = (inner) => `<svg viewBox="0 0 200 200" style="position:absolute;inset:0;width:100%%;height:100%%;overflow:visible;will-change:transform">${inner}</svg>`;
  const inkPath = (d, w) => `<path d="${d}" fill="${INK_FILL}" stroke="${INK_LINE}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const inkBox = (size, inner) => `<i style="position:absolute;width:calc((100vw + 100vh) * ${size});aspect-ratio:1;will-change:transform,opacity">${inner}</i>`;
  // (the drips lie between a splat's outline and its fill, so that they run out from under it with no line across them)
  inkEl.innerHTML = SPLATS.map(([d, drips]) => inkBox(0.29, inkSvg(inkPath(d, 4.4)) + inkSvg(inkPath(drips.map(dripPath).join(''), 2.2))
    + inkSvg(`<path d="${d}" fill="${INK_FILL}"/><path d="M66 84C68 73 75 66 85 63" fill="none" stroke="${INK_SHINE}" stroke-width="7" stroke-linecap="round"/><path d="M136 126C133 135 127 141 119 144" fill="none" stroke="${INK_SHINE}" stroke-width="5" stroke-linecap="round" opacity="0.22"/>`))).join('')
    + inkBox(0.034, inkSvg(inkPath(DROP, 14) + `<path d="M66 124C66 108 76 98 84 88" fill="none" stroke="${INK_SHINE}" stroke-width="13" stroke-linecap="round"/>`)).repeat(4);
  el.hud.insertBefore(inkEl, pressure.nextSibling);
  const blobEls = [...inkEl.children], dripEls = blobEls.slice(0, 3).map((e) => e.children[1]);
  // where they land, one layout a hit, in turn: [left %%, top %%, scale] for the three splats, then the four drops. Every one leaves
  // the diver, in the lower middle of the view, in the clear. The second list is for a screen held upright.
  const INK_SPOTS = [[
    [[16, 38, 0.92], [83, 60, 0.88], [64, 8, 0.58], [36, 13, 1], [35, 76, 0.7], [64, 84, 0.8], [92, 18, 0.6]],
    [[19, 70, 0.85], [82, 32, 0.92], [32, 9, 0.55], [50, 14, 0.7], [66, 78, 1], [7, 24, 0.8], [39, 88, 0.6]],
    [[84, 42, 0.92], [16, 33, 0.88], [12, 98, 0.6], [62, 84, 0.8], [39, 20, 1], [64, 10, 0.6], [36, 72, 0.7]],
    [[82, 68, 0.92], [54, 4, 0.55], [17, 34, 0.9], [34, 78, 0.9], [72, 18, 0.7], [12, 84, 1], [40, 91, 0.6]],
  ], [
    [[28, 17, 1], [92, 44, 0.72], [10, 98, 0.7], [78, 12, 0.9], [58, 38, 0.8], [14, 50, 1], [84, 68, 0.6]],
    [[8, 42, 0.75], [72, 16, 1], [92, 98, 0.7], [20, 14, 0.9], [62, 45, 0.6], [14, 70, 0.8], [30, 92, 1]],
    [[90, 20, 0.95], [12, 37, 0.85], [8, 97, 0.7], [38, 9, 0.9], [84, 50, 0.7], [16, 66, 0.8], [60, 90, 1]],
    [[28, 40, 0.8], [84, 10, 0.9], [94, 98, 0.7], [20, 8, 1], [82, 40, 0.8], [12, 66, 0.7], [40, 94, 0.9]],
  ]];
  let inkTurn = Math.floor(Math.random() * 4), inkSpot = null, inkWas = 0, inkStill = false;
''' % tuple(D)
h=h[:i]+new+h[j:]
i=h.index('    // k = 0..1: how blinded by ink'); j=h.index('    setBait(n)')
h=h[:i]+'''    // k: the ink left on the mask, 1 as it hits .. 0 gone. A k higher than the last one is a new hit, and lands somewhere else.
    setInk(k) {
      set('ink', Math.round(Math.min(1, Math.max(0, k)) * 400), (v) => {
        const u = 1 - v / 400;   // how far through it is
        inkEl.style.display = v ? 'block' : 'none';
        inkEl.dataset.k = (v / 400).toFixed(2);
        if (v > inkWas) {
          inkStill = calm();   // (reduced motion: no pop and no slide, only a fade)
          inkSpot = INK_SPOTS[window.innerHeight > window.innerWidth ? 1 : 0][inkTurn++ % 4];
          blobEls.forEach((e, i) => { const [x, y] = inkSpot[i]; e.style.left = x + '%'; e.style.top = y + '%'; });
        }
        inkWas = v;
        if (!v) return;
        blobEls.forEach((e, i) => {
          const late = i * 0.012, pop = Math.min(1, (u - late) / 0.05) - 1;   // (one after another, each a fifth of a second)
          const run = smoothstep(0.06, 1, u), left = 1 - smoothstep(0.4, 0.95, u - late * 0.5);
          const s = inkStill ? 1 : pop < -1 ? 0 : (0.3 + 0.7 * (1 + pop * pop * (2.9 * pop + 1.9))) * (0.12 + 0.88 * left);
          e.style.transform = `translate(-50%, ${(inkStill ? -50 : run * (i < 3 ? 20 : 90) - 50).toFixed(1)}%) scale(${(s * inkSpot[i][2]).toFixed(3)})`;
          e.style.opacity = ((inkStill ? Math.min(1, u / 0.05) : 1) * smoothstep(0.97, 0.84, u)).toFixed(2);
          if (i < 3) dripEls[i].style.transform = `translateY(${inkStill ? 0 : (smoothstep(0.05, 0.6, u) * 27).toFixed(1)}%)`;
        });
      });
    },
'''+h[j:]
open(B+'hud.js','w').write(h)
sub('hud.js',[("import { MAP_ID } from './world.js';\n","import { MAP_ID } from './world.js';\nimport { smoothstep } from './util.js';\n")])
sub('main.js',[
("INK_BLIND: 3.6, INK_THICK: 0.3, SQUIRT_R: 3.4,   // seconds of ink in the eyes once clear of the cloud; how thick the ink must be to blind; a squirt this close hits at once",
 "INK_BLIND: 3.6, INK_LOSE: 1, INK_THICK: 0.3, SQUIRT_R: 3.4,   // seconds the ink stays on the mask; for how many of them nothing can be aimed at; how thick a cloud must be to splat; a squirt this close hits at once"),
("const fx = createFx(scene);","const fx = createFx(scene, camera);"),
("  const inp = input.state;\n  if (P.leap) {","  const inp = input.state;\n  P.inkT = Math.max(0, P.inkT - dt);\n  if (P.leap) {"),
("P.inkT < TUNE.INK_BLIND * 0.5 &&","P.inkT <= TUNE.INK_BLIND - TUNE.INK_LOSE &&"),
("(nothing to aim at with ink in your eyes)","(nothing to aim at for a moment after a splat of ink)"),
("  // a squid's ink: in the cloud the diver is blind, and stays so for a few seconds after swimming clear\n  if (fx.inkAt(P.pos) > TUNE.INK_THICK) inked(); else P.inkT = Math.max(0, P.inkT - dt);",
 "  // a squid's ink: the cloud splats the diver's mask, and does it again each time the mask clears, for as long as the diver stays in it\n  if (P.inkT <= 0 && fx.inkAt(P.pos) > TUNE.INK_THICK) inked();"),
("""// Ink in the eyes. The controls still work: the way out is to keep swimming.
function inked() {
  if (P.inkT <= 0.3) {
    audio.blinded(); vibrate(50);
    P.dashTarget = null;   // a dash carries on straight, but it has lost what it was after
    if (G.time - (G.inkToast || -99) > 5) { G.inkToast = G.time; hud.toast('Inked! <small>Swim clear of the cloud</small>', 'warn'); }
  }
  P.inkT = TUNE.INK_BLIND;
""","""// Ink on the mask: a few blobs over part of the view (js/hud.js setInk), a dull moment for the ears, and the target is lost.
function inked() {
  audio.blinded(); vibrate(50);
  P.dashTarget = null;   // a dash carries on straight, but it has lost what it was after
  if (G.time - (G.inkToast || -99) > 5) { G.inkToast = G.time; hud.toast('Inked! <small>Swim clear of the cloud</small>', 'warn'); }
  P.inkT = TUNE.INK_BLIND;
"""),
])
sub('fx.js',[
("export function createFx(scene) {","export function createFx(scene, camera) {"),
("One instanced mesh for all of them.\n","One instanced mesh for all of them.\n  // From outside a cloud is dark. With the diver or the camera in it, it thins to a haze: the view is never blacked out.\n"),
("  const inks = [];\n","  const INK_DARK = 0.6, INK_HAZE = 0.12;   // how dark one puff is, seen from outside .. from inside\n  const inks = [];\n"),
("      // ink\n      let ni = 0;\n","""      // ink
      let ni = 0, hazy = 0;
      for (const c of inks) {   // (c.near: 1 with the camera or the diver in the cloud, 0 with both a few metres off)
        const R = inkRadius(c);
        c.near = 1 - Math.min(smoothstep(1.5, 5.5, camera.position.distanceTo(c.pos) - R * 1.4), smoothstep(1, 1.5, anchor.distanceTo(c.pos) / R));
        hazy += c.near * inkStrength(c);
      }
"""),
("k = inkStrength(c) * 0.6;\n","k = inkStrength(c) * (INK_DARK + (INK_HAZE / Math.max(1, hazy) - INK_DARK) * c.near);\n"),
])
sub('audio.js',[
("(and ink in the eyes closes it further: everything goes dull until it clears)","(and ink on the mask closes it a little further: everything is duller for a moment, never cut off)"),
("(1 - 0.86 * blind)","(1 - 0.5 * blind)"),("(1 - 0.45 * blind)","(1 - 0.25 * blind)"),
("// how blinded the diver is, 0..1: the whole mix goes dull","// how much ink is on the diver's mask, 0..1: the whole mix goes a little dull"),
("// ink in the eyes: a slow dark swell","// ink on the mask: a slow dark swell"),
])
