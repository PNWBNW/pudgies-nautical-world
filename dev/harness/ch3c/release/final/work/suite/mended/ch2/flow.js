// (a mended copy: suite/README.md says why)  The chapter-two playthrough, as phases (used by full.js, and by resume.js which reloads between them).
// Every phase plays with the player's controls only (see lib.js); it reads state, never sets it.
const L = require('./lib.js');
const RIGHT = ['compass', 'tooth', 'horn', 'lens'];

function makeCtx(page, h) {
  const outfit = process.env.OUTFIT === 'scuba' ? 'scuba' : 'snorkel';
  const ctx = { page, h, outfit, fails: [], warns: [], skips: [], steps: [], shots: [], run: L.runner(page), strict: null };
  ctx.fail = (m) => { console.log('FAIL', m); ctx.fails.push(m); process.exitCode = 1; };
  ctx.warn = (m) => { console.log('WARN', m); ctx.warns.push(m); };
  // a missing module is a SKIP while dry-running a team's copy, a FAIL on the integrated build (STRICT=1, or all three found)
  ctx.need = (what, ok) => { if (ok) return true; if (ctx.strict) ctx.fail('missing: ' + what); else { ctx.skips.push(what); console.log('SKIP', what); } return false; };
  ctx.shot = async (name) => { const f = await L.shot(page, name); ctx.shots.push(f); };
  ctx.clock = () => page.evaluate(() => ({ g: window.__dive ? window.__dive.G.time : 0, c: window.__c2 ? window.__c2.t : 0 })).catch(() => ({ g: 0, c: 0 }));
  ctx.step = async (name, fn) => {   // time one milestone: in-game seconds (G.time) and wall seconds
    const a = await ctx.clock(), w0 = Date.now();
    console.log(`\n== ${name}`);
    let r; try { r = await fn(); } catch (e) { ctx.fail(name + ': ' + (e.stack || e)); }
    const b = await ctx.clock(); const air = await page.evaluate(() => { const C = window.__c2; const m = C ? +C.minAir.toFixed(2) : null; return m; });
    const rec = { name, game: +(b.g - a.g).toFixed(1), bot: +(b.c - a.c).toFixed(1), wall: +((Date.now() - w0) / 1000).toFixed(1), minAirSoFar: air };
    ctx.steps.push(rec); console.log('   time', JSON.stringify(rec));
    return r;
  };
  ctx.mods = () => page.evaluate(() => window.__c2 ? Object.fromEntries(Object.entries(window.__c2.mods()).map(([k, v]) => [k, !!v])) : null);
  ctx.s = () => page.evaluate(() => window.__c2.state());
  return ctx;
}

// open the Rime Coast from a fresh save (chapter one done), dive in on the outfit, install the bot
async function open(ctx, { fresh = true, navigate = true } = {}) {
  const { page, h } = ctx;
  if (navigate) await L.openRime(page, h, { outfit: ctx.outfit, fresh });
  if (fresh) await ctx.shot('00-title');
  await L.startDive(page, ctx.outfit);
  const info = await L.install(page, ctx.outfit);
  await page.evaluate(() => { const C = window.__c2; C.wait(0.3); C.hook(); });   // (a frame or two: some builds publish the modules on the first update)
  const m = await ctx.mods();
  if (ctx.strict === null) ctx.strict = !!process.env.STRICT || (m.ch2 && m.pups && m.clam && m.story2);
  const o = await page.evaluate(() => window.__dive.P.outfit);
  if (o !== ctx.outfit) ctx.fail(`dive started on ${o}, wanted ${ctx.outfit}`);
  console.log('modules', JSON.stringify(m), 'strict', !!ctx.strict, 'open-sky cells', info.openCells, 'outfit', o);
  if (!ctx.need('ch2 state', m.ch2)) throw new Error('no ch2 state: nothing to play');
  return m;
}

