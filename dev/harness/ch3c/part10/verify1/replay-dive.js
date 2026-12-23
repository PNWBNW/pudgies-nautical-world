// verify1 (part 10): Replay chapter three from INSIDE a Waterville dive, after a harder derby was raced in it (the
// stallion tired, the night just over), by real taps: the menu, the journal's Replay button twice. Then the save: ch3
// and ranch gone, Waterville's species cleared, every kept field byte for byte. Then Dive in from the title: the whole
// Blubber Bay cutscene, every panel advanced by a real tap on the scene (a mouse click or a touch), Skip offered (the
// scene was seen before), the compass in the satchel until panel 13 and traded after; at the end: step arrive, no
// stallion of yours in the water or the corral, the board hidden and not pickable, Ma Hattie's hello again (not the board).
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
const KEEP = ['relics', 'look', 'ch3paid', 'watervilleShellIds', 'shells', 'bait', 'score', 'completed', 'story', 'ch2', 'shellIds', 'rimeShellIds', 'outfit'];
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const tapXY = async (b) => { if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); };
  const where = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width || e.closest('.hidden')) return null; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
  const tap = async (sel) => { const b = await where(sel); if (!b) return false; await tapXY(b); return true; };
  const s0 = L.seedDone({ snailsCarried: [] }, { snailsGiven: ['s1', 's3'], wandererFound: true, best: { coral: { place: 1, time: 141.2 }, reef: { place: 2, time: 188 }, crown: { place: 4, time: 199 } }, tiers: ['reef', 'crown'] });
  Object.assign(s0, { score: 4321, shells: 77, bait: 3, watervilleShellIds: [2, 7], ch3paid: { snails: ['s1', 's3'], wanderer: true } });
  s0.relics = { ...s0.relics, hat: true, saddle: true, bridle: true, ribbon: true }; s0.look = { hat: true };
  s0.counts = { pipkin: 5 }; s0.records = { pipkin: 33 }; s0.firstDepth = { pipkin: 4 }; s0.seen = { pipkin: true };
  await L.gotoWV(page, h, s0);
  const wv = await page.evaluate(() => window.__dive.ALL_SPECIES.filter((sp) => sp.map === 'waterville').map((sp) => sp.id));
  const other = await page.evaluate(() => window.__dive.ALL_SPECIES.filter((sp) => sp.map !== 'waterville').map((sp) => sp.id));
  await page.evaluate(([w, o]) => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); s.counts = {}; s.records = {}; s.firstDepth = {}; s.seen = {}; for (const id of w.slice(0, 4)) { s.counts[id] = 3; s.records[id] = 55; s.firstDepth[id] = 2; s.seen[id] = true; } for (const id of o.slice(0, 4)) { s.counts[id] = 6; s.records[id] = 66; s.firstDepth[id] = 9; s.seen[id] = true; } localStorage.setItem('deep-breath-v1', JSON.stringify(s)); }, [wv, other]);
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel'); await L.setup(page); await page.evaluate(L.rbInPage); await page.waitForTimeout(400);
  // ---- a Tidal Crown raced in this dive (picked on the board API as a tap does; the race bot rides it) ----
  const rr = await L.raceTier(page, 'crown', { seed: 2, help: false, rings: 0.8 });
  await page.evaluate(() => { const c = window.__ch3, B = window.__b; for (let i = 0; i < 30 * 12; i++) { if (c.parts.story.open) { B.press('b'); for (let k = 0; k < 6; k++) B.tick(); } else B.tick(); } });
  const before = await L.read(page);
  check('(a Crown raced in this dive: its best and the tiers saved)', !!before.ranch?.best?.crown && before.ranch.tiers.includes('crown') && before.ch3.done, JSON.stringify({ place: rr.place, best: before.ranch?.best }));
  // ---- the menu, then the journal's Replay chapter three, two real taps ----
  await page.evaluate(() => { window.__ch3.parts.story.hide?.(); });
  const m1 = await tap('#menu'); await page.waitForTimeout(500);
  const jr = await page.evaluate(() => [...document.querySelectorAll('#journal .replay')].filter((b) => !b.classList.contains('hidden') && b.getBoundingClientRect().width > 0).map((b) => ({ id: b.id, ch: b.dataset.ch, txt: b.textContent.trim() })));
  console.log('JOURNAL', JSON.stringify(jr));
  const sel = jr.length ? `#${jr[0].id}` : null;
  check('the journal (opened by a tap) offers Replay chapter three on Waterville', m1 && jr.length > 0 && jr[0].ch === '3', JSON.stringify(jr));
  await tap(sel); await page.waitForTimeout(700);
  const armed = await page.evaluate((s) => document.querySelector(s).textContent.trim(), sel);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), tap(sel)]);
  await L.ready(page); await page.waitForTimeout(500);
  const s = await L.read(page);
  console.log('ARMED', armed);
  check('ch3 deleted, ranch deleted', !('ch3' in s) && !('ranch' in s), Object.keys(s).join(','));
  for (const k of KEEP) check(`kept byte for byte: ${k}`, JSON.stringify(s[k]) === JSON.stringify(before[k]), JSON.stringify(s[k]));
  check('Waterville species cleared: counts, records, firstDepth, seen', wv.every((id) => !s.counts[id] && !s.records[id] && !s.firstDepth[id] && s.seen[id] !== true));
  check('other maps\' fish kept', other.slice(0, 4).every((id) => s.counts[id] === 6 && s.records[id] === 66 && s.firstDepth[id] === 9 && s.seen[id] === true) && s.counts.pipkin === before.counts.pipkin);
  check('the hat, saddle, bridle, ribbon, ch3paid, shells, bait, points kept', s.relics.hat && s.relics.saddle && s.relics.bridle && s.relics.ribbon && s.ch3paid.wanderer && s.ch3paid.snails.join() === 's1,s3' && s.shells === before.shells && s.bait === before.bait && s.score === before.score);
  // ---- the title; Dive in; the cutscene by real taps ----
  const title = await page.evaluate(() => ({ mode: window.__dive.G.mode, map: window.__dive.mapId }));
  check('back on Waterville\'s title', title.mode === 'title' && title.map === 'waterville', JSON.stringify(title));
  await tap('.outfit-card[data-outfit="snorkel"]');
  await tap('#start');
  await L.waitStills(page);
  const seen = new Set(); let tradedAt = -1, skipShown = false, compassBefore = null;
  for (let i = 0; i < 300; i++) {
    const st = await page.evaluate(async () => { const s = window.__dive.stills(); const sat = await import('/js/satchel.js'); const sk = document.querySelector('#stills .st-skip'); return { p: !!(s && s.playing), i: s ? s.index : -1, tr: sat.compassTraded(), skip: !!sk && !sk.hidden }; });
    if (!st.p) break;
    seen.add(st.i); skipShown = skipShown || st.skip;
    if (st.i === 11 && compassBefore === null) compassBefore = !st.tr;
    if (st.tr && tradedAt < 0) tradedAt = st.i;
    if (st.i === 6) await page.screenshot({ path: __dirname + `/shots/replay-panel7${MOB ? '-m' : ''}.png`, scale: 'css' });
    const vp = page.viewportSize(); await tapXY({ x: vp.width * 0.4, y: vp.height * 0.55 }); await page.waitForTimeout(300);
  }
  await page.waitForTimeout(1000);
  check('the whole cutscene played, every panel shown (16)', seen.size === 16, [...seen].sort((a, b) => a - b).join(','));
  check('Skip offered on the replay (seen before)', skipShown);
  check('the compass is in the satchel until the trade, traded at panel 13 (index 12)', compassBefore === true && tradedAt === 12, `before=${compassBefore} tradedAt=${tradedAt}`);
  const a = await L.read(page);
  check('after the scene: traded, seen, step arrive; relics byte-identical', a.ch3?.traded === true && a.ch3.seenOpening === true && a.ch3.step === 'arrive' && JSON.stringify(a.relics) === JSON.stringify(before.relics), JSON.stringify(a.ch3));
  await page.evaluate(() => { window.__dive.input.state.enabled = true; });
  await L.setup(page);
  await L.run(page, 3);
  const w = await page.evaluate(() => {
    const c = window.__ch3, D = c.parts.derby, S = c.parts.stallion, R = c.parts.ride, P = window.__dive.P;
    const yours = S.all.filter((x) => x.visible && (x.owner === 'ride' || x.kind === 'yours')).length;
    const wild = S.all.filter((x) => x.visible && x.wild).length;
    const row = c.C.act.rows.find((r) => r.id === 'derby-board');
    return { yours, wild, rideH: !!R.h && R.h.visible, mode: R.mode, ranch: c.ch3.ranch.stallion, board: D.boardMesh.visible, near: row ? row.near({ pos: { x: D.board.x, y: -0.3, z: D.board.z + 1.2 } }) : 'norow', pick: D.choose('crown'), tier: D.tierNow, ribbon: D.state ? null : null, night: D.nightK };
  });
  console.log('AFTER', JSON.stringify(w));
  check('no stallion of yours (the old one gone; the wild herd there)', w.yours === 0 && !w.rideH && w.ranch === null && w.wild > 0, JSON.stringify(w));
  check('the derby board hidden, its mark not offered, a pick refused', !w.board && w.near == null && w.pick === false);
  // Ma Hattie: her hello again, never the board's picks
  const hz = await page.evaluate(() => { const c = window.__ch3, B = window.__b, ha = c.parts.cowboys.folk.hattie.at; B.swim(new B.V(ha.x, -0.5, ha.z - 10), 1, 2.5, 90, 0.35); let k = 0; while (!c.parts.story.open && k < 120) { B.tick(); k++; } return { open: c.parts.story.open, title: document.getElementById('story-title').textContent, pick: !!document.getElementById('ch3-tier-pick'), step: c.ch3.s.step }; });
  check('Ma Hattie greets you again (no derby board picks)', hz.open && hz.title === 'Ma Hattie Marlow' && !hz.pick && hz.step === 'arrive', JSON.stringify(hz));
  await page.screenshot({ path: __dirname + `/shots/replay-hello${MOB ? '-m' : ''}.png`, scale: 'css' });
  L.summary(h);
};
