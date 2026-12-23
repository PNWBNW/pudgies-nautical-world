// verify1: my own helpers (real clicks, real keys; window.__dive only to read state)
const KEY = 'deep-breath-v1', MAPK = 'deep-breath-map';
const CH1 = { step: 5, done: true, hints: 0 };
const RELICS2 = { compass: true, tooth: true, horn: true, lens: true, key: true };
const ch2Done = (extra = {}) => ({ score: 777, shells: 12, bait: 3, outfit: 'snorkel', muted: true, story: { ...CH1 },
  counts: { puff: 2 }, records: { puff: 120 }, firstDepth: { puff: 3 }, seen: { puff: true },
  shellIds: [1, 2], rimeShellIds: [3, 4],
  ch2: { step: 'done', clues: ['a', 'b', 'c'], met: true, held: ['compass', 'tooth', 'horn', 'lens'], placed: ['compass', 'tooth', 'horn', 'lens'], wrong: 1, key: true, done: true },
  relics: { ...RELICS2 }, completed: { ch1: true, ch2: true }, ...extra });
async function seed(page, h, save, map) {
  const origin = new URL(h.url).origin;
  if (!page.url().startsWith(origin)) await page.goto(origin + '/style.css');
  await page.evaluate(([save, map, KEY, MAPK]) => {
    localStorage.clear();
    if (save) localStorage.setItem(KEY, typeof save === 'string' ? save : JSON.stringify(save));
    if (map) localStorage.setItem(MAPK, map);
  }, [save, map, KEY, MAPK]);
}
const ready = (page) => page.waitForFunction(() => window.__dive && window.__dive.G && window.__dive.G.mode === 'title', null, { timeout: 120000 });
async function goto(page, h, save, map) { await seed(page, h, save, map); await page.goto(h.url); await ready(page); await page.waitForTimeout(500); }
const read = (page) => page.evaluate((K) => JSON.parse(localStorage.getItem(K) || 'null'), KEY);
const raw = (page) => page.evaluate((K) => localStorage.getItem(K), KEY);
const mapId = (page) => page.evaluate(() => window.__dive.mapId);
const hat = (page) => page.evaluate(() => window.__dive.penguin.hat.visible);
async function clickSel(page, sel, mobile) { if (mobile) await page.tap(sel); else await page.click(sel); }
// tap the stills overlay like a finger / mouse (centre of the screen), 300 ms apart
async function tapStills(page, mobile, until = Infinity, max = 220) {
  const vp = page.viewportSize();
  for (let i = 0; i < max; i++) {
    const st = await page.evaluate(() => { const s = window.__dive.stills(); return { p: !!(s && s.playing), i: s ? s.index : -1 }; });
    if (!st.p || st.i >= until) return st;
    if (mobile) await page.touchscreen.tap(vp.width * 0.4, vp.height * 0.55); else await page.mouse.click(vp.width * 0.4, vp.height * 0.55);
    await page.waitForTimeout(300);
  }
  return null;
}
const stillsOn = (page) => page.waitForFunction(() => { const s = window.__dive.stills && window.__dive.stills(); return s && s.playing && s.index >= 0; }, null, { timeout: 30000 });
async function navWith(page, fn) { await Promise.all([page.waitForNavigation({ timeout: 120000 }), fn()]); await ready(page); await page.waitForTimeout(500); }
async function pickMap(page, id, mobile) { await navWith(page, () => clickSel(page, `.map-card[data-map="${id}"]`, mobile)); }
async function openJournal(page) { await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400); }
async function mainMenu(page) { await openJournal(page); await navWith(page, () => page.evaluate(() => document.getElementById('jhome').click())); }
async function satchelInfo(page) {   // open the journal's Satchel tab (if any) and read it
  await openJournal(page);
  const r = await page.evaluate(async () => {
    const t = document.querySelector('#jtabs .jtab.t-satchel');
    if (!t) return { tab: false };
    t.click(); await new Promise((r) => setTimeout(r, 300));
    const txt = document.getElementById('jgrid')?.innerText || document.getElementById('jscroll')?.innerText || '';
    const traded = [...document.querySelectorAll('.sat-it.traded')].map((e) => e.innerText.replace(/\s+/g, ' '));
    const items = [...document.querySelectorAll('.sat-it, .ch2-kt')].map((e) => (e.dataset.relic || e.className) + ':' + e.innerText.split('\n')[0]);
    return { tab: true, txt, traded, items };
  });
  return r;
}
async function closeJournal(page) { await page.evaluate(() => document.getElementById('jclose').click()); await page.waitForTimeout(300); }
async function swim(page, ms = 2500) { await page.keyboard.down('KeyW'); await page.waitForTimeout(ms); await page.keyboard.up('KeyW'); }
const errors = (h) => h.log.filter((l) => /pageerror|\[error\]/.test(l));
let fails = 0, passes = 0; const failList = [];
function check(name, ok, info = '') { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + String(info).slice(0, 600) : '')); if (!ok) { fails++; failList.push(name); } else passes++; return ok; }
function summary(h) { const e = errors(h); check('no page errors / console errors', e.length === 0, e.slice(0, 5).join(' | ')); console.log(`RESULT ${fails ? 'FAIL' : 'PASS'} (${passes} passed, ${fails} failed) ${failList.join('; ')}`); if (fails) process.exitCode = 1; }
const isMobile = (h) => !!h.context._options?.isMobile;
module.exports = { KEY, MAPK, CH1, RELICS2, ch2Done, seed, ready, goto, read, raw, mapId, hat, clickSel, tapStills, stillsOn, navWith, pickMap, openJournal, mainMenu, satchelInfo, closeJournal, swim, errors, check, summary, isMobile };
