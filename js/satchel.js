// The satchel on every map: what you have kept from the chapters, read from the save (relics, ch3.traded).
// On the Rime Coast chapter two's own satchel page (js/ch2story.js) stays, and its "Kept treasures" row asks here
// whether the compass went to Tom Finley and what chapter three added (the hat, saddle, bridle, ribbon). On the reef
// and on Waterville this module draws a page of its own in the journal, shown once anything is kept.
// main.js keeps the save this reads current (setSatchelSave after each load and save). The trade always wins: the
// compass stays greyed ("Traded to Tom Finley") even after a chapter two replay wins it again, until a chapter three
// replay hands it back (the trade lives in ch3, which that replay deletes).
// Art: small original SVGs in the game's flat ink look (thin dark outlines, flat fills, hard bands, one highlight).
import { treasureInline } from './treasures.js';
import { OBJECTS, OBJECT_INFO } from './ch2state.js';

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
let view = null;   // the save, as main.js last read or wrote it
export function setSatchelSave(s) { view = isObj(s) ? s : null; }
const relicsOf = (s) => (isObj(s) && isObj(s.relics) ? s.relics : {});

// the compass went to Tom (ch3.traded); a chapter three replay deletes ch3, and so hands it back
export function compassTraded(s = view) { return !!(isObj(s) && isObj(s.ch3) && s.ch3.traded); }
// chapter three's keepsakes held, in the satchel's order
export const EXTRAS = ['hat', 'saddle', 'bridle', 'ribbon'];
export function keptExtras(s = view) { const r = relicsOf(s); return EXTRAS.filter((k) => r[k]); }
// everything kept, chapter two's first (the order of the story), then chapter three's
export function keptAll(s = view) { const r = relicsOf(s); return [...[...OBJECTS, 'key'].filter((k) => r[k]), ...keptExtras(s)]; }
export const hasHat = (s = view) => !!relicsOf(s).hat;
// the hat is worn unless the Hat toggle took it off (no `look` in the save: on)
export const wearsHat = (s = view) => hasHat(s) && !(isObj(s) && isObj(s.look) && s.look.hat === false);

const INK = '#2a1d17';
export const EXTRA_INFO = {
  hat: { name: 'The Shardbearer\'s hat', line: 'Big, battered, a band of tiny shells. A little big on you. It\'ll do.' },
  saddle: { name: 'Seahorse saddle', line: 'From Tom Finley, for the compass. Made for riding the rolling shores.' },
  bridle: { name: 'Seahorse bridle', line: 'Soft reins for a gentle hand. Treat that critter kind, now.' },
  ribbon: { name: 'Blue ribbon', line: 'The Coral Derby\'s prize. Just a ribbon, and worth every stroke.' },
};
const KEY_LINE = 'Fits nothing under the sea. Its door was back on shore, in Blubber Bay.';
const TRADED_LINE = 'Traded to Tom Finley';
const TRADED_MORE = 'X promised it to Tom long ago. You kept that promise.';
const LINES = {
  compass: 'Still points the one way it knows.',
  tooth: 'The grinning old giant, kept safe for the road ahead.',
  horn: 'Blow it somewhere the ice is sleeping, and see what wakes.',
  lens: 'A little caught sun, for a dark place that needs one.',
  key: 'Fits nothing under the sea. Its door is somewhere back on shore.',
};

