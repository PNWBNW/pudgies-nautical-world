// Chapter two's story on the Rime Coast (team STORY): Old Brinewick's tale of the Shardbearer as the opening card, the '?'
// button that reads it again (with the clues found and, after wrong tries at the clam, Brinewick's nudges), the three hidden
// clue carvings, the crowned berg's "this is the place" moment, the pups' chirps and the first meeting, the satchel (four
// pips by the air bar, a Satchel page in the journal, a card for each object won), and the chapter's steps.
// Nothing here moves the pups or opens the clam: those are js/pups.js and js/clam.js. All progress goes through ch2 (ch2state.js).
//
// Where things are (js/rime.js `landmarks`): the crowned berg is east of the middle of the map (x about 49), hanging over
// the west side of the sinkhole, the deepest black on the coast (100 m); the pups play round it. The sun goes down in the
// west (-x; rime.js's sun light leans that way), so the three carvings are true of the crowned berg alone:
//   floe  (-152, 9 m, -78)  a carving on the top of a sunken floe in the west flats: "The crown never sits where the sun goes down."
//         (rules out the three big bergs over the west trench, x -150, -104, -56)
//   wall  (58, 12 m, 189)   a lantern frozen in the north ice wall (read from 5 m out, inside the cold current's line): "It drifts over the deepest black."
//         (rules out the two northern bergs, x 46 and 176, which float over the flat plateau)
//   stone (150, 22 m, 95)   scratches on the south face of a standing stone on the north plateau: "Listen for the pups." (chirps carry about 45 m from the pups)
// Each fades in within about 16 m (no marker, no distance) and is collected by swimming within about 5 m. All three are
// within a snorkel's breath of the surface (9 to 22 m, open water above).
import * as THREE from '../vendor/three.module.min.js';
import { OBJECTS, OBJECT_INFO } from './ch2state.js';
import { treasureInline } from './treasures.js';
import { compassTraded, keptExtras, keptItem, keyLine } from './satchel.js';   // ch3: the satchel shared by every map (the trade, chapter three's keepsakes)

export const SUNSET = new THREE.Vector3(-1, 0, 0);   // where the sun goes down on the Rime Coast: the west

export const CLUES = [
  { id: 'floe', short: 'The sunken floe', where: 'A carving on a sunken floe', line: 'The crown never sits where the sun goes down.' },
  { id: 'wall', short: 'The frozen lantern', where: 'A lantern frozen in the ice wall', line: 'It drifts over the deepest black.' },
  { id: 'stone', short: 'The scratched stone', where: 'Scratches on a sea-floor stone', line: 'Listen for the pups.' },
];

// Brinewick's story (docs/CHAPTER2.md section 0). `obj`: the line tells of that object (gold after four wrong tries).
const OPENER = 'Old Brinewick turns the shard over in a flipper and squints. "Shardbearer\'s hand, sure as tide. It\'s a story. Listen."';
const LINES = [
  { t: 'The night the fog ate the world, I was far from the Berg with no stars to steer by.' },
  { t: 'I asked the one with a single trembling finger, who only ever points one way, and it showed me where home must be.', obj: 'compass' },
  { t: 'The swim was long and cold, so I held tight to the old giant\'s smile, the one the waves are carved into, and it kept my courage up.', obj: 'tooth' },
  { t: 'When I was close enough to hear the ice creak, I put my beak to the curl that remembers the sea and blew until the whole Berg woke.', obj: 'horn' },
  { t: 'And they hung out the glass that holds a sun, and I followed its light to the door.', obj: 'lens' },
];
const TAIL = 'Past the warm water, where the ice runs to the edge of the world, I left what I could not carry with the pups who never stop playing. Find the crowned ice. Tell my story under it, and the old shell will give you my key.';
const COAST = '"The Rime Coast," says Brinewick. "Cold enough to crack a beak. The scuba suit makes it easier, but a brave snorkeller can do the whole thing. Mind the pups. They never give anything back without a game."';
export const NUDGE = 'Tell it the way the Shardbearer lived it, start to finish.';

// what the satchel says of each (echoing its line of the story, never its place in it)
export const OBJECT_TEXT = {
  compass: 'A brass compass. Its needle trembles, but it only ever points one way.',
  tooth: 'A whale\'s tooth, carved all over with rolling waves. Some old sailor spent a whole winter carving it.',
  horn: 'A shell horn, curled tight. Hold it to your ear and it still remembers the sea. Blow it and the ice might wake up.',
  lens: 'A thick lantern lens. Even in the cold dark it glows, as if a little sun were caught inside the glass.',
};
const KEY_TEXT = 'The key is cold, heavy and old, with the Shardbearer\'s mark on the bow. It doesn\'t belong to anything under the sea.';
export const SYMBOL_NAME = { star: 'a star', wave: 'a wave', spiral: 'a spiral', sun: 'a sun' };
const TINT = { compass: '#e0a93c', tooth: '#f3e6c4', horn: '#ff9fbc', lens: '#8fe6ff' };

