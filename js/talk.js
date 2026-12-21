// Talking, and BUBBLE's context word (build-plan part 4; docs/CHAPTER3.md "Talking", "Care, chores and choices").
// One small table of actions decides both: each row says how near its thing is (or null: not valid now), and the
// nearest valid row lends BUBBLE its word (TALK, and later DROP, FEED, BRUSH, PLANT, HELP, LEAVE HER, the race item),
// so a new verb is a row, not a button. A row with a `mark` also gets a speech mark: a real button pinned over the
// thing (a cowboy's hat, the rules board), because every touch on the 3D view belongs to the sticks. A tap on a mark,
// a tap on BUBBLE and the E key all run the row. Nothing here moves the camera or the penguin.
//   createTalk(C) -> { begin, end, update, act, marks }      (C.act = act)
//   act.add({ id, word, near(P) -> metres | null, run(P), prio?, hold?: seconds, mark?(outVec3) -> bool, label?, glyph? })
//   act.remove(id); act.word (the word showing, or null); act.press(P, inp) (main.js's seam, through chapter3.js)
// near() runs every frame for every row: keep it cheap and allocation-free.
import * as THREE from '../vendor/three.module.min.js';

const CSS = `
#ch3-marks { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
#ch3-marks .ch3-mark { position: absolute; left: 0; top: 0; width: 52px; height: 52px; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; will-change: transform; }
#ch3-marks .ch3-mark.hidden { display: none; }
#ch3-marks .ch3-mark svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 3px 0 rgba(6, 34, 74, 0.35)); animation: ch3mark 1.6s ease-in-out infinite; }
#ch3-marks .ch3-mark:active svg { transform: scale(0.92); animation: none; }
#ch3-marks .ch3-mark:focus { outline: none; }
#ch3-marks .ch3-mark:focus-visible { outline: 3px solid var(--sun, #ffd766); outline-offset: 2px; border-radius: 12px; }
@keyframes ch3mark { 50% { transform: translateY(-3px); } }
@media (prefers-reduced-motion: reduce) { #ch3-marks .ch3-mark svg { animation: none; } }
#btnB.ch3-word { background: radial-gradient(circle at 35% 30%, #ffe9a6, #f0a43a); }
#btnB.ch3-word svg { display: none; }
#btnB.ch3-word span { display: block; max-width: 100%; font-size: 1.45em; line-height: 1.02; letter-spacing: 0.02em; text-align: center; white-space: normal; color: #10283c; text-shadow: 0 1px 0 rgba(255, 255, 255, 0.55); }
#btnB.ch3-word.ch3-long span { font-size: 1.12em; }
#btnB.ch3-word.off, #btnB.ch3-word.cool { filter: none; }
`;
// our own marks: a speech bubble with three dots; a little notice board
const GLYPH = {
  talk: '<svg viewBox="0 0 52 52" aria-hidden="true"><path d="M26 5C13.8 5 5 12.6 5 22.4c0 6 3.4 11.2 8.8 14.4L12 46.5l10.6-6.9c1.1.1 2.2.2 3.4.2 12.2 0 21-7.6 21-17.4S38.2 5 26 5z" fill="#fff" stroke="#10283c" stroke-width="2.6" stroke-linejoin="round"/><circle cx="17" cy="22.5" r="3" fill="#10283c"/><circle cx="26" cy="22.5" r="3" fill="#10283c"/><circle cx="35" cy="22.5" r="3" fill="#10283c"/></svg>',
  board: '<svg viewBox="0 0 52 52" aria-hidden="true"><path d="M24 30h4v17h-4z" fill="#8a6a4c" stroke="#10283c" stroke-width="2.2" stroke-linejoin="round"/><rect x="7" y="7" width="38" height="26" rx="4" fill="#f4e7c8" stroke="#10283c" stroke-width="2.6"/><path d="M13 15h26M13 20.5h26M13 26h17" stroke="#10283c" stroke-width="2.6" stroke-linecap="round"/></svg>',
};
const POOL = 3, MARK = 52, GAP = 50;   // (GAP: two marks' left edges are at least this far apart, px)

