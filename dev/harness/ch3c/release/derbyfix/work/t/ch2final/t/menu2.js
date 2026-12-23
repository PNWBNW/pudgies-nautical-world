// Main menu, Replay chapter two and Start the journal over, mid-chapter, at awkward moments
const L = require('../../adv/lib.js');
const ALL = ['compass', 'tooth', 'horn', 'lens'];
async function home(page) { await page.evaluate(() => { document.getElementById('menu').click(); }); await page.waitForTimeout(200); await Promise.all([page.waitForNavigation({ timeout: 30000 }).catch(() => {}), page.evaluate(() => document.getElementById('jhome').click())]); await L.ready(page); }
const state = (page) => page.evaluate(() => { const d = __dive, s = d.story; return { map: d.mapId, title: !document.getElementById('title').classList.contains('hidden'), quest: getComputedStyle(document.getElementById('quest')).display, questCls: document.getElementById('quest').className, card: document.getElementById('story').classList.contains('hidden') ? null : document.getElementById('story-title').textContent, tray: !!(s.clam && s.clam.trayOpen), trayEl: !!document.querySelector('#clam-tray.open'), pips: document.getElementById('ch2-pips') ? !document.getElementById('ch2-pips').classList.contains('hidden') : null, st: s.ch2 ? JSON.parse(JSON.stringify(s.ch2.s)) : null, relics: s.ch2 ? s.ch2.relics : null, sub: document.querySelector('[data-map=rime] .msub').textContent, locked: document.querySelector('[data-map=rime]').classList.contains('locked') }; });
module.exports = async (page0, h) => {
  const { context, page } = await L.ctx(h.browser, 844, 390);
  const sp = await (async () => { await L.seed(page, { story: L.CH1 }, 'rime'); return page.evaluate(() => ({ reef: __dive.ALL_SPECIES.filter((s) => s.map === 'reef').map((s) => s.id), rime: __dive.ALL_SPECIES.filter((s) => s.map === 'rime').map((s) => s.id) })); })();
  const fish = () => { const counts = {}; for (const id of [...sp.reef.slice(0, 3), ...sp.rime.slice(0, 3)]) counts[id] = 2; return counts; };
  // 1. Main menu with the tray up, two placed, a third in flight
  await L.seed(page, { story: L.CH1, counts: fish(), ch2: { step: 'clam', met: true, held: ALL, placed: [], wrong: 0 } }, 'rime');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(300);
  await page.evaluate(() => { const d = __dive, c = d.story.clam, P = d.P; P.pos.set(c.pos.x + 3, c.pos.y + 1.5, c.pos.z + 3); for (let i = 0; i < 20; i++) { P.vel.set(0, 0, 0); d.step(1 / 30); } c.place('compass'); for (let i = 0; i < 40; i++) d.step(1 / 30); c.place('tooth'); for (let i = 0; i < 40; i++) d.step(1 / 30); c.place('horn'); d.step(1 / 30); });
  let s = await state(page); console.log('1 before', JSON.stringify(s));
  await home(page); s = await state(page); console.log('1 after', JSON.stringify(s));
  L.ok(s.title && !s.trayEl && !s.card && s.quest === 'none' && s.st.placed.join() === 'compass,tooth,horn', 'Main menu with the tray up and one in flight: title, no tray/card/?, placed kept ' + s.st.placed);
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(300);
  const objs = await page.evaluate(() => { const d = __dive; for (let i = 0; i < 30; i++) d.step(1 / 30); return d.story.clam.objects.map((o) => o.id + ':' + o.mode + ':' + o.socket); });
  L.ok(objs.join() === 'compass:socket:0,tooth:socket:1,horn:socket:2,lens:away:-1', 'dived again: the three in their sockets ' + objs);
  // 2. Main menu mid wrong check (between the gulp and the snap)
  await page.evaluate(() => { const d = __dive, c = d.story.clam, P = d.P; P.pos.set(c.pos.x + 3, c.pos.y + 1.5, c.pos.z + 3); for (let i = 0; i < 30 && !c.trayOpen; i++) { P.vel.set(0, 0, 0); d.step(1 / 30); } c.place('lens'); for (let i = 0; i < 55; i++) { P.vel.set(0, 0, 0); d.step(1 / 30); } });
  s = await state(page); console.log('2 before', JSON.stringify({ st: s.st, phase: await page.evaluate(() => __dive.story.clam.phase) }));
  await home(page); s = await state(page);
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(300);
  const r2 = await page.evaluate(() => { const d = __dive; for (let i = 0; i < 120; i++) d.step(1 / 30); return { st: d.story.ch2.s, phase: d.story.clam.phase, objs: d.story.pups.objects.map((o) => o.id + ':' + o.state) }; });
  console.log('2 after', JSON.stringify(r2));
  L.ok(r2.st.wrong === 1 && r2.st.held.length === 0 && r2.phase === 'shut', 'Main menu mid wrong check: exactly one wrong try counted after the reload ' + JSON.stringify(r2.st));
  // 3. Replay chapter two from the in-game menu mid-chapter (relics kept, rime fish reset, reef untouched)
  await L.seed(page, { story: L.CH1, counts: fish(), ch2: { step: 'pups', met: true, held: ['compass', 'horn'], clues: ['floe'], wrong: 3 }, relics: { compass: true, horn: true } }, 'rime');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(300);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
  await page.evaluate(() => document.getElementById('jreplay').click()); await page.waitForTimeout(600);
  await Promise.all([page.waitForNavigation({ timeout: 30000 }).catch(() => {}), page.evaluate(() => document.getElementById('jreplay').click())]); await L.ready(page);
  s = await state(page); let sv = await L.readSave(page);
  console.log('3 after', JSON.stringify(s), JSON.stringify({ ch2: sv.ch2, relics: sv.relics, counts: sv.counts, completed: sv.completed }));
  L.ok(s.map === 'rime' && s.title && !s.locked && s.st.step === 'intro' && sv.relics.compass && sv.relics.horn && sp.rime.every((id) => !sv.counts[id]) && sp.reef.slice(0, 3).every((id) => sv.counts[id] === 2), 'Replay chapter two mid-chapter: Rime title, intro, relics kept, Rime fish reset, reef fish kept');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(400);
  s = await state(page);
  L.ok(s.card === 'Old Brinewick reads the shard', 'after Replay: the opening card again (' + s.card + ')');
  // 4. Start the journal over on the Rime mid-dive: (fix) back to the title on the reef, Rime locked, everything fresh
  await L.seed(page, { story: L.CH1, counts: fish(), completed: { ch1: true }, ch2: { step: 'pups', met: true, held: ['compass', 'horn'], clues: ['floe', 'wall'], wrong: 3 }, relics: { compass: true, horn: true } }, 'rime');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(300);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
  const armTxt = await page.evaluate(() => { document.getElementById('jreset').click(); return document.getElementById('jreset').textContent; }); await page.waitForTimeout(600);
  console.log('4 armed text:', armTxt);
  await Promise.all([page.waitForNavigation({ timeout: 30000 }).catch(() => {}), page.evaluate(() => document.getElementById('jreset').click())]); await L.ready(page);
  s = await state(page); sv = await L.readSave(page);
  console.log('4 after', JSON.stringify(s), JSON.stringify({ ch2: sv.ch2, relics: sv.relics, completed: sv.completed, story: sv.story }));
  L.ok(s.map === 'reef' && s.title && s.locked && !sv.completed && (!sv.ch2 || sv.ch2.step === 'intro') && (!sv.relics || !Object.keys(sv.relics).length), 'journal over on the Rime: back to the title on the reef, Rime locked, chapter two and relics gone');
  L.ok(/both chapters/.test(armTxt), 'journal over: the question says it clears both chapters');
  // 5. reload in the middle of the opening card
  await L.seed(page, { story: L.CH1 }, 'rime');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#ch2-nav [data-go="1"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await L.reload(page); await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(400);
  s = await state(page);
  console.log('5 after', JSON.stringify(s));
  L.ok(s.card === 'Old Brinewick reads the shard', 'reload while reading the opening (page 2): the opening comes again (' + s.card + ', step ' + s.st.step + ')');
  // 6. '?' on the reef vs the Rime
  await L.seed(page, { story: { step: 2, done: false, hints: 1 } }, 'reef');
  const reefQ = await page.evaluate(async () => { const t = getComputedStyle(document.getElementById('quest')).display; __dive.startDive(); await new Promise((r) => setTimeout(r, 300)); return { title: t, dive: getComputedStyle(document.getElementById('quest')).display, cls: document.getElementById('quest').className, hints: document.getElementById('quest').dataset.hints }; });
  console.log('6 reef', JSON.stringify(reefQ));
  await L.seed(page, { story: L.CH1 }, 'rime');
  const rimeQ = await page.evaluate(async () => { const t = getComputedStyle(document.getElementById('quest')).display; __dive.startDive(); await new Promise((r) => setTimeout(r, 300)); return { title: t, dive: getComputedStyle(document.getElementById('quest')).display, cls: document.getElementById('quest').className, hints: document.getElementById('quest').dataset.hints, aria: document.getElementById('quest').getAttribute('aria-label') }; });
  console.log('6 rime', JSON.stringify(rimeQ));
  L.ok(rimeQ.dive === 'flex' && /ch2/.test(rimeQ.cls) && !rimeQ.hints, "Rime: '?' in the dive, no ghost-hint badge");
  await context.close(); L.summary('MENU');
};