// ---------- art: small original SVGs (the satchel, the cards, the pips) ----------
export const SYMBOL_SVG = {
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.4l-5.4 2.9 1.1-6.1L3.2 9l6.1-.8z" fill="#ffd23f" stroke="#a86f00" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  wave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 14c2.5-4 5-4 7 0s4.5 4 6.5 0 4.5-4 6.5 0" fill="none" stroke="#5fc8ff" stroke-width="3" stroke-linecap="round"/><path d="M4 19c2-2 4-2 6 0s4 2 6 0" fill="none" stroke="#2b7be0" stroke-width="2.2" stroke-linecap="round"/></svg>',
  spiral: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12.2c0-1 1.4-1.3 2-.4.9 1.4-.5 3.2-2.2 3.1-2.4-.1-3.6-2.9-2.4-5 1.5-2.6 5.2-2.9 7.2-.8 2.4 2.5 1.6 6.7-1.3 8.3-3.4 1.8-7.8.2-9-3.4" fill="none" stroke="#ff7fb0" stroke-width="2.6" stroke-linecap="round"/></svg>',
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#ffb020" stroke-width="2.2" stroke-linecap="round"><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M4.8 19.2l2.1-2.1M17.1 6.9l2.1-2.1"/></g><circle cx="12" cy="12" r="5" fill="#ffd23f" stroke="#c98a00" stroke-width="1.5"/></svg>',
};
export const OBJECT_SVG = {   // the four treasures are js/treasures.js's drawings (a fresh copy each time, its ids its own)
  get compass() { return treasureInline('compass'); },
  get tooth() { return treasureInline('tooth'); },
  get horn() { return treasureInline('horn'); },
  get lens() { return treasureInline('lens'); },
  key: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="30" cy="34" r="17" fill="#c9a25a" stroke="#5d4214" stroke-width="4"/><circle cx="30" cy="34" r="8" fill="#2a4a6e" stroke="#5d4214" stroke-width="3"/><path d="M30 28l2.4 4.4h-4.8z" fill="#ffd766"/><path d="M42 46l34 34" stroke="#5d4214" stroke-width="12" stroke-linecap="round"/><path d="M42 46l34 34" stroke="#c9a25a" stroke-width="6" stroke-linecap="round"/><path d="M64 68l-8 8M72 76l-6 6" stroke="#5d4214" stroke-width="8" stroke-linecap="round"/><path d="M64 68l-8 8M72 76l-6 6" stroke="#c9a25a" stroke-width="3.5" stroke-linecap="round"/><path d="M19 26c3-4 7-6 11-6" fill="none" stroke="#fff3c4" stroke-width="3" stroke-linecap="round"/></svg>',
};
const UNKNOWN_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="34" fill="rgba(6,34,74,.12)" stroke="rgba(6,34,74,.35)" stroke-width="3" stroke-dasharray="7 6"/><text x="50" y="66" text-anchor="middle" font-size="42" font-weight="800" fill="rgba(6,34,74,.4)" font-family="system-ui, sans-serif">?</text></svg>';

const CSS = `
body.map-rime #quest.ch2 { display: flex; }
#story .ch2-p { display: block; margin: 0 0 5px; }
#story .ch2-p:last-child { margin-bottom: 0; }
#story .ch2-sb { font-style: italic; color: #e6f6ff; }
#story .ch2-gold { color: #ffe08a; background: rgba(255, 196, 60, 0.18); border-radius: 5px; box-shadow: 0 0 0 2px rgba(255, 196, 60, 0.18); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
#story .ch2-nudge { color: var(--sun); font-weight: 600; }
#story .ch2-clue b { color: #bfe9ff; font-size: 12.5px; letter-spacing: 0.02em; }
#story .ch2-sym { display: inline-block; width: 22px; height: 22px; vertical-align: -5px; margin-right: 4px; }
#story .ch2-sym svg { width: 100%; height: 100%; }
#story .ch2-obj { display: flex; margin: 2px 0 0; align-items: center; gap: 10px; }
#story .ch2-obj > span:first-child { flex: none; width: 52px; height: 52px; }
#story .ch2-obj svg { display: block; width: 100%; height: 100%; }
#story.ch2-paged #story-text { max-height: calc(100dvh - 128px - var(--sat) - var(--sab)); overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; pointer-events: auto; }
#ch2-nav { display: none; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; pointer-events: auto; }
#story.ch2-paged #ch2-nav { display: flex; }
#ch2-nav button { min-width: 48px; min-height: 36px; padding: 0 12px; border-radius: 999px; border: 2px solid rgba(255, 215, 102, 0.75); background: rgba(255, 255, 255, 0.08); color: #fff; font: 700 15px/1 inherit; font-family: inherit; touch-action: manipulation; cursor: pointer; }
#ch2-nav button:disabled { opacity: 0.28; cursor: default; }
#ch2-nav button.go2 { background: linear-gradient(180deg, #ffc163, var(--orange, #ff8a2b)); border-color: #fff; }
#ch2-nav .ch2-dots { display: flex; gap: 6px; }
#ch2-nav .ch2-dots i { width: 8px; height: 8px; border-radius: 50%; background: rgba(255, 255, 255, 0.3); }
#ch2-nav .ch2-dots i.on { background: var(--sun); }
#ch2-pips { display: inline-flex; align-items: center; gap: 4px; flex: none; }
#ch2-pips.hidden { display: none; }
#ch2-pips i { width: 10px; height: 10px; border-radius: 50%; box-sizing: border-box; border: 1.5px solid rgba(255, 255, 255, 0.7); background: rgba(0, 20, 50, 0.35); transition: background 0.25s, box-shadow 0.25s; }
#ch2-pips i.on { border-color: #fff; box-shadow: 0 0 6px rgba(255, 230, 150, 0.9); }
#ch2-pips i.pop { animation: ch2pop 0.5s ease-out; }
@keyframes ch2pop { 40% { transform: scale(1.8); } }
@media (prefers-reduced-motion: reduce) { #ch2-pips i.pop { animation: none; } }
.jcard.ch2-scard { cursor: default; grid-template-columns: 132px minmax(0, 1fr); }
.jcard.ch2-scard:active { transform: none; }
.ch2-scard .jport { min-height: 112px; background: radial-gradient(circle at 50% 45%, #fff8e2, #f3dfb0 70%, #e3c58a); }
.ch2-scard.unknown .jport { background: rgba(6, 34, 74, 0.08); }
.ch2-scard .jport > svg { width: 70%; }
.ch2-scard .m .ch2-sym { display: inline-block; width: 18px; height: 18px; vertical-align: -4px; margin-right: 3px; }
.ch2-scard .m .ch2-sym svg { width: 100%; height: 100%; }
.ch2-scard.key .jport { background: radial-gradient(circle at 50% 45%, #eaf6ff, #b9dcf2 70%, #8fbfe0); }
.jtab.t-satchel i { background: #e0a93c; border-color: #fff; }
@media (max-width: 520px) {
  .jcard.ch2-scard { grid-template-columns: minmax(0, 1fr); }
  .ch2-scard .jport { min-height: 0; aspect-ratio: 5 / 2; }
  .ch2-scard .jport > svg { width: auto; height: 84%; max-height: none; }
  .ch2-scard .jbody { padding-left: 12px; }
}
`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