export function createTalk(C) {
  const { hooks } = C;
  const TUNE = { REACH: 6 };   // metres: a cowboy this near shows a mark and lends BUBBLE the word (rows use it in near())
  const rows = [];
  let active = false, best = null, word = null, holding = null, held = false;
  if (!document.getElementById('ch3-talk-css')) { const st = document.createElement('style'); st.id = 'ch3-talk-css'; st.textContent = CSS; document.head.appendChild(st); }

  // ---------- the speech marks: a small pool of buttons, under the card, '?' and every overlay ----------
  const layer = document.createElement('div');
  layer.id = 'ch3-marks';
  const hudEl = document.getElementById('hud'), before = document.getElementById('quest');
  if (hudEl) hudEl.insertBefore(layer, before && before.parentNode === hudEl ? before : null);
  const slots = [];
  for (let i = 0; i < POOL; i++) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ch3-mark hidden'; b.tabIndex = -1;
    const s = { el: b, row: null, glyph: '', label: '', x: -1, y: -1, on: false };
    // a tap is the mark's alone: it must never start a stick on the view behind it
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!active || !s.row || hooks.playing?.() === false || !able(C.P)) return;
      s.row.run(C.P);
    });
    // the keyboard: a mark whose row has no word on BUBBLE (the rules board) can be reached with Tab, and Enter reads
    // it (a click with no pointer behind it; pointer taps were handled above)
    b.addEventListener('click', (e) => {
      if (e.detail !== 0) return;
      e.preventDefault();
      if (!active || !s.row || hooks.playing?.() === false || !able(C.P)) return;
      s.row.run(C.P);
    });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    layer.appendChild(b); slots.push(s);
  }
  function setSlot(s, row) {
    s.row = row;
    if (!row) { if (s.on) { s.on = false; s.el.classList.add('hidden'); } if (s.el.tabIndex !== -1) s.el.tabIndex = -1; return; }
    const g = row.glyph || 'talk', label = row.label || 'Talk';
    if (s.glyph !== g) { s.glyph = g; s.el.innerHTML = row.svg || GLYPH[g] || GLYPH.talk; }   // ch3 part 6: (a row may bring its own picture: the stall's bedding)
    if (s.label !== label) { s.label = label; s.el.setAttribute('aria-label', label); }
    const tab = row.word ? -1 : 0;   // (a row with a word is on BUBBLE and E already)
    if (s.el.tabIndex !== tab) s.el.tabIndex = tab;
  }
  // not while stunned, floating up or out of breath (main.js's canAct(), which gates BUBBLE the same way)
  function able(P) { return !P || (!P.floatUp && !(P.stunT > 0) && !(P.air <= 0)); }

  // ---------- BUBBLE's word ----------
  const btn = hud_btn(), span = btn ? btn.querySelector('span') : null;
  function hud_btn() { return C.hud?.el?.btnB || document.getElementById('btnB'); }
  const WAS = { text: span ? span.textContent : 'BUBBLE', label: btn ? btn.getAttribute('aria-label') : 'Bubble ring' };
  function setWord(w) {
    if (w === word) return;
    word = w;
    if (!btn || !span) return;
    span.textContent = w || WAS.text;
    btn.setAttribute('aria-label', w ? w.charAt(0) + w.slice(1).toLowerCase() : WAS.label);
    btn.classList.toggle('ch3-word', !!w);
    btn.classList.toggle('ch3-long', !!w && w.length > 5);
  }

  const act = {
    add(row) { act.remove(row.id); rows.push(row); row._d = null; return row; },
    remove(id) { const i = rows.findIndex((r) => r.id === id); if (i >= 0) { for (const s of slots) if (s.row === rows[i]) setSlot(s, null); if (best === rows[i]) best = null; rows.splice(i, 1); } },
    get word() { return word; },
    get best() { return best; },
    get rows() { return rows; },
    // BUBBLE pressed (or E): true = it was used as its word, so no bubble ring and no air spent
    press(P) {
      if (!active || !best || !able(P)) return false;
      if (best.hold) { holding = best; held = false; return true; }   // (a held word, BRUSH: runs once the press has lasted)
      best.run(P);
      return true;
    },
  };
  C.act = act;

  const v = new THREE.Vector3();
  const near3 = [null, null, null], sx = [0, 0, 0], sy = [0, 0, 0], sh = [false, false, false];
  function resolve(P) {
    best = null; near3[0] = near3[1] = near3[2] = null;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i], d = r.near(P);
      r._d = d;
      if (d === null || d === undefined) continue;
      if (r.word && (!best || d < best._d - 1e-6 || (Math.abs(d - best._d) <= 1e-6 && (r.prio || 0) > (best.prio || 0)))) best = r;
      if (r.mark) {   // the three nearest marked rows
        let k = r;
        for (let j = 0; j < POOL; j++) { const o = near3[j]; if (!o || k._d < o._d) { near3[j] = k; k = o; if (!k) break; } }
      }
    }
  }
  function place(camera) {
    // a row keeps its button while it is one of the nearest (a mark never changes its owner under a thumb)
    for (const s of slots) if (s.row && !near3.includes(s.row)) setSlot(s, null);
    for (let j = 0; j < POOL; j++) { const r = near3[j]; if (r && !slots.some((s) => s.row === r)) { const free = slots.find((s) => !s.row); if (free) setSlot(free, r); } }
    const W = window.innerWidth, H = window.innerHeight, cardUp = !!C.parts.story?.open;
    for (let i = 0; i < POOL; i++) {
      const s = slots[i];
      sh[i] = false;
      if (s.row && !cardUp && camera && s.row.mark(v)) {
        v.project(camera);
        if (v.z > -1 && v.z < 1) { sx[i] = (v.x * 0.5 + 0.5) * W - MARK / 2; sy[i] = (-v.y * 0.5 + 0.5) * H - MARK; sh[i] = true; }
      }
    }
    // two folk side by side: their marks step apart, so each is its own target for a thumb
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < POOL; i++) for (let j = i + 1; j < POOL; j++) {
      if (!sh[i] || !sh[j] || Math.abs(sy[i] - sy[j]) >= GAP) continue;
      const dx = sx[j] - sx[i], lack = GAP - Math.abs(dx);
      if (lack > 0) { const k = (dx >= 0 ? 1 : -1) * lack / 2; sx[i] -= k; sx[j] += k; }
    }
    for (let i = 0; i < POOL; i++) {
      const s = slots[i], show = sh[i];
      if (show !== s.on) { s.on = show; s.el.classList.toggle('hidden', !show); }
      if (!show) continue;
      // kept whole on the screen, so a thumb can always reach it
      const x = Math.round(Math.min(W - MARK - 6, Math.max(6, sx[i]))), y = Math.round(Math.min(H - MARK - 6, Math.max(6, sy[i])));
      if (x !== s.x || y !== s.y) { s.x = x; s.y = y; s.el.style.transform = `translate(${x}px, ${y}px)`; }
    }
  }
  function hideAll() { for (const s of slots) if (s.on) { s.on = false; s.el.classList.add('hidden'); } }
  // the game can stand still without our update running (the journal, the rotate prompt): the marks go then too
  const watch = () => { if (active && hooks.playing?.() === false) hideAll(); };

  return {
    TUNE, act, marks: slots,
    get any() { return active && (!!best || !!near3[0]); },   // something is in range (a word or a mark)
    begin() { active = true; clearInterval(watch.t); watch.t = setInterval(watch, 250); },
    end() { active = false; clearInterval(watch.t); best = null; holding = null; setWord(null); for (const s of slots) setSlot(s, null); hideAll(); },
    update(dt, P, time, camera) {
      if (!active) return;
      resolve(P);
      setWord(best ? best.word : null);
      if (holding) {   // a held word: run once the press has lasted its seconds; letting go early does nothing
        const b = hooks.input?.b;
        if (!b || !b.down || holding !== best) holding = null;
        else if (!held && b.heldFor >= holding.hold) { held = true; holding.run(P); }
      }
      place(camera);
    },
  };
}
