// Chapter two unlocks only through the save: no ?map= bypass; locked on a fresh save; the whole of chapter one
// (t4, by teleport) opens the Rime Coast card with no reload; back at the Berg, Old Brinewick's card; "Later" keeps it
// unlocked and he comes back next time; "Dive the Rime Coast" lands in the Rime Coast; the lock state survives reloads.
// node harness.js vfy/unlock.js --mobile     (screenshots in next/unlock/)
const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/next/unlock/';
const t4 = require('../t4.js');
module.exports = async (page, h) => {
  let fails = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) { fails++; process.exitCode = 1; } };
  const ready = () => page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  const cardState = () => page.evaluate(() => { const c = document.querySelector('[data-map=rime]'); return { map: window.__dive.mapId, locked: c.classList.contains('locked'), sub: c.querySelector('.msub').textContent, key: localStorage.getItem('deep-breath-map'), story: (JSON.parse(localStorage.getItem('deep-breath-v1') || 'null') || {}).story || null, chapterOne: !!window.__dive.G.chapterOne }; });
  const brineOpen = () => page.evaluate(() => !document.getElementById('brinewick').classList.contains('hidden'));
  await page.setViewportSize({ width: 844, height: 390 });

  // 1. fresh save, and the old bypass in the address
  await page.goto(h.url); await ready(); await page.evaluate(() => localStorage.clear());
  await page.goto(h.url + '?map=rime'); await ready(); await page.waitForTimeout(600);
  let st = await cardState();
  ok(st.map === 'reef' && st.locked && !st.chapterOne, 'fresh save + ?map=rime: reef, Rime locked ' + JSON.stringify(st));
  await page.click('[data-map=rime]'); await page.waitForTimeout(700);
  st = await cardState();
  ok(st.map === 'reef' && st.key === null, 'locked card click does nothing ' + JSON.stringify(st));
  await page.screenshot({ path: S + 'title-locked.png' });
  await page.evaluate(() => localStorage.clear());

  // 2. chapter one, all of it (t4: start, five echoes, the shard, the ending screen, closed)
  const code0 = process.exitCode;
  await t4(page, h);
  ok(process.exitCode === code0 || process.exitCode === undefined, 't4 chapter one run passed (see its log above)');
  st = await cardState();
  ok(st.map === 'reef' && !st.locked && st.chapterOne && st.story && st.story.done === true && st.story.step === 5 && st.sub.startsWith('Chapter two'), 'chapter one done: Rime card unlocked with no reload ' + JSON.stringify(st));
  ok(!(await brineOpen()), 'no Brinewick card down at the ruins');

  // 3. back to the Berg: Old Brinewick's card
  const swimTo = (x, y, z, n = 30) => page.evaluate(([x, y, z, n]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 200; P.stunT = 0; d.step(1 / 60); } d.input.state.enabled = true; }, [x, y, z, n]);
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  await swimTo(0, -20, 60);   // on the way home, away from the Berg
  ok(!(await brineOpen()), 'not yet: still away from the Berg');
  await page.evaluate(() => { const P = window.__dive.P; P.yaw = Math.PI; P.pitch = -0.1; });
  await swimTo(2, -1.2, 18, 20);
  ok(await brineOpen(), 'at the Berg: Old Brinewick');
  const card = await page.evaluate(() => ({ paused: window.__dive.G.paused, title: document.getElementById('brine-name').textContent, text: document.querySelector('#brinewick .text, #brinewick .brine-text').innerText.replace(/\s+/g, ' '), go: document.getElementById('brine-go').textContent, later: document.getElementById('brine-later').textContent }));
  ok(card.paused && /Rime Coast/.test(card.text) && /seal pups/.test(card.text) && card.go === 'Dive the Rime Coast', 'card: ' + JSON.stringify(card));
  const fits = () => page.evaluate(() => { const p = document.querySelector('#brinewick .panel'), r = p.getBoundingClientRect(), b = document.getElementById('brine-go').getBoundingClientRect(), l = document.getElementById('brine-later').getBoundingClientRect(); return { w: innerWidth, h: innerHeight, panel: [r.left, r.top, r.right, r.bottom].map(Math.round), go: [b.top, b.bottom].map(Math.round), later: [l.top, l.bottom].map(Math.round), scrolls: p.scrollHeight > p.clientHeight + 1, inside: b.bottom <= innerHeight && l.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: S + 'brinewick-844x390.png' }); let f = await fits(); ok(f.inside && !f.scrolls, 'fits 844x390 ' + JSON.stringify(f));
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {}); await page.waitForTimeout(200);
  await page.setViewportSize({ width: 844, height: 300 }); await page.waitForTimeout(250); await page.screenshot({ path: S + 'brinewick-844x300.png' }); f = await fits(); ok(f.inside, 'fits 844x300 ' + JSON.stringify(f));
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(250); await page.screenshot({ path: S + 'brinewick-390x844.png' }); f = await fits(); ok(f.inside, 'fits 390x844 ' + JSON.stringify(f));
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(300);

  // 4. "Later": closed, still unlocked (in the save and on the title card), and he is there again next time back
  await page.click('#brine-later'); await page.waitForTimeout(200);
  st = await cardState();
  const later = await page.evaluate(() => ({ open: !document.getElementById('brinewick').classList.contains('hidden'), paused: window.__dive.G.paused, brine: JSON.parse(localStorage.getItem('deep-breath-v1')).brinewick }));
  ok(!later.open && !later.paused && !st.locked && st.story.done && later.brine === 'later', 'Later: closed, playing, still unlocked ' + JSON.stringify({ ...later, locked: st.locked }));
  await swimTo(2, -1.5, 20, 30);
  ok(!(await brineOpen()), 'staying at the Berg does not bring him straight back');
  await swimTo(60, -3, 60); await swimTo(2, -1.2, 18, 20);
  ok(await brineOpen(), 'away and back: Old Brinewick again');
  await page.click('#brine-later'); await page.waitForTimeout(200);

  // 5. the lock state survives a reload (and is unlocked on the title screen)
  await page.reload(); await ready(); await page.waitForTimeout(600);
  st = await cardState();
  ok(st.map === 'reef' && !st.locked && st.chapterOne, 'reload after Later: reef, Rime unlocked ' + JSON.stringify(st));
  await page.screenshot({ path: S + 'title-unlocked.png' });

  // 6. "Dive the Rime Coast" from the card lands in the Rime Coast
  await page.click('#start'); await page.waitForTimeout(600);
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  await swimTo(60, -3, 60); await swimTo(2, -1.2, 18, 20);
  ok(await brineOpen(), 'a new dive: Old Brinewick when back at the Berg');
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.click('#brine-go')]); await ready(); await page.waitForTimeout(800);
  st = await cardState();
  ok(st.map === 'rime' && st.key === 'rime' && !st.locked && st.story.done, 'Dive the Rime Coast: on the Rime Coast ' + JSON.stringify(st));
  await page.screenshot({ path: S + 'rime-title-after-go.png' });
  await page.click('#start'); await page.waitForTimeout(900);
  await page.screenshot({ path: S + 'rime-dive.png' });
  const r = await page.evaluate(() => ({ map: window.__dive.mapId, chapter: window.__dive.story.chapter, mode: window.__dive.G.mode }));
  ok(r.map === 'rime' && r.chapter === 2 && r.mode === 'play', 'diving on the Rime Coast ' + JSON.stringify(r));
  await page.reload(); await ready(); await page.waitForTimeout(600);
  st = await cardState();
  ok(st.map === 'rime' && !st.locked, 'reload: still the Rime Coast, unlocked ' + JSON.stringify(st));
  // 7. once unlocked, chapter two stays unlocked even if chapter one is replayed (saved.completed.ch1 is kept)
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); s.story = { step: 4, done: false, hints: 0 }; localStorage.setItem('deep-breath-v1', JSON.stringify(s)); });
  await page.goto(h.url + '?map=rime'); await ready(); await page.waitForTimeout(600);
  st = await cardState();
  ok(st.map === 'rime' && !st.locked && st.key === 'rime', 'chapter one replayed (completed.ch1 kept): the Rime Coast stays unlocked with ?map=rime ' + JSON.stringify(st));
  // 7b. the save is still the key: with chapter one neither done nor ever completed (a fresh journal), it closes again
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); s.story = { step: 4, done: false, hints: 0 }; delete s.completed; localStorage.setItem('deep-breath-v1', JSON.stringify(s)); });
  await page.goto(h.url + '?map=rime'); await ready(); await page.waitForTimeout(600);
  st = await cardState();
  ok(st.map === 'reef' && st.locked && st.key === 'reef', 'chapter one never completed in the save: locked, reef, even with ?map=rime ' + JSON.stringify(st));
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  ok(errs.length === 0, 'errors: ' + errs.length + ' ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `UNLOCK: ${fails} FAILED` : 'UNLOCK: ALL PASS');
};
