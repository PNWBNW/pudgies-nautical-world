// Everything drawn over the 3D view: meters, buttons, the journal.
import { SPECIES, ALL_SPECIES, MAP_NAME, TAGS_NEEDED, fmtGrams } from './fish.js';
import { MAP_ID } from './world.js';
import { smoothstep } from './util.js';

const onMapName = (map) => (map === 'waterville' ? 'in ' : 'on ') + MAP_NAME[map];   // 'on the Rime Coast', 'in Waterville'

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ICON_SHAPE = {
  pipkin: [15, 6], dabble: [11, 13], zebra: [12, 10], lantern: [14, 9], tuck: [17, 6], puff: [12, 12], ribbon: [19, 4], grouper: [16, 12], comet: [18, 6],
};
// The six newer creatures each have a drawing of their own (all filled shapes, so the 'not found yet' silhouette still reads).
const EDGE = 'stroke="rgba(6,34,74,.35)" stroke-width="1"';
function squidIcon(sp, deep, cold = null) {
  // side on: the mantle tip to the left, two fins on it, a big eye, arms and two long tentacles trailing right
  const pale = cold ? cold.pale : deep ? sp.accent : '#ffd9a8', fin = cold ? cold.fin : deep ? '#7d4fe0' : '#ffb07a';
  const fins = deep
    ? `<path d="M3 17 L10 4.500 C15 6 19 9 21 12.500 L8 14 Z" fill="${fin}"/><path d="M3 17 L10 29.500 C15 28 19 25 21 21.500 L8 20 Z" fill="${fin}"/>`
    : `<path d="M4 17 L10 6 C13 7 15.500 9.500 16.500 12.500 L8 14.500 Z" fill="${fin}"/><path d="M4 17 L10 28 C13 27 15.500 24.500 16.500 21.500 L8 19.500 Z" fill="${fin}"/>`;
  const dots = deep ? [[11, 15.500], [16, 19.500], [21, 14.500], [25, 19]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="${sp.accent}"/>`).join('') : [[12, 15], [18, 20], [22, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="${cold ? cold.dot : '#e0603a'}"/>`).join('');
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
  // ---- the Rime Coast's eight ----
  // a curled pink shrimp: a fan of a tail, lights on its tummy, a black eye and long feelers
  krill: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M8 21 L1 15 L3.500 21.500 L1.500 28 Z" fill="${sp.main}"/>`
    + `<path d="M41 13 C44 7 46 4.500 47.500 2" fill="none" stroke="#ff8577" stroke-width="1.300" stroke-linecap="round"/><path d="M40 14 C45 11 46.500 11 47.500 12" fill="none" stroke="#ff8577" stroke-width="1.100" stroke-linecap="round"/>`
    + `<path d="M7 21 C10 11 27 8 37 12 C42 14 43.500 18.500 40.500 21 C31 25 17 26 7 22.500 Z" fill="${sp.main}" ${EDGE}/>`
    + [[14, 24.500], [19, 25.500], [24, 25.500], [29, 25]].map(([x, y]) => `<path d="M${x} ${y} l-1.500 4" stroke="#ffd6d0" stroke-width="1.600" stroke-linecap="round"/>`).join('')
    + [17, 23, 29].map((x) => `<path d="M${x} 10.500 C${x - 1.500} 15 ${x - 1.500} 19 ${x} 23.500" fill="none" stroke="#ff6b5e" stroke-width="1.300"/>`).join('')
    + [[20, 21.500], [27, 21], [33, 19.500]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.700" fill="${sp.accent}"/>`).join('')
    + `<circle cx="38.500" cy="14.500" r="3" fill="#1b1024"/><circle cx="39.400" cy="13.500" r="1" fill="#fff"/></svg>`,
  // a grumpy armoured head with eyes on top, a big orange-edged fan of a fin, mottled like gravel
  sculpin: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M10 18 L2 11.500 C3.500 15.500 3.500 20.500 2 24.500 Z" fill="#8d8272"/>`
    + `<path d="M7 18 C12 13 22 8.500 33 8.500 C42 8.500 47 13 47 19 C47 24 41 26.500 33 26.500 C22 26.500 12 23 7 18 Z" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M22 9.500 L24 4.500 L27 8.500 L29 3.500 L31.500 8.500 Z" fill="${sp.accent}"/>`
    + `<path d="M28 20 C24 24 21 29.500 23 31.500 C27 31 31 27 32 21.500 Z" fill="${sp.accent}"/>`
    + [[16, 17, 1.800], [21, 14, 1.400], [25, 21, 1.600], [19, 21.500, 1.200], [29, 14.500, 1.300]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#5f5850"/>`).join('')
    + `<path d="M39 22.500 C42 23.500 45 23 46.500 21.500" fill="none" stroke="#9a5a48" stroke-width="1.500" stroke-linecap="round"/>`
    + `<circle cx="38" cy="10.500" r="3.200" fill="#fff" ${EDGE}/><circle cx="38.600" cy="10.800" r="1.700" fill="#141820"/><path d="M34.500 8.500 L41.500 7.800" stroke="#5f5850" stroke-width="2" stroke-linecap="round"/></svg>`,
  // slim and silver: a dark blue back, a bright stripe, a deep fork of a tail
  smelt: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M10 17 L1 9 L5 17 L1 25 Z" fill="#9fc4e0"/><path d="M22 12 L26 7.500 L29 12 Z" fill="#6d9cc8"/>`
    + `<path d="M6 17 C12 11.500 26 10 36 12 C42 13.200 46 15 47 17 C46 19 42 20.800 36 22 C26 24 12 22.500 6 17 Z" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M7 16.500 C13 12 26 10.500 36 12.200 C42 13.300 45.500 15 46.500 16.500 C40 15 30 14 20 14.800 C14 15.300 10 16 7 16.500 Z" fill="#3b78b8"/>`
    + `<rect x="10" y="16.200" width="30" height="1.800" rx="0.900" fill="${sp.accent}"/>`
    + `<circle cx="39.500" cy="16" r="2.700" fill="#fff"/><circle cx="40" cy="16" r="1.600" fill="#141820"/></svg>`,
  // a round purple ball of a fish, soft bumps, a crest, a big eye, a smile and a pink sucker underneath
  lump: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M11 16 L4 11 C5 14.500 5 18.500 4 22 Z" fill="${sp.main}"/>`
    + `<path d="M19 6 C22 1.500 30 1 33 5 Z" fill="${sp.accent}"/>`
    + `<ellipse cx="22" cy="31" rx="7" ry="2.200" fill="${sp.accent}"/>`
    + `<circle cx="25" cy="17" r="13.500" fill="${sp.main}" ${EDGE}/>`
    + [[17, 11, 1.700], [22, 8.500, 1.500], [15, 17.500, 1.600], [19, 22.500, 1.500], [28, 7.800, 1.300]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c49cff"/>`).join('')
    + `<circle cx="33" cy="20.500" r="2.400" fill="#ff8fc8"/><path d="M33.500 24 C35 25.500 37 25.500 38.500 24" fill="none" stroke="#4a1f6e" stroke-width="1.500" stroke-linecap="round"/>`
    + `<circle cx="32.500" cy="13.500" r="4.300" fill="#fff" ${EDGE}/><circle cx="33.500" cy="13.700" r="2.500" fill="#141820"/><circle cx="34.400" cy="12.600" r="0.900" fill="#fff"/></svg>`,
  // see-through and pale, with a long duck-bill nose, a black first fin and a white spine
  icefish: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M9 17 L2 11 C3.500 15 3.500 19 2 23 Z" fill="#cfeaff"/>`
    + `<path d="M24 12 L26.500 5 L30 11.500 Z" fill="#22314f"/><path d="M11 13.500 L22 12 L19 9.500 Z" fill="#cfeaff"/>`
    + `<path d="M6 17 C12 12.500 24 11 32 13 L46.500 15.200 C47.500 16 47.500 17.600 46.500 18 L32 19.800 C24 22.500 12 21.500 6 17 Z" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M9 17 L33 16.400" stroke="#ffffff" stroke-width="1.500" stroke-linecap="round"/><path d="M20 19.500 L16 26 L23 20.500 Z" fill="#cfeaff"/>`
    + `<circle cx="33" cy="15.500" r="2.900" fill="#fff" ${EDGE}/><circle cx="33.500" cy="15.600" r="1.800" fill="#0b1730"/></svg>`,
  shiver: (sp) => squidIcon(sp, false, { pale: '#e8f8ff', fin: '#7fc4e6', dot: '#ffffff' }),
  // ---- ch3: Waterville's ----
  sergeant: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M12 17 L3 10 L6 17 L3 24 Z" fill="${sp.main}"/>`
    + `<ellipse cx="27" cy="17" rx="16" ry="10" fill="${sp.main}" ${EDGE}/>` + [20, 26, 32].map((x) => `<rect x="${x - 1.3}" y="8" width="2.600" height="18" rx="1.300" fill="${sp.accent}"/>`).join('')
    + `<circle cx="38" cy="15" r="2.600" fill="#fff"/><circle cx="38.500" cy="15.200" r="1.500" fill="#141820"/></svg>`,
  boxfish: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M12 17 L5 12 L5 22 Z" fill="${sp.main}"/><rect x="11" y="7" width="28" height="20" rx="6" fill="${sp.main}" ${EDGE}/>`
    + [[17, 12], [24, 20], [30, 11], [18, 22], [32, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.700" fill="${sp.accent}"/>`).join('')
    + `<circle cx="34" cy="14" r="3" fill="#fff" ${EDGE}/><circle cx="34.600" cy="14.200" r="1.700" fill="#141820"/><circle cx="40" cy="19" r="1.600" fill="#ff9a5c"/></svg>`,
  needle: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M6 17 L1 12 L3 17 L1 22 Z" fill="${sp.accent}"/><path d="M4 17 C10 14.500 26 14.200 36 15.600 L47 16.600 L36 18.300 C26 19.800 10 19.500 4 17 Z" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M6 17 L36 16.700" stroke="${sp.accent}" stroke-width="1.600" stroke-linecap="round"/><circle cx="33" cy="16.300" r="1.600" fill="#141820"/></svg>`,
  parrot: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M11 17 L2 9 L5 17 L2 25 Z" fill="${sp.accent}"/><ellipse cx="26" cy="17" rx="16" ry="11" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M20 7 C22 12 22 22 20 27" stroke="${sp.accent}" stroke-width="2.400" fill="none"/><path d="M40 13 C45 14 46 19 41 21 Z" fill="#f6f0dc" ${EDGE}/>`
    + `<circle cx="35" cy="13.500" r="2.600" fill="#fff"/><circle cx="35.500" cy="13.700" r="1.500" fill="#141820"/></svg>`,
  prickle: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M10 17 L3 12 L3 22 Z" fill="${sp.main}"/>`
    + [0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => { const r = (a * Math.PI) / 180; return `<path d="M${26 + Math.cos(r) * 11} ${17 + Math.sin(r) * 11} L${26 + Math.cos(r) * 15} ${17 + Math.sin(r) * 15}" stroke="${sp.accent}" stroke-width="1.600" stroke-linecap="round"/>`; }).join('')
    + `<circle cx="26" cy="17" r="12" fill="${sp.main}" ${EDGE}/><circle cx="21" cy="20" r="1.800" fill="${sp.accent}"/><circle cx="25" cy="11" r="1.500" fill="${sp.accent}"/>`
    + `<circle cx="33" cy="14" r="3.600" fill="#fff" ${EDGE}/><circle cx="33.700" cy="14.300" r="2.100" fill="#141820"/></svg>`,
  spotray: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M8 17 L1 16" stroke="${sp.main}" stroke-width="1.600" stroke-linecap="round"/><path d="M8 17 C14 5 34 3 42 17 C34 31 14 29 8 17 Z" fill="${sp.main}" ${EDGE}/>`
    + [[18, 12], [26, 9], [33, 13], [20, 22], [29, 24], [25, 17]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${sp.accent}"/>`).join('')
    + `<circle cx="37" cy="14" r="1.600" fill="#fff"/><circle cx="37" cy="20" r="1.600" fill="#fff"/></svg>`,
  turtle: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M30 9 L40 3 L36 11 Z M30 25 L40 31 L36 23 Z M12 11 L6 7 L9 13 Z M12 23 L6 27 L9 21 Z" fill="#a8b47a"/>`
    + `<ellipse cx="40" cy="17" rx="5.500" ry="4.500" fill="#a8b47a" ${EDGE}/><ellipse cx="23" cy="17" rx="14" ry="10" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M17 12 L23 9 L29 12 L29 22 L23 25 L17 22 Z" fill="none" stroke="${sp.accent}" stroke-width="1.400"/><circle cx="42" cy="15.500" r="1.300" fill="#141820"/></svg>`,
  lemon: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M8 17 L2 6 L5 17 L3 24 Z" fill="${sp.main}"/><path d="M22 12 L27 3 L30 12 Z" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M5 17 C12 11 28 10 38 13 C43 14.500 47 16 47 18 C46 20 42 21.500 36 22 C26 23.500 12 22.500 5 17 Z" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M24 21 L21 28 L29 21.500 Z" fill="${sp.main}"/><path d="M8 18 C18 20.500 32 20.500 45 18.500" stroke="${sp.accent}" stroke-width="2" fill="none"/><circle cx="40" cy="15.500" r="1.400" fill="#141820"/></svg>`,
  wvsquid: (sp) => squidIcon(sp, false),
  // sea: a slim blue fish under one great sunset fin; and a tall lilac one with a heart
  skipper: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M11 21 L4 15 L6.500 21.500 L1.500 31 Z" fill="${sp.main}"/><path d="M8 21.500 C16 16.500 32 15.500 44 20.500 C45.500 21.500 45 23 43.500 23.500 C32 27.500 17 26.500 8 21.500 Z" fill="${sp.main}" ${EDGE}/>`
    + `<path d="M14 23 C22 26 34 25.500 43 23.200 C32 27.300 20 27 14 23 Z" fill="#fff6e2"/><path d="M33 19 C29 9 20 3 9 2.500 C12 9 16 16 24 20 Z" fill="#ff6f6f" ${EDGE}/><path d="M33 19 C30 12 25 8 17.500 6 C19 11 21.500 16 26.500 19.400 Z" fill="${sp.accent}"/><path d="M33 19 C31.500 15 29.500 12.500 25.500 11 C26 14 27.500 17 30 19 Z" fill="#ffd45e"/>`
    + `<circle cx="38.500" cy="20" r="2.400" fill="#fff" ${EDGE}/><circle cx="39" cy="20.200" r="1.400" fill="#141820"/></svg>`,
  flutter: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M13 17 L5 11.500 L6.500 17 L5 22.500 Z" fill="#ffd45e"/><path d="M27 4 C20 1 14 2 7 0.500 C10 5 13 8 17 9 Z" fill="#8a6ae0" ${EDGE}/><path d="M27 30 C21 33 16 32.500 12 33.500 C13 29 15 26 18 25 Z" fill="#8a6ae0" ${EDGE}/>`
    + `<path d="M38 13 L46.500 17 C47 18 46.500 18.800 45.500 19 L38 21 Z" fill="#fff4dc" ${EDGE}/><ellipse cx="26" cy="17" rx="14.500" ry="13.500" fill="${sp.main}" ${EDGE}/><path d="M33.500 6 C36.500 13 36.500 21 33.500 28" stroke="#5b3a86" stroke-width="3" fill="none"/>`
    + `<path d="M22 23 C14 17 16.500 11.500 22 14.800 C27.500 11.500 30 17 22 23 Z" fill="${sp.accent}"/><circle cx="35" cy="14" r="2.700" fill="#fff"/><circle cx="35.600" cy="14.200" r="1.600" fill="#141820"/></svg>`,
  // a long dark eel in a wave, a row of glowing spots, a big round eye
  eel: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true">`
    + `<path d="M2 22 C7 16 11 14 16 17 C21 20 25 22 30 18 C34 14.500 38 12 44 12.500 C47.500 13 47.500 18 44 19 C39 19.500 36 20.500 32 24 C26 29 20 27 15 23.500 C11 21 7 21 2 24 Z" fill="${sp.main}" ${EDGE}/>`
    + [[9, 20.500], [15, 20], [21, 23.500], [27, 23], [32, 19], [37, 16.500]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.400" fill="${sp.accent}"/>`).join('')
    + `<circle cx="42" cy="15" r="2.700" fill="#eafff8"/><circle cx="42.600" cy="15.100" r="1.600" fill="#0d0f24"/></svg>`,
  // a heavy blunt head, crooked buck teeth, a grumpy brow, dark bands and one long fin down its back
  wolf: (sp) => `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M8 18 L1 12 C2.500 16 2.500 20 1 24 Z" fill="#5b6b7b"/>`
    + `<path d="M9 13 C15 8.500 27 6.500 35 8.500 L34 11 C26 10 17 11.500 9 15 Z" fill="#5b6b7b"/>`
    + `<path d="M5 18 C10 12 22 9 33 9.500 C41 10 46.500 13.500 46.500 19 C46.500 24 41 27 33 27 C22 27 10 24 5 18 Z" fill="${sp.main}" ${EDGE}/>`
    + [14, 20, 26].map((x) => `<path d="M${x} 11.500 C${x + 1.500} 16 ${x + 1.500} 20 ${x} 24.500" fill="none" stroke="#3e4c5a" stroke-width="2.600" stroke-linecap="round"/>`).join('')
    + `<path d="M40 22 C42.500 23.500 45 23 46.500 21" fill="#c4ab96" stroke="#9a7f6a" stroke-width="1.200"/>`
    + `<path d="M42.500 22.300 L43 26 L44.500 22.300 Z M44.800 22 L46.200 25 L46.400 21.300 Z" fill="${sp.accent}"/>`
    + `<circle cx="38" cy="15" r="2.600" fill="#fff" ${EDGE}/><circle cx="38.600" cy="15.300" r="1.500" fill="#141820"/><path d="M34.500 12.800 L41 11.500" stroke="#3e4c5a" stroke-width="2.200" stroke-linecap="round"/></svg>`,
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
// The Rime Coast's sections go by where its creatures live, not by depth (each creature names its own: sp.sec).
export const RIME_SECTIONS = [
  { id: 'flats', name: 'The flats', where: 'on the gravel flats and in the kelp', from: 0, to: 22 },
  { id: 'ice', name: 'Under the ice', where: 'under the ice and round the bergs', from: 3, to: 40 },
  { id: 'walls', name: 'Trench walls', where: 'on the boulders and the trench walls', from: 6, to: 60 },
  { id: 'deep', name: 'Deep trench', where: 'down on the deep trench floor', from: 36, to: 100 },
];
// ch3: Waterville's sections go by where its creatures live too (sp.sec)
export const WV_SECTIONS = [
  { id: 'shallows', name: 'Sunny shallows', where: 'in the sunny shallows', from: 0, to: 6 },
  { id: 'ranch', name: 'Ranch reef', where: 'on the ranch reef', from: 1, to: 10 },
  { id: 'blue', name: 'Blue edge', where: 'out by the blue edge', from: 3, to: 24 },
];
const JMAPS = [
  { id: 'reef', name: 'The Reef', short: 'Reef', all: 'from the surface to the trench' },
  { id: 'rime', name: 'The Rime Coast', short: 'Rime Coast', all: 'from the gravel flats to the sinkhole' },
  { id: 'waterville', name: 'Waterville', short: 'Waterville', all: 'from the sunny shallows to the blue edge' },   // ch3
];
const RARITY_RANK = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4 };
const overlap = (sp, z) => Math.max(0, Math.min(sp.band[1], z.to) - Math.max(sp.band[0], z.from));
// the zone most of its range lies in (its page is coloured for it), and every zone a fair part of its range reaches
const homeZone = (sp) => ZONES.reduce((best, z) => (overlap(sp, z) > overlap(sp, best) ? z : best), ZONES[0]);
const livesIn = (sp, z) => overlap(sp, z) >= 0.25 * (sp.band[1] - sp.band[0]);
const MAP_PIN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500c-4 0-7 3-7 6.800 0 5 7 12.200 7 12.200s7-7.200 7-12.200c0-3.800-3-6.800-7-6.800z" fill="#ff7fb0" stroke="#fff" stroke-width="1.500"/><circle cx="12" cy="9.300" r="2.600" fill="#fff"/></svg>';
const MAP_ICON = {
  reef: '<svg class="mi" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 27c3-1 5-6 7-6s3 4 6 4 4-7 7-7 4 6 6 7v3H3z" fill="#ff8f6b"/><path d="M9 22c-1-5 1-9 0-13M16 25c0-6-2-9-1-14M23 19c1-4 0-7 1-10" stroke="#7fe0c4" stroke-width="2.400" stroke-linecap="round" fill="none"/></svg>',
  rime: '<svg class="mi" viewBox="0 0 32 32" aria-hidden="true"><path d="M2 14h28" stroke="#bfefff" stroke-width="2" stroke-linecap="round"/><path d="M8 14l3-7 3 3 2-6 3 6 2-2 3 6z" fill="#f2fbff"/><path d="M9 14l2 8 4 4 3-5 3 1 2-8z" fill="#8fd6f0"/></svg>',
  // ch3: a windmill over a wave
  waterville: '<svg class="mi" viewBox="0 0 32 32" aria-hidden="true"><path d="M13.500 22l1.300-11h2.400l1.300 11z" fill="#fff2d6"/><path d="M16 11L9 5.500M16 11l6.500-5.500M16 11l-5 6.500M16 11l5.500 6" stroke="#ffcf6b" stroke-width="2.400" stroke-linecap="round"/><circle cx="16" cy="11" r="1.600" fill="#c9773a"/><path d="M2 25c2.500-2 4.500-2 7 0s4.500 2 7 0 4.500-2 7 0 4.500 2 7 0v4H2z" fill="#4fd8e2"/></svg>',
};
const MEDAL = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h4l1.500 6h-3.500zM17 2h-4l-1.500 6h3.500z" fill="#ff5fa2"/><circle cx="12" cy="14.500" r="7" fill="#ffd23f" stroke="#c98a00" stroke-width="1.400"/><path d="M12 10.300l1.300 2.700 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4z" fill="#fff6c9"/></svg>';
const GAUGE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v15" stroke="#2b7be0" stroke-width="2.600" stroke-linecap="round"/><path d="M6.500 13.500l5.500 6 5.500-6" fill="none" stroke="#2b7be0" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 3.500c2-1.300 3.500-1.300 5.300 0s3.400 1.300 5.400 0 3.300-1.300 5.300 0" fill="none" stroke="#5fd0f0" stroke-width="2.200" stroke-linecap="round"/></svg>';
const ZBAR = '<i class="z1"></i><i class="z2"></i><i class="z3"></i><i class="z4"></i>';

export function createHud() {
  const el = {
    hud: $('hud'), score: $('score'), combo: $('combo'), air: $('air'), airfill: $('airfill'), airnum: $('airnum'),
    cards: $('cards'), depthmark: $('depthmark'), depthnum: $('depthnum'), vignette: $('vignette'),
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
  // ink on the mask: three splats and a few drops over part of the view, under the meters and buttons. They pop on, slide down a
  // little, drip, shrink and go. The shapes are drawn once, here, and after that only moved, scaled and faded.
  const inkEl = document.createElement('div');
  inkEl.id = 'inkblind';
  inkEl.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;display:none';
  const INK_FILL = '#2c1d6e', INK_LINE = '#080419', INK_SHINE = '#d9d0ff';
  // each splat: its outline, its two drips: x, how far down each reaches before it runs, how fat its end is
  const SPLATS = [
    ['M205 100C206 105 203 112 198 115S186 112 180 111 167 109 162 113 161 121 163 124 176 131 178 138 178 151 174 155 161 157 155 156 145 149 138 151 122 163 111 165 89 165 78 161 64 147 53 143 45 146 40 148 31 157 25 156 14 149 13 143 17 133 22 129 36 129 39 124 43 111 39 106 28 101 21 99 8 101 3 96 -1 84 3 80 12 76 18 76 32 82 39 80 49 72 49 66 39 54 39 47 40 33 46 29 59 26 65 29 74 41 81 43 93 42 95 37 93 23 93 15 93 4 98 0 108 -1 111 3 111 13 111 19 107 35 111 41 123 49 130 48 139 37 146 34 159 29 166 32 177 41 176 48 167 59 163 66 156 76 157 82 165 94 172 95 185 89 193 90 203 95 205 100Z', [[80, 150, 10], [113, 132, 7]]],
    ['M181 100C187 105 192 111 191 119S183 131 176 133 163 127 156 130 154 138 156 141 171 145 174 151 176 164 171 167 160 168 155 165 149 150 142 149 125 158 115 159 91 160 79 159 62 152 53 152 40 163 32 162 19 154 20 147 31 137 34 130 41 119 37 115 25 113 19 112 7 116 3 112 1 101 5 99 18 102 24 100 37 95 38 88 35 78 30 74 14 74 10 68 8 55 13 51 24 50 30 52 40 64 47 63 59 57 60 50 53 34 57 26 68 15 76 16 85 28 92 33 102 44 109 42 116 31 120 25 124 9 131 7 146 9 149 15 145 28 143 35 136 48 139 55 150 67 158 67 172 55 181 53 193 53 195 57 194 68 190 71 173 72 166 78 158 89 161 94 175 95 181 100Z', [[76, 132, 7], [109, 152, 10]]],
    ['M166 100C171 107 182 102 187 108S196 122 192 129 181 138 174 139 160 133 154 136 154 144 155 147 167 155 167 162 161 173 155 173 147 162 141 160 129 160 122 160 98 160 85 159 68 152 59 154 50 168 42 170 27 166 25 160 28 148 31 142 45 134 46 126 38 119 33 119 20 129 12 129 -1 124 -1 118 2 105 8 103 25 108 32 104 44 92 45 84 43 69 38 63 23 56 21 49 24 34 31 32 43 36 49 39 58 52 66 51 82 45 84 37 77 21 77 11 80 0 85 -1 95 3 97 8 95 23 97 31 102 36 104 34 106 20 112 16 125 11 130 16 131 29 133 36 132 50 138 54 152 58 159 56 168 43 176 42 189 47 190 53 186 65 181 69 165 70 162 76 160 93 166 100Z', [[91, 134, 8], [121, 148, 10]]],
  ];
  const DROP = 'M100 22C118 58 158 84 158 124A58 58 0 0 1 42 124C42 84 82 58 100 22Z';
  const dripPath = ([x, y, r]) => `M${x - r} 60C${x - r * 0.4} ${y - r * 3} ${x - r} ${y - r * 2} ${x - r} ${y - r}A${r} ${r} 0 0 0 ${x + r} ${y - r}C${x + r} ${y - r * 2} ${x + r * 0.4} ${y - r * 3} ${x + r} 60Z`;
  const inkSvg = (inner) => `<svg viewBox="0 0 200 200" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;will-change:transform">${inner}</svg>`;
  const inkPath = (d, w) => `<path d="${d}" fill="${INK_FILL}" stroke="${INK_LINE}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const inkBox = (size, inner) => `<i style="position:absolute;width:calc((100vw + 100vh) * ${size});aspect-ratio:1;will-change:transform,opacity">${inner}</i>`;
  // (the drips lie between a splat's outline and its fill, so that they run out from under it with no line across them)
  inkEl.innerHTML = SPLATS.map(([d, drips]) => inkBox(0.29, inkSvg(inkPath(d, 4.4)) + inkSvg(inkPath(drips.map(dripPath).join(''), 2.2))
    + inkSvg(`<path d="${d}" fill="${INK_FILL}"/><path d="M66 84C68 73 75 66 85 63" fill="none" stroke="${INK_SHINE}" stroke-width="7" stroke-linecap="round"/><path d="M136 126C133 135 127 141 119 144" fill="none" stroke="${INK_SHINE}" stroke-width="5" stroke-linecap="round" opacity="0.22"/>`))).join('')
    + inkBox(0.034, inkSvg(inkPath(DROP, 14) + `<path d="M66 124C66 108 76 98 84 88" fill="none" stroke="${INK_SHINE}" stroke-width="13" stroke-linecap="round"/>`)).repeat(4);
  el.hud.insertBefore(inkEl, pressure.nextSibling);
  const blobEls = [...inkEl.children], dripEls = blobEls.slice(0, 3).map((e) => e.children[1]);
  // where they land, one layout a hit, in turn: [left %, top %, scale] for the three splats, then the four drops. Every one leaves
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
  // where this hit's blobs sit, for the way the phone is held; laid out again if it is turned while they are up
  function layInk() {
    inkSpot = INK_SPOTS[window.innerHeight > window.innerWidth ? 1 : 0][inkTurn % 4];
    blobEls.forEach((e, i) => { const [x, y] = inkSpot[i]; e.style.left = x + '%'; e.style.top = y + '%'; });
  }
  window.addEventListener('resize', () => { if (inkWas) layInk(); });
  let shellTimer = 0;
  let zoneAnim = null;
  let last = {};
  const set = (key, value, apply) => { if (last[key] !== value) { last[key] = value; apply(value); } };

  // ---------- the journal: a field guide with a page for every creature ----------
  let portraits = null;   // js/portrait.js: stills of the 3D models, and one that turns in the detail view
  const J = { counts: {}, records: {}, firstDepth: {}, fresh: new Set(), bait: 0, map: MAP_ID, tab: 'all', sort: 'depth', list: [], detail: null, closeT: 0 };
  const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // the journal has a part for each map; the part open is J.map (the map being played, each time the journal opens)
  const SECS = { reef: ZONES, rime: RIME_SECTIONS, waterville: WV_SECTIONS };   // ch3: (+ waterville)
  const extraTabs = [];   // ch2: pages other modules add (the Satchel): { id, name, map, count(), head(), render() }
  const xTab = (id) => extraTabs.find((t) => t.id === id && t.map === J.map && !t.hidden?.());   // ch2: (ch3: + hidden)
  const TABS = (map) => [{ id: 'all', name: 'All' }, ...SECS[map], { id: 'squid', name: 'Squid' }, ...extraTabs.filter((t) => t.map === map && !t.hidden?.())];   // ch2: (+ extraTabs); ch3: (a page can hide itself: the satchel, until something is kept)
  const SORTS = { depth: 'Shallowest first', rarity: 'Rarest first', found: 'Found first' };
  const onMap = (map) => ALL_SPECIES.filter((sp) => sp.map === map);
  const secById = (id) => SECS[J.map].find((z) => z.id === id);
  // the section a creature's page is coloured for: on the reef the depth most of its range lies in, on the Rime Coast its own
  const secOf = (sp) => (sp.map !== 'reef' ? SECS[sp.map].find((z) => z.id === sp.sec) : homeZone(sp));   // ch3: (every map but the reef names its own; was === 'rime')
  const inTab = (sp, tab) => sp.map === J.map && (tab === 'all' ? true : tab === 'squid' ? !!sp.bait : sp.map !== 'reef' ? sp.sec === tab : livesIn(sp, ZONES.find((z) => z.id === tab)));
  const found = (sp) => (J.counts[sp.id] || 0) > 0;
  const m = (n) => n.toLocaleString('en-US');
  function picture(sp) {
    let url = null;
    try { url = portraits ? portraits.get(sp.id) : null; } catch (_) { url = null; }
    return url ? `<img class="pimg" src="${url}" alt="" draggable="false">` : fishIcon(sp);
  }
  // your heaviest catch, and where it sits between the lightest and heaviest this kind grows
  function recordBlock(sp) {
    if (sp.tagOnly) return `<div class="rec${J.counts[sp.id] ? '' : ' none'}"><div class="rtop">${MEDAL}<span class="lbl">Tagged</span><b>${J.counts[sp.id] ? 'and swam on' : 'not tagged yet'}</b></div></div>`;   // ch3: one you tag and let go is never weighed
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
    const z = (!n && secById(J.tab)) || secOf(sp);
    const where = sp.map !== 'reef' ? z.where : 'in ' + z.where;   // ch3: (was === 'rime')
    if (!n) {
      // one from the other map: a shadow, and which map it lives on
      const away = sp.map !== MAP_ID ? `<div class="away">${MAP_PIN}Lives ${onMapName(sp.map)}</div>` : '';
      return `<article class="jcard unknown z-${z.id}${away ? ' elsewhere' : ''}" data-id="${sp.id}" role="button" tabindex="0" aria-label="Not found yet: something ${esc(where)}${away ? ', ' + onMapName(sp.map) : ''}">`
        + `<div class="jport">${picture(sp)}</div>`
        + `<div class="jbody"><div class="n">???</div>${away}<div class="m">Somewhere ${where}, ${z.from} to ${z.to} m</div></div></article>`;
    }
    return `<article class="jcard z-${z.id}${fresh ? ' fresh' : ''}" data-id="${sp.id}" role="button" tabindex="0" aria-label="${esc(sp.name)}: open the full page">`
      + `<div class="jport">${picture(sp)}<span class="jzone">${z.name}</span>${fresh ? '<span class="jnew">NEW</span>' : ''}</div>`
      + `<div class="jbody"><div class="jname"><span class="n">${esc(sp.name)}</span><span class="r ${sp.rarity}">${sp.rarity}</span></div>`
      + `<div class="m"><span>${esc(sp.habitat)}</span><span>${sp.tagOnly ? 'Tagged' : 'Caught'} ${m(n)}</span>${sp.tagOnly ? '' : `<span>${sp.pts} pts</span>`}${sp.bait ? baitNote : ''}</div>`
      + `<div class="jfacts">${recordBlock(sp)}${depthBlock(sp)}</div>`
      + `<p class="d">${esc(sp.blurb)}</p><p class="d tip"><b>Tip</b>${esc(sp.tip)}</p></div></article>`;
  }
  function renderTabs() {
    el.jtabs.innerHTML = TABS(J.map).map((t) => {
      if (xTab(t.id)) return `<button type="button" class="jtab t-${t.id}${t.id === J.tab ? ' on' : ''}" data-tab="${t.id}" aria-pressed="${t.id === J.tab}"><i></i>${t.name}<small>${t.count()}</small></button>`;   // ch2:
      const all = ALL_SPECIES.filter((sp) => inTab(sp, t.id)), got = all.filter(found).length;
      const fresh = all.some((sp) => J.fresh.has(sp.id));
      return `<button type="button" class="jtab t-${t.id}${t.id === J.tab ? ' on' : ''}${fresh ? ' fresh' : ''}" data-tab="${t.id}" aria-pressed="${t.id === J.tab}"><i></i>${t.name}${t.id === 'all' ? '' : `<small>${got}/${all.length}</small>`}</button>`;
    }).join('');
    moreTabs();
  }
  // more sections than fit: the row fades at its right edge until it is scrolled to the end
  function moreTabs() { el.jtabs.classList.toggle('more', el.jtabs.scrollWidth - el.jtabs.clientWidth - el.jtabs.scrollLeft > 6); }
  el.jtabs.addEventListener('scroll', moreTabs, { passive: true });
  function renderList() {
    { const x = xTab(J.tab); if (x) { J.list = []; el.jsection.innerHTML = `<div class="jsec">${x.head()}</div>`; el.jgrid.innerHTML = x.render(); return; } }   // ch2:
    const all = ALL_SPECIES.filter((sp) => inTab(sp, J.tab));
    const list = all.slice();
    if (J.sort === 'rarity') list.sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || a.index - b.index);
    if (J.sort === 'found') list.sort((a, b) => found(b) - found(a) || a.index - b.index);
    J.list = list.map((sp) => sp.id);
    const got = all.filter(found).length, zone = secById(J.tab), jm = JMAPS.find((x) => x.id === J.map);
    const head = J.tab === 'all' ? [J.map === 'reef' ? 'Every creature' : jm.name, `${all.length} kinds, ${jm.all}`]
      : J.tab === 'squid' ? ['Squid & bait', `${got} of ${all.length} found`]
        : [zone.name, `${zone.from} to ${zone.to} m &middot; ${got} of ${all.length} found`];
    el.jsection.innerHTML = `<div class="jsec"><h3>${head[0]}</h3><span>${head[1]}</span></div><button type="button" id="jsort" aria-label="Change the order">${SORTS[J.sort]}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v15m0 0l-3.500-4m3.500 4l3.500-4M17 20V5m0 0l-3.500 4m3.500-4l3.500 4" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    const bait = J.tab !== 'squid' ? '' : `<div class="jbait"><div class="count">${BAIT}<b>${m(J.bait)}</b><span>bait</span></div>`
      + '<p><b>Every squid you catch is kept as bait, one each.</b> They paint themselves to match the water: watch for a shimmer with eyes, break the disguise with the headlamp or a bubble ring, and mind the ink.</p></div>';
    const here = onMap(J.map);
    const note = here.some(found) ? '' : J.map === MAP_ID
      ? `<div class="jnote"><b>No pages yet.</b> Every kind of creature you catch ${J.map === 'reef' ? '' : onMapName(J.map) + ' '}gets a page here, with your heaviest catch. Chase one down and DASH into it.</div>`
      : `<div class="jnote away"><b>${MAP_NAME[J.map].replace(/^the/, 'The')}</b> has creatures of its own, and none of them have been caught yet. Pick it on the title screen to dive there.</div>`;
    el.jgrid.innerHTML = note + bait + list.map(cardHTML).join('');
  }
  // how far along: the map's part open now, both maps in all, and a switch between the two parts
  const jall = document.createElement('span');
  jall.id = 'jall';
  el.jcount.parentElement.appendChild(jall);
  const jmaps = document.createElement('div');
  jmaps.id = 'jmaps'; jmaps.setAttribute('role', 'group'); jmaps.setAttribute('aria-label', 'Which map');
  el.jcount.parentElement.parentElement.insertBefore(jmaps, el.jcount.parentElement);
  function renderHead() {
    const here = onMap(J.map), got = here.filter(found).length, gotAll = ALL_SPECIES.filter(found).length;
    el.jcount.textContent = `${got} of ${here.length} found`;
    jall.textContent = `${gotAll} of ${ALL_SPECIES.length} in all`;
    el.jbarfill.style.width = (got / here.length) * 100 + '%';
    el.jbarfill.parentElement.classList.toggle('full', got === here.length);
    jmaps.innerHTML = JMAPS.map((m) => {
      const list = onMap(m.id), n = list.filter(found).length, fresh = list.some((sp) => J.fresh.has(sp.id));
      return `<button type="button" class="jmap m-${m.id}${m.id === J.map ? ' on' : ''}${fresh ? ' fresh' : ''}" data-jmap="${m.id}" aria-pressed="${m.id === J.map}">`
        + `${MAP_ICON[m.id]}<span><b>${m.short}</b><small>${n}/${list.length}${m.id === MAP_ID ? ' &middot; here' : ''}</small></span></button>`;
    }).join('');
  }
  function closeDetail() {
    if (!J.detail) return;
    J.detail = null;
    portraits?.stop();
    el.jdetail.classList.add('hidden');
    el.jdetail.innerHTML = '';
  }
  function openDetail(id) {
    const sp = ALL_SPECIES.find((s) => s.id === id);
    if (!sp) return;
    J.detail = id;
    const n = J.counts[sp.id] || 0, fresh = J.fresh.has(sp.id), at = J.list.indexOf(id), first = J.firstDepth[sp.id];
    const z = (!n && secById(J.tab)) || secOf(sp), away = sp.map !== MAP_ID;
    const nav = J.list.length > 1 ? `<button type="button" class="dnav prev" data-go="-1" aria-label="The page before"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`
      + `<button type="button" class="dnav next" data-go="1" aria-label="The next page"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : '';
    const stageHTML = `<div class="dstage z-${z.id}${n ? '' : ' unknown'}">${picture(sp)}<canvas id="jspin" aria-hidden="true"></canvas>`
      + `<span class="jzone">${z.name}</span>${n && fresh ? '<span class="jnew">NEW</span>' : ''}${nav}${at >= 0 ? `<span class="dpage">${at + 1} / ${J.list.length}</span>` : ''}</div>`;
    const back = '<button type="button" id="jdback" class="pill">All pages</button>';
    let info;
    if (!n) {
      info = `<div class="dhead"><div><h3>???</h3><div class="m">${away ? `<span class="away">${MAP_PIN}Lives ${onMapName(sp.map)}</span>` : 'Not found yet'}</div></div>${back}</div>`
        + `<p class="d lead">${away ? `Something lives ${sp.map !== 'reef' ? z.where : 'in ' + z.where} ${onMapName(sp.map)}, ${z.from} to ${z.to} m down. Dive there to find it.`
          : `Something lives ${sp.map !== 'reef' ? z.where : 'in ' + z.where}, ${z.from} to ${z.to} m down, that you have not ${sp.tagOnly ? 'met' : 'caught'} yet.`}</p>`
        + `<div class="dep"><div class="rtop">${GAUGE}<span class="lbl">Look in</span><b>${z.name}</b></div><div class="zbar">${ZBAR}<u style="left:${z.from}%;width:${z.to - z.from}%"></u></div><div class="ends"><span>surface</span><span>100 m</span></div></div>`
        + (z.from >= 12 && !away ? '<div class="tipbox"><b>Deep water</b><p>On a snorkel, breathe at the bubbling vents and springs on the way down. The Scuba Suit\'s tank lasts far longer.</p></div>' : '');
    } else {
      const tiles = sp.tagOnly ? [[m(n), 'tagged']] : [[m(n), 'caught'], [sp.pts, 'points each']];   // ch3: (tagOnly)
      if (first > 0) tiles.push([first + ' m', sp.tagOnly ? 'first met at' : 'first caught at']);
      if (sp.bait) tiles.push(['+1', 'bait each']);
      info = `<div class="dhead"><div><h3>${esc(sp.name)}</h3><div class="m"><span class="r ${sp.rarity}">${sp.rarity}</span><span>${esc(sp.habitat)}</span>${away ? `<span class="away">${MAP_PIN}${MAP_NAME[sp.map].replace(/^the /, '')}</span>` : ''}</div></div>${back}</div>`
        + `<div class="jfacts">${recordBlock(sp)}${depthBlock(sp)}</div>`
        + `<div class="dtiles">${tiles.map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>`
        + `<p class="d lead">${esc(sp.blurb)}</p>`
        + `<div class="tipbox"><b>How to ${sp.tagOnly ? 'tag' : 'catch'} it</b><p>${esc(sp.tip)}</p></div>`;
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
    const t = e.target.closest('[data-tab], [data-jmap], #jsort, .jcard, #jdback, .dnav');
    if (!t) return;
    if (t.dataset.jmap) { if (t.dataset.jmap !== J.map) { J.map = t.dataset.jmap; J.tab = 'all'; renderHead(); renderTabs(); renderList(); el.jscroll.scrollTop = 0; el.jtabs.scrollLeft = 0; moreTabs(); } }
    else if (t.dataset.tab) { const x = el.jtabs.scrollLeft; J.tab = t.dataset.tab; renderTabs(); renderList(); el.jscroll.scrollTop = 0; el.jtabs.scrollLeft = x;
      const on = el.jtabs.querySelector('.on'), a = on?.getBoundingClientRect(), b = el.jtabs.getBoundingClientRect();   // (the tab you chose comes all the way into view)
      if (on) el.jtabs.scrollLeft += a.right > b.right - 30 ? a.right - b.right + 30 : a.left < b.left ? a.left - b.left - 8 : 0;
      moreTabs(); }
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
    setFilling(on) { set('airfill', on, (v) => el.air.classList.toggle('fill', v)); },
    setDepth(depth, maxDepth) {
      set('dm', Math.round((depth / maxDepth) * 500), (v) => { el.depthmark.style.top = v / 5 + '%'; });
      set('dn', Math.round(depth), (v) => { el.depthnum.textContent = v + ' m'; });
    },
    setOutfit(name) {
      el.outfitIcon.innerHTML = ICON[name];
      el.outfitName.textContent = name === 'scuba' ? 'Scuba Suit' : 'Snorkel';
      el.outfit.classList.toggle('scuba', name === 'scuba');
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
    // k: the ink left on the mask, 1 as it hits .. 0 gone. A k higher than the last one is a new hit, and lands somewhere else.
    setInk(k) {
      set('ink', Math.round(Math.min(1, Math.max(0, k)) * 400), (v) => {
        const u = 1 - v / 400;   // how far through it is
        inkEl.style.display = v ? 'block' : 'none';
        inkEl.dataset.k = (v / 400).toFixed(2);
        if (v > inkWas) {
          inkStill = calm();   // (reduced motion: no pop and no slide, only a fade)
          inkTurn++; layInk();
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
      // long enough to be read: a second and a half, and more for each letter past the first few (style.css: it fades out at --t)
      const life = Math.min(9, 1.5 + Math.max(0, t.textContent.length - 14) * 0.075);
      t.style.setProperty('--t', (life - 0.4).toFixed(2) + 's');
      setTimeout(() => t.remove(), life * 1000);
    },

    // The strip of cards, one per creature. counts = { speciesId: number }
    renderCards(counts, outfit) {
      el.cards.innerHTML = SPECIES.map((sp) => {
        const known = counts[sp.id] > 0;
        const cls = ['card', known ? '' : 'unknown'].join(' ');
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
      if (more.opening && J.map !== MAP_ID) { J.map = MAP_ID; J.tab = 'all'; }   // (it opens on the map being played)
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
    addTab(t) { extraTabs.push(t); },   // ch2: a page of the journal another module draws
    // ch2: a small box at the end of the air bar for another module's HUD bits (chapter two's satchel pips); made once,
    // hidden until the module shows it (ch2story makes its own #ch2-pips there: asking for that id returns the same box)
    airSlot(id) { let b = document.getElementById(id); if (!b) { b = document.createElement('span'); b.id = id; b.className = 'hidden'; el.air.appendChild(b); } return b; },   // ch2:
    refreshTab(id) { if (J.tab === id && !el.journal.classList.contains('hidden')) { renderTabs(); renderList(); } },   // ch2:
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
      const d = Math.round(p.r * 2) * (p.nameUp ? -1 : 1);   // ch3: nameUp: the name above the ring (near the bottom edge)
      set('lockd', d, (v) => { const a = Math.abs(v); el.ring.style.width = el.ring.style.height = a + 'px'; el.pips.style.top = -(a / 2 + 22) + 'px'; el.lockname.style.top = (v < 0 ? -(a / 2 + 22) : a / 2 + 5) + 'px'; });
      set('lockst', p.state, (v) => { el.lock.className = v; });
      set('lockname', p.name, (v) => { el.lockname.textContent = v; });
      set('pips', p.pips, (v) => { el.pips.style.display = v < 0 ? 'none' : 'flex'; pipEls.forEach((e, i) => e.classList.toggle('on', i < v)); });
    },
  };
  return api;
}
