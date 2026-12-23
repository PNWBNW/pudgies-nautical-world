// verify2/quiet.js: no card opens untapped except Ma Hattie's first hello (once, near the pier, never again after a
// reload). A bot swims (stick forward, steering) past every one of the folk and the rules board, surface and under,
// hovers by each, and waits in the riders' paths, with no tap at all. Every frame the card is watched.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await page.waitForTimeout(1200);
  await V.dive(page, 'snorkel');
  // the watcher: every opening of #story is logged with what it was
  await page.evaluate(() => {
    window.__opens = []; const c = document.getElementById('story');
    new MutationObserver(() => { if (!c.classList.contains('hidden')) { const k = window.__ch3.parts.story.kind; const last = window.__opens[window.__opens.length - 1]; const t = document.getElementById('story-title').textContent; if (!last || last.open === false || last.title !== t) window.__opens.push({ kind: k, title: t, open: true, at: window.__dive.P.pos.toArray().map((v) => +v.toFixed(1)), surf: window.__dive.P.surf }); } else { const last = window.__opens[window.__opens.length - 1]; if (last) last.open = false; } }).observe(c, { attributes: true, attributeFilter: ['class'] });
  });
  // swim from a to b (stick full forward, heading set each frame), at depth y, then hover `hover` s; the card is checked every frame
  const swim = async (a, b, y, hover = 4) => { await page.keyboard.down('KeyW'); const r = await swim0(a, b, y, 0); await page.keyboard.up('KeyW'); const r2 = await swim0(null, null, y, hover); return { t: r.t + r2.t, seen: [...new Set([...r.seen, ...r2.seen])], end: r2.end }; };
  const swim0 = (a, b, y, hover = 4) => page.evaluate(([a, b, y, hover]) => {
    const d = window.__dive, P = d.P, inp = d.input.state, seen = [];
    if (a) { P.pos.set(a[0], y, a[1]); P.vel.set(0, 0, 0); }
    let t = 0;
    for (; b && t < 40; t += 1 / 30) {
      const dx = b[0] - P.pos.x, dz = b[1] - P.pos.z; if (dx * dx + dz * dz < 1) break;
      P.yaw = Math.atan2(dx, dz); P.pitch = Math.max(-0.4, Math.min(0.4, (y - P.pos.y) * 0.5));
      d.step(1 / 30);
      if (!document.getElementById('story').classList.contains('hidden')) seen.push(window.__ch3.parts.story.kind);
    }
    for (let k = 0; k < hover * 30; k++) { d.step(1 / 30); t += 1 / 30; if (!document.getElementById('story').classList.contains('hidden')) seen.push(window.__ch3.parts.story.kind); }
    return { t, seen: [...new Set(seen)], end: P.pos.toArray().map((v) => +v.toFixed(1)) };
  }, [a, b, y, hover]);
  const W = await page.evaluate(() => { const c = window.__ch3.parts.cowboys, L = window.__dive.world.landmarks; const o = {}; for (const f of c.list) o[f.id] = { at: [f.at.x, f.at.z], y: f.at.y, on: f.on }; o.board = [L.pier.board.x, L.pier.board.z + 1.2]; o.barn = L.wetBarn; o.pier = L.pier; return o; });
  let T = 0;
  const leg = async (name, a, b, y, hover) => { const r = await swim(a, b, y, hover); T += r.t; const s = await V.state(page); console.log(`  ${name.padEnd(34)} t=${r.t.toFixed(1)} seen=${JSON.stringify(r.seen)} end=${r.end} open=${s.open}`); return r; };
  // 1) everyone but Ma Hattie first: nothing may open
  const off = (p, dx, dz) => [p[0] + dx, p[1] + dz];
  const before = [];
  for (const id of ['dusty', 'hollis', 'pip', 'tumble']) {
    const p = W[id].at;
    before.push(await leg(id + ' (under)', off(p, -14, -6), off(p, 2, 1), Math.min(-1.6, W[id].y), 4));
    before.push(await leg(id + ' (surface)', off(p, -10, -10), off(p, 1, -1), -0.4, 5));
  }
  for (const id of ['sunny', 'rosa', 'abe']) {   // wait in the rider's path while they come by
    const r = await V.folk(page, id);
    before.push(await leg(id + ' (wait in path)', [r.x + 8, r.z + 8], [r.x + 1, r.z + 1], Math.min(-0.4, r.y), 20));
  }
  const op1 = await page.evaluate(() => window.__opens.slice());
  const okHello = (o) => o.kind === 'hello' && o.surf === 0 && o.at[1] > -1 && Math.hypot(o.at[0] - W.hattie.at[0], o.at[2] - W.hattie.at[1]) <= 16.5;
  V.check('before Ma Hattie: nothing opened, or only her hello at the open surface within 16 m of her (Dusty\'s barn is by the pier)', op1.every(okHello) && op1.length <= 1, JSON.stringify(op1));
  // 2) under the pier and around the board under water: still nothing (the hello wants the open surface)
  await leg('board (under, swimming)', off(W.board, -6, 0), off(W.board, 0, -1), -2.5, 0);
  await leg('under the pier by Ma Hattie (swimming)', off(W.hattie.at, -10, 1), off(W.hattie.at, 0, 1), -2.6, 0);
  const op2 = await page.evaluate(() => window.__opens.slice());
  V.check('nothing new under the pier or by the board underwater', op2.length === op1.length, JSON.stringify(op2));
  // 3) up at the open surface near the pier: the hello, once
  await leg('surface near Ma Hattie', off(W.hattie.at, -14, -10), off(W.hattie.at, -4, -4), -0.4, 3);
  let s = await V.state(page);
  const op3 = await page.evaluate(() => window.__opens.slice());
  V.check('the hello opened by itself (once) at the open surface near the pier', op3.length === 1 && okHello(op3[0]), JSON.stringify(op3));
  V.check('the hello is Ma Hattie\'s', s.title === 'Ma Hattie Marlow', s.title);
  V.check('saved talked holds hello', s.talked.includes('hello'), JSON.stringify(s.talked));
  // close it by a real tap on X
  const x = await page.evaluate(() => { const r = document.getElementById('story-x').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (mobile) await page.touchscreen.tap(x.x, x.y); else await page.mouse.click(x.x, x.y);
  await page.waitForTimeout(150);
  if (s.open) V.check('X shuts the hello', !(await V.state(page)).open);
  // 4) the whole tour again (and the board on the surface, and Ma Hattie herself): nothing more opens
  for (const id of ['hattie', 'dusty', 'hollis', 'pip', 'tumble']) {
    const p = W[id].at;
    await leg(id + ' again (surface)', off(p, -10, -10), off(p, 1, -1), -0.4, 6);
    await leg(id + ' again (under)', off(p, -10, 6), off(p, 1, 1), Math.min(-1.6, W[id].y), 4);
  }
  await leg('board (surface)', off(W.board, -10, 8), off(W.board, 0, 0), -0.4, 8);
  for (const id of ['sunny', 'rosa', 'abe']) { const r = await V.folk(page, id); await leg(id + ' again (wait in path)', [r.x + 8, r.z + 8], [r.x + 1, r.z + 1], Math.min(-0.4, r.y), 15); }
  const op4 = await page.evaluate(() => window.__opens.slice());
  V.check(`${T.toFixed(0)} s of swimming past everyone: the only card that opened untapped was the hello`, op4.length === 1, JSON.stringify(op4));
  V.check('at least 120 s of game time without a tap', T >= 120, T.toFixed(1));
  // 5) reload, dive, the open surface by the pier again: no hello
  await page.reload(); await V.ready(page); await page.waitForTimeout(800);
  await V.dive(page, 'snorkel');
  await page.evaluate(() => { window.__opens = []; const c = document.getElementById('story'); new MutationObserver(() => { if (!c.classList.contains('hidden')) window.__opens.push(window.__ch3.parts.story.kind); }).observe(c, { attributes: true, attributeFilter: ['class'] }); });
  await leg('after reload: surface near Ma Hattie', off(W.hattie.at, -14, -10), off(W.hattie.at, -4, -4), -0.4, 10);
  const op5 = await page.evaluate(() => window.__opens.slice());
  V.check('after a reload the hello never opens again', op5.length === 0, JSON.stringify(op5));
  s = await V.state(page);
  V.check('the step is still arrive (Dusty not met yet) and hello is kept', s.step === 'arrive' && s.talked.includes('hello'), JSON.stringify(s));
  V.summary(h);
};
