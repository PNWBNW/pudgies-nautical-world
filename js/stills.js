// Stills: a still-picture cutscene player (chapter 3's Blubber Bay opening, chapter 4's later, anything on land).
// Illustrated panels in the game's ink look, each a stack of 2 to 4 flat SVG layers. Each layer becomes one <img>
// (a data: URL) once and is moved only by CSS transforms and opacity (Web Animations, will-change), so a phone
// held sideways composites it at 60 fps: no SVG filters, no blur, nothing redrawn per frame.
//   - pan and zoom: a slow push-in or drift of the whole panel (the "camera")
//   - parallax: each layer drifts by its own depth `p` while the camera moves
//   - idle motion: breathe, sway, bob, shimmer, falling snow, a glint, per layer
//   - wipes: ink brush, iris, page turn, wipe down, fade (cross-fades only under reduced motion)
//   - speech bubbles pop one at a time with a small bounce; narration in a caption along the bottom
// Tap (or Space, Enter, Right) advances; a tap while the words are still popping finishes the panel first, and taps
// under 250 ms apart are ignored. Skip (top right, only when the caller says the scene was seen before; Esc too) jumps
// to the panel that grants (if not reached yet), shows it a moment, then ends.
// The player stores nothing and never touches the game: it only calls back (onGrant(i) once, when the grant panel
// shows; onDone() once, at the end). stop() takes it down without calling either.
//
// A layer is an SVG drawing (svg) or a picture (src, placed by box: [left, top, width, height] in the layer box's units,
// the stage plus its overhang). p: its parallax depth; fx: { k, o } a one-shot move of the whole layer (fxOrigin);
// fxIdle: a loop of the whole layer (a character's breathing, which overlays on it share); idle: a loop of the picture
// itself (origin); act: a one-shot move of the picture itself (a needle swinging).
// A panel: { layers: [{ svg | src, box, p, idle, origin, fx, fxOrigin, fxIdle, act }], cam: { from: [x, y, s], to: [x, y, s], ms }, par: [dx, dy],
//   wipe: 'fade'|'brush'|'iris'|'page'|'down'|'cut', words: [{ cap } | { who, say, at: [x, y], side: 'l'|'r', dir: 'down', tail: 'up', tailAt }],
//   (speech: a column of bubbles per speaker; dir 'down' hangs it beside the speaker, at: the point its tail points to,
//   the bubbles reading downward (with tail: 'up' it hangs below at, a tail on its top edge, tailAt px along, pointing
//   up at it); otherwise it stands on at, growing upward. Every word stays on screen: a column that
//   doesn't fit slides, then shrinks a little; the speaker's name is always on its top bubble)
//   note: { text, at: [x, y, w], rot }, grant, label }   (stage units: the art is drawn on a 1600 x 800 stage)

const W = 1600, H = 800;           // the stage the art is drawn for (a phone held sideways is about 2.16 : 1)
const OX = 80, OY = 40;            // each layer overhangs the stage this much on every side, for the parallax and the pans
const EDGE = 120;                  // the ink brush's ragged edge, riding on a wipe's leading side
const TAP_GAP = 250;               // ms: taps closer than this are one tap
const WORD_FIRST = 520, WORD_GAP = 1150;   // ms: the first word after the wipe starts, then one every so often

