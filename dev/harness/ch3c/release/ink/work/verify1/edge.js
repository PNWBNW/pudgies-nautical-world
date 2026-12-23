// all layouts at every size against the diver's own pixels; second hits, restart, turned phone, reduced motion, clue card, map change
const C = require('./common.js'), D = __dirname + '/shots/';
module.exports = async (page, h) => {
  await C.open(page, h, 'reef', 'laptop');
  await page.evaluate(() => { const { P } = __dive; V.at = () => { P.pos.set(0, -10, 30); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; }; V.step(3, V.at); V.css = document.createElement('style'); document.head.appendChild(V.css); });
  for (const s of ['laptop', 'land', 'up']) { await page.setViewportSize({ width: C.SIZES[s][0], height: C.SIZES[s][1] }); await page.waitForTimeout(300);
    await page.evaluate(() => { V.step(1, V.at); V.draw(); V.css.textContent = '#hud > *:not(#inkblind){visibility:hidden!important}'; }); await page.waitForTimeout(60); await page.screenshot({ path: D + `cv-${s}-p.png` });
    await page.evaluate(() => { __dive.penguin.root.visible = false; V.draw(); }); await page.waitForTimeout(60); await page.screenshot({ path: D + `cv-${s}-n.png` });
    await page.evaluate(() => { __dive.penguin.root.visible = true; V.draw(); });
    for (let n = 0; n < 4; n++) { await page.evaluate(() => __dive.hud.setInk(0)); for (const k of [1, .95, .93, .91, .8, .65, .5]) { await page.evaluate((k) => __dive.hud.setInk(k), k); await page.waitForTimeout(40); await page.screenshot({ path: D + `cv-${s}-${n}-${k}.png` }); } }
    await page.evaluate(() => { __dive.hud.setInk(0); V.css.textContent = ''; }); }
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(200);
  const pos = () => page.evaluate(() => [...document.getElementById('inkblind').children].slice(0, 3).map((e) => e.style.left + e.style.top).join(' '));
  const hit = () => page.evaluate(() => { __dive.fish.onEvent('ink', { pos: __dive.P.pos.clone(), sp: __dive.ALL_SPECIES[0] }); V.step(1 / 30, V.at); });
  // twenty hits half a second apart: never the same place twice running
  const seq = []; for (let i = 0; i < 20; i++) { await hit(); await page.evaluate(() => V.step(0.5, V.at)); seq.push(await pos()); } console.log('twenty quick hits: same twice', seq.filter((v, i) => i && v === seq[i - 1]).length, 'kinds', new Set(seq).size, 'children', await page.evaluate(() => document.getElementById('inkblind').querySelectorAll('*').length));
  // very quick: the next frame
  await hit(); const a = await pos(); await hit(); console.log('hit on the next frame', a !== await pos());
  // the clue card open over blobs
  await page.evaluate(() => { document.getElementById('quest').click(); V.step(0.4, V.at); V.draw(); }); await page.waitForTimeout(500); await page.screenshot({ path: D + 'edge-clue.png' });
  // the phone turned while inked
  await hit(); await page.evaluate(() => V.step(0.4, V.at)); await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300); await page.evaluate(() => { V.step(0.2, V.at); V.draw(); }); await page.waitForTimeout(100); await page.screenshot({ path: D + 'edge-turned.png' }); await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(200);
  // restart while inked, in a cloud
  await hit(); await page.evaluate(() => { __dive.fx.ink(__dive.P.pos.clone(), __dive.P.fwd, 2.3, 0); V.step(0.5, V.at); }); const st = () => page.evaluate(() => [document.getElementById('inkblind').style.display, __dive.P.inkT, __dive.fx.inkClouds.length, V.im.count, __dive.G.mode].join());
  const w = await st(); await page.evaluate(() => { __dive.startDive(); V.step(1 / 30); }); console.log('restart', w, '->', await st());
  // out of air while inked
  await page.evaluate(() => { V.step(1, V.at); }); await hit(); const air = await page.evaluate(() => { const { P } = __dive; P.air = 0.001; for (let i = 0; i < 30; i++) __dive.step(1 / 30); const r = [P.floatUp, +P.inkT.toFixed(2)]; for (let i = 0; i < 120; i++) __dive.step(1 / 30); r.push(P.inkT, document.getElementById('inkblind').style.display); return r.join(); }); console.log('out of air', air);
  // reduced motion through a whole real run
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.evaluate(() => __dive.startDive());
  await hit(); const rm = await page.evaluate(() => { const e = document.getElementById('inkblind').children, tr = new Set(), op = []; for (let i = 0; i < 105; i++) { V.step(1 / 30, V.at); if (__dive.P.inkT <= 0) break; tr.add([...e].map((x) => x.style.transform + (x.children[1]?.style.transform || '')).join()); if (i % 12 === 0) op.push(e[0].style.opacity); } return [tr.size, op.join(' ')]; }); console.log('reduced motion: transforms', rm[0], 'opacity', rm[1]);
  await hit(); await page.evaluate(() => { V.step(1, V.at); V.draw(); }); await page.waitForTimeout(100); await page.screenshot({ path: D + 'edge-reduced.png' }); await page.emulateMedia({ reducedMotion: 'no-preference' });
  // map change while inked
  await hit(); await page.evaluate(() => { localStorage.setItem('deep-breath-map', 'rime'); }); await page.evaluate(() => { __dive.G.journal = false; document.getElementById('menu').click(); }); await page.waitForTimeout(300);
  await page.evaluate(() => { document.getElementById('jhome').click(); }); await page.waitForTimeout(2500); await page.waitForFunction(() => window.__dive, null, { timeout: 60000 }); console.log('home', await page.evaluate(() => [__dive.mapId, __dive.G.mode, document.getElementById('inkblind').style.display].join()));
  await page.evaluate(() => document.querySelector('.map-card[data-map=waterville]').click()); await page.waitForTimeout(4000); await page.waitForFunction(() => window.__dive, null, { timeout: 60000 }); await page.waitForTimeout(500); console.log('map', await page.evaluate(() => [__dive.mapId, __dive.G.mode, document.getElementById('inkblind').style.display].join())); await page.screenshot({ path: D + 'edge-title.png' });
  console.log('errors', h.log.filter((l) => /^\[(error|pageerror)/.test(l)).join('\n') || 0);
};
