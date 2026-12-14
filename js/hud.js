// Everything drawn over the 3D view: meters, buttons, the journal.
import { SPECIES, TAGS_NEEDED } from './fish.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ICON_SHAPE = {
  pipkin: [15, 6], dabble: [11, 13], zebra: [12, 10], lantern: [14, 9], tuck: [17, 6], puff: [12, 12], ribbon: [19, 4], grouper: [16, 12], comet: [18, 6],
};
export function fishIcon(sp) {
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

export function createHud() {
  const el = {
    hud: $('hud'), score: $('score'), combo: $('combo'), air: $('air'), airfill: $('airfill'), airnum: $('airnum'),
    cards: $('cards'), depthmark: $('depthmark'), depthnum: $('depthnum'), limit: $('limit'), vignette: $('vignette'),
    lock: $('lock'), ring: $('lock').querySelector('.ring'), pips: $('pips'), lockname: $('lockname'), arrow: $('arrow'),
    toasts: $('toasts'), hint: $('hint'), outfit: $('outfit'), outfitIcon: $('outfit-icon'), outfitName: $('outfit-name'),
    sound: $('sound'), charge: $('charge'), btnA: $('btnA'), btnB: $('btnB'),
    title: $('title'), journal: $('journal'), jgrid: $('jgrid'), jcount: $('jcount'),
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
  let zoneAnim = null;
  let last = {};
  const set = (key, value, apply) => { if (last[key] !== value) { last[key] = value; apply(value); } };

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

    toast(html, cls = '') {
      const t = document.createElement('div');
      t.className = 'toast ' + cls;
      t.innerHTML = html;
      el.toasts.appendChild(t);
      while (el.toasts.children.length > 3) el.toasts.firstChild.remove();
      setTimeout(() => t.remove(), 1500);
    },

    // The strip of nine cards. counts = { speciesId: number }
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
    renderJournal(counts) {
      const found = SPECIES.filter((sp) => counts[sp.id] > 0).length;
      el.jcount.textContent = `${found} of ${SPECIES.length} found`;
      el.jgrid.innerHTML = SPECIES.map((sp) => {
        const n = counts[sp.id] || 0;
        const where = `${sp.band[0]} to ${sp.band[1]} m`;
        if (!n) return `<div class="jcard unknown">${fishIcon(sp)}<div><div class="n">Not found yet</div><div class="m">${where}${sp.needsScuba ? ' &middot; needs the Scuba Suit' : ''}</div></div></div>`;
        return `<div class="jcard">${fishIcon(sp)}<div><div class="n">${esc(sp.name)}</div><div class="m"><span class="r ${sp.rarity}">${sp.rarity}</span> &middot; ${where}</div></div><div class="d">${esc(sp.blurb)} Caught ${n}. Worth ${sp.pts} pts.</div></div>`;
      }).join('');
    },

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