const STILLS_CSS = `
#stills { position: fixed; inset: 0; z-index: 60; overflow: hidden; background: #120e14; color: #fff8e6;
  touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; outline: none;
  font-family: "Fredoka", ui-rounded, "SF Pro Rounded", "Nunito", system-ui, -apple-system, "Segoe UI", sans-serif; }
#stills[hidden] { display: none; }
#stills.st-gone { background: transparent; cursor: default; }
#stills.st-gone > * { visibility: hidden; }
#stills .st-stage { position: absolute; left: 50%; top: 50%; width: ${W}px; height: ${H}px; transform-origin: 50% 50%; }
#stills .st-stage { overflow: hidden; }
#stills .st-panel { position: absolute; inset: 0; will-change: transform, opacity; }
#stills .st-clip { position: absolute; inset: 0; overflow: hidden; background: #120e14; contain: strict; }
#stills .st-in { position: absolute; inset: 0; will-change: transform; }
#stills .st-edge { position: absolute; pointer-events: none; will-change: transform; }
#stills .st-edge.h { left: 100%; top: ${-OY}px; width: ${EDGE}px; height: ${H + 2 * OY}px; }
#stills .st-edge.v { top: 100%; left: ${-OX}px; width: ${W + 2 * OX}px; height: ${EDGE}px; }
#stills .st-ring { position: absolute; left: 0; top: ${(H - W) / 2}px; width: ${W}px; height: ${W}px; pointer-events: none; will-change: transform; }
#stills .st-cam { position: absolute; inset: 0; transform-origin: 50% 50%; will-change: transform; }
#stills .st-par { position: absolute; left: ${-OX}px; top: ${-OY}px; width: ${W + 2 * OX}px; height: ${H + 2 * OY}px; will-change: transform; }
#stills .st-fx { position: absolute; inset: 0; will-change: transform, opacity; }
#stills .st-par img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; will-change: transform; pointer-events: none; -webkit-user-drag: none; }
#stills .st-par img.st-pic { object-fit: cover; }
#stills .st-par img.st-box { inset: auto; }
#stills .st-col.st-down { gap: 12px; }
#stills .st-b.st-tl::before, #stills .st-b.st-tr::before { content: ""; position: absolute; top: 24px; width: 30px; height: 30px; background: #fffaf0; border: 4px solid #2a1d17; transform: rotate(45deg); }
#stills .st-b.st-tl::before { left: -19px; border-right: 0; border-top: 0; }
#stills .st-b.st-tr::before { right: -19px; border-left: 0; border-bottom: 0; }
#stills .st-b.st-tu::before { content: ""; position: absolute; top: -19px; left: var(--tail, 44px); width: 30px; height: 30px; background: #fffaf0; border: 4px solid #2a1d17; border-right: 0; border-bottom: 0; transform: rotate(45deg); }
#stills .st-load { position: absolute; left: 50%; top: 50%; width: 46px; height: 12px; margin: -6px 0 0 -23px; display: flex; justify-content: space-between; opacity: 0; pointer-events: none; transition: opacity .3s; }
#stills .st-load.on { opacity: 1; }
#stills .st-load i { width: 10px; height: 10px; border-radius: 50%; background: #ffd766; animation: st-dot 1s ease-in-out infinite alternate; }
#stills .st-load i:nth-child(2) { animation-delay: .2s; } #stills .st-load i:nth-child(3) { animation-delay: .4s; }
@keyframes st-dot { from { opacity: .25; } to { opacity: 1; } }
#stills.calm .st-load i { animation: none; opacity: .8; }
#stills .st-drift { position: absolute; inset: 0; pointer-events: none; }
#stills .st-drift i { position: absolute; left: 0; top: 0; border-radius: 50%; will-change: transform, opacity; }
#stills .st-words { position: absolute; inset: 0; pointer-events: none; }
#stills .st-col { position: absolute; display: flex; flex-direction: column; gap: 14px; width: max-content; max-width: 640px; }
#stills .st-col.st-r { align-items: flex-start; }
#stills .st-col.st-l { align-items: flex-end; }
#stills .st-b { position: relative; box-sizing: border-box; max-width: 640px; padding: 18px 28px 20px; border-radius: 34px; background: #fffaf0;
  color: #2a1d17; border: 4px solid #2a1d17; font-size: 38px; line-height: 1.22; font-weight: 600; text-transform: none; letter-spacing: 0; text-align: left; will-change: transform, opacity; }
#stills .st-b .who { display: block; font-size: 24px; letter-spacing: .06em; text-transform: uppercase; color: #9a5b23; font-weight: 700; margin-bottom: 2px; }
#stills .st-b.tail::after { content: ""; position: absolute; bottom: -30px; width: 34px; height: 34px; background: #fffaf0; border: 4px solid #2a1d17;
  border-top: 0; border-left: 0; }
#stills .st-col.st-r .st-b.tail::after { left: 26px; transform: skewY(40deg) rotate(28deg); transform-origin: 0 0; }
#stills .st-col.st-l .st-b.tail::after { right: 26px; transform: skewY(-40deg) rotate(62deg); transform-origin: 100% 0; }
#stills .st-note { position: absolute; color: #3a2a6e; font: italic 600 46px/1.3 "Bradley Hand", "Segoe Print", "Comic Sans MS", "Chalkboard SE", cursive; }
#stills .st-note .ln { position: relative; display: block; overflow: hidden; white-space: nowrap; }
#stills .st-note .cv { position: absolute; inset: -2px -8px; background: #f7f1e3; will-change: transform; }
#stills .st-cap { position: absolute; left: 50%; bottom: max(10px, env(safe-area-inset-bottom)); transform: translateX(-50%); box-sizing: border-box;
  max-width: min(92vw, 760px); padding: 8px 18px 9px; border-radius: 14px; background: rgba(18, 14, 20, .82); border: 2px solid rgba(255, 233, 180, .35);
  font-size: clamp(15px, 2.3vw, 22px); line-height: 1.3; text-align: center; font-style: italic; color: #fff2d0; pointer-events: none; will-change: opacity; }
#stills .st-cap:empty { display: none; }
#stills .st-skip { position: absolute; top: max(8px, env(safe-area-inset-top)); right: max(8px, env(safe-area-inset-right)); min-width: 76px; min-height: 46px;
  padding: 0 18px; border-radius: 999px; border: 2px solid rgba(255, 240, 200, .6); background: rgba(18, 14, 20, .6); color: #fff2d0;
  font: 700 17px/1 inherit; font-family: inherit; cursor: pointer; touch-action: manipulation; }
#stills .st-skip:focus-visible { outline: 3px solid #ffd766; outline-offset: 2px; }
#stills .st-hint { position: absolute; right: max(14px, env(safe-area-inset-right)); bottom: max(12px, env(safe-area-inset-bottom)); width: 34px; height: 34px;
  border-radius: 50%; background: rgba(18, 14, 20, .6); border: 2px solid rgba(255, 240, 200, .55); display: grid; place-items: center; opacity: 0;
  pointer-events: none; will-change: opacity; }
#stills .st-hint svg { width: 16px; height: 16px; }
#stills .st-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
#stills .st-pips { position: absolute; left: max(12px, env(safe-area-inset-left)); top: max(14px, env(safe-area-inset-top)); display: flex; gap: 5px; pointer-events: none; }
#stills .st-pips i { width: 7px; height: 7px; border-radius: 50%; background: rgba(255, 240, 200, .28); }
#stills .st-pips i.on { background: #ffd766; }
`;

let cssDone = false;
function injectCSS() {
  if (cssDone) return;
  cssDone = true;
  const st = document.createElement('style'); st.id = 'stills-css'; st.textContent = STILLS_CSS;
  document.head.appendChild(st);
}

// one data: URL per distinct layer drawing, made once
const urls = new Map();
function urlOf(svg) {
  let u = urls.get(svg);
  if (!u) { u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); urls.set(svg, u); }
  return u;
}

const calmNow = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const camT = ([x, y, s]) => `translate(${x}px, ${y}px) scale(${s})`;

