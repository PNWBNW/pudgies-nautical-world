// the small fixes, one check each (TAG=before with G=fix/before shows them failing)
const { L, snap } = require('./lib.js');
module.exports = async (page, h) => {
  const out = []; page.on('request', (r) => { const u = r.url(); if (!/^(http:\/\/(game\.local|localhost|127\.)|data:|blob:)/.test(u)) out.push(u); });
  await page.setViewportSize({ width: 844, height: 390 });
  const save = L.seed8({}, 1, 'done'); save.completed = { ch1: true, ch2: true, ch3: true }; save.outfit = 'snorkel'; await L.gotoWV(page, h, save);
  const txt = await page.evaluate(() => ({ t: document.body.innerText, d: document.querySelector('meta[name=description]')?.content || '', icon: !!document.querySelector('link[rel~=icon]'), font: [...document.fonts].map((f) => f.family + ' ' + f.status).join() }));
  L.check('nothing is fetched from another site', !out.length, out.join(' ').slice(0, 160)); L.check('an icon in the page', txt.icon); L.check('the notice is on the title', /not affiliated/i.test(txt.t)); L.check('the description names Waterville or three chapters', /three|Waterville/i.test(txt.d), txt.d); console.log('fonts', txt.font);
  // pick Scuba, arm and do a replay on the title: the pick stays
  const out1 = await page.evaluate(async () => { document.querySelector('.outfit-card[data-outfit=scuba]').click(); return window.__dive.G.chosen; });
  await page.evaluate(() => { const b = document.querySelector('#replays [data-ch="3"]'); b.click(); }); await page.waitForTimeout(700); await Promise.all([page.waitForNavigation({ timeout: 60000 }).catch(() => {}), page.evaluate(() => document.querySelector('#replays [data-ch="3"]').click())]);
  await page.waitForFunction(() => window.__dive && window.__dive.G, null, { timeout: 90000 }); await page.waitForTimeout(800);
  L.check('replay on the title keeps the outfit picked', await page.evaluate(() => window.__dive.G.chosen) === 'scuba', out1);
  // change map with the other outfit picked
  const want = await page.evaluate(() => { const w = window.__dive.G.chosen === 'scuba' ? 'snorkel' : 'scuba'; document.querySelector(`.outfit-card[data-outfit=${w}]`).click(); return w; }); await page.waitForTimeout(200);
  await Promise.all([page.waitForNavigation({ timeout: 60000 }).catch(() => {}), page.evaluate(() => { const c = document.querySelector('.map-card[data-map=reef]'); (c.querySelector('button') || c).click(); })]);
  await page.waitForFunction(() => window.__dive && window.__dive.G, null, { timeout: 90000 }); await page.waitForTimeout(800);
  L.check('changing map keeps the outfit picked', await page.evaluate((w) => window.__dive.G.chosen === w && !window.__ch3, want), await page.evaluate(() => location.search + ' ' + window.__dive.G.chosen));
  // toasts: how long each can be read (seconds at over half opacity)
  await page.evaluate(() => window.__dive.startDive()); await page.waitForTimeout(1500);
  for (const rm of ['no-preference', 'reduce']) { await page.emulateMedia({ reducedMotion: rm });
    const r = await page.evaluate(async () => { const hud = window.__dive.hud, o = []; if (!hud) return null; for (const s of ['Tagged!', 'Kelp lane! <small>Swim through the tall kelp to cut the corner, but mind the edges</small>']) { document.getElementById('toasts').innerHTML = ''; hud.toast(s); const t = document.getElementById('toasts').lastChild, a = performance.now(); let read = 0, last = a; while (t.isConnected && performance.now() - a < 12000) { await new Promise((q) => setTimeout(q, 50)); const n = performance.now(); if (+getComputedStyle(t).opacity > 0.5) read += n - last; last = n; } o.push([t.textContent.length, +(read / 1000).toFixed(1)]); } return o; });
    L.check(`a long toast can be read (${rm})`, !!r && r[1][1] >= 4, JSON.stringify(r)); }
  L.summary(h);
};
