// fix2/riders.js: right after a rider's card is shut, they are still beside you (TALK, not a bubble ring), and they then
// ride on from there with no jump; checked for Sunny, Rosa and Abe, BUBBLE tapped as a thumb would.
const V = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await page.waitForTimeout(1200);
  await V.dive(page, 'snorkel');
  await V.run(page, 1);
  const tap = async (x, y) => { if (mobile) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
  const tapEl = async (sel) => { const r = await page.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel); await tap(r.x, r.y); };
  const dist = (id) => page.evaluate((id) => { const f = window.__ch3.parts.cowboys.folk[id], P = window.__dive.P; return Math.hypot(f.at.x - P.pos.x, f.at.y - P.pos.y, f.at.z - P.pos.z); }, id);
  for (const id of ['sunny', 'rosa', 'abe']) {
    const f = await V.folk(page, id);
    const x = f.ax, z = f.az - 3.5, y = Math.min(-0.4, f.ay);
    await V.put(page, x, y, z, V.yawTo(x, z, f.ax, f.az), 0, 8);
    let s = await V.state(page);
    V.check(`${id}: TALK at 3.5 m`, s.word === 'TALK', `${s.word}`);
    await tapEl('#btnB'); await page.waitForTimeout(150);
    s = await V.state(page);
    V.check(`${id}: BUBBLE opened their card`, s.open && s.speaker === id, JSON.stringify({ open: s.open, sp: s.speaker }));
    await V.run(page, 2.5);
    await tapEl('#story-x'); await page.waitForTimeout(100);
    s = await V.state(page);
    V.check(`${id}: X shut the card`, !s.open);
    // the moment after: still beside you, BUBBLE still reads TALK (0.2 s, 0.6 s, 1.2 s of game time)
    for (const t of [0.2, 0.4, 0.6]) {
      await V.run(page, t);
      s = await V.state(page); const d = await dist(id);
      V.check(`${id}: ${t === 0.2 ? 0.2 : t === 0.4 ? 0.6 : 1.2} s after the X: still TALK, still near`, s.word === 'TALK' && d < 5, `word=${s.word} ${d.toFixed(2)} m`);
    }
    const cd0 = await page.evaluate(() => window.__dive.P.bubbleCd);
    await tapEl('#btnB'); await page.waitForTimeout(150);
    s = await V.state(page);
    const cd1 = await page.evaluate(() => window.__dive.P.bubbleCd);
    V.check(`${id}: a second BUBBLE tap opens their card again, no ring`, s.open && s.speaker === id && cd1 <= 0, JSON.stringify({ open: s.open, sp: s.speaker, cd0, cd1 }));
    await tapEl('#story-x'); await page.waitForTimeout(100);
    // then they ride on, from beside you: no jump in any frame, and away along their loop
    const tr = await page.evaluate((id) => {
      const d = window.__dive, f = window.__ch3.parts.cowboys.folk[id];
      let maxStep = 0, px = f.pos.x, pz = f.pos.z; const x0 = px, z0 = pz;
      for (let i = 0; i < 30 * 10; i++) { d.step(1 / 30); const st = Math.hypot(f.pos.x - px, f.pos.z - pz); maxStep = Math.max(maxStep, st); px = f.pos.x; pz = f.pos.z; }
      return { maxStep, moved: Math.hypot(px - x0, pz - z0), v: f.rider.v };
    }, id);
    V.check(`${id}: rides on with no jump (largest step in a frame < 0.25 m)`, tr.maxStep < 0.25, tr.maxStep.toFixed(3));
    V.check(`${id}: and does ride on (moved > 3 m in 10 s)`, tr.moved > 3 && tr.v > 0.3, `${tr.moved.toFixed(1)} m, v ${tr.v.toFixed(2)}`);
    await V.put(page, -98, -2, -130, 0, 0, 5);
  }
  V.summary(h);
};
