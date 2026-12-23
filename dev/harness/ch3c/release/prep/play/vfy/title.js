// The map picker: locked and unlocked, at three sizes; switching; the lock; old saves; shells per map.
const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/vfy/';
module.exports = async (page, h) => {
  const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ready = () => page.waitForFunction(() => window.__dive, null, { timeout: 60000 });
  const sizes = [[844, 390, 'a'], [844, 300, 'b'], [390, 844, 'c']];
  const fits = async () => page.evaluate(() => { const p = document.querySelector('#title .panel').getBoundingClientRect(), o = document.getElementById('title'); const ms = [...document.querySelectorAll('.map-card, #start, .outfit-card')].map((e) => e.getBoundingClientRect()); return { over: o.scrollHeight > o.clientHeight + 1, inside: ms.every((r) => r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth), panelH: Math.round(p.height) }; });
  // A: a fresh player: reef, the Rime Coast locked
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(h.url); await ready(); await page.waitForTimeout(800);
  for (const [w, hh, t] of sizes) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300); const f = await fits(); ok(f.inside, `locked ${w}x${hh} everything on screen ${JSON.stringify(f)}`); await page.screenshot({ path: S + 'title-locked-' + t + '.png' }); }
  await page.setViewportSize({ width: 844, height: 390 });
  let st = await page.evaluate(() => ({ id: window.__dive.mapId, locked: document.querySelector('[data-map=rime]').classList.contains('locked'), sub: document.querySelector('[data-map=rime] .msub').textContent }));
  ok(st.id === 'reef' && st.locked && /Finish chapter one/.test(st.sub), 'fresh: reef, rime locked: ' + JSON.stringify(st));
  await page.click('[data-map=rime]'); await page.waitForTimeout(900);
  st = await page.evaluate(() => ({ id: window.__dive.mapId, key: localStorage.getItem('deep-breath-map') }));
  ok(st.id === 'reef' && st.key === null, 'locked click does nothing ' + JSON.stringify(st));
  // a saved map of rime while locked falls back to the reef
  await page.evaluate(() => localStorage.setItem('deep-breath-map', 'rime'));
  await page.goto(h.url); await page.waitForTimeout(500); await ready(); await page.waitForTimeout(1500);
  st = await page.evaluate(() => ({ id: window.__dive.mapId, key: localStorage.getItem('deep-breath-map') }));
  ok(st.id === 'reef' && st.key === 'reef', 'saved rime while locked -> reef ' + JSON.stringify(st));
  // no way in by the address: ?map=rime on a locked save is the reef, with the Rime Coast still locked
  await page.goto(h.url + '?map=rime'); await ready(); await page.waitForTimeout(800);
  st = await page.evaluate(() => ({ id: window.__dive.mapId, locked: document.querySelector('[data-map=rime]').classList.contains('locked'), sel: document.querySelector('[data-map=reef]').classList.contains('sel'), quest: getComputedStyle(document.getElementById('quest')).display }));
  ok(st.id === 'reef' && st.locked && st.sel, '?map=rime does not open it while locked ' + JSON.stringify(st));
  await page.evaluate(() => localStorage.setItem('deep-breath-map', 'rime'));
  await page.goto(h.url + '?map=rime&x=1'); await ready(); await page.waitForTimeout(800);
  st = await page.evaluate(() => ({ id: window.__dive.mapId, locked: document.querySelector('[data-map=rime]').classList.contains('locked'), key: localStorage.getItem('deep-breath-map') }));
  ok(st.id === 'reef' && st.locked && st.key === 'reef', '?map=rime plus a saved rime choice still the reef ' + JSON.stringify(st));
  const wmod = await page.evaluate(async () => Object.keys(await import('/js/world.js')).filter((k) => /URL/i.test(k)));
  ok(wmod.length === 0, 'world.js exports nothing read from the address ' + JSON.stringify(wmod));
  // an old save (from before maps): chapter one done, shells on the reef; no map key
  await page.evaluate(() => { localStorage.removeItem('deep-breath-map'); localStorage.setItem('deep-breath-v1', JSON.stringify({ counts: { ...{} }, shellIds: [0, 1, 2], shells: 3, story: { step: 5, done: true } })); });
  await page.goto(h.url); await ready(); await page.waitForTimeout(800);
  for (const [w, hh, t] of sizes) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300); const f = await fits(); ok(f.inside, `unlocked ${w}x${hh} everything on screen ${JSON.stringify(f)}`); await page.screenshot({ path: S + 'title-open-' + t + '.png' }); }
  await page.setViewportSize({ width: 844, height: 390 });
  st = await page.evaluate(() => ({ id: window.__dive.mapId, locked: document.querySelector('[data-map=rime]').classList.contains('locked'), shells: window.__dive.G.shells, ids: window.__dive.world.shells.filter((s) => s.taken).length }));
  ok(st.id === 'reef' && !st.locked, 'old save loads, rime open ' + JSON.stringify(st));
  await Promise.all([page.waitForNavigation(), page.click('[data-map=rime]')]); await ready(); await page.waitForTimeout(1000);
  st = await page.evaluate(() => ({ id: window.__dive.mapId, key: localStorage.getItem('deep-breath-map'), url: location.search, lede: document.querySelector('#title .lede').textContent.slice(0, 20) }));
  ok(st.id === 'rime' && st.key === 'rime' && st.url === '', 'switch to rime saved ' + JSON.stringify(st));
  await page.screenshot({ path: S + 'title-rime-a.png' });
  // shells: one picked on the rime goes in rimeShellIds; the reef's stay
  await page.click('#start'); await page.waitForTimeout(800);
  const before = await page.evaluate(() => window.__dive.G.shells);
  await page.evaluate(() => { const d = window.__dive, s = d.world.shells.find((s) => !s.taken && s.home.y > -10); d.input.state.enabled = false; for (let i = 0; i < 40; i++) { d.P.pos.copy(s.home); d.P.vel.set(0, 0, 0); d.step(1 / 30); } d.save(); });
  st = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); return { reef: s.shellIds, rime: s.rimeShellIds, shells: s.shells, story: s.story }; });
  ok(JSON.stringify(st.reef) === '[0,1,2]' && Array.isArray(st.rime) && st.rime.length === 1 && st.story && st.story.done, 'shells per map, story kept ' + JSON.stringify(st) + ' before ' + before);
  await page.goto(h.url); await ready(); await page.waitForTimeout(800);
  st = await page.evaluate(() => ({ id: window.__dive.mapId, taken: window.__dive.world.shells.filter((s) => s.taken).map((s) => s.id) }));
  ok(st.id === 'rime' && st.taken.length === 1, 'rime shell remembered ' + JSON.stringify(st));
  await Promise.all([page.waitForNavigation(), page.click('[data-map=reef]')]); await ready(); await page.waitForTimeout(800);
  st = await page.evaluate(() => ({ id: window.__dive.mapId, taken: window.__dive.world.shells.filter((s) => s.taken).map((s) => s.id) }));
  ok(st.id === 'reef' && JSON.stringify(st.taken) === '[0,1,2]', 'reef shells untouched ' + JSON.stringify(st));
};
// extra checks (verifier)
const extra = async (page, h) => {
  const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const ready = () => page.waitForFunction(() => window.__dive, null, { timeout: 60000 });
  // half-done chapter one: still locked
  await page.goto(h.url); await ready();
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('deep-breath-v1', JSON.stringify({ score: 5, story: { step: 3, done: false, hints: 1 } })); });
  await page.goto(h.url); await ready(); await page.waitForTimeout(500);
  let st = await page.evaluate(() => ({ locked: document.querySelector('[data-map=rime]').classList.contains('locked') }));
  ok(st.locked, 'step 3 save keeps rime locked');
  // counts, records, bait shared across maps; story untouched on rime; '?' absent; no story echo objects
  await page.evaluate(() => { localStorage.setItem('deep-breath-v1', JSON.stringify({ score: 777, bait: 4, counts: { pipkin: 3, krill: 2 }, records: { pipkin: 120, krill: 9 }, shellIds: [1], story: { step: 5, done: true, hints: 0 } })); localStorage.setItem('deep-breath-map', 'rime'); });
  await page.goto(h.url); await ready(); await page.waitForTimeout(600);
  await page.click('#start'); await page.waitForTimeout(800);
  st = await page.evaluate(() => { const d = window.__dive; return { map: d.mapId, score: d.G.score, bait: d.G.bait, c: [d.G.counts.pipkin, d.G.counts.krill], r: [d.G.records.pipkin, d.G.records.krill], quest: getComputedStyle(document.getElementById('quest')).display, chapter: d.story.chapter, shells: d.G.shells, ch2q: document.getElementById('quest').classList.contains('ch2') }; });
  ok(st.map === 'rime' && st.score === 777 && st.bait === 4 && st.c.join() === '3,2' && st.r.join() === '120,9' && st.quest === 'flex' && st.ch2q && st.chapter === 2, 'rime shares counts/records/bait, the \'?\' is chapter two\'s ' + JSON.stringify(st));   // merge: (was: no '?'; chapter two's story has its own)
  await page.evaluate(() => { const d = window.__dive; d.G.bait = 5; d.G.counts.krill = 3; d.save(); });
  await page.goto(h.url); await ready(); await page.waitForTimeout(500);
  st = await page.evaluate(() => { const d = window.__dive, s = JSON.parse(localStorage.getItem('deep-breath-v1')); return { map: d.mapId, bait: d.G.bait, k: d.G.counts.krill, story: s.story, reefShells: s.shellIds }; });
  ok(st.map === 'rime' && st.bait === 5 && st.k === 3 && st.story && st.story.done === true && JSON.stringify(st.reefShells) === '[1]', 'reload keeps rime, save intact ' + JSON.stringify(st));
  await Promise.all([page.waitForNavigation(), page.click('[data-map=reef]')]); await ready(); await page.waitForTimeout(800);
  await page.click('#start'); await page.waitForTimeout(800);
  st = await page.evaluate(() => { const d = window.__dive; return { map: d.mapId, bait: d.G.bait, k: d.G.counts.krill, done: d.story.done, quest: getComputedStyle(document.getElementById('quest')).display, taken: d.world.shells.filter((s) => s.taken).map((s) => s.id) }; });
  ok(st.map === 'reef' && st.bait === 5 && st.k === 3 && st.done && st.quest !== 'none' && st.taken.join() === '1', 'back on reef: story done, shells, bait ' + JSON.stringify(st));
  // corrupt/odd saves must not crash
  for (const bad of ['{', '"x"', 'null', JSON.stringify({ story: 'oops', rimeShellIds: 'no', counts: 5 })]) {
    await page.evaluate((b) => { localStorage.setItem('deep-breath-v1', b); localStorage.setItem('deep-breath-map', 'rime'); }, bad);
    await page.goto(h.url + '?map=rime'); await ready(); await page.waitForTimeout(400);
    await page.click('#start'); await page.waitForTimeout(400);
    st = await page.evaluate(() => window.__dive.mapId);
    ok(st === 'reef', 'odd save ' + bad.slice(0, 30) + ' loads the reef (no chapter one in it: locked)');
  }
  // ?map=garbage -> falls back
  await page.goto(h.url + '?map=moon'); await ready(); await page.waitForTimeout(300);
  ok(['reef', 'rime'].includes(await page.evaluate(() => window.__dive.mapId)), '?map=moon falls back');
};
const main0 = module.exports;
module.exports = async (page, h) => { await main0(page, h); await extra(page, h); };
