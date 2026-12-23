// the title as a player meets it: other-site requests, notice, help, outfit kept over map change and title replay (real taps), blocked storage, load order
const { L, snap } = require('./lib.js');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'), tap = (q) => mob ? page.tap(q, { timeout: 20000 }) : page.click(q, { timeout: 20000 });
  const ext = [], c3 = []; page.on('request', (r) => { const u = r.url(); if (!/^(http:\/\/game\.local|data:|blob:)/.test(u)) ext.push(u); if (/\/js\//.test(u)) c3.push([u.replace(/.*\/js\//, ''), Date.now()]); });
  const bad = []; page.on('response', (r) => { if (r.status() >= 400) bad.push(r.url()); });
  await page.setViewportSize({ width: 844, height: 390 });
  const s = L.seedStep('grapes'); s.outfit = 'snorkel'; s.completed = { ch1: true, ch2: true };
  await L.seed(page, h, s, 'reef'); await page.goto(h.url); await L.ready(page); await page.waitForTimeout(1200);
  L.check('nothing from another site', !ext.length, ext.join(' ').slice(0, 200)); L.check('no 404', !bad.length, bad.join(' '));
  const t = await page.evaluate(() => { const f = document.querySelector('.fan'), r = f && f.getBoundingClientRect(); return { fan: f && f.textContent, r: r && [r.left, r.top, r.right, r.bottom].map(Math.round), how: document.getElementById('how').textContent, font: document.fonts.check('600 16px Fredoka'), icon: document.querySelector('link[rel=icon]')?.href.slice(0, 30), h1: document.querySelector('h1').textContent }; });
  L.check('the notice, on screen', !!t.fan && t.r[1] >= 0 && t.r[3] <= 390, JSON.stringify(t)); await snap(page, 'title-reef' + (mob ? '-m' : ''));
  await tap('.outfit-card[data-outfit=scuba]'); await page.waitForTimeout(300);
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), tap('.map-card[data-map=waterville]')]); await L.ready(page); await page.waitForTimeout(1200);
  L.check('Scuba kept over a map change', await page.evaluate(() => window.__dive.mapId === 'waterville' && window.__dive.G.chosen === 'scuba' && document.querySelector('.outfit-card[data-outfit=scuba]').matches('.sel, .on, .selected, [aria-pressed=true], [aria-checked=true]')), await page.evaluate(() => window.__dive.mapId + ' ' + window.__dive.G.chosen + ' ' + document.querySelector('.outfit-card[data-outfit=scuba]').className));
  const sv = await L.read(page); L.check('nothing else in the save changed', sv.score === s.score && sv.shells === s.shells && sv.ch3.step === 'grapes' && sv.outfit === 'scuba' && JSON.stringify(sv.ch2) === JSON.stringify(s.ch2) && JSON.stringify(sv.completed) === JSON.stringify(s.completed), JSON.stringify(sv).slice(0, 300));
  await snap(page, 'title-wv' + (mob ? '-m' : ''));
  // replay chapter three from the title: two real taps
  const q = '#replays [data-ch="3"]'; if (await page.locator(q).isVisible()) {
    const go = async () => { const b = await page.locator(q).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; if (mob) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
    const n = page.waitForNavigation({ timeout: 90000 }); n.catch(() => {}); await page.locator(q).scrollIntoViewIfNeeded(); await go(); await page.waitForTimeout(700); console.log('armed', await page.evaluate((q) => document.querySelector(q).className + ' ' + document.querySelector(q).textContent, q)); await go(); await n; await L.ready(page); await page.waitForTimeout(1000);
    L.check('Scuba kept over a replay on the title', await page.evaluate(() => window.__dive.G.chosen) === 'scuba'); const a = await L.read(page); L.check('chapter three starts over', !a.ch3 && a.outfit === 'scuba', JSON.stringify(a.ch3)); } else L.check('replay offered', false);
  // blocked storage
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('no', 'SecurityError'); }; });
  await page.reload(); await L.ready(page); await page.waitForTimeout(800); const how = await page.evaluate(() => document.getElementById('how').textContent); L.check('says it is not saving', /not saving/i.test(how), how); await snap(page, 'title-blocked' + (mob ? '-m' : ''));
  await page.evaluate(() => window.__dive.startDive()); await page.waitForTimeout(1500); L.check('still plays', await page.evaluate(() => window.__dive.G.mode === 'play'));
  L.summary(h);
};
