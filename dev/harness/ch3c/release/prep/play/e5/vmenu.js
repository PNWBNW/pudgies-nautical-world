// Verify: try to break "Main menu" (journal #jhome, ending #ending-home). Each case: set up, go home, check the title and the save.
const OUT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/e5/verify/';
const { seedSave } = require('/tmp/claude-0/s/926375762468/scratchpad/unlock-helper.js');
module.exports = async (page, h) => {
  let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.setViewportSize({ width: 844, height: 390 });
  const boot = async (save, map) => {
    await page.goto('http://game.local/style.css');
    await page.evaluate(([s, m]) => { localStorage.clear(); localStorage.setItem('deep-breath-v1', JSON.stringify(s)); if (m) localStorage.setItem('deep-breath-map', m); }, [save, map]);
    await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(600);
  };
  const title = () => page.evaluate(() => ({ title: !document.getElementById('title').classList.contains('hidden'), map: window.__dive.mapId,
    sel: [...document.querySelectorAll('.map-card')].filter((c) => c.classList.contains('sel') || c.getAttribute('aria-pressed') === 'true').map((c) => c.dataset.map).join(','),
    outfit: [...document.querySelectorAll('.outfit-card.sel')].map((c) => c.dataset.outfit).join(','),
    save: JSON.parse(localStorage.getItem('deep-breath-v1') || 'null') }));
  const home = async (via = '#jhome') => {
    if (via === '#jhome') { await page.click('#menu'); await page.waitForTimeout(250); }
    await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click(via)]);
    await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(500);
    return title();
  };
  const base = { story: { step: 4, done: false, hints: 1 }, score: 1234, shells: 3, outfit: 'scuba', counts: { pipkin: 4 } };

  // 1. mid-dash, with a fish caught this dive
  await boot(base); await page.click('#start'); await page.waitForTimeout(300);
  await page.evaluate(() => { const d = window.__dive; document.getElementById('story').classList.add('hidden'); d.P.pitch = -0.3; d.P.dashing = true; d.P.dashT = 0.3; d.P.charging = true; d.P.charge = 0.6; d.G.score += 50; d.step(1 / 60); });
  let t = await home();
  ok(t.title && t.map === 'reef' && t.save.score === 1284 && t.save.story.step === 4 && t.save.story.hints === 1 && t.outfit === 'scuba', `mid-dash -> title reef, score 1234+50 kept, step 4, hints 1, scuba ${JSON.stringify({ title: t.title, map: t.map, score: t.save.score, story: t.save.story, outfit: t.outfit })}`);
  await page.click('#start'); await page.waitForTimeout(300);
  t = await page.evaluate(() => ({ step: window.__dive.story.step, left: window.__dive.story.hintsLeft, score: window.__dive.G.score, outfit: window.__dive.P.outfit }));
  ok(t.step === 4 && t.left === 2 && t.score === 1284 && t.outfit === 'scuba', `dive in again restores it ${JSON.stringify(t)}`);

  // 2. during the ghost (a hint just spent), then with the clue card open
  ok(await page.evaluate(() => !document.getElementById('story').classList.contains('hidden') && !document.getElementById('story-ghost').classList.contains('hidden')), 'the riddle shown on diving in carries the ghost button');
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  await page.click('#quest'); await page.waitForTimeout(150); await page.click('#story-ghost'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__dive.story.ghost.on), 'ghost flying');
  t = await home();
  ok(t.title && t.save.story.hints === 2, `during the ghost -> the spent hint is kept (hints used ${t.save.story.hints})`);
  await page.click('#start'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => window.__dive.story.hintsLeft === 1 && !window.__dive.story.ghost.on), 'dive in: 1 hint left, no ghost left over');
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  await page.click('#quest'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => !document.getElementById('story').classList.contains('hidden')), 'clue card open');
  await page.click('#menu'); await page.waitForTimeout(250);
  await page.screenshot({ path: OUT + 'menu-over-card.png' });
  const cov = await page.evaluate(() => { const r = document.getElementById('jhome').getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && (e.id === 'jhome' || e.closest('#jhome')) ? 'jhome' : (e && (e.id || e.className)); });
  ok(cov === 'jhome', `Main menu is on top of the clue card (${cov})`);
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click('#jhome')]); await page.waitForFunction(() => window.__dive); await page.waitForTimeout(500);
  t = await title(); ok(t.title && t.save.story.step === 4, 'clue card open -> title');

  // 3. at the surface (snorkel), double tap on Main menu
  await boot({ ...base, outfit: 'snorkel' }); await page.click('#start'); await page.waitForTimeout(300);
  await page.evaluate(() => { const d = window.__dive; document.getElementById('story').classList.add('hidden'); d.P.dived = true; d.P.pos.y = -0.3; d.P.pitch = 0.3; for (let i = 0; i < 90; i++) d.step(1 / 30); });
  const surf = await page.evaluate(() => window.__dive.P.surfaced);
  await page.click('#menu'); await page.waitForTimeout(250);
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.evaluate(() => { const b = document.getElementById('jhome'); b.click(); b.click(); })]);
  await page.waitForFunction(() => window.__dive); await page.waitForTimeout(500);
  t = await title(); ok(t.title && t.outfit === 'snorkel' && t.save.score === 1234, `at the surface (surfaced ${surf}), double tap -> title, snorkel ${JSON.stringify({ outfit: t.outfit, score: t.save.score })}`);

  // 4. Rime Coast
  await page.goto('http://game.local/style.css'); await page.evaluate(() => localStorage.clear());
  await seedSave(page, h, { map: 'rime' });
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); s.score = 777; s.shells = 2; localStorage.setItem('deep-breath-v1', JSON.stringify(s)); });
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(600);
  await page.click('#start'); await page.waitForTimeout(400);
  await page.evaluate(() => { const d = window.__dive; d.G.score += 5; document.getElementById('story')?.classList.add('hidden'); });
  t = await home();
  ok(t.title && t.map === 'rime' && t.save.score === 782 && t.save.story.done, `Rime -> Rime title, score kept, chapter one still done ${JSON.stringify({ map: t.map, sel: t.sel, score: t.save.score, story: t.save.story })}`);
  ok(await page.evaluate(() => /Rime Coast/.test(document.querySelector('#title .lede').textContent)), 'Rime title text');
  await page.screenshot({ path: OUT + 'menu-title-rime.png' });

  // 5. Brinewick's card pending (shard found, his card up at the Berg): menu, home, he comes back later
  await boot({ story: { step: 5, done: true, hints: 0 }, score: 2000, outfit: 'scuba' }, 'reef');
  await page.click('#start'); await page.waitForTimeout(300);
  await page.evaluate(() => { const d = window.__dive; d.showBrinewick(true); });
  const brineMenu = await page.evaluate(() => { const r = document.getElementById('menu').getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && e.closest('#menu') ? 'menu' : (e && (e.id || e.className)); });
  console.log('   with Brinewick\'s card up, the menu button is ' + (brineMenu === 'menu' ? 'reachable' : 'covered by ' + brineMenu));
  await page.evaluate(() => document.getElementById('brine-later').click());
  t = await home();
  ok(t.title && t.save.brinewick === 'later' && t.save.story.done && t.save.score === 2000, `Brinewick seen, Later, home -> kept ${JSON.stringify({ brine: t.save.brinewick, story: t.save.story })}`);
  ok(t.sel.includes('reef') || t.sel === '', `title map cards: selected "${t.sel}"`);

  // 6. the ending card's Main menu
  await boot({ ...base, story: { step: 4, done: false, hints: 0 } }); await page.click('#start'); await page.waitForTimeout(300);
  await page.evaluate(() => { const d = window.__dive; document.getElementById('story').classList.add('hidden'); d.P.pos.copy(d.story.shardAt); d.P.pos.x += 3.2; for (let i = 0; i < 90; i++) { d.P.air = 200; d.step(1 / 30); } });
  ok(await page.evaluate(() => window.__dive.story.done), 'shard taken from 3.2 m (reach 3.6 m)');
  await page.waitForFunction(() => !document.getElementById('ending').classList.contains('hidden'), null, { timeout: 10000 });
  for (const [w, hh] of [[844, 390], [844, 300], [390, 844]]) {
    await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {}); await page.waitForTimeout(100); await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250);
    const f = await page.evaluate(() => { const a = document.getElementById('ending-close').getBoundingClientRect(), b = document.getElementById('ending-home').getBoundingClientRect(), p = document.querySelector('#ending .panel');
      return { a: [a.left, a.top, a.right, a.bottom].map(Math.round), b: [b.left, b.top, b.right, b.bottom].map(Math.round), overlap: !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top), on: b.bottom <= innerHeight && a.bottom <= innerHeight && b.right <= innerWidth, scrolls: p.scrollHeight > p.clientHeight + 1 }; });
    ok(!f.overlap && f.on && !f.scrolls, `ending ${w}x${hh}: both buttons on screen, no overlap, no scroll ${JSON.stringify(f)}`);
    await page.screenshot({ path: OUT + `ending-${w}x${hh}.png` });
  }
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {}); await page.setViewportSize({ width: 844, height: 390 });
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click('#ending-home')]); await page.waitForFunction(() => window.__dive); await page.waitForTimeout(500);
  t = await title(); ok(t.title && t.save.story.done && t.save.story.step === 5, `ending Main menu -> title, chapter one done ${JSON.stringify(t.save.story)}`);
  ok(await page.evaluate(() => !document.querySelector('.map-card[data-map="rime"]').disabled), 'Rime card unlocked on the title');

  // 7. float-up must not collect the shard
  await boot({ ...base, story: { step: 4, done: false, hints: 0 } }); await page.click('#start'); await page.waitForTimeout(300);
  const fl = await page.evaluate(() => { const d = window.__dive; document.getElementById('story').classList.add('hidden'); d.P.pos.copy(d.story.shardAt); d.P.pos.y -= 4; d.P.air = 0; for (let i = 0; i < 120; i++) d.step(1 / 30); return { done: d.story.done, float: d.P.floatUp, dist: +d.P.pos.distanceTo(d.story.shardAt).toFixed(2) }; });
  ok(!fl.done, `out of air under the shard: floated up past it, not collected ${JSON.stringify(fl)}`);

  // the menu's layouts
  await boot(base); await page.click('#start'); await page.waitForTimeout(300); await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  await page.click('#menu'); await page.waitForTimeout(300);
  for (const [w, hh] of [[844, 390], [844, 300], [390, 844]]) {
    await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {}); await page.waitForTimeout(100); await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
    const f = await page.evaluate(() => { const a = document.getElementById('jclose').getBoundingClientRect(), b = document.getElementById('jhome').getBoundingClientRect();
      const side = document.querySelector('.jside'); const kids = [...side.children].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
      let ov = 0; for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) { const p = kids[i], q = kids[j]; if (p.right > q.left + 1 && q.right > p.left + 1 && p.bottom > q.top + 1 && q.bottom > p.top + 1) ov++; }
      return { home: [b.left, b.top, b.right, b.bottom].map(Math.round), close: [a.left, a.top, a.right, a.bottom].map(Math.round), on: b.bottom <= innerHeight && b.right <= innerWidth && b.top >= 0, overlaps: ov, scrolls: side.scrollHeight > side.clientHeight + 1 }; });
    ok(f.on && f.overlaps === 0 && !f.scrolls, `menu ${w}x${hh}: Main menu on screen, side panel overlaps ${f.overlaps}, scroll ${f.scrolls} ${JSON.stringify(f)}`);
    await page.screenshot({ path: OUT + `menu-${w}x${hh}.png` });
  }
  ok(errs.length === 0, 'page errors: ' + errs.length + ' ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAIL` : 'ALL PASS');
};