// loose specks over a painted picture: snow drifting down with a sway, or dust turning slowly in a beam of light.
// Each speck is its own small element with its own path, speed and size (no repeating tile), moved only by
// transform and opacity. A layer: { drift: 'snow' | 'dust', n, box: [x, y, w, h] } in layer units (0..1760, 0..880).
function specks(box, L) {
  const [bx, by, bw, bh] = L.box || [0, 0, W + 2 * OX, H + 2 * OY];
  const dust = L.drift === 'dust', out = [];
  for (let i = 0; i < (L.n || (dust ? 26 : 46)); i++) {
    const d = document.createElement('i');
    const r = dust ? 1.5 + Math.random() * Math.random() * 4 : 2 + Math.random() * Math.random() * 6;
    const col = dust ? '255,240,196' : '255,255,255';
    d.style.width = d.style.height = (r * 2).toFixed(1) + 'px';
    d.style.background = `radial-gradient(circle, rgba(${col},1) 0%, rgba(${col},.85) 35%, rgba(${col},0) 70%)`;
    box.appendChild(d);
    out.push({ d, r, x: bx + Math.random() * bw, y: by + Math.random() * bh, bx, by, bw, bh });
  }
  return out;
}
function driftAll(L, dots) {
  const dust = L.drift === 'dust', A = [];
  for (const s of dots) {
    if (dust) {   // wander a few points near home, fading in and out, never in step with the others
      const k = [];
      for (let j = 0; j < 5; j++) {
        const x = s.x + (Math.random() - 0.5) * 140, y = s.y + (Math.random() - 0.5) * 110;
        k.push({ transform: `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`, opacity: j === 0 || j === 4 ? 0 : 0.25 + Math.random() * 0.55 });
      }
      A.push(s.d.animate(k, { duration: 9000 + Math.random() * 9000, delay: -Math.random() * 9000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }));
    } else {      // fall through the whole frame with a lazy side-to-side sway; small flakes fall slower
      const fall = s.bh + 80, sway = 20 + Math.random() * 40, x = s.x, k = [];
      for (let j = 0; j <= 6; j++) {
        const t = j / 6;
        k.push({ transform: `translate(${(x + Math.sin(t * Math.PI * 2 + s.r) * sway - t * 40).toFixed(0)}px, ${(s.by - 40 + t * fall).toFixed(0)}px)`, opacity: j === 0 || j === 6 ? 0 : 0.55 + s.r / 14 });
      }
      const dur = (16000 - s.r * 1100) * (0.8 + Math.random() * 0.4);
      A.push(s.d.animate(k, { duration: dur, delay: -Math.random() * dur, iterations: Infinity, easing: 'linear' }));
    }
  }
  return A;
}

