// STAGE=review: adversarial probes of Replay chapter, the Rime '?', the stub glue, chapter one untouched.
// GAME_ROOT=<merge or full copy> node harness.js ch2merge/review/probe.js --mobile   (EXPECT=none|all)
const fs = require('fs');
const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch2merge/review/shots/' + (process.env.TAG || 'p') + '-';
fs.mkdirSync(S.replace(/[^/]*$/, ''), { recursive: true });
module.exports = async (page, h) => {
  const expect = process.env.EXPECT || 'none';
  let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) passes++; else fails++; };
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()); });
  const ORIGIN = new URL(h.url).origin;
  const ready = () => page.waitForFunction(() => window.__dive && window.__dive.story && document.querySelector('.map-card'), null, { timeout: 60000 }).then(() => page.waitForTimeout(500));
  async function seed(save, map) {
    if (!page.url().startsWith(ORIGIN)) await page.goto(ORIGIN + '/style.css');
    await page.evaluate(([s, m]) => { localStorage.clear(); if (s !== undefined) localStorage.setItem('deep-breath-v1', typeof s === 'string' ? s : JSON.stringify(s)); localStorage.setItem('deep-breath-map', m); }, [save, map]);
    await page.goto(h.url); await ready();
  }
  const readSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
  const sp = { reef: [], rime: [] };
  await seed(undefined, 'reef');
  Object.assign(sp, await page.evaluate(() => ({ reef: __dive.ALL_SPECIES.filter((s) => s.map === 'reef').map((s) => s.id), rime: __dive.ALL_SPECIES.filter((s) => s.map === 'rime').map((s) => s.id) })));
  const fishSave = (extra) => {
    const counts = {}, records = {}, firstDepth = {}, seen = {};
    for (const id of [...sp.reef.slice(0, 4), ...sp.rime.slice(0, 3)]) { counts[id] = 3; records[id] = 420; firstDepth[id] = 12; seen[id] = true; }
    return { score: 50, shells: 2, bait: 1, counts, records, firstDepth, seen, outfit: 'snorkel', ...extra };
  };
  const vis = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => !e.classList.contains('hidden') && e.offsetParent !== null).map((e) => e.id || e.dataset.ch), sel);
  const clickTwiceFast = (sel, gap) => page.evaluate(async ([s, g]) => { window.__before = 1; const b = document.querySelector(s); b.click(); await new Promise((r) => setTimeout(r, g)); if (window.__before) b.click(); }, [sel, gap]);
  const reloaded = (ms = 30000) => page.waitForFunction(() => !window.__before && window.__dive && window.__dive.story && document.querySelector('.map-card'), null, { timeout: ms }).then(() => true, () => false);

  // 1. fresh save: nothing to replay, anywhere
  await seed(undefined, 'reef');
  ok((await vis('.replay')).length === 0, 'fresh: no Replay buttons on the title');
  await page.evaluate(() => { __dive.startDive(); document.getElementById('menu').click(); }); await page.waitForTimeout(300);
  ok((await vis('.replay')).length === 0, 'fresh: no Replay in the menu');

  // 2. junk saves: no page errors, the title comes up
  for (const junk of ['{"completed":true,"ch2":null,"relics":5,"story":"x"}', '{"completed":{"ch1":"yes"},"ch2":[],"story":{"step":"5"}}', 'null', '[1,2]', '{bad json']) {
    const n0 = errors.length;
    await seed(junk, 'rime');
    const t = await page.evaluate(() => ({ map: __dive.mapId, rime: document.querySelector('[data-map=rime]').className }));
    ok(errors.length === n0, 'junk save ' + junk + ' -> no errors, map ' + t.map + ' ' + t.rime);
  }

  // 3. a quick double tap (two clicks 120 ms apart): should NOT replay without a readable confirm
  await seed(fishSave({ story: { step: 5, done: true, hints: 0 } }), 'reef');
  await clickTwiceFast('#replays [data-ch="1"]', 120);
  const dbl = await reloaded(6000);
  const s3 = await readSave();
  ok(!dbl && s3.story && s3.story.done, 'double tap 120 ms: no replay (story still done: ' + JSON.stringify(s3.story) + ')');
  await page.screenshot({ path: S + 'dbl-after.png' });

  // 4. replay ch1 while on the Rime title (Rime fish and ch2 kept, lands on the reef title)
  const CH2_MID = { step: 'pups', clues: ['c1', 'c2'], met: true, held: ['compass'], placed: [], wrong: 1, key: false, done: false };
  await seed(fishSave({ story: { step: 5, done: true, hints: 0 }, ch2: CH2_MID, relics: { compass: true } }), 'rime');
  ok((await vis('#replays .replay')).join() === '1,2', 'Rime title: both Replay links ' + (await vis('#replays .replay')).join());
  await page.screenshot({ path: S + 'rime-title.png' });
  await page.tap('#replays [data-ch="1"]'); await page.waitForTimeout(700);
  await page.screenshot({ path: S + 'rime-armed.png' });
  await page.evaluate(() => { window.__before = 1; const b = document.querySelector('#replays [data-ch="1"]'); if (!b.classList.contains('armed')) { b.click(); setTimeout(() => b.click(), 600); } else b.click(); });
  ok(await reloaded(), 'replay ch1 from the Rime: reloaded');
  let s = await readSave(), t = await page.evaluate(() => ({ map: __dive.mapId, step: __dive.story.step, done: __dive.story.done, rimeLocked: document.querySelector('[data-map=rime]').classList.contains('locked') }));
  ok(t.map === 'reef' && t.step === 0 && !t.done && !t.rimeLocked, 'lands on the reef, echo 1, Rime open ' + JSON.stringify(t));
  ok(JSON.stringify(s.ch2) === JSON.stringify(CH2_MID) && s.relics && s.relics.compass, 'ch2 and relics untouched by a ch1 replay');
  ok(sp.rime.slice(0, 3).every((id) => s.counts[id] === 3) && sp.reef.every((id) => !s.counts[id]), 'Rime fish kept, reef fish reset');
  ok(s.completed && s.completed.ch1, 'completed.ch1 kept');

  // 5. then Main menu from a dive: still on the reef, completed kept, story still echo 1
  await page.evaluate(() => { __dive.startDive(); document.getElementById('menu').click(); }); await page.waitForTimeout(300);
  ok((await vis('#journal .replay')).length === 1, 'menu after a ch1 replay offers Replay chapter one (started: completed)');
  await page.evaluate(() => { window.__before = 1; document.getElementById('jhome').click(); }); ok(await reloaded(), 'Main menu reloads');
  s = await readSave();
  ok(s.completed && s.completed.ch1 && s.story.step === 0 && !s.story.done, 'after Main menu: completed kept, story at echo 1 ' + JSON.stringify(s.story));

  // 6. replay ch2 mid-dive on the Rime from the menu
  await seed(fishSave({ story: { step: 5, done: true, hints: 0 }, ch2: CH2_MID, relics: { compass: true } }), 'rime');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(800);
  const q = await page.evaluate(() => ({ q: getComputedStyle(document.getElementById('quest')).display, cls: document.getElementById('quest').className, card: document.getElementById('story-title').textContent, ghost: getComputedStyle(document.getElementById('story-ghost')).display }));
  if (expect === 'none') ok(q.q === 'none' && /early look/.test(q.card) && /still on their way/.test(await page.evaluate(() => document.getElementById('story-text').textContent)), 'no parts: no "?", "pups coming soon" card ' + JSON.stringify(q));
  else ok(q.q !== 'none' && /ch2/.test(q.cls), 'all parts: "?" on the Rime ' + JSON.stringify(q));
  ok(q.ghost === 'none', 'no ghost button on the Rime');
  if (expect !== 'none') {   // '?' re-reads the story
    await page.evaluate(() => { const x = document.getElementById('story-x'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await page.waitForTimeout(300);
    await page.tap('#quest').catch(() => {}); await page.waitForTimeout(500);
    const c = await page.evaluate(() => ({ shown: !document.getElementById('story').classList.contains('hidden'), title: document.getElementById('story-title').textContent }));
    ok(c.shown, '"?" opens the story card: ' + c.title);
    await page.screenshot({ path: S + 'rime-quest.png' });
    await page.evaluate(() => { const x = document.getElementById('story-x'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await page.waitForTimeout(200);
  }
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
  ok((await vis('#journal .replay')).length === 1, 'Rime menu: one Replay chapter two button ' + (await page.evaluate(() => [...document.querySelectorAll('#journal .replay')].map((b) => b.dataset.ch + ':' + b.className).join(' '))));
  const jsel = await page.evaluate(() => { const b = [...document.querySelectorAll('#journal .replay')].find((e) => !e.classList.contains('hidden') && e.offsetParent); return b ? '#' + b.id : null; });
  await page.evaluate((sel) => { window.__before = 1; const b = document.querySelector(sel); b.click(); setTimeout(() => b.click(), 600); }, jsel);
  ok(await reloaded(), 'replay ch2 mid-dive: reloaded');
  s = await readSave(); t = await page.evaluate(() => ({ map: __dive.mapId, title: !document.getElementById('title').classList.contains('hidden'), ch2: window.__ch2 && __ch2.ch2.s }));
  ok(t.map === 'rime' && t.title, 'lands on the Rime title');
  ok(!s.ch2 || s.ch2.step === 'intro' || (expect !== 'none'), 'ch2 back to its start ' + JSON.stringify(s.ch2));
  ok(s.relics && s.relics.compass, 'relics kept ' + JSON.stringify(s.relics));
  ok(s.story.done && s.completed.ch1, 'chapter one kept');
  ok(sp.rime.every((id) => !s.counts[id]) && sp.reef.slice(0, 4).every((id) => s.counts[id] === 3), 'Rime fish reset, reef fish kept');
  if (expect !== 'none') {
    await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(800);
    const c = await page.evaluate(() => ({ title: document.getElementById('story-title').textContent, held: __ch2.ch2.s.held.length, withPups: __ch2.pups.objects.filter((o) => o.state !== 'won').length, clamOpen: __ch2.clam.open, pips: document.querySelectorAll('#ch2-pips .on, #ch2-pips .lit').length }));
    ok(/Brinewick/.test(c.title) && c.held === 0 && c.withPups === 4 && !c.clamOpen, 'after replay ch2: Brinewick again, 0 held, 4 with the pups, clam shut ' + JSON.stringify(c));
  }

  // 7. replay ch2 on a save where chapter two was never touched: hidden; with completed.ch2 only (old journal): shown
  await seed(fishSave({ story: { step: 5, done: true, hints: 0 } }), 'reef');
  ok((await vis('#replays .replay')).join() === '1', 'ch2 untouched: only Replay chapter one');
  // old save: ch2 done, no completed
  await seed(fishSave({ story: { step: 5, done: true, hints: 0 }, ch2: { step: 'done', clues: ['a', 'b', 'c'], met: true, held: ['compass', 'tooth', 'horn', 'lens'], placed: ['compass', 'tooth', 'horn', 'lens'], wrong: 0, key: true, done: true }, relics: { compass: true, tooth: true, horn: true, lens: true, key: true } }), 'reef');
  t = await page.evaluate(() => ({ badge: [...document.querySelectorAll('.map-card.done')].map((c) => c.dataset.map).join(), sub: document.querySelector('[data-map=rime] .msub').textContent }));
  ok(t.badge === 'reef,rime' && t.sub === 'Chapter two complete', 'old save, both done: both badges, "Chapter two complete" ' + JSON.stringify(t));
  await page.screenshot({ path: S + 'badges.png' });

  // 8. chapter one: the '?' clue card and the ghost button on the reef
  await seed(fishSave({ story: { step: 1, done: false, hints: 0 } }), 'reef');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(600);
  t = await page.evaluate(() => ({ q: getComputedStyle(document.getElementById('quest')).display }));
  ok(t.q !== 'none', 'reef: "?" shows mid chapter one');

  ok(errors.length === 0, 'page errors: ' + errors.length + ' ' + errors.slice(0, 4).join(' | '));
  console.log(`PROBE ${expect}: ${passes} pass, ${fails} fail${fails ? '' : ' ALL PASS'}`);
};