// ---------- the carvings' faces, drawn once on canvases (original art: pictures and the words, as if cut into ice or stone) ----------
function carvingTexture(kind) {
  const W = 512, H = 384, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const stone = kind === 'stone';
  // (cut into stone: pale grooves with dark edges; into white ice: deep blue grooves with a bright rim)
  const lit = stone ? 'rgba(255,244,224,0.96)' : 'rgba(22,110,196,0.97)', dark = stone ? 'rgba(30,18,6,0.75)' : 'rgba(255,255,255,0.9)';
  const carve = (draw, w) => {   // a groove: a dark edge, then the light floor of the cut a little up and left
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.save(); g.translate(stone ? 3 : -2, stone ? 4 : -2); g.strokeStyle = dark; g.fillStyle = dark; g.lineWidth = w + 3; draw(); g.restore();
    g.strokeStyle = lit; g.fillStyle = lit; g.lineWidth = w; draw();
  };
  // a soft glow behind it all, so it reads in the cold dark
  const halo = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.5);
  halo.addColorStop(0, stone ? 'rgba(255,214,140,0.30)' : 'rgba(120,210,255,0.30)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo; g.fillRect(0, 0, W, H);
  const crown = (cx, cy, s) => { g.beginPath(); g.moveTo(cx - s, cy + s * 0.6); g.lineTo(cx - s, cy - s * 0.2); g.lineTo(cx - s * 0.5, cy + s * 0.15); g.lineTo(cx, cy - s * 0.75); g.lineTo(cx + s * 0.5, cy + s * 0.15); g.lineTo(cx + s, cy - s * 0.2); g.lineTo(cx + s, cy + s * 0.6); g.closePath(); g.stroke(); };
  if (kind === 'floe') {
    // the setting sun, sinking under the sea's line, with a crown over it struck through; and a crown far from it, whole
    carve(() => { g.beginPath(); g.moveTo(40, 190); g.lineTo(472, 190); g.stroke(); }, 7);
    carve(() => { g.beginPath(); g.arc(140, 190, 52, Math.PI, 0); g.stroke(); for (let k = 0; k < 5; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 5; g.beginPath(); g.moveTo(140 + Math.cos(a) * 66, 190 + Math.sin(a) * 66); g.lineTo(140 + Math.cos(a) * 84, 190 + Math.sin(a) * 84); g.stroke(); } }, 7);
    carve(() => { g.beginPath(); g.moveTo(140, 70); g.lineTo(140, 110); g.moveTo(126, 96); g.lineTo(140, 112); g.lineTo(154, 96); g.stroke(); }, 6);   // (going down)
    carve(() => crown(140, 46, 26), 6);
    carve(() => { g.beginPath(); g.moveTo(104, 18); g.lineTo(176, 78); g.stroke(); }, 8);
    carve(() => crown(380, 128, 44), 8);
    carve(() => { g.beginPath(); g.moveTo(258, 128); g.lineTo(306, 128); g.moveTo(292, 114); g.lineTo(306, 128); g.lineTo(292, 142); g.stroke(); }, 6);
  } else if (kind === 'wall') {
    // a berg floating over a deep black notch
    carve(() => { g.beginPath(); g.moveTo(40, 120); g.lineTo(472, 120); g.stroke(); }, 6);
    carve(() => { g.beginPath(); g.moveTo(206, 120); g.lineTo(220, 70); g.lineTo(240, 96); g.lineTo(256, 52); g.lineTo(274, 96); g.lineTo(292, 72); g.lineTo(306, 120); g.lineTo(290, 160); g.lineTo(256, 176); g.lineTo(222, 160); g.closePath(); g.stroke(); }, 6);
    g.fillStyle = 'rgba(0,20,60,0.85)'; g.beginPath(); g.moveTo(170, 214); g.lineTo(222, 214); g.lineTo(256, 300); g.lineTo(290, 214); g.lineTo(342, 214); g.lineTo(256, 340); g.closePath(); g.fill();
    carve(() => { g.beginPath(); g.moveTo(40, 214); g.lineTo(222, 214); g.lineTo(256, 300); g.lineTo(290, 214); g.lineTo(472, 214); g.stroke(); }, 6);
  } else {
    // scratches: a pup's round face, whiskers, and little sounds coming off it
    carve(() => { g.beginPath(); g.ellipse(200, 150, 74, 64, 0, 0, Math.PI * 2); g.stroke(); }, 6);
    carve(() => { g.beginPath(); g.arc(176, 136, 9, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(226, 136, 9, 0, Math.PI * 2); g.fill(); }, 2);
    carve(() => { g.beginPath(); g.ellipse(201, 166, 11, 7, 0, 0, Math.PI * 2); g.fill(); }, 2);
    carve(() => { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(201 + s * 22, 172 + k * 7); g.lineTo(201 + s * 62, 164 + k * 12); g.stroke(); } }, 3);
    carve(() => { g.beginPath(); g.arc(186, 182, 15, 0.2, Math.PI - 0.2); g.stroke(); }, 4);
    carve(() => { for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(270, 150, 40 + k * 26, -0.55, 0.55); g.stroke(); } }, 6);
    carve(() => { for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(132, 150, 40 + k * 26, Math.PI - 0.55, Math.PI + 0.55); g.stroke(); } }, 6);
  }
  // the words, in the carver's round hand
  const line = CLUES.find((c) => c.id === kind).line;
  g.font = `700 ${stone ? 40 : 38}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = line.split(' '), rows = [];
  let row = '';
  for (const w of words) { const t = row ? row + ' ' + w : w; if (g.measureText(t).width > W - 50 && row) { rows.push(row); row = w; } else row = t; }
  rows.push(row);
  const y0 = kind === 'wall' ? 30 : H - 18 - rows.length * 44 + 22;
  rows.forEach((r, i) => {
    const y = kind === 'wall' ? y0 + i * 44 : y0 + i * 44;
    g.fillStyle = dark; g.fillText(r, W / 2 + (stone ? 3 : -2), y + (stone ? 4 : -2));
    g.fillStyle = lit; g.fillText(r, W / 2, y);
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function createCh2Story(scene, world, fx, audio, hud, ch2, opts = {}) {
  const pups = opts.pups;
  const L = world.landmarks || {};
  const $ = (id) => document.getElementById(id);
  const el = { card: $('story'), title: $('story-title'), text: $('story-text'), x: $('story-x'), quest: $('quest'), air: $('air') };
  if (!$('ch2-css')) { const st = document.createElement('style'); st.id = 'ch2-css'; st.textContent = CSS; document.head.appendChild(st); }

  // ---------- the card (#story): one-off cards and paged ones ----------
  const nav = document.createElement('div');
  nav.id = 'ch2-nav';
  nav.innerHTML = '<button type="button" data-go="-1" aria-label="Back">&lsaquo;</button><span class="ch2-dots"></span><button type="button" data-go="1" aria-label="Next">&rsaquo;</button>';
  el.card.appendChild(nav);
  const dots = nav.querySelector('.ch2-dots'), prevB = nav.querySelector('[data-go="-1"]'), nextB = nav.querySelector('[data-go="1"]');
  let cardT = 0, pager = null, mode = null;   // mode: what the card shows now ('story' | 'reread' | 'clue' | 'met' | 'win' | 'crown' | 'say')
  function open(title, html) {
    el.title.textContent = title; el.text.innerHTML = html;
    el.card.classList.remove('hidden'); el.card.classList.remove('in'); void el.card.offsetWidth; el.card.classList.add('in');
    el.text.scrollTop = 0;
  }
  // the opening is read once it is closed (or another card takes its place), not when it is shown: a reload or Main menu while it is up shows it again
  function leaveIntro() { if (mode === 'story' && ch2.s.step === 'intro') ch2.setStep('clues'); }
  function hide(keep) { if (!keep) leaveIntro(); cardT = 0; pager = null; mode = null; el.card.classList.add('hidden'); el.card.classList.remove('ch2-paged'); }
  function card(title, html, seconds = 0, m = 'say') {
    leaveIntro(); pager = null; mode = m; el.card.classList.remove('ch2-paged');
    open(title, html); cardT = seconds;
  }
  function showPage() {
    const p = pager.pages[pager.i], n = pager.pages.length;
    open(p.title, p.html);
    el.card.classList.add('ch2-paged');
    dots.innerHTML = pager.pages.map((_, k) => `<i class="${k === pager.i ? 'on' : ''}"></i>`).join('');
    prevB.disabled = pager.i === 0;
    const last = pager.i === n - 1;
    nextB.innerHTML = last ? (pager.end || 'Close') : '&rsaquo;';
    nextB.classList.toggle('go2', last);
    nextB.setAttribute('aria-label', last ? (pager.end || 'Close') : 'Next');
  }
  function paged(pages, m, start = 0, end = null) { leaveIntro(); pager = { pages, i: Math.min(start, pages.length - 1), end }; mode = m; cardT = 0; showPage(); }
  nav.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b || !pager) return;
    e.preventDefault(); e.stopPropagation();
    const go = +b.dataset.go;
    if (go > 0 && pager.i === pager.pages.length - 1) { hide(); return; }
    pager.i = Math.max(0, Math.min(pager.pages.length - 1, pager.i + go)); showPage();
    audio.stare?.();
  });
  el.x.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); hide(); });

  // ---------- Brinewick's story, in pages ----------
  function line(k, gold) {
    const l = LINES[k], g = gold && l.obj;
    return `<span class="ch2-sb${g ? ' ch2-gold' : ''}"${g ? ' data-gold="1"' : ''}>${esc(l.t)}</span>`;
  }
  function storyPages(reread) {
    const wrong = ch2.s.wrong, gold = wrong >= 4;
    const title = reread ? 'Brinewick\'s story' : 'Old Brinewick reads the shard';
    const first = reread && wrong >= 2
      ? `<span class="ch2-p ch2-nudge">Brinewick: "${esc(NUDGE)}"</span>`
      : `<span class="ch2-p">${esc(OPENER)}</span>`;
    return [
      { title, html: first + `<span class="ch2-p">${line(0)} ${line(1, gold)}</span>` },
      { title, html: `<span class="ch2-p">${line(2, gold)}</span><span class="ch2-p">${line(3, gold)}</span><span class="ch2-p">${line(4, gold)}</span>` },
      { title, html: `<span class="ch2-p"><span class="ch2-sb">${esc(TAIL)}</span></span><span class="ch2-p">${esc(reread ? COAST.replace(/ Mind the pups.*$/, '"') : COAST)}</span>` },
    ];
  }
  function notesPage() {
    const s = ch2.s, found = CLUES.filter((c) => s.clues.includes(c.id)), left = CLUES.length - found.length;
    let h = '';
    if (s.wrong >= 2) h += `<span class="ch2-p ch2-nudge">Brinewick: "${esc(NUDGE)}"${s.wrong >= 4 ? ' <span class="ch2-gold">(Look for the gold.)</span>' : ''}</span>`;
    h += found.map((c) => `<span class="ch2-p ch2-clue"><b>${esc(c.short)}:</b> <span class="ch2-sb">"${esc(c.line)}"</span></span>`).join('');
    if (!found.length) h += '<span class="ch2-p">No carvings found yet. Three are hidden round the coast, and they only show when you swim close.</span>';
    else if (left) h += `<span class="ch2-p">${left === 1 ? 'One more carving is' : 'Two more carvings are'} hidden somewhere on the coast.</span>`;
    const n = s.held.length;
    const where = s.done ? 'The old shell gave up its key, and gave the four treasures back. All five are in your satchel, kept for later.'
      : s.step === 'clam' ? 'All four treasures are in your satchel. Tell the story to the old shell under the crowned ice.'
        : s.met ? `The pups are playing keep-away with the Shardbearer's things. In your satchel: ${n} of 4.`
          : s.step === 'pups' ? 'You found the crowned ice. Listen for the pups.' : '';
    if (where) h += `<span class="ch2-p">${esc(where)}</span>`;
    return { title: `Clues (${found.length} of ${CLUES.length})`, html: h };
  }
  function showStory() { paged(storyPages(false), 'story', 0, 'Dive in'); }
  function reread() { paged([...storyPages(true), notesPage()], 'reread', 0); }
  el.quest.addEventListener('pointerdown', (e) => {
    if (!active) return;
    e.preventDefault(); e.stopPropagation();
    if (mode === 'reread' && !el.card.classList.contains('hidden')) { hide(); return; }
    reread(); audio.stare?.();
  });

  // ---------- the carvings ----------
  const carvings = [];
  const fadeMats = (g) => { const ms = []; g.traverse((o) => { if (o.material) { o.material.userData.base = o.material.opacity; o.material.transparent = true; ms.push(o.material); } }); return ms; };
  const plane = (tex, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, opacity: 1 }));
  const sd = (x, y, z) => world.solids.dist(x, y, z);
  // the front-most z of a south-facing face over a band of heights (so a flat carving laid on it is never inside it)
  const faceZ = (x, y, half, z0) => { let best = Infinity; for (const dy of [-half, 0, half]) for (const dx of [-half, 0, half]) { let z = z0; while (z < z0 + 9 && sd(x + dx, y + dy, z) > 0.02) z += 0.04; best = Math.min(best, z); } return best; };
  for (const c of L.clues || []) {
    const group = new THREE.Group(), at = new THREE.Vector3(c.x, c.y, c.z), info = CLUES.find((k) => k.id === c.id);
    if (!info) continue;
    const tex = carvingTexture(c.id);
    if (c.id === 'floe') {   // cut into the floe's top, read from the south (the way you come from the shore)
      let y = c.y + 2; while (y > c.y - 4 && sd(c.x, y, c.z) > 0.03) y -= 0.05;
      const p = plane(tex, 6.4, 4.8); p.rotation.set(-Math.PI / 2, 0, Math.PI); p.position.set(c.x, y + 0.08, c.z); group.add(p);   // (its top to the north)
      at.set(c.x, y + 1, c.z);
    } else if (c.id === 'wall') {   // a lantern half sunk in the cliff of old ice, the words cut below it
      let z = c.z - 3; while (z < c.z + 6 && sd(c.x, c.y, z) > 0.02) z += 0.05;
      const lantern = new THREE.Group();
      const brass = new THREE.MeshBasicMaterial({ color: 0xc98f2e }), glow = new THREE.MeshBasicMaterial({ color: 0xffe27a });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.9, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), glow);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.42, 12), brass); cap.position.y = 0.66;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.16, 12), brass); base.position.y = -0.52;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 14), brass); ring.position.y = 1.0;
      const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.9, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0x8a5a14, wireframe: true }));
      lantern.add(body, flame, cap, base, ring, bars);
      lantern.rotation.z = 0.28; lantern.position.set(c.x, c.y + 0.6, z - 0.25);
      const iceBall = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.32, depthWrite: false, fog: false }));
      iceBall.scale.set(1.35, 1.6, 0.85); iceBall.position.set(c.x, c.y + 0.6, z - 0.1);
      const halo = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.22, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      halo.position.set(c.x, c.y + 0.6, z - 0.05); halo.rotation.y = Math.PI;
      // (the cut face sits wholly below the ice bubble, so the words are never behind it; big enough to read from the
      // cold current's line, some 9 m out)
      const p = plane(tex, 7.6, 5.7); p.position.set(c.x, c.y - 4, faceZ(c.x, c.y - 4, 2.8, z - 3) - 0.3); p.rotation.y = Math.PI;
      group.add(lantern, iceBall, halo, p);
      group.userData.flame = flame;
      // (out from the cliff, and at least 2 m on the near side of the cold current's line, which turns you back a few
      // metres short of the cliff: swimming at it from any side, at any depth near 12 m, comes within reach)
      let az = z - 4;
      while (world.edge && world.edge(c.x, az) < 2 && az > z - 14) az -= 0.25;
      at.set(c.x, c.y, az);
    } else {   // scratched into the stone's south face
      const y = c.y - 0.6, z = faceZ(c.x, y, 1.3, c.z - 5);
      const p = plane(tex, 3.8, 2.85); p.position.set(c.x, y, z - 0.12); p.rotation.y = Math.PI; group.add(p);
      at.set(c.x, y, z - 1.5);
    }
    group.visible = false; scene.add(group);
    group.traverse((o) => { if (o.material) o.material.userData.inkKind = 0; });   // ink: cut words and the lantern's glow fade in see-through: never outlined
    carvings.push({ id: c.id, info, group, at, mats: fadeMats(group), k: 0 });
  }

  // ---------- the crowned berg from below: a pale jewel of ice glinting at the tip of each of its keel's three prongs ----------
  let jewels = null;
  if (L.crownBerg) {
    const c = L.crownBerg, n = c.points.length;
    const jm = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: 0xd8fbff }), n);
    const hm = new THREE.InstancedMesh(new THREE.SphereGeometry(1.4, 14, 10), new THREE.MeshBasicMaterial({ color: 0x7fe8ff, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending }), n);
    jm.material.userData.inkKind = 0; hm.material.userData.inkKind = 0;   // ink: a glint and its glow, never outlined
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3();
    c.points.forEach((p, k) => {
      const x = c.x + (p.x - c.x) * 0.96, z = c.z + (p.z - c.z) * 0.96;
      let y = c.keel - 3; while (y < c.keel + 6 && world.solids.dist(x, y, z) > 0.1) y += 0.1;   // (just under the prong's tip)
      v.set(x, y - 0.7, z);
      jm.setMatrixAt(k, m.compose(v, q, new THREE.Vector3(0.8, 1.5, 0.8)));
      hm.setMatrixAt(k, m.compose(v, q, new THREE.Vector3(1, 1, 1)));
    });
    jm.computeBoundingSphere(); hm.computeBoundingSphere();
    scene.add(jm, hm); jewels = [jm, hm];
  }

  // ---------- sound: the pups chirping and barking, soft and a little far away ----------
  // merge: one voice for the pups: their own sounds (js/pups.js call(), on the game's audio, so mute holds); none without them
  let chirpT = 2, chirps = 0;
  function chirp(vol) {
    chirps++;
    if (audio.muted || document.hidden) return;
    pups?.call?.(vol);
  }

  // ---------- the satchel: pips by the air bar, a page in the journal ----------
  const pipBox = document.createElement('span');
  pipBox.id = 'ch2-pips'; pipBox.className = 'hidden';
  pipBox.innerHTML = '<i></i><i></i><i></i><i></i>';
  pipBox.setAttribute('role', 'img');
  el.air?.appendChild(pipBox);
  const pipEls = [...pipBox.children];
  // keyfix: the kept inventory. Once the clam gives everything back the four pips stay lit (kept, gold-rimmed) with the
  // Shardbearer's key after them; on a replay the pips count the new chase again and the kept key stays beside them.
  const keptKey = document.createElement('b'); keptKey.className = 'ch2-kkey'; keptKey.innerHTML = KEPT_KEY_SVG; keptKey.hidden = true;
  pipBox.appendChild(keptKey);
  { const st = document.createElement('style'); st.id = 'ch2-kept-css'; st.textContent = KEPT_CSS; document.head.appendChild(st); }
  function drawPips(pop = -1) {
    const s = ch2.s, kept = ch2.kept || [];
    pipBox.classList.toggle('hidden', !active);
    pipBox.classList.toggle('kept', s.done);
    if (keptKey.hidden === kept.includes('key')) { keptKey.hidden = !kept.includes('key'); if (!keptKey.hidden && pop === -2) { keptKey.classList.remove('pop'); void keptKey.offsetWidth; keptKey.classList.add('pop'); } }
    pipEls.forEach((p, i) => {
      const o = s.held[i];
      p.classList.toggle('on', !!o);
      p.style.background = o ? TINT[o] : '';
      if (i === pop) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
    });
    pipBox.setAttribute('aria-label', s.done ? 'Satchel: the four treasures and the Shardbearer\'s key, kept' : `Satchel: ${s.held.length} of 4${kept.includes('key') ? ', and the Shardbearer\'s key, kept' : ''}`);
  }
  const symHTML = (o) => `<span class="ch2-sym">${SYMBOL_SVG[OBJECT_INFO[o].symbol]}</span>`;
  function satchelCard(o) {
    const info = OBJECT_INFO[o];
    return `<article class="jcard ch2-scard" aria-label="${esc(info.name)}"><div class="jport">${OBJECT_SVG[o]}</div>`
      + `<div class="jbody"><div class="jname"><span class="n">${esc(info.name)}</span></div>`
      + `<div class="m"><span>${symHTML(o)}Marked with ${SYMBOL_NAME[info.symbol]}</span></div>`
      + `<p class="d">${esc(OBJECT_TEXT[o])}</p></div></article>`;
  }
  const unknownCard = () => '<article class="jcard ch2-scard unknown" aria-label="Not won yet"><div class="jport">' + UNKNOWN_SVG + '</div>'
    + '<div class="jbody"><div class="jname"><span class="n">???</span></div><div class="m"><span>Still with the pups</span></div>'
    + '<p class="d">One of the Shardbearer\'s things. A pup has it in its mouth, and it is not giving it back without a chase.</p></div></article>';
  hud.addTab?.({
    id: 'satchel', name: 'Satchel', map: 'rime',
    count: () => (ch2.s.done ? '5 kept' : `${ch2.s.held.length}/4`),
    head: () => '<h3>The satchel</h3><span>What you carry from the Rime Coast</span>',
    render() {
      const s = ch2.s;
      const note = s.held.length ? '<div class="jnote"><b>The Shardbearer\'s things.</b> Each one is told of in Brinewick\'s story. Match them to its lines.</div>'
        : `<div class="jnote"><b>Nothing in here yet.</b> ${s.met ? 'Win the Shardbearer\'s things from the pups: dash into a pup that is holding one, or snatch a throw out of the water.' : 'Brinewick says the Shardbearer left some things with the pups who never stop playing.'}</div>`;
      const cards = s.held.map(satchelCard).join('') + OBJECTS.filter((o) => !s.held.includes(o)).map(unknownCard).join('');
      const key = s.key ? `<article class="jcard ch2-scard key" aria-label="The Shardbearer's key"><div class="jport">${OBJECT_SVG.key}</div><div class="jbody"><div class="jname"><span class="n">The Shardbearer's key</span></div><p class="d">${esc(KEY_TEXT)}</p></div></article>` : '';
      // keyfix: once the clam has given them back, the five are kept for later chapters: a row of their own
      const kept = ch2.kept || [];
      if (!kept.length) return note + key + cards;
      const row = keptRow(kept);
      if (s.done) return '<div class="jnote"><b>Everything came home with you.</b> The old shell gave up its key and gave the four treasures back. They stay in your satchel for the chapters to come.</div>' + row + key + s.held.map(satchelCard).join('');
      return row + note + cards;   // a replay: the kept five first, then this chase's own copies
    },
  });

  function keptRow(kept) {   // keyfix: compact, one line each
    return '<section class="ch2-kept" aria-label="Kept treasures"><h4>Kept treasures <small>for later chapters</small></h4><div class="ch2-krow">'
      + kept.map((o) => (o === 'compass' && compassTraded() ? keptItem('compass') : o === 'key' && keyLine() ? keptItem('key', keyLine()) : `<div class="ch2-kt${o === 'key' ? ' key' : ''}"><span class="ch2-ki">${OBJECT_SVG[o] || ''}</span><span class="ch2-kn"><b>${esc(o === 'key' ? 'The Shardbearer\'s key' : OBJECT_INFO[o].name)}</b><small>${esc(KEPT_LINE[o])}</small></span></div>`)).join('')   // ch3: the compass greyed once traded to Tom
      + keptExtras().map((k) => keptItem(k)).join('')   // ch3: and chapter three's keepsakes (js/satchel.js)
      + '</div></section>';
  }

  // ---------- events ----------
  let active = false;
  ch2.on('met', () => {
    card('Sawyer\'s Seal Pups', '<span class="ch2-p">The pups circle you, chirping. Scoot holds up a little brass compass and wiggles it.</span><span class="ch2-p"><span class="ch2-sb">Catch us and you can keep it!</span></span>', 12, 'met');
    if (['intro', 'clues'].includes(ch2.s.step)) ch2.setStep('pups');
    for (let i = 0; i < 3; i++) setTimeout(() => chirp(0.09), i * 260);
  });
  ch2.on('win', (o) => {
    const info = OBJECT_INFO[o], n = ch2.s.held.length;
    card(`You won the ${info.name.toLowerCase()}!`, `<span class="ch2-obj"><span>${OBJECT_SVG[o]}</span><span class="ch2-p">${symHTML(o)}Marked with ${SYMBOL_NAME[info.symbol]}. Into the satchel it goes${n < 4 ? ` (${n} of 4).` : '. That\'s all four!'}</span></span>`, 6, 'win');
    if (n >= 4 && ch2.s.step !== 'done') ch2.setStep('clam');
    drawPips(n - 1); hud.refreshTab?.('satchel');
  });
  ch2.on('scatter', () => {
    if (!ch2.s.done) ch2.setStep('pups');
    drawPips(); hud.refreshTab?.('satchel');
  });
  ch2.on('key', () => { drawPips(-2); hud.refreshTab?.('satchel'); });

  // ---------- each frame ----------
  let crownSeen = false, time = 0;
  const cb = L.crownBerg;
  const api = {
    say(title, text, seconds = 0) { card(title, `<span class="ch2-p">${esc(text)}</span>`, seconds, 'say'); },
    begin() {
      active = true;
      el.quest.classList.add('ch2'); el.quest.setAttribute('aria-label', 'Brinewick\'s story and your clues');
      el.x.setAttribute('aria-label', 'Close');   // (the reef's cards are clues; chapter two's are story pages too)
      drawPips();
      if (ch2.s.step === 'intro') showStory();   // (the step moves on to 'clues' when this card is closed)
    },
    // back to the title screen mid-game (a "Main menu" button): no '?', no pips, no card until the next begin()
    end() {
      active = false; hide(true);
      el.quest.classList.remove('ch2'); el.x.setAttribute('aria-label', 'Close clue');
      drawPips();
    },
    // after ch2.load: the pips and the satchel page from the saved progress, and a step that agrees with it
    resync() {
      const s = ch2.s;
      if (s.done) ch2.setStep('done');
      else if (s.held.length >= 4) ch2.setStep('clam');
      else if (s.step === 'clam' || s.step === 'done') ch2.setStep('pups');   // (a save that says 'clam' or 'done' without the four, or the key)
      else if (s.met && ['intro', 'clues'].includes(s.step)) ch2.setStep('pups');
      drawPips();
    },
    update(dt, P, t) {
      time += dt || 0;
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) hide(); }
      if (!active) return;
      const s = ch2.s;
      // the carvings: nothing at all until close, then they fade in; swim up to one to read it
      for (const c of carvings) {
        const d = P.pos.distanceTo(c.at);
        const k = smooth(16, 9, d);
        c.k = k; c.group.visible = k > 0.002;
        if (!c.group.visible) continue;
        const shimmer = 0.88 + 0.12 * Math.sin(time * 2.2 + c.at.x);
        for (const m of c.mats) m.opacity = m.userData.base * k * shimmer;
        if (c.group.userData.flame) c.group.userData.flame.scale.setScalar(1 + 0.12 * Math.sin(time * 7.3) + 0.06 * Math.sin(time * 12.1));
        if (d < 5 && !s.clues.includes(c.id)) {
          ch2.addClue(c.id);
          card(c.info.where, `<span class="ch2-p"><span class="ch2-sb">"${esc(c.info.line)}"</span></span><span class="ch2-p">Added to your clues: tap <b>?</b> to read them.</span>`, 10, 'clue');
          audio.newCard?.();
        }
      }
      // under the crowned berg, looking up: the three prongs of its keel, a crown upside down
      if (cb && !crownSeen && P.pos.y < -3 && Math.hypot(P.pos.x - cb.x, P.pos.z - cb.z) < cb.r + 2) {
        crownSeen = true;
        if (['intro', 'clues'].includes(s.step)) {
          ch2.setStep('pups');
          if (mode !== 'met') card('The crowned ice', '<span class="ch2-p">Overhead, the berg\'s keel hangs down in three long points, like a crown turned upside down. This is the place. Somewhere below, something chirps.</span>', 9, 'crown');
        }
      }
      // the pups: chirps carry about 45 m; the first time you come within 15 m, they say hello
      if (pups) {
        const d = pups.near(P);
        if (!s.met && d < 15) ch2.meet();
        chirpT -= dt;
        if (d < 45 && chirpT <= 0) {
          const q = 1 - d / 45;
          chirp(0.03 + 0.1 * q * q);   // merge: (was 0.015 + ...: a little louder at the edge, so 45 m is heard)
          chirpT = 0.7 + Math.random() * (d < 20 ? 1.8 : 3.2);
        }
      }
    },
    // for tests
    get mode() { return mode; }, get carvings() { return carvings; }, get chirps() { return chirps; },
    showStory, reread, hide,
  };
  return api;
}