export const EXTRA_SVG = {
  hat: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 62c8 9 24 13 42 13s34-4 42-13c-6 2-14 3-20 3H28c-6 0-14-1-20-3z" fill="#8a5a2e" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
    + `<path d="M28 64c-2-14 0-30 8-38 4-4 9-4 14 2 5-6 10-6 14-2 8 8 10 24 8 38z" fill="#b98247" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
    + '<path d="M50 28c-1 8-1 18 0 30" fill="none" stroke="#8a5a2e" stroke-width="2.2" stroke-linecap="round"/><path d="M32 62c-1-10 0-22 5-31" fill="none" stroke="#d6a36a" stroke-width="3" stroke-linecap="round"/>'
    + `<path d="M28.6 56c14 3 28 3 42.8 0l.4 7c-15 3-29 3-43.6 0z" fill="#4a2e1d" stroke="${INK}" stroke-width="2"/>`
    + `<g stroke="${INK}" stroke-width="1.2"><circle cx="36" cy="60" r="2.4" fill="#f6e3d0"/><circle cx="44" cy="61" r="2.4" fill="#ffb6a6"/><circle cx="52" cy="61.4" r="2.4" fill="#ffd9a0"/><circle cx="60" cy="61" r="2.4" fill="#f6e3d0"/><circle cx="67" cy="60" r="2.4" fill="#ffb6a6"/></g></svg>`,
  saddle: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 46c10-4 20 6 36 6s26-12 36-8c-2 12-12 24-36 24S16 58 14 46z" fill="#a0612f" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
    + `<path d="M22 50c8 2 16 8 28 8s20-6 28-8c-3 7-12 12-28 12s-25-5-28-12z" fill="#c47b3d"/><path d="M78 44c4-10 2-18-4-22-3 4-3 10 0 14" fill="#a0612f" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
    + `<path d="M36 64v14M64 64v14" stroke="${INK}" stroke-width="2.4"/><rect x="30" y="76" width="12" height="7" rx="3" fill="#e0b04a" stroke="${INK}" stroke-width="2"/><rect x="58" y="76" width="12" height="7" rx="3" fill="#e0b04a" stroke="${INK}" stroke-width="2"/>`
    + '<path d="M26 52c8 3 16 6 24 6" fill="none" stroke="#e8a866" stroke-width="2.6" stroke-linecap="round"/><circle cx="50" cy="58" r="3" fill="#ffd766" stroke="#5d4214" stroke-width="1.4"/></svg>',
  bridle: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 24c10-6 30-6 40 0M30 24c-6 14-4 34 6 44M70 24c6 14 4 34-6 44M36 68c8 4 20 4 28 0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`
    + '<path d="M30 24c10-6 30-6 40 0M30 24c-6 14-4 34 6 44M70 24c6 14 4 34-6 44M36 68c8 4 20 4 28 0" fill="none" stroke="#7a4a22" stroke-width="4" stroke-linecap="round"/>'
    + `<path d="M36 68c-8 10-12 18-10 26M64 68c8 10 12 18 10 26" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M36 68c-8 10-12 18-10 26M64 68c8 10 12 18 10 26" fill="none" stroke="#c47b3d" stroke-width="2.4" stroke-linecap="round"/>`
    + `<circle cx="36" cy="68" r="5" fill="#e9c46a" stroke="${INK}" stroke-width="2"/><circle cx="64" cy="68" r="5" fill="#e9c46a" stroke="${INK}" stroke-width="2"/><circle cx="50" cy="20" r="4" fill="#9fdcff" stroke="${INK}" stroke-width="1.8"/></svg>`,
  ribbon: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M40 54l-12 36 10-5 6 10 8-36zM60 54l12 36-10-5-6 10-8-36z" fill="#2f6fd6" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
    + `<circle cx="50" cy="40" r="24" fill="#3d86f0" stroke="${INK}" stroke-width="2.4"/><circle cx="50" cy="40" r="15" fill="#f4f0e6" stroke="${INK}" stroke-width="2"/>`
    + '<path d="M50 30l3 6.4 7 .8-5.2 4.8 1.4 7L50 45.6 43.8 49l1.4-7L40 37.2l7-.8z" fill="#ffd23f" stroke="#a86f00" stroke-width="1.4" stroke-linejoin="round"/><path d="M33 30c3-5 8-8 13-9" fill="none" stroke="#9cc6ff" stroke-width="3" stroke-linecap="round"/></svg>',
};
const KEY_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="30" cy="34" r="17" fill="#c9a25a" stroke="#5d4214" stroke-width="4"/><circle cx="30" cy="34" r="8" fill="#2a4a6e" stroke="#5d4214" stroke-width="3"/><path d="M30 28l2.4 4.4h-4.8z" fill="#ffd766"/><path d="M42 46l34 34" stroke="#5d4214" stroke-width="12" stroke-linecap="round"/><path d="M42 46l34 34" stroke="#c9a25a" stroke-width="6" stroke-linecap="round"/><path d="M64 68l-8 8M72 76l-6 6" stroke="#5d4214" stroke-width="8" stroke-linecap="round"/><path d="M64 68l-8 8M72 76l-6 6" stroke="#c9a25a" stroke-width="3.5" stroke-linecap="round"/><path d="M19 26c3-4 7-6 11-6" fill="none" stroke="#fff3c4" stroke-width="3" stroke-linecap="round"/></svg>';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// the satchel's look, injected once (the Rime Coast's chapter-two page uses the same rows)
const CSS = `
.sat-kept { padding: 10px 12px 12px; border-radius: 18px; background: rgba(255, 210, 63, 0.1); box-shadow: inset 0 0 0 2px rgba(255, 210, 63, 0.4); }
.sat-kept h4 { margin: 0 0 8px; font-size: 15px; }
.sat-kept h4 small { font-weight: normal; opacity: 0.75; margin-left: 4px; }
.sat-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
.sat-it { display: flex; align-items: center; gap: 9px; padding: 6px 9px 6px 6px; border-radius: 13px; background: rgba(255, 255, 255, 0.08); box-shadow: inset 0 0 0 1.5px rgba(255, 215, 102, 0.25); }
.sat-it .sat-ic { flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 11px; background: radial-gradient(circle at 50% 45%, #fff8e2, #f3dfb0 70%, #e3c58a); }
.sat-it.key .sat-ic { background: radial-gradient(circle at 50% 45%, #eaf6ff, #b9dcf2 70%, #8fbfe0); }
.sat-it.ch3 .sat-ic { background: radial-gradient(circle at 50% 45%, #fff6e8, #f6d7b0 70%, #e7b987); }
.sat-it .sat-ic svg { width: 80%; height: 80%; }
.sat-it .sat-tx { display: flex; flex-direction: column; gap: 1px; min-width: 0; font-size: 13px; line-height: 1.25; }
.sat-it .sat-tx small { font-size: 12px; opacity: 0.8; }
.sat-it.traded { background: rgba(255, 255, 255, 0.04); box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.14); }
.sat-it.traded .sat-ic { background: rgba(200, 210, 225, 0.35); }
.sat-it.traded .sat-ic svg { opacity: 0.45; filter: grayscale(1); }
.sat-it.traded .sat-tx b { opacity: 0.7; }
.sat-it .sat-tag { align-self: flex-start; margin-top: 2px; padding: 1px 7px; border-radius: 999px; font-size: 11.5px; font-weight: 700; background: rgba(255, 255, 255, 0.14); color: #ffe2b8; }
.jtab.t-satchel i { background: #e0a93c; border-color: #fff; }
`;
function ensureCss() {
  if (typeof document === 'undefined' || document.getElementById('satchel-css')) return;
  const st = document.createElement('style'); st.id = 'satchel-css'; st.textContent = CSS; document.head.appendChild(st);
}

// one compact line for a kept thing (the Rime's "Kept treasures" row calls this too, with its own lines)
export function keptItem(id, line, s = view) {
  ensureCss();
  if (id === 'compass' && compassTraded(s)) {
    return `<div class="sat-it traded" aria-label="Brass compass: traded to Tom Finley"><span class="sat-ic">${treasureInline('compass')}</span>`
      + `<span class="sat-tx"><b>${esc(OBJECT_INFO.compass.name)}</b><span class="sat-tag">${TRADED_LINE}</span><small>${esc(TRADED_MORE)}</small></span></div>`;
  }
  const ex = EXTRA_INFO[id];
  const svg = ex ? EXTRA_SVG[id] : id === 'key' ? KEY_SVG : treasureInline(id);
  const name = ex ? ex.name : id === 'key' ? 'The Shardbearer\'s key' : OBJECT_INFO[id]?.name || id;
  return `<div class="sat-it${ex ? ' ch3' : ''}${id === 'key' ? ' key' : ''}" data-relic="${esc(id)}"><span class="sat-ic">${svg}</span><span class="sat-tx"><b>${esc(name)}</b><small>${esc(line ?? (ex ? ex.line : LINES[id] || ''))}</small></span></div>`;
}
// the key's line once its door is found (after the trade)
export const keyLine = (s = view) => (compassTraded(s) || hasHat(s) ? KEY_LINE : null);

// The journal page on the reef and on Waterville: everything kept, in one row (the Rime Coast keeps chapter two's page)
export function createSatchel(hud, getSave, mapId) {
  ensureCss();
  const kept = () => keptAll(getSave());
  hud.addTab?.({
    id: 'satchel', name: 'Satchel', map: mapId,
    hidden: () => kept().length === 0,   // (nothing kept yet: no tab)
    count: () => `${kept().filter((k) => !(k === 'compass' && compassTraded(getSave()))).length} kept`,
    head: () => '<h3>The satchel</h3><span>What you keep from chapter to chapter</span>',
    render() {
      const s = getSave(), list = kept();
      if (!list.length) return '<div class="jnote"><b>Nothing in here yet.</b> Things worth keeping turn up as the story goes on.</div>';
      const note = compassTraded(s)
        ? '<div class="jnote"><b>A promise kept.</b> The compass went to Tom Finley, as the Shardbearer always meant it to. The rest stays with you.</div>'
        : '<div class="jnote"><b>The Shardbearer\'s things.</b> They stay in your satchel for the chapters to come.</div>';
      return note + '<section class="sat-kept" aria-label="Kept"><h4>Kept <small>from every chapter</small></h4><div class="sat-row">'
        + list.map((k) => keptItem(k, k === 'key' ? keyLine(s) ?? undefined : undefined, s)).join('') + '</div></section>';
    },
  });
}