// 1. Brinewick's opening card: read every page and close it
async function opening(ctx) {
  const { page } = ctx;
  const m = await ctx.mods();
  await page.waitForTimeout(300);
  const up = await page.evaluate(() => !document.getElementById('story').classList.contains('hidden'));
  if (up) await ctx.shot('01-brinewick-card');
  const pages = await L.readCard(page);
  for (const p of pages) console.log(`   card: ${p.title} | ${p.text.slice(0, 110)}${p.text.length > 110 ? '...' : ''}`);
  const s = await ctx.s();
  if (ctx.need('story module (Brinewick card)', m.story2)) {
    if (!pages.length || !/brinewick/i.test(pages[0].title + pages[0].text)) ctx.fail('no Brinewick card on the first Rime dive: ' + JSON.stringify(pages[0] || null));
    const all = pages.map((p) => p.text).join(' ');
    for (const k of ['trembling finger', 'giant', 'curl that remembers', 'glass that holds a sun', 'crowned']) if (!all.includes(k)) ctx.fail('opening card lacks "' + k + '"');
    if (/bring the scuba/i.test(all)) ctx.fail('the card says "bring the scuba suit"');
    if (s.step === 'intro') ctx.fail('step still intro after the opening card');
  }
  console.log('   state', JSON.stringify(s));
  return { pages: pages.length };
}

// 2. the three clues: where the story module put its carvings (else rime.js landmarks.clues), nearest first
async function clues(ctx) {
  const { page, run } = ctx;
  const m = await ctx.mods();
  const list = await page.evaluate(() => {
    const C = window.__c2, m = C.mods(), L = window.__dive.world.landmarks;
    const cv = m.story2 && m.story2.carvings;
    if (cv && cv.length) return cv.map((c) => ({ id: c.id, x: c.at.x, y: c.at.y, z: c.at.z, src: 'story2.carvings' }));
    return (L.clues || []).map((c) => ({ id: c.id, x: c.x, y: c.y + (c.kind === 'stone' ? 2.6 : 0), z: c.z, src: 'landmarks.clues' }));
  });
  console.log('   clue spots', JSON.stringify(list.map((c) => [c.id, ...[c.x, c.y, c.z].map((v) => +v.toFixed(1)), c.src])));
  const left = list.slice(); const res = [];
  let first = true;
  while (left.length) {
    const here = await page.evaluate(() => window.__dive.P.pos.toArray());
    left.sort((a, b) => Math.hypot(a.x - here[0], a.z - here[2]) - Math.hypot(b.x - here[0], b.z - here[2]));
    const c = left.shift();
    const r = await run('clue ' + c.id, (C, d, c) => {
      const P = d.P, V = P.pos.constructor, at = new V(c.x, c.y, c.z);
      const [x, y, z] = C.free(c.x, c.y, c.z, 1.2);
      const ok = C.go(x, y, z, { tol: 1.3, label: 'clue ' + c.id });
      // then closer, if the free spot was not close enough to read it
      if (P.pos.distanceTo(at) > 3.8) C.swim(c.x, c.y, c.z, { tol: 3.5, maxT: 8, label: 'clue ' + c.id + ' (closer)' });
      C.wait(0.4);
      const s = C.state(), dist = +P.pos.distanceTo(at).toFixed(1), depth = +(-P.pos.y).toFixed(1);
      return { ok, dist, depth, got: s.clues.includes(c.id), clues: s.clues, air: +P.air.toFixed(1) };
    }, c);
    console.log('   clue', c.id, JSON.stringify(r));
    if (first) { await ctx.shot('02-clue-' + c.id); first = false; }
    const card = await L.readCard(page);
    if (card[0]) console.log(`   card: ${card[0].title} | ${card[0].text}`);
    if (m.story2 && !r.got) ctx.fail('clue not found: ' + c.id + ' ' + JSON.stringify(r));
    if (!m.story2 && r.dist > 6.5) ctx.fail('clue spot not reached: ' + c.id);
    res.push({ id: c.id, ...r, card: card[0] && card[0].title });
    await run('breathe after clue', (C) => C.breathe());
  }
  const s = await ctx.s();
  if (m.story2 && s.clues.length !== 3) ctx.fail('clues after the round: ' + JSON.stringify(s.clues));
  return res;
}

