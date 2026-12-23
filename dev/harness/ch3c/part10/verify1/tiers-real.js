// verify1 (part 10): the derby board and the harder derbies, played as a player would (one dive, no position set by the
// test except where noted): swim to the board, tap its mark, tap the Reef Cup; swim to corral #1, hop on by the pill,
// ride to the line, TALK to Ma Hattie; race it (the race bot only steers); the result card; energy; the best per tier.
// Then the Tidal Crown through Ma Hattie's picks (key 3 on desktop, a tap on --mobile): night, lanterns, Jinx first to
// turn back, the day put back. Then a third race picked on the board and refused at the line (her tired line).
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const tap = async (sel) => { const b = await page.evaluate((sel) => { const e = typeof sel === 'string' ? document.querySelector(sel) : null; if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel); if (!b) return false; if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); return true; };
  const tapXY = async (b) => { if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); };
  // a finished chapter: ribbon won, ending read; a coral best only
  const s0 = L.seed8({ derbyWon: true, done: true, helpedAbe: false, tries: 2, talked: [...L.TALKED8, 'jinx', 'tip-line', 'ending', 'tip-board'] }, 1, 'done');
  s0.ranch.best = { coral: { place: 1, time: 141.2 } }; s0.ranch.tiers = [];
  s0.relics = { ...s0.relics, ribbon: true }; s0.completed = { ...s0.completed, ch3: true };
  await L.gotoWV(page, h, s0);
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.evaluate(L.rbInPage);
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const d = window.__dive, V = window.__V = { toasts: [], cards: [] };
    const to = d.hud.toast; d.hud.toast = (m, ...a) => { V.toasts.push(String(m).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()); return to.call(d.hud, m, ...a); };
    const lights = () => { let hemi = null, sun = null; d.scene.traverse((o) => { if (o.isHemisphereLight) hemi = o; if (o.isDirectionalLight && !sun) sun = o; }); return { hemi, sun }; };
    V.look = () => { const { hemi, sun } = lights(); return { fog: d.scene.fog?.color.getHexString(), bg: d.scene.background?.getHexString?.() ?? null, hemi: hemi?.color.getHexString(), hemiG: hemi?.groundColor.getHexString(), hemiI: hemi ? +hemi.intensity.toFixed(4) : null, sunI: sun ? +sun.intensity.toFixed(4) : null }; };
  });
  const save0 = await L.read(page);
  // ---- the board: shown at done; swim to it; its mark ----
  const b0 = await page.evaluate(() => {
    const c = window.__ch3, D = c.parts.derby, B = window.__b, V0 = B.V, P = window.__dive.P;
    const o = { vis: D.boardMesh.visible, at: [D.board.x, D.board.z], start: [+P.pos.x.toFixed(1), +P.pos.z.toFixed(1)] };
    o.swimT = +B.swim(new V0(D.board.x, -0.4, D.board.z + 3), 1, 1.2, 120, 0.35).toFixed(1);
    B.wait(0.6);
    const m = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((e) => e.getAttribute('aria-label'));
    o.marks = m; o.word = c.C.act.word; o.d = +Math.hypot(P.pos.x - D.board.x, P.pos.z - D.board.z).toFixed(1);
    return o;
  });
  check('the board stands on the pier at done; its mark shows when you swim up', b0.vis && b0.marks.includes('Read the derby board'), JSON.stringify(b0));
  await page.screenshot({ path: __dirname + `/shots/tiers-board${MOB ? '-m' : ''}.png`, scale: 'css' });
  const mk = await page.evaluate(() => { const e = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].find((x) => x.getAttribute('aria-label') === 'Read the derby board'); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await tapXY(mk); await page.waitForTimeout(500);
  const card = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, title: document.getElementById('story-title').textContent, btns: [...document.querySelectorAll('#ch3-tier-pick button')].map((b) => ({ t: b.dataset.tier, txt: b.textContent, h: Math.round(b.getBoundingClientRect().height) })) }));
  console.log('BOARD', JSON.stringify(card));
  check('tapping its mark opens the board: Coral Derby, Reef Cup, Tidal Crown', card.open && card.title === 'The derby board' && card.btns.map((b) => b.t).join() === 'coral,reef,crown', JSON.stringify(card));
  check('each with its laps and best (2, 3, 3; Best: 1st, 2:21.2 / Not ridden yet)', /2 laps/.test(card.btns[0].txt) && /Best: 1st, 2:21\.2/.test(card.btns[0].txt) && /3 laps/.test(card.btns[1].txt) && /Not ridden yet/.test(card.btns[1].txt) && /3 laps/.test(card.btns[2].txt) && /Not ridden yet/.test(card.btns[2].txt));
  check('big buttons (>= 44 px)', card.btns.every((b) => b.h >= 44), card.btns.map((b) => b.h).join());
  await page.screenshot({ path: __dirname + `/shots/tiers-boardcard${MOB ? '-m' : ''}.png`, scale: 'css' });
  await tap('#ch3-tier-pick button[data-tier="reef"]'); await page.waitForTimeout(400);
  const rs = await page.evaluate(() => {
    const c = window.__ch3, D = c.parts.derby, B = window.__b; for (let i = 0; i < 10; i++) B.tick();
    return { tier: D.tierNow, st: D.stateName, len: D.raceLen, LEN: D.LEN ?? D.state().LEN, open: c.parts.story.open, pace: D.riders.map((r) => [r.id, +r.pace.toFixed(3), r.lanesNow]), n2: D.float2Mesh.visible, gate: D.kelpGateMesh.visible, toast: window.__V.toasts.slice(-1)[0], band: D.TIERS.reef.band };
  });
  console.log('REEF', JSON.stringify(rs));
  check('a tap on the Reef Cup: picked, card closed, the line set, the toast says talk to Ma Hattie', rs.tier === 'reef' && rs.st === 'line' && !rs.open && /Reef Cup/.test(rs.toast) && /Ma Hattie/.test(rs.toast), JSON.stringify(rs.toast));
  check('Reef Cup: 3 laps; riders 94 to 99%; gentle band; Jinx and Sunny in the lanes; the second course open', Math.abs(rs.len - 3 * rs.LEN) < 0.5 && rs.pace.every(([, p]) => p >= 0.94 - 1e-6 && p <= 0.99 + 1e-6) && rs.pace.filter((x) => x[2]).map((x) => x[0]).sort().join() === 'jinx,sunny' && rs.band > 0 && rs.band < 1 && rs.n2 && !rs.gate, JSON.stringify(rs.pace));
  // ---- to corral #1, hop on by the pill, ride to the line, TALK ----
  const cr = await page.evaluate(() => {
    const B = window.__b, c = window.__ch3, R = c.parts.ride, V0 = B.V, P = window.__dive.P;
    for (let i = 0; i < 30 * 10 && R.mode !== 'corral'; i++) B.tick();
    const hh = R.h; const o = { mode: R.mode, mounted: R.mounted };
    if (!hh) return o;
    B.swim(new V0(hh.pos.x, -0.45, hh.pos.z), 1, 3.2, 120, 0.35); B.wait(0.4);
    o.pill = !document.getElementById('ch3-mount').classList.contains('hidden');
    return o;
  });
  await page.waitForTimeout(300);
  const hop = await tap('#ch3-mount'); await page.waitForTimeout(1200);
  const ln = await page.evaluate(() => {
    const d = window.__dive, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, D = p.derby;
    const st = d.input.state; let lx = 0, my = 0; const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = 0; st.moveX = 0; st.moveY = my; st.moving = my !== 0; st.lookDX = 0; st.lookDY = 0; };
    for (let i = 0; i < 40; i++) B.tick();
    const o = { mounted: R.mounted };
    const ls = D.lineSpot, hz = p.cowboys.where('hattie');
    const way = [[-55, -75], [-65, -50], [ls.x - 5, ls.z - 6], [hz.x - 2.5, hz.z - 2]];
    let t = 0, wi = 0;
    while (t < 120 && R.mounted) {
      const [tx, tz] = way[wi]; const dd = Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z);
      if (dd < (wi === way.length - 1 ? 2.5 : 5)) { if (wi < way.length - 1) wi++; else break; }
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      lx = Math.max(-1, Math.min(1, -df * 2)); my = dd < 10 && wi === way.length - 1 ? 0.5 : 1;
      B.tick(); t += 1 / 30;
    }
    lx = 0; my = 0; for (let i = 0; i < 45; i++) B.tick(); d.input.poll = poll0;
    o.t = +t.toFixed(1); o.word = C.act.word; o.e0 = +R.energy.toFixed(3);
    if (C.act.word === 'TALK') B.press('b');
    B.wait(0.3);
    o.card = p.story.open ? document.getElementById('story-text').textContent : null;
    for (let i = 0; i < 30 * 3 && D.stateName === 'lineup'; i++) B.tick();
    o.st = D.stateName; o.lap = document.getElementById('ch3-lap')?.textContent;
    return o;
  });
  console.log('LINE', JSON.stringify({ cr, hop, ln }));
  check('swum to corral #1, hopped on by the pill, ridden to the line, TALK lines you up for the Reef Cup', cr.pill && hop && ln.mounted && ln.word === 'TALK' && (ln.st === 'count' || ln.st === 'race'), JSON.stringify(ln));
  check('the lap counter reads 1/3', ln.lap === 'Lap 1/3', ln.lap);
  // ---- race it ----
  const raceIt = async (o) => {
    await page.evaluate((o) => window.__rb.start(o), o);
    const tr = { firstBack: null, caughtAt: null, laps: new Set(), night: 0, lanterns: false, extraJ: 0, shot: false };
    for (let T = 0; T < 420; T += 2) {
      const s = await page.evaluate(() => {
        const D = window.__ch3.parts.derby, st = D.state(); window.__rb.ticks(60);
        const back = st.riders.filter((r) => r.mode === 'detour' || r.mode === 'freeing').map((r) => r.id);
        return { done: D.me.done, tg: st.tangle.phase, back, lap: document.getElementById('ch3-lap')?.textContent, night: D.nightK, lant: D.lanternCore.visible, prog: st.prog };
      });
      if (s.tg !== 'none' && tr.caughtAt === null) tr.caughtAt = s.prog;
      if (s.back.length && !tr.firstBack) tr.firstBack = s.back.join();
      tr.laps.add(s.lap); tr.night = Math.max(tr.night, s.night); tr.lanterns = tr.lanterns || s.lant;
      if (o.shot && !tr.shot && s.prog > 380) { tr.shot = true; await page.screenshot({ path: __dirname + `/shots/tiers-${o.shot}${MOB ? '-m' : ''}.png`, scale: 'css' }); tr.look = await page.evaluate(() => window.__V.look()); }
      if (s.done) break;
    }
    const out = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, B = window.__b; window.__rb.stop(); for (let i = 0; i < 20; i++) B.tick(); return { ...D.state(), e: +c.parts.ride.energy.toFixed(3), card: c.parts.story.open ? document.getElementById('story-title').textContent + ' | ' + document.getElementById('story-text').textContent : null }; });
    tr.laps = [...tr.laps];
    return { tr, out };
  };
  const r1 = await raceIt({ seed: 6, help: false, rings: 0.9, gallop: true });
  console.log('REEF RACE', JSON.stringify({ tr: r1.tr, place: r1.out.place, time: r1.out.time, card: r1.out.card, e: r1.out.e, tangle: r1.out.tangle }));
  check('Reef Cup: three laps counted', r1.tr.laps.includes('Lap 3/3'), r1.tr.laps.join());
  check('Reef Cup: Abe gets tangled and Jinx Tanner turns back first', r1.tr.caughtAt !== null && r1.tr.firstBack === 'jinx', String(r1.tr.firstBack));
  check('the result card: tier, place across the arch, time', !!r1.out.card && /Reef Cup/.test(r1.out.card) && /across the arch/.test(r1.out.card) && /Time \d:\d\d\.\d/.test(r1.out.card), r1.out.card);
  check('the race cost about 0.35 energy', Math.abs((ln.e0 - r1.out.e) - 0.35) < 0.02, `${ln.e0} -> ${r1.out.e}`);
  let s1 = await L.read(page);
  check('saved: the Reef Cup best and the tier ridden; the coral best and the story untouched', s1.ranch.best.reef?.place === r1.out.place && Math.abs(s1.ranch.best.reef.time - r1.out.time) < 1e-6 && s1.ranch.tiers.join() === 'reef' && JSON.stringify(s1.ranch.best.coral) === JSON.stringify(save0.ranch.best.coral) && s1.ch3.tries === 2 && s1.ch3.helpedAbe === false && JSON.stringify(s1.relics) === JSON.stringify(save0.relics), JSON.stringify(s1.ranch));
  // ---- read on; then the Tidal Crown through Ma Hattie ----
  const back = await page.evaluate(() => { const c = window.__ch3, B = window.__b; for (let i = 0; i < 30 * 20; i++) { if (c.parts.story.open) { B.press('b'); for (let k = 0; k < 6; k++) B.tick(); } else B.tick(); if (c.parts.derby.stateName === 'done' && !c.parts.story.open && i > 60) break; } return { st: c.parts.derby.stateName, night: c.parts.derby.nightK, look: window.__V.look() }; });
  const dayLook = back.look;
  const h1 = await page.evaluate(() => {
    const d = window.__dive, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, D = p.derby;
    const hz = p.cowboys.where('hattie'); const st = d.input.state; let lx = 0, my = 0; const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = 0; st.moveX = 0; st.moveY = my; st.moving = my !== 0; };
    let t = 0; while (t < 60) { const dd = Math.hypot(hz.x - 2.5 - R.h.pos.x, hz.z - 2 - R.h.pos.z); if (dd < 2.5 || C.act.word === 'TALK') break; const want = Math.atan2(hz.x - 2.5 - R.h.pos.x, hz.z - 2 - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); lx = Math.max(-1, Math.min(1, -df * 2)); my = dd < 10 ? 0.5 : 1; B.tick(); t += 1 / 30; }
    lx = 0; my = 0; for (let i = 0; i < 45; i++) B.tick(); d.input.poll = poll0;
    const o = { t: +t.toFixed(1), word: C.act.word, hz: [+hz.x.toFixed(1), +hz.z.toFixed(1)] };
    if (C.act.word === 'TALK') B.press('b'); B.wait(0.3);
    o.title = p.story.open ? document.getElementById('story-title').textContent : null;
    o.btns = [...document.querySelectorAll('#ch3-tier-pick button')].map((b) => b.dataset.tier).join();
    o.best = document.querySelector('#ch3-tier-pick button[data-tier="reef"]')?.textContent;
    return o;
  });
  console.log('HATTIE', JSON.stringify(h1));
  check('back from the race (the day back); TALK to Ma Hattie at done offers the same three picks, the Reef Cup best on it', back.night === 0 && h1.title === 'Ma Hattie Marlow' && h1.btns === 'coral,reef,crown' && /Best: /.test(h1.best || ''), JSON.stringify(h1));
  if (MOB) await tap('#ch3-tier-pick button[data-tier="crown"]'); else { await page.keyboard.press('Digit3'); }
  await page.waitForTimeout(300);
  const cw = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, B = window.__b; for (let i = 0; i < 30 * 3 && D.stateName !== 'race'; i++) B.tick(); return { tier: D.tierNow, st: D.stateName, night: D.nightK, pace: D.riders.map((r) => +r.pace.toFixed(3)), lanes: D.riders.filter((r) => r.lanesNow).map((r) => r.id).sort().join(), band: D.TIERS.crown.band, lap: document.getElementById('ch3-lap')?.textContent, e: +c.parts.ride.energy.toFixed(3) }; });
  console.log('CROWN', JSON.stringify(cw));
  check(`the Tidal Crown picked through Ma Hattie (${MOB ? 'a tap' : 'key 3'}): rested at ${cw.e}, she lines you up at once`, cw.tier === 'crown' && (cw.st === 'count' || cw.st === 'race'), JSON.stringify(cw));
  check('Tidal Crown: 3 laps, riders 98 to 103%, no band, Jinx/Sunny/Rosa in the lanes, night', cw.lap === 'Lap 1/3' && cw.pace.every((p) => p >= 0.98 - 1e-6 && p <= 1.03 + 1e-6) && cw.band === 0 && cw.lanes === 'jinx,rosa,sunny' && cw.night === 1, JSON.stringify(cw));
  const ej = await page.evaluate(() => window.__ch3.parts.derby.JELLIES?.length ?? null);
  const r2 = await raceIt({ seed: 9, help: false, rings: 0.9, gallop: true, shot: 'crown-night' });
  console.log('CROWN RACE', JSON.stringify({ tr: r2.tr, place: r2.out.place, time: r2.out.time, card: r2.out.card, e: r2.out.e }));
  check('the night race: dark fog and dimmer light while racing, lanterns lit', r2.tr.night === 1 && r2.tr.lanterns && r2.tr.look && r2.tr.look.fog !== dayLook.fog && r2.tr.look.hemiI < dayLook.hemiI, JSON.stringify({ night: r2.tr.look, day: dayLook }));
  check('Tidal Crown: Jinx Tanner turns back first for Abe', r2.tr.firstBack === 'jinx', String(r2.tr.firstBack));
  check('the Crown cost about 0.35 energy too', Math.abs((cw.e - r2.out.e) - 0.35) < 0.02, `${cw.e} -> ${r2.out.e}`);
  const back2 = await page.evaluate(() => { const c = window.__ch3, B = window.__b; for (let i = 0; i < 30 * 25; i++) { if (c.parts.story.open) { B.press('b'); for (let k = 0; k < 6; k++) B.tick(); } else B.tick(); } return { st: c.parts.derby.stateName, night: c.parts.derby.nightK, lant: c.parts.derby.lanternCore.visible, look: window.__V.look() }; });
  console.log('DAY AGAIN', JSON.stringify({ back2, dayLook }));
  check('after the Crown the day comes back: hemisphere colour and ground exactly, no lanterns', back2.night === 0 && !back2.lant && back2.look.hemi === dayLook.hemi && back2.look.hemiG === dayLook.hemiG, JSON.stringify({ now: back2.look, day: dayLook }));
  await page.screenshot({ path: __dirname + `/shots/tiers-dayagain${MOB ? '-m' : ''}.png`, scale: 'css' });
  s1 = await L.read(page);
  check('saved: both bests and both tiers kept separately', s1.ranch.best.crown?.place === r2.out.place && s1.ranch.best.reef?.place === r1.out.place && s1.ranch.tiers.slice().sort().join() === 'crown,reef', JSON.stringify(s1.ranch));
  // ---- a third: picked on the board (ridden there), refused at the line ----
  const third = await page.evaluate(() => {
    const d = window.__dive, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, D = p.derby;
    const o = { e: +R.energy.toFixed(3), mounted: R.mounted };
    if (R.mounted) { R.dismount(); for (let i = 0; i < 30; i++) B.tick(); }
    B.swim(new B.V(D.board.x, -0.4, D.board.z + 3), 1, 1.2, 120, 0.35); B.wait(0.5);
    const row = C.act.rows.find((r) => r.id === 'derby-board'); o.near = row?.near(d.P);
    row?.run(); B.wait(0.2);
    o.boardOpen = p.story.open && document.getElementById('story-title').textContent;
    return o;
  });
  await tap('#ch3-tier-pick button[data-tier="reef"]'); await page.waitForTimeout(300);
  const third2 = await page.evaluate(() => {
    const d = window.__dive, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, D = p.derby;
    const hz = p.cowboys.where('hattie');
    B.swim(new B.V(hz.x - 2, -0.4, hz.z - 2), 1, 2.5, 120, 0.35); B.wait(0.4);
    const o = { st0: D.stateName, word: C.act.word, e0: +R.energy.toFixed(3) };
    if (C.act.word === 'TALK') B.press('b'); B.wait(0.3);
    o.text = p.story.open ? document.getElementById('story-text').textContent : null;
    for (let i = 0; i < 60; i++) B.tick();
    o.st = D.stateName; o.e = +R.energy.toFixed(3);
    return o;
  });
  console.log('THIRD', JSON.stringify({ third, third2 }));
  check('a third race (energy about 0.30): picked on the board, refused at the line with her tired line, no race, no energy spent', third.boardOpen === 'The derby board' && third2.st0 === 'line' && /Not on a tired horse, partner\. Go rest that stallion a spell\./.test(third2.text || '') && third2.st === 'line' && third2.e === third2.e0, JSON.stringify(third2));
  const toasts = await page.evaluate(() => window.__V.toasts);
  console.log('TOASTS', JSON.stringify(toasts));
  check('no "fail", "wrong" or "lost" in any toast', !toasts.some((x) => /\b(fail|wrong|lost)\b/i.test(x)));
  L.summary(h);
};
