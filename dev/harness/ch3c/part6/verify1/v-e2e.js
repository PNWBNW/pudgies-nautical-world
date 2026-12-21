// One sitting on the snorkel, from the landed jump to step 'mend': an imperfect kid bot tames (72% right, human
// reaction times), a real tap picks a name, the bot rides home on the thumbs from the patch to the Wet Barn's door
// (steering only by the right thumb), swims in, does the three jobs by BUBBLE, closes the saddle card. Air never runs out.
// node harness.js ch3c/part6/verify1/v-e2e.js [--mobile]
const L = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('catch', { trust: 0, talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, L.installThumbs);
  const t = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, tame = p.tame, T = window.__T;
    let s = 99; const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
    const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] }, DIRS = Object.keys(LEAN);
    const w = p.stallion.wild[4], wd = C.L.weeds[2]; w.pos.set(wd.x + 4, Math.max(-3, wd.floor + 1.4), wd.z);
    const coat = w.coat; T.on = true; let tries = 0; const t0 = B.t;
    while (tries < 5 && !(tame.state === 'naming')) {
      P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); tame.start(w, {}); tries++;
      let last = null, at = 0, plan = null, tt = 0;
      while (tame.busy && tame.state !== 'naming' && tt < 90) {
        const ph = tame.state;
        if (ph !== last) { if (ph === 'tell') { at = B.t; const bk = tame.buck; const dir = rnd() < 0.12 ? null : rnd() < 0.72 ? bk : DIRS.filter((x) => x !== bk)[Math.floor(rnd() * 3)]; plan = dir && { dir, a: rnd() < 0.15 ? 0.8 + rnd() * 0.4 : 0.3 + rnd() * 0.5, hold: 0.2 + rnd() * 0.3 }; } last = ph; }
        const e = B.t - at; if (plan && e >= plan.a && e < plan.a + plan.hold) { T.lx = LEAN[plan.dir][0]; T.ly = LEAN[plan.dir][1]; } else { T.lx = T.ly = 0; }
        B.tick(); tt += 1 / 30;
      }
      T.lx = T.ly = 0;
      if (tame.state !== 'naming') for (let i = 0; i < 60; i++) B.tick();
    }
    T.on = false;
    return { tries, state: tame.state, coat, secs: +(B.t - t0).toFixed(1), warn: B.warn, floats: B.floats };
  });
  console.log('tame', JSON.stringify(t));
  L.check('tamed (kid bot) within 3 tries', t.state === 'naming' && t.tries <= 3, JSON.stringify(t));
  if (t.state !== 'naming') return L.summary(h);
  if (mobile) await page.tap('#ch3-name-pick button:nth-child(1)'); else await page.click('#ch3-name-pick button:nth-child(1)');
  await page.waitForTimeout(300);
  const home = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, T = window.__T, wb = C.L.wetBarn;
    if (p.story.open) p.story.hide();
    const start = [R.h.pos.x, R.h.pos.z], d0 = Math.hypot(wb.door.x - start[0], wb.door.z - start[1]);
    T.on = true; T.my = 1; let tt = 0, stuck = 0, lastD = 1e9, gal = 0;
    const way = [[wb.door.x - 30, wb.door.z - 20], [wb.door.x - 8, wb.door.z]]; let wi = 0;
    while (R.mounted && tt < 150) {
      const [tx, tz] = way[wi]; if (wi === 0 && Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z) < 8) wi = 1;
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      T.lx = Math.max(-1, Math.min(1, -df * 2)); T.ly = 0;
      if (R.pips > 0 && !R.gallop && Math.abs(df) < 0.2 && Math.round(tt * 30) % 120 === 0) { d.input.state.a.pressed = true; gal++; }
      B.tick(); tt += 1 / 30;
      if (p.story.open) p.story.hide();
    }
    T.on = false; T.lx = 0; T.my = 0;
    return { d0: +d0.toFixed(0), secs: +tt.toFixed(1), step: c.ch3.s.step, mode: R.mode, gal, e: +R.energy.toFixed(3), warn: B.warn };
  });
  console.log('home', JSON.stringify(home));
  L.check('ridden home: at the door, hopped off, step care', home.step === 'care' && home.mode !== 'ridden', JSON.stringify(home));
  const jobs = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, V = B.V, wb = C.L.wetBarn, st = d.input.state, J = p.care.jobPoint;
    const tick = (n = 1) => { for (let i = 0; i < n; i++) B.tick(); };
    if (p.story.open) { tick(45); p.story.hide(); }
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1.0, 20, 0.3); B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 0.8, 1.0, 20, 0.3); B.swim(J, 0.6, 0.35, 20, 0.3);
    for (let i = 0; i < 300 && R.mode !== 'stall'; i++) tick();
    const press = () => { st.b.pressed = true; st.b.down = true; tick(); st.b.down = false; st.b.released = true; tick(); };
    const words = [C.act.word]; press(); B.wait(3.4);
    words.push(C.act.word); st.b.pressed = true; st.b.down = true; tick(); let k = 0; while (!p.care.done.brush && k < 120) { st.b.down = true; tick(); k++; } st.b.down = false; st.b.released = true; tick();
    words.push(C.act.word); press(); tick(10);
    const card = p.story.open ? document.getElementById('story-title').textContent : null;
    if (p.story.open) p.story.hide(); B.wait(25);
    return { words, done: { ...p.care.done }, card, step: c.ch3.s.step, mode: R.mode, tack: R.h.tack, minAir: +B.minAir.toFixed(1), warn: B.warn, floats: B.floats };
  });
  console.log('jobs', JSON.stringify(jobs));
  L.check('three jobs, the saddle card, step mend, corral #1, tack on', jobs.done.feed && jobs.done.brush && jobs.done.bed && jobs.card === 'Saddle and bridle' && jobs.step === 'mend' && jobs.mode === 'corral' && jobs.tack, JSON.stringify(jobs));
  L.check('snorkel all the way: no air warning, never floated up', !jobs.warn && jobs.floats === 0, `min air ${jobs.minAir}`);
  const sv = await L.read(page);
  L.check('saved: step mend, ranch.stallion = { name, coat (as caught), energy }', sv.ch3.step === 'mend' && sv.ranch.stallion.coat === t.coat && Object.keys(sv.ranch.stallion).join() === 'name,coat,energy', JSON.stringify(sv.ranch.stallion));
  L.summary(h);
};