// 3/5. the pups: swim to the playground, meet them, win objects until `target` are held
async function pups(ctx, { target = 4, label = 'pups', maxT = 900 } = {}) {
  const { page, run } = ctx;
  const m = await ctx.mods();
  if (!ctx.need('pups module', m.pups)) return null;
  const n = await page.evaluate(() => { const p = window.__c2.mods().pups; try { return (p.list || []).length; } catch (_) { return -1; } });
  if (!ctx.need('pups in the water (pups.list has ' + n + ')', n > 0)) return null;
  const s0 = await ctx.s();
  const go = await run('to the pups', (C, d) => {
    const m = C.mods(), list = m.pups.list, P = d.P;
    // the middle of the pod (those holding something), else the playground
    const ok3 = (v) => v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
    const hold = list.filter((p) => p.holds && ok3(p.pos)), src = hold.length ? hold : list.filter((p) => ok3(p.pos));
    const pg = d.world.landmarks.pupsPlayground;
    const c = src.length ? src.reduce((a, p) => a.add(p.pos), new P.pos.constructor()).multiplyScalar(1 / src.length) : new P.pos.constructor(pg.x, pg.y, pg.z);
    if (!src.length) C.notes.push('pups.list has no pup with a position (' + list.length + ' listed): going to the playground');
    const ok = C.surfaceTo(c.x, c.z, 'the pups');
    return { ok, pod: [c.x, c.y, c.z].map((v) => +v.toFixed(1)), near: +m.pups.near(P).toFixed(1) };
  });
  console.log('   to the pod', JSON.stringify(go));
  const wins0 = await page.evaluate(() => window.__c2.watch.wins.length);
  let shotDone = false;
  const r = await L.chase(page, { until: `s.held.length >= ${target}`, maxT, task: label });
  console.log('   chase', JSON.stringify(r));
  const s = await ctx.s();
  const w = await page.evaluate((k) => { const C = window.__c2, m = C.mods(), st = m.pups.stats || null; return { wins: C.watch.wins.slice(k), watch: { ...C.watch, wins: undefined }, stats: st && { hits: st.hits, passes: st.passes, catches: st.catches, fumbles: st.fumbles, dodges: st.dodges, wins: (st.wins || []).map((x) => x.id + ':' + x.how) }, met: C.mods().ch2.s.met }; }, wins0);
  for (const e of w.wins) console.log(`   won ${e.arg} by ${e.how}${e.pupsHow ? ' (pups.js: ' + e.pupsHow + ')' : ''} at t=${e.t} air ${e.air} ${JSON.stringify(e.at)}`);
  if (!shotDone) { await ctx.shot(`03-${label}`); shotDone = true; }
  if (s.held.length < target) ctx.fail(`${label}: held ${s.held.length} of ${target} after ${r.secs} s (${r.result})`);
  if (m.story2 && !s.met) ctx.fail('never met the pups');
  const cards = await L.readCard(page); if (cards[0]) console.log(`   card: ${cards[0].title}`);
  await run('breathe after the pups', (C) => C.breathe());
  return { ...r, held: s.held, wins: w.wins.map((e) => ({ id: e.arg, how: e.how, pupsHow: e.pupsHow, t: e.t })), watch: w.watch, stats: w.stats };
}

