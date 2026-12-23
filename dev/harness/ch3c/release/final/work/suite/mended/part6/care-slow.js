// (a mended copy: suite/README.md says why)  Exit criterion: "the three stall jobs work one-handed" at 844x390. Real input: on --mobile, touches (a tap on BUBBLE
// reading FEED, BUBBLE held 2 s reading BRUSH, a tap on the bed's mark); on desktop the E key (pressed, held) and a
// click on the mark. Then: the three ticks show, Ma Hattie takes it to corral #1, the saddle card (two pictures),
// step 'mend', the tack on the model, talked has fed/brushed/bedded/saddled. A reload mid-way (talked 'fed') resumes
// with the feed ticked. Also: FEED takes a carried grape if there is one, else hay (free); a short BRUSH press does nothing.
// node harness.js ch3c/part6/care-test.js [--mobile]
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part6/lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!process.env.PORTRAIT) await page.setViewportSize({ width: 844, height: 390 });   // (the reference phone, landscape; on --mobile a touch one)
  const vp = page.viewportSize();
  console.log('viewport', JSON.stringify(vp));
  const atJob = () => page.evaluate(() => { const d = window.__dive, P = d.P, J = window.__ch3.parts.care.jobPoint; for (let i = 0; i < 10; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; P.pitch = -0.2; d.step(1 / 30); } });
  const state = () => page.evaluate(() => { const c = window.__ch3, p = c.parts, care = p.care; return { word: c.C.act.word, done: { ...care.done }, jobs: care.jobs(), energy: +p.ride.energy.toFixed(3), mode: p.ride.mode, step: c.ch3.s.step, talked: c.ch3.s.talked.filter((t) => /fed|brushed|bedded|saddled|tip-care/.test(t)), ticks: [...document.querySelectorAll('#ch3-ticks i.on')].map((i) => i.dataset.j), ticksShown: !document.getElementById('ch3-ticks').classList.contains('hidden'), open: p.story.open, title: document.getElementById('story-title').textContent, pics: document.querySelectorAll('#story-text .ch3-pics svg').length, tack: p.ride.h && p.ride.h.tack, grapes: p.grapes.count, oldBed: !!window.__ch3.C.scene.getObjectByName('ch3-bed') }; });
  const cdp = mobile ? await page.context().newCDPSession(page) : null;
  const center = (sel) => page.evaluate((sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2), w: b.width, h: b.height }; }, sel);
  const tapB = async () => { if (mobile) await page.tap('#btnB'); else await page.keyboard.press('KeyE'); };
  // hold BUBBLE: for `ms` of real time, or (until) till the brush is done (the game's clock can run slower than the wall's)
  const holdB = async (ms, until = false) => {
    if (mobile) { const c = await center('#btnB'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y, id: 7 }] }); }
    else await page.keyboard.down('KeyE');
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { await page.waitForTimeout(100); if (until && await page.evaluate(() => window.__ch3.parts.care.done.brush)) break; }
    res.ring = res.ring || await page.evaluate(() => document.getElementById('btnB').classList.contains('ch3-holding'));
    if (mobile) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await page.keyboard.up('KeyE');
  };
  const waitFor = async (fn, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(100); } return false; };
  const res = {};
  // ---- the first evening: step 'care', it is in its stall
  await L.gotoWV(page, h, L.seed6('care', { grapes: 1 }, L.STAL('Pebble', 'lagoon', 0.5)));
  await L.dive(page, 'snorkel');
  res.fresh = await page.evaluate(() => window.__ch3.parts.ride.energy);
  await page.evaluate(() => { window.__ch3.parts.ride.energy = 0.5; });   // (every dive starts fresh: tired it, for the sums)
  await atJob();
  res.s0 = await state();
  await page.screenshot({ path: '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/mended/shots/care-0' + (mobile ? '-m' : '') + '.png', scale: 'css' });
  // FEED: a tap (a grape from the flipper first)
  { const g0 = await page.evaluate(() => window.__dive.G.time), w0 = Date.now(); await tapB(); await waitFor(() => window.__ch3.parts.care.done.feed, 60000); const g1 = await page.evaluate(() => window.__dive.G.time); console.log('feed: game s', (g1 - g0).toFixed(1), 'real s', ((Date.now() - w0) / 1000).toFixed(1)); } await atJob();   // prep: wait on the game's clock, not 10 s of a slow machine's
  res.s1 = await state();
  // a short BRUSH press: nothing
  await holdB(400); await page.waitForTimeout(300); await atJob();
  res.shortHeld = await page.evaluate(() => window.__dive.input.state.b.heldFor);
  res.short = await state();
  // BRUSH held 2 s
  await holdB(60000, true); await page.waitForTimeout(300); await atJob();
  res.s2 = await state();
  res.held = await page.evaluate(() => (window.__ch3.parts.care.log.find((l) => l.ev === 'brushHeld') || {}).held);
  await page.screenshot({ path: '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/mended/shots/care-2' + (mobile ? '-m' : '') + '.png', scale: 'css' });
  // the bed's mark: a tap (desktop: a click)
  const mk = await page.evaluate(() => { const b = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].find((e) => e.getAttribute('aria-label') === 'Fresh bedding'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: r.width, h: r.height }; });
  res.mark = mk;
  if (mk) { if (mobile) await page.touchscreen.tap(mk.x, mk.y); else await page.mouse.click(mk.x, mk.y); }
  await page.waitForTimeout(400);
  res.s3 = await state();
  await page.screenshot({ path: '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/mended/shots/care-3' + (mobile ? '-m' : '') + '.png', scale: 'css' });
  // the card shut: it walks out to corral #1
  await page.evaluate(() => { window.__ch3.parts.story.hide(); const d = window.__dive; for (let i = 0; i < 30 * 25; i++) d.step(1 / 30); });
  res.s4 = await state();
  res.corral = await page.evaluate(() => { const c = window.__ch3, h = c.parts.ride.h, cr = c.C.L.corrals.find((k) => k.id === 1); return { d: +Math.hypot(h.pos.x - cr.x, h.pos.z - cr.z).toFixed(1), r: cr.r }; });
  await page.screenshot({ path: '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/mended/shots/care-corral' + (mobile ? '-m' : '') + '.png', scale: 'css' });
  const saved = await L.read(page);
  res.saved = { step: saved.ch3 && saved.ch3.step, ranch: saved.ranch && saved.ranch.stallion, talked: saved.ch3 && saved.ch3.talked.filter((t) => /fed|brushed|bedded|saddled/.test(t)) };
  console.log(JSON.stringify(res));
  L.check('a new dive starts it fresh (saved 0.5: 1)', res.fresh === 1, res.fresh);
  L.check('in the stall: BUBBLE reads FEED by its stall front, the ticks show', res.s0.word === 'FEED' && res.s0.ticksShown && res.s0.mode === 'stall', JSON.stringify(res.s0));
  L.check('FEED (one tap): a carried grape, ticked, +0.25', res.s1.done.feed && res.s1.grapes === 0 && Math.abs(res.s1.energy - 0.75) < 0.002 && res.s1.ticks.includes('feed') && res.s1.word === 'BRUSH', JSON.stringify(res.s1));
  L.check('a short press on BRUSH does nothing', !res.short.done.brush && Math.abs(res.short.energy - 0.75) < 0.002, JSON.stringify(res.short));
  L.check('BRUSH held 2 s (game time): ticked, +0.25, the hold ring showed (BUBBLE reads BEDDING next)', res.s2.done.brush && res.held >= 2 && res.held < 2.1 && res.ring && Math.abs(res.s2.energy - 1) < 0.002 && res.s2.word === 'BEDDING', JSON.stringify([res.held, res.ring, res.s2]));
  L.check('the bed mark is a 52 px target', res.mark && res.mark.w >= 44 && res.mark.h >= 44, JSON.stringify(res.mark));
  L.check('bedding (one tap on the mark): all three ticked', res.s3.done.bed && res.s3.ticks.length === 3, JSON.stringify(res.s3.ticks));
  L.check('the saddle card with two pictures, step mend, tack on', res.s3.title === 'Saddle and bridle' && res.s3.pics === 2 && res.s3.step === 'mend' && res.s3.tack, JSON.stringify(res.s3));
  L.check('talked: fed, brushed, bedded, saddled', ['fed', 'brushed', 'bedded', 'saddled'].every((t) => res.s3.talked.includes(t)), res.s3.talked.join(','));
  L.check('Ma Hattie takes it to corral #1', res.s4.mode === 'corral' && res.corral.d < res.corral.r, JSON.stringify([res.s4.mode, res.corral]));
  L.check('saved: step mend, the stallion and the talked', res.saved.step === 'mend' && res.saved.ranch && res.saved.ranch.name === 'Pebble' && res.saved.ranch.coat === 'lagoon' && res.saved.talked.length === 4, JSON.stringify(res.saved));
  // ---- a reload mid-way: fed already (talked), no grapes: the hay
  await L.gotoWV(page, h, L.seed6('care', { grapes: 0, talked: ['hello', 'hattie', 'dusty', 'fed', 'tip-care'] }, L.STAL('Pebble', 'lagoon', 1)));
  await L.dive(page, 'snorkel');
  await atJob();
  const m0 = await state();
  console.log(JSON.stringify(m0));
  L.check('resumed: feed already ticked, BUBBLE reads BRUSH', m0.done.feed && !m0.done.brush && m0.ticks.join() === 'feed' && m0.word === 'BRUSH', JSON.stringify(m0));
  // the hay (no grapes): a fresh rest later on (step mend), feed uses the free hay
  await L.gotoWV(page, h, L.seed6('mend', { grapes: 0, talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled', 'tip-care'] }, L.STAL('Pebble', 'lagoon', 1)));
  await L.dive(page, 'snorkel');
  const hay = await page.evaluate(() => { const c = window.__ch3, p = c.parts; p.ride.energy = 0.3; p.ride.place('stall'); const d = window.__dive, P = d.P, J = p.care.jobPoint; for (let i = 0; i < 10; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); d.step(1 / 30); } const w = c.C.act.word; p.care.feedNow(); for (let i = 0; i < 30 * 4; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); d.step(1 / 30); } const e1 = p.ride.energy; p.care.brushNow(); p.care.bedNow(); for (let i = 0; i < 10; i++) d.step(1 / 30); return { w, e1: +e1.toFixed(3), e3: +p.ride.energy.toFixed(3), mode: p.ride.mode, step: c.ch3.s.step, feedAgain: c.C.act.rows.find((r) => r.id === 'care-feed').near(P) }; });
  console.log(JSON.stringify(hay));
  L.check('a later rest: FEED with no grapes is the free hay, +0.25 each, once a rest', hay.w === 'FEED' && Math.abs(hay.e1 - 0.55) < 0.002 && Math.abs(hay.e3 - 1) < 0.002 && hay.feedAgain === null, JSON.stringify(hay));
  L.check('a later rest done: it walks out to the barn door, the step stays', hay.mode === 'toDoor' && hay.step === 'mend', JSON.stringify(hay));
  L.check('no text input anywhere', (await page.evaluate(() => document.querySelectorAll('input, textarea, [contenteditable=""], [contenteditable="true"]').length)) === 0);
  L.summary(h);
};
