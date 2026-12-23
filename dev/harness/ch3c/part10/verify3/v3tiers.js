// verify3: the derby board and the harder derbies, played: board hidden before the chapter is done; at done its mark
// tapped (a real tap), three tiers with laps and bests; the Reef Cup tapped, ridden (TALK to Ma Hattie at the line,
// the race bot), then the Tidal Crown at 0.65 energy, then a third refused by Ma Hattie's tired line. Per tier: laps,
// the rider pace window, rubber-banding, kelp lanes, the second course, the night, lanterns, extra jellies, Jinx turning
// back first, the result card, 0.35 energy a race, best (place, time) per tier and a worse race not replacing it.
const V = require('./v3lib.js');
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = V;
  await V.guard(page);
  if (!MOB) await page.setViewportSize({ width: 1280, height: 720 });
  const tapEl = async (sel) => { const b = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel); if (!b) return false; if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); await page.waitForTimeout(250); return true; };
  // ---------- before the chapter is done: no board ----------
  await L.gotoWV(page, h, L.seed8()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(300);
  const pre = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, P = window.__dive.P; for (let i = 0; i < 20; i++) { P.pos.set(D.board.x, -0.4, D.board.z + 3); P.vel.set(0, 0, 0); P.yaw = Math.PI; window.__dive.step(1 / 30); }
    const row = c.C.act.rows.find((r) => r.id === 'derby-board'); return { step: c.ch3.s.step, vis: D.boardMesh.visible, near: row ? row.near(P) : 'norow', mark: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => b.getAttribute('aria-label')), pick: D.choose('reef') }; });
  check('before done (derby day): the board hidden, no mark, no pick', !pre.vis && pre.near == null && !pre.mark.includes('Read the derby board') && pre.pick === false, JSON.stringify(pre));
  // ---------- at done ----------
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(300);
  await page.evaluate(() => { const c = window.__ch3; if (c.parts.end.open) c.parts.end.hide(); });
  const snap = () => page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, D = c.parts.derby, d = window.__dive, P = d.P, s = d.scene, out = {};
    if (R.mounted) R.dismount();
    for (const [k, y] of [['under', -2.5], ['top', -0.3]]) { for (let i = 0; i < 40; i++) { P.pos.set(D.board.x, y, D.board.z + 6); P.vel.set(0, 0, 0); P.yaw = Math.PI; P.pitch = 0; d.step(1 / 30); }
      const hemi = []; s.traverse((o) => { if (o.isLight) hemi.push(o.type + ':' + o.color.getHexString() + '@' + o.intensity.toFixed(3) + (o.groundColor ? '/' + o.groundColor.getHexString() : '')); });
      out[k] = { fog: s.fog?.color?.getHexString(), near: s.fog?.near, far: s.fog?.far, bg: s.background?.getHexString?.(), lights: hemi.join(' ') }; }
    return out; });
  const fog0 = await snap();
  await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, P = window.__dive.P; for (let i = 0; i < 30; i++) { P.pos.set(D.board.x, -0.4, D.board.z + 4); P.vel.set(0, 0, 0); P.yaw = Math.PI; P.pitch = 0.25; window.__dive.step(1 / 30); } });
  await page.waitForTimeout(400);
  const marks = await page.evaluate(() => [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => b.getAttribute('aria-label')));
  await page.screenshot({ path: __dirname + `/shots/board-pier${MOB ? '-m' : ''}.png` });
  check('at done: the board shown with its mark', marks.includes('Read the derby board') && await page.evaluate(() => window.__ch3.parts.derby.boardMesh.visible), JSON.stringify(marks));
  await tapEl('#ch3-marks .ch3-mark[aria-label="Read the derby board"]');
  await page.waitForTimeout(400);
  const card = await page.evaluate(() => [...document.querySelectorAll('#ch3-tier-pick button')].map((b) => ({ t: b.dataset.tier, text: b.textContent, h: b.getBoundingClientRect().height })));
  await page.screenshot({ path: __dirname + `/shots/board-card${MOB ? '-m' : ''}.png` });
  check('the board card: Coral Derby 2 laps, Reef Cup 3 laps, Tidal Crown 3 laps, bests', card.length === 3 && /Coral Derby2 laps · Best: 1st, 2:21.2/.test(card[0].text) && /Reef Cup3 laps · Not ridden yet/.test(card[1].text) && /Tidal Crown3 laps · Not ridden yet/.test(card[2].text), JSON.stringify(card));
  check('the picks are big enough for thumbs (>= 44 px)', card.every((c) => c.h >= 44), card.map((c) => c.h).join(','));
  // ---------- the Reef Cup, by a tap ----------
  await tapEl('#ch3-tier-pick button[data-tier="reef"]');
  await page.waitForTimeout(300);
  const reef0 = await page.evaluate(() => { const D = window.__ch3.parts.derby; const s = D.state(); return { tier: D.tierNow, laps: s.laps, race: +D.raceLen.toFixed(1), LEN: s.LEN, st: D.stateName, lanes: D.NORTH2 && D.float2Mesh.visible && !D.kelpGateMesh.visible, toast: document.getElementById('toasts')?.textContent || '' }; });
  check('Reef Cup picked: 3 laps, second course open (its floats out, its stalks away), at the line', reef0.tier === 'reef' && reef0.laps === 3 && Math.abs(reef0.race - 3 * reef0.LEN) < 1 && reef0.lanes && reef0.st === 'line', JSON.stringify(reef0));
  // ride (thumbs) to Ma Hattie and TALK: lined up
  const ride = (energy) => page.evaluate((e) => {
    const c = window.__ch3, R = c.parts.ride, D = c.parts.derby, B = window.__b, C = c.C, st = window.__dive.input.state;
    if (!R.mounted) { R.place('near'); const ls = D.lineSpot; R.h.pos.set(ls.x - 8, -0.4, ls.z + 6); R.mount(null, { seated: true }); }
    if (e != null) R.energy = e;
    const hz = c.parts.cowboys.where('hattie');
    // the thumbs: steer to her
    const poll0 = window.__dive.input.poll; let on = true, lx = 0, my = 1;
    window.__dive.input.poll = (dt) => { poll0(dt); if (on) { st.moveX = lx; st.moveY = my; st.moving = my > 0; st.lookX = 0; st.lookY = 0; } };
    for (let t = 0; t < 40; t += 1 / 30) { const dx = hz.x - R.h.pos.x, dz = hz.z - R.h.pos.z, dd = Math.hypot(dx, dz); if (dd < 3) break; const df = Math.atan2(Math.sin(Math.atan2(dx, dz) - R.yaw), Math.cos(Math.atan2(dx, dz) - R.yaw)); lx = Math.max(-1, Math.min(1, -df * 2)); my = dd < 8 ? 0.4 : 1; B.tick(); }
    my = 0; lx = 0; for (let i = 0; i < 40; i++) B.tick(); on = false; window.__dive.input.poll = poll0;
    const o = { word: C.act.word, e0: +R.energy.toFixed(3) };
    if (C.act.word === 'TALK') { B.press('b'); B.wait(0.3); }
    o.card = c.parts.story.open ? document.getElementById('story-text').textContent : null;
    o.state = D.stateName;
    return o;
  }, energy);
  const r1 = await ride(1);
  check('TALK to Ma Hattie at the line (rested): lined up for the Reef Cup', r1.word === 'TALK' && (r1.state === 'lineup' || r1.state === 'count'), JSON.stringify(r1));
  // race: the bot, sampling riders' speeds, the tangle and the night
  const raceRun = (o) => page.evaluate(async (o) => {
    const c = window.__ch3, D = c.parts.derby, R = c.parts.ride;
    window.__rb.start(o);
    const S = { v: {}, n: {}, jinxBack: null, toasts: [], night: 0, lantern: false, extraJ: 0, prog0: null, ref: null };
    for (let i = 0; i < 30 * 420 && !D.me.done; i++) {
      window.__rb.ticks(1);
      const s = D.state();
      if (s.state === 'race') for (const r of s.riders) if (r.mode === 'race' && !r.done && r.id !== 'abe') { S.v[r.id] = (S.v[r.id] || 0) + r.v; S.n[r.id] = (S.n[r.id] || 0) + 1; }
      if (S.jinxBack === null && s.tangle.phase !== 'none') S.jinxBack = { phase: s.tangle.phase, jinx: s.riders.find((r) => r.id === 'jinx').mode, sunny: s.riders.find((r) => r.id === 'sunny').mode };
      const t = document.getElementById('toasts')?.textContent; if (t && !S.toasts.includes(t)) S.toasts.push(t);
      S.night = Math.max(S.night, D.nightK); if (D.lanternGlow.visible) S.lantern = true;
      S.extraJ = Math.max(S.extraJ, D.JELLIES.filter((j) => j.extra && (j.x !== 0 || j.z !== 0)).length);
      if (i === 30 * 60 && o.shot) S.shot = true;
    }
    window.__rb.stop();
    const s = D.state();
    S.me = { place: s.place, time: s.time, helped: s.helped, tangle: s.tangle, done: s.done }; S.energy = +R.energy.toFixed(3);
    S.avg = Object.fromEntries(Object.keys(S.v).map((k) => [k, +(S.v[k] / S.n[k]).toFixed(2)]));
    S.order = s.order;
    return S;
  }, o);
  await page.evaluate(L.rbInPage);
  const reef = await raceRun({ seed: 3, help: false, rings: 0.9, gallop: true });
  console.log('REEF', JSON.stringify(reef));
  check('Reef Cup: Jinx (not Sunny) turns back first for Abe, with a toast', reef.jinxBack && reef.jinxBack.jinx === 'detour' && reef.jinxBack.sunny === 'race' && reef.toasts.some((t) => /Jinx Tanner turns back/.test(t)), JSON.stringify({ jb: reef.jinxBack, t: reef.toasts }));
  check('Reef Cup: Abe freed by Jinx', reef.me.tangle.by === 'jinx', JSON.stringify(reef.me.tangle));
  check('Reef Cup: day (no night, no lanterns, no extra jellies)', reef.night === 0 && !reef.lantern && reef.extraJ === 0);
  // riders' average speed vs "yours" (12.5): pace 0.94..0.99, gentle band (x0.4 of +6%/-8%)
  const rv = Object.entries(reef.avg).filter(([k]) => k !== 'jinx').map(([k, v]) => [k, +(v / 12.5).toFixed(3)]);
  check('Reef Cup riders ride at about 94-99% of 12.5 m/s (gentle band, +-4%)', rv.every(([, x]) => x > 0.88 && x < 1.04), JSON.stringify(rv));
  check('Reef Cup: 0.35 energy (1 -> 0.65)', Math.abs(reef.energy - 0.65) < 0.011, String(reef.energy));
  // the result card
  const res1 = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent }));
  await page.screenshot({ path: __dirname + `/shots/result-reef${MOB ? '-m' : ''}.png` });
  check('the result card: tier, place across the arch, time, best', res1.open && res1.title === 'Reef Cup' && /across the arch/.test(res1.text) && /Time \d:\d\d\.\d/.test(res1.text) && /Best: /.test(res1.text) && !/fail|wrong|lost|lose/i.test(res1.text), JSON.stringify(res1));
  await tapEl('#story .close, #story-close, #story button.close') || await page.evaluate(() => { window.__b.press('b'); });
  await page.evaluate(() => { const B = window.__b, c = window.__ch3; for (let i = 0; i < 120 && c.parts.story.open; i++) { B.press('b'); } for (let i = 0; i < 60; i++) B.tick(); });
  let sv = await V.read(page);
  check('Reef Cup best and tier saved', sv.ranch.best.reef && sv.ranch.best.reef.place === reef.me.place && Math.abs(sv.ranch.best.reef.time - reef.me.time) < 0.01 && sv.ranch.tiers.join() === 'reef' && sv.ranch.best.coral.time === 141.2, JSON.stringify(sv.ranch.best) + ' ' + JSON.stringify(sv.ranch.tiers));
  check('after the Reef Cup, the step stays done, the story untouched', sv.ch3.step === 'done' && sv.ch3.tries === 1 && sv.ch3.helpedAbe === true, JSON.stringify({ s: sv.ch3.step, t: sv.ch3.tries, h: sv.ch3.helpedAbe }));
  // ---------- the Tidal Crown at 0.65 (allowed), via the board's key 3 on desktop / a tap on mobile ----------
  await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; for (let i = 0; i < 90; i++) window.__b.tick(); D.openBoard(); });
  await page.waitForTimeout(300);
  const card2 = await page.evaluate(() => [...document.querySelectorAll('#ch3-tier-pick button')].map((b) => b.textContent));
  check('the board shows the Reef Cup best now', card2.length === 3 && /Reef Cup3 laps · Best: \d(st|nd|rd|th), \d:\d\d\.\d/.test(card2[1]), JSON.stringify(card2));
  if (MOB) await tapEl('#ch3-tier-pick button[data-tier="crown"]'); else { await page.keyboard.press('Digit3'); await page.waitForTimeout(200); }
  const cr0 = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { tier: D.tierNow, laps: D.state().laps, st: D.stateName, f2: D.float2Mesh.visible, gate: D.kelpGateMesh.visible }; });
  check('Tidal Crown picked: 3 laps, second course closed again (its stalks back)', cr0.tier === 'crown' && cr0.laps === 3 && cr0.st === 'line' && !cr0.f2 && cr0.gate, JSON.stringify(cr0));
  const r2 = await ride(null);
  check('TALK to Ma Hattie at 0.65 energy: allowed', r2.e0 > 0.6 && r2.e0 < 0.7 && (r2.state === 'lineup' || r2.state === 'count'), JSON.stringify(r2));
  // a night shot in the race
  await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__rb.start({ seed: 5, help: false, rings: 0.9, gallop: true }); for (let i = 0; i < 30 * 30; i++) window.__rb.ticks(1); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: __dirname + `/shots/crown-night${MOB ? '-m' : ''}.png` });
  const crown = await raceRun({ seed: 5, help: false, rings: 0.9, gallop: true });
  console.log('CROWN', JSON.stringify(crown));
  check('Tidal Crown: night, lantern buoys, the extra jellies drawn', crown.night >= 0.99 && crown.lantern && crown.extraJ === 10, JSON.stringify({ n: crown.night, l: crown.lantern, j: crown.extraJ }));
  check('Tidal Crown: Jinx turns back first for Abe', crown.toasts.some((t) => /Jinx Tanner turns back/.test(t)) && crown.me.tangle.by === 'jinx', JSON.stringify({ t: crown.toasts, tg: crown.me.tangle }));
  const cv = Object.entries(crown.avg).filter(([k]) => k !== 'jinx').map(([k, v]) => [k, +(v / 14).toFixed(3)]);
  check('Tidal Crown riders at about 98-103% of 14 m/s (no band)', cv.every(([, x]) => x > 0.93 && x < 1.06), JSON.stringify(cv));
  check('Tidal Crown: 0.35 energy from the lining-up energy', Math.abs(r2.e0 - crown.energy - 0.35) < 0.006, `${r2.e0} -> ${crown.energy}`);
  const res2 = await page.evaluate(() => ({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent }));
  check('result card for the Crown', res2.title === 'Tidal Crown' && /across the arch|Everyone's home/.test(res2.text) && !/fail|wrong|lost|lose/i.test(res2.text), JSON.stringify(res2));
  await page.evaluate(() => { const B = window.__b, c = window.__ch3; for (let i = 0; i < 120 && c.parts.story.open; i++) { B.press('b'); } for (let i = 0; i < 30 * 6; i++) B.tick(); });
  const kk = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { k: D.nightK, lan: D.lanternGlow.visible }; });
  const fog1 = await snap();
  check('the day comes back exactly after the night race (fog, background, lights; under and at the top)', kk.k === 0 && !kk.lan && JSON.stringify(fog1).replace(/@\d\.\d+/g,'') === JSON.stringify(fog0).replace(/@\d\.\d+/g,'') && JSON.stringify(fog1.under.lights) !== '', JSON.stringify({ kk, fog0, fog1 }));
  sv = await V.read(page);
  check('Tidal Crown best saved, tiers reef and crown', sv.ranch.best.crown && sv.ranch.tiers.join() === 'reef,crown' && sv.ranch.best.reef.time === reef.me.time, JSON.stringify(sv.ranch));
  // ---------- the third: refused by Ma Hattie, picked through her ----------
  const r3 = await page.evaluate(() => {
    const c = window.__ch3, B = window.__b, C = c.C, R = c.parts.ride, D = c.parts.derby, hz = c.parts.cowboys.where('hattie'), V = B.V;
    if (R.mounted) R.dismount();
    for (let i = 0; i < 30; i++) B.tick();
    B.swim(new V(hz.x, -0.5, hz.z - 2.2), 1, 1.0, 40, 0.4); B.wait(0.4);
    const o = { word: C.act.word, energy: +R.energy.toFixed(3) };
    if (C.act.word === 'TALK') { B.press('b'); B.wait(0.3); }
    o.picks = [...document.querySelectorAll('#ch3-tier-pick button')].map((b) => b.dataset.tier);
    return o;
  });
  check('TALK to Ma Hattie at done: the derby picks', r3.word === 'TALK' && r3.picks.join() === 'coral,reef,crown', JSON.stringify(r3));
  await tapEl('#ch3-tier-pick button[data-tier="reef"]');
  await page.waitForTimeout(300);
  const refused = await page.evaluate(() => ({ text: document.getElementById('story-text').textContent, st: window.__ch3.parts.derby.stateName, open: window.__ch3.parts.story.open }));
  await page.screenshot({ path: __dirname + `/shots/refused${MOB ? '-m' : ''}.png` });
  check('the third race refused with her tired line (0.30 < 0.4)', refused.open && refused.text.includes('Not on a tired horse, partner. Go rest that stallion a spell.') && refused.st === 'line', JSON.stringify(refused));
  // ---------- a new dive (rested): a worse Reef Cup keeps the better best; the post-chapter Coral Derby: 2 laps, no tangle ----------
  await page.reload(); await L.ready(page); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(300);
  await page.evaluate(() => { const c = window.__ch3; if (c.parts.end.open) c.parts.end.hide(); });
  const e1 = await page.evaluate(() => +window.__ch3.parts.ride.energy.toFixed(2));
  check('a new dive: the stallion rested again', e1 === 1, String(e1));
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => window.__ch3.parts.derby.choose('reef'));
  const r4 = await ride(1);
  const slow = await raceRun({ seed: 9, help: false, rings: 0.2, gallop: false });
  await page.evaluate(() => { const B = window.__b, c = window.__ch3; for (let i = 0; i < 120 && c.parts.story.open; i++) B.press('b'); for (let i = 0; i < 90; i++) B.tick(); });
  sv = await V.read(page);
  check('a slower Reef Cup does not replace the best', (slow.me.place > reef.me.place || slow.me.time > reef.me.time) && sv.ranch.best.reef.time === reef.me.time && sv.ranch.best.reef.place === reef.me.place, JSON.stringify({ slow: slow.me, best: sv.ranch.best.reef }));
  await page.evaluate(() => window.__ch3.parts.derby.choose('coral'));
  const r5 = await ride(1);
  const coral = await raceRun({ seed: 2, help: false, rings: 0.8, gallop: false });
  check('post-chapter Coral Derby: 2 laps, no tangle, story untouched', coral.me.tangle.phase === 'none' && (await page.evaluate(() => window.__ch3.parts.derby.state().laps)) === 2, JSON.stringify(coral.me));
  await page.evaluate(() => { const B = window.__b, c = window.__ch3; for (let i = 0; i < 120 && c.parts.story.open; i++) B.press('b'); for (let i = 0; i < 90; i++) B.tick(); });
  sv = await V.read(page);
  check('the story fields stay: tries 1, helpedAbe true, ribbon, done', sv.ch3.tries === 1 && sv.ch3.helpedAbe === true && sv.relics.ribbon && sv.ch3.step === 'done' && sv.completed.ch3, JSON.stringify({ t: sv.ch3.tries, h: sv.ch3.helpedAbe }));
  const G = await V.report(page);
  check('ranch penguins off the floor throughout (guard)', G.folkBad.length === 0, `${G.folkN} samples ` + JSON.stringify(G.folkBad.slice(0, 5)));
  check('at most one stallion of yours throughout', G.yoursMax <= 1, String(G.yoursMax));
  V.summary(h);
};
