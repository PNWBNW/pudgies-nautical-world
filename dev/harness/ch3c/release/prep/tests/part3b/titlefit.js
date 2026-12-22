// Exit (1), (2), (3): the title with everything on it (three replays, the Hat toggle, three map cards with their checks).
// Unarmed (as ch3b/part3/titlefit.js) and with each replay armed in turn: nothing scrolls, nothing is off screen, nothing
// moves when a replay is armed (Dive in, the cards, the toggle and the replay buttons keep their boxes), the question is
// whole and on screen and leaves Dive in alone; no check or lock covers a card's name; the words of each question.
const L = require('./lib.js');
const SIZES = [[667, 375], [844, 390], [1280, 720], [844, 300], [750, 342], [568, 320], [926, 428], [390, 844], [1920, 1080]];
const MUST0 = 0; const MUST = [[667, 375], [844, 390], [1280, 720]].map(String);
const CONFIRM = {
  1: "Tap again to replay chapter one: its story and the reef's fish start over",
  2: "Tap again to replay chapter two: its story and the Rime Coast's fish start over (relics stay, as keepsakes)",
  3: "Tap again to replay chapter three: its story, your stallion and Waterville's fish start over (the hat, saddle, bridle and ribbon stay)",
};
const measure = () => {
  const o = document.getElementById('title');
  const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * 10) / 10); };
  const sel = '.map-card, #start, .outfit-card, #hat-toggle, #replays .replay:not(.hidden), #replays, #title .panel';
  const els = [...document.querySelectorAll(sel)];
  const rects = els.map((e) => [e.id || e.dataset.map || e.dataset.ch || e.className.split(' ')[0], box(e)]);
  const on = ([l, t, r, b]) => t >= -0.5 && b <= innerHeight + 0.5 && l >= -0.5 && r <= innerWidth + 0.5;
  const off = rects.filter(([id, r]) => id !== 'replays' && !/panel/.test(id) && !on(r)).map((x) => x[0]);
  const armed = document.querySelector('#replays .replay.armed'), q = armed && armed.querySelector('.rtxt');
  let ask = null;
  if (q) {
    const r = box(q), s = box(document.getElementById('start'));
    const hit = !(r[2] <= s[0] || r[0] >= s[2] || r[3] <= s[1] || r[1] >= s[3]);
    // the words themselves (their glyph boxes) inside the question's box, none cut off
    const rg = document.createRange(); rg.selectNodeContents(q); const g = [...rg.getClientRects()];
    const whole = g.length > 0 && g.every((c) => c.left >= r[0] - 0.5 && c.right <= r[2] + 0.5 && c.top >= r[1] - 0.5 && c.bottom <= r[3] + 0.5) && q.scrollHeight <= q.clientHeight + 1 && q.scrollWidth <= q.clientWidth + 1;
    // on top: the middle of the question is the question (nothing drawn over it), and the middle of Dive in is Dive in
    const at = document.elementFromPoint((r[0] + r[2]) / 2, (r[1] + r[3]) / 2), sAt = document.elementFromPoint((s[0] + s[2]) / 2, (s[1] + s[3]) / 2);
    ask = { r, on: on(r), hit, whole, top: !!at && armed.contains(at), startTop: !!sAt && sAt.id === 'start', text: armed.textContent.trim(), ch: armed.dataset.ch, px: parseFloat(getComputedStyle(q).fontSize), lines: new Set(g.map((c) => Math.round(c.top))).size };
  }
  // the checks and locks against the names under them (glyph boxes)
  const cover = [];
  for (const c of document.querySelectorAll('.map-card')) for (const b of c.querySelectorAll('.mdone, .mlock')) {
    if (getComputedStyle(b).display === 'none') continue;
    const br = b.getBoundingClientRect();
    for (const t of c.querySelectorAll('.mname, .msub')) { const rg = document.createRange(); rg.selectNodeContents(t); for (const g of rg.getClientRects()) { const w = Math.min(br.right, g.right) - Math.max(br.left, g.left), hh = Math.min(br.bottom, g.bottom) - Math.max(br.top, g.top); if (w > 0.5 && hh > 0.5) cover.push(`${c.dataset.map} ${b.classList[0]} over ${t.className} by ${w.toFixed(1)}x${hh.toFixed(1)}`); } }
    if (br.top < 0 || br.right > innerWidth || br.width < 14) cover.push(`${c.dataset.map} ${b.classList[0]} off screen or too small (${br.width})`);
  }
  // each card's name and line inside the card (not cut off, not over its edge)
  for (const c of document.querySelectorAll('.map-card')) { const cr = c.getBoundingClientRect(); for (const t of c.querySelectorAll('.mname, .msub')) { const rg = document.createRange(); rg.selectNodeContents(t); for (const g of rg.getClientRects()) if (g.left < cr.left + 1 || g.right > cr.right - 1 || g.top < cr.top || g.bottom > cr.bottom) cover.push(`${c.dataset.map} ${t.className} outside its card (${Math.round(g.left - cr.left)}..${Math.round(g.right - cr.left)} of ${Math.round(cr.width)})`); } }
  const hat = document.getElementById('hat-toggle').getBoundingClientRect(), cards = [...document.querySelectorAll('.outfit-card')].map((e) => e.getBoundingClientRect());
  return { over: o.scrollHeight > o.clientHeight + 1, off, rects, ask, cover, reps: document.querySelectorAll('#replays .replay:not(.hidden)').length, under: hat.top >= Math.max(...cards.map((c) => c.bottom)) - 1,
    badges: [...document.querySelectorAll('.map-card')].filter((c) => [...c.querySelectorAll('.mdone, .mlock')].some((b) => getComputedStyle(b).display !== 'none')).length };
};
module.exports = async (page, h) => {
  const { check } = L;
  const mobile = process.argv.includes('--mobile');
  const relics = { ...L.RELICS2, hat: true, saddle: true, bridle: true };
  const full = L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true }, relics });
  const all = L.ch2Done({ ch3: { step: 'done', seenOpening: true, traded: true, done: true }, relics, completed: { ch1: true, ch2: true, ch3: true } });   // three checks
  // chapter one only just begun: one replay, two locks
  const one = { score: 10, shells: 1, story: { step: 2, done: false, hints: 0 }, shellIds: [1] };
  const two = { score: 500, shells: 9, story: { ...L.CH1 }, shellIds: [1, 2], rimeShellIds: [3], completed: { ch1: true }, ch2: { step: 'pups', clues: ['c1'], met: true, held: ['compass'], placed: [], wrong: 0, key: false, done: false }, relics: { compass: true } };   // two replays, a check, a lock, no hat
  for (const [name, save, map, sizes, reps] of [['all three done', all, 'waterville', SIZES, 3], ['three started', full, 'reef', SIZES, 3], ['two replays, no hat', two, 'reef', SIZES.slice(0, 4).concat([[390, 844]]), 2], ['one replay', one, 'reef', SIZES.slice(0, 3), 1]]) {
    await L.goto(page, h, save, map);
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 5000))])); await page.waitForTimeout(250);   // (measured in the game's own type, not the fallback it shows for a moment)
    for (const [w, hh] of (process.env.ONLY ? sizes.filter((x) => MUST.includes(String(x))) : sizes)) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(350);
      await page.evaluate(() => window.__dive.armReplay(null));
      const tag = `${name} ${w}x${hh}`, must = MUST.includes(String([w, hh]));
      const base = await page.evaluate(measure);
      base.font = await page.evaluate(() => document.fonts.check('700 14px Fredoka') + '/' + document.fonts.status);
      const known = false;   // (no size in these lists is let off; 568x320 without the hat, which scrolled before part 3 too, is not in the two- and one-replay lists)
      if (reps === 3) check(`${tag}: unarmed fits (no scroll, all on screen), ${reps} replays, toggle under the outfits`, !base.over && !base.off.length && base.reps === reps && base.under, JSON.stringify({ over: base.over, off: base.off, reps: base.reps }));
      else check(`${tag}: unarmed, Dive in on screen, ${reps} replay(s)`, base.reps === reps && (known || (!base.over && !base.off.includes('start'))), JSON.stringify({ over: base.over, off: base.off, font: base.font }));
      check(`${tag}: no check or lock covers a card's name, every name inside its card (${base.badges} cards marked)`, base.cover.length === 0 && base.badges >= (name === 'three started' ? 2 : 1), base.cover.join('; '));
      for (const ch of [1, 2, 3].slice(0, reps)) {
        await page.evaluate((ch) => { const b = document.querySelector(`#replays .replay[data-ch="${ch}"]`); window.__dive.armReplay(null); b.click(); }, ch);
        await page.waitForTimeout(120);
        const a = await page.evaluate(measure);
        const moved = a.rects.filter(([id, r], i) => r.some((v, k) => Math.abs(v - base.rects[i][1][k]) > 0.6)).map(([id, r], i) => id);
        const startOn = !a.off.includes('start');
        check(`${tag}, chapter ${ch} armed: Dive in fully on screen, nothing scrolls, nothing off screen`, startOn && (known || (!a.over && !a.off.length)), JSON.stringify({ over: a.over, off: a.off }));
        check(`${tag}, chapter ${ch} armed: nothing moved (the layout did not re-flow)`, moved.length === 0, moved.join(','));
        check(`${tag}, chapter ${ch} armed: the question is whole, on screen, on top, clear of Dive in; ${a.ask && a.ask.lines} line(s) at ${a.ask && a.ask.px} px`, !!a.ask && a.ask.ch === String(ch) && (a.ask.on || known) && !a.ask.hit && a.ask.whole && a.ask.top && a.ask.startTop && a.ask.px >= 11, JSON.stringify(a.ask));
        if (w === 667) check(`chapter ${ch}'s question reads as it should (${name})`, a.ask && a.ask.text === CONFIRM[ch], a.ask && a.ask.text);
        if (!mobile && must) await page.screenshot({ path: __dirname + `/shots/title-${name.replace(/[ ,]+/g, '-')}-${w}x${hh}-armed${ch}.png` });
      }
      // 4 s on, the question is gone and everything is where it was
      if (w === 667 && reps === 3) {
        await page.waitForTimeout(4200);
        const z = await page.evaluate(measure);
        check(`${tag}: after 4 s the question is gone and the label is back`, !z.ask && JSON.stringify(z.rects) === JSON.stringify(base.rects) && await page.evaluate(() => document.querySelector('#replays .replay[data-ch="3"]').textContent.trim() === 'Replay chapter three'));
      }
      await page.evaluate(() => window.__dive.armReplay(null));
      if (!mobile && must) await page.screenshot({ path: __dirname + `/shots/title-${name.replace(/[ ,]+/g, '-')}-${w}x${hh}.png` });
    }
  }
  // the question covers the other replay buttons: a tap where another one sits asks about that one, and replays nothing
  await L.goto(page, h, full, 'reef');
  for (const [w, hh] of [[844, 390], [667, 375]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
    await page.evaluate(() => window.__dive.armReplay(null));
    const before = await page.evaluate(() => localStorage.getItem('deep-breath-v1'));
    await page.locator('#replays .replay[data-ch="3"]').click(); await page.waitForTimeout(600);
    const p1 = await page.evaluate(() => { const r = document.querySelector('#replays .replay[data-ch="1"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.mouse.click(p1[0], p1[1]); await page.waitForTimeout(700);
    const o = await page.evaluate(() => ({ armed: [...document.querySelectorAll('#replays .replay.armed')].map((b) => b.dataset.ch).join(), text: document.querySelector('#replays .replay.armed')?.textContent.trim(), map: window.__dive.mapId, sv: localStorage.getItem('deep-breath-v1'), left: window.__dive.G.leaving || window.__dive.G.replayed }));
    check(`${w}x${hh}: chapter three asking, a tap where "Replay one" sits asks about chapter one instead; nothing replayed, save untouched`, o.armed === '1' && o.text === CONFIRM[1] && o.map === 'reef' && !o.left && o.sv === before, JSON.stringify({ armed: o.armed, text: o.text, left: o.left }));
    await page.evaluate(() => window.__dive.armReplay(null));
  }
  // a real second tap on the question still replays (the question is part of its button), and a tap elsewhere does not
  await L.goto(page, h, full, 'reef');
  await page.setViewportSize({ width: 667, height: 375 }); await page.waitForTimeout(300);
  await page.locator('#replays .replay[data-ch="2"]').click(); await page.waitForTimeout(600);
  const q = await page.evaluate(() => { const r = document.querySelector('#replays .replay.armed .rtxt').getBoundingClientRect(); return [r.left + r.width / 2, r.top + 6]; });
  await Promise.all([page.waitForNavigation({ timeout: 30000 }).catch(() => null), page.mouse.click(q[0], q[1])]);
  await L.ready(page); await page.waitForTimeout(300);
  const s = await L.read(page), map = await page.evaluate(() => window.__dive.mapId);
  check('a second tap on the question itself (its top edge, over the map cards) replays chapter two', map === 'rime' && (!s.ch2 || s.ch2.step === 'intro') && s.ch3 && s.relics.hat === true, JSON.stringify({ map, ch2: s.ch2 && s.ch2.step }));
  // the journal's own replay button (a phone on its side): asking, every word is inside the button and on screen, the way
  // back is still there to tap, and 4 s on the outfit row is back
  for (const [map, ch] of [['waterville', 3], ['rime', 2], ['reef', 1]]) {
    await page.setViewportSize({ width: 844, height: 390 }).catch(() => {});   // (--mobile: the dive is full screen and can't be resized: 844x390 only there)
    await L.goto(page, h, full, map); await L.startDive(page, 'snorkel'); await page.waitForTimeout(600);
    for (const [w, hh] of (mobile ? [[844, 390]] : [[667, 375], [844, 390]])) {
      if (!mobile) await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
      await page.evaluate(() => { window.__dive.armReplay(null); if (!window.__dive.G.journal) document.getElementById('menu').click(); }); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const b = document.getElementById('jreplay'); if (b.classList.contains('hidden') || !b.getClientRects().length) return null;
        const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
        const was = { go: box(document.getElementById('jclose')), outfit: box(document.getElementById('outfit')) };
        b.click();
        const br = b.getBoundingClientRect(), q = b.querySelector('.rtxt'), rg = document.createRange(); rg.selectNodeContents(q); const g = [...rg.getClientRects()];
        const inBtn = g.length > 0 && g.every((c) => c.left >= br.left - 0.5 && c.right <= br.right + 0.5 && c.top >= br.top - 0.5 && c.bottom <= br.bottom + 0.5);
        const inView = br.top >= 0 && br.bottom <= innerHeight && br.left >= 0 && br.right <= innerWidth;
        const x = document.getElementById('jclose').getBoundingClientRect(), top = document.elementFromPoint((x.left + x.right) / 2, (x.top + x.bottom) / 2), mid = document.elementFromPoint((br.left + br.right) / 2, (br.top + br.bottom) / 2);
        const side = b.closest('.jside');
        return { ch: b.dataset.ch, text: q.textContent, inBtn, inView, lines: new Set(g.map((c) => Math.round(c.top))).size, br: box(b), close: !!top && !!top.closest('#jclose') && x.bottom <= innerHeight, go: box(document.getElementById('jclose')), was, onTop: !!mid && b.contains(mid), scroll: side.scrollHeight > side.clientHeight + 1, px: parseFloat(getComputedStyle(q).fontSize) };
      });
      if (!r) { check(`journal ${map} ${w}x${hh}: the replay button shows`, false); continue; }
      r.vw = await page.evaluate(() => innerWidth + 'x' + innerHeight);
      check(`journal ${map} ${w}x${hh}: the question is whole, inside its button, on screen, on top; "Back to the water" where it was and tappable; no scroll (${r.lines} lines at ${r.px} px)`, r.ch === String(ch) && r.text === CONFIRM[ch] && r.inBtn && r.inView && r.onTop && r.close && !r.scroll && r.px >= 11 && String(r.go) === String(r.was.go), JSON.stringify(r));
      if (!mobile) await page.screenshot({ path: __dirname + `/shots/journal-${map}-${w}x${hh}-armed.png` });
      if (w === 667 || mobile) {
        await page.waitForTimeout(4300);
        const z = await page.evaluate(() => { const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; return { outfit: box(document.getElementById('outfit')), armed: !!document.querySelector('.replay.armed'), home: document.getElementById('jhome').getClientRects().length }; });
        check(`journal ${map} ${w}x${hh}: after 4 s the label, the outfit row and Main menu are back where they were`, !z.armed && z.home > 0 && String(z.outfit) === String(r.was.outfit), JSON.stringify(z));
      }
      await page.evaluate(() => window.__dive.armReplay(null));
    }
  }
  L.summary(h);
};
