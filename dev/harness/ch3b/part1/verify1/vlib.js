// verify1 helpers (independent of the builder's lib.js)
const ORIGIN = 'http://game.local';
let fails = 0, passes = 0;
exports.ok = (c, m, extra = '') => { if (c) passes++; else fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (extra ? '  ' + extra : '')); };
exports.finish = (name) => { console.log(`${name}: ${passes} pass, ${fails} fail`); if (fails) process.exitCode = 1; };
exports.SHOTS = __dirname + '/shots/';
// a save from a player who finished chapter two (chapter one too), on the snorkel, map = rime
exports.ch2DoneSave = () => ({
  score: 4321, shells: 12, bait: 4, counts: {}, records: {}, firstDepth: {}, seen: {}, outfit: 'snorkel',
  story: { step: 5, done: true, hints: 0 }, brinewick: 'went', shellIds: [1, 2, 3], rimeShellIds: [4, 5],
  ch2: { step: 'done', clues: ['c1', 'c2', 'c3'], met: true, held: ['compass', 'tooth', 'horn', 'lens'], placed: ['compass', 'tooth', 'horn', 'lens'], wrong: 1, key: true, done: true },
  relics: { compass: true, tooth: true, horn: true, lens: true, key: true }, completed: { ch1: true, ch2: true },
});
exports.seed = async (page, save, map = 'rime') => {
  if (!page.url().startsWith(ORIGIN)) await page.goto(ORIGIN + '/style.css');
  await page.evaluate(([s, m]) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('deep-breath-v1', JSON.stringify(s)); localStorage.setItem('deep-breath-map', m); }, [save, map]);
};
exports.storage = (page) => page.evaluate(async () => JSON.stringify({
  local: Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]),
  session: Object.keys(sessionStorage).sort().map((k) => [k, sessionStorage.getItem(k)]),
  idb: indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name).sort() : 'n/a',
  cookie: document.cookie,
}));
exports.errs = (h) => h.log.filter((l) => /pageerror|^\[error\]/.test(l));
exports.ORIGIN = ORIGIN;
// counts WebGL renders (renderer.render) from here on
exports.countRenders = (page) => page.evaluate(() => { const r = window.__dive.renderer; if (!r.__vc) { r.__vc = 0; const o = r.render.bind(r); r.render = (...a) => { if (!/warm\.js/.test(new Error().stack)) r.__vc++; return o(...a); }; } return r.__vc; });
exports.renders = (page) => page.evaluate(() => window.__dive.renderer.__vc);
exports.st = (page) => page.evaluate(() => {
  const s = window.__stillsPlayer, box = [...document.querySelectorAll('#stills')].pop(), sk = box && box.querySelector('.st-skip');
  const r = sk && sk.getBoundingClientRect();
  const last = box && box.querySelector('.st-panel:last-child');
  return { playing: s && s.playing, index: s ? s.index : null, log: window.__stills && JSON.parse(JSON.stringify(window.__stills)), open: !!box && !box.hidden,
    skip: !!sk && !sk.hidden && r.width > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height, right: innerWidth - r.right } : null,
    bubbles: last ? [...last.querySelectorAll('.st-b')].map((b) => b.textContent) : [], cap: box ? box.querySelector('.st-cap').textContent : '',
    hint: box ? getComputedStyle(box.querySelector('.st-hint')).opacity : null, journal: window.__dive && window.__dive.G.journal, mode: window.__dive && window.__dive.G.mode };
});
