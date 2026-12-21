const L = require('../lib.js');
module.exports = async (page, h) => {
  const relics = { ...L.RELICS2, hat: true, saddle: true, bridle: true, ribbon: true };
  const all = L.ch2Done({ ch3: { step: 'done', seenOpening: true, traded: true, done: true }, relics, completed: { ch1: true, ch2: true, ch3: true } });
  await page.addInitScript(() => { window.__ev = []; for (const t of ['click', 'pointerdown', 'touchstart', 'touchend', 'beforeunload']) window.addEventListener(t, (e) => { const d = [t, Math.round(performance.now()), e.target && (e.target.id || e.target.className || e.target.tagName), e.isTrusted]; try { sessionStorage.setItem('ev', (sessionStorage.getItem('ev') || '') + JSON.stringify(d) + '\n'); } catch (_) {} }, true); });
  await L.goto(page, h, all, 'rime'); await page.setViewportSize({ width: 667, height: 375 }); await page.waitForTimeout(400);
  await page.evaluate(() => sessionStorage.removeItem('ev'));
  const p3 = await page.evaluate(() => { const r = document.querySelector('#replays .replay[data-ch="3"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  console.log('p3', p3);
  await page.touchscreen.tap(p3[0], p3[1]); await page.waitForTimeout(4400);
  console.log('after 4.4s', await page.evaluate(() => [!!document.querySelector('.replay.armed'), window.__dive.G.replayed, localStorage.getItem('deep-breath-map')]));
  await page.touchscreen.tap(p3[0], p3[1]); await page.waitForTimeout(200);
  console.log('after 2nd tap', await page.evaluate(() => [!!document.querySelector('.replay.armed'), window.__dive.G.replayed, localStorage.getItem('deep-breath-map')]).catch((e) => 'ERR ' + e.message));
  await page.waitForTimeout(1500); await L.ready(page).catch(() => {});
  console.log('later', await page.evaluate(() => [!!document.querySelector('.replay.armed'), window.__dive.G.replayed, localStorage.getItem('deep-breath-map'), !!JSON.parse(localStorage.getItem('deep-breath-v1')).ch3, sessionStorage.getItem('ev')]).catch((e) => 'ERR ' + e.message));
};
