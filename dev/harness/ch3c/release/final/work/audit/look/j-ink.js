const A = require('./lib.js'); const T = process.env.SIZES || 'land';
module.exports = async (p0, h) => {
  const page = await A.at(h, T); const SP = { reef: [0, -10, 30, 0], rime: null, waterville: null };
  for (const m of ['reef', 'rime', 'waterville']) {
    if (m === 'waterville') { await A.gotoWV(page, h, A.seedDone({}, {})); await A.dive(page, 'snorkel'); }
    else { await A.goto(page, h, m).catch((e) => console.log(m, e.message)); if (A.startDive) await A.startDive(page, 'scuba'); }
    await A.setup(page).catch(() => {}); console.log(m, await page.evaluate(() => window.__dive.mapId));
    const r = await page.evaluate(() => { const d = window.__dive, P = d.P; const p = P.pos.clone(); if (d.mapId === 'waterville') p.y = -1.6; else p.y = -7; window.__h = () => { P.pos.copy(p); P.vel.set(0, 0, 0); P.stunT = 0; P.air = 90; }; for (let i = 0; i < 60; i++) { __h(); d.step(1 / 30); } return [p.x, p.y, p.z]; }); console.log(JSON.stringify(r));
    await page.waitForTimeout(1500);
    for (const g of [0, 1]) for (const t of [0.3, 1.5]) { await page.evaluate(([g, t]) => { const d = window.__dive, { P, fx } = d; if (t === 0.3) { fx.ink(P.pos.clone(), P.fwd.clone().multiplyScalar(0.01), 2.3, g); d.fish.onEvent('ink', { pos: P.pos.clone(), sp: d.ALL_SPECIES[0] }); } for (let i = 0; i < (t === 0.3 ? 9 : 36); i++) { __h(); d.step(1 / 30); } }, [g, t]); await page.waitForTimeout(150); await A.shot(page, `ink-${m}-${g}-${t}-${T}`); }
    // flicker: two draws of a sea that has hardly moved
    const cam = await page.evaluate(() => { for (let i = 0; i < 150; i++) { __h(); __dive.step(1 / 30); } return 1; }); await A.shot(page, `flk-${m}-a`); await page.evaluate(() => { __h(); __dive.step(1 / 240); }); await A.shot(page, `flk-${m}-b`); }
};
