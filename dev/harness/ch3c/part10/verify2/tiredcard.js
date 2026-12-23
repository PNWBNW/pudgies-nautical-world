// verify2: Ma Hattie refuses a tired stallion picked through her card: her words must stay up to be read, and nothing
// may start (no lining-up fade, no night). Real frames are let run for 3 s after the tap.
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const tap = async (sel) => { const b = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel); if (!b) return false; if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); return true; };
  await L.gotoWV(page, h, L.seedDone({}, {}, 0.3)); await L.dive(page, 'snorkel'); await L.setup(page);
  for (const [how, tier] of [['hattie', 'crown'], ['board-then-talk', 'reef']]) {
    await L.toLine(page, 0.3);
    if (how === 'hattie') await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, hz = c.parts.cowboys.where('hattie'); R.warp(hz.x - 3, hz.z - 2, Math.atan2(3, 2)); for (let i = 0; i < 20; i++) window.__b.tick(); });
    if (how === 'board-then-talk') { await page.evaluate((t) => { window.__ch3.parts.derby.openBoard(); }, tier); await page.waitForTimeout(300); await tap(`#ch3-tier-pick button[data-tier="${tier}"]`); await page.waitForTimeout(300); }
    const hz = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, hz = c.parts.cowboys.where('hattie'); for (let i = 0; i < 10; i++) window.__b.tick(); return { word: c.C.act.word, best: c.C.act.best?.id, d: Math.hypot(R.h.pos.x - hz.x, R.h.pos.z - hz.z) }; });
    const mk = '#ch3-marks .ch3-mark[aria-label^="Talk to Ma Hattie"]:not(.hidden)';
    const tapped = await tap(mk); await page.waitForTimeout(300);
    if (how === 'hattie') { await tap(`#ch3-tier-pick button[data-tier="${tier}"]`); }
    const t0 = await page.evaluate(() => window.__dive.G.time);
    const seen = [];
    for (let k = 0; k < 10; k++) { await page.waitForTimeout(300); seen.push(await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; return { open: c.parts.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent.slice(0, 60), st: D.stateName, night: +D.nightK.toFixed(2), fade: !!document.querySelector('.ch3-fade.on, #ch3-fade.on'), t: +(window.__dive.G.time).toFixed(2), e: +c.parts.ride.energy.toFixed(3) }; })); }
    await page.screenshot({ path: __dirname + `/shots/tiredcard-${how}${MOB ? '-m' : ''}.png` });
    console.log(how, JSON.stringify({ hz, tapped, t0 }), JSON.stringify(seen.filter((s, i) => i === 0 || JSON.stringify({ ...s, t: 0 }) !== JSON.stringify({ ...seen[i - 1], t: 0 }))));
    const last = seen[seen.length - 1];
    check(`${how}: the tired line stays up 3 s and nothing starts`, seen.every((s) => s.open && /tired horse/.test(s.text) && s.st === 'line' && s.night === 0), JSON.stringify(last));
    await page.evaluate(() => { const c = window.__ch3, B = window.__b; let n = 0; while (c.parts.story.open && n < 8) { B.press('b'); B.wait(0.3); n++; } for (let i = 0; i < 30 * 8; i++) B.tick(); });
  }
  L.summary(h);
};
