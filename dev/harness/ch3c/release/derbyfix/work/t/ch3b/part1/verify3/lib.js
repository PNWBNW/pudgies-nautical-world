// verify3 shared helpers (independent of the builder's lib)
const ORIGIN = 'http://game.local';
exports.ORIGIN = ORIGIN;
exports.CH2_DONE = { score: 4321, shells: 12, bait: 4, counts: {}, records: {}, firstDepth: {}, seen: {}, outfit: 'snorkel',
  story: { step: 5, done: true, hints: 0 }, brinewick: 'went', shellIds: [1, 2, 3], rimeShellIds: [4, 5],
  ch2: { step: 'done', clues: ['floe', 'wall', 'stone'], met: true, held: ['compass', 'tooth', 'horn', 'lens'], placed: ['compass', 'tooth', 'horn', 'lens'], wrong: 1, key: true, done: true },
  relics: { compass: true, tooth: true, horn: true, lens: true, key: true }, completed: { ch1: true, ch2: true } };
// instrument: storage writes, IndexedDB opens, WebGL draws
exports.instrument = (page) => page.addInitScript(() => {
  window.__w = { writes: [], idb: [], draws: 0 };
  const S = Storage.prototype;
  for (const m of ['setItem', 'removeItem', 'clear']) { const o = S[m]; S[m] = function (...a) { window.__w.writes.push([m, this === sessionStorage ? 's' : 'l', a[0], performance.now()]); return o.apply(this, a); }; }
  try { const io = IDBFactory.prototype.open; IDBFactory.prototype.open = function (...a) { window.__w.idb.push(a[0]); return io.apply(this, a); }; } catch (_) {}
  for (const P of [window.WebGL2RenderingContext && WebGL2RenderingContext.prototype, window.WebGLRenderingContext && WebGLRenderingContext.prototype].filter(Boolean)) {
    for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[m]; if (o) P[m] = function (...a) { window.__w.draws++; return o.apply(this, a); }; }
  }
});
exports.seed = async (page, save, map = 'rime') => {
  await page.goto(ORIGIN + '/style.css');
  await page.evaluate(([s, m]) => { localStorage.clear(); sessionStorage.clear(); if (s) localStorage.setItem('deep-breath-v1', JSON.stringify(s)); if (m) localStorage.setItem('deep-breath-map', m); }, [save, map]);
};
exports.storage = (page) => page.evaluate(() => JSON.stringify({ l: Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]), s: Object.keys(sessionStorage).sort().map((k) => [k, sessionStorage.getItem(k)]) }));
exports.st = (page) => page.evaluate(() => {
  const s = window.__stillsPlayer, box = document.getElementById('stills');
  const last = box && [...box.querySelectorAll('.st-panel')].pop();
  const sk = box && box.querySelector('.st-skip');
  const r = sk && sk.getBoundingClientRect();
  return { idx: s ? s.index : null, playing: s ? s.playing : null, log: window.__stills, open: !!box && !box.hidden && !box.classList.contains('st-gone'),
    skip: !!sk && !sk.hidden && getComputedStyle(sk).display !== 'none' && r.width > 0 ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null,
    cap: box ? (box.querySelector('.st-cap') || {}).textContent || '' : '',
    bubbles: last ? [...last.querySelectorAll('.st-b')].map((b) => b.textContent.trim()) : [],
    note: last ? [...last.querySelectorAll('.st-note .ln')].map((b) => b.textContent.trim()) : [],
    journal: window.__dive && window.__dive.G.journal };
});
let fails = 0; const out = [];
exports.check = (ok, what, extra = '') => { if (!ok) fails++; const l = (ok ? 'PASS ' : 'FAIL ') + what + (extra ? ' ' + extra : ''); out.push(l); console.log(l); };
exports.done = (name) => { console.log(name + ': ' + (fails ? fails + ' FAIL' : 'ALL PASS')); if (fails) process.exitCode = 1; };
exports.errors = (h) => h.log.filter((l) => /pageerror|^\[error\]/.test(l) && !/GPU stall due to ReadPixels/.test(l));
exports.tapAt = async (page, x, y) => { await page.touchscreen.tap(x, y); };
