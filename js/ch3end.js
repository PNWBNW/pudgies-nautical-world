// Chapter three's ending card, the hand-over to chapter four (build-plan part 10; docs/CHAPTER3.md "9. After the race",
// "The cutscenes"). It shows once Jinx Tanner has asked about your hat and the chapter is marked done (js/derby.js sets the
// step 'done', so the save's completed.ch3 follows), in the style of chapter two's ending card: a picture, the doc's words
// word for word, a few numbers, and "Keep exploring". The rest is told at the start of chapter four (not built here).
// A reload while the card is up shows it again at the next dive; closing it is remembered ('ending' in ch3.talked), and
// a tip then points to the derby board at the pier (the harder derbies, js/derby.js).
//   createCh3End(C) -> { begin, end, update, show, hide, open, TEXT }
// Saved (js/ch3state.js API only): ch3.talked 'ending' (the card read), 'tip-board' (the tip shown).
import { COAT_LABEL } from './stallions.js';

// the doc's ending card, word for word
export const TEXT = {
  kicker: 'The Coral Derby',
  title: 'Chapter three complete',
  quote: 'Say... where\'d you get that hat?',
  lede: 'The blue ribbon hangs on the gate of corral #1, but nobody\'s looking at it much. Your stallion is asleep, full of sea grapes. Pip and Tumble are saying goodnight to every snail by name. Little Abe is telling anyone who\'ll listen about the derby, mostly the part about the fishing line. Out past the sunset, something leaps from the waves. The Shardbearer\'s hat sits a little crooked on your head. Jinx Tanner is still staring at it. That\'s chapter four.',
};
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// our own picture (flat fills, thin dark outlines, as the rest): the sunset over the water, corral #1's gate with the
// blue ribbon on it, and far out, something leaping from the waves
const ART = `<svg viewBox="0 0 240 300" role="img" aria-label="The blue ribbon on the gate of corral one at sunset; far out, something leaps from the waves">
<defs><linearGradient id="ch3e-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5fb0"/><stop offset="0.45" stop-color="#ff9a6a"/><stop offset="1" stop-color="#ffd98a"/></linearGradient>
<linearGradient id="ch3e-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fa9c9"/><stop offset="1" stop-color="#1c6f98"/></linearGradient></defs>
<rect x="2" y="2" width="236" height="296" rx="18" fill="url(#ch3e-sky)" stroke="#10283c" stroke-width="3"/>
<circle cx="150" cy="150" r="30" fill="#ffe7a0" stroke="#10283c" stroke-width="2"/>
<path d="M4 150h232v130a16 16 0 0 1-16 16H20a16 16 0 0 1-16-16z" fill="url(#ch3e-sea)" stroke="#10283c" stroke-width="2.5"/>
<path d="M120 150h60" stroke="#ffe7a0" stroke-width="5" stroke-linecap="round" opacity="0.8"/><path d="M128 160h44M136 170h28" stroke="#ffe7a0" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
<path class="ch3e-leap" d="M182 146c6-16 20-24 34-20-6 2-9 5-10 9 5 1 8 3 9 6-9-3-18-2-25 3l-3 6c-1-3-3-4-5-4z" fill="#22304e" stroke="#10283c" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M176 150c3-3 7-3 10 0M206 150c3-3 7-3 10 0" fill="none" stroke="#e8f8ff" stroke-width="2" stroke-linecap="round"/>
<path d="M14 196c14-6 28 6 42 0s28 6 42 0 28 6 42 0 28 6 42 0 28 6 44 0" fill="none" stroke="#bdeeff" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>
<g stroke="#10283c" stroke-width="2.4" stroke-linejoin="round"><rect x="28" y="168" width="14" height="112" fill="#a07a54"/><rect x="118" y="178" width="12" height="102" fill="#a07a54"/>
<path d="M42 192l76 6v14l-76-6zM42 232l76 4v14l-76-4zM42 210l76 30v8l-76-30z" fill="#c69a68"/></g>
<g stroke="#10283c" stroke-width="1.8"><path d="M76 214l-9 36 10-6 4 10 3-38zM82 214l9 36-10-6-4 10-3-38z" fill="#3d8cff"/>
<circle cx="80" cy="210" r="16" fill="#6cb2ff"/><circle cx="80" cy="210" r="9" fill="#3d8cff"/><circle cx="80" cy="210" r="4.5" fill="#ffd23f"/></g>
<path d="M80 194v-6" stroke="#10283c" stroke-width="2"/><circle cx="80" cy="186" r="3" fill="#8a6a4c" stroke="#10283c" stroke-width="1.6"/>
</svg>`;