// keyfix: the kept inventory (the satchel page's "Kept treasures" row, and the key after the HUD pips)
const KEPT_LINE = {
  compass: 'Still points the one way it knows. It may yet show you where.',
  tooth: 'The grinning old giant, kept safe for the road ahead.',
  horn: 'Blow it somewhere the ice is sleeping, and see what wakes.',
  lens: 'A little caught sun, for a dark place that needs one.',
  key: 'Fits nothing under the sea. Its door is somewhere back on shore.',
};
const KEPT_KEY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7.5" cy="8.5" r="4.6" fill="#e9c46a" stroke="#5d4214" stroke-width="1.6"/><circle cx="7.5" cy="8.5" r="1.7" fill="#24415f"/><path d="M10.8 11.8l9 9M16.6 17.6l-2.2 2.2M19 20l-1.8 1.8" fill="none" stroke="#5d4214" stroke-width="3.2" stroke-linecap="round"/><path d="M10.8 11.8l9 9M16.6 17.6l-2.2 2.2M19 20l-1.8 1.8" fill="none" stroke="#e9c46a" stroke-width="1.5" stroke-linecap="round"/></svg>';
const KEPT_CSS = `
#ch2-pips .ch2-kkey { display: inline-block; width: 15px; height: 15px; margin-left: 2px; filter: drop-shadow(0 0 4px rgba(255, 215, 110, 0.85)); }
#ch2-pips .ch2-kkey[hidden] { display: none; }
#ch2-pips .ch2-kkey svg { display: block; width: 100%; height: 100%; }
#ch2-pips .ch2-kkey.pop { animation: ch2pop 0.6s ease-out; }
#ch2-pips.kept i { border-color: #ffd766; box-shadow: 0 0 5px rgba(255, 215, 102, 0.8); }
@media (prefers-reduced-motion: reduce) { #ch2-pips .ch2-kkey.pop { animation: none; } }
.ch2-kept { padding: 10px 12px 12px; border-radius: 18px; background: rgba(255, 210, 63, 0.1); box-shadow: inset 0 0 0 2px rgba(255, 210, 63, 0.4); }
.ch2-kept h4 { margin: 0 0 8px; font-size: 15px; }
.ch2-kept h4 small { font-weight: normal; opacity: 0.75; margin-left: 4px; }
.ch2-krow { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
.ch2-kt { display: flex; align-items: center; gap: 9px; padding: 6px 9px 6px 6px; border-radius: 13px; background: rgba(255, 255, 255, 0.08); box-shadow: inset 0 0 0 1.5px rgba(255, 215, 102, 0.25); }
.ch2-kt .ch2-ki { flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 11px; background: radial-gradient(circle at 50% 45%, #fff8e2, #f3dfb0 70%, #e3c58a); }
.ch2-kt.key .ch2-ki { background: radial-gradient(circle at 50% 45%, #eaf6ff, #b9dcf2 70%, #8fbfe0); }
.ch2-kt .ch2-ki svg { width: 80%; height: 80%; }
.ch2-kt .ch2-kn { display: flex; flex-direction: column; gap: 1px; min-width: 0; font-size: 13px; line-height: 1.25; }
.ch2-kt .ch2-kn small { font-size: 12px; opacity: 0.8; }
`;
