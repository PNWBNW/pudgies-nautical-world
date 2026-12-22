// part 7c copy: the folk swim now (docs/CHAPTER3.md 'Decided' 10); a swimmer (Dusty, the kids) comes up to the surface
// to talk once you are by them, so this waits for that (about a second) where the original talked at once.
// Part 7's "arc": one bot from the opening to step 'derby', all on the snorkel, in one page with no reload. A
// chapter-two-done save that has never started chapter three. The opening is tapped through panel by panel; Ma Hattie's
// hello by swimming up to the pier (BUBBLE reads it on); Dusty in the Wet Barn (swim in by the door, TALK on BUBBLE) ->
// 'grapes'; three ripe clusters picked by swimming to them -> 'catch'. The catch itself (sneak and DASH) is put in place
// as part 6's flow.js does (it is played in full by part6/p5/careful-v.js): the jump lands -> 'tame'; the 80% tame
// bot; a name by a real tap -> 'rideback'; ridden home on the thumbs -> 'care'; FEED, BRUSH held, BEDDING at the stall
// front -> the saddle card -> 'mend'; then mending day by the part-7 bot (five pieces, PLANT, the kelp strand, Sunny)
// -> the supper card -> 'derby'. Checks: every step in order, the air never warned while swimming (on the tame and the
// ride the stallion carries you), never floated up, no page errors.
// node harness.js ch3c/part7/arc.js [--mobile]
const L = require('../../../part7/lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const s0 = L.seed7(); delete s0.ch3; delete s0.ranch;
  await L.gotoWV(page, h, s0);
  await page.click('#start');
  await L.waitStills(page);
  const st0 = await L.tapTo(page, Infinity, 300);
  await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__dive.setOutfit('snorkel'));
  await L.setup(page);
  L.check('the opening played through to its end, in the water on the snorkel', st0 && !st0.playing && (await page.evaluate(() => window.__dive.P.outfit)) === 'snorkel');
  const steps = [];
  const watch = () => page.evaluate(() => window.__ch3.ch3.s.step);
  steps.push(await watch());
  // ---- arrive: the hello at the pier, then Dusty in the Wet Barn ----
  const a = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, V = B.V, cb = p.cowboys;
    B.t = 0; B.minAir = 1e9; B.warn = false; B.floats = 0;
    const readOn = () => { let k = 0; while (p.story.open && k < 12) { B.press('b'); B.wait(0.4); k++; } return k; };
    const ha = cb.folk.hattie.at;
    B.swim(new V(ha.x, -0.5, ha.z - 10), 1, 2.5, 60, 0.35);
    let k = 0; while (!p.story.open && k < 90) { B.tick(); k++; }
    const o = { hello: p.story.open && document.getElementById('story-title').textContent, talked1: [...c.ch3.s.talked] };
    o.reads1 = readOn();
    const wb = C.L.wetBarn;
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 2.5, 80, 0.35);
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 1, 1, 20, 0.45);
    const du = cb.folk.dusty.at;
    B.swim(new V(du.x, Math.min(-0.4, du.y + 0.6), du.z - 2.5), 0.8, 0.8, 30, 0.45);
    B.wait(2);
    o.word = C.act.word;
    B.press('b'); B.wait(0.3);
    o.dusty = p.story.open && document.getElementById('story-title').textContent;
    o.reads2 = readOn();
    o.step = c.ch3.s.step; o.t = +B.t.toFixed(1); o.warn = B.warn; o.floats = B.floats; o.minAir = +B.minAir.toFixed(1);
    // back out of the barn to breathe
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    return o;
  });
  console.log(JSON.stringify(a));
  L.check('arrive: Ma Hattie\'s hello by the pier, Dusty\'s card by TALK -> grapes', a.hello === 'Ma Hattie Marlow' && a.word === 'TALK' && a.dusty === 'Dusty Reed' && a.step === 'grapes', JSON.stringify(a));
  steps.push(a.step);
  // ---- grapes: three ripe clusters on the nearest flat ----
  const g = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, gr = c.parts.grapes, V = B.V;
    const fl = [0, 1, 2].map((f) => { const cs = gr.clusters.filter((k) => k.flat === f); return { f, x: cs.reduce((s, k) => s + k.x, 0) / cs.length, z: cs.reduce((s, k) => s + k.z, 0) / cs.length }; }).sort((u, v) => Math.hypot(u.x - P.pos.x, u.z - P.pos.z) - Math.hypot(v.x - P.pos.x, v.z - P.pos.z))[0];
    B.swim(new V(fl.x, -0.5, fl.z), 1, 4, 90, 0.3);
    const o = { flat: fl.f, steps: [] };
    for (let n = 0; n < 3; n++) {
      const ripe = gr.clusters.filter((k) => k.flat === fl.f && k.ripe).sort((u, v) => Math.hypot(u.x - P.pos.x, u.z - P.pos.z) - Math.hypot(v.x - P.pos.x, v.z - P.pos.z));
      if (!ripe.length) break;
      const k = ripe[0], before = gr.count;
      B.swim(new V(k.x, -0.5, k.z), 0.8, 1.2, 20, 0.4);
      B.swim(new V(k.x, k.y + 0.3, k.z), 0.7, 0.5, 10, 0.45);
      B.wait(0.2);
      o.steps.push([before, gr.count, c.ch3.s.step]);
      B.swim(new V(P.pos.x, -0.4, P.pos.z), 1, 0.4, 8, 0.5); B.wait(0.8);
    }
    o.count = gr.count; o.step = c.ch3.s.step; o.warn = B.warn; o.floats = B.floats; o.minAir = +B.minAir.toFixed(1); o.t = +B.t.toFixed(1);
    return o;
  });
  console.log(JSON.stringify(g));
  L.check('grapes: picked by swimming to them (no button) -> catch', g.count >= 2 && g.step === 'catch', JSON.stringify(g));
  steps.push(g.step);
  // ---- the catch put in place (careful-v plays it), the tame bot, the name ----
  const t = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, tame = p.tame;
    const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
    let s2 = 4242; const brnd = () => { s2 = (s2 * 1103515245 + 12345) >>> 0; return s2 / 4294967296; };
    let lx = 0, ly = 0; const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = ly; st.moveX = 0; st.moveY = 0; st.lookDX = 0; st.lookDY = 0; };
    const w = p.stallion.wild[2], wd = C.L.weeds[1];
    w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z);
    for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - 2.5, w.pos.y + 0.6, w.pos.z); P.vel.set(0, 0, 0); B.tick(); }
    const seen = [];
    let tries = 0;
    while (tries < 3 && !c.ch3.ranch.stallion) {
      P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); tame.start(w, {}); tries++;
      if (!seen.includes(c.ch3.s.step)) seen.push(c.ch3.s.step);
      let last = null, ts = 0, bk = null, ok = 1, T = 0;
      while (tame.busy && T < 70 && tame.state !== 'naming') {
        const s = tame.state;
        if (s !== last) { if (s === 'tell') { ts = B.t; bk = tame.buck; ok = brnd() < 0.8 ? 1 : -1; } last = s; }
        if ((s === 'tell' && B.t - ts >= 0.25) || s === 'strike') { lx = LEAN[bk][0] * ok; ly = LEAN[bk][1] * ok; } else { lx = 0; ly = 0; }
        B.tick(); T += 1 / 30;
      }
      lx = ly = 0;
      if (tame.state === 'naming') break;
      for (let i = 0; i < 30 * 3; i++) B.tick();
    }
    d.input.poll = poll0;
    return { tries, state: tame.state, seen, names: document.querySelectorAll('#ch3-name-pick button').length };
  });
  console.log(JSON.stringify(t));
  L.check('tame: the 80% bot tames it, the names card', t.state === 'naming' && t.names === 3 && t.seen.includes('tame'), JSON.stringify(t));
  steps.push('tame');
  if (mobile) await page.tap('#ch3-name-pick button:nth-child(1)'); else await page.click('#ch3-name-pick button:nth-child(1)');
  await page.waitForTimeout(400);
  steps.push(await watch());
  // ---- ride home on the thumbs, then the stall jobs ----
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, wb = C.L.wetBarn, V = B.V, care = p.care;
    let lx = 0, my = 0; const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = 0; st.moveX = 0; st.moveY = my; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 2; };
    const wps = [[wb.door.x - 30, wb.door.z - 25], [wb.door.x - 8, wb.door.z]];
    let T = 0, wi = 0; my = 1;
    while (R.mounted && T < 120) {
      const [tx, tz] = wps[Math.min(wi, wps.length - 1)];
      if (Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z) < 6 && wi < wps.length - 1) wi++;
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), diff = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      lx = Math.max(-1, Math.min(1, -diff * 2.5));
      B.tick(); T += 1 / 30;
    }
    lx = 0; my = 0; d.input.poll = poll0;
    const o = { rideT: +T.toFixed(1), step1: c.ch3.s.step };
    for (let i = 0; i < 30 * 14 && R.mode !== 'stall'; i++) { P.pos.set(wb.door.x - 3, -1.2, wb.door.z + 3); P.vel.set(0, 0, 0); B.tick(); }
    o.mode = R.mode;
    B.minAir = 1e9; B.warn = false; B.floats = 0;
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1.0, 20, 0.4);
    B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 1, 1.0, 20, 0.4);
    const J = care.jobPoint; B.swim(J, 0.6, 0.6, 20, 0.4); B.wait(0.5);
    o.w0 = C.act.word;
    B.press('b'); B.wait(3.2);
    st.b.pressed = true; st.b.down = true; B.tick(); let k = 0; while (!care.done.brush && k < 120) { st.b.down = true; B.tick(); k++; } st.b.down = false; st.b.released = true; B.tick();
    B.press('b'); B.wait(0.3);
    o.done = { ...care.done }; o.title = document.getElementById('story-title').textContent; o.step = c.ch3.s.step;
    let n = 0; while (p.story.open && n < 6) { B.press('b'); B.wait(0.4); n++; }
    p.story.hide?.(); B.wait(1);
    o.step2 = c.ch3.s.step; o.warn = B.warn; o.floats = B.floats; o.minAir = +B.minAir.toFixed(1);
    return o;
  });
  console.log(JSON.stringify(r));
  L.check('rideback -> care (ridden home, into its stall); FEED, BRUSH, BEDDING; the saddle card -> mend', r.step1 === 'care' && r.mode === 'stall' && r.done.feed && r.done.brush && r.done.bed && r.title === 'Saddle and bridle' && r.step2 === 'mend', JSON.stringify(r));
  steps.push(r.step1, r.step2);
  // ---- mending day, by the part-7 bot ----
  const m = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, C = c.C, V = B.V, wb = C.L.wetBarn;
    const swimTop = (x, z, r = 1.5, maxT = 60) => B.swim(new V(x, -0.55, z), 1, r, maxT, 0.35);
    const breathe = () => { B.swim(new V(P.pos.x, -0.4, P.pos.z), 1, 0.4, 6, 0.5); B.wait(0.6); };
    B.t = 0; B.minAir = 1e9; B.warn = false; B.floats = 0;
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    for (const [x, z] of [[-34, -80], [18, -86]]) swimTop(x, z, 2.5);
    const words = [], mended = [];
    for (let i = 0; i < 5; i++) {
      const pc = m.pieces[i];
      swimTop(pc.x, pc.z, 1.6);
      B.swim(pc.at, 0.8, 0.6, 12, 0.45); B.wait(0.1);
      const st = m.state(); let best = -1, bd = 1e9;
      m.gaps.forEach((g, k) => { if (st.filled[k]) return; const dd = Math.hypot(g.x - P.pos.x, g.z - P.pos.z); if (dd < bd) { bd = dd; best = k; } });
      const g = m.gaps[best];
      B.swim(new V(g.x, g.y + 2.4, g.z), 0.8, 0.9, 12, 0.45); B.wait(0.2);
      words.push(C.act.word); B.press('b'); mended.push(c.ch3.s.mended);
      breathe();
    }
    const s = m.strandAt;
    swimTop(s.x - 2, s.z - 2, 1.5, 80);
    B.swim(new V(s.x, s.y + 1.2, s.z), 0.8, 0.8, 12, 0.45); B.wait(0.2);
    const held = m.state().holdStrand;
    breathe();
    const w = p.cowboys.where('sunny');
    swimTop(w.x, w.z, 2.5, 80); B.wait(0.3);
    let k = 0; while (!p.story.open && k < 120) { B.tick(); k++; }
    const o = { words, mended, held, rope: m.state().rope, card: p.story.open && document.getElementById('story-title').textContent, t: +B.t.toFixed(1) };
    let n = 0; while (p.story.open && n < 6) { B.press('b'); B.wait(0.4); n++; }
    o.step = c.ch3.s.step; o.warn = B.warn; o.floats = B.floats; o.minAir = +B.minAir.toFixed(1);
    return o;
  });
  console.log(JSON.stringify(m));
  L.check('mend: five planted (PLANT each time), the strand fetched and handed over, the supper card -> derby', m.words.every((w) => w === 'PLANT') && m.mended.join() === '1,2,3,4,5' && m.held && m.rope && m.card === 'Supper on the pier' && m.step === 'derby', JSON.stringify(m));
  L.check('mend: under 3 minutes from the stall front', m.t < 180, `${m.t} s`);
  steps.push(m.step);
  const sv = await L.read(page);
  L.check('every step in order: arrive, grapes, catch, tame, rideback, care, mend, derby', steps.join() === 'arrive,grapes,catch,tame,rideback,care,mend,derby' && sv.ch3.step === 'derby', steps.join());
  const air = [a, g, r, m];
  L.check('on the snorkel all the way: the air never warned while swimming, never floated up', air.every((x) => !x.warn && x.floats === 0) && (await page.evaluate(() => window.__dive.P.outfit)) === 'snorkel', air.map((x) => x.minAir).join(', '));
  L.summary(h);
};