const CSS = `
#ch3-ending { z-index: 40; }   /* (over the hop-on pill and the buttons; under the turn-your-phone notice) */
#ch3-ending .panel { display: grid; max-height: calc(100dvh - 16px - var(--sat, 0px) - var(--sab, 0px)); overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; border-color: rgba(108, 178, 255, 0.6); }
#ch3-ending .ce-art { display: grid; place-items: center; }
#ch3-ending .ce-art svg { display: block; height: min(220px, 30dvh); width: auto; aspect-ratio: 240 / 300; }
#ch3-ending .ce-art .ch3e-leap { transform-origin: 200px 140px; animation: ch3eleap 3.6s ease-in-out infinite; }
@keyframes ch3eleap { 0%, 100% { transform: translateY(2px) rotate(-4deg); } 50% { transform: translateY(-4px) rotate(4deg); } }
#ch3-ending .kicker { color: #bfe0ff; }
#ch3-ending .quote { margin: 6px 0 0; font-size: 14px; font-style: italic; color: var(--sun, #ffd23f); text-wrap: pretty; }
#ch3-ending .lede { margin: 8px auto 8px; max-width: 46ch; text-wrap: pretty; }
#ch3-ending .ce-stats { display: flex; flex-wrap: wrap; gap: 4px 16px; justify-content: center; margin: 0 0 4px; font-size: 14px; opacity: 0.95; }
#ch3-ending .ce-stats b { color: var(--sun, #ffd23f); }
#ch3-ending .go { width: 100%; }
@media (prefers-reduced-motion: reduce) { #ch3-ending .ce-art .ch3e-leap { animation: none; } }
@media (max-height: 520px) and (orientation: landscape) {
  #ch3-ending .panel { width: min(760px, 100%); grid-template-columns: auto 1fr; column-gap: 16px; align-items: center; text-align: left; padding: 10px 16px 10px 12px; margin: auto; }
  #ch3-ending .ce-art svg { height: min(250px, calc(100dvh - 52px)); }
  #ch3-ending h2 { font-size: 21px; } #ch3-ending .lede { font-size: 13px; line-height: 1.32; margin: 4px 0 5px; max-width: none; } #ch3-ending .quote { font-size: 13px; margin: 2px 0 0; }
  #ch3-ending .ce-stats { justify-content: flex-start; margin: 0 0 5px; font-size: 13px; }
  #ch3-ending .go { margin-top: 0; min-height: 44px; font-size: 19px; }
}
@media (max-height: 340px) and (orientation: landscape) { #ch3-ending .kicker { display: none; } #ch3-ending .lede { font-size: 12.5px; line-height: 1.25; } #ch3-ending .ce-stats { display: none; } }
`;

export function createCh3End(C) {
  const { ch3, hooks, audio } = C;
  if (!document.getElementById('ch3-end-css')) { const st = document.createElement('style'); st.id = 'ch3-end-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div');
  el.id = 'ch3-ending'; el.className = 'overlay hidden'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'ch3-ending-h');
  el.innerHTML = `<div class="panel"><div class="ce-art">${ART}</div><div class="ce-text">
    <div class="kicker">${esc(TEXT.kicker)}</div><h2 id="ch3-ending-h">${esc(TEXT.title)}</h2>
    <p class="quote">&ldquo;${esc(TEXT.quote)}&rdquo;</p>
    <p class="lede">${esc(TEXT.lede)}</p>
    <p class="ce-stats"></p><button class="go" type="button">Keep exploring</button></div></div>`;
  document.body.appendChild(el);
  const btn = el.querySelector('.go'), statsEl = el.querySelector('.ce-stats');
  let active = false, up = false, due = -1;
  const has = (id) => ch3.s.talked.includes(id);
  const remember = (id) => { if (!has(id)) ch3.patch({ talked: [...ch3.s.talked, id] }); };
  const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];
  const fmt = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };
  function stats() {
    const st = ch3.ranch.stallion, best = ch3.ranch.best?.coral, found = (ch3.ranch.snailsGiven?.length || 0) + (ch3.ranch.wandererFound ? 1 : 0);
    const out = [];
    if (st && st.name) out.push(`<span>Your stallion: <b>${esc(st.name)}</b>${COAT_LABEL?.[st.coat] ? ` (${esc(COAT_LABEL[st.coat])})` : ''}</span>`);
    if (best) out.push(`<span>Coral Derby: <b>${ORD[best.place] || best.place}, ${fmt(best.time)}</b></span>`);
    if (found) out.push(`<span>Sea snails found: <b>${found} of 8</b></span>`);
    return out.join('');
  }
  function show() {
    if (up) return;
    up = true; due = -1;
    statsEl.innerHTML = stats();
    el.classList.remove('hidden');
    hooks.pause?.(true);
    audio.newCard?.();
    btn.focus({ preventScroll: true });
    setTimeout(() => { if (up && document.activeElement !== btn) btn.focus({ preventScroll: true }); }, 60);
  }
  function hide() {
    if (!up) return;
    up = false;
    el.classList.add('hidden');
    hooks.pause?.(false);
    remember('ending');
    // the hand-over: the harder derbies are on the board at the pier now
    C.tip?.('tip-board', 'The derby board <small>Harder races at the pier, with Ma Hattie</small>');
  }
  btn.addEventListener('click', (e) => { e.preventDefault(); hide(); });
  window.addEventListener('keydown', (e) => { if (up && e.key === 'Escape') { e.preventDefault(); hide(); } });
  return {
    TEXT,
    begin() {
      active = true;
      // a reload while it was up (or a save left at 'done' before it was read): shown again, a moment into the dive
      if (ch3.s.step === 'done' && ch3.s.derbyWon && !has('ending')) due = 1.2;
    },
    end() { active = false; due = -1; if (up) { up = false; el.classList.add('hidden'); } },
    update(dt) {
      if (!active || due < 0 || dt <= 0) return;
      if (C.parts.story?.open || C.parts.derby?.racing) return;
      due -= dt;
      if (due <= 0) show();
    },
    show, hide,
    get open() { return up; },
  };
}
