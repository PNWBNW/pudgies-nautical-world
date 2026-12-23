// verify2 (part 10, adversarial): one page, a real player's path, thumbs and taps only.
//  1. A pure chapter-2-complete save on the reef's title: tap the Waterville card, the snorkel, Dive in; the whole Blubber
//     Bay opening tapped through on the screen (16 panels, the trade at panel 13); the whole chapter played by the
//     input-only bot to the ending card (words checked against docs/CHAPTER3.md, read live), Keep exploring tapped.
//  2. After the chapter: ride to the derby board, tap its mark, tap Reef Cup, ride to Ma Hattie, TALK, race (3 laps); then
//     through Ma Hattie's card, the Tidal Crown (night, lanterns, Jinx turns back first); the third race refused.
//  3. Reload, Replay chapter three by two taps on the title: what goes and what stays, byte for byte; the full opening
//     tapped through again (Skip offered, compass back until panel 13); the whole chapter played again to the ending card.
// Watched on every tick and every real frame: jumps > 1.5 m, the HUD's low-air warning, your stallions, the derby board.
// START=done skips part 1 (development only: seeds a finished save).
const L = require('../lib.js');
const fs = require('fs');
const { playStory } = require('./story.js');
const MOB = process.argv.includes('--mobile');
const SEED = +(process.env.SEED || 5);
const DIR = __dirname + '/shots/';
const DOC = fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8');
const docEnding = (() => { const i = DOC.indexOf("Chapter 3's ending card"); const m = DOC.slice(i).match(/\n> (.+)\n/); return m[1].trim(); })();
const docTired = (() => { const m = DOC.match(/won't start a tired one \("([^"]+)"\)/); return m && m[1]; })();
module.exports = async (page, h) => {
  const { check } = L;
  const shot = (n) => page.screenshot({ path: DIR + n + (MOB ? '-m' : '') + '.png' });
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const tap = async (sel) => { const b = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel); if (!b) return false; if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); return true; };
  const tapXY = async (x, y) => { if (MOB) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
  const save0 = L.ch2Done({ score: 4321, shells: 23, bait: 2, counts: { pipkin: 4, sergeant: 2 }, records: { pipkin: 30, sergeant: 120 }, firstDepth: { pipkin: 3, sergeant: 2 }, seen: { pipkin: true, sergeant: true } });
  const START = process.env.START || 'fresh';
  // ---------- the watcher (installed after every page load) ----------
  const install = () => page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, D = p.derby, tm = p.tame, st = d.input.state;
    const W = window.__W = { jumps: [], last: P.pos.clone(), mounted: R.mounted, mode: R.mode, tame: tm.state, derby: D.stateName, frames: 0, ticks: 0, low: 0, lowAt: [], maxYours: 0, yoursAt: null, boardEarly: 0, firstBack: null, detours: [], laps: new Set(), nightMax: 0, lanternOn: 0 };
    const yours = () => p.stallion.all.filter((x) => x.visible && (x.owner === 'ride' || x.kind === 'yours')).length;
    W.chk = (src) => {
      const dd = P.pos.distanceTo(W.last);
      const tg = D.state().tangle?.phase;
      if (dd > 1.5) {
        // a jump is the game's own only if it happened on a hop on/off, the tame, a ride mode change (the stall walk), the
        // lining-up fade (state lineup before or after), or the far HELP fade
        const why = W.mounted !== R.mounted ? 'hop' : W.tame !== tm.state ? 'tame' : W.mode !== R.mode ? 'ride-' + R.mode : (W.derby === 'lineup' || D.stateName === 'lineup') ? 'lineup' : (tg === 'helping' || tg === 'free') ? 'help' : null;
        W.jumps.push({ src, d: +dd.toFixed(2), why, step: c.ch3.s.step, mode: R.mode, derby: D.stateName, at: [+P.pos.x.toFixed(1), +P.pos.y.toFixed(1), +P.pos.z.toFixed(1)] });
      }
      W.last.copy(P.pos); W.mounted = R.mounted; W.mode = R.mode; W.tame = tm.state; W.derby = D.stateName;
      const y = yours(); if (y > W.maxYours) { W.maxYours = y; W.yoursAt = c.ch3.s.step; }
      if (document.getElementById('air').classList.contains('low')) { W.low++; if (W.lowAt.length < 5) W.lowAt.push({ step: c.ch3.s.step, y: +P.pos.y.toFixed(2), air: +P.air.toFixed(1) }); }
      if (D.boardMesh?.visible && c.ch3.s.step !== 'done') W.boardEarly++;
      if (D.racing) {
        const s = D.state();
        for (const r of s.riders) if ((r.mode === 'detour' || r.mode === 'freeing') && !W.detours.includes(r.id)) W.detours.push(r.id);
        if (s.tangle.phase !== 'none' && W.firstBack === null) W.firstBack = { phase: s.tangle.phase, detour: s.riders.filter((r) => r.mode === 'detour' || r.mode === 'freeing').map((r) => r.id) };
        const lt = document.getElementById('ch3-lap')?.textContent; if (lt) W.laps.add(lt);
      }
      W.nightMax = Math.max(W.nightMax, D.nightK || 0); if (D.lanternCore?.visible) W.lanternOn++;
    };
    if (!B.__w) { const t0 = B.tick; B.tick = (dt) => { t0(dt); W.ticks++; window.__W.chk('tick'); }; B.__w = true; }
    const raf = () => { W.frames++; W.chk('frame'); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    const T = window.__T = { on: false, lx: 0, ly: 0, mx: 0, my: 0 };
    const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); if (T.on) { st.lookX = T.lx; st.lookY = T.ly; st.moveX = T.mx; st.moveY = T.my; st.moving = T.my !== 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = (T.lx || T.ly) ? 0 : st.lookIdle + 0.05; } };
    B.t = 0; B.minAir = 1e9; B.warn = false; B.floats = 0;
    // ride (or swim) to waypoints on the thumbs
    window.__go = (way, maxT = 120, endR = 2.5) => {
      const R = p.ride, T = window.__T; let t = 0, wi = 0;
      if (!R.mounted) { for (const [x, z] of way) B.swim(new B.V(x, -0.45, z), 1, wi++ === way.length - 1 ? endR : 4, maxT / way.length, 0.35); return { t: -1, swum: true, at: [+P.pos.x.toFixed(1), +P.pos.z.toFixed(1)] }; }
      T.on = true; T.my = 1;
      while (t < maxT) {
        const [tx, tz] = way[wi]; const dd = Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z);
        if (dd < (wi === way.length - 1 ? endR : 5)) { if (wi < way.length - 1) wi++; else break; }
        const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
        T.lx = Math.max(-1, Math.min(1, -df * 2)); T.my = dd < 10 && wi === way.length - 1 ? 0.5 : 1;
        B.tick(); t += 1 / 30;
        let m = 0; while (p.story.open && p.story.kind !== 'board' && !document.getElementById('ch3-tier-pick') && m < 8) { B.press('b'); m++; }
      }
      T.my = 0; T.lx = 0; for (let i = 0; i < 45; i++) B.tick(); T.on = false;
      return { t: +t.toFixed(1), wi, at: [+R.h.pos.x.toFixed(1), +R.h.pos.z.toFixed(1)] };
    };
  });
  const W = () => page.evaluate(() => { const w = window.__W; return { jumps: w.jumps, frames: w.frames, ticks: w.ticks, low: w.low, lowAt: w.lowAt, maxYours: w.maxYours, yoursAt: w.yoursAt, boardEarly: w.boardEarly, firstBack: w.firstBack, detours: w.detours, laps: [...w.laps], nightMax: w.nightMax, lanternOn: w.lanternOn }; });
  const watchOK = async (tag) => {
    const w = await W();
    const bad = w.jumps.filter((j) => !j.why);
    console.log(tag + ' jumps', JSON.stringify(w.jumps));
    check(tag + 'no teleports (every jump > 1.5 m is the game\'s own)', bad.length === 0, JSON.stringify(bad.slice(0, 4)));
    check(tag + 'the HUD never showed the low-air warning (every tick and frame)', w.low === 0, JSON.stringify(w.lowAt) + ` frames ${w.frames} ticks ${w.ticks}`);
    check(tag + 'never more than one stallion of yours', w.maxYours <= 1, `${w.maxYours} at ${w.yoursAt}`);
    check(tag + 'the derby board never showed before the chapter was done', w.boardEarly === 0, String(w.boardEarly));
    return w;
  };
  const folk = (tag) => page.evaluate(async (tag) => {
    const { floorY } = await import('/js/world.js');
    const c = window.__ch3, cb = c.parts.cowboys, d = window.__dive, out = [];
    for (const [id, f] of Object.entries(cb.folk)) {
      if (!f.on || !f.mesh.visible) continue;
      const fy = floorY(f.pos.x, f.pos.z), wy = d.world.surfaceAt(f.pos) ?? 0;
      out.push({ id, pose: f.pose, kind: f.kind, sit: f.sit, y: +f.pos.y.toFixed(2), water: +(wy - fy).toFixed(2), feetGap: +(f.pos.y - f.h * 0.5 - fy).toFixed(2), belowTop: +(wy - f.pos.y).toFixed(2) });
    }
    return out;
  }, tag);
  const folkOK = (tag, list) => {
    // nobody you can talk to stands: treaders tread at the top with water under their feet; riders sit (on a stallion)
    const bad = list.filter((f) => f.pose === 'stand' || (f.kind === 'tread' && (f.belowTop > 1.4 || f.feetGap < 0.6)));
    check(tag + 'every penguin in view swims, treads at the top or rides; none stands on the floor', bad.length === 0, JSON.stringify(bad.length ? bad : list.map((f) => `${f.id}:${f.pose} gap ${f.feetGap}`)));
  };
  const readSave = () => L.read(page);
  const satchel = () => page.evaluate(async () => (await import('/js/satchel.js')).compassTraded());
  // the opening, tapped through on the screen; returns panels seen, the panel the trade happened at, skip offered
  async function opening(expectSkip) {
    await L.waitStills(page);
    const seen = new Set(); let tradedAt = -1, skip = null, tradedBefore = await satchel();
    for (let i = 0; i < 300; i++) {
      const st = await page.evaluate(async () => { const s = window.__dive.stills(); const b = [...document.querySelectorAll('#stills button')].find((b) => /skip/i.test(b.textContent + b.className + (b.getAttribute('aria-label') || ''))); return { p: !!(s && s.playing), i: s ? s.index : -1, tr: (await import('/js/satchel.js')).compassTraded(), skip: !!b && !b.hidden && getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().width > 0 }; });
      if (!st.p) break;
      if (skip === null && st.i >= 1) skip = st.skip;
      seen.add(st.i);
      if (st.tr && tradedAt < 0) tradedAt = st.i;
      const vp = page.viewportSize(); await tapXY(vp.width * 0.5, vp.height * 0.55); await page.waitForTimeout(300);
    }
    await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 30000 });
    await page.waitForTimeout(400);
    return { n: seen.size, tradedAt, skip, tradedBefore };
  }
  const air = [];
  const airNow = () => page.evaluate(() => { const B = window.__b; return { warn: B.warn, floats: B.floats, minAir: +B.minAir.toFixed(1), t: +B.t.toFixed(1) }; });

  // ================= 1. the chapter from a chapter-2-complete save =================
  if (START === 'fresh') {
    check('(seed) a pure chapter-2-complete save', !save0.ch3 && !save0.ranch && !save0.look && !save0.relics.hat && !save0.relics.saddle && !save0.relics.bridle && save0.completed.ch2);
    await L.goto(page, h, save0, 'reef');
    const card = await page.evaluate(() => { const c = document.querySelector('[data-map=waterville]'); return { locked: c.classList.contains('locked'), text: c.textContent.replace(/\s+/g, ' ').trim() }; });
    check('the reef title offers Waterville (unlocked)', !card.locked, JSON.stringify(card));
    await Promise.all([page.waitForNavigation({ timeout: 90000 }), tap('[data-map=waterville]')]);
    await L.ready(page); await page.waitForTimeout(500);
    check('on Waterville', (await page.evaluate(() => window.__dive.mapId)) === 'waterville');
    await tap('.outfit-card[data-outfit="snorkel"]');
    await tap('#start');
    const op = await opening(false);
    check('first opening: all 16 panels seen, the compass traded at panel 13 (index 12), no Skip the first time', op.n === 16 && op.tradedAt === 12 && op.skip === false && op.tradedBefore === false, JSON.stringify(op));
    let s = await readSave();
    check('the trade granted hat, saddle and bridle; compass greyed; seenOpening', s.relics.hat && s.relics.saddle && s.relics.bridle && s.ch3?.traded && s.ch3?.seenOpening && s.ch3?.step === 'arrive', JSON.stringify({ relics: s.relics, ch3: s.ch3 && { step: s.ch3.step, traded: s.ch3.traded } }));
    await page.evaluate(() => { window.__dive.input.state.enabled = true; });
    await L.setup(page); await install();
    check('in the water on the snorkel', (await page.evaluate(() => window.__dive.P.outfit)) === 'snorkel');
    const ctx = { check, tap, SEED, steps: [await page.evaluate(() => window.__ch3.ch3.s.step)], air, airNow, tag: '[1] ' };
    folkOK('[1 arrive] ', await folk());
    const { end } = await playStory(page, ctx);
    check('[1] all nine steps in order', ctx.steps.join() === 'arrive,grapes,catch,tame,rideback,care,mend,derby,done', ctx.steps.join() + ` (lost races: ${ctx.lost || 0})`);
    check('[1] the ending card is up after Jinx', end.up && end.o.some((x) => /Jinx/.test(x)), JSON.stringify(end));
  } else {
    const s = L.seedDone({ talked: [...L.TALKED10] }); Object.assign(s, { score: 4321, shells: 23, bait: 2 }); s.look = { hat: true }; s.outfit = 'snorkel';
    await L.gotoWV(page, h, s); await L.dive(page, 'snorkel'); await L.setup(page); await install();
    await page.evaluate(() => { const R = window.__ch3.parts.ride; R.place('near'); R.mount(null, { seated: true }); for (let i = 0; i < 60; i++) window.__b.tick(); });   // (dev only)
  }
  // ---------- the ending card ----------
  const ec = await page.evaluate(() => { const e = document.getElementById('ch3-ending'); return { up: !e.classList.contains('hidden'), kicker: e.querySelector('.kicker').textContent, title: e.querySelector('h2').textContent, quote: e.querySelector('.quote').textContent, lede: e.querySelector('.lede').textContent, stats: e.querySelector('.ce-stats').textContent, focus: document.activeElement === e.querySelector('.go'), paused: window.__dive.G.paused, btn: e.querySelector('.go').textContent }; });
  check('ending card: the lede is the doc\'s paragraph word for word', ec.lede === docEnding, `\n  card: ${ec.lede}\n  doc:  ${docEnding}`);
  check('ending card: says chapter three is complete, ends "That\'s chapter four.", play paused, button focused', /Chapter three complete/.test(ec.title) && /That's chapter four\.$/.test(ec.lede) && ec.paused && ec.focus && ec.btn === 'Keep exploring', JSON.stringify({ ...ec, lede: undefined }));
  console.log('ENDING', JSON.stringify(ec));
  await shot('ending');
  if (ec.up) {
    const g0 = await page.evaluate(() => window.__dive.G.time);
    await page.waitForTimeout(700);
    check('play stays paused under the card', (await page.evaluate(() => window.__dive.G.time)) - g0 < 0.05);
    await tap('#ch3-ending .go'); await page.waitForTimeout(500);
  }
  let s1 = await readSave();
  check('the chapter marked done: step done, ch3.done, completed.ch3, derbyWon, the ribbon', s1.ch3.step === 'done' && s1.ch3.done && s1.completed?.ch3 === true && s1.ch3.derbyWon && s1.relics.ribbon === true, JSON.stringify({ step: s1.ch3.step, c: s1.completed }));
  check('the ending card read is remembered; the board tip shown', s1.ch3.talked.includes('ending') && s1.ch3.talked.includes('tip-board'), s1.ch3.talked.join());
  check('the save holds one stallion (an object)', s1.ranch?.stallion && typeof s1.ranch.stallion === 'object' && !Array.isArray(s1.ranch.stallion) && !!s1.ranch.stallion.name, JSON.stringify(s1.ranch?.stallion));
  folkOK('[done] ', await folk());

  // ================= 2. the harder derbies =================
  const board = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { b: D.board, vis: D.boardMesh?.visible, ls: D.lineSpot, mounted: window.__ch3.parts.ride.mounted, P: [window.__dive.P.pos.x, window.__dive.P.pos.z] }; });
  check('the derby board stands at the pier after the chapter', board.vis === true && !!board.b, JSON.stringify(board));
  let go = await page.evaluate((b) => window.__go([[b.b.x - 3, b.b.z + 16], [b.b.x, b.b.z + 6.3]], 90, 1.2), board);   // (up to the board from the open water north of it: the Wet Barn is under the pier there)
  await page.evaluate(() => { for (let i = 0; i < 20; i++) window.__b.tick(); });
  const markSel = '#ch3-marks .ch3-mark[aria-label="Read the derby board"]:not(.hidden)';
  const markOn = await page.evaluate((s) => !!document.querySelector(s), markSel);
  check('the board\'s mark shows when you are by it', markOn, JSON.stringify(go));
  await shot('board-by');
  await tap(markSel); await page.waitForTimeout(400);
  const bc = await page.evaluate(() => ({ title: document.getElementById('story-title').textContent, btns: [...document.querySelectorAll('#ch3-tier-pick button')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()), text: document.getElementById('story-text').textContent }));
  check('the board card: Coral Derby (2 laps, its best), Reef Cup and Tidal Crown (3 laps, not ridden yet)', bc.btns.length === 3 && /Coral Derby.*2 laps.*Best: \d/.test(bc.btns[0]) && /Reef Cup.*3 laps.*Not ridden yet/.test(bc.btns[1]) && /Tidal Crown.*3 laps.*Not ridden yet/.test(bc.btns[2]), JSON.stringify(bc));
  await shot('board-card');
  await tap('#ch3-tier-pick button[data-tier="reef"]'); await page.waitForTimeout(400);
  const rp = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { tier: D.tierNow, laps: D.state().laps, len: D.raceLen, LEN: D.LEN, gate: D.kelpGateMesh.visible, f2: D.float2Mesh.visible, st: D.stateName, open: window.__ch3.parts.story.open, toast: document.getElementById('toasts')?.textContent || '' }; });
  check('Reef Cup picked by a tap: 3 laps, the second course open (its stalks away, floats out), card closed', rp.tier === 'reef' && rp.laps === 3 && Math.abs(rp.len - 3 * rp.LEN) < 1 && !rp.gate && rp.f2 && rp.st === 'line' && !rp.open, JSON.stringify(rp));
  // to Ma Hattie at the line, TALK
  const talkLog = [];
  async function toHattieTalk(via = null) {
    const r = await page.evaluate((via) => {
      const c = window.__ch3, p = c.parts, B = window.__b, hz = p.cowboys.where('hattie'), P = window.__dive.P;
      const o = window.__go([...(via || [[(P.pos.x + hz.x) / 2 - 3, (P.pos.z + hz.z) / 2]]), [hz.x - 2.5, hz.z - 2]], 90, 2.5);
      o.word = c.C.act.word; o.best = c.C.act.best?.id || null; o.dH = +Math.hypot(P.pos.x - hz.x, P.pos.z - hz.z).toFixed(1);
      return o;
    }, via);
    // a player taps the mark over Ma Hattie (the TALK word may belong to a nearer rider on the grid: recorded)
    const mk = '#ch3-marks .ch3-mark[aria-label^="Talk to Ma Hattie"]:not(.hidden)';
    r.mark = await page.evaluate((s) => !!document.querySelector(s), mk);
    if (r.mark) await tap(mk); else if (r.word === 'TALK') await page.evaluate(() => window.__b.press('b'));
    await page.waitForTimeout(300);
    Object.assign(r, await page.evaluate(() => { const p = window.__ch3.parts; return { card: p.story.open && document.getElementById('story-title').textContent, text: p.story.open && document.getElementById('story-text').textContent, state: p.derby.stateName }; }));
    talkLog.push({ best: r.best, dH: r.dH, mark: r.mark });
    return r;
  }
  const ht = await toHattieTalk();
  check('ridden to Ma Hattie at the line; talking to her lines you up for the Reef Cup', ht.state === 'lineup' || ht.state === 'count', JSON.stringify(ht));
  const hat = (await folk()).find((f) => f.id === 'hattie');
  check('Ma Hattie at the line treads water at the top, deep water under her', hat && hat.pose !== 'stand' && hat.kind === 'tread' && hat.water >= 2.5 && hat.feetGap >= 1.2 && hat.belowTop < 1.2, JSON.stringify(hat));
  async function raceIt(o) {
    await page.evaluate(L.rbInPage);
    const e0 = await page.evaluate(() => window.__ch3.parts.ride.energy);
    await page.evaluate(() => { for (let i = 0; i < 120 && window.__ch3.parts.derby.stateName === 'lineup'; i++) window.__b.tick(); const w = window.__W; w.firstBack = null; w.detours = []; w.laps = new Set(); w.nightMax = 0; w.lanternOn = 0; });
    await page.evaluate((o) => window.__rb.start(o), o);
    let shotDone = false;
    for (let T = 0; T < 500; T += 5) {
      const s = await page.evaluate(() => { const D = window.__ch3.parts.derby, c = window.__ch3; const ev = [], P = window.__dive.P; for (let i = 0; i < 150; i++) { const o0 = c.parts.story.open; window.__rb.ticks(1); if (c.parts.story.open !== o0) { if (c.parts.story.open) window.__op = { x: P.pos.x, z: P.pos.z, t: window.__b.t }; ev.push((c.parts.story.open ? 'open:' : 'close:') + document.getElementById('story-title').textContent + '@' + D.stateName + '/' + D.state().after + (c.parts.story.open || !window.__op ? '' : ` moved ${Math.hypot(P.pos.x - window.__op.x, P.pos.z - window.__op.z).toFixed(1)} m in ${(window.__b.t - window.__op.t).toFixed(2)} s, speed ${window.__ch3.parts.ride.speed?.toFixed?.(1)}`)); } } if (ev.length) console.log('CARDEV', ev.join(' ')); return { done: D.me.done, prog: D.me.prog, night: D.nightK, ev }; });
      if (s.ev.length) console.log('CARDEV ' + s.ev.join(' '));
      if (o.shot && !shotDone && s.prog > 250) { await page.waitForTimeout(250); await shot(o.shot); shotDone = true; }
      if (s.done) break;
    }
    const st = await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__rb.stop(); return D.state(); });
    console.log('AFTER-DONE', JSON.stringify(await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; return { st: D.stateName, after: D.state().after, open: c.parts.story.open, kind: c.parts.story.kind, title: document.getElementById('story-title').textContent, hidden: document.getElementById('story').classList.contains('hidden'), e: c.parts.ride.energy, raceT: D.state().raceT }; })));
    const w = await W();
    const cards = await page.evaluate(() => { const c = window.__ch3, B = window.__b, o = []; for (let i = 0; i < 900; i++) { if (c.parts.story.open) { o.push({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent }); if (o.length === 1) break; } B.tick(); } return o; });
    if (o.resultShot) await shot(o.resultShot);
    await page.evaluate(() => { const c = window.__ch3, B = window.__b; let n = 0; while (c.parts.story.open && n < 8) { B.press('b'); B.wait(0.3); n++; } for (let i = 0; i < 60; i++) B.tick(); });
    const e1 = await page.evaluate(() => window.__ch3.parts.ride.energy);
    return { st, w, cards, e0, e1 };
  }
  const reef = await raceIt({ seed: 11, help: false, rings: 0.9, gallop: true });
  console.log('REEF', JSON.stringify({ place: reef.st.place, time: reef.st.time, tangle: reef.st.tangle, fb: reef.w.firstBack, det: reef.w.detours, laps: reef.w.laps, cards: reef.cards, e: [reef.e0, reef.e1] }));
  check('Reef Cup: three laps ridden ("Lap 3/3" shown), a place and a time', reef.st.done && reef.st.time > 0 && reef.w.laps.includes('Lap 3/3') && !reef.w.laps.some((x) => /\/2/.test(x)), JSON.stringify(reef.w.laps));
  check('Reef Cup: Jinx turns back first for Abe (Sunny never does)', reef.w.detours[0] === 'jinx' && !reef.w.detours.includes('sunny') && reef.st.tangle.by === 'jinx', JSON.stringify({ det: reef.w.detours, fb: reef.w.firstBack, by: reef.st.tangle.by }));
  check('Reef Cup: the result card (its name, the place, the time, the best)', reef.cards[0]?.title === 'Reef Cup' && /across the arch/.test(reef.cards[0].text) && /Time \d:\d\d\.\d/.test(reef.cards[0].text) && /Best: /.test(reef.cards[0].text), JSON.stringify(reef.cards));
  check('Reef Cup: about 0.35 energy (+ any riding after the line), the stallion checked rested first', reef.e0 - reef.e1 >= 0.34 && reef.e0 - reef.e1 < 0.4 && reef.e0 >= 0.4, `${reef.e0} -> ${reef.e1}`);
  check('Reef Cup: no night', reef.w.nightMax === 0 && reef.w.lanternOn === 0);
  s1 = await readSave();
  check('Reef Cup best and tier saved', s1.ranch.best.reef?.place === reef.st.place && Math.abs(s1.ranch.best.reef.time - reef.st.time) < 0.01 && s1.ranch.tiers.includes('reef') && s1.ranch.best.coral, JSON.stringify(s1.ranch));
  // straight after the story's derby and the Reef Cup (two in a row): Ma Hattie won't start the Crown on a tired stallion
  const tr0 = await toHattieTalk();
  const hbtns0 = await page.evaluate(() => [...document.querySelectorAll('#ch3-tier-pick button')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()));
  check('after the chapter, TALK to Ma Hattie gives the derbies (the Reef Cup shows its best now)', tr0.card === 'Ma Hattie Marlow' && hbtns0.length === 3 && /Reef Cup.*Best: \d/.test(hbtns0[1]), JSON.stringify({ tr0, hbtns0 }));
  await tap('#ch3-tier-pick button[data-tier="crown"]'); await page.waitForTimeout(300);
  const tired = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, text: document.getElementById('story-text').textContent, st: window.__ch3.parts.derby.stateName, e: window.__ch3.parts.ride.energy }));
  check('two races in a row, then the Crown picked: Ma Hattie won\'t start a tired stallion (the doc\'s words)', tired.open && tired.text.includes(docTired) && tired.st === 'line' && tired.e < 0.4, JSON.stringify({ tr0: tr0.card, tired, docTired }));
  await shot('tired');
  await page.evaluate(() => { const c = window.__ch3, B = window.__b; let n = 0; while (c.parts.story.open && n < 8) { B.press('b'); B.wait(0.3); n++; } });
  // a rest: walk it to the Wet Barn, hop off, its stall, FEED, BRUSH, BEDDING; it waits at the door; hop on again
  const rest1 = await page.evaluate(() => { const c = window.__ch3, wb = c.C.L.wetBarn; const o = window.__go([[-62, -40], [wb.door.x - 4, wb.door.z]], 150, 2.5); o.e = c.parts.ride.energy; o.mounted = c.parts.ride.mounted; return o; });
  if (rest1.mounted) { await tap('#ch3-mount'); await page.waitForTimeout(1200); }
  const rest2 = await page.evaluate(() => {
    const B = window.__b, c = window.__ch3, R = c.parts.ride, p = c.parts, wb = c.C.L.wetBarn, V = B.V, C = c.C, st = window.__dive.input.state, P = window.__dive.P;
    const o = { mounted: R.mounted, e0: +R.energy.toFixed(3) };
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1, 20, 0.4); B.swim(new V(wb.door.x + 3, -4, wb.door.z), 0.8, 1, 20, 0.4);
    for (let i = 0; i < 30 * 20 && R.mode !== 'stall'; i++) B.tick();
    o.stall = R.mode;
    B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(0.4);
    o.words = [C.act.word]; B.press('b'); B.wait(3.3); o.words.push(C.act.word);
    st.b.pressed = true; st.b.down = true; B.tick(); let k = 0; while (!p.care.done.brush && k < 150) { st.b.down = true; B.tick(); k++; } st.b.down = false; st.b.released = true; B.tick();
    o.words.push(C.act.word); B.press('b'); B.wait(0.6);
    let n = 0; while (p.story.open && n < 8) { B.press('b'); B.wait(0.4); n++; }
    o.e1 = +R.energy.toFixed(3);
    for (let i = 0; i < 30 * 20 && R.mode !== 'near' && R.mode !== 'wait'; i++) B.tick();
    o.out = R.mode;
    B.swim(new V(wb.door.x + 2, -3.6, wb.door.z), 0.8, 1, 20, 0.4); B.swim(new V(wb.door.x - 3, -3.2, wb.door.z), 0.8, 1, 20, 0.4); B.swim(new V(wb.door.x - 5, -0.5, wb.door.z), 0.8, 1, 20, 0.4);
    const hh = R.h; B.swim(new V(hh.pos.x, -0.45, hh.pos.z), 1, 3.0, 30, 0.35); B.wait(0.4);
    o.pill = !document.getElementById('ch3-mount').classList.contains('hidden'); o.air = +P.air.toFixed(1);
    return o;
  });
  await tap('#ch3-mount'); await page.waitForTimeout(1200);
  const rest3 = await page.evaluate(() => { const R = window.__ch3.parts.ride; for (let i = 0; i < 40; i++) window.__b.tick(); return { mounted: R.mounted, e: +R.energy.toFixed(3) }; });
  check('a rest in the Wet Barn (its stall, FEED, BRUSH, BEDDING) brings it back, and it waits at the door to be ridden', rest2.stall === 'stall' && rest2.words.join() === 'FEED,BRUSH,BEDDING' && rest2.e1 >= rest2.e0 + 0.7 && rest3.mounted, JSON.stringify({ rest1, rest2, rest3 }));
  // the Tidal Crown, picked on Ma Hattie's card
  const hc = await toHattieTalk([[-64, -50], [-60, -36]]);   // (out of the barn door, round the pier's west end)
  check('rested, back to Ma Hattie: the Crown still picked, she checks the stallion and lines you up', hc.word === 'TALK' && (hc.state === 'lineup' || hc.state === 'count'), JSON.stringify(hc));
  const cs = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { st: D.stateName, tier: D.tierNow, laps: D.state().laps, gate: D.kelpGateMesh.visible, f2: D.float2Mesh.visible }; });
  check('Tidal Crown (picked on her card): lined up, 3 laps, north kelp shut', (cs.st === 'lineup' || cs.st === 'count') && cs.tier === 'crown' && cs.laps === 3 && cs.gate && !cs.f2, JSON.stringify(cs));
  const crown = await raceIt({ seed: 12, help: false, rings: 0.9, gallop: true, shot: 'crown-night', resultShot: 'crown-result' });
  console.log('CROWN', JSON.stringify({ place: crown.st.place, time: crown.st.time, tangle: crown.st.tangle, fb: crown.w.firstBack, det: crown.w.detours, laps: crown.w.laps, cards: crown.cards, e: [crown.e0, crown.e1], night: crown.w.nightMax, lan: crown.w.lanternOn }));
  check('Tidal Crown: night (k 1) and lantern buoys lit, 3 laps', crown.w.nightMax === 1 && crown.w.lanternOn > 100 && crown.w.laps.includes('Lap 3/3'), JSON.stringify({ n: crown.w.nightMax, l: crown.w.lanternOn, laps: crown.w.laps }));
  check('Tidal Crown: Jinx turns back first', crown.w.detours[0] === 'jinx' && !crown.w.detours.includes('sunny'), JSON.stringify(crown.w.detours));
  check('Tidal Crown: about 0.35 energy', crown.e0 - crown.e1 >= 0.34 && crown.e0 - crown.e1 < 0.4, `${crown.e0} -> ${crown.e1}`);
  await page.evaluate(() => { for (let i = 0; i < 30 * 5; i++) window.__b.tick(); });
  const day = await page.evaluate(() => ({ k: window.__ch3.parts.derby.nightK, lan: window.__ch3.parts.derby.lanternCore.visible }));
  check('the day comes back after the Crown', day.k === 0 && !day.lan, JSON.stringify(day));
  s1 = await readSave();
  check('each tier keeps its own best; tiers [reef, crown]; the story fields untouched', s1.ranch.best.crown?.place === crown.st.place && s1.ranch.best.reef && s1.ranch.best.coral && s1.ranch.tiers.join() === 'reef,crown' && s1.ch3.tries >= 1 && s1.ch3.helpedAbe === true, JSON.stringify({ r: s1.ranch, tries: s1.ch3.tries, h: s1.ch3.helpedAbe }));
  // and after the Crown, the save's bests and tiers
  check('[2] (nit) by Ma Hattie at the line, BUBBLE\'s TALK is hers, not a grid rider\'s', talkLog.every((t) => t.best === 'talk-hattie'), JSON.stringify(talkLog));
  await watchOK('[1+2] ');
  check('[1+2] on the snorkel the whole way', (await page.evaluate(() => window.__dive.P.outfit)) === 'snorkel');

  // ================= 3. replay =================
  // snails given and paid (the snail part's own API, as giving does), and a Waterville fish counted, so the replay has them to clear
  await page.evaluate(() => { const c = window.__ch3.ch3; c.pay('s1'); c.pay('wanderer'); c.patchRanch({ snailsGiven: ['s1'], wandererFound: true }); const G = window.__dive.G, sp = window.__dive.ALL_SPECIES.filter((x) => x.map === 'waterville'); const id = sp[0].id; G.counts[id] = (G.counts[id] || 0) + 2; G.records[id] = Math.max(G.records[id] || 0, 55); G.firstDepth[id] = G.firstDepth[id] || 2; G.seen[id] = true; window.__dive.save?.(); });
  await page.reload(); await L.ready(page); await page.waitForTimeout(400);
  const before = await readSave();
  const wvIds = await page.evaluate(() => window.__dive.ALL_SPECIES.filter((sp) => sp.map === 'waterville').map((sp) => sp.id));
  const otherIds = await page.evaluate(() => window.__dive.ALL_SPECIES.filter((sp) => sp.map !== 'waterville').map((sp) => sp.id));
  check('(before the replay) the save has a ranch with bests in 3 tiers, snails, a stallion; Waterville fish counted', before.ranch?.stallion && before.ranch.best.coral && before.ranch.best.reef && before.ranch.best.crown && before.ranch.snailsGiven.length === 1 && wvIds.some((id) => before.counts?.[id] > 0) && before.ch3paid?.snails?.includes('s1'), JSON.stringify({ r: before.ranch, paid: before.ch3paid }));
  const rbtn = '#replays .replay[data-ch="3"]';
  check('Replay chapter three offered on the title', await page.evaluate((b) => { const e = document.querySelector(b); return !!e && !e.classList.contains('hidden') && e.getBoundingClientRect().width > 0; }, rbtn));
  await tap(rbtn); await page.waitForTimeout(700);
  const ask = await page.evaluate((b) => document.querySelector(b).textContent, rbtn);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), tap(rbtn)]);
  await L.ready(page); await page.waitForTimeout(500);
  const after = await readSave();
  check('replay asked first, then went (two taps)', /again/i.test(ask), ask);
  check('replay: ch3 deleted', !('ch3' in after));
  check('replay: ranch deleted (stallion, snails given, bests, tiers)', !('ranch' in after), Object.keys(after).join());
  for (const k of ['relics', 'look', 'ch3paid', 'shells', 'bait', 'score', 'completed', 'watervilleShellIds', 'story', 'ch2', 'shellIds', 'rimeShellIds', 'outfit']) check(`replay keeps ${k} byte for byte`, JSON.stringify(after[k]) === JSON.stringify(before[k]), `${JSON.stringify(before[k])} -> ${JSON.stringify(after[k])}`);
  check('replay keeps the hat, saddle, bridle and ribbon', after.relics.hat && after.relics.saddle && after.relics.bridle && after.relics.ribbon && after.look?.hat !== false && await L.hatShown(page), JSON.stringify(after.look));
  const wvClear = wvIds.every((id) => !after.counts?.[id] && !after.records?.[id] && !after.firstDepth?.[id] && after.seen?.[id] === false);
  check('replay clears Waterville species\' counts, records, firstDepth and seen', wvClear, JSON.stringify(wvIds.map((id) => [id, after.counts?.[id], after.records?.[id], after.firstDepth?.[id], after.seen?.[id]])));
  check('replay keeps other maps\' fish', otherIds.every((id) => JSON.stringify([after.counts?.[id], after.records?.[id], after.firstDepth?.[id], after.seen?.[id]]) === JSON.stringify([before.counts?.[id], before.records?.[id], before.firstDepth?.[id], before.seen?.[id]])) && after.counts.pipkin === 4, JSON.stringify([after.counts.pipkin, after.records.pipkin]));
  check('the compass is back in the satchel to trade', (await satchel()) === false);
  await tap('#start');
  const op2 = await opening(true);
  check('replay: the full opening again (16 panels, tapped), Skip offered, the trade again at panel 13', op2.n === 16 && op2.tradedAt === 12 && op2.skip === true && op2.tradedBefore === false, JSON.stringify(op2));
  const s2 = await readSave();
  check('replay: relics byte-identical after the re-grant; the trade saved; back at arrive', JSON.stringify(s2.relics) === JSON.stringify(before.relics) && s2.ch3.traded && s2.ch3.step === 'arrive' && !('ranch' in s2 && s2.ranch.stallion), JSON.stringify({ relics: s2.relics, ranch: s2.ranch }));
  await page.evaluate(() => { window.__dive.input.state.enabled = true; });
  await L.setup(page); await install();
  const noBoard = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { vis: D.boardMesh.visible, pick: D.choose('reef'), pages: D.pagesFor('hattie', () => null) }; });
  check('replay: no derby board and no tier picks until the chapter is done', !noBoard.vis && !noBoard.pick && !Array.isArray(noBoard.pages), JSON.stringify(noBoard));
  const ctx2 = { check, tap, SEED: SEED + 1, steps: ['arrive'], air, airNow, tag: '[3] ' };
  const { end: end2 } = await playStory(page, ctx2);
  check('[3] the whole chapter again: all nine steps in order, the ending card', ctx2.steps.join() === 'arrive,grapes,catch,tame,rideback,care,mend,derby,done' && end2.up, ctx2.steps.join() + ` (lost races: ${ctx2.lost || 0})`);
  const s3 = await readSave();
  check('[3] one stallion in the save, a new one; bests start over (coral only), no tiers; ch3paid kept', s3.ranch.stallion && !Array.isArray(s3.ranch.stallion) && Object.keys(s3.ranch.best).join() === 'coral' && s3.ranch.tiers.length === 0 && JSON.stringify(s3.ch3paid) === JSON.stringify(before.ch3paid) && s3.ranch.snailsGiven.length === 0, JSON.stringify({ r: s3.ranch, p: s3.ch3paid }));
  await shot('ending-replay');
  await tap('#ch3-ending .go'); await page.waitForTimeout(400);
  check('[3] the board is back after the chapter', await page.evaluate(() => window.__ch3.parts.derby.boardMesh.visible));
  await watchOK('[3] ');
  check('[3] on the snorkel', (await page.evaluate(() => window.__dive.P.outfit)) === 'snorkel');
  console.log('AIR', JSON.stringify(air));
  L.summary(h);
};
