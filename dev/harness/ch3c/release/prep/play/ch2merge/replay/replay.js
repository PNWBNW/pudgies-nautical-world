// STAGE=replay: Replay chapter one / two, from the title and from the in-game menu, plus layouts at 844x390, 844x300, 390x844.
// Runs its own touch contexts (one per layout) on h.browser. Seeds saves; never plays the whole chapter.
const { devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.env.GAME_ROOT, ORIGIN = 'http://game.local', URL0 = ORIGIN + '/index.html';
const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/ch2merge/replay/shots/' + (process.env.TAG || 'r') + '-';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) passes++; else fails++; };
const errors = [];
async function ctx(browser, w, hgt) {
  const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: w, height: hgt }, screen: { width: w, height: hgt } });
  await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.body.classList.add('upright-ok')));
  await context.route(ORIGIN + '/**', async (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()); if (/REPLAYDBG/.test(m.text())) console.log(Date.now() % 100000, m.text()); });
  return { context, page };
}
const REEF = ['reefA', 'reefB'];
async function seed(page, save, map) {
  if (!page.url().startsWith(ORIGIN)) await page.goto(ORIGIN + '/style.css');
  await page.evaluate(([s, m]) => { localStorage.setItem('deep-breath-v1', JSON.stringify(s)); localStorage.setItem('deep-breath-map', m); }, [save, map]);
  await page.goto(URL0); await ready(page);
}
const ready = (page) => page.waitForFunction(() => window.__dive && window.__dive.story && document.querySelector('.map-card')).then(() => page.waitForTimeout(500));
const readSave = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
async function species(page) { return page.evaluate(() => ({ reef: __dive.ALL_SPECIES.filter((s) => s.map === 'reef').map((s) => s.id), rime: __dive.ALL_SPECIES.filter((s) => s.map === 'rime').map((s) => s.id) })); }
function baseSave(sp, extra = {}) {
  const counts = {}, records = {}, firstDepth = {}, seen = {};
  for (const id of [...sp.reef.slice(0, 5), ...sp.rime.slice(0, 3)]) { counts[id] = 3; records[id] = 420; firstDepth[id] = 12; seen[id] = true; }
  return { score: 1234, shells: 7, bait: 3, counts, records, firstDepth, seen, outfit: 'snorkel', story: { step: 5, done: true, hints: 0 }, brinewick: 'went', shellIds: [1, 2], rimeShellIds: [4], ...extra };
}
const CH2_MID = { step: 'pups', clues: ['c1', 'c2'], met: true, held: ['compass', 'tooth'], placed: ['compass'], wrong: 2, key: false, done: false };
function checkFish(s, sp, map, zero, tag) {
  const ids = sp[map].slice(0, 5).filter((id) => id in (s.counts || {}) || zero);
  const z = sp[map].every((id) => !s.counts[id] && !s.records[id] && !s.firstDepth[id] && !s.seen[id]);
  const kept = sp[map].slice(0, map === 'reef' ? 5 : 3).every((id) => s.counts[id] === 3 && s.records[id] === 420 && s.firstDepth[id] === 12 && s.seen[id] === true);
  ok(zero ? z : kept, `${tag}: ${map} fish ${zero ? 'all unknown (counts/records/firstDepth 0, seen false)' : 'untouched'}`);
}
async function tapTwice(page, sel, shotName) {
  await page.tap(sel); await page.waitForTimeout(500);   // review: (past the 450 ms double-tap guard)
  const armed = await page.evaluate((s) => { const b = document.querySelector(s); return { txt: b.textContent.trim(), armed: b.classList.contains('armed') }; }, sel);
  if (shotName) await page.screenshot({ path: S + shotName + '.png' });
  // (a tap through the test driver can take ~4 s under swiftshader, longer than the window: the confirming tap is a click)
  await page.evaluate((s) => { window.__before = 1; const b = document.querySelector(s); if (!b.classList.contains('armed')) { b.click(); return new Promise((r) => setTimeout(() => { b.click(); r(); }, 600)); } b.click(); }, sel);   // review: a confirm within 450 ms of arming is ignored
  await page.waitForFunction(() => !window.__before && window.__dive && window.__dive.story && document.querySelector('.map-card'), null, { timeout: 30000 }).catch(async (e) => { console.log('DIAG', JSON.stringify(await page.evaluate((s) => ({ before: window.__before, map: window.__dive && __dive.mapId, txt: document.querySelector(s)?.textContent, cls: document.querySelector(s)?.className, key: localStorage.getItem('deep-breath-map'), leaving: __dive.G.leaving, replayed: __dive.G.replayed }), sel)), errors); throw e; }); await page.waitForTimeout(500);
  return armed;
}
async function layoutCheck(page, tag, sels) {
  const r = await page.evaluate((sels) => {
    const vw = innerWidth, vh = innerHeight, out = {};
    const box = (e) => e.getBoundingClientRect();
    for (const [name, sel, against] of sels) {
      const e = document.querySelector(sel); if (!e || e.offsetParent === null) { out[name] = 'hidden'; continue; }
      const b = box(e);
      const over = (against || []).filter((a) => { const o = document.querySelector(a); if (!o || o.offsetParent === null) return false; const c = box(o); return b.left < c.right - 1 && b.right > c.left + 1 && b.top < c.bottom - 1 && b.bottom > c.top + 1; });
      // reachable: in the viewport, or in a scroller that can bring it there
      out[name] = { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), inView: b.left >= 0 && b.right <= vw + 1 && b.top >= 0 && b.bottom <= vh + 1, over };
    }
    return out;
  }, sels);
  console.log(tag, JSON.stringify(r));
  return r;
}
module.exports = async (page0, h) => {
  const browser = h.browser;
  // ===== A. chapter one from the title (844x390) =====
  let { context, page } = await ctx(browser, 844, 390);
  await page.goto(ORIGIN + '/style.css'); await page.evaluate(() => localStorage.clear()); await page.goto(URL0); await ready(page);
  const sp = await species(page);
  console.log('species reef', sp.reef.length, 'rime', sp.rime.length);
  // fresh save: nothing to replay
  ok(await page.evaluate(() => document.getElementById('replays').classList.contains('hidden')), 'fresh save: no Replay row on the title');
  await seed(page, baseSave(sp), 'reef');   // an older save: chapter one done, no saved.completed
  let t = await page.evaluate(() => ({ reefDone: document.querySelector('[data-map=reef]').classList.contains('done'), rimeLocked: document.querySelector('[data-map=rime]').classList.contains('locked'),
    row: !document.getElementById('replays').classList.contains('hidden'), b1: !document.querySelector('#replays [data-ch="1"]').classList.contains('hidden'), b2: !document.querySelector('#replays [data-ch="2"]').classList.contains('hidden'),
    check: getComputedStyle(document.querySelector('[data-map=reef] .mdone')).display }));
  console.log('A title', JSON.stringify(t));
  ok(t.reefDone && t.check === 'block' && !t.rimeLocked, 'older save with chapter one done: reef card has its check, Rime open');
  ok(t.row && t.b1 && !t.b2, 'title: Replay chapter one shown, chapter two not (not started)');
  await page.screenshot({ path: S + 'A-title-844x390.png' });
  // one tap arms, and after 4 s it is a first tap again
  await page.tap('#replays [data-ch="1"]'); await page.waitForTimeout(100);
  let txt = await page.evaluate(() => document.querySelector('#replays [data-ch="1"]').textContent.trim());
  ok(txt === "Tap again to replay chapter one: its story and the reef's fish start over", 'first tap: confirm text "' + txt + '"');
  await page.waitForTimeout(4200);
  await page.evaluate(() => document.querySelector('#replays [data-ch="1"]').click()); await page.waitForTimeout(700);   // review: (past the 450 ms double-tap guard)
  t = await page.evaluate(() => ({ step: __dive.story.step, done: __dive.story.done, armed: document.querySelector('#replays [data-ch="1"]').classList.contains('armed') }));
  ok(t.done && t.armed, 'a second tap after 4 s only arms again (nothing replayed) ' + JSON.stringify(t));
  await page.evaluate(() => { window.__before = 1; document.querySelector('#replays [data-ch="1"]').click(); });
  await page.waitForFunction(() => !window.__before && window.__dive && window.__dive.story && document.querySelector('.map-card'), null, { timeout: 60000 }); await page.waitForTimeout(500);
  let s = await readSave(page);
  t = await page.evaluate(() => ({ map: __dive.mapId, step: __dive.story.step, done: __dive.story.done, hints: __dive.story.hintsLeft, chapterOne: __dive.G.chapterOne, title: !document.getElementById('title').classList.contains('hidden'),
    reefDone: document.querySelector('[data-map=reef]').classList.contains('done'), rimeLocked: document.querySelector('[data-map=rime]').classList.contains('locked'), b1: !document.querySelector('#replays [data-ch="1"]').classList.contains('hidden'),
    unknown: __dive.ALL_SPECIES.filter((x) => x.map === 'reef').every((x) => !__dive.G.counts[x.id]) }));
  console.log('A after', JSON.stringify(t), JSON.stringify({ story: s.story, completed: s.completed, brinewick: s.brinewick, score: s.score, shells: s.shells, bait: s.bait, shellIds: s.shellIds }));
  ok(t.map === 'reef' && t.title, 'replayed from the title: reloaded on the reef title');
  ok(t.step === 0 && !t.done && t.hints === 3 && s.story.step === 0 && s.story.hints === 0, 'story at echo 1 with 3 ghost hints');
  ok(!('brinewick' in s), "Brinewick's card state cleared");
  checkFish(s, sp, 'reef', true, 'A'); checkFish(s, sp, 'rime', false, 'A');
  ok(t.unknown, 'in the game: every reef kind at 0 (journal ???)');
  ok(s.score === 1234 && s.shells === 7 && s.bait === 3 && s.shellIds.join() === '1,2' && s.rimeShellIds.join() === '4', 'points, shells (and which were picked up), bait kept');
  ok(s.completed && s.completed.ch1 === true && t.reefDone && t.chapterOne && !t.rimeLocked, 'chapter two still unlocked, chapter one check kept (saved.completed.ch1)');
  ok(t.b1, 'Replay chapter one still offered (chapter finished before)');
  // the journal shows ??? for the reef
  await page.tap('#start'); await page.waitForTimeout(500);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  t = await page.evaluate(() => ({ q: [...document.querySelectorAll('#jgrid h3, #jgrid .nm, #jgrid b')].slice(0, 40).map((e) => e.textContent).filter((x) => /\?\?\?/.test(x)).length, found: document.getElementById('jcount').textContent }));
  ok(/^0 of/.test(t.found), 'journal: "' + t.found + '"');
  await page.screenshot({ path: S + 'A-journal-after.png' });
  // and the Rime opens straight from the title (no need to finish chapter one again)
  await page.evaluate(() => document.getElementById('jhome').click()); await page.waitForNavigation({ timeout: 15000 }).catch(() => {}); await ready(page);
  await Promise.all([page.waitForNavigation({ timeout: 15000 }), page.tap('[data-map=rime]')]); await ready(page);
  ok(await page.evaluate(() => __dive.mapId === 'rime'), 'replayed chapter one: the Rime Coast card still opens the Rime');
  await context.close();

  // ===== B. chapter one from the in-game menu (reef), after catching on the replayed chapter =====
  ({ context, page } = await ctx(browser, 844, 390));
  await page.goto(ORIGIN + '/style.css'); await seed(page, baseSave(sp, { story: { step: 3, done: false, hints: 2 }, completed: { ch1: true } }), 'reef');
  await page.tap('#start'); await page.waitForTimeout(500);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  t = await page.evaluate(() => { const b = document.getElementById('jreplay'); return { vis: b.offsetParent !== null, ch: b.dataset.ch, txt: b.textContent.trim() }; });
  ok(t.vis && t.ch === '1' && t.txt === 'Replay chapter one', 'menu on the reef: "Replay chapter one" by Main menu ' + JSON.stringify(t));
  await page.screenshot({ path: S + 'B-menu-844x390.png' });
  const armedB = await tapTwice(page, '#jreplay', 'B-menu-armed-844x390');
  ok(armedB.armed && /^Tap again to replay chapter one/.test(armedB.txt), 'menu: first tap asks again');
  s = await readSave(page);
  t = await page.evaluate(() => ({ map: __dive.mapId, mode: __dive.G.mode, title: !document.getElementById('title').classList.contains('hidden'), step: __dive.story.step, hints: __dive.story.hintsLeft }));
  ok(t.map === 'reef' && t.title && t.step === 0 && t.hints === 3, 'menu replay: reloaded into the reef title, echo 1, 3 hints ' + JSON.stringify(t));
  checkFish(s, sp, 'reef', true, 'B'); checkFish(s, sp, 'rime', false, 'B');
  ok(s.score === 1234 && s.shells === 7 && s.bait === 3 && s.completed.ch1 && !('brinewick' in s), 'menu replay: points/shells/bait kept, check kept, Brinewick cleared');
  // finishing again: the check stays and Brinewick's card is there again at the Berg
  await page.tap('#start'); await page.waitForTimeout(400);
  await page.evaluate(() => { __dive.story.load({ step: 5, done: true, hints: 0 }); __dive.save(); });
  s = await readSave(page);
  ok(s.completed.ch1 && s.story.done, 'finished again: saved.completed.ch1 still true');
  await context.close();

  // ===== C. chapter two from the title (reef title), seeded mid-chapter =====
  ({ context, page } = await ctx(browser, 844, 390));
  await page.goto(ORIGIN + '/style.css'); await seed(page, baseSave(sp, { ch2: CH2_MID, relics: { compass: true, tooth: true }, ch2clam: { t: 300, seen: false } }), 'reef');
  t = await page.evaluate(() => ({ b1: !document.querySelector('#replays [data-ch="1"]').classList.contains('hidden'), b2: !document.querySelector('#replays [data-ch="2"]').classList.contains('hidden'), rimeDone: document.querySelector('[data-map=rime]').classList.contains('done') }));
  ok(t.b1 && t.b2 && !t.rimeDone, 'title: both Replay links; Rime not checked (not finished) ' + JSON.stringify(t));
  await page.screenshot({ path: S + 'C-title-both-844x390.png' });
  const armedC = await tapTwice(page, '#replays [data-ch="2"]', 'C-title-armed2-844x390');
  ok(armedC.txt === "Tap again to replay chapter two: its story and the Rime Coast's fish start over (relics stay, as keepsakes)", 'chapter two confirm mentions the relics: "' + armedC.txt + '"');
  s = await readSave(page);
  t = await page.evaluate(() => ({ map: __dive.mapId, s: __dive.story.ch2 && __dive.story.ch2.s, b2: !document.querySelector('#replays [data-ch="2"]').classList.contains('hidden') }));
  console.log('C after', JSON.stringify({ t, ch2: s.ch2, relics: s.relics, ch2clam: s.ch2clam, completed: s.completed }));
  ok(t.map === 'rime', 'replayed chapter two from the reef title: reloaded on the Rime title');
  ok(!s.ch2 && !s.ch2clam && t.s && t.s.step === 'intro' && t.s.held.length === 0, 'chapter two state fresh (intro, nothing held)');
  ok(s.relics && s.relics.compass && s.relics.tooth, 'relics kept as keepsakes');
  checkFish(s, sp, 'rime', true, 'C'); checkFish(s, sp, 'reef', false, 'C');
  ok(s.story.done && s.completed.ch1 && s.score === 1234 && s.shells === 7 && s.bait === 3, 'chapter one, points, shells, bait untouched');
  ok(!t.b2, 'Replay chapter two no longer offered (not started, never finished)');
  await context.close();

  // ===== D. chapter two finished, replayed from the in-game menu on the Rime =====
  ({ context, page } = await ctx(browser, 844, 390));
  await page.goto(ORIGIN + '/style.css'); await seed(page, baseSave(sp, { ch2: { ...CH2_MID, held: ['compass', 'tooth', 'horn', 'lens'], placed: ['compass', 'tooth', 'horn', 'lens'], key: true, done: true, step: 'done' }, relics: { compass: true, tooth: true, horn: true, lens: true, key: true }, ch2clam: { t: 900, seen: true } }), 'rime');
  t = await page.evaluate(() => ({ map: __dive.mapId, rimeDone: document.querySelector('[data-map=rime]').classList.contains('done'), sub: document.querySelector('[data-map=rime] .msub').textContent }));
  ok(t.map === 'rime' && t.rimeDone && t.sub === 'Chapter two complete', 'finished chapter two: Rime card checked, "Chapter two complete" ' + JSON.stringify(t));
  await page.tap('#start'); await page.waitForTimeout(500);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  t = await page.evaluate(() => { const b = document.getElementById('jreplay'); return { vis: b.offsetParent !== null, ch: b.dataset.ch, txt: b.textContent.trim() }; });
  ok(t.vis && t.ch === '2' && t.txt === 'Replay chapter two', 'menu on the Rime: "Replay chapter two" ' + JSON.stringify(t));
  await page.screenshot({ path: S + 'D-menu-rime-844x390.png' });
  await tapTwice(page, '#jreplay');
  s = await readSave(page);
  t = await page.evaluate(() => ({ map: __dive.mapId, title: !document.getElementById('title').classList.contains('hidden'), rimeDone: document.querySelector('[data-map=rime]').classList.contains('done'), sub: document.querySelector('[data-map=rime] .msub').textContent, st: __dive.story.ch2.s.step }));
  console.log('D after', JSON.stringify({ t, ch2: s.ch2, relics: s.relics, completed: s.completed }));
  ok(t.map === 'rime' && t.title, 'menu replay on the Rime: reloaded into the Rime title');
  ok(s.completed.ch2 === true && s.completed.ch1 === true && t.rimeDone, 'chapter two check kept (saved.completed.ch2)');
  ok(s.relics.key && s.relics.lens && Object.keys(s.relics).length === 5, 'all five relics kept');
  ok(!s.ch2 || (s.ch2.step === 'intro' && !s.ch2.done && !s.ch2.held.length), 'chapter two progress reset');
  checkFish(s, sp, 'rime', true, 'D'); checkFish(s, sp, 'reef', false, 'D');
  ok(s.story.done, 'chapter one untouched');
  await context.close();

  // ===== E. "Start the journal over" still closes the Rime (the checks go with it) =====
  ({ context, page } = await ctx(browser, 844, 390));
  // (merge: a full fresh start: chapter two's progress, the clam's and the relics go too; a double tap within 450 ms is one tap)
  await page.goto(ORIGIN + '/style.css'); await seed(page, baseSave(sp, { completed: { ch1: true, ch2: true }, ch2: CH2_MID, relics: { compass: true, key: true }, ch2clam: { t: 99, seen: true } }), 'reef');
  await page.tap('#start'); await page.waitForTimeout(400);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
  await page.evaluate(() => { const b = document.getElementById('jreset'); b.click(); b.click(); });
  s = await readSave(page);
  ok(!!s.completed && !!s.ch2 && !!s.relics, 'journal over: a quick double tap (under 450 ms) does nothing');
  await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('jreset').click());
  s = await readSave(page);
  t = await page.evaluate(() => ({ locked: document.querySelector('[data-map=rime]').classList.contains('locked'), rep: document.getElementById('jreplay').offsetParent !== null }));
  ok(!s.completed && t.locked && !t.rep, 'journal over: checks cleared, Rime locked, no Replay in the menu ' + JSON.stringify(t));
  ok(!s.ch2 && !s.relics && !s.ch2clam, 'journal over: saved.ch2, saved.relics, saved.ch2clam cleared ' + JSON.stringify({ ch2: s.ch2, relics: s.relics, ch2clam: s.ch2clam }));
  await context.close();

  // ===== E2. "Start the journal over" on the Rime Coast: chapter two's live state is emptied too =====
  ({ context, page } = await ctx(browser, 844, 390));
  await page.goto(ORIGIN + '/style.css'); await seed(page, baseSave(sp, { completed: { ch1: true, ch2: true }, ch2: CH2_MID, relics: { compass: true, key: true }, ch2clam: { t: 99, seen: true } }), 'rime');
  await page.tap('#start'); await page.waitForTimeout(600);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
  await page.evaluate(() => document.getElementById('jreset').click()); await page.waitForTimeout(500);
  // (fix: the Rime is locked again, so the game goes back to the title on the reef)
  await Promise.all([page.waitForNavigation({ timeout: 30000 }).catch(() => {}), page.evaluate(() => document.getElementById('jreset').click())]);
  await page.waitForFunction(() => window.__dive && document.getElementById('title'), null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(400);
  s = await readSave(page);
  t = await page.evaluate(() => ({ map: __dive.mapId, title: !document.getElementById('title').classList.contains('hidden'), locked: document.querySelector('[data-map=rime]').classList.contains('locked') }));
  ok(t.map === 'reef' && t.title && t.locked, 'journal over on the Rime: back to the title on the reef, Rime locked ' + JSON.stringify(t));
  t = { st: s.ch2 || { step: 'intro', held: [] }, relics: s.relics || {} };
  ok(!s.completed && (!s.ch2 || (s.ch2.step === 'intro' && !s.ch2.held.length && !s.ch2.clues.length && !s.ch2.met)) && (!s.relics || !Object.keys(s.relics).length) && (!s.ch2clam || (!s.ch2clam.seen && !s.ch2clam.t)), 'journal over on the Rime: a fresh chapter two, no relics, no checks ' + JSON.stringify({ ch2: s.ch2, relics: s.relics, ch2clam: s.ch2clam, completed: s.completed }));
  ok(t.st.step === 'intro' && !t.st.held.length && !Object.keys(t.relics).length, 'journal over on the Rime: the chapter two written is fresh');
  await context.close();

  // ===== F. layouts =====
  for (const [w, hh] of [[844, 390], [844, 300], [390, 844]]) {
    ({ context, page } = await ctx(browser, w, hh));
    await page.goto(ORIGIN + '/style.css'); await seed(page, baseSave(sp, { ch2: CH2_MID, completed: { ch1: true } }), 'reef');
    const tag = `${w}x${hh}`;
    await page.screenshot({ path: S + `F-title-${tag}.png` });
    let L = await layoutCheck(page, 'title ' + tag, [['r1', '#replays [data-ch="1"]', ['#start', '.maps', '.how', '.lede']], ['r2', '#replays [data-ch="2"]', ['#start', '.maps', '.how', '.lede']], ['start', '#start', []]]);
    const scrollable = await page.evaluate(() => { const o = document.getElementById('title'); return o.scrollHeight - o.clientHeight; });
    ok(L.r1 !== 'hidden' && !L.r1.over.length && !L.r2.over.length && L.r1.h >= 30, `title ${tag}: Replay links clear of the cards, Dive in, text (scroll ${scrollable}px)`);
    ok(L.start.inView || scrollable > 0, `title ${tag}: Dive in reachable`);
    await page.tap('#replays [data-ch="1"]'); await page.waitForTimeout(150);
    await page.screenshot({ path: S + `F-title-armed-${tag}.png` });
    L = await layoutCheck(page, 'title armed ' + tag, [['r1', '#replays [data-ch="1"]', ['#start', '.maps', '.how', '.lede']]]);
    ok(!L.r1.over.length, `title ${tag}: armed link clear`);
    // the menu
    await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(400);
    await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
    const which = await page.evaluate(() => (document.getElementById('jreplay').offsetParent !== null ? '#jreplay' : document.getElementById('jreplay2').offsetParent !== null ? '#jreplay2' : null));
    if (which === '#jreplay2') await page.evaluate(() => document.getElementById('jreplay2').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: S + `F-menu-${tag}.png` });
    L = await layoutCheck(page, 'menu ' + tag, [['rep', which || '#jreplay', ['#jhome', '#jclose', '#jtools', '#jmaps', '#jreset', '.jtitle']], ['close', '#jclose', []], ['home', '#jhome', ['#jclose', '#jtools']]]);
    ok(which && L.rep !== 'hidden' && !L.rep.over.length && L.rep.inView, `menu ${tag}: ${which} visible, clear of Main menu / Back / tools`);
    ok(L.close.inView && L.home.inView && !L.home.over.length, `menu ${tag}: Main menu and Back to the water still in view`);
    if (which) {
      await page.tap(which); await page.waitForTimeout(150);
      if (which === '#jreplay2') await page.evaluate(() => document.getElementById('jreplay2').scrollIntoView({ block: 'center' }));
      await page.screenshot({ path: S + `F-menu-armed-${tag}.png` });
      L = await layoutCheck(page, 'menu armed ' + tag, [['rep', which, ['#jhome', '#jclose', '#jtools', '#jmaps', '#jreset', '.jtitle']], ['close', '#jclose', []]]);
      ok(!L.rep.over.length && L.rep.inView && L.close.inView, `menu ${tag}: armed text fits, Back to the water in view`);
      await page.waitForTimeout(4300);
      ok(await page.evaluate((s) => { const b = document.querySelector(s); return !b.classList.contains('armed') && /^Replay chapter/.test(b.textContent.trim()); }, which), `menu ${tag}: back to "Replay chapter ..." after 4 s`);
    }
    await context.close();
  }
  ok(errors.length === 0, 'page errors: ' + errors.length + ' ' + errors.slice(0, 3).join(' | '));
  console.log(`REPLAY: ${passes} pass, ${fails} fail` + (fails ? '' : ' ALL PASS'));
};
