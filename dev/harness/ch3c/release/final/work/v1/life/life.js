// A real old save: a life begun on the LIVE game (chapters 1 and 2) and carried into the release build.
//   LIVE:  GAME_ROOT=/home/user/deep-dive MODE=live1|live2|live3 node harness.js life.js   writes saves/A,B,C.json (all of localStorage, as the game left it)
//   BUILD: GAME_ROOT=<build> MODE=A|B|C node harness.js life.js      A = mid chapter 1, B = mid chapter 2, C = both done
const fs = require('fs');
const D = __dirname + '/', S = '/tmp/claude-0/s/926375762468/scratchpad/';
const F = require(S + 'ch3c/release/final/work/suite/mended/ch2/flow.js'), L = require(S + 'ch3c/release/final/work/suite/mended/ch2/lib.js'), B = require(S + 'ch3b/part3/lib.js');
const M = process.env.MODE;
module.exports = async (page, h) => {
  let bad = 0; const ok = (c, m, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c && !process.env.V ? '' : '  ' + x)); if (!c) { bad++; process.exitCode = 1; } };
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const ready = () => page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  const all = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
  const keep = async (n) => { const a = await all(); fs.writeFileSync(D + 'saves/' + n + '.json', JSON.stringify(a, null, 1)); console.log('kept', n, JSON.stringify(a).slice(0, 1500)); };
  const put = async (n) => { const a = JSON.parse(fs.readFileSync(D + 'saves/' + n + '.json')); await page.goto(new URL(h.url).origin + '/style.css'); await page.evaluate((a) => { localStorage.clear(); for (const k in a) localStorage.setItem(k, a[k]); }, a); await page.goto(h.url); await ready(); await page.waitForTimeout(1200); return a; };
  const shot = (n) => page.screenshot({ path: D + 'shots/' + M + (process.argv.includes('--mobile') ? '-m' : '') + '-' + n + '.png' });
  const st = () => page.evaluate(() => { const d = window.__dive; return { step: d.story.step, done: d.story.done, score: d.G.score, shells: d.G.shells, counts: Object.fromEntries(Object.entries(d.G.counts).filter(([k, v]) => v)), records: Object.fromEntries(Object.entries(d.G.records).filter(([k, v]) => v)), outfit: d.G.chosen }; });
  const cards = () => page.evaluate(() => [...document.querySelectorAll('.map-card')].map((c) => c.dataset.map + ':' + (c.classList.contains('locked') ? 'locked' : 'open') + ':' + c.querySelector('.msub').textContent).join(' | '));
  const ff = (s) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__dive.step(1 / 60); }, Math.round(s * 60));
  const hide = () => page.evaluate(() => { const s = document.getElementById('story'); s.classList.add('hidden'); });
  // chapter one, echo i (placed beside it, as t4 does; the lantern fish is dashed for, the kelp echo rung loose)
  const echo = (i) => page.evaluate((i) => {
    const d = window.__dive, P = d.P; P.air = 30; P.floatUp = false; document.getElementById('story').classList.add('hidden');
    const go = (n) => { for (let k = 0; k < n; k++) { P.air = Math.max(P.air, 25); d.step(1 / 60); } };
    if (i === 1) { for (let k = 0; k < 8; k++) { const f = d.fish.fish.find((f) => f.quest && !f.dead); if (!f) break; P.pos.copy(f.pos); P.pos.z -= 3; P.yaw = 0; P.pitch = 0; P.cool = 0; f.immune = 0; const a = d.input.state.a; a.pressed = true; a.down = false; a.released = true; go(40); } }
    else {
      const t = d.story.target; let best = null; const back = i === 2 ? 4.2 : 3.5;
      for (let k = 0; k < 16; k++) { const a = k * 0.3927, p = t.clone(); p.x += Math.sin(a) * back; p.z += Math.cos(a) * back; const c = d.world.solidDist(p); if (!best || c > best.c) best = { p, c, a }; }
      P.pos.copy(best.p); P.vel.set(0, 0, 0); P.yaw = best.a + Math.PI; P.pitch = 0; P.stunT = 0; go(20);
      if (i === 2) { P.bubbleCd = 0; d.input.state.b.pressed = true; go(70); }
      P.pos.copy(d.story.target); P.vel.set(0, 0, 0); go(10);
    }
    return { step: d.story.step, done: d.story.done };
  }, i);
  const fishFor = (n) => page.evaluate((n) => {   // ordinary fish: behind one, DASH
    const d = window.__dive, P = d.P, got = [];
    for (let t = 0; t < n * 6 && got.length < n; t++) { const c0 = JSON.stringify(d.G.counts); const f = d.fish.fish.filter((f) => !f.dead && !f.quest && f.pos.y > -14)[(t * 7) % 40]; if (!f) continue;
      P.pos.copy(f.pos); P.pos.z -= 3; P.yaw = 0; P.pitch = 0; P.cool = 0; P.air = 30; f.immune = 0; const a = d.input.state.a; a.pressed = true; a.down = false; a.released = true; for (let i = 0; i < 40; i++) d.step(1 / 60);
      if (JSON.stringify(d.G.counts) !== c0) got.push(f.sp.id); }
    return got; }, n);
  const shells = (n) => page.evaluate((n) => { const d = window.__dive, P = d.P; for (const s of d.world.shells.slice(0, n)) { P.pos.set(s.home.x, s.home.y + 0.3, s.home.z); P.vel.set(0, 0, 0); P.air = 30; for (let i = 0; i < 20; i++) d.step(1 / 60); } return d.G.shells; }, n);
  const go = async () => { await L.tapSel(page, '#start'); await page.waitForTimeout(700); };
  const endOne = async () => { await ff(2.5); await page.waitForTimeout(400); const e = await page.evaluate(() => !document.getElementById('ending').classList.contains('hidden')); ok(e, "chapter one's ending screen"); await shot('ch1-ending'); await page.click('#ending-close'); await page.waitForTimeout(300); };
  const ctx = F.makeCtx(page, h); ctx.strict = true; ctx.outfit = 'snorkel'; const openRime = async () => { await F.open(ctx, { fresh: false, navigate: false }); };
  // (the new species of chapter 3 are added at 0 / not seen: anything else that differs counts)
  const sub = (x, y) => x && typeof x === 'object' && !Array.isArray(x) && y && typeof y === 'object' ? Object.keys({ ...x, ...y }).every((k) => k in x ? JSON.stringify(x[k]) === JSON.stringify(y[k]) : !y[k]) : JSON.stringify(x) === JSON.stringify(y);
  const same = (a, b, skip = []) => Object.keys(a).filter((k) => !skip.includes(k) && !sub(a[k], b[k]));

  if (M === 'live1') {
    await page.goto(h.url); await ready(); await page.waitForTimeout(800); await go(); await ff(4);
    console.log('e1', JSON.stringify(await echo(0))); await ff(8);
    console.log('fish', await fishFor(6), 'shells', await shells(12));
    console.log('e2', JSON.stringify(await echo(1))); await ff(9);
    await page.evaluate(() => { const g = document.getElementById('ghost') || document.querySelector('[id*=ghost]'); g && g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }); await ff(8);
    const s = await st(); ok(s.step === 2, 'live: two echoes found', JSON.stringify(s)); await page.waitForTimeout(300); await page.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await keep('A'); }
  if (M === 'live2') {
    await put('A'); await go(); for (const i of [2, 3, 4]) { console.log('e', JSON.stringify(await echo(i))); await ff(i < 4 ? 9 : 1); } await endOne();
    await keep('A2'); await page.evaluate(() => localStorage.setItem('deep-breath-map', 'rime')); await page.goto(h.url); await ready(); await page.waitForTimeout(800);
    await openRime(); await F.opening(ctx); await F.clues(ctx); await F.pups(ctx, { target: 2, label: 'live-two' }); await page.evaluate(() => window.__c2.wait(0.5)); ok(ctx.fails.length === 0, 'live chapter 2 to two objects', ctx.fails.join()); await keep('B'); }
  if (M === 'live3') {
    await put('B'); await openRime(); await L.readCard(page); await F.pups(ctx, { target: 4, label: 'live-four' }); await F.rightTry(ctx); ok(ctx.fails.length === 0, 'live chapter 2 finished', ctx.fails.join()); await page.waitForTimeout(500); await keep('C'); }

  if (M === 'A' || M === 'B' || M === 'C') {
    const a = await put(M), old = JSON.parse(a['deep-breath-v1']); const now = await all();
    ok(now['deep-breath-v1'] === a['deep-breath-v1'], 'the old save is byte for byte the same after the title loads'); ok(now['deep-breath-map'] === a['deep-breath-map'], 'the map it was on');
    console.log('title', await cards()); await shot('title'); const s0 = await st();
    ok(s0.score === old.score && s0.shells === old.shells && Object.entries(s0.counts).every(([k, v]) => old.counts[k] === v) && Object.entries(old.counts).every(([k, v]) => !v || s0.counts[k] === v), 'score, shells and catches carried over', JSON.stringify(s0));
    ok(s0.outfit === old.outfit, 'the outfit');
    if (M === 'A') {
      await go(); await ff(3); const s = await st(); ok(s.step === 2 && !s.done, 'chapter one goes on at echo three', JSON.stringify(s));
      const q = await page.evaluate(() => ({ g: (document.querySelector('[id*=ghost]') || {}).textContent, q: document.getElementById('quest').textContent, t: document.getElementById('story-title').textContent + ': ' + document.getElementById('story-text').textContent })); console.log(JSON.stringify(q), 'old hints', old.story.hints); await shot('dive');
      ok((await page.evaluate(() => window.__dive.story.saveState().hints)) === old.story.hints, 'the ghost hints used so far kept');
      for (const i of [2, 3, 4]) { const r = await echo(i); console.log('echo', i + 1, JSON.stringify(r)); ok(i < 4 ? r.step === i + 1 : r.done, 'echo ' + (i + 1)); await ff(i < 4 ? 9 : 1); } await endOne();
      console.log('after', await cards()); ok(/rime:open/.test(await cards()), 'the Rime Coast opens');
      await page.evaluate(() => { const d = window.__dive, P = d.P; P.yaw = Math.PI; for (const [x, y, z, n] of [[60, -3, 60, 60], [2, -1.2, 18, 30]]) for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 60); } });
      await page.waitForTimeout(300); ok(await page.evaluate(() => !document.getElementById('brinewick').classList.contains('hidden')), "Old Brinewick's card at the Berg"); await shot('brinewick');
      await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.click('#brine-go')]); await ready(); await page.waitForTimeout(800); await openRime(); const o = await F.opening(ctx); ok(o.pages > 0 && !ctx.fails.length, "chapter two's opening card", ctx.fails.join()); await shot('rime'); }
    if (M === 'B') {
      await openRime(); const cs = await ctx.s(); await shot('dive'); ok(JSON.stringify([...cs.held].sort()) === JSON.stringify([...old.ch2.held].sort()) && cs.clues.length === 3 && cs.met && cs.step === old.ch2.step, 'chapter two goes on with two objects', JSON.stringify(cs));
      const c0 = await L.readCard(page); ok(!c0.some((c) => /brinewick reads/i.test(c.title)), 'the opening card stays read', JSON.stringify(c0)); await F.pups(ctx, { target: 4, label: 'four' }); await F.wrongTry(ctx); await F.pups(ctx, { target: 4, label: 'again' }); await F.rightTry(ctx); ok(!ctx.fails.length, 'chapter two finished: four objects, a wrong order, the key, the ending', ctx.fails.join(' | ')); await shot('end'); }
    if (M === 'B' || M === 'C') {
      // on to chapter three, as a player: the title's Waterville card, the opening, the first dive, Ma Hattie's hello
      const before = JSON.parse((await all())['deep-breath-v1']);
      if (M === 'B') { await page.goto(h.url); await ready(); await page.waitForTimeout(1000); }
      console.log('title', await cards()); ok(/waterville:open/.test(await cards()), 'Waterville is open'); await shot('title-ch3');
      await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.click('[data-map=waterville]')]); await ready(); await page.waitForTimeout(1200); await shot('waterville-title');
      ok((await all())['deep-breath-v1'] === JSON.stringify(before) || same(before, JSON.parse((await all())['deep-breath-v1'])).length === 0, 'the save is unchanged on the Waterville title');
      await L.tapSel(page, '#start'); await B.waitStills(page, 60000); await shot('opening'); await B.tapTo(page, Infinity, 300);
      await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys && window.__dive.G.mode !== 'cutscene', null, { timeout: 60000 }); await page.waitForTimeout(1500);
      const r = await page.evaluate(() => { const d = window.__dive, P = d.P, f = window.__ch3.parts.cowboys.folk.hattie; let n = 0; const st = window.__ch3.parts.story; while (!st.open && n++ < 2400) { const dx = f.spot.x - P.pos.x, dz = f.spot.z - P.pos.z, q = Math.hypot(dx, dz); P.yaw = Math.atan2(dx, dz); P.pitch = Math.atan2(-0.4 - P.pos.y, Math.max(1, q)); d.input.state.enabled = true; const poll = d.input.poll; d.input.poll = () => { d.input.state.moveY = q > 3 ? 1 : 0; d.input.state.moving = q > 3; }; d.step(1 / 30); d.input.poll = poll; } return { open: st.open, who: st.speaker, step: window.__ch3.ch3.s.step, text: document.getElementById('story-text').textContent.slice(0, 80), outfit: P.outfit }; });
      ok(r.open && r.who === 'hattie', "Ma Hattie's hello after the opening", JSON.stringify(r)); await page.waitForTimeout(300); await shot('hattie');
      const s = JSON.parse((await all())['deep-breath-v1']); const d = same(before, s, ['relics', 'look', 'outfit']); ok(d.length === 0, 'every chapter 1 and 2 field of the save as it was', d.map((k) => k + ': ' + JSON.stringify(before[k]) + ' -> ' + JSON.stringify(s[k])).join(' ; ').slice(0, 600));
      ok(Object.entries(before.relics || {}).every(([k, v]) => JSON.stringify(s.relics[k]) === JSON.stringify(v)), 'the treasures kept', JSON.stringify([before.relics, s.relics]));
      // and back to chapters one and two: both titles, both dive
      for (const m of ['reef', 'rime']) { await page.evaluate((m) => localStorage.setItem('deep-breath-map', m), m); await page.goto(h.url); await ready(); await page.waitForTimeout(900); await go(); await L.readCard(page); await page.waitForTimeout(500); const q = await page.evaluate(() => ({ map: window.__dive.mapId, mode: window.__dive.G.mode, done: window.__dive.G.chapterOne })); ok(q.map === m && q.mode === 'play', 'back to ' + m, JSON.stringify(q)); await shot('back-' + m); }
    }
  }
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l)); ok(errs.length === 0, 'no page errors', errs.slice(0, 3).join());
  console.log(`RESULT ${bad ? 'FAIL' : 'PASS'} (${bad} failed)`);
};
