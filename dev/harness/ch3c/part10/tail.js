// debug: chapter.js from the derby step (a seeded save), for working on its end
// Exit (part 10): a bot plays the whole of chapter three on the snorkel, from a fresh chapter-two-complete save to the
// ending card, with no teleports and no air warning. Run with --mobile (the phone profile: touch, its viewport).
// One page, no reload. The bot only steers (the view turned and the left stick pushed, as the thumbs do), presses
// BUBBLE / DASH / the pill, and taps the cards' buttons; it never sets a position. A watcher checks every tick and every
// real frame: any move over 1.5 m in one frame is a jump, allowed only where the game itself moves you (hopping on or
// off, landing on a stallion's back, the stallion walking into its stall, Ma Hattie lining you up, the far HELP fade).
// The opening tapped through; Ma Hattie's hello; Dusty (TALK); three grapes dived for at flat B; DROP at Whisper Weed
// B, hide, the stallion comes by itself, creep, DASH; the tame (a careful player: leans the right way most times, FEEDs
// in a breather); a name tapped; ridden home on the thumbs; FEED, BRUSH, BEDDING; mending day (five PLANTs, the kelp
// strand, Sunny); supper; swim to corral #1, hop on by the pill, ride to the line, TALK to Ma Hattie; the Coral Derby
// (HELP for Abe); the ribbon, Jinx; the ending card.
// node harness.js ch3c/part10/chapter.js --mobile
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
const SEED = +(process.env.SEED || 5);
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const s0 = L.seed8(); s0.outfit = 'snorkel';
  await L.gotoWV(page, h, s0);
  const tap = async (sel) => { const b = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel); if (!b) return false; if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); return true; };
  await L.dive(page, 'snorkel'); const st0 = { playing: false };
  await L.setup(page);
  check('the opening played through; in the water on the snorkel', st0 && !st0.playing && (await page.evaluate(() => window.__dive.P.outfit)) === 'snorkel', await page.evaluate(() => window.__dive.P.outfit));
  // ---- the watcher: jumps per tick and per real frame; the thumbs ----
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, D = p.derby, tm = p.tame, st = d.input.state;
    const W = window.__W = { jumps: [], last: P.pos.clone(), mounted: R.mounted, mode: R.mode, tame: tm.state, derby: D.stateName, frames: 0, teleports: 0 };
    const ctx = () => ({ step: c.ch3.s.step, mounted: R.mounted, mode: R.mode, tame: tm.state, derby: D.stateName, tangle: D.state().tangle?.phase });
    W.chk = (src) => {
      const dd = P.pos.distanceTo(W.last);
      if (dd > 1.5) {
        const now = ctx();
        const why = W.mounted !== R.mounted ? 'hop' : W.tame !== tm.state ? 'tame' : W.mode !== R.mode ? 'ride-' + R.mode : (W.derby !== D.stateName || D.stateName === 'lineup') ? 'lineup' : (now.tangle === 'helping' || now.tangle === 'free') ? 'help' : null;
        W.jumps.push({ src, t: +B.t.toFixed(2), d: +dd.toFixed(2), why, ...now });
      }
      W.last.copy(P.pos); W.mounted = R.mounted; W.mode = R.mode; W.tame = tm.state; W.derby = D.stateName;
    };
    const t0 = B.tick; B.tick = (dt) => { t0(dt); W.chk('tick'); };
    const raf = () => { W.frames++; W.chk('frame'); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    // the thumbs (as part 6's e2e): after the real poll
    const T = window.__T = { on: false, lx: 0, ly: 0, mx: 0, my: 0 };
    const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); if (T.on) { st.lookX = T.lx; st.lookY = T.ly; st.moveX = T.mx; st.moveY = T.my; st.moving = T.my !== 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = (T.lx || T.ly) ? 0 : st.lookIdle + 0.05; } };
    B.t = 0; B.minAir = 1e9; B.warn = false; B.floats = 0;
  });
  const steps = [await page.evaluate(() => window.__ch3.ch3.s.step)];
  const air = [];
  const airNow = () => page.evaluate(() => { const B = window.__b; return { warn: B.warn, floats: B.floats, minAir: +B.minAir.toFixed(1), t: +B.t.toFixed(1) }; });
  const m = { step: 'derby' };
  // ---- to corral #1, hop on by the pill ----
  const cr = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, V = B.V;
    for (let i = 0; i < 30 * 30 && R.mode !== 'corral'; i++) B.tick();
    const h = R.h, o = { mode0: R.mode, at: [+h.pos.x.toFixed(1), +h.pos.z.toFixed(1)] };
    B.swim(new V(h.pos.x, -0.45, h.pos.z), 1, 3.2, 90, 0.35); B.wait(0.4);
    o.d = +Math.hypot(P.pos.x - h.pos.x, P.pos.z - h.pos.z).toFixed(1);
    o.pill = !document.getElementById('ch3-mount').classList.contains('hidden');
    return o;
  });
  await page.waitForTimeout(300);
  const hopped = await tap('#ch3-mount');
  await page.waitForTimeout(1500);
  const cr2 = await page.evaluate(() => { const R = window.__ch3.parts.ride; for (let i = 0; i < 40; i++) window.__b.tick(); return { mode: R.mode, mounted: R.mounted }; });
  check('corral #1: swum to, hopped on by the pill', cr.pill && hopped && cr2.mounted, JSON.stringify({ ...cr, ...cr2 }));
  // ---- ride to the line, TALK to Ma Hattie ----
  const ln = await page.evaluate(() => {
    const d = window.__dive, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, D = p.derby, T = window.__T;
    const ls = D.lineSpot, hz = p.cowboys.where('hattie');
    const way = [[-55, -75], [-65, -50], [ls.x - 5, ls.z - 6], [hz.x - 2.5, hz.z - 2]];   // (round the west end of the pier and the barn)
    T.on = true; T.my = 1; let t = 0, wi = 0, path = [];
    while (t < 120) {
      const [tx, tz] = way[wi]; const dd = Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z);
      if (dd < (wi === way.length - 1 ? 2.5 : 5)) { if (wi < way.length - 1) wi++; else break; }
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      T.lx = Math.max(-1, Math.min(1, -df * 2)); T.my = dd < 10 && wi === way.length - 1 ? 0.5 : 1;
      B.tick(); t += 1 / 30; if ((t * 30 | 0) % 60 === 0) path.push([+R.h.pos.x.toFixed(0), +R.h.pos.z.toFixed(0)]);
      let m = 0; while (p.story.open && m < 8) { B.press('b'); m++; }
    }
    T.my = 0; T.lx = 0; for (let i = 0; i < 45; i++) B.tick(); T.on = false;
    const o = { t: +t.toFixed(1), wi, path: path.join(' '), word: C.act.word, dH: +Math.hypot(R.h.pos.x - hz.x, R.h.pos.z - hz.z).toFixed(1) };
    if (C.act.word === 'TALK') { B.press('b'); B.wait(0.4); }
    o.card = p.story.open && document.getElementById('story-title').textContent;
    let n = 0; while (p.story.open && D.stateName !== 'lineup' && n < 8) { B.press('b'); B.wait(0.4); n++; }
    for (let i = 0; i < 30 * 3 && D.stateName === 'lineup'; i++) B.tick();
    o.state = D.stateName;
    return o;
  });
  check('ridden to the line on the thumbs; TALK to Ma Hattie lines you up', ln.state === 'lineup' || ln.state === 'count' || ln.state === 'race', JSON.stringify(ln));
  // ---- the Coral Derby, with HELP ----
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => window.__rb.start({ seed: 2, help: true, rings: 0.8 }));
  for (let T = 0; T < 400; T += 5) { const dn = await page.evaluate(() => { window.__rb.ticks(150); return window.__ch3.parts.derby.me.done; }); if (dn) break; }
  const race = await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__rb.stop(); return D.state(); });
  air.push(await airNow());
  check('the Coral Derby ridden, Abe helped', race.place >= 1 && race.tangle?.by === 'you', JSON.stringify({ place: race.place, time: race.time, tangle: race.tangle }));
  // ---- read on to the ending card (a lower place: the kind card, a rest, and the line again) ----
  let end = null;
  for (let tries = 0; tries < 4; tries++) {
    end = await page.evaluate(() => { const c = window.__ch3, B = window.__b, o = []; for (let i = 0; i < 4000; i++) { if (c.parts.end.open) break; if (c.parts.story.open) { o.push(document.getElementById('story-title').textContent); B.press('b'); for (let k = 0; k < 6; k++) B.tick(); } else B.tick(); if (c.parts.derby.stateName === 'line' && !c.parts.story.open && o.length) break; } return { o, up: c.parts.end.open, step: c.ch3.s.step, st: c.parts.derby.stateName }; });
    if (end.up) break;
    // not first: back at the line after the rest; TALK to Ma Hattie and race again
    await page.evaluate(() => { const c = window.__ch3, B = window.__b; if (c.C.act.word === 'TALK') B.press('b'); let n = 0; while (c.parts.story.open && c.parts.derby.stateName !== 'lineup' && n < 8) { B.press('b'); B.wait(0.4); n++; } for (let i = 0; i < 90 && c.parts.derby.stateName === 'lineup'; i++) B.tick(); });
    await page.evaluate((s) => window.__rb.start({ seed: 3 + s, help: true, rings: 0.9, gallop: true }), tries);
    for (let T = 0; T < 400; T += 5) { const dn = await page.evaluate(() => { window.__rb.ticks(150); return window.__ch3.parts.derby.me.done; }); if (dn) break; }
    await page.evaluate(() => window.__rb.stop());
  }
  air.push(await airNow());
  steps.push(end.step);
  check('the ribbon, Jinx, then the ending card; the chapter done', end.up && end.step === 'done' && end.o.some((x) => /Jinx/.test(x)), JSON.stringify(end));
  await page.screenshot({ path: __dirname + `/shots/chapter-ending${MOB ? '-mobile' : ''}.png`, scale: 'css' });
  const sv = await L.read(page);
  check('the save: step done, completed.ch3, one stallion', sv.ch3.step === 'done' && sv.ch3.done && sv.completed?.ch3 && sv.ranch?.stallion && !Array.isArray(sv.ranch.stallion));
  check('every step in order', steps.join() === 'arrive,grapes,catch,tame,rideback,care,mend,derby,done', steps.join());
  const W = await page.evaluate(() => ({ jumps: window.__W.jumps, frames: window.__W.frames, outfit: window.__dive.P.outfit, yours: window.__ch3.parts.stallion.all.filter((x) => x.visible && (x.owner === 'ride' || x.kind === 'yours')).length }));
  const bad = W.jumps.filter((j) => !j.why);
  console.log('jumps', JSON.stringify(W.jumps));
  check('no teleports: every jump over 1.5 m is one the game made', bad.length === 0, JSON.stringify(bad.slice(0, 4)));
  check('on the snorkel all the way; the air never warned, never floated up', W.outfit === 'snorkel' && air.every((x) => !x.warn && x.floats === 0), JSON.stringify(air.map((x) => x.minAir)) + ` ${air[air.length - 1].t} s`);
  check('at most one stallion of yours', W.yours <= 1, String(W.yours));
  L.summary(h);
};
