// the game running by itself on a touch phone in landscape: hit, tap DASH, steer over a blob, journal, help, home/new dive, map change
const C = require('./common.js'), D = __dirname + '/shots/';
module.exports = async (page, h) => {
  await C.open(page, h, 'reef', 'land'); await page.setViewportSize({ width: 844, height: 390 });
  const st = () => page.evaluate(() => { const e = document.getElementById('inkblind'); const { P, G } = __dive; return { inkT: +P.inkT.toFixed(2), k: e.dataset.k, disp: e.style.display, mode: G.mode, paused: !!G.paused, clouds: __dive.fx.inkClouds.length, yaw: +P.yaw.toFixed(2), dashing: !!P.dashing, dashT: P.dashT, toast: document.getElementById('toasts').textContent.slice(0, 40) }; });
  const hit = () => page.evaluate(() => { const d = __dive; d.fx.ink(d.P.pos.clone().addScaledVector(d.P.fwd, 2), d.P.fwd, 2.3, 0); d.fish.onEvent('ink', { pos: d.P.pos.clone(), sp: d.ALL_SPECIES[0] }); });
  await page.evaluate(() => { __dive.P.pos.set(0, -10, 30); __dive.TUNE.INK_BLIND_WAS = __dive.TUNE.INK_BLIND; __dive.G.journal = false; });
  await page.waitForTimeout(1500); console.log('before', JSON.stringify(await st()));
  await hit(); await page.waitForTimeout(250); console.log('hit', JSON.stringify(await st())); await page.screenshot({ path: D + 'live-hit.png' });
  // who gets a tap at the middle of each blob, at every spot of the screen
  console.log('tap targets', await page.evaluate(() => { const s = {}; for (let x = 5; x < 844; x += 20) for (let y = 5; y < 390; y += 20) { const e = document.elementFromPoint(x, y); const k = e.closest('#inkblind') ? 'INK' : e.id || e.tagName; s[k] = (s[k] || 0) + 1; } return JSON.stringify(s); }));
  const b = await page.locator('#btnA').boundingBox(); let d0 = await page.evaluate(() => { window.dn = 0; const o = __dive.audio.dash; if (o) __dive.audio.dash = (...a) => { window.dn++; return o(...a); }; return !!o; });
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(500); console.log('dash heard', d0, await page.evaluate(() => window.dn), JSON.stringify(await st()));
  // a drag that starts on a blob
  const cdp = await page.context().newCDPSession(page); const y0 = (await st()).yaw; const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await T('touchStart', 120, 150); for (let i = 1; i < 8; i++) { await T('touchMove', 120 + i * 8, 150); await page.waitForTimeout(60); } await page.waitForTimeout(500); await page.screenshot({ path: D + 'live-stick.png' }); await T('touchEnd'); console.log('steer', y0, (await st()).yaw);
  // journal over the blobs
  await page.waitForFunction(() => __dive.P.inkT < 0.01, null, { timeout: 60000 }).catch(() => {}); await hit(); await page.waitForTimeout(500);
  const m = await page.locator('#menu').boundingBox(); await page.touchscreen.tap(m.x + m.width / 2, m.y + m.height / 2); await page.waitForTimeout(900); const a = await st(); await page.waitForTimeout(600); console.log('menu', JSON.stringify(a), 'held', a.inkT === (await st()).inkT); await page.screenshot({ path: D + 'live-menu.png' });
  console.log('ink on top of menu?', await page.evaluate(() => { let n = 0; for (let x = 5; x < 844; x += 10) for (let y = 5; y < 390; y += 10) if (document.elementFromPoint(x, y).closest('#inkblind')) n++; return n; }), await page.evaluate(() => [...document.querySelectorAll('#hud ~ *:not(.hidden)')].map((e) => e.id).join(' ')), await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.getBoundingClientRect().top < 400).map((b) => b.id || b.textContent.trim().slice(0, 14)).join('|')));
};
