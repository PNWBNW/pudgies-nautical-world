// The whole of part 6 on the snorkel, from the landed jump to step 'mend', with saves and reloads:
// tame (the 80% bot), pick a name with a real tap (nothing typed: no text input anywhere), ride home to the Wet Barn
// (a bot on the thumbs: left = go, right = steer), it walks into its stall (step 'care'), swim to its stall front, FEED,
// BRUSH (held 2 s), BEDDING, the saddle card, corral #1, step 'mend'. The air never warns, you never float up out of
// breath. Reloads: in 'tame' (back to 'catch', trust kept), in 'rideback' (it waits by you), in 'mend' (corral #1, tack
// on, Hop on works there). The saved ranch.stallion is { name, coat, energy } with the coat it was caught in.
// node harness.js ch3c/part6/flow.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('catch', { trust: 0 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  // the jump has landed (part 5's sneak hands it over): tame it
  const t = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, tame = p.tame;
    const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
    let s2 = 4242; const brnd = () => { s2 = (s2 * 1103515245 + 12345) >>> 0; return s2 / 4294967296; };
    let lx = 0, ly = 0; const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = ly; st.moveX = 0; st.moveY = 0; st.lookDX = 0; st.lookDY = 0; };
    const w = p.stallion.wild[2], wd = C.L.weeds[1];
    w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z);
    const coat = w.coat;
    for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - 2.5, w.pos.y + 0.6, w.pos.z); P.vel.set(0, 0, 0); B.tick(); }
    let tries = 0;
    while (tries < 3 && !c.ch3.ranch.stallion) {
      P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); tame.start(w, {}); tries++;
      let last = null, ts = 0, bk = null, ok = 1, T = 0;
      while (tame.busy && T < 70 && tame.state !== 'naming') {
        const s = tame.state;
        if (s !== last) { if (s === 'tell') { ts = B.t; bk = tame.buck; ok = brnd() < 0.8 ? 1 : -1; } last = s; }
        if ((s === 'tell' && B.t - ts >= 0.25) || s === 'strike') { lx = LEAN[bk][0] * ok; ly = LEAN[bk][1] * ok; } else { lx = 0; ly = 0; }
        B.tick(); T += 1 / 30;
      }
      lx = ly = 0;
      if (tame.state === 'naming') break;
      // slid off: it waits at another patch; catch it again there (as part 5 does)
      for (let i = 0; i < 30 * 3; i++) B.tick();
    }
    d.input.poll = poll0;
    return { tries, state: tame.state, coat, step: c.ch3.s.step, names: [...document.querySelectorAll('#ch3-name-pick button')].map((b) => [b.textContent, b.getBoundingClientRect().width, b.getBoundingClientRect().height]), inputs: document.querySelectorAll('input, textarea, [contenteditable=""], [contenteditable="true"]').length, warn: B.warn };
  });
  console.log(JSON.stringify(t));
  L.check('tamed within 3 tries; the names card shows three', t.state === 'naming' && t.tries <= 3 && t.names.length === 3, JSON.stringify(t));
  L.check('the name buttons are 44 px+ targets; no text input anywhere', t.names.every((n) => n[1] >= 44 && n[2] >= 44) && t.inputs === 0);
  await page.screenshot({ path: __dirname + '/shots/flow-names' + (mobile ? '-m' : '') + '.png', scale: 'css' });
  // a real tap on the second name
  const pick = t.names[1][0];
  if (mobile) await page.tap('#ch3-name-pick button:nth-child(2)'); else await page.click('#ch3-name-pick button:nth-child(2)');
  await page.waitForTimeout(400);
  const n = await page.evaluate(() => { const c = window.__ch3; return { step: c.ch3.s.step, ranch: c.ch3.ranch.stallion, riding: c.parts.ride.riding, open: c.parts.story.open }; });
  console.log(JSON.stringify(n));
  L.check('named by a tap: ranch.stallion = { name, coat, energy }, the coat it was caught in, step rideback, riding', n.ranch && n.ranch.name === pick && n.ranch.coat === t.coat && n.ranch.energy === 1 && Object.keys(n.ranch).length === 3 && n.step === 'rideback' && n.riding && !n.open, JSON.stringify(n));
  const sv1 = await L.read(page);
  L.check('saved at once (name, coat, step)', sv1.ranch.stallion && sv1.ranch.stallion.name === pick && sv1.ch3.step === 'rideback');
  // ride home: the bot's thumbs (left: go; right: steer toward the barn door)
  const home = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, wb = C.L.wetBarn;
    let lx = 0, my = 0; const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = 0; st.moveX = 0; st.moveY = my; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 2; };
    const wps = [[wb.door.x - 30, wb.door.z - 25], [wb.door.x - 8, wb.door.z]];
    let T = 0, wi = 0, maxSp = 0; const trace = []; const x0 = R.h.pos.x, z0 = R.h.pos.z; my = 1;
    while (R.mounted && T < 90) {
      const [tx, tz] = wps[Math.min(wi, wps.length - 1)];
      if (Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z) < 6 && wi < wps.length - 1) wi++;
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), diff = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      lx = Math.max(-1, Math.min(1, -diff * 2.5));
      if (T > 3 && T < 3.1) st.a.pressed = true;   // a gallop on the way
      B.tick(); T += 1 / 30; maxSp = Math.max(maxSp, R.speed);
      if (Math.round(T * 30) % 60 === 0) trace.push([+T.toFixed(0), +R.h.pos.x.toFixed(1), +R.h.pos.y.toFixed(1), +R.h.pos.z.toFixed(1), +R.speed.toFixed(1), wi, p.story.open ? document.getElementById('story-title').textContent : '', R.mode, R.energy.toFixed(2)]);
    }
    lx = 0; my = 0;
    const off = { trace, T: +T.toFixed(1), dist: +Math.hypot(R.h.pos.x - x0, R.h.pos.z - z0).toFixed(1), maxSp: +maxSp.toFixed(1), step: c.ch3.s.step, mode: R.mode };
    for (let i = 0; i < 30 * 14 && R.mode !== 'stall'; i++) { P.pos.set(wb.door.x - 3, -1.2, wb.door.z + 3); P.vel.set(0, 0, 0); B.tick(); }
    off.mode2 = R.mode; off.warn = B.warn; off.floats = B.floats;
    d.input.poll = poll0;
    return off;
  });
  console.log(JSON.stringify(home));
  L.check('ridden home: hopped off by the door, step care, it walks into its stall', home.step === 'care' && home.mode2 === 'stall', JSON.stringify(home));
  // the three jobs, the bot swimming in through the door to the stall front
  const jobs = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, wb = C.L.wetBarn, V = B.V, care = p.care;
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1.0, 20, 0.4);
    B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 1, 1.0, 20, 0.4);
    const J = care.jobPoint; B.swim(J, 0.6, 0.6, 20, 0.4); B.wait(0.5);
    const o = { at: +P.pos.distanceTo(J).toFixed(2), w0: C.act.word };
    B.press('b'); B.wait(3.2);
    o.w1 = C.act.word;
    st.b.pressed = true; st.b.down = true; B.tick(); let k = 0; while (!care.done.brush && k < 120) { st.b.down = true; B.tick(); k++; } st.b.down = false; st.b.released = true; B.tick();
    o.brushT = +(k / 30).toFixed(2); o.w2 = C.act.word;
    B.press('b'); B.wait(0.3);
    o.done = { ...care.done }; o.step = c.ch3.s.step; o.title = document.getElementById('story-title').textContent; o.warn = B.warn; o.floats = B.floats; o.minAir = +B.minAir.toFixed(1);
    p.story.hide(); B.wait(20);
    o.mode = p.ride.mode;
    return o;
  });
  console.log(JSON.stringify(jobs));
  L.check('at the stall front: FEED, then BRUSH (held 2 s), then BEDDING, all on BUBBLE', jobs.w0 === 'FEED' && jobs.w1 === 'BRUSH' && jobs.brushT >= 1.95 && jobs.w2 === 'BEDDING' && jobs.done.bed, JSON.stringify(jobs));
  L.check('the saddle card, step mend, it goes to corral #1', jobs.title === 'Saddle and bridle' && jobs.step === 'mend' && jobs.mode === 'corral', JSON.stringify(jobs));
  L.check('snorkel all the way: the air never warned, never floated up', !jobs.warn && jobs.floats === 0, `min air ${jobs.minAir}`);
  // reloads
  const sv = await L.read(page);
  L.check('saved: step mend, the stallion { name, coat, energy }', sv.ch3.step === 'mend' && sv.ranch.stallion.name === pick && sv.ranch.stallion.coat === t.coat, JSON.stringify(sv.ranch.stallion));
  await L.gotoWV(page, h, sv);
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const m = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, cr = c.C.L.corrals.find((k) => k.id === 1);
    for (let i = 0; i < 10; i++) B.tick();
    const o = { mode: R.mode, tack: R.h.tack, coat: R.h.coat, d: +Math.hypot(R.h.pos.x - cr.x, R.h.pos.z - cr.z).toFixed(1), step: c.ch3.s.step };
    for (let i = 0; i < 20; i++) { P.pos.set(R.h.pos.x + 2.2, R.h.pos.y + 0.6, R.h.pos.z); P.vel.set(0, 0, 0); B.tick(); }
    o.pill = !document.getElementById('ch3-mount').classList.contains('hidden');
    document.getElementById('ch3-mount').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    for (let i = 0; i < 20; i++) B.tick();
    o.riding = R.riding;
    return o;
  });
  console.log(JSON.stringify(m));
  L.check('reloaded in mend: in corral #1, its coat, the saddle on, Hop on there', m.mode === 'corral' && m.d < 7 && m.tack && m.coat === t.coat && m.pill && m.riding, JSON.stringify(m));
  await page.screenshot({ path: __dirname + '/shots/flow-corral-ride' + (mobile ? '-m' : '') + '.png', scale: 'css' });
  // a reload in 'rideback': it waits by you at the spawn
  await L.gotoWV(page, h, L.seed6('rideback', {}, { stallion: { name: pick, coat: t.coat, energy: 0.8 } }));
  await L.dive(page, 'snorkel');
  const rb = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, P = window.__dive.P; return { mode: R.mode, d: +R.h.pos.distanceTo(P.pos).toFixed(1), coat: R.h.coat, vis: R.h.visible }; });
  L.check('reloaded in rideback: it waits by you, its coat', rb.mode === 'near' && rb.d < 6 && rb.coat === t.coat && rb.vis, JSON.stringify(rb));
  // a reload in 'tame' (mid-buck when the page shut): back to the catch, the trust kept
  await L.gotoWV(page, h, L.seed6('tame', { trust: 0.33 }));
  await L.dive(page, 'snorkel');
  const tm = await page.evaluate(() => { const c = window.__ch3; return { step: c.ch3.s.step, trust: c.ch3.s.trust, busy: c.parts.tame.busy }; });
  L.check('reloaded in tame: back to the catch, trust kept', tm.step === 'catch' && tm.trust === 0.33 && !tm.busy, JSON.stringify(tm));
  // a hand-edited save: step care with no stallion: back to the catch
  await L.gotoWV(page, h, L.seed6('care', {}));
  await L.dive(page, 'snorkel');
  const he = await page.evaluate(() => window.__ch3.ch3.s.step);
  L.check('a step past the catch with no stallion falls back to the catch', he === 'catch', he);
  L.summary(h);
};
