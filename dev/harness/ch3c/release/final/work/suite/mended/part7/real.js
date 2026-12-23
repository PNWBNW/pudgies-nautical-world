// verify1/real.js: mending day as a player meets it, one page, no reload, no teleport after the start.
// The evening routine's last job at the stall front (care's own doors) -> the saddle card -> step 'mend' at the Wet Barn.
// Then a snorkel bot swims (stick only) to corral #3, picks each piece by swimming to it (nearest first), floats over the
// nearest open glow and plants with a REAL input: keyboard E on desktop, a real touch tap on BUBBLE with --mobile.
// The strand by swimming, Sunny by swimming, the supper card read on with real input. Measures game time from the step
// change to 'derby'; logs every folk move with the camera's distance to where they were and where they went.
const L = require('../../../../../../part7/verify1/lib.js');
const BOT = () => {
  const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, C = c.C;
  const W = window.__w = window.__w || { moves: [], words: [] };
  if (!W.patched) {
    W.patched = true;
    const cb = p.cowboys, place0 = cb.place.bind(cb), park0 = cb.park.bind(cb);
    const cam = () => d.camera.position;
    const dist = (q) => q ? +Math.hypot(q.x - cam().x, q.z - cam().z).toFixed(1) : null;
    const ahead = (q) => { if (!q) return false; const c = window.__dive.camera, v = c.getWorldDirection(new c.position.constructor()), dx = q.x - c.position.x, dz = q.z - c.position.z, d = Math.hypot(dx, dz); return d < 75 && (dx * v.x + dz * v.z) / d > 0.35; };
    cb.place = (id, spot) => { const f = cb.folk[id]; W.moves.push({ id, kind: 'place', t: +B.t.toFixed(1), from: dist(f && f.pos), to: dist(spot), vis: !!(f && f.mesh.visible), fade: +getComputedStyle(document.getElementById('ch3-fade')).opacity, cut: document.getElementById('ch3-fade').classList.contains('on'), ahead: ahead(f && f.pos) || ahead(spot) }); return place0(id, spot); };
    cb.park = (id, spot) => { const f = cb.folk[id]; W.moves.push({ id, kind: 'park', t: +B.t.toFixed(1), from: dist(f && f.pos), to: dist(spot), vis: !!(f && f.mesh.visible), fade: +getComputedStyle(document.getElementById('ch3-fade')).opacity, cut: document.getElementById('ch3-fade').classList.contains('on'), ahead: ahead(f && f.pos) || ahead(spot) }); return park0(id, spot); };
  }
  W.surfTo = (x, z, r = 1.5, maxT = 80) => B.swim(new V(x, -0.55, z), 1, r, maxT, 0.35);
  W.breathe = () => { B.swim(new V(P.pos.x, -0.4, P.pos.z), 1, 0.4, 6, 0.5); B.wait(0.5); };
  W.toPiece = () => {
    let bi = -1, bd = 1e9;
    m.pieces.forEach((q, i) => { if (q.where !== 'sand') return; const dd = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (dd < bd) { bd = dd; bi = i; } });
    if (bi < 0) return -1;
    const q = m.pieces[bi];
    W.surfTo(q.x, q.z, 1.6);
    B.swim(q.at, 0.8, 0.6, 12, 0.45); B.wait(0.1);
    const st = m.state();
    if (st.held < 0) return -2;
    let g = -1; bd = 1e9;
    m.gaps.forEach((gg, k) => { if (st.filled[k]) return; const dd = Math.hypot(gg.x - P.pos.x, gg.z - P.pos.z); if (dd < bd) { bd = dd; g = k; } });
    const gg = m.gaps[g];
    B.swim(new V(gg.x, gg.y + 2.4, gg.z), 0.8, 0.9, 12, 0.45); B.wait(0.2);
    W.words.push([C.act.word, document.querySelector('#btnB span').textContent]);
    return bi;
  };
  return true;
};
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }, L.STAL('Clover', 'coral', 0.4)));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  // the evening routine's end at the stall front
  const a = await page.evaluate((bot) => {
    eval('(' + bot + ')')();
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts;
    for (let i = 0; i < 30; i++) { P.pos.copy(p.care.jobPoint); P.vel.set(0, 0, 0); B.tick(); }
    p.care.feedNow(); B.tick(); p.care.brushNow(); B.tick(); p.care.bedNow(); B.tick();
    let k = 0; while (!(c.ch3.s.step === 'mend' && p.story.open) && k < 300) { P.vel.set(0, 0, 0); B.tick(); k++; }
    return { step: c.ch3.s.step, open: p.story.open, title: document.getElementById('story-title').textContent };
  }, BOT.toString());
  L.check('the saddle card at the stall front moves the step to mend', a.step === 'mend' && a.open, JSON.stringify(a));
  const b = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, W = window.__w, C = c.C;
    B.t = 0; B.minAir = 1e9; B.warn = false; B.floats = 0;
    let k = 0; while (p.story.open && k < 10) { B.press('b'); B.wait(0.4); k++; }
    const wb = C.L.wetBarn;
    const whereAtCardClose = m.state().where;
    B.swim(new V(wb.door.x + 3, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    for (const [x, z] of [[-34, -80], [18, -86]]) W.surfTo(x, z, 2.5, 60);
    return { t: +B.t.toFixed(1), whereAtCardClose, whereArrive: m.state().where, toasts: [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent), warn: B.warn };
  });
  console.log(JSON.stringify(b));
  L.check('arriving at corral #3 the whole ranch is there', Object.values(b.whereArrive).every((w) => w === 'mend'), JSON.stringify(b.whereArrive));
  L.check('the start toast showed', b.toasts.some((t) => /Mending day/.test(t)), JSON.stringify(b.toasts));
  const mended = [], words = [];
  for (let n = 0; n < 5; n++) {
    const r = await page.evaluate(() => window.__w.toPiece());
    if (r < 0) { L.check('piece ' + n + ' picked', false, String(r)); break; }
    const before = await page.evaluate(() => window.__ch3.ch3.s.mended);
    if (mobile) {
      const bb = await page.locator('#btnB').boundingBox();
      await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
    } else await page.keyboard.press('e');
    await page.waitForTimeout(120);
    const after = await page.evaluate(() => { const B = window.__b; for (let i = 0; i < 4; i++) B.tick(); window.__w.breathe(); return window.__ch3.ch3.s.mended; });
    mended.push([before, after]);
    if (n === 0) await page.screenshot({ path: __dirname + '/shots/real-plant1' + (mobile ? '-m' : '') + '.png' });
  }
  const w = await page.evaluate(() => window.__w.words);
  console.log(JSON.stringify({ mended, w }));
  L.check('each piece: BUBBLE read PLANT at the glow with a piece', w.length === 5 && w.every((x) => x[0] === 'PLANT' && x[1] === 'PLANT'), JSON.stringify(w));
  L.check('each real ' + (mobile ? 'tap' : 'E') + ' planted one: mended 1..5', mended.map((x) => x[1]).join() === '1,2,3,4,5', JSON.stringify(mended));
  const c2 = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, W = window.__w;
    const s = m.strandAt;
    W.surfTo(s.x - 2, s.z - 2, 1.5, 120);
    B.swim(new V(s.x, s.y + 1.2, s.z), 0.8, 0.8, 12, 0.45); B.wait(0.2);
    const had = m.state().holdStrand; W.breathe();
    const sun = p.cowboys.where('sunny');
    W.surfTo(sun.x, sun.z, 2.5, 120); B.wait(0.3);
    const o = { had, rope: m.state().rope, sunnyParked: p.cowboys.parked('sunny') };
    let k = 0; while (!p.story.open && k < 120) { B.tick(); k++; }
    o.title = document.getElementById('story-title').textContent; o.t = +B.t.toFixed(1); o.warn = B.warn; o.floats = B.floats; o.minAir = +B.minAir.toFixed(1);
    o.svg = !!document.querySelector('#story-text svg');
    return o;
  });
  console.log(JSON.stringify(c2));
  await page.screenshot({ path: __dirname + '/shots/real-supper' + (mobile ? '-m' : '') + '.png' });
  L.check('strand taken by swimming, Sunny tied it on', c2.had && c2.rope, JSON.stringify(c2));
  L.check('the supper card opened by itself with its picture', c2.title === 'Supper on the pier' && c2.svg, c2.title);
  // read on with real input
  if (mobile) { const bb = await page.locator('#btnB').boundingBox(); await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); }
  else await page.keyboard.press('e');
  await page.waitForTimeout(400);
  const p2 = await L.card(page);
  await page.screenshot({ path: __dirname + '/shots/real-hattie' + (mobile ? '-m' : '') + '.png' });
  L.check('read on to Ma Hattie\'s line', p2 && /Derby's tomorrow\. Tonight, we're just neighbours\./.test(p2.text), JSON.stringify(p2));
  if (mobile) { const bb = await page.locator('#btnB').boundingBox(); await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); }
  else await page.keyboard.press('e');
  await page.waitForTimeout(400);
  await page.evaluate(() => { for (let i = 0; i < 9; i++) window.__b.tick(); }); await page.waitForTimeout(350);
  await page.screenshot({ path: __dirname + '/shots/real-cut' + (mobile ? '-m' : '') + '.png' });
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__b.tick(); }); await page.waitForTimeout(400);
  await page.screenshot({ path: __dirname + '/shots/real-day' + (mobile ? '-m' : '') + '.png' });
  const end = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, step: window.__ch3.ch3.s.step, goal: window.__ch3.parts.story.goalText?.(), moves: window.__w.moves }));
  const s = await L.read(page);
  L.check('card closes; step derby saved', !end.open && s.ch3.step === 'derby' && s.ch3.mended === 5 && s.ch3.talked.includes('rope') && s.ch3.talked.includes('supper'), JSON.stringify({ open: end.open, step: s.ch3.step }));
  console.log('goal after:', end.goal);
  console.log('moves:', JSON.stringify(end.moves));
  const pop = end.moves.filter((mv) => mv.vis && mv.from !== null && (mv.from < 20 || mv.ahead) && mv.t > 0.5 && !mv.cut)   /* (behind the fade: not in sight) */;
  L.check('no one popped in view (moved in front of the camera and nearer than the haze, or within 20 m)', pop.length === 0, JSON.stringify(pop));
  const ln = await page.evaluate(() => { const h = __ch3.parts.cowboys.where('hattie'), l = __ch3.parts.derby.lineSpot; return { d: Math.hypot(h.x - l.x, h.z - l.z), state: __ch3.parts.derby.stateName, fadeGone: document.getElementById('ch3-fade').classList.contains('hidden') }; });
  L.check('Ma Hattie is at the line, derby day on, the fade gone', ln.d < 0.5 && ln.state === 'line' && ln.fadeGone, JSON.stringify(ln));
  L.check('whole mending day from the barn under 3 minutes of game time', c2.t < 180, c2.t + ' s');
  L.check('snorkel: no air warning, never floated up', !c2.warn && !b.warn && c2.floats === 0, 'min air ' + c2.minAir);
  L.summary(h);
};
