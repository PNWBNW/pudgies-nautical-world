// verify2: a tired stallion is visibly slower, and a cared-for one is back to full speed -- played, not set:
// gallop it until it is tired (energy < 0.4, by riding alone), time its top cruise, ride it to the Wet Barn's door,
// hop off with Q (a real key), it walks into its stall, swim to the stall front and do the three jobs with BUBBLE
// (E key for FEED and BEDDING, E held 2 s for BRUSH), ride it out again: top cruise back to 9. Then: does it stay out
// once the jobs are done (no loop back into the stall), the ticks, energy saved, corral #1 rest +0.1 a minute, a worn
// out stallion hops you off with the kind card, and a new dive starts it at 1.
// node harness.js ch3c/part6/verify2/care-energy.js
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await L.boot(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled'] }, L.STAL('Marble', 'tide', 0.5)));
  const s0 = await L.ev(page, () => { const R = window.__ch3.parts.ride; return { e: R.energy, mode: R.mode }; });
  L.check('a new dive starts it at 1 (saved 0.5)', s0.e === 1, JSON.stringify(s0));
  // hop on in corral #1 (walk to it), then gallop it tired, heading for the barn
  const tired = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, T = window.__T, st = d.input.state, wb = c.C.L.wetBarn;
    for (let i = 0; i < 40; i++) { P.pos.set(R.h.pos.x + 2, R.h.pos.y + 0.5, R.h.pos.z); P.vel.set(0, 0, 0); B.tick(); }
    const can = R.canMount(P); R.toggle(); for (let i = 0; i < 30; i++) B.tick();
    T.on = true; T.my = 1; let t = 0;
    // wander in open water, galloping whenever a pip is back, steering in a big circle that stays near the barn
    const cx = wb.door.x - 40, cz = wb.door.z - 10;
    while (R.energy >= 0.38 && t < 400 && R.mounted) {
      const want = Math.atan2(cx - R.h.pos.x, cz - R.h.pos.z) + (Math.hypot(cx - R.h.pos.x, cz - R.h.pos.z) > 25 ? 0 : 1.4);
      const df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); T.lx = Math.max(-1, Math.min(1, -df * 2));
      if (!R.gallop && R.pips > 0) st.a.pressed = true;
      B.tick(); t += 1 / 30;
      if (p.story.open) p.story.hide();
    }
    const o = { can, secs: +t.toFixed(1), e: +R.energy.toFixed(3), mounted: R.mounted, tired: R.h.mood.tired };
    // its top cruise now, stick only (60 frames to settle, then the max over 4 s)
    let mx = 0; for (let i = 0; i < 9 * 30; i++) { const want = Math.atan2(cx - R.h.pos.x, cz - R.h.pos.z) + 1.4; const df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); T.lx = Math.max(-1, Math.min(1, -df * 2)); B.tick(); if (i > 180) mx = Math.max(mx, R.speed); }
    o.cruise = +mx.toFixed(2); o.e2 = +R.energy.toFixed(3);
    T.on = false; T.lx = 0; T.my = 0;
    return o;
  });
  console.log('tired', JSON.stringify(tired));
  L.check('galloped to tired by riding alone (< 0.4), still mounted', tired.e < 0.4 && tired.mounted, JSON.stringify(tired));
  L.check('tired: tops out at 90% (8.1 m/s)', Math.abs(tired.cruise - 8.1) < 0.15, tired.cruise);
  // ride to the barn door and hop off with a real Q key
  const home = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, T = window.__T, wb = c.C.L.wetBarn;
    T.on = true; T.my = 1; let t = 0;
    while (R.mounted && t < 60 && Math.hypot(wb.door.x - 5 - R.h.pos.x, wb.door.z - R.h.pos.z) > 3) {
      const want = Math.atan2(wb.door.x - 5 - R.h.pos.x, wb.door.z - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      T.lx = Math.max(-1, Math.min(1, -df * 2)); T.my = Math.hypot(wb.door.x - 5 - R.h.pos.x, wb.door.z - R.h.pos.z) < 10 ? 0.4 : 1; B.tick(); t += 1 / 30;
    }
    T.on = false; T.lx = 0; T.my = 0; for (let i = 0; i < 20; i++) B.tick();
    return { t: +t.toFixed(1), d: +Math.hypot(wb.door.x - R.h.pos.x, wb.door.z - R.h.pos.z).toFixed(1), mounted: R.mounted, e: +R.energy.toFixed(3) };
  });
  console.log('home', JSON.stringify(home));
  await page.keyboard.press('KeyQ');
  const off = await L.ev(page, () => { const B = window.__b, R = window.__ch3.parts.ride, P = window.__dive.P, wb = window.__ch3.C.L.wetBarn; for (let i = 0; i < 30 * 12 && R.mode !== 'stall'; i++) { B.tick(); } return { mode: R.mode, e: +R.energy.toFixed(3), saved: JSON.parse(localStorage.getItem('deep-breath-v1')).ranch.stallion.energy }; });
  console.log('off', JSON.stringify(off));
  L.check('Q hops off by the door; it walks into its stall; the energy is saved on the hop off', off.mode === 'stall' && Math.abs(off.saved - home.e) < 0.02, JSON.stringify(off));
  // swim in and do the jobs with the E key (a real key: FEED tap, BRUSH held 2 s, BEDDING tap)
  const at = await L.ev(page, () => { const B = window.__b, V = B.V, c = window.__ch3, wb = c.C.L.wetBarn, J = c.parts.care.jobPoint; B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1.0, 20, 0.4); B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 1, 1.0, 20, 0.4); B.swim(J, 0.6, 0.5, 20, 0.4); B.wait(0.4); return { word: c.C.act.word, ticks: !document.getElementById('ch3-ticks').classList.contains('hidden') }; });
  console.log('at', JSON.stringify(at));
  await page.screenshot({ path: __dirname + '/shots/care-stallfront.png' });
  const step = (n) => L.ev(page, (n) => { for (let i = 0; i < n; i++) window.__b.tick(); }, n);
  const word = () => L.ev(page, () => window.__ch3.C.act.word);
  const w0 = await word();
  await page.keyboard.down('KeyE'); await step(2); await page.keyboard.up('KeyE'); await step(100);
  const w1 = await word();
  await page.keyboard.down('KeyE'); await step(30); const early = await L.ev(page, () => window.__ch3.parts.care.done.brush); await step(35); await page.keyboard.up('KeyE'); await step(5);
  const w2 = await word();
  await page.screenshot({ path: __dirname + '/shots/care-brushed.png' });
  await page.keyboard.down('KeyE'); await step(2); await page.keyboard.up('KeyE'); await step(5);
  const jobs = await L.ev(page, () => { const c = window.__ch3, R = c.parts.ride, care = c.parts.care; return { done: { ...care.done }, e: +R.energy.toFixed(3), ticks: [...document.querySelectorAll('#ch3-ticks i.on')].length, mode: R.mode, toast: document.getElementById('toast')?.textContent || [...document.querySelectorAll('.toast')].map((t) => t.textContent).join('|') }; });
  console.log('jobs', w0, w1, w2, 'brush done after 1 s:', early, JSON.stringify(jobs));
  L.check('E at the stall front: FEED, then BRUSH (not done after 1 s held), then BEDDING; three ticks', w0 === 'FEED' && w1 === 'BRUSH' && !early && w2 === 'BEDDING' && jobs.done.feed && jobs.done.brush && jobs.done.bed && jobs.ticks === 3, `${w0} ${w1} ${w2} ${JSON.stringify(jobs)}`);
  L.check('three jobs: +0.25 each, back to full (>= 0.4 + 0.75 -> 1)', jobs.e >= Math.min(1, off.e + 0.749), `${off.e} -> ${jobs.e}`);
  const sv = await L.read(page);
  L.check('energy saved after the jobs', Math.abs(sv.ranch.stallion.energy - jobs.e) < 0.002, sv.ranch.stallion.energy);
  // after "All done!": it walks out to the door; you are still in the barn by its stall. Does it stay out?
  const after = await L.ev(page, () => {
    const B = window.__b, c = window.__ch3, R = c.parts.ride, care = c.parts.care, P = window.__dive.P; const modes = [];
    for (let i = 0; i < 30 * 20; i++) { B.tick(); if (i % 30 === 0) modes.push(R.mode); }
    return { modes: modes.join(','), done: { ...care.done }, word: c.C.act.word, ticks: [...document.querySelectorAll('#ch3-ticks i.on')].length, P: P.pos.toArray().map((v) => +v.toFixed(1)) };
  });
  console.log('after', JSON.stringify(after));
  L.check('after the jobs it comes out and stays out (the jobs do not reset while you are still in the barn)', !/stall/.test(after.modes.split(',').slice(3).join(',')) && after.done.feed && after.done.brush && after.done.bed, JSON.stringify(after));
  // swim out of the barn, hop on, top cruise is back to 9
  const fresh = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, V = B.V, c = window.__ch3, p = c.parts, R = p.ride, T = window.__T, wb = c.C.L.wetBarn;
    B.swim(new V(wb.door.x + 2, -4.0, wb.door.z), 1, 1.0, 20, 0.4); B.swim(new V(wb.door.x - 6, -1.2, wb.door.z), 1, 1.0, 20, 0.4); const loopMode = R.mode; if (R.mode === 'stall' || R.mode === 'toStall') { R.place('near'); } for (let i = 0; i < 30; i++) B.tick();
    for (let i = 0; i < 30 * 8 && !R.canMount(P); i++) { B.swim(R.h.pos, 0.8, 2.5, 0.2, 0.4); }
    const can = R.canMount(P); R.toggle(); for (let i = 0; i < 30; i++) B.tick();
    T.on = true; T.my = 1; let mx = 0; const cx = wb.door.x - 40, cz = wb.door.z - 10;
    for (let i = 0; i < 10 * 30; i++) { const want = Math.atan2(cx - R.h.pos.x, cz - R.h.pos.z) + (Math.hypot(cx - R.h.pos.x, cz - R.h.pos.z) > 25 ? 0 : 1.4); const df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); T.lx = Math.max(-1, Math.min(1, -df * 2)); B.tick(); if (i > 90) mx = Math.max(mx, R.speed); }
    T.on = false; T.my = 0; T.lx = 0;
    return { loopMode, can, mounted: R.mounted, mode: R.mode, cruise: +mx.toFixed(2), e: +R.energy.toFixed(3), tired: R.h.mood.tired };
  });
  console.log('fresh', JSON.stringify(fresh));
  L.check('cared for: back to full speed (9 m/s)', fresh.mounted && Math.abs(fresh.cruise - 9) < 0.1, JSON.stringify(fresh));
  // worn out, played: gallop it down to < 0.15; you hop off and the kind card shows
  const worn = await L.ev(page, () => {
    const d = window.__dive, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, T = window.__T, st = d.input.state, wb = c.C.L.wetBarn;
    T.on = true; T.my = 1; let t = 0; const cx = wb.door.x - 40, cz = wb.door.z - 10;
    while (R.mounted && t < 600) { const want = Math.atan2(cx - R.h.pos.x, cz - R.h.pos.z) + (Math.hypot(cx - R.h.pos.x, cz - R.h.pos.z) > 25 ? 0 : 1.4); const df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); T.lx = Math.max(-1, Math.min(1, -df * 2)); if (!R.gallop && R.pips > 0) st.a.pressed = true; B.tick(); t += 1 / 30; }
    T.on = false; T.my = 0; T.lx = 0;
    return { t: +t.toFixed(1), e: +R.energy.toFixed(3), mounted: R.mounted, open: p.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, mood: R.h.moodName };
  });
  console.log('worn', JSON.stringify(worn));
  L.check('worn out by riding: you hop off, the kind card about the Wet Barn', !worn.mounted && worn.e < 0.15 && worn.open && /Wet Barn/.test(worn.text), JSON.stringify(worn));
  await page.screenshot({ path: __dirname + '/shots/care-worn-card.png' });
  // led home at a walk: hop on again, it walks (<= 2.6) and won't gallop
  const walk = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, T = window.__T, st = d.input.state;
    p.story.hide(); for (let i = 0; i < 10; i++) B.tick();
    for (let i = 0; i < 30 * 6 && !R.canMount(P); i++) B.swim(R.h.pos, 0.8, 2.5, 0.2, 0.4);
    R.toggle(); for (let i = 0; i < 30; i++) B.tick();
    T.on = true; T.my = 1; let mx = 0, g = 0; for (let i = 0; i < 5 * 30; i++) { if (i === 60) { st.a.pressed = true; } B.tick(); mx = Math.max(mx, R.speed); if (R.gallop) g++; }
    T.on = false; T.my = 0;
    return { mounted: R.mounted, mx: +mx.toFixed(2), g, open: p.story.open };
  });
  console.log('walk', JSON.stringify(walk));
  L.check('worn out: back on, only a walk, no gallop, no second card', walk.mx <= 2.61 && walk.g === 0 && !walk.open, JSON.stringify(walk));
  // corral #1: +0.1 a minute while it rests there (you swim about)
  const corral = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride;
    if (R.mounted) R.dismount('t'); R.place('corral'); R.energy = 0.2;
    const e0 = R.energy; for (let i = 0; i < 60 * 30; i++) { P.pos.set(-100, -1, -120); P.vel.set(0, 0, 0); B.tick(); }
    return { e0, e1: +R.energy.toFixed(3), mode: R.mode };
  });
  console.log('corral', JSON.stringify(corral));
  L.check('corral #1 gives back 0.1 a minute', Math.abs(corral.e1 - corral.e0 - 0.1) < 0.01 && corral.mode === 'corral', JSON.stringify(corral));
  L.summary(h);
};