// 4/6. the clam: swim to it, wait for the tray, tap the objects in `order`
async function clam(ctx, order, label) {
  const { page, run } = ctx;
  const m = await ctx.mods();
  if (!ctx.need('clam module', m.clam)) return null;
  const a = await run('to the clam', (C, d) => {
    const m = C.mods(), P = d.P, V = P.pos.constructor, Lc = d.world.landmarks.clam;
    const c = m.clam.pos ? m.clam.pos.clone() : new V(Lc.x, Lc.y, Lc.z);
    const face = m.clam.face ? m.clam.face.clone().setY(0).normalize() : new V(0, 0, 1);
    const [x, y, z] = C.free(c.x + face.x * 4, c.y + 2.6, c.z + face.z * 4, 1.0);
    C.breathe();
    const ok = C.go(x, y, z, { tol: 0.9, label: 'clam' });
    // stop and hover: the tray comes up when close and slow
    C.bot = true; C.thr = 0; let T = 0;
    while (!m.clam.trayOpen && T < 6) { C.aim(c, 0.2); C.tick(1 / 30); T += 1 / 30; }
    C.bot = false;
    return { ok, tray: !!m.clam.trayOpen, waited: +T.toFixed(1), dh: +Math.hypot(P.pos.x - c.x, P.pos.z - c.z).toFixed(1), dy: +(P.pos.y - c.y).toFixed(1), air: +P.air.toFixed(1), held: C.state().held };
  });
  console.log('   at the clam', JSON.stringify(a));
  if (!a.tray) { ctx.fail(label + ': the tray did not come up ' + JSON.stringify(a)); return a; }
  await ctx.shot(`04-${label}-tray`);
  const taps = [];
  for (const id of order) {
    const sel = L.SEL.tile(id);
    let ok = await page.$(sel) ? await L.tapSel(page, sel) : false;
    if (!ok) {   // the tile's index -> a number key
      const i = await page.evaluate((id) => (window.__c2.state().held || []).indexOf(id), id);
      if (i >= 0) { await page.keyboard.press(String(i + 1)); ok = 'key ' + (i + 1); }
    }
    await page.evaluate(() => window.__c2.wait(0.35));
    taps.push([id, ok, (await ctx.s()).placed.length]);
  }
  console.log('   taps', JSON.stringify(taps));
  const after = await run('clam check', (C, d) => {
    // wait for the check: the clam answers once the fourth has landed (wrong: a snap and the scatter in about 1.3 s;
    // right: the sockets light one by one and it opens in about 6 s)
    const m = C.mods(); let T = 0;
    C.bot = true; C.thr = 0;
    while (T < 12) { C.tick(1 / 30); T += 1 / 30; const s = m.ch2.s; if (T > 1 && (s.held.length === 0 || (m.clam.open && !/right|wrong/.test(m.clam.phase || '')))) break; }
    C.wait(1.2);
    const objs = m.pups ? m.pups.objects.map((o) => o.id + ':' + o.state) : null;
    return { s: C.state(), open: !!m.clam.open, phase: m.clam.phase || null, objs, air: +d.P.air.toFixed(1), waited: +T.toFixed(1) };
  });
  console.log('   after', JSON.stringify(after));
  return { ...a, taps, after };
}

async function wrongTry(ctx, { breathe = true } = {}) {
  const s0 = await ctx.s();
  const order = ['tooth', 'compass', 'horn', 'lens'].filter((x) => s0.held.includes(x));
  const r = await clam(ctx, order, 'wrong');
  if (!r || !r.after) return r;
  const s = r.after.s;
  await ctx.shot('05-wrong-scatter');
  if (s.held.length) ctx.fail('after a wrong try held is not empty: ' + JSON.stringify(s.held));
  if (s.wrong !== s0.wrong + 1) ctx.fail(`wrong tries ${s.wrong}, expected ${s0.wrong + 1}`);
  if (s.placed.length) ctx.fail('placed not cleared after a wrong try');
  if (r.after.open) ctx.fail('clam open after a wrong order');
  if (r.after.objs) { const back = r.after.objs.filter((x) => !/:won$/.test(x)); if (back.length !== 4) ctx.fail('objects not back with the pups: ' + r.after.objs.join(' ')); }
  if (breathe) await ctx.run('breathe after the snap', (C) => C.breathe());
  return r;
}

