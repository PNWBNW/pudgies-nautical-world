// A race that is called (idle, and stopped half way) gets a cheer: the toast, the sound and the sparks; still last; the chapter goes on.
const V = require('../ch3c/part8/verify3/v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const [name, drive] of [['idle', 0], ['stops half way', 1]]) {
    await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
    await V.atLine(page, 1); await V.tapB(page);
    const shot = page.waitForFunction(() => window.__held, null, { timeout: 120000, polling: 50 }).then(() => page.screenshot({ path: __dirname + `/shots/cheer-toast-${drive}.png` })).catch(() => {});
    const r = await page.evaluate(async (drive) => {
      const V = window.__v3, D = window.__ch3.parts.derby, seen = new Set(); let shown = 0;
      const mo = new MutationObserver((l) => { for (const m of l) { const n = m.target.nodeType === 3 ? m.target.parentElement : m.target; const x = [...(m.addedNodes || [])].map((k) => k.textContent).join(' ') + ' ' + (n?.textContent || ''); if (/A cheer for you!/.test(x)) seen.add(D.stateName); } });
      mo.observe(document.body, { subtree: true, childList: true, characterData: true });
      if (drive) V.start({ seed: 3, ringP: 0.7 }); for (let i = 0; i < 40 * 30; i++) V.tick(); if (drive) V.stop?.();
      V.on = true; V.my = 0; V.mx = 0;
      for (let i = 0; i < 330 * 30 && ['grid', 'count', 'race'].includes(D.stateName); i++) { V.tick(); if (!window.__held && /A cheer for you/.test(document.body.innerText) && D.stateName === 'race') { window.__held = 1; for (let k = 0; k < 8; k++) V.tick(); window.__dive.G.paused = true; await new Promise((r) => setTimeout(r, 900)); window.__dive.G.paused = false; } if (i % 600 === 0) await new Promise((r) => setTimeout(r, 0)); }
      await new Promise((r) => setTimeout(r, 50)); mo.disconnect(); return { seen: [...seen], st: D.stateName, place: D.me.place, done: D.me.done, t: D.state().raceT };
    }, drive);
    await shot;
    console.log(name, JSON.stringify(r)); V.check(`${name}: last`, r.place === 6, String(r.place)); V.check(`${name}: a cheer for you`, r.seen.length > 0, JSON.stringify(r.seen));
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__v3.tick(); }); await page.screenshot({ path: __dirname + `/shots/cheer-${drive}.png` });
    const pg = await V.readCards(page, 40, true); console.log(JSON.stringify(pg)); V.check(`${name}: the kind card`, /Not bad for a first ride/.test(JSON.stringify(pg)));
    const s = await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__v3.tick(); const c = window.__ch3; return { st: c.parts.derby.stateName, word: c.C.act.word }; }); V.check(`${name}: back at the line, TALK`, s.st === 'line' && s.word === 'TALK', JSON.stringify(s));
  }
  V.summary(h);
};
