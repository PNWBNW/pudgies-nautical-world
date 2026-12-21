// verify3: a tired stallion is visibly slower (speed AND body), a cared-for one is back to full speed; worn out hops
// you off kindly and it can only walk; the three stall jobs by BUBBLE alone refill it. Snorkel.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled'] }, L.STAL('Pickle', 'plum', 1)));
  const lane = await L.ev(page, () => {
    const d = window.__dive, w = d.world, V = window.__b.V, SOL = w.solids;
    for (let gx = -120; gx <= 120; gx += 12) for (let gz = -120; gz <= 120; gz += 12) for (let a = 0; a < 8; a++) {
      const yaw = a * Math.PI / 4; let ok = true;
      for (let s = -6; s <= 100 && ok; s += 2) { const x = gx + Math.sin(yaw) * s, z = gz + Math.cos(yaw) * s, dp = w.floorDepth(x, z); if (!(dp > 3.2 && dp < 7) || SOL.dist(x, -0.5, z) < 3.5 || SOL.dist(x, -2, z) < 3 || w.edge(x, z, new V()) < 4) ok = false; }
      if (ok) return { x: gx, z: gz, yaw };
    }
    return null;
  });
  // a timed run along the lane: top cruise speed, top gallop speed, and what the body shows
  const run = (energy) => L.ev(page, ([lane, energy]) => {
    const d = window.__dive, P = d.P, B = window.__b, p = window.__ch3.parts, R = p.ride, st = d.input.state, T = window.__T;
    T.on = true; T.mx = T.my = T.lx = T.ly = 0;
    if (p.story.open) p.story.hide();
    if (R.mounted) R.dismount('t');
    R.place('near'); R.h.pos.set(lane.x, -0.4, lane.z); R.h.yaw = lane.yaw; P.pos.set(lane.x, -0.3, lane.z); P.yaw = lane.yaw; R.mount(null, { seated: true });
    if (energy !== null) R.energy = energy;
    const fb = d.fx.bubbles, fs = d.fx.spark; let fxn = 0; d.fx.bubbles = function (...a) { fxn++; return fb.apply(this, a); }; d.fx.spark = function (...a) { fxn++; return fs.apply(this, a); };
    let top = 0, gtop = 0, ys = [], pit = [], t = 0, crest = [];
    T.my = 1;
    for (let i = 0; i < 90; i++) { const df = Math.atan2(Math.sin(lane.yaw - R.yaw), Math.cos(lane.yaw - R.yaw)); T.lx = Math.max(-1, Math.min(1, -df * 3)); B.tick(); top = Math.max(top, R.speed); if (i > 45) { ys.push(R.h.pos.y); pit.push(R.h.pitch); } }
    st.a.pressed = true; for (let i = 0; i < 30; i++) { B.tick(); gtop = Math.max(gtop, R.speed); }
    d.fx.bubbles = fb; d.fx.spark = fs;
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const o = { energy: +R.energy.toFixed(3), top: +top.toFixed(2), gtop: +gtop.toFixed(2), y: +avg(ys).toFixed(3), pitch: +avg(pit).toFixed(3), tired: +R.h.mood.tired.toFixed(2), mood: R.h.moodName, fx: fxn, riding: R.riding, mode: R.mode };
    T.my = 0; for (let i = 0; i < 30; i++) B.tick();
    return o;
  }, [lane, energy]);
  const fresh = await run(1);
  // a screenshot of each, the same framing
  await L.ev(page, ([lane]) => { const d = window.__dive, B = window.__b, R = window.__ch3.parts.ride, T = window.__T; T.my = 1; for (let i = 0; i < 40; i++) B.tick(); T.my = 0.6; }, [lane]);
  await page.waitForTimeout(400); await page.screenshot({ path: __dirname + '/shots/ride-fresh' + (process.argv.includes('--mobile') ? '-m' : '') + '.png' });
  const tired = await run(0.3);
  await L.ev(page, ([lane]) => { const d = window.__dive, B = window.__b, R = window.__ch3.parts.ride, T = window.__T; R.energy = 0.3; T.my = 1; for (let i = 0; i < 40; i++) B.tick(); T.my = 0.6; }, [lane]);
  await page.waitForTimeout(400); await page.screenshot({ path: __dirname + '/shots/ride-tired' + (process.argv.includes('--mobile') ? '-m' : '') + '.png' });
  console.log('fresh', JSON.stringify(fresh)); console.log('tired', JSON.stringify(tired));
  L.check('tired (0.3): cruise tops out at 90% (8.1 m/s) and the gallop too', Math.abs(tired.top - 8.1) < 0.15 && tired.gtop < fresh.gtop * 0.92, `cruise ${tired.top} vs ${fresh.top}, gallop ${tired.gtop} vs ${fresh.gtop}`);
  L.check('tired shows on the stallion: rides lower, head hangs, thinner wake, tired mood > 0.3', tired.y < fresh.y - 0.05 && tired.pitch > fresh.pitch + 0.05 && tired.fx < fresh.fx * 0.8 && tired.tired > 0.3, JSON.stringify({ y: [fresh.y, tired.y], pitch: [fresh.pitch, tired.pitch], fx: [fresh.fx, tired.fx], tired: tired.tired }));
  // worn out: hops you off with a kind card, it walks
  const worn = await L.ev(page, ([lane]) => {
    const d = window.__dive, P = d.P, B = window.__b, p = window.__ch3.parts, R = p.ride, st = d.input.state, T = window.__T;
    if (R.mounted) R.dismount('t');
    P.pos.set(lane.x, -0.3, lane.z); P.vel.set(0, 0, 0); for (let i = 0; i < 3; i++) B.tick(); R.place('near'); R.h.pos.set(lane.x, -0.4, lane.z); R.h.yaw = lane.yaw; R.mount(null, { seated: true }); for (let i = 0; i < 3; i++) B.tick(); R.energy = 0.16;
    T.my = 1; let off = null;
    for (let i = 0; i < 30 * 40 && R.riding; i++) { st.a.pressed = i % 30 === 0; B.tick(); if (!R.riding) off = i / 30; }
    const o = { off, card: p.story.open ? document.getElementById('story-title').textContent + ' | ' + document.getElementById('story-text').textContent : null, mode: R.mode, energy: +R.energy.toFixed(3) };
    if (p.story.open) p.story.hide();
    // can it be ridden at all now? (the doc: it slows to a walk and won't gallop)
    T.my = 0; for (let i = 0; i < 20; i++) B.tick();
    P.pos.copy(R.h.pos).y += 1.5; for (let i = 0; i < 3; i++) B.tick();
    o.canMount = R.canMount(P);
    if (o.canMount) { R.toggle(); for (let i = 0; i < 30; i++) B.tick(); T.my = 1; let top = 0; for (let i = 0; i < 90; i++) { st.a.pressed = i === 30; B.tick(); top = Math.max(top, R.speed); } o.walkTop = +top.toFixed(2); o.gallopNow = R.gallop; o.pips = R.pips; if (R.riding) R.dismount('t'); }
    // following you home at a walk
    T.my = 0; o.followTop = 0;
    o.saved = JSON.parse(localStorage.getItem('deep-breath-v1')).ranch.stallion.energy;
    return o;
  }, [lane]);
  console.log('worn', JSON.stringify(worn));
  L.check('worn out (< 0.15): you hop off and a kind card names the Wet Barn (no "fail/wrong/lost")', worn.off !== null && /Wet Barn/.test(worn.card || '') && !/fail|wrong|lost/i.test(worn.card || ''), JSON.stringify(worn));
  L.check('worn out: ridden again it only walks (<= 2.6 m/s) and won\'t gallop', !worn.canMount || (worn.walkTop <= 2.65 && !worn.gallopNow), JSON.stringify(worn));
  L.check('the energy is saved on the hop off', Math.abs(worn.saved - worn.energy) < 0.01, `${worn.saved} vs ${worn.energy}`);
  // lead it home (it follows at a walk), into its stall, and the three jobs with BUBBLE only
  const care = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, C = c3.C, R = p.ride, st = d.input.state, T = window.__T, V = B.V, wb = C.L.wetBarn;
    T.on = false;
    const o = { start: +R.energy.toFixed(3) };
    // swim to the barn door; it follows
    let followMax = 0, t0 = B.t;
    const legs = [[wb.door.x - 14, -0.4, wb.door.z - 6], [wb.door.x - 6, -0.4, wb.door.z]];
    // (from the lane to the barn is far: put the pair 30 m out, then swim the last legs)
    P.pos.set(wb.door.x - 30, -0.4, wb.door.z - 12); R.h.pos.set(wb.door.x - 33, -0.6, wb.door.z - 12); for (let i = 0; i < 5; i++) B.tick();
    for (const l of legs) { B.bot = true; B.thr = 0.45; let T2 = 0; while (T2 < 40) { if (B.aim(new V(...l), 0.35) < 1.2) break; B.tick(); T2 += 1 / 30; const v = R.h.vel ? R.h.vel.length() : 0; followMax = Math.max(followMax, R.h.speed); } B.bot = false; }
    B.wait(3);
    o.followNear = +Math.hypot(R.h.pos.x - P.pos.x, R.h.pos.z - P.pos.z).toFixed(1); o.mode1 = R.mode;
    for (let i = 0; i < 30 * 20 && R.mode !== 'stall'; i++) B.tick();
    o.mode2 = R.mode; o.ticksShown = !document.getElementById('ch3-ticks').classList.contains('hidden');
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1.0, 20, 0.4); B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 0.8, 1.0, 20, 0.4); B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(0.5);
    o.ticksShown2 = !document.getElementById('ch3-ticks').classList.contains('hidden');
    o.w1 = C.act.word; o.btn1 = document.querySelector('#btnB span').textContent; B.press('b'); B.wait(3.2);
    o.e1 = +R.energy.toFixed(3); o.w2 = C.act.word;
    st.b.pressed = true; st.b.down = true; B.tick(); for (let i = 0; i < 64; i++) { st.b.down = true; B.tick(); } st.b.down = false; st.b.released = true; B.tick();
    o.e2 = +R.energy.toFixed(3); o.w3 = C.act.word; o.btn3 = document.querySelector('#btnB span').textContent;
    B.press('b'); B.wait(0.6);
    o.e3 = +R.energy.toFixed(3); o.done = { ...p.care.done }; o.ticksOn = document.querySelectorAll('#ch3-ticks i.on').length;
    o.toast = [...document.querySelectorAll('#toasts .toast, .toast')].map((e) => e.textContent).join(' / ').slice(0, 300);
    o.minAir = +B.minAir.toFixed(1); o.warn = B.warn;
    B.wait(6); o.mode3 = R.mode;
    o.saved = JSON.parse(localStorage.getItem('deep-breath-v1')).ranch.stallion.energy;
    return o;
  });
  console.log('care', JSON.stringify(care));
  L.check('it follows you home and walks into its stall by the door', care.mode2 === 'stall', JSON.stringify(care));
  L.check('BUBBLE reads FEED, then BRUSH, then BEDDING; each job +0.25', care.w1 === 'FEED' && care.w2 === 'BRUSH' && care.w3 === 'BEDDING' && Math.abs(care.e1 - care.start - 0.25) < 0.01 && Math.abs(care.e2 - care.e1 - 0.25) < 0.01 && Math.abs(care.e3 - Math.min(1, care.e2 + 0.25)) < 0.01, JSON.stringify(care));
  L.check('three ticks by the air bar, all on; jobs done', care.ticksOn === 3 && care.done.feed && care.done.brush && care.done.bed && care.ticksShown2, JSON.stringify(care));
  L.check('the care is saved (energy in the save)', Math.abs(care.saved - care.e3) < 0.01, `${care.saved} vs ${care.e3}`);
  L.check('snorkel: no air warning at the stall', !care.warn, care.minAir);
  const back = await run(null);
  console.log('cared', JSON.stringify(back));
  L.check('cared for: back to full speed (cruise 9, gallop 16)', Math.abs(back.top - 9) < 0.15 && Math.abs(back.gtop - fresh.gtop) < 0.2, JSON.stringify(back));
  L.summary(h);
};