async function rightTry(ctx) {
  const { page, run } = ctx;
  const r = await clam(ctx, RIGHT, 'right');
  if (!r || !r.after) return r;
  if (!r.after.open) { ctx.fail('clam not open after the right order ' + JSON.stringify(r.after)); return r; }
  await ctx.shot('06-clam-open');
  const k = await run('the key', (C, d) => {
    const m = C.mods(), P = d.P, V = P.pos.constructor, Lc = d.world.landmarks.clam;
    const key = m.clam.keyPos ? m.clam.keyPos.clone() : new V(Lc.x, Lc.y + 1.2, Lc.z);
    let T = 0; const ok = C.swim(key.x, key.y + 0.3, key.z, { tol: 1.2, maxT: 12, label: 'key' });
    C.bot = true; C.thr = 0;
    while (!C.state().key && T < 4) { C.aim(key, 0.3); C.tick(1 / 30); T += 1 / 30; }
    C.wait(2.0);   // the key flies to the beak, then its card
    C.bot = false;
    return { ok, key: C.state().key, done: C.state().done, air: +P.air.toFixed(1), paused: d.G.paused };
  });
  console.log('   key', JSON.stringify(k));
  if (!k.key) ctx.fail('the key was not taken');
  await page.waitForTimeout(300);
  const kc = await page.evaluate((S) => { const e = document.querySelector(S.keyCard); return e && !e.classList.contains('hidden') ? e.innerText.replace(/\s+/g, ' ') : null; }, L.SELJ);
  if (kc) { await ctx.shot('07-key-card'); console.log('   key card:', kc.slice(0, 160)); await L.tapSel(page, L.SEL.keyGo); await page.waitForTimeout(400); }
  else ctx.fail('no key card');
  const end = await page.evaluate((S) => { const e = document.querySelector(S.ending); return e && !e.classList.contains('hidden') ? e.innerText.replace(/\s+/g, ' ') : null; }, L.SELJ);
  if (end) { await ctx.shot('08-ending'); console.log('   ending:', end.slice(0, 260)); await L.tapSel(page, L.SEL.endingGo); await page.waitForTimeout(300); }
  else ctx.fail('no chapter-two ending screen');
  const fin = await page.evaluate(() => { const d = window.__dive; let sv = null; try { sv = JSON.parse(localStorage.getItem('deep-breath-v1')); } catch (_) {} return { paused: d.G.paused, saved: sv && sv.ch2, relics: sv && sv.relics }; });
  console.log('   saved', JSON.stringify(fin));
  if (!fin.saved || !fin.saved.done || !fin.saved.key) ctx.fail('save does not say chapter two is done');
  if (fin.paused) ctx.fail('game still paused after closing the ending');
  const up = await run('up after the ending', (C, d) => ({ how: C.breathe(), air: +d.P.air.toFixed(1) }));
  console.log('   breathe after the ending', JSON.stringify(up));
  return { ...r, key: k, ending: !!end };
}

async function summary(ctx) {
  const { page, h } = ctx;
  const s = await page.evaluate(() => { const C = window.__c2, d = window.__dive; return { gameTime: +d.G.time.toFixed(1), botTime: +C.t.toFixed(1), minAir: +C.minAir.toFixed(2), minAirAt: C.minAirAt, floats: C.floats, stings: C.stings, outfitBad: C.outfitBad, inRock: C.inRock, dashes: C.dashes, notes: C.notes.slice(0, 12), legs: C.legs, cards: C.cards, events: C.events.map((e) => e.ev + (e.arg != null ? ':' + e.arg : '') + '@' + e.t), watch: { ...C.watch, wins: C.watch.wins.map((w) => w.arg + ':' + w.how) }, stats: (() => { const p = C.mods().pups; const st = p && p.stats; return st ? { hits: st.hits, passes: st.passes, catches: st.catches, fumbles: st.fumbles, dodges: st.dodges } : null; })(), state: C.state() }; });
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  return { ...s, errors: errs.length, errorList: errs.slice(0, 5) };
}

module.exports = { makeCtx, open, opening, clues, pups, clam, wrongTry, rightTry, summary, RIGHT };
