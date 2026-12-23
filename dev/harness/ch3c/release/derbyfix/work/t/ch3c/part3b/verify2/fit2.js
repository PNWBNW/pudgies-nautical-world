// verify2: independent title fit / badge / confirm-text checks. Real pointer taps, own measurement.
const L = require('../lib.js');
const path = require('path');
const SHOTS = path.join(__dirname, 'shots');
let pass = 0, fail = 0;
const ck = (n, ok, info = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (info ? '  ' + info : '')); ok ? pass++ : fail++; return ok; };
const snap = () => {
  const vis = (e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const t = document.getElementById('title');
  const out = { vw: innerWidth, vh: innerHeight, scroll: [t.scrollHeight - t.clientHeight, document.documentElement.scrollHeight - innerHeight, t.scrollTop], boxes: {} };
  const panel = t.querySelector('.panel');
  out.panelScroll = panel.scrollHeight - panel.clientHeight;
  // every visible direct piece of the title
  let i = 0;
  for (const e of t.querySelectorAll('.kicker, h1, .lede, .outfit-card, #hat-toggle, .map-card, #replays .replay, #start, #how')) if (vis(e)) out.boxes[(e.id || e.dataset.map || e.dataset.outfit || (e.dataset.ch && 'rep' + e.dataset.ch) || e.tagName + (i++))] = R(e);
  const s = document.getElementById('start'), sr = R(s);
  out.start = sr;
  // sample a 5x3 grid of points inside Dive in: all must hit #start
  out.startHits = 0; out.startPts = 0;
  for (let a = 1; a <= 5; a++) for (let b = 1; b <= 3; b++) { out.startPts++; const el = document.elementFromPoint(sr.l + (sr.r - sr.l) * a / 6, sr.t + (sr.b - sr.t) * b / 4); if (el && (el === s || s.contains(el))) out.startHits++; }
  const armed = document.querySelector('#replays .replay.armed');
  if (armed) {
    const q = armed.querySelector('.rtxt'); out.q = R(q); out.qText = q.textContent; out.armedCh = armed.dataset.ch;
    const rg = document.createRange(); rg.selectNodeContents(q); const g = [...rg.getClientRects()];
    out.qGlyphs = { l: Math.min(...g.map(x => x.left)), t: Math.min(...g.map(x => x.top)), r: Math.max(...g.map(x => x.right)), b: Math.max(...g.map(x => x.bottom)), n: g.length };
    out.qFont = parseFloat(getComputedStyle(q).fontSize);
    // is the whole question on top (sample its corners + centre)
    out.qTop = [[.05, .1], [.95, .1], [.5, .5], [.05, .9], [.95, .9]].every(([a, b]) => { const el = document.elementFromPoint(out.q.l + (out.q.r - out.q.l) * a, out.q.t + (out.q.b - out.q.t) * b); return el && armed.contains(el); });
  }
  out.badges = [];
  for (const c of document.querySelectorAll('.map-card')) {
    const cr = R(c);
    const names = [];
    for (const tx of c.querySelectorAll('.mname, .msub')) { if (!vis(tx)) continue; const rg = document.createRange(); rg.selectNodeContents(tx); for (const g of rg.getClientRects()) names.push({ k: tx.className, l: g.left, t: g.top, r: g.right, b: g.bottom, txt: tx.textContent }); }
    const nm = c.querySelector('.mname'); 
    const rec = { map: c.dataset.map, card: cr, nameVisible: vis(nm), names, b: [], clip: nm.scrollWidth - nm.clientWidth };
    for (const b of c.querySelectorAll('.mdone, .mlock')) { if (!vis(b)) continue; const br = R(b); const ov = names.map((g) => ({ k: g.k, w: Math.min(br.r, g.r) - Math.max(br.l, g.l), h: Math.min(br.b, g.b) - Math.max(br.t, g.t) })).filter((o) => o.w > 0.25 && o.h > 0.25);
      // also: does the badge sit on top of the icon's middle? (it should not hide the picture entirely)
      rec.b.push({ k: b.classList[0], r: br, ov }); }
    // elementFromPoint along each name glyph box: never the badge
    rec.hitBadge = names.some((g) => { for (let a = 0; a <= 10; a++) { const el = document.elementFromPoint(g.l + (g.r - g.l) * a / 10, (g.t + g.b) / 2); if (el && el.closest && el.closest('.mdone, .mlock')) return true; } return false; });
    out.badges.push(rec);
  }
  out.hat = vis(document.getElementById('hat-toggle'));
  out.font = getComputedStyle(document.getElementById('start')).fontFamily;
  return out;
};
const on = (r, s) => r.l >= -0.5 && r.t >= -0.5 && r.r <= s.vw + 0.5 && r.b <= s.vh + 0.5;
const moved = (a, b) => { const d = []; for (const k of Object.keys(a)) { if (!b[k]) { d.push(k + ' gone'); continue; } const m = Math.max(...['l', 't', 'r', 'b'].map((x) => Math.abs(a[k][x] - b[k][x]))); if (m > 0.5) d.push(`${k} moved ${m.toFixed(1)}`); } for (const k of Object.keys(b)) if (!a[k]) d.push(k + ' new'); return d; };

module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  const relics = { ...L.RELICS2, hat: true, saddle: true, bridle: true, ribbon: true };
  const all = L.ch2Done({ ch3: { step: 'done', seenOpening: true, traded: true, done: true }, relics, completed: { ch1: true, ch2: true, ch3: true }, look: { hat: true } });
  const started = L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true }, relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true } });
  const old = L.ch2Done();   // pre-chapter-3 save: two replays, waterville open, no hat
  const SIZES = [[667, 375], [844, 390], [1280, 720]];
  const tap = async (x, y) => mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  for (const [name, save, map, reps] of process.env.TAIL ? [] : [['all-done@waterville', all, 'waterville', 3], ['all-done@rime', all, 'rime', 3], ['all-done@reef', all, 'reef', 3], ['started@reef', started, 'reef', 3], ['old-ch2-save@rime', old, 'rime', 2]]) {
    await L.goto(page, h, save, map);
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 5000))]));
    for (const [w, hh] of SIZES) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(400);
      const tag = `${name} ${w}x${hh}`;
      const s0 = await page.evaluate(snap);
      ck(`${tag}: viewport is ${w}x${hh}`, s0.vw === w && s0.vh === hh, `${s0.vw}x${s0.vh}`);
      const nrep = Object.keys(s0.boxes).filter((k) => /^rep/.test(k)).length;
      ck(`${tag}: ${reps} replay buttons, hat toggle ${reps === 3 ? 'shown' : 'n/a'}`, nrep === reps && (reps !== 3 || s0.hat), `reps ${nrep} hat ${s0.hat}`);
      ck(`${tag}: unarmed, Dive in fully on screen, no scroll`, on(s0.start, s0) && s0.scroll[0] <= 1 && s0.startHits === s0.startPts, JSON.stringify([s0.start, s0.scroll]));
      // badges
      for (const b of s0.badges) {
        ck(`${tag}: ${b.map} name visible and inside card`, b.nameVisible && b.names.length > 0 && b.names.every((g) => g.l >= b.card.l && g.r <= b.card.r + 0.5 && g.t >= b.card.t && g.b <= b.card.b + 0.5) && b.clip <= 1, JSON.stringify({ clip: b.clip, card: [b.card.l | 0, b.card.r | 0], names: b.names.map((g) => [g.txt, g.l | 0, g.r | 0]) }));
        ck(`${tag}: ${b.map} badge (${b.b.map((x) => x.k).join('+') || 'none'}) covers no text`, b.b.every((x) => x.ov.length === 0) && !b.hitBadge, JSON.stringify(b.b.map((x) => x.ov)));
        for (const x of b.b) ck(`${tag}: ${b.map} ${x.k} itself on screen and >= 14px`, on(x.r, s0) && x.r.r - x.r.l >= 14, `${(x.r.r - x.r.l).toFixed(1)}`);
      }
      const expectBadges = name.startsWith('all-done') ? 3 : name.startsWith('started') ? 2 : 2;
      ck(`${tag}: ${expectBadges} cards carry a badge`, s0.badges.filter((b) => b.b.length).length === expectBadges, String(s0.badges.filter((b) => b.b.length).length));
      if (name === 'all-done@waterville' || (name === 'old-ch2-save@rime' && w === 667)) await page.screenshot({ path: path.join(SHOTS, `${name}-${w}x${hh}-unarmed${mobile ? '-m' : ''}.png`) });
      for (let ch = 1; ch <= reps; ch++) {
        const r = s0.boxes['rep' + ch];
        await tap((r.l + r.r) / 2, (r.t + r.b) / 2); await page.waitForTimeout(250);
        const s1 = await page.evaluate(snap);
        if (!ck(`${tag}: tap arms replay ${ch}`, s1.armedCh === String(ch), String(s1.armedCh))) continue;
        ck(`${tag} armed${ch}: Dive in fully on screen and hittable`, on(s1.start, s1) && s1.startHits === s1.startPts, JSON.stringify(s1.start) + ` hits ${s1.startHits}/${s1.startPts}`);
        ck(`${tag} armed${ch}: no scroll`, s1.scroll[0] <= 1 && s1.scroll[1] <= 1 && s1.scroll[2] === 0, JSON.stringify(s1.scroll));
        const mv = moved(s0.boxes, s1.boxes);
        ck(`${tag} armed${ch}: nothing re-flowed`, mv.length === 0, mv.join(', '));
        ck(`${tag} armed${ch}: question on screen, on top, words inside it`, on(s1.q, s1) && s1.qTop && s1.qGlyphs.l >= s1.q.l && s1.qGlyphs.r <= s1.q.r + 0.5 && s1.qGlyphs.t >= s1.q.t - 0.5 && s1.qGlyphs.b <= s1.q.b + 0.5, JSON.stringify([s1.q, s1.qGlyphs, s1.qTop]));
        ck(`${tag} armed${ch}: question clear of Dive in, type >= 12px`, (s1.q.b <= s1.start.t + 0.5 || s1.q.r <= s1.start.l || s1.q.l >= s1.start.r) && s1.qFont >= 12, `q.b ${s1.q.b.toFixed(1)} start.t ${s1.start.t.toFixed(1)} font ${s1.qFont}`);
        if (ch === 3) ck(`${tag} armed3: text names the bridle`, s1.qText === "Tap again to replay chapter three: its story, your stallion and Waterville's fish start over (the hat, saddle, bridle and ribbon stay)", s1.qText);
        if (ch === 2) ck(`${tag} armed2: chapter two text unchanged`, s1.qText === "Tap again to replay chapter two: its story and the Rime Coast's fish start over (relics stay, as keepsakes)", s1.qText);
        if (ch === 1) ck(`${tag} armed1: chapter one text unchanged`, s1.qText === "Tap again to replay chapter one: its story and the reef's fish start over", s1.qText);
        if (name === 'all-done@waterville' || (name === 'old-ch2-save@rime' && ch === 2)) await page.screenshot({ path: path.join(SHOTS, `${name}-${w}x${hh}-armed${ch}${mobile ? '-m' : ''}.png`) });
        await page.evaluate(() => window.__dive.armReplay(null)); await page.waitForTimeout(120);
      }
      const s2 = await page.evaluate(snap);
      ck(`${tag}: after disarm, all back`, moved(s0.boxes, s2.boxes).length === 0 && !s2.armedCh, moved(s0.boxes, s2.boxes).join(','));
    }
  }
  // behaviour: the question times out by itself after 4 s; save untouched
  await L.goto(page, h, all, 'reef'); await page.setViewportSize({ width: 667, height: 375 }); await page.waitForTimeout(400);
  const before = await L.raw(page);
  let s = await page.evaluate(snap); let r = s.boxes.rep2;
  await tap((r.l + r.r) / 2, (r.t + r.b) / 2); await page.waitForTimeout(4400);
  s = await page.evaluate(snap);
  ck('question leaves after 4 s, save untouched', !s.armedCh && (await L.raw(page)) === before);
  // behaviour: Dive in tapped while a question is up starts the dive (it is not eaten by the question)
  await tap((r.l + r.r) / 2, (r.t + r.b) / 2); await page.waitForTimeout(300);
  s = await page.evaluate(snap);
  await tap((s.start.l + s.start.r) / 2, (s.start.t + s.start.b) / 2); await page.waitForTimeout(1200);
  const mode = await page.evaluate(() => window.__dive.G.mode);
  ck('Dive in tapped while armed starts the dive on the reef', mode === 'play', mode);
  // behaviour: a real second tap on the same button's spot replays chapter three (ch3 + ranch deleted, relics kept)
  await L.goto(page, h, { ...all, ranch: { stallion: { name: 'Bo', coat: 'teal', energy: 1 }, snailsGiven: [], wandererFound: false, best: {}, tiers: [] } }, 'reef'); await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(400);
  s = await page.evaluate(snap); r = s.boxes.rep3;
  await page.evaluate(() => { window.__clicks = []; document.addEventListener('click', () => window.__clicks.push(performance.now()), true); });
  // a quick double tap is one tap (both taps sent in one task so the slow software renderer cannot stretch the gap)
  if (mobile) await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); for (let i = 0; i < 2; i++) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y, detail: 1 })); }, [(r.l + r.r) / 2, (r.t + r.b) / 2]);
  else { await page.mouse.click((r.l + r.r) / 2, (r.t + r.b) / 2); await page.mouse.click((r.l + r.r) / 2, (r.t + r.b) / 2); }
  await page.waitForTimeout(100);
  const gap = await page.evaluate(() => window.__clicks[1] - window.__clicks[0]).catch(() => -1);
  const still = await page.evaluate(() => window.__dive.G.mode === 'title' && !!JSON.parse(localStorage.getItem('deep-breath-v1')).ch3).catch(() => false);
  ck('quick double tap (gap ' + Math.round(gap) + ' ms) does not replay', gap >= 0 && gap < 450 && still);
  await page.waitForTimeout(600);
  await tap((r.l + r.r) / 2, (r.t + r.b) / 2);
  await page.waitForTimeout(1500); await page.waitForLoadState('load').catch(() => {});
  await page.waitForFunction(() => window.__dive && window.__dive.G && window.__dive.mapId === 'waterville', null, { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(800);
  const sv = await L.read(page);
  ck('second tap on Replay three replays: ch3 and ranch gone, relics and look kept, on Waterville', !sv.ch3 && !sv.ranch && sv.relics.hat && sv.relics.saddle && sv.relics.bridle && sv.relics.ribbon && sv.look && sv.look.hat === true && await page.evaluate(() => window.__dive.mapId) === 'waterville', JSON.stringify({ ch3: sv.ch3, ranch: sv.ranch, relics: sv.relics, look: sv.look, completed: sv.completed }));
  const e = L.errors(h); ck('no page/console errors', e.length === 0, e.slice(0, 3).join(' | '));
  console.log(`RESULT ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`); if (fail) process.exitCode = 1;
};
