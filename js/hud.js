// Everything drawn over the 3D view: meters, buttons, the journal.
import { SPECIES, TAGS_NEEDED, fmtGrams } from './fish.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ICON_SHAPE = {
  pipkin: [15, 6], dabble: [11, 13], zebra: [12, 10], lantern: [14, 9], tuck: [17, 6], puff: [12, 12], ribbon: [19, 4], grouper: [16, 12], comet: [18, 6],
};
// The six newer creatures each have a drawing of their own (all filled shapes, so the 'not found yet' silhouette still reads).
const EDGE = 'stroke="rgba(6,34,74,.35)" stroke-width="1"';
function squidIcon(sp, deep) {
  // side on: the mantle tip to the left, two fins on it, a big eye, arms and two long tentacles trailing right
  const pale = deep ? sp.accent : '#ffd9a8', fin = deep ? '#7d4fe0' : '#ffb07a';
  const fins = deep
    ? `<path d="M3 17 L10 4.500 C15 6 19 9 21 12.500 L8 14 Z" fill="${fin}"/><path d="M3 17 L10 29.500 C15 28 19 25 21 21.500 L8 20 Z" fill="${fin}"/>`
    : `<path d="M4 17 L10 6 C13 7 15.500 9.500 16.500 12.500 L8 14.500 Z" fill="${fin}"/><path d="M4 17 L10 28 C13 27 15.500 24.500 16.500 21.500 L8 19.500 Z" fill="${fin}"/>`;
  const dots = deep ? [[11, 15.500], [16, 19.500], [21, 14.500], [25, 19]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="${sp.accent}"/>`).join('') : [[12, 15], [18, 20], [22, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#e0603a"/>`).join('');
  return `<svg viewBox="0 0 48 34" aria-hidden="true">${fins}`
    + `<path d="M36 15 C40 13 43 14.500 47 12.500 C44.500 16.500 40 16.500 36 17 Z" fill="${sp.main}"/><path d="M36 17 C40 17.500 43.500 20 47 19.500 C43.500 22.500 40 20.500 36 19 Z" fill="${sp.main}"/><path d="M35 19 C38 22 42 22 44.500 25 C41 25.500 37 23.500 34.500 20.500 Z" fill="${sp.main}"/>`
    + `<path d="M35 18.500 C39 22.500 41 26.500 39.500 30.500 L38.300 30 C39.500 26.500 37.500 23 34 20 Z" fill="${sp.main}"/><ellipse cx="38.800" cy="30.300" rx="1.700" ry="2.800" fill="${pale}" transform="rotate(18 38.800 30.300)"/>`
    + `<path d="M3 17 C8 9.500 20 8 29 11.500 L29 22.500 C20 26 8 24.500 3 17 Z" fill="${sp.main}" ${EDGE}/>${dots}`
    + `<circle cx="32.500" cy="17" r="5.300" fill="${sp.main}" ${EDGE}/><circle cx="33" cy="16.300" r="3.300" fill="#fff"/><circle cx="33.700" cy="16.300" r="1.800" fill="#141820"/></svg>`;
}
const NEW_ICON = {
  squib: (sp) => squidIcon(sp, false),
  jetter: (sp) => squidIcon(sp, true),
  // from above: a flat oval with a pale fringe, a fan of a tail, and both eyes on the same side
  flapjack: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M11 17 L2 10.500 C4 14.500 4 19.500 2 23.500 Z" fill="${sp.accent}"/><ellipse cx="27" cy="17" rx="18" ry="12.500" fill="#fff3cf"/><ellipse cx="27" cy="17" rx="15" ry="9.500" fill="${sp.main}" ${EDGE}/>`
    + [[18, 14, 1.6], [23, 21, 1.3], [28, 12.500, 1.2], [31, 21.500, 1.5], [16, 19.500, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${sp.accent}"/>`).join('')
    + `<circle cx="35" cy="13.500" r="3" fill="#fff" ${EDGE}/><circle cx="35.600" cy="13.500" r="1.500" fill="#141820"/><circle cx="37" cy="19.500" r="2.600" fill="#fff" ${EDGE}/><circle cx="37.600" cy="19.500" r="1.300" fill="#141820"/></svg>`,
  // a needle: all beak and stripe, fins set far back
  zip: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M9 17 L2 10.500 L5 17 L2 23.500 Z" fill="${sp.accent}"/><path d="M12 15 L16 10 L20 15 Z" fill="${sp.accent}"/><path d="M12 19 L16 24 L20 19 Z" fill="${sp.accent}"/>`
    + `<path d="M7 17 C13 13.800 29 13.500 36 15.300 L47 17 L36 18.700 C29 20.500 13 20.200 7 17 Z" fill="${sp.main}" ${EDGE}/><rect x="10" y="16.300" width="29" height="1.400" rx="0.700" fill="${sp.accent}"/>`
    + `<circle cx="33.500" cy="16.600" r="2.500" fill="#fff"/><circle cx="34" cy="16.600" r="1.500" fill="#141820"/></svg>`,
  // from above: a diamond of wings with pale patches, and a whip of a tail
  ray: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M16 16 L1 17 L16 18 Z" fill="#27407e"/><path d="M42 17 C38 11 32 5.500 24 2.500 C23 9 19 14 13 17 C19 20 23 25 24 31.500 C32 28.500 38 23 42 17 Z" fill="${sp.main}" ${EDGE}/>`
    + [[27, 9.500, 2], [27, 24.500, 2], [22.500, 14, 1.6], [22.500, 20, 1.6], [31, 17, 2.2], [33, 12.500, 1.3], [33, 21.500, 1.3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${sp.accent}"/>`).join('')
    + `<circle cx="37.500" cy="14.800" r="1.400" fill="#141820"/><circle cx="37.500" cy="19.200" r="1.400" fill="#141820"/></svg>`,
  // a round sleepy head, eyes shut, whiskers, and an eel's tail with a frill
  dozer: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M4 16 C10 9 20 5.500 29 6.500 L29 10 C20 10 11 12.500 4 16 Z" fill="${sp.accent}"/><path d="M4 18 C10 25 20 28.500 29 27.500 L29 24 C20 24 11 21.500 4 18 Z" fill="${sp.accent}"/>`
    + `<path d="M42 14.500 C45 12.500 46.500 10 47 7 C47.500 11.500 46 14.500 43 16.500 Z" fill="${sp.accent}"/><path d="M42 19.500 C45 21.500 46.500 24 47 27 C47.500 22.500 46 19.500 43 17.500 Z" fill="${sp.accent}"/>`
    + `<path d="M2 17 C9 12.500 19 9 30 8.500 C38 8.500 44 12 44 17 C44 22 38 25.500 30 25.500 C19 25 9 21.500 2 17 Z" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M33 14 C34.500 16 37.500 16 39 14 C38 17.300 34 17.300 33 14 Z" fill="#b8594c"/><circle cx="37.500" cy="20" r="2.200" fill="#ffb3a6"/></svg>`,
};
export function fishIcon(sp) {
  if (NEW_ICON[sp.id]) return NEW_ICON[sp.id](sp);
  const [rx, ry] = ICON_SHAPE[sp.id];
  const cx = 27, cy = 17, tx = cx - rx + 2;
  let extra = '';
  if (sp.id === 'zebra') extra = [-5, 0, 5].map((d) => `<rect x="${cx + d - 1.2}" y="${cy - ry + 1.5}" width="2.4" height="${ry * 2 - 3}" rx="1.2" fill="${sp.accent}"/>`).join('');
  if (sp.id === 'dabble') extra = `<rect x="${cx - 2}" y="${cy - ry + 1}" width="4" height="${ry * 2 - 2}" rx="2" fill="${sp.accent}"/>`;
  if (sp.id === 'lantern') extra = `<path d="M${cx + 8} ${cy - 7} q4 -8 9 -5" stroke="${sp.main}" stroke-width="1.5" fill="none"/><circle cx="${cx + 17}" cy="${cy - 11}" r="3" fill="${sp.accent}"/>`;
  if (sp.id === 'tuck') extra = `<ellipse cx="${cx - 4}" cy="${cy - 8}" rx="5" ry="2.5" fill="${sp.accent}" transform="rotate(-25 ${cx - 4} ${cy - 8})"/><ellipse cx="${cx + 3}" cy="${cy + 8}" rx="5" ry="2.5" fill="${sp.accent}" transform="rotate(20 ${cx + 3} ${cy + 8})"/>`;
  if (sp.id === 'puff') extra = [0, 60, 120, 180, 240, 300].map((a) => `<circle cx="${cx + Math.cos((a * Math.PI) / 180) * 13}" cy="${cy + Math.sin((a * Math.PI) / 180) * 13}" r="1.6" fill="#ff5fa2"/>`).join('');
  if (sp.id === 'grouper') extra = `<circle cx="${cx - 4}" cy="${cy - 3}" r="3" fill="${sp.accent}"/><circle cx="${cx + 3}" cy="${cy + 5}" r="2" fill="${sp.accent}"/>`;
  if (sp.id === 'comet') extra = `<rect x="${cx - 14}" y="${cy - 1.2}" width="26" height="2.4" rx="1.2" fill="${sp.accent}"/>`;
  const tailFill = sp.id === 'zebra' ? '#ffd84d' : sp.id === 'dabble' ? '#4dc3ff' : sp.accent;
  return `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M${tx} ${cy} L${tx - 9} ${cy - Math.max(5, ry * 0.8)} L${tx - 6} ${cy} L${tx - 9} ${cy + Math.max(5, ry * 0.8)} Z" fill="${tailFill}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${sp.main}" stroke="rgba(6,34,74,.35)" stroke-width="1"/>${extra}<circle cx="${cx + rx - 5}" cy="${cy - 2}" r="2" fill="#141820"/></svg>`;
}

const ICON = {
  snorkel: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="11" width="20" height="11" rx="5" fill="#ff5fa2"/><rect x="7" y="13.5" width="14" height="6" rx="3" fill="#aef0ff"/><path d="M24 20 q5 0 5 -5 V5" fill="none" stroke="#ff5fa2" stroke-width="3.2" stroke-linecap="round"/><rect x="26.6" y="2" width="4.8" height="5" rx="2" fill="#fff"/></svg>`,
  scuba: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="9" y="7" width="14" height="22" rx="7" fill="#ffd23f"/><rect x="13" y="2" width="6" height="6" rx="2" fill="#9aa7b5"/><rect x="7" y="14" width="18" height="3.4" rx="1.7" fill="#17c3b2"/><rect x="7" y="21" width="18" height="3.4" rx="1.7" fill="#17c3b2"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`,
};

// ---------- the journal: which water each creature belongs to, and the small drawings its pages use ----------
export const ZONES = [
  { id: 'sunlit', name: 'Sunlit', where: 'the sunlit shallows', from: 0, to: 15 },
  { id: 'twilight', name: 'Twilight', where: 'the twilight water', from: 15, to: 45 },
  { id: 'dark', name: 'The dark', where: 'the dark', from: 45, to: 75 },
  { id: 'midnight', name: 'Midnight', where: 'the midnight water', from: 75, to: 100 },
];
const RARITY_RANK = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4 };
const overlap = (sp, z) => Math.max(0, Math.min(sp.band[1], z.to) - Math.max(sp.band[0], z.from));
// the zone most of its range lies in (its page is coloured for it), and every zone a fair part of its range reaches
const homeZone = (sp) => ZONES.reduce((best, z) => (overlap(sp, z) > overlap(sp, best) ? z : best), ZONES[0]);
const livesIn = (sp, z) => overlap(sp, z) >= 0.25 * (sp.band[1] - sp.band[0]);
const MEDAL = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h4l1.500 6h-3.500zM17 2h-4l-1.500 6h3.500z" fill="#ff5fa2"/><circle cx="12" cy="14.500" r="7" fill="#ffd23f" stroke="#c98a00" stroke-width="1.400"/><path d="M12 10.300l1.300 2.700 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4z" fill="#fff6c9"/></svg>';
const GAUGE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v15" stroke="#2b7be0" stroke-width="2.600" stroke-linecap="round"/><path d="M6.500 13.500l5.500 6 5.500-6" fill="none" stroke="#2b7be0" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 3.500c2-1.300 3.500-1.300 5.300 0s3.400 1.300 5.400 0 3.300-1.300 5.300 0" fill="none" stroke="#5fd0f0" stroke-width="2.200" stroke-linecap="round"/></svg>';
const ZBAR = '<i class="z1"></i><i class="z2"></i><i class="z3"></i><i class="z4"></i>';

export function createHud() {
  const el = {
    hud: $('hud'), score: $('score'), combo: $('combo'), air: $('air'), airfill: $('airfill'), airnum: $('airnum'),
    cards: $('cards'), depthmark: $('depthmark'), depthnum: $('depthnum'), limit: $('limit'), vignette: $('vignette'),
    lock: $('lock'), ring: $('lock').querySelector('.ring'), pips: $('pips'), lockname: $('lockname'), arrow: $('arrow'),
    toasts: $('toasts'), hint: $('hint'), outfit: $('outfit'), outfitIcon: $('outfit-icon'), outfitName: $('outfit-name'),
    sound: $('sound'), charge: $('charge'), btnA: $('btnA'), btnB: $('btnB'),
    title: $('title'), journal: $('journal'), jgrid: $('jgrid'), jcount: $('jcount'), jbarfill: $('jbarfill'), jtabs: $('jtabs'), jsection: $('jsection'), jscroll: $('jscroll'), jdetail: $('jdetail'), menu: $('menu'),
  };
  $('art-snorkel').innerHTML = ICON.snorkel;
  $('art-scuba').innerHTML = ICON.scuba;
  el.pips.innerHTML = '<i></i>'.repeat(TAGS_NEEDED);
  const pipEls = [...el.pips.children];
  // Two things this file adds to the page itself: the dark that closes in with the pressure, and the
  // name of each layer of water as you first sink into it.
  const pressure = document.createElement('div');
  pressure.id = 'pressure';
  pressure.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 46%, rgba(0,2,10,0) 38%, rgba(0,2,10,0.5) 74%, rgba(0,1,6,0.92) 100%)';
  el.hud.insertBefore(pressure, el.hud.firstChild);
  const zoneEl = document.createElement('div');
  zoneEl.id = 'zone';
  zoneEl.setAttribute('aria-live', 'polite');
  zoneEl.style.cssText = 'position:absolute;left:0;right:0;top:27%;text-align:center;pointer-events:none;opacity:0;color:#fff;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;font-size:clamp(20px,3.6vw,34px);text-shadow:0 2px 14px rgba(0,10,40,0.85),0 0 2px rgba(0,10,40,0.9)';
  zoneEl.innerHTML = '<span></span><div style="font-size:0.5em;font-weight:600;letter-spacing:0.3em;opacity:0.85;margin-top:2px"></div>';
  el.hud.insertBefore(zoneEl, el.toasts);
  // pearl shells: the total lives in the menu beside the score, and shows by the air bar for a moment when one is picked up
  const SHELL = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:1.25em;height:1.25em;vertical-align:-0.28em"><path d="M12 2.5c5.6 0 9.5 4.1 9.5 9.3 0 5.4-4.2 9.7-9.6 9.7-4.9 0-8.6-3.6-8.6-8.2 0-.9.2-1.8.5-2.6l-1.6-2 3-.6C6.9 4.7 9.2 2.5 12 2.5z" fill="#a66bff" stroke="#5b2fb0" stroke-width="1.2" stroke-linejoin="round"/><path d="M12.200 17.300c-2.600 0-4.500-1.900-4.500-4.300 0-2.200 1.700-3.900 3.900-3.900 1.800 0 3.200 1.400 3.200 3.100 0 1.400-1.100 2.500-2.500 2.500-1 0-1.800-.8-1.800-1.800" fill="none" stroke="#f1dcff" stroke-width="1.500" stroke-linecap="round"/><circle cx="16.800" cy="7.200" r="1.300" fill="#f6e9ff"/></svg>';
  const BAIT = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:1.25em;height:1.25em;vertical-align:-0.28em"><path d="M3 10.500 L7 4 L10 7 Z M3 13.500 L7 20 L10 17 Z" fill="#ffb07a"/><path d="M2 12 C5 7 11 6 15 8 L15 16 C11 18 5 17 2 12 Z" fill="#ff8a5c" stroke="#b34a26" stroke-width="1.100" stroke-linejoin="round"/><path d="M18 11 C20 10 21 10.500 23 9.500 C21.500 12 19.500 12 18 12.500 Z M18 12.500 C20 13 21.500 14.500 23 14.500 C21 16 19.500 15 18 14 Z M17.500 14 C19 16 19.500 18 19 20 C17.500 18.500 17.500 16.500 16.500 15 Z" fill="#ff8a5c"/><circle cx="16.500" cy="12" r="2.900" fill="#ff8a5c" stroke="#b34a26" stroke-width="1.100"/><circle cx="16.800" cy="11.700" r="1.500" fill="#fff"/><circle cx="17.100" cy="11.700" r="0.800" fill="#141820"/></svg>';
  const shellBox = document.createElement('div');
  shellBox.id = 'shellbox'; shellBox.className = 'pill';
  shellBox.setAttribute('aria-label', 'Pearl shells');
  shellBox.innerHTML = '<span class="v">' + SHELL + '<span id="shellnum">0</span></span><span class="unit">shells</span>';
  el.hud.appendChild(shellBox);
  const shellPop = document.createElement('div');
  shellPop.id = 'shellpop';
  shellPop.style.cssText = 'position:absolute;left:calc(10px + var(--sal, 0px));top:calc(48px + var(--sat, 0px));display:flex;align-items:center;gap:6px;padding:4px 12px 4px 8px;border-radius:999px;background:rgba(38,14,84,0.55);border:1.5px solid rgba(214,180,255,0.55);color:#fff;font-weight:700;font-size:17px;font-variant-numeric:tabular-nums;pointer-events:none;opacity:0;transform:translateY(-6px);transition:opacity 0.25s, transform 0.25s';
  shellPop.innerHTML = SHELL + '<span id="shellpopnum">0</span><span id="shellplus" style="color:#ffd9f2;font-size:14px"></span>';
  el.hud.appendChild(shellPop);
  // squid caught for bait: the total lives in the menu beside the shells (main.js moves it there with the others)
  const baitBox = document.createElement('div');
  baitBox.id = 'baitbox'; baitBox.className = 'pill';
  baitBox.setAttribute('aria-label', 'Squid bait');
  baitBox.innerHTML = '<span class="v">' + BAIT + '<span id="baitnum">0</span></span><span class="unit">bait</span>';
  el.hud.appendChild(baitBox);
  // ink in the eyes: a dark blot over the view, under the meters and buttons. It is drawn once and only ever scaled and faded,
  // so it costs next to nothing: one big blot in the middle and smaller ones round it that let go first, edge inward.
  const inkEl = document.createElement('div');
  inkEl.id = 'inkblind';
  inkEl.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0;display:none';
  const BLOT = 'radial-gradient(circle, rgba(8,5,18,0.985) 0, rgba(8,5,18,0.985) 44%, rgba(13,8,28,0.9) 53%, rgba(13,8,28,0) 66%)';
  // [left %, top %, size vmax, lets go when the blindness has fallen to this]
  const BLOTS = [[50, 50, 150, 0], [14, 22, 62, 0.62], [86, 24, 58, 0.7], [12, 80, 60, 0.56], [88, 78, 64, 0.66], [52, 6, 56, 0.5], [40, 96, 58, 0.46], [33, 38, 70, 0.3], [68, 64, 74, 0.38]];
  inkEl.innerHTML = BLOTS.map(([x, y, d]) => `<i style="position:absolute;left:${x}%;top:${y}%;width:${d}vmax;height:${d}vmax;margin:${-d / 2}vmax 0 0 ${-d / 2}vmax;border-radius:50%;background:${BLOT};will-change:transform"></i>`).join('');
  el.hud.insertBefore(inkEl, pressure.nextSibling);
  const blotEls = [...inkEl.children];
  let shellTimer = 0;
  let zoneAnim = null;
  let last = {};
  const set = (key, value, apply) => { if (last[key] !== value) { last[key] = value; apply(value); } };

  // ---------- the journal: a field guide with a page for every creature ----------
  let portraits = null;   // js/portrait.js: stills of the 3D models, and one that turns in the detail view
  const J = { counts: {}, records: {}, firstDepth: {}, fresh: new Set(), bait: 0, tab: 'all', sort: 'depth', list: [], detail: null, closeT: 0 };
  const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const TABS = [{ id: 'all', name: 'All' }, ...ZONES, { id: 'squid', name: 'Squid' }];
  const SORTS = { depth: 'Shallowest first', rarity: 'Rarest first', found: 'Found first' };
  const inTab = (sp, tab) => (tab === 'all' ? true : tab === 'squid' ? !!sp.bait : livesIn(sp, ZONES.find((z) => z.id === tab)));
  const found = (sp) => (J.counts[sp.id] || 0) > 0;
  const m = (n) => n.toLocaleString('en-US');
  function picture(sp) {
    let url = null;
    try { url = portraits ? portraits.get(sp.id) : null; } catch (_) { url = null; }
    return url ? `<img class="pimg" src="${url}" alt="" draggable="false">` : fishIcon(sp);
  }
  // your heaviest catch, and where it sits between the lightest and heaviest this kind grows
  function recordBlock(sp) {
    const rec = J.records[sp.id] || 0, at = Math.min(1, Math.max(0, (rec - sp.wMin) / (sp.wMax - sp.wMin)));
    return `<div class="rec${rec ? '' : ' none'}"><div class="rtop">${MEDAL}<span class="lbl">Record</span><b>${rec ? fmtGrams(rec) : 'not weighed yet'}</b></div>`
      + `<div class="wbar"><i style="width:${(at * 100).toFixed(1)}%"></i>${rec ? `<u style="left:${(at * 100).toFixed(1)}%"></u>` : ''}</div>`
      + `<div class="ends"><span>${fmtGrams(sp.wMin)}</span><span>${fmtGrams(sp.wMax)}</span></div></div>`;
  }
  // the depths it lives at, marked on the whole dive from the surface to 100 m
  function depthBlock(sp) {
    return `<div class="dep"><div class="rtop">${GAUGE}<span class="lbl">Depth</span><b>${sp.band[0]} to ${sp.band[1]} m</b></div>`
      + `<div class="zbar">${ZBAR}<u style="left:${sp.band[0]}%;width:${sp.band[1] - sp.band[0]}%"></u></div>`
      + `<div class="ends"><span>surface</span><span>100 m</span></div></div>`;
  }
  const baitNote = `<span class="baitnote">${BAIT}+1 bait each</span>`;
  function cardHTML(sp) {
    const n = J.counts[sp.id] || 0, fresh = J.fresh.has(sp.id);
    // an unfound one gives away only a zone: the section being read, or else the one most of its range lies in
    const z = (!n && ZONES.find((zn) => zn.id === J.tab)) || homeZone(sp);
    if (!n) {
      return `<article class="jcard unknown z-${z.id}" data-id="${sp.id}" role="button" tabindex="0" aria-label="Not found yet: something in ${z.where}">`
        + `<div class="jport">${picture(sp)}</div>`
        + `<div class="jbody"><div class="n">???</div><div class="m">Somewhere in ${z.where}, ${z.from} to ${z.to} m</div>${z.from >= 12 ? '<div class="need">Needs the Scuba Suit</div>' : ''}</div></article>`;
    }
    return `<article class="jcard z-${z.id}${fresh ? ' fresh' : ''}" data-id="${sp.id}" role="button" tabindex="0" aria-label="${esc(sp.name)}: open the full page">`
      + `<div class="jport">${picture(sp)}<span class="jzone">${z.name}</span>${fresh ? '<span class="jnew">NEW</span>' : ''}</div>`
      + `<div class="jbody"><div class="jname"><span class="n">${esc(sp.name)}</span><span class="r ${sp.rarity}">${sp.rarity}</span></div>`
      + `<div class="m"><span>${esc(sp.habitat)}</span><span>Caught ${m(n)}</span><span>${sp.pts} pts</span>${sp.bait ? baitNote : ''}</div>`
      + `<div class="jfacts">${recordBlock(sp)}${depthBlock(sp)}</div>`
      + `<p class="d">${esc(sp.blurb)}</p><p class="d tip"><b>Tip</b>${esc(sp.tip)}</p></div></article>`;
  }
  function renderTabs() {
    el.jtabs.innerHTML = TABS.map((t) => {
      const all = SPECIES.filter((sp) => inTab(sp, t.id)), got = all.filter(found).length;
      const fresh = all.some((sp) => J.fresh.has(sp.id));
      return `<button type="button" class="jtab t-${t.id}${t.id === J.tab ? ' on' : ''}${fresh ? ' fresh' : ''}" data-tab="${t.id}" aria-pressed="${t.id === J.tab}"><i></i>${t.name}${t.id === 'all' ? '' : `<small>${got}/${all.length}</small>`}</button>`;
    }).join('');
    moreTabs();
  }
  // more sections than fit: the row fades at its right edge until it is scrolled to the end
  function moreTabs() { el.jtabs.classList.toggle('more', el.jtabs.scrollWidth - el.jtabs.clientWidth - el.jtabs.scrollLeft > 6); }
  el.jtabs.addEventListener('scroll', moreTabs, { passive: true });
  function renderList() {
    const all = SPECIES.filter((sp) => inTab(sp, J.tab));
    const list = all.slice();
    if (J.sort === 'rarity') list.sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || a.index - b.index);
    if (J.sort === 'found') list.sort((a, b) => found(b) - found(a) || a.index - b.index);
    J.list = list.map((sp) => sp.id);
    const got = all.filter(found).length, zone = ZONES.find((z) => z.id === J.tab);
    const head = J.tab === 'all' ? ['Every creature', `${all.length} kinds, from the surface to the trench`]
      : J.tab === 'squid' ? ['Squid & bait', `${got} of ${all.length} found`]
        : [zone.name, `${zone.from} to ${zone.to} m &middot; ${got} of ${all.length} found`];
    el.jsection.innerHTML = `<div class="jsec"><h3>${head[0]}</h3><span>${head[1]}</span></div><button type="button" id="jsort" aria-label="Change the order">${SORTS[J.sort]}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v15m0 0l-3.500-4m3.500 4l3.500-4M17 20V5m0 0l-3.500 4m3.500-4l3.500 4" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    const bait = J.tab !== 'squid' ? '' : `<div class="jbait"><div class="count">${BAIT}<b>${m(J.bait)}</b><span>bait</span></div>`
      + '<p><b>Every squid you catch is kept as bait, one each.</b> They paint themselves to match the water: watch for a shimmer with eyes, break the disguise with the headlamp or a bubble ring, and mind the ink.</p></div>';
    const note = SPECIES.some(found) ? '' : '<div class="jnote"><b>No pages yet.</b> Every kind of creature you catch gets a page here, with your heaviest catch. Chase one down and DASH into it.</div>';
    el.jgrid.innerHTML = note + bait + list.map(cardHTML).join('');
  }
  function renderHead() {
    const got = SPECIES.filter(found).length;
    el.jcount.textContent = `${got} of ${SPECIES.length} found`;
    el.jbarfill.style.width = (got / SPECIES.length) * 100 + '%';
    el.jbarfill.parentElement.classList.toggle('full', got === SPECIES.length);
  }
  function closeDetail() {
    if (!J.detail) return;
    J.detail = null;
    portraits?.stop();
    el.jdetail.classList.add('hidden');
    el.jdetail.innerHTML = '';
  }
  function openDetail(id) {
    const sp = SPECIES.find((s) => s.id === id);
    if (!sp) return;
    J.detail = id;
    const n = J.counts[sp.id] || 0, fresh = J.fresh.has(sp.id), at = J.list.indexOf(id), first = J.firstDepth[sp.id];
    const z = (!n && ZONES.find((zn) => zn.id === J.tab)) || homeZone(sp);
    const nav = J.list.length > 1 ? `<button type="button" class="dnav prev" data-go="-1" aria-label="The page before"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`
      + `<button type="button" class="dnav next" data-go="1" aria-label="The next page"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : '';
    const stageHTML = `<div class="dstage z-${z.id}${n ? '' : ' unknown'}">${picture(sp)}<canvas id="jspin" aria-hidden="true"></canvas>`
      + `<span class="jzone">${z.name}</span>${n && fresh ? '<span class="jnew">NEW</span>' : ''}${nav}${at >= 0 ? `<span class="dpage">${at + 1} / ${J.list.length}</span>` : ''}</div>`;
    const back = '<button type="button" id="jdback" class="pill">All pages</button>';
    let info;
    if (!n) {
      info = `<div class="dhead"><div><h3>???</h3><div class="m">Not found yet</div></div>${back}</div>`
        + `<p class="d lead">Something lives in ${z.where}, ${z.from} to ${z.to} m down, that you have not caught yet.</p>`
        + `<div class="dep"><div class="rtop">${GAUGE}<span class="lbl">Look in</span><b>${z.name}</b></div><div class="zbar">${ZBAR}<u style="left:${z.from}%;width:${z.to - z.from}%"></u></div><div class="ends"><span>surface</span><span>100 m</span></div></div>`
        + (z.from >= 12 ? '<div class="tipbox"><b>Too deep for a snorkel</b><p>You need the Scuba Suit to get down there.</p></div>' : '');
    } else {
      const tiles = [[m(n), 'caught'], [sp.pts, 'points each']];
      if (first > 0) tiles.push([first + ' m', 'first caught at']);
      if (sp.bait) tiles.push(['+1', 'bait each']);
      info = `<div class="dhead"><div><h3>${esc(sp.name)}</h3><div class="m"><span class="r ${sp.rarity}">${sp.rarity}</span><span>${esc(sp.habitat)}</span></div></div>${back}</div>`
        + `<div class="jfacts">${recordBlock(sp)}${depthBlock(sp)}</div>`
        + `<div class="dtiles">${tiles.map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>`
        + `<p class="d lead">${esc(sp.blurb)}</p>`
        + `<div class="tipbox"><b>How to catch it</b><p>${esc(sp.tip)}</p></div>`;
    }
    el.jdetail.innerHTML = stageHTML + `<div class="dinfo">${info}</div>`;
    el.jdetail.classList.remove('hidden');
    el.jdetail.querySelector('.dinfo').scrollTop = 0;
    // the model itself, turning slowly; the still stays underneath if that cannot be had
    const cv = el.jdetail.querySelector('#jspin');
    const stage = el.jdetail.querySelector('.dstage');
    stage.classList.add('live');   // the canvas has to be laid out before it can be measured
    let turning = false;
    try { turning = !!portraits && portraits.spin(sp.id, cv, { still: calm() }); } catch (_) { turning = false; }
    stage.classList.toggle('live', turning);
  }
  el.journal.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab], #jsort, .jcard, #jdback, .dnav');
    if (!t) return;
    if (t.dataset.tab) { const x = el.jtabs.scrollLeft; J.tab = t.dataset.tab; renderTabs(); renderList(); el.jscroll.scrollTop = 0; el.jtabs.scrollLeft = x; moreTabs(); }
    else if (t.id === 'jsort') { const k = Object.keys(SORTS); J.sort = k[(k.indexOf(J.sort) + 1) % k.length]; renderList(); }
    else if (t.id === 'jdback') closeDetail();
    else if (t.classList.contains('dnav')) { const i = J.list.indexOf(J.detail), n = J.list.length; openDetail(J.list[(i + +t.dataset.go + n) % n]); }
    else if (t.dataset.id) openDetail(t.dataset.id);
  });
  el.journal.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('jcard')) { e.preventDefault(); openDetail(e.target.dataset.id); }
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || el.journal.classList.contains('hidden')) return;
    if (J.detail) closeDetail(); else $('jclose').click();
  });

  const api = {
    el,
    show(on) { el.hud.classList.toggle('hidden', !on); },
    setScore(n) { set('score', n, (v) => { el.score.textContent = v.toLocaleString('en-US'); }); },
    setCombo(n, bump) {
      set('combo', n, (v) => { el.combo.classList.toggle('hidden', v < 2); el.combo.textContent = 'x' + v; });
      if (bump && n >= 2) { el.combo.classList.remove('bump'); void el.combo.offsetWidth; el.combo.classList.add('bump'); }
    },
    setAir(frac, seconds, low) {
      set('airw', Math.round(frac * 200), (v) => { el.airfill.style.transform = `scaleX(${v / 200})`; });
      set('airn', Math.ceil(seconds), (v) => { el.airnum.textContent = v; });
      set('airlow', low, (v) => el.air.classList.toggle('low', v));
    },
    setDepth(depth, maxDepth) {
      set('dm', Math.round((depth / maxDepth) * 500), (v) => { el.depthmark.style.top = v / 5 + '%'; });
      set('dn', Math.round(depth), (v) => { el.depthnum.textContent = v + ' m'; });
    },
    setOutfit(name) {
      el.outfitIcon.innerHTML = ICON[name];
      el.outfitName.textContent = name === 'scuba' ? 'Scuba Suit' : 'Snorkel';
      el.outfit.classList.toggle('scuba', name === 'scuba');
      el.limit.classList.toggle('off', name === 'scuba');
    },
    pulseOutfit() { el.outfit.classList.remove('pulse'); void el.outfit.offsetWidth; el.outfit.classList.add('pulse'); },
    setSound(on) { el.sound.innerHTML = on ? ICON.soundOn : ICON.soundOff; },
    setVignette(k, red) {
      set('vig', Math.round(k * 20), (v) => { el.vignette.style.opacity = v / 20; });
      set('vigr', !!red, (v) => el.vignette.classList.toggle('red', v));
    },
    setButtons({ charge, dashReady, bubbleReady, canAct }) {
      set('chg', Math.round(charge * 60), (v) => { el.charge.style.strokeDashoffset = 289 * (1 - v / 60); });
      set('aoff', !canAct || !dashReady, (v) => el.btnA.classList.toggle('off', v));
      set('boff', !canAct, (v) => el.btnB.classList.toggle('off', v));
      set('bcool', !bubbleReady, (v) => el.btnB.classList.toggle('cool', v));
    },
    // k = 0..1: how hard the deep presses in on the edges of the view
    setPressure(k) { set('press', Math.round(k * 40), (v) => { pressure.style.opacity = v / 40; }); },
    // k = 0..1: how blinded by ink the diver is. 1 covers nearly the whole view; as it falls the blots shrink away from the
    // edges toward the middle, and the last of it fades.
    setInk(k) {
      set('ink', Math.round(Math.min(1, Math.max(0, k)) * 100), (v) => {
        const b = v / 100;
        inkEl.style.display = v ? 'block' : 'none';
        inkEl.style.opacity = Math.min(1, b / 0.22).toFixed(3);
        inkEl.dataset.k = b.toFixed(2);
        blotEls.forEach((e, i) => {
          const from = BLOTS[i][3];
          const s = i === 0 ? 0.16 + 0.92 * Math.pow(b, 1.25) : Math.pow(Math.max(0, (b - from) / (1 - from)), 0.6);
          e.style.transform = `scale(${s.toFixed(3)})`;
        });
      });
    },
    setBait(n) { baitBox.querySelector('#baitnum').textContent = n.toLocaleString('en-US'); },
    // A layer's name, shown for a moment: zone('Twilight', '15 m')
    zone(name, sub) {
      zoneEl.firstChild.textContent = name; zoneEl.lastChild.textContent = sub;
      zoneEl.style.top = $('story')?.classList.contains('hidden') === false ? '52%' : '6%';   // clear of the toasts, and of the clue card when it is open
      zoneAnim?.cancel();
      const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      zoneAnim = zoneEl.animate(still
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }]
        : [{ opacity: 0, transform: 'translateY(-10px)', letterSpacing: '0.34em' }, { opacity: 1, transform: 'none', letterSpacing: '0.16em', offset: 0.2 }, { opacity: 1, transform: 'none', letterSpacing: '0.16em', offset: 0.78 }, { opacity: 0, transform: 'translateY(8px)', letterSpacing: '0.16em' }],
        { duration: 3200, easing: 'ease-out' });
    },
    hideHint() { el.hint.classList.add('gone'); },
    showHint() { el.hint.classList.remove('gone'); },

    setShells(n) { shellBox.querySelector('#shellnum').textContent = n.toLocaleString('en-US'); shellPop.querySelector('#shellpopnum').textContent = n.toLocaleString('en-US'); },
    // a shell was picked up: the count shows for a moment, with what it was worth
    shellPop(total, value) {
      api.setShells(total);
      shellPop.querySelector('#shellplus').textContent = '+' + value;
      shellPop.style.opacity = '1'; shellPop.style.transform = 'translateY(0)';
      clearTimeout(shellTimer);
      shellTimer = setTimeout(() => { shellPop.style.opacity = '0'; shellPop.style.transform = 'translateY(-6px)'; }, 2500);
    },

    toast(html, cls = '') {
      const t = document.createElement('div');
      t.className = 'toast ' + cls;
      t.innerHTML = html;
      el.toasts.appendChild(t);
      while (el.toasts.children.length > 3) el.toasts.firstChild.remove();
      setTimeout(() => t.remove(), 1500);
    },

    // The strip of cards, one per creature. counts = { speciesId: number }
    renderCards(counts, outfit) {
      el.cards.innerHTML = SPECIES.map((sp) => {
        const known = counts[sp.id] > 0;
        const cls = ['card', known ? '' : 'unknown', !known && sp.needsScuba && outfit !== 'scuba' ? 'tank' : ''].join(' ');
        return `<div class="${cls}" data-id="${sp.id}">${fishIcon(sp)}</div>`;
      }).join('');
    },
    flipCard(id) {
      const c = el.cards.querySelector(`[data-id="${id}"]`);
      if (c) { c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); }
    },
    // The journal's pages. counts = { speciesId: how many caught }, records = { speciesId: heaviest catch in grams (0 or
    // missing: none yet) }, more = { firstDepth: { speciesId: metres down the first one was caught }, fresh: ids found
    // since the journal was last looked at (they wear a NEW ribbon), bait: squid kept }.
    // Everything else a page shows is on the species itself: name, rarity, band, habitat, blurb, tip, pts, wMin..wMax, bait.
    renderJournal(counts, records = {}, more = {}) {
      J.counts = counts || {}; J.records = records || {}; J.firstDepth = more.firstDepth || {};
      J.fresh = new Set(more.fresh || []); J.bait = more.bait || 0;
      closeDetail();
      renderHead(); renderTabs(); renderList();
    },
    // open or close the journal, with a short fade (none for people who ask for less motion)
    showJournal(open) {
      clearTimeout(J.closeT);
      const j = el.journal;
      if (open) {
        j.classList.remove('hidden', 'closing');
        el.jscroll.scrollTop = 0;
        void j.offsetWidth;
        j.classList.add('open');
        moreTabs();
        return;
      }
      closeDetail();
      j.classList.remove('open');
      if (calm()) { j.classList.add('hidden'); return; }
      j.classList.add('closing');
      J.closeT = setTimeout(() => { j.classList.add('hidden'); j.classList.remove('closing'); }, 190);
    },
    openEntry(id) { openDetail(id); },
    setPortraits(p) { portraits = p; },
    // a dot on the menu button: there is a new page to look at
    setMenuNew(on) { el.menu.classList.toggle('new', !!on); },

    // The ring around what a dash will go for. p = null hides it.
    setLock(p) {
      if (!p) { set('lockon', false, () => el.lock.classList.add('hidden')); set('arrowon', false, () => el.arrow.classList.add('hidden')); return; }
      if (p.offscreen) {
        set('lockon', false, () => el.lock.classList.add('hidden'));
        set('arrowon', true, () => el.arrow.classList.remove('hidden'));
        el.arrow.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.angle.toFixed(3)}rad)`;
        return;
      }
      set('arrowon', false, () => el.arrow.classList.add('hidden'));
      set('lockon', true, () => el.lock.classList.remove('hidden'));
      el.lock.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      const d = Math.round(p.r * 2);
      set('lockd', d, (v) => { el.ring.style.width = el.ring.style.height = v + 'px'; el.pips.style.top = -(v / 2 + 22) + 'px'; el.lockname.style.top = v / 2 + 5 + 'px'; });
      set('lockst', p.state, (v) => { el.lock.className = v; });
      set('lockname', p.name, (v) => { el.lockname.textContent = v; });
      set('pips', p.pips, (v) => { el.pips.style.display = v < 0 ? 'none' : 'flex'; pipEls.forEach((e, i) => e.classList.toggle('on', i < v)); });
    },
  };
  return api;
}