// the idle motions (never under reduced motion): keyframes and timing for each
const IDLE = {
  breathe: { k: [{ transform: 'scale(1, 1)' }, { transform: 'scale(1.008, 1.018)' }], o: { duration: 1900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  sway: { k: [{ transform: 'rotate(-1.1deg)' }, { transform: 'rotate(1.1deg)' }], o: { duration: 2300, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  bob: { k: [{ transform: 'translateY(-5px)' }, { transform: 'translateY(5px)' }], o: { duration: 2600, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  shimmer: { k: [{ transform: 'translateX(-14px)' }, { transform: 'translateX(14px)' }], o: { duration: 3200, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  snow: { k: [{ transform: 'translateY(-60px)' }, { transform: 'translateY(60px)' }], o: { duration: 5200, iterations: Infinity, easing: 'linear' } },
  motes: { k: [{ transform: 'translate(-10px, 8px)' }, { transform: 'translate(10px, -10px)' }], o: { duration: 4200, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  glint: { k: [{ opacity: 0.15 }, { opacity: 1 }], o: { duration: 1300, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  tremble: { k: [{ transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }], o: { duration: 150, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  tap: { k: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-5deg)' }], o: { duration: 380, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  pulse: { k: [{ opacity: 0.55 }, { opacity: 1 }], o: { duration: 1500, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  rock: { k: [{ transform: 'rotate(-0.5deg)' }, { transform: 'rotate(0.6deg)' }], o: { duration: 2600, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' } },
  fall: { k: [{ transform: 'translateY(0px)' }, { transform: 'translateY(440px)' }], o: { duration: 15000, iterations: Infinity, easing: 'linear' } },
  rise: { k: [{ transform: 'translateY(70px)' }, { transform: 'translateY(-70px)' }], o: { duration: 3400, iterations: Infinity, easing: 'linear' } },
};

// how a panel comes in over the last one (normal motion), with transforms and opacity only (nothing repainted per frame):
//   brush: the new picture's window slides in from the left while the picture inside slides the other way (so it holds
//          still), a ragged ink edge on the window's leading side; down: the same, from the top
//   iris:  a dark ring closes on the old picture, then opens on the new one (the ring is an image, scaled)
//   page:  the old page folds away over the new one, hinged on the left; fade: a cross-fade
// Each returns the animations it started, the one that ends last last.
const INKC = '#2a1d17';
const edgeH = (() => {   // a tall brush stroke for the sideways wipe: straight behind, ragged in front, a few drops ahead
  const h = H + 2 * OY;
  let d = 'M0 0';
  for (let i = 0; i <= 22; i++) d += `L${40 + ((i * 53) % 37)} ${((i / 22) * h).toFixed(0)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${EDGE} ${h}" width="${EDGE}" height="${h}" preserveAspectRatio="none"><path d="${d}L0 ${h}Z" fill="${INKC}"/><g fill="${INKC}"><circle cx="96" cy="140" r="8"/><circle cx="108" cy="420" r="5"/><circle cx="92" cy="690" r="9"/><circle cx="112" cy="560" r="4"/></g></svg>`;
})();
const edgeV = (() => {   // the same, lying down, for the wipe down
  const w = W + 2 * OX;
  let d = 'M0 0';
  for (let i = 0; i <= 40; i++) d += `L${((i / 40) * w).toFixed(0)} ${40 + ((i * 53) % 37)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${EDGE}" width="${w}" height="${EDGE}" preserveAspectRatio="none"><path d="${d}L${w} 0Z" fill="${INKC}"/><g fill="${INKC}"><circle cx="300" cy="96" r="8"/><circle cx="900" cy="104" r="6"/><circle cx="1400" cy="94" r="9"/></g></svg>`;
})();
const RING = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}"><path fill-rule="evenodd" fill="#120e14" d="M0 0H${W}V${W}H0Z M${W / 2 - 60} ${W / 2}a60 60 0 1 0 120 0a60 60 0 1 0 -120 0Z"/><circle cx="${W / 2}" cy="${W / 2}" r="60" fill="none" stroke="${INKC}" stroke-width="6"/></svg>`;
const RING_OPEN = 16;   // the ring's scale once its hole is wider than the stage's diagonal
function wipeIn(kind, pp, old) {
  const A = [], el = pp.el;
  const ease = 'cubic-bezier(.45,.05,.3,1)';
  if (kind === 'brush' || kind === 'down') {
    const h = kind === 'brush', d = (h ? W : H) + EDGE;
    const edge = document.createElement('img'); edge.className = 'st-edge ' + (h ? 'h' : 'v'); edge.alt = ''; edge.src = urlOf(h ? edgeH : edgeV);
    el.appendChild(edge);
    const T = (v) => (h ? `translateX(${v}px)` : `translateY(${v}px)`);
    const o = { duration: h ? 820 : 760, easing: ease };
    A.push(pp.inner.animate([{ transform: T(d) }, { transform: T(0) }], o));
    A.push(el.animate([{ transform: T(-d) }, { transform: T(0) }], o));
    A[A.length - 1].finished.then(() => edge.remove(), () => edge.remove());
  } else if (kind === 'iris') {
    const ring = (on, from, to, o) => { const r = document.createElement('img'); r.className = 'st-ring'; r.alt = ''; r.src = urlOf(RING); on.appendChild(r); const a = r.animate([{ transform: `scale(${from})` }, { transform: `scale(${to})` }], o); a.finished.then(() => r.remove(), () => r.remove()); return a; };
    if (old) A.push(ring(old, RING_OPEN, 1, { duration: 420, easing: 'ease-in', fill: 'forwards' }));
    A.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: 420, fill: 'backwards' }));
    A.push(ring(el, 1, RING_OPEN, { duration: 620, delay: 420, easing: 'ease-out', fill: 'backwards' }));
  } else if (kind === 'page' && old) {   // the old page turns away over the new one, hinged on the left
    old.style.zIndex = 2; old.style.transformOrigin = '0% 50%';
    A.push(old.animate([{ transform: 'scaleX(1) skewY(0deg)' }, { transform: 'scaleX(.55) skewY(-5deg)', offset: 0.55 }, { transform: 'scaleX(0) skewY(-9deg)' }], { duration: 760, easing: 'cubic-bezier(.5,0,.75,.6)', fill: 'forwards' }));   // (flat: a 3D turn costs a phone more)
  } else if (kind !== 'cut') A.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 620, easing: 'ease-out' }));
  return A;
}

// fetch every picture of a scene (not decoded: the player decodes a few panels ahead), so a slow connection has them
// coming before they're needed. Kept here so they aren't dropped.
const warmed = new Map();
function warm(list) {
  for (const P of list) for (const L of P.layers || []) if (L.src && !warmed.has(L.src)) { const im = new Image(); im.decoding = 'async'; im.src = L.src; warmed.set(L.src, im); }
}
// for the caller (part 3): while the title is idle, fetch a scene's pictures and decode its first panels, so the scene
// opens at once and smoothly. Resolves when those first panels are decoded.
export function preload(list, { decode = 2 } = {}) {
  warm(list);
  const first = list.slice(0, decode).flatMap((P) => (P.layers || []).filter((L) => L.src).map((L) => warmed.get(L.src)));
  return Promise.all(first.map((im) => (im.decode ? im.decode().catch(() => {}) : null)));
}

export function createStills({ root = document.body } = {}) {
  injectCSS();
  let box = null, stage = null, cap = null, sr = null, skipBtn = null, hint = null, pips = null, loadEl = null;
  let waiting = 0, loadT = 0;   // a panel we're waiting on (its pictures still on the way), and the loading mark's timer
  let panels = [], opts = {}, idx = -1, cur = null, calm = false;
  let byPointer = false, catcher = null;   // the tap that ends the scene: its click is caught (see release)
  let timers = [], pending = 0, wordsShown = false, lastTap = -1e9, granted = false, finishing = false, resolve = null, playing = false;
  let stageK = 1;   // the stage's scale on screen
  const prepped = new Map();   // panel index -> { el, imgs, ready }

  function build() {
    box = document.createElement('div');
    box.id = 'stills'; box.hidden = true; box.tabIndex = -1;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-roledescription', 'picture story');
    box.innerHTML = `<div class="st-stage"></div><div class="st-load" aria-hidden="true"><i></i><i></i><i></i></div><div class="st-pips" aria-hidden="true"></div><div class="st-cap" aria-hidden="true"></div>`
      + `<div class="st-hint" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M5 2.5L11 8l-6 5.5" fill="none" stroke="#fff2d0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`
      + `<button class="st-skip" type="button" hidden>Skip</button><div class="st-sr" aria-live="polite" aria-atomic="true"></div>`;
    stage = box.querySelector('.st-stage'); cap = box.querySelector('.st-cap'); sr = box.querySelector('.st-sr');
    skipBtn = box.querySelector('.st-skip'); hint = box.querySelector('.st-hint'); pips = box.querySelector('.st-pips'); loadEl = box.querySelector('.st-load');
    box.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.st-skip')) return;
      if (e.button > 0) return;
      e.preventDefault();
      byPointer = true; try { tap(); } finally { byPointer = false; }
    });
    skipBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    skipBtn.addEventListener('click', (e) => { e.stopPropagation(); skip(); });
    box.addEventListener('contextmenu', (e) => e.preventDefault());
    root.appendChild(box);
  }

  // the stage covers the screen held sideways (a little cropped top and bottom or at the sides; the art keeps its
  // story in the middle), and fits inside it when the screen is much taller than wide (upright, before turning)
  function fit() {
    if (!stage) return;
    const vw = box.clientWidth || innerWidth, vh = box.clientHeight || innerHeight, a = vw / vh;
    const k = a > 1.3 ? Math.max(vw / W, vh / H) : Math.min(vw / W, vh / H);
    stage.style.transform = `translate(-50%, -50%) scale(${k})`;
    stageK = k;
    if (cur) for (const col of cur.words.querySelectorAll('.st-col')) keepInView(col);
  }
  function onResize() { fit(); }

  function onKey(e) {
    if (!playing) return;
    const k = e.key;
    if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (opts.skippable) skip(); return; }
    if (k === ' ' || k === 'Spacebar' || k === 'Enter' || k === 'ArrowRight') {
      e.stopImmediatePropagation();
      if (e.target === skipBtn && k !== 'ArrowRight') return;   // the Skip button's own Enter / Space is a click on it
      e.preventDefault();
      if (!e.repeat) tap();
    }
  }

  // ---------- a panel's DOM, built (and its pictures decoded) ahead of time ----------
  function prep(i) {
    if (i < 0 || i >= panels.length) return null;
    let pp = prepped.get(i);
    if (pp) return pp;
    const P = panels[i];
    const el = document.createElement('div'); el.className = 'st-panel';
    const clip = document.createElement('div'); clip.className = 'st-clip'; el.appendChild(clip);
    const inner = document.createElement('div'); inner.className = 'st-in'; clip.appendChild(inner);
    const cam = document.createElement('div'); cam.className = 'st-cam'; inner.appendChild(cam);
    const imgs = [], layers = [];
    for (const L of P.layers) {
      const par = document.createElement('div'); par.className = 'st-par';
      const fxEl = document.createElement('div'); fxEl.className = 'st-fx';
      if (L.drift) {   // loose specks (snow, dust in the light), each one moving on its own
        const box = document.createElement('div'); box.className = 'st-drift'; box.setAttribute('aria-hidden', 'true');
        fxEl.appendChild(box); par.appendChild(fxEl); cam.appendChild(par);
        layers.push({ L, par, fxEl, img: null, box, dots: specks(box, L) });
        continue;
      }
      if (L.fxOrigin || L.origin) fxEl.style.transformOrigin = L.fxOrigin || L.origin;
      const img = new Image(); img.alt = ''; img.decoding = 'async'; img.draggable = false;
      if (L.src) { img.src = L.src; img.className = 'st-pic'; } else img.src = urlOf(L.svg);   // a painted picture, or an SVG layer
      if (L.box) { const [x, y, w, h] = L.box; img.classList.add('st-box'); Object.assign(img.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }
      if (L.origin) img.style.transformOrigin = L.origin;
      fxEl.appendChild(img); par.appendChild(fxEl); cam.appendChild(par);
      imgs.push(img); layers.push({ L, par, fxEl, img });
    }
    if (P.note) {   // a handwritten note, writing itself in line by line (inside the camera, so it moves with the paper)
      const n = document.createElement('div'); n.className = 'st-note';
      const [x, y, w] = P.note.at;
      n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.width = w + 'px';
      if (P.note.rot) n.style.transform = `rotate(${P.note.rot}deg)`;
      n.innerHTML = P.note.lines.map((t) => `<span class="ln">${esc(t)}<i class="cv"></i></span>`).join('');
      n.setAttribute('aria-hidden', 'true');
      cam.appendChild(n);
    }
    const words = document.createElement('div'); words.className = 'st-words'; cam.appendChild(words);   // in the camera: bubbles stay on their speakers
    pp = { el, inner, cam, layers, words, isReady: false };
    pp.ready = Promise.all(imgs.map((im) => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()))).then(() => { pp.isReady = true; });
    prepped.set(i, pp);
    return pp;
  }

  function clearTimers() { for (const t of timers) clearTimeout(t); timers = []; pending = 0; }

  function show(i, { fromSkip = false } = {}) {
    clearTimers();
    const P = panels[i], pp = prep(i), old = cur;
    idx = i; cur = pp; wordsShown = false;
    prepped.delete(i);
    stage.appendChild(pp.el);
    pp.el.style.zIndex = 1;
    const anims = pp.anims = [];
    // the wipe
    if (old) {
      const wipe = calm ? 'fade' : (P.wipe || 'fade');
      const A = calm ? [pp.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease-out' })] : wipeIn(wipe, pp, old.el);
      const gone = () => { old.el.remove(); for (const a of old.anims || []) a.cancel(); };
      if (A.length) Promise.all(A.map((a) => a.finished)).then(gone, gone); else gone();
      anims.push(...A);
    } else anims.push(pp.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 520 : 800, easing: 'ease-out' }));
    // the camera, the parallax, each layer's own business, idle motion (none of it under reduced motion)
    const ms = (P.cam && P.cam.ms) || 9000;
    for (const { L, par, fxEl, img, box, dots } of pp.layers) {
      if (L.drift) { if (calm) box.style.display = 'none'; else anims.push(...driftAll(L, dots)); continue; }
      if (calm) {
        if (L.act) { const k = L.act.k, end = k[k.length - 1]; if (end.transform) img.style.transform = end.transform; }
        if (L.fx) {   // where the layer's action ends up, shown still; faded in if it was to appear
          const k = L.fx.k, end = k[k.length - 1], endOp = end.opacity !== undefined ? end.opacity : 1;
          if (end.transform) fxEl.style.transform = end.transform;
          if (endOp < 1) fxEl.style.opacity = endOp;
          else if (k[0].opacity !== undefined && k[0].opacity < 1) anims.push(fxEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: Math.min(L.fx.o.delay || 0, 900), fill: 'backwards', easing: 'ease-out' }));
        }
        continue;
      }
      if (P.par && L.p) anims.push(par.animate([{ transform: 'translate(0px, 0px)' }, { transform: `translate(${P.par[0] * L.p}px, ${P.par[1] * L.p}px)` }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' }));
      if (L.fx) anims.push(fxEl.animate(L.fx.k, { fill: 'both', easing: 'cubic-bezier(.3,.7,.3,1)', ...L.fx.o }));
      else if (L.fxIdle && IDLE[L.fxIdle]) anims.push(fxEl.animate(IDLE[L.fxIdle].k, IDLE[L.fxIdle].o));
      if (L.act) anims.push(img.animate(L.act.k, { fill: 'both', easing: 'ease-in-out', ...L.act.o }));
      else if (L.idle && IDLE[L.idle]) anims.push(img.animate(IDLE[L.idle].k, IDLE[L.idle].o));
    }
    if (!calm && P.cam) anims.push(pp.cam.animate([{ transform: camT(P.cam.from) }, { transform: camT(P.cam.to) }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' }));
    else if (P.cam && calm) pp.cam.style.transform = camT(P.cam.from);
    // the words, one at a time
    cap.textContent = ''; pp.words.textContent = '';
    hintOff();
    const W8 = P.words || [];
    sr.textContent = [P.label || '', ...W8.map((w) => (w.cap ? w.cap : `${w.who}: ${w.say}`)), P.note ? 'The note says: ' + P.note.lines.join(' ') : ''].filter(Boolean).join(' ');
    const first = (P.wordsAt != null ? P.wordsAt : WORD_FIRST) + (old && !calm ? 300 : 0);
    let t = first;
    pending = W8.length;
    W8.forEach((w, k) => {
      timers.push(setTimeout(() => { pending--; addWord(w, k); if (pending <= 0) settle(); }, calm ? Math.min(t, 700 + k * 500) : t));
      t += w.gap || WORD_GAP;
    });
    // the note's lines write themselves in
    if (P.note) writeNote(pp, P, first);
    if (!W8.length) timers.push(setTimeout(settle, calm ? 900 : (P.hold || (P.note ? P.note.lines.length * 900 + first : Math.max(first, 900)))));
    for (const el of pips.children) el.classList.toggle('on', +el.dataset.i <= i);
    // the grant: the moment its panel shows (once per play)
    if (P.grant && !granted) { granted = true; try { opts.onGrant?.(i); } catch (e) { console.error(e); } }
    if (opts.onCue && P.cue) { try { opts.onCue(P.cue, i); } catch (_) { /* sound is never worth a crash */ } }
    // decode the next two panels' pictures while this one plays
    prep(i + 1); prep(i + 2);
    if (fromSkip) timers.push(setTimeout(() => end(), calm ? 2200 : 2600));
  }

  function writeNote(pp, P, t0) {
    const lines = pp.el.querySelectorAll('.st-note .ln .cv');
    lines.forEach((cv, k) => {
      if (calm) { cv.style.display = 'none'; return; }
      const a = cv.animate([{ transform: 'translateX(0%)' }, { transform: 'translateX(102%)' }], { duration: 850, delay: t0 + k * 900, easing: 'linear', fill: 'both' });
      pp.anims.push(a); pp.noteAnims = (pp.noteAnims || []).concat(a);
    });
    if (calm) { const n = pp.el.querySelector('.st-note'); pp.anims.push(n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 300, fill: 'backwards' })); }
  }

  function addWord(w, k) {
    if (!cur) return;
    if (w.cap) {
      cap.textContent = w.cap;
      cur.anims.push(cap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' }));
      return;
    }
    // speech: bubbles from one speaker stack in a column on (or beside) the speaker, one popping in at a time
    const words = cur.words, key = w.who + '@' + w.at.join(','), down = w.dir === 'down', l = w.side === 'l';
    let col = words.querySelector(`.st-col[data-k="${CSS.escape(key)}"]`);
    if (!col) {
      col = document.createElement('div'); col.className = 'st-col ' + (l ? 'st-l' : 'st-r') + (down ? ' st-down' : ''); col.dataset.k = key;
      if (down && w.tail === 'up') {   // hung below the speaker: a tail on the top bubble's upper edge points up at w.at
        col.style.top = (w.at[1] + 24) + 'px'; col.style.left = (w.at[0] - (w.tailAt || 44) - 15) + 'px';
      } else if (down) {   // hung beside the speaker: the top bubble's side tail points at w.at
        col.style.top = (w.at[1] - 42) + 'px';
        if (l) col.style.right = (W - w.at[0] + 30) + 'px'; else col.style.left = (w.at[0] + 30) + 'px';
      } else {      // standing on the speaker: the newest bubble's tail points down at w.at
        col.style.bottom = (H - w.at[1]) + 'px';
        if (l) col.style.right = (W - w.at[0]) + 'px'; else col.style.left = w.at[0] + 'px';
      }
      if (w.max) { col.style.maxWidth = w.max + 'px'; col.dataset.max = w.max; }
      col.style.transformOrigin = (l ? 'right ' : 'left ') + (down ? 'top' : 'bottom');
      words.appendChild(col);
    }
    if (!down) for (const x of col.children) x.classList.remove('tail');
    const b = document.createElement('div');
    b.className = 'st-b' + (down ? (col.children.length ? '' : (w.tail === 'up' ? ' st-tu' : l ? ' st-tr' : ' st-tl')) : ' tail');
    if (w.tail === 'up' && w.tailAt) b.style.setProperty('--tail', w.tailAt + 'px');
    b.innerHTML = (col.children.length ? '' : `<span class="who">${esc(w.who)}</span>`) + esc(w.say);
    if (w.max) b.style.maxWidth = w.max + 'px';
    col.appendChild(b);
    b.style.transformOrigin = down ? (l ? '100% 0%' : '0% 0%') : (l ? '90% 100%' : '10% 100%');
    keepInView(col);
    cur.anims.push(calm
      ? b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' })
      : b.animate([{ transform: 'scale(.55)', opacity: 0 }, { transform: 'scale(1.07)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'ease-out' }));
  }

  // a column of bubbles stays whole and on screen wherever the camera is in its move: measured in stage units against
  // the camera's start and end poses (the bubbles ride inside the camera), it slides up or down and sideways to fit; if
  // it is taller than the screen it shrinks (to 60% at most), and only past that does its oldest bubble go (the
  // speaker's name moving to the new top one). Run again for every column when the screen changes size.
  function keepInView(col) {
    const P = panels[idx];
    if (!P) return;
    const vw = box.clientWidth || innerWidth, vh = box.clientHeight || innerHeight, k = stageK, m = 10;
    const poses = !P.cam ? [[0, 0, 1]] : calm ? [P.cam.from] : [P.cam.to, P.cam.from];
    const sx = (x, [tx, , sc]) => vw / 2 + ((x - W / 2) * sc + tx) * k;
    const sy = (y, [, ty, sc]) => vh / 2 + ((y - H / 2) * sc + ty) * k;
    const l = col.classList.contains('st-l'), down = col.classList.contains('st-down');
    const fitIn = (lo, hi, list) => {   // the shift meeting every pose's [lo, hi] if one exists, else the first pose's
      let [a, b] = list[0];
      for (const [c, d] of list.slice(1)) if (Math.max(a, c) <= Math.min(b, d)) { a = Math.max(a, c); b = Math.min(b, d); }
      return a > b ? (a + b) / 2 : Math.min(Math.max(0, a), b);
    };
    // a column asked to be wider than the screen (max) narrows to it, its words wrapping
    if (col.dataset.max) { const lim = Math.min(+col.dataset.max, Math.floor(Math.min(...poses.map((ps) => (vw - 2 * m) / (ps[2] * k))))); col.style.maxWidth = lim + 'px'; for (const b of col.children) b.style.maxWidth = lim + 'px'; }
    for (;;) {
      const L0 = col.offsetLeft, T0 = col.offsetTop, w0 = col.offsetWidth, h0 = col.offsetHeight;
      const room = Math.min(...poses.map((ps) => (vh - 2 * m) / (ps[2] * k)));
      // a column standing on its speaker shrinks to fit the room above the speaker before it would slide down over them
      const above = down ? Infinity : Math.min(...poses.map((ps) => (sy(T0 + h0, ps) - m) / (ps[2] * k)));
      let sc = Math.min(1, room / h0, Math.max(0.6, above / h0));
      if (sc < 0.6 && col.children.length > 1) {   // last resort: the oldest bubble goes, its name to the next one
        const first = col.firstElementChild, who = first.querySelector('.who'), nx = first.nextElementSibling;
        if (who && nx && !nx.querySelector('.who')) nx.insertBefore(who, nx.firstChild);
        if (first.className.match(/st-t[lru]/)) nx.className += first.className.match(/ st-t[lru]/)[0];
        first.remove(); continue;
      }
      sc = Math.max(sc, 0.6);
      const w = w0 * sc, h = h0 * sc;
      // the box after scaling about its origin corner (left/right, top/bottom)
      const q = { l: l ? L0 + w0 - w : L0, r: l ? L0 + w0 : L0 + w, t: down ? T0 : T0 + h0 - h, b: down ? T0 + h : T0 + h0 };
      const dy = fitIn(0, 0, poses.map((ps) => [(m - sy(q.t, ps)) / (ps[2] * k), (vh - m - sy(q.b, ps)) / (ps[2] * k)]));
      const dx = fitIn(0, 0, poses.map((ps) => [(m - sx(q.l, ps)) / (ps[2] * k), (vw - m - sx(q.r, ps)) / (ps[2] * k)]));
      const t = [];
      if (dx || dy) t.push(`translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`);
      if (sc < 1) t.push(`scale(${sc.toFixed(3)})`);
      col.style.transform = t.join(' ');
      return;
    }
  }

  // every word is out: a little arrow says "tap"
  function settle() {
    wordsShown = true;
    hint.getAnimations().forEach((a) => a.cancel());
    if (calm) hint.style.opacity = 1;
    else { hint.style.opacity = ''; hint.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', delay: 300, fill: 'backwards' }); }
  }
  function hintOff() { hint.getAnimations().forEach((a) => a.cancel()); hint.style.opacity = 0; }

  // a tap while the words are still coming finishes the panel (every word out, the note written, its action done)
  function finishPanel() {
    const P = panels[idx], W8 = P.words || [];
    const shown = (cap.textContent ? 1 : 0) + cur.words.querySelectorAll('.st-b').length;
    clearTimers();
    W8.forEach((w, k) => { if (k >= shown) addWord(w, k); });
    for (const a of cur.noteAnims || []) a.finish();
    for (const a of cur.anims) { const t = a.effect && a.effect.getTiming(); if (t && t.iterations !== Infinity && a.playState === 'running' && !(t.duration >= 4000)) a.finish(); }
    settle();
  }

  function tap() {
    if (!playing || finishing || waiting) return;
    const now = performance.now();
    if (now - lastTap < TAP_GAP) return;
    lastTap = now;
    if (!wordsShown) { finishPanel(); return; }
    next();
  }

  function next() {
    if (idx + 1 >= panels.length) { end(); return; }
    whenReady(idx + 1, () => show(idx + 1));
  }

  // show a panel only once its pictures are in (a slow connection never turns the page onto a blank): until then a
  // small loading mark, and taps wait (one advance at a time)
  function whenReady(i, go, opt) {
    const pp = prep(i);
    if (!pp || pp.isReady) { go(); return; }
    const token = ++waiting;
    clearTimeout(loadT); loadT = setTimeout(() => { if (waiting === token && loadEl) loadEl.classList.add('on'); }, 250);
    pp.ready.then(() => {
      if (waiting !== token || !playing) return;
      waiting = 0; clearTimeout(loadT); loadEl && loadEl.classList.remove('on');
      go();
    });
  }

  function skip() {
    if (!playing || !opts.skippable || finishing) return;
    const g = panels.findIndex((p) => p.grant);
    skipBtn.hidden = true;
    if (g >= 0 && !granted) { finishing = true; waiting = 0; whenReady(g, () => show(g, { fromSkip: true })); }
    else end();
  }

  // the scene is over. The overlay goes, unless a tap ended it: then it stays a moment, see-through and empty, so the
  // click that follows that tap lands on it and not on whatever is underneath (a title button, the game's HUD)
  function teardown() {
    clearTimers();
    waiting = 0; clearTimeout(loadT);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', onResize);
    for (const el of stage.querySelectorAll('.st-panel')) { for (const a of el.getAnimations({ subtree: true })) a.cancel(); el.remove(); }
    hintOff();
    prepped.clear();
    cur = null; idx = -1; playing = false; finishing = false;
    if (byPointer) release(); else drop();
  }
  // take the overlay out of the page (a new play builds a fresh one)
  function drop() {
    if (catcher) { catcher.off(); catcher = null; }
    if (box) { box.remove(); box = stage = cap = sr = skipBtn = hint = pips = null; }
  }
  function release() {
    const el = box;
    el.classList.add('st-gone'); el.setAttribute('aria-hidden', 'true'); el.blur();
    let t = 0;
    const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); done(); };
    const soon = () => { clearTimeout(t); t = setTimeout(done, 450); };
    const done = () => { if (catcher === c) drop(); };
    const c = { off() { clearTimeout(t); window.removeEventListener('click', eat, true); window.removeEventListener('pointerup', soon, true); window.removeEventListener('pointercancel', soon, true); } };
    catcher = c;
    window.addEventListener('click', eat, true);
    window.addEventListener('pointerup', soon, true);
    window.addEventListener('pointercancel', soon, true);
    t = setTimeout(done, 2500);   // a long press that never makes a click
  }

  function end() {
    if (!playing) return;
    teardown();
    try { opts.onDone?.(); } catch (e) { console.error(e); }
    const r = resolve; resolve = null; r && r({ done: true, granted });
  }

  const api = {
    get playing() { return playing; },
    get index() { return idx; },
    // play a list of panels. Resolves { done: true } at the end, or { stopped: true } if stop() took it down first.
    play(list, o = {}) {
      if (playing) api.stop();
      drop();
      build();
      panels = list; opts = o; granted = false; finishing = false; idx = -1; cur = null;
      calm = o.reducedMotion != null ? !!o.reducedMotion : calmNow();
      box.classList.toggle('calm', calm);
      skipBtn.hidden = !o.skippable;
      pips.innerHTML = list.map((_, i) => `<i data-i="${i}"></i>`).join('');
      box.setAttribute('aria-label', o.label || 'Picture story');
      box.hidden = false; playing = true; lastTap = -1e9; stageK = 1;
      fit();
      window.addEventListener('keydown', onKey, true);
      window.addEventListener('resize', onResize);
      try { box.focus({ preventScroll: true }); } catch (_) { /* old browsers */ }
      const p = new Promise((r) => { resolve = r; });
      warm(list);   // every picture starts on its way now; the first three panels are built and decoded
      prep(1); prep(2);
      whenReady(0, () => { if (playing && idx < 0) show(0); });
      return p;
    },
    stop() {
      if (!playing) return;
      teardown();
      const r = resolve; resolve = null; r && r({ stopped: true, granted });
    },
    tap, skip,
    // take the overlay out of the page now (stops a play first, silently)
    destroy() { api.stop(); drop(); },
  };
  return api;
}

// ---------- the dev entry (?stills=blubber, &skip=1 to allow Skip): plays a scene over the title, stores nothing ----------
// It stands still the game's drawing while it plays (as the journal does), the way the real opening will.
export async function devPlay(name, { skippable = false } = {}) {
  const SCENES = { blubber: async () => (await import('./blubberbay.js')).BLUBBER_BAY };
  const get = SCENES[name];
  if (!get) { console.warn('stills: no scene called', name); return null; }
  const panels = await get();
  await preload(panels, { decode: 3 }).catch(() => {});   // (as the real opening does behind the title: the first panels' pictures are decoded before panel 1 shows, not during it)
  const G = window.__dive && window.__dive.G;
  const log = window.__stills = { grants: [], done: 0, playing: true };
  if (G) G.journal = true;
  if (window.__stillsPlayer) window.__stillsPlayer.destroy();   // one overlay on the page at a time
  const s = window.__stillsPlayer = createStills();
  const r = await s.play(panels, { skippable, onGrant: (i) => log.grants.push(i), onDone: () => { log.done++; } });
  log.playing = false;
  if (G && window.__stillsPlayer === s) { G.journal = false; G.redraw = true; }   // (not if a newer play took over)
  return r;
}
