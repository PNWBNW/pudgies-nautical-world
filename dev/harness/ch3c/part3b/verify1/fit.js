// verify1: title fit with a replay armed (by a real tap), badges vs names, confirm words. Own checks.
const L = require('../lib.js');
const MUST = [[667, 375], [844, 390], [1280, 720]];
const EXTRA = [[568, 320], [740, 360], [932, 430], [1024, 768], [390, 844], [360, 640]];
const snap = () => {
  const T = document.getElementById('title');
  const rd = (v) => Math.round(v * 10) / 10;
  const box = (e) => { const r = e.getBoundingClientRect(); return [rd(r.left), rd(r.top), rd(r.right), rd(r.bottom)]; };
  const armed = document.querySelector('#replays .replay.armed');
  const all = [...T.querySelectorAll('*')].filter((e) => !(e.closest('.replay') && !e.classList.contains('replay')) && getComputedStyle(e).display !== 'none' && !e.closest('svg *'));
  const rects = all.map((e, i) => [i + ':' + e.tagName + '#' + (e.id || e.className && String(e.className.baseVal ?? e.className).slice(0, 20)), box(e)]);
  const s = document.getElementById('start'), sr = s.getBoundingClientRect();
  const inView = (r) => r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5;
  const mx = (sr.left + sr.right) / 2, my = (sr.top + sr.bottom) / 2; const pts = [[sr.left + 4, my], [sr.right - 4, my], [mx, sr.top + 3], [mx, sr.bottom - 3], [mx, my], [sr.left + sr.width * 0.2, sr.top + 6], [sr.left + sr.width * 0.8, sr.bottom - 6]];
  const startHit = pts.every(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e === s || s.contains(e)); });
  const out = { vw: innerWidth, vh: innerHeight, start: box(s), startIn: inView(sr), startHit, scroll: [T.scrollHeight - T.clientHeight, T.scrollTop, document.documentElement.scrollHeight - innerHeight], rects,
    reps: [...document.querySelectorAll('#replays .replay:not(.hidden)')].map((b) => b.dataset.ch), hat: !document.getElementById('hat-toggle').hidden, font: document.fonts.check('16px Fredoka') };
  if (armed) {
    const q = armed.querySelector('.rtxt'), r = q.getBoundingClientRect();
    const rg = document.createRange(); rg.selectNodeContents(q); const g = [...rg.getClientRects()];
    const glyphIn = g.length > 0 && g.every((c) => c.left >= r.left - 0.5 && c.right <= r.right + 0.5 && c.top >= r.top - 0.5 && c.bottom <= r.bottom + 0.5 && c.left >= 0 && c.right <= innerWidth && c.top >= 0 && c.bottom <= innerHeight);
    const qx = (r.left + r.right) / 2, qy = (r.top + r.bottom) / 2; const qp = [[r.left + 4, qy], [r.right - 4, qy], [qx, r.top + 3], [qx, r.bottom - 3], [qx, qy], [r.left + r.width * 0.15, r.top + 5], [r.left + r.width * 0.85, r.bottom - 5]];
    const qTop = qp.every(([x, y]) => { const e = document.elementFromPoint(x, y); return e && armed.contains(e); });
    const hit = !(r.right <= sr.left || r.left >= sr.right || r.bottom <= sr.top || r.top >= sr.bottom);
    const cs = getComputedStyle(q);
    // what the question lies over (other tappable things)
    const covers = [...T.querySelectorAll('button')].filter((b) => b !== armed && getComputedStyle(b).display !== 'none' && !b.classList.contains('hidden')).filter((b) => { const c = b.getBoundingClientRect(); return c.width && !(r.right <= c.left || r.left >= c.right || r.bottom <= c.top || r.top >= c.bottom); }).map((b) => b.id || b.dataset.map || 'replay' + b.dataset.ch || b.className);
    out.ask = { ch: armed.dataset.ch, text: q.textContent, name: armed.textContent.trim(), r: box(q), in: inView(r), glyphIn, qTop, hit, gap: rd(sr.top - r.bottom), px: cs.fontSize, lines: new Set(g.map((c) => Math.round(c.top))).size, covers, clipped: q.scrollHeight > q.clientHeight + 1 || q.scrollWidth > q.clientWidth + 1 };
  }
  // badges vs names
  const bad = [];
  for (const c of document.querySelectorAll('.map-card')) {
    const cr = c.getBoundingClientRect();
    const texts = [...c.querySelectorAll('.mname, .msub')].filter((t) => getComputedStyle(t).display !== 'none');
    for (const t of texts) {
      const rg = document.createRange(); rg.selectNodeContents(t);
      for (const g of rg.getClientRects()) {
        if (g.left < cr.left || g.right > cr.right || g.top < cr.top || g.bottom > cr.bottom) bad.push(`${c.dataset.map} ${t.className} outside card`);
        for (const b of c.querySelectorAll('.mdone, .mlock')) { if (getComputedStyle(b).display === 'none') continue; const br = b.getBoundingClientRect();
          const w = Math.min(br.right, g.right) - Math.max(br.left, g.left), h = Math.min(br.bottom, g.bottom) - Math.max(br.top, g.top);
          if (w > 0 && h > 0) bad.push(`${c.dataset.map} ${b.classList[0]} over ${t.className} ${w.toFixed(1)}x${h.toFixed(1)}`); }
      }
      if (t.scrollWidth > t.clientWidth + 1) bad.push(`${c.dataset.map} ${t.className} cut (${t.scrollWidth}>${t.clientWidth})`);
    }
    for (const b of c.querySelectorAll('.mdone, .mlock')) { if (getComputedStyle(b).display === 'none') continue; const br = b.getBoundingClientRect();
      if (!inView(br)) bad.push(`${c.dataset.map} badge off screen`);
      // badge over a neighbour card's text?
      for (const c2 of document.querySelectorAll('.map-card')) if (c2 !== c) for (const t of c2.querySelectorAll('.mname, .msub')) { const rg = document.createRange(); rg.selectNodeContents(t); for (const g of rg.getClientRects()) { const w = Math.min(br.right, g.right) - Math.max(br.left, g.left), h = Math.min(br.bottom, g.bottom) - Math.max(br.top, g.top); if (w > 0 && h > 0) bad.push(`${c.dataset.map} badge over ${c2.dataset.map}'s ${t.className}`); } }
      // the badge is really painted on top at its centre
      const e = document.elementFromPoint((br.left + br.right) / 2, (br.top + br.bottom) / 2); if (!armed && !(e && (e === b || b.contains(e) || c.contains(e)))) bad.push(`${c.dataset.map} badge hidden under ${e && (e.id || e.className)}`);
    }
  }
  out.badges = [...document.querySelectorAll('.map-card .mdone, .map-card .mlock')].filter((b) => getComputedStyle(b).display !== 'none').length;
  out.bad = bad;
  return out;
};
module.exports = async (page, h) => {
  const { check } = L;
  const mobile = process.argv.includes('--mobile');
  const tap = (x, y) => mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  const relics = { ...L.RELICS2, hat: true, saddle: true, bridle: true };
  const all = L.ch2Done({ ch3: { step: 'done', seenOpening: true, traded: true, done: true }, relics: { ...relics, ribbon: true }, completed: { ch1: true, ch2: true, ch3: true } });
  const started = L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true }, relics });
  const two = { score: 500, shells: 9, story: { ...L.CH1 }, shellIds: [1, 2], rimeShellIds: [3], completed: { ch1: true }, ch2: { step: 'pups', clues: ['c1'], met: true, held: ['compass'], placed: [], wrong: 0, key: false, done: false }, relics: { compass: true } };
  const one = { score: 10, shells: 1, story: { step: 2, done: false, hints: 0 }, shellIds: [1] };
  let cases = [['fresh', L.ch2Done(), 'waterville', 2], ['all-done', all, 'waterville', 3], ['all-done', all, 'rime', 3], ['all-done', all, 'reef', 3], ['started', started, 'waterville', 3], ['two', two, 'rime', 2], ['one', one, 'reef', 1]];
  if (process.env.CASE) cases = cases.filter((c) => c[0] === process.env.CASE);
  const texts = {};
  for (const [name, save, map, nrep] of cases) {
    await L.goto(page, h, save, map);
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 5000))])); await page.waitForTimeout(name === 'fresh' ? 4500 : 300);   // (fresh: the opening's preload has made its player behind the title)
    if (name === 'fresh') console.log('  fresh: #stills in the page: ' + await page.evaluate(() => { const e = document.getElementById('stills'); return e ? `yes, hidden=${e.hidden}, display=${getComputedStyle(e).display}` : 'no'; }));
    for (const [w, hh] of MUST.concat(process.env.QUICK ? [] : EXTRA)) {
      const must = MUST.some((m) => m[0] === w && m[1] === hh), tag = `${name}@${map} ${w}x${hh}`;
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(350);
      await page.evaluate(() => { window.__dive.armReplay(null); document.getElementById('title').scrollTop = 0; });
      const base = await page.evaluate(snap);
      if (base.reps.length !== nrep) check(`${tag}: ${nrep} replays showing`, false, JSON.stringify(base.reps));
      const ck = (n, ok, info) => { if (must) check(n, ok, info); else if (!ok) console.log('NOTE (extra size) ' + n + '  ' + (info || '')); };
      ck(`${tag}: unarmed, Dive in fully on screen and tappable, no scroll`, base.startIn && base.startHit && base.scroll[0] <= 1 && base.scroll[2] <= 1, JSON.stringify([base.start, base.scroll, base.hat, base.font]));
      ck(`${tag}: no badge over a name, names inside cards (${base.badges} badges)`, base.bad.length === 0, base.bad.join('; '));
      if (must && !mobile && (name === 'all-done' && map === 'rime' || name === 'two')) await page.screenshot({ path: `${__dirname}/shots/${name}-${map}-${w}x${hh}.png` });
      for (const ch of base.reps) {
        const bb = await page.evaluate((ch) => { const r = document.querySelector(`#replays .replay[data-ch="${ch}"]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.top, r.bottom]; }, ch);
        if (bb[2] < 0 || bb[3] > hh) { console.log(`NOTE ${tag}: replay ${ch} button itself is off screen (${bb}), scrolling to it`); await page.evaluate((ch) => document.querySelector(`#replays .replay[data-ch="${ch}"]`).scrollIntoView({ block: 'nearest' }), ch); await page.waitForTimeout(100); continue; }
        await tap(bb[0], bb[1]); await page.waitForTimeout(250);
        const a = await page.evaluate(snap);
        if (!a.ask) { check(`${tag}: a tap arms replay ${ch}`, false); continue; }
        texts[ch] = a.ask.text;
        const moved = []; for (let i = 0; i < base.rects.length; i++) { const A = base.rects[i], B = a.rects[i]; if (!B || A[1].some((v, k) => Math.abs(v - B[1][k]) > 0.11)) moved.push(A[0] + ' ' + A[1] + ' -> ' + (B && B[1])); }
        if (base.rects.length !== a.rects.length) moved.push(`count ${base.rects.length} -> ${a.rects.length}`);
        ck(`${tag}: replay ${ch} armed: Dive in fully on screen, tappable, no scroll`, a.startIn && a.startHit && a.scroll[0] <= 1 && a.scroll[1] === 0 && a.scroll[2] <= 1, JSON.stringify([a.start, a.scroll]));
        ck(`${tag}: replay ${ch} armed: nothing on the title moved`, moved.length === 0, moved.slice(0, 4).join(' | '));
        ck(`${tag}: replay ${ch} armed: the question is whole, on screen, on top, clear of Dive in`, a.ask.in && a.ask.glyphIn && a.ask.qTop && !a.ask.hit && !a.ask.clipped, JSON.stringify(a.ask));
        ck(`${tag}: replay ${ch} armed: still no badge over a name`, a.bad.length === 0, a.bad.join('; '));
        if (must && name === 'all-done' && map === 'rime') console.log(`  info ${tag} armed ${ch}: q ${a.ask.r} ${a.ask.px} ${a.ask.lines} lines, gap to Dive in ${a.ask.gap}, covers ${a.ask.covers}`);
        if (must && !mobile && (name === 'all-done' && map === 'rime' || name === 'two' || name === 'one')) await page.screenshot({ path: `${__dirname}/shots/${name}-${map}-${w}x${hh}-armed${ch}.png` });
        if (must && mobile && name === 'all-done' && map === 'rime' && ch === '2') await page.screenshot({ path: `${__dirname}/shots/m-${name}-${map}-${w}x${hh}-armed${ch}.png` });
        await page.evaluate(() => window.__dive.armReplay(null)); await page.waitForTimeout(60);
      }
    }
  }
  if (!process.env.CASE) check('confirm 3 names the hat, saddle, bridle and ribbon', /the hat, saddle, bridle and ribbon stay/.test(texts[3] || ''), texts[3]);
  if (!process.env.CASE) check('confirm 1 and 2 as before', texts[1] === "Tap again to replay chapter one: its story and the reef's fish start over" && texts[2] === "Tap again to replay chapter two: its story and the Rime Coast's fish start over (relics stay, as keepsakes)", JSON.stringify(texts));
  // journal's replay on Waterville says the same words
  // the 4 s timeout, real: arm, wait, label back, nothing moved
  await L.goto(page, h, all, 'rime'); await page.setViewportSize({ width: 667, height: 375 }); await page.waitForTimeout(400);
  const base = await page.evaluate(snap);
  const p3 = await page.evaluate(() => { const r = document.querySelector('#replays .replay[data-ch="3"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await tap(p3[0], p3[1]); await page.waitForTimeout(4400);
  const after = await page.evaluate(() => ({ armed: !!document.querySelector('.replay.armed'), t: document.querySelector('#replays .replay[data-ch="3"]').textContent.trim(), map: localStorage.getItem('deep-breath-map') }));
  const a2 = await page.evaluate(snap);
  check('after 4 s the question is gone and the label back, same boxes', !after.armed && /^Replay\s*(chapter\s*)?three$/.test(after.t) && JSON.stringify(a2.rects) === JSON.stringify(base.rects), JSON.stringify(after));
  // a tap after the timeout arms again (does not replay)
  await tap(p3[0], p3[1]); await page.waitForTimeout(200);
  check('a tap after the timeout only asks again', await page.evaluate(() => !!document.querySelector('.replay.armed') && !window.__dive.G.replayed));
  // quick double tap (<450ms) doesn't replay
  await page.evaluate(() => window.__dive.armReplay(null));
  await page.evaluate(async () => { const b = document.querySelector('#replays .replay[data-ch="3"]'); b.click(); b.click(); }); await page.waitForTimeout(150);   // (two clicks 250 ms apart, in the page: the harness's own taps are too slow on --mobile)
  check('a quick double tap does not replay', await page.evaluate(() => !window.__dive.G.replayed));
  // what a tap on ANOTHER replay button's place does while one is armed
  await page.evaluate(() => window.__dive.armReplay(null));
  const p1 = await page.evaluate(() => { const r = document.querySelector('#replays .replay[data-ch="1"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await tap(p3[0], p3[1]); await page.waitForTimeout(700);
  const before = await L.raw(page);
  await tap(p1[0], p1[1]); await page.waitForTimeout(1500); await L.ready(page).catch(() => {});
  const st = await page.evaluate(() => ({ map: localStorage.getItem('deep-breath-map'), s: JSON.parse(localStorage.getItem('deep-breath-v1')) }));
  console.log(`OBSERVE armed three, then tapped where "Replay one" was: map now ${st.map}, ch3 ${JSON.stringify(st.s.ch3)}, story ${JSON.stringify(st.s.story)}, completed ${JSON.stringify(st.s.completed)}, relics ${JSON.stringify(st.s.relics)}`);
  check('a real second tap replays chapter three; hat, saddle, bridle, ribbon kept; ch3 and ranch gone', st.map === 'waterville' && !st.s.ch3 && !st.s.ranch && st.s.relics.hat && st.s.relics.saddle && st.s.relics.bridle && st.s.relics.ribbon && st.s.completed.ch3 === true);
  L.summary(h);
};
