// Leaving Waterville: the Reef card from Waterville's title, Main menu, "Start the journal over" from Waterville (back
// to the reef, Waterville locked again, its shells back), "Replay chapter two" from Waterville's title (Waterville stays
// open). And the journal's Waterville part (tab, sections, cards, words), pictures at three sizes.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const st = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('deep-breath-v1') || 'null') || {}; const c = document.querySelector('[data-map=waterville]'); return { map: window.__dive.mapId, key: localStorage.getItem('deep-breath-map'), locked: c.classList.contains('locked'), sub: c.querySelector('.msub').textContent, wv: s.watervilleShellIds, ch2: !!s.ch2, completed: s.completed, relics: s.relics }; });
  // 1. Waterville's title -> the Reef card
  await V.open(page, h, V.REAL, 'waterville');
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.click('[data-map=reef]')]); await V.ready(page); await page.waitForTimeout(400);
  let s = await st();
  V.check('the Reef card on Waterville\'s title goes to the reef, Waterville still open', s.map === 'reef' && s.key === 'reef' && !s.locked, JSON.stringify(s));
  // 2. the journal on Waterville
  const seeded = V.clone(V.REAL); seeded.watervilleShellIds = [1, 2, 3];
  await V.open(page, h, seeded, 'waterville');
  await V.dive(page, 'snorkel');
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(500);
  const j = await page.evaluate(() => ({
    maps: [...document.querySelectorAll('#jmaps .jmap')].map((b) => b.textContent.trim().replace(/\s+/g, ' ') + (b.classList.contains('on') ? '*' : '')),
    tabs: [...document.querySelectorAll('#jtabs .jtab')].map((b) => b.textContent.trim()),
    cards: document.querySelectorAll('#jgrid .jcard').length, count: document.getElementById('jcount').textContent,
    replayShown: [...document.querySelectorAll('#journal .replay')].filter((b) => !b.classList.contains('hidden') && b.offsetParent).map((b) => b.textContent),
    text: document.getElementById('jgrid').textContent.slice(0, 400),
  }));
  console.log(JSON.stringify(j));
  V.check('journal opens on Waterville\'s part, three maps', j.maps.length === 3 && /Waterville/.test(j.maps.find((m) => m.endsWith('*')) || ''), JSON.stringify(j.maps));
  V.check('journal sections Sunny shallows / Ranch reef / Blue edge / Squid', ['Sunny shallows', 'Ranch reef', 'Blue edge', 'Squid'].every((t) => j.tabs.some((x) => x.includes(t))), JSON.stringify(j.tabs));
  V.check('nine pages for Waterville', j.cards === 9, String(j.cards));
  await page.screenshot({ path: V.SHOTS + `journal-${mobile ? 'm' : '844x390'}.png` });
  if (!mobile) { await page.setViewportSize({ width: 844, height: 300 }); await page.waitForTimeout(300); await page.screenshot({ path: V.SHOTS + 'journal-844x300.png' });
    const clip = await page.evaluate(() => [...document.querySelectorAll('#jmaps .jmap, #jhome, #jclose')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { id: e.id || e.textContent.trim().slice(0, 12), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, over: e.scrollWidth > e.clientWidth + 1 }; }));
    V.check('journal at 844x300: map row, Main menu and reset inside the screen', clip.every((c) => c.bottom <= c.vh + 1 && c.top >= 0), JSON.stringify(clip));
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(300); }
  // 3. Start the journal over, from Waterville
  await page.evaluate(() => document.getElementById('jreset').click()); await page.waitForTimeout(700);
  const armed = await page.evaluate(() => document.getElementById('jreset').textContent);
  console.log('armed text:', armed);
  console.log((/every chapter/.test(armed) ? 'NOTE ok' : 'NOTE (part 3 owns it): armed text not yet "every chapter"'), armed);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => document.getElementById('jreset').click())]); await V.ready(page); await page.waitForTimeout(500);
  s = await st();
  V.check('Start the journal over on Waterville: back to the reef, Waterville locked, its shells gone from the save', s.map === 'reef' && s.locked && s.sub === 'Finish chapter two to unlock' && s.wv === undefined && !s.completed, JSON.stringify(s));
  // 4. Replay chapter two from Waterville's title: Waterville stays open
  await V.open(page, h, V.REAL, 'waterville');
  const btn = await page.evaluate(() => [...document.querySelectorAll('#replays .replay')].filter((b) => !b.classList.contains('hidden')).map((b) => b.dataset.ch + ':' + b.textContent.trim()));
  V.check('Waterville\'s title offers Replay chapter one and two', btn.join() === '1:Replay chapter one,2:Replay chapter two', btn.join());
  await page.click('#replays .replay[data-ch="2"]'); await page.waitForTimeout(700);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.click('#replays .replay[data-ch="2"]')]); await V.ready(page); await page.waitForTimeout(600);
  s = await st();
  V.check('Replay chapter two from Waterville: on the Rime Coast, ch2 started over, completed.ch2 kept, Waterville still open', s.map === 'rime' && s.completed?.ch2 === true && !s.locked, JSON.stringify(s));
  await page.evaluate(() => localStorage.setItem('deep-breath-map', 'waterville')); await page.reload(); await V.ready(page); await page.waitForTimeout(400);
  s = await st();
  V.check('...and Waterville opens during the chapter two replay', s.map === 'waterville', JSON.stringify(s));
  V.summary(h, 'v-leave');
};
