// Pictures of every screen at the size SIZE=WxH, and a check of each: text that spills out of its box, boxes off the screen,
// buttons lying over each other or over text. ONLY=title,hud,...
const S = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(S + 'ch3c/part8/lib.js');
module.exports = async (page, h) => {
  const [W, H] = (process.env.SIZE || '844x390').split('x').map(Number), OUT = __dirname + '/shots/ui-' + (process.env.TAG ? process.env.TAG + '-' : '') + W + 'x' + H + '-';
  await page.setViewportSize({ width: W, height: H });
  const audit = (nm, roots) => page.evaluate(([nm, roots]) => {
    const out = [], vis = (e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05; };
    const chain = (e) => { while (e && e !== document.body) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; e = e.parentElement; } return true; };
    const nmOf = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) ;
    const els = roots.flatMap((q) => [...document.querySelectorAll(q + ', ' + q + ' *')]).filter((e) => vis(e) && chain(e));
    const clipBy = (e) => { let p = e.parentElement, r = { l: 0, t: 0, r: innerWidth, b: innerHeight }; while (p && p !== document.body) { const c = getComputedStyle(p); if (/auto|scroll|hidden/.test(c.overflowX + c.overflowY)) { const b = p.getBoundingClientRect(); r = { l: Math.max(r.l, b.left), t: Math.max(r.t, b.top), r: Math.min(r.r, b.right), b: Math.min(r.b, b.bottom) }; } p = p.parentElement; } return r; };
    // text against its button / card / pill
    for (const e of els) { const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()); if (!own.length) continue;
      const rg = document.createRange(); rg.selectNodeContents(own[0]); rg.setEndAfter(own[own.length - 1]); const t = rg.getBoundingClientRect(); if (!t.width) continue;
      const box = e.closest('button, .jcard, .map-card, .outfit-card, .rec, .ch3-card, #story, [role=button]'); const cl = clipBy(e), scr = e.closest('#jscroll, #jdetail, #story-text');
      if (box) { const b = box.getBoundingClientRect(), o = Math.max(b.left - t.left, t.right - b.right, scr ? 0 : b.top - t.top, scr ? 0 : t.bottom - b.bottom); if (o > 1.5) out.push(`SPILL ${o.toFixed(0)}px ${nmOf(e)} in ${nmOf(box)} "${own[0].textContent.trim().slice(0, 40)}"`); }
      const off = Math.max(-t.left, t.right - innerWidth, scr ? 0 : -t.top, scr ? 0 : t.bottom - innerHeight); if (off > 1) out.push(`OFFSCREEN ${off.toFixed(0)}px ${nmOf(e)} "${own[0].textContent.trim().slice(0, 40)}"`);
      const c = getComputedStyle(e); if (/hidden/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 1) out.push(`CUT ${nmOf(e)} "${e.textContent.trim().slice(0, 40)}"`); if (parseFloat(c.fontSize) < 10) out.push(`SMALL ${c.fontSize} ${nmOf(e)} "${own[0].textContent.trim().slice(0, 30)}"`); }
    // buttons over buttons
    const bt = [...document.querySelectorAll('button, [role=button]')].filter((e) => vis(e) && chain(e) && roots.some((q) => e.closest(q)));
    for (let i = 0; i < bt.length; i++) for (let j = i + 1; j < bt.length; j++) { if (bt[i].contains(bt[j]) || bt[j].contains(bt[i])) continue; const a = bt[i].getBoundingClientRect(), b = bt[j].getBoundingClientRect(), A = clipBy(bt[i]), B = clipBy(bt[j]);
      const x = Math.min(a.right, b.right, A.r, B.r) - Math.max(a.left, b.left, A.l, B.l), y = Math.min(a.bottom, b.bottom, A.b, B.b) - Math.max(a.top, b.top, A.t, B.t); if (x > 3 && y > 3) out.push(`OVER ${nmOf(bt[i])} x ${nmOf(bt[j])} ${x.toFixed(0)}x${y.toFixed(0)}`); }
    return [...new Set(out)].map((s) => nm + ': ' + s);
  }, [nm, roots]);
  const snap = async (nm, roots) => { await page.waitForTimeout(250); await page.screenshot({ path: OUT + nm + '.png', scale: 'css' }); for (const l of await audit(nm, roots)) console.log('UI ' + l); };
  const want = (n) => !process.env.ONLY || process.env.ONLY.split(',').includes(n);
  const full = async (step, extra = {}) => { const s = L.seed8({ ...extra }, 1, step);
    s.completed = { ch1: true, ch2: true, ...(step === 'done' ? { ch3: true } : {}) }; s.score = 12840; s.shells = 27; s.bait = 6; s.relics = { ...s.relics, ribbon: step === 'done' };
    return s; };
  const save = await full('done', { derbyWon: true, helpedAbe: true, done: true });
  await L.gotoWV(page, h, save);
  // every creature met: counts, first depths, records in the shape the game writes
  await page.evaluate(() => { const d = window.__dive, G = d.G; let i = 0; for (const sp of d.ALL_SPECIES) { G.counts[sp.id] = 3 + (i * 7) % 40; G.firstDepth[sp.id] = 4 + (i % 9); if (G.seen) G.seen[sp.id] = true; if (G.records && sp.wMax && !sp.tagOnly) G.records[sp.id] = Math.round(sp.wMin + (sp.wMax - sp.wMin) * 0.7); i++; } d.save(); });
  console.log('G keys', await page.evaluate(() => Object.keys(window.__dive.G).join(' ').slice(0, 400)));
  await page.reload(); await page.waitForFunction(() => window.__dive && window.__dive.G, null, { timeout: 90000 }); await page.waitForTimeout(1500);
  if (want('title')) { await snap('title', ['#title']); await page.evaluate(() => window.__dive.armReplay(document.querySelector('#replays [data-ch="3"]'))); await snap('title-replay3', ['#title']); }
  await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(300);
  if (want('hud')) await snap('hud', ['#hud']);
  if (want('journal')) {
    await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(1500);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#jtabs [data-tab]')].map((b) => b.dataset.tab)); console.log('tabs', tabs.join());
    for (const t of tabs) { await page.evaluate((t) => document.querySelector(`#jtabs [data-tab="${t}"]`).click(), t); await page.waitForTimeout(500); await snap('journal-' + t, ['#journal']); }
    await page.evaluate(() => { document.querySelector('#jtabs [data-tab="all"]').click(); }); await page.waitForTimeout(200);
    for (const id of ['jreplay', 'jreplay2']) { const v = await page.evaluate((id) => { const b = document.getElementById(id); if (!b || !b.getBoundingClientRect().width) return false; b.scrollIntoView({ block: 'nearest' }); return true; }, id); if (!v) continue; await snap('journal-' + id, ['#journal']); await page.evaluate((id) => document.getElementById(id).click(), id); await snap('journal-' + id + '-ask', ['#journal']); await page.waitForTimeout(4300); }
    for (const id of ['skipper', 'flutter']) { await page.evaluate((id) => { document.querySelector(`#jgrid .jcard[data-id="${id}"]`).click(); }, id); await page.waitForTimeout(1600); await snap('fish-' + id, ['#jdetail']); await page.evaluate(() => { const s = document.querySelector('#jdetail'); s.scrollTop = 1e4; for (const e of s.querySelectorAll('*')) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 1e4; }); await page.waitForTimeout(150); await page.screenshot({ path: OUT + 'fish-' + id + '-end.png', scale: 'css' }); await page.evaluate(() => document.getElementById('jdback').click()); await page.waitForTimeout(200); }
    for (const m of ['reef', 'rime']) { await page.evaluate((m) => document.querySelector(`[data-jmap="${m}"]`).click(), m); await page.waitForTimeout(700); await snap('journal-map-' + m, ['#journal']); }
    await page.evaluate(() => document.getElementById('jclose').click()); await page.waitForTimeout(200);
  }
  if (want('talk')) {
    const pages = await page.evaluate(() => { const c = window.__ch3, f = c.parts.cowboys.folk.hattie, P = window.__dive.P, d = window.__dive; for (let i = 0; i < 40; i++) { P.pos.set(f.pos.x + 3.2, -0.3, f.pos.z + 1.2); P.yaw = Math.atan2(-3.2, -1.2); P.pitch = 0.2; P.vel.set(0, 0, 0); d.step(1 / 30); } c.parts.story.talkTo('hattie'); for (let i = 0; i < 10; i++) d.step(1 / 30); return c.parts.story.open; });
    console.log('talk open', pages); await snap('talk', ['#hud', '#story']); await page.evaluate(() => window.__ch3.parts.story.hide());
  }
  if (want('derby')) {
    await L.gotoWV(page, h, await full('derby')); await L.dive(page, 'snorkel'); await L.setup(page); await L.toLine(page);
    await snap('derby-line', ['#hud', '#story']);
    await page.evaluate(L.rbInPage); await page.evaluate(() => { const D = window.__ch3.parts.derby; D.startNow(); window.__rb.start({ help: false }); window.__rb.ticks(45); }); await snap('derby-count', ['#hud', '#story']);
    await page.evaluate(() => window.__rb.ticks(420)); await snap('derby-race', ['#hud', '#story']);
    await page.evaluate(() => window.__rb.ticks(900)); await snap('derby-race2', ['#hud', '#story']);
  }
};
