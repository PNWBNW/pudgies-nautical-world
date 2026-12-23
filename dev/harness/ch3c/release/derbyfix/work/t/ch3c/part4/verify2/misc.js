// verify2/misc.js: (1) snorkel: reading Dusty's whole card in the Wet Barn never warns or floats you up; (2) keyboard:
// the rules board by Tab + Enter, E pages and shuts; (3) marks hide while the journal is open; (4) prefers-reduced-motion:
// the folk stand still (no wave, bob, hop, rocking), the marks don't bob, riders don't bob.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await page.waitForTimeout(1000);
  await V.dive(page, 'snorkel');
  await V.run(page, 0.5);
  // (1) Dusty in the barn, from under water, snorkel; let the air run low-ish first, then read slowly
  const du = await V.folk(page, 'dusty');
  const air = await page.evaluate(() => ({ max: window.__dive.P.airMax || null }));
  await V.put(page, du.ax - 3.5, du.ay, du.az, V.yawTo(du.ax - 3.5, du.az, du.ax, du.az), 0, 10);
  const surf = await page.evaluate(() => ({ surf: window.__dive.P.surf, y: window.__dive.P.pos.y }));
  console.log('  by Dusty: surf', surf.surf, 'y', surf.y.toFixed(2));
  await page.evaluate(() => { window.__dive.P.air = 8; });   // a snorkeller who came in with 8 s of breath
  await page.evaluate(() => window.__ch3.C.act.press(window.__dive.P));
  let s = await V.state(page);
  V.check('(1) Dusty\'s card opens in the barn', s.open && s.speaker === 'dusty');
  const r = await page.evaluate(() => { const d = window.__dive, P = d.P; let minAir = 99, warned = false, float = false; for (let pg = 0; pg < 3; pg++) { for (let i = 0; i < 12 * 30; i++) { d.step(1 / 30); minAir = Math.min(minAir, P.air); if (P.floatUp) float = true; if (document.getElementById('air').classList.contains('low')) warned = true; } window.__ch3.C.act.press(P) || window.__ch3.parts.story.press(); } return { minAir, warned, float, open: window.__ch3.parts.story.open }; });
  console.log('  (1)', JSON.stringify(r));
  V.check('(1) 36 s reading Dusty\'s 3 pages on 8 s of breath: no float up, no out-of-air, no low-air warning', !r.float && r.minAir > 0 && !r.warned, JSON.stringify(r));
  // the low-air warning: hud.setAir's third argument is the warning; check its class on the air bar
  const warnCls = await page.evaluate(() => document.querySelector('#air, .air')?.className || '');
  console.log('  air bar class after:', warnCls);
  // (2) keyboard: the board (desktop only)
  if (!mobile) {
    const b = await page.evaluate(() => window.__dive.world.landmarks.pier.board);
    await V.put(page, b.x - 1, -0.4, b.z + 4, Math.PI, 0, 30); await page.waitForTimeout(300);
    s = await V.state(page);
    V.check('(2) by the board: a board mark, BUBBLE keeps its own word', s.marks.includes('Read the rules board') && s.word === null, JSON.stringify(s));
    let reached = false;
    for (let i = 0; i < 12 && !reached; i++) { await page.keyboard.press('Tab'); reached = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Read the rules board'); }
    V.check('(2) Tab reaches the board\'s mark', reached);
    await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    s = await V.state(page);
    V.check('(2) Enter reads the rules', s.open && s.kind === 'board' && /Take some, leave some\./.test(s.text), s.text);
    const cd0 = await page.evaluate(() => window.__dive.P.bubbleCd);
    await page.keyboard.down('KeyE'); await page.waitForTimeout(80); await page.keyboard.up('KeyE'); await page.waitForTimeout(150);
    s = await V.state(page);
    const cd1 = await page.evaluate(() => window.__dive.P.bubbleCd);
    V.check('(2) E shuts the rules without a ring', !s.open && cd1 <= 0, `open ${s.open} cd ${cd0}->${cd1}`);
  }
  // (3) the journal hides the marks
  const ha = await V.folk(page, 'hattie');
  await V.put(page, ha.ax - 2, -0.4, ha.az - 4, V.yawTo(ha.ax - 2, ha.az - 4, ha.ax, ha.az), 0, 20); await page.waitForTimeout(300);
  s = await V.state(page);
  V.check('(3) by Ma Hattie a mark shows', s.marks.length > 0, JSON.stringify(s.marks));
  await page.click('#menu');
  await page.waitForTimeout(700);
  const jr = await page.evaluate(() => ({ journal: window.__dive.G.journal, marks: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].length, visMarks: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].filter((b) => { const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t === b || b.contains(t); }).length }));
  console.log('  (3)', JSON.stringify(jr));
  V.check('(3) with the journal open no mark can be seen or tapped', !jr.journal || jr.visMarks === 0, JSON.stringify(jr));
  await page.click('#jclose').catch(() => {});
  await page.waitForTimeout(600);
  // (4) reduced motion: the folk stand still
  const mv = await page.evaluate(() => {
    const d = window.__dive, c = window.__ch3.parts.cowboys, snapF = () => c.list.filter((f) => f.mesh.visible && !f.rider).map((f) => [f.id, f.mesh.position.y, f.mesh.rotation.x, f.mesh.rotation.z, f.mesh.scale.y]);
    const a = snapF(); for (let i = 0; i < 50; i++) d.step(1 / 30); const b = snapF();
    let m = 0, who = ''; for (let i = 0; i < a.length; i++) for (let k = 1; k < 5; k++) { const dd = Math.abs(a[i][k] - b[i][k]); if (dd > m) { m = dd; who = a[i][0] + ':' + k; } }
    const anim = [...document.querySelectorAll('#ch3-marks .ch3-mark svg')].map((s) => getComputedStyle(s).animationName);
    return { calm: window.__ch3.C.calm(), m, who, n: a.length, anim };
  });
  console.log('  (4)', JSON.stringify(mv));
  V.check('(4) reduced motion: calm() true and the standing folk do not bob, wave or rock', mv.calm && mv.m < 1e-6 && mv.n > 0, JSON.stringify(mv));
  V.check('(4) reduced motion: marks do not bob', mv.anim.every((a) => a === 'none'), JSON.stringify(mv.anim));
  const rb = await page.evaluate(() => { const d = window.__dive, c = window.__ch3.parts.cowboys, r = c.riders[0]; const ys = []; for (let i = 0; i < 60; i++) { d.step(1 / 30); ys.push(r.pos.y - (r.py[Math.floor((r.s / r.len) * r.n) % r.n])); } return Math.max(...ys) - Math.min(...ys); });
  V.check('(4) reduced motion: riders don\'t bob (seat follows its path only)', rb < 0.05, rb.toFixed(3));
  V.summary(h);
};
