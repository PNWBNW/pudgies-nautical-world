// Anyone who offers TALK is at the surface (Dusty: the Wet Barn's own surface): every story step, on a fresh load and
// after a reload, after the derby (the riders out, then back on their loops), coming at them from the top and from below.
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part10/lib.js');
const inPage = () => {
  const B = window.__b, d = window.__dive, P = d.P, c = window.__ch3, cb = c.parts.cowboys, bad = {}, seen = {}, W = d.world;
  const midOf = (f) => { const p = cb.B.sit.probe; return (p.top + p.under) * 0.5 * f.h; };
  const check = () => { for (const f of cb.list) { if (f.row.near(P) === null) continue; const wy = (W.surfaceAt ? W.surfaceAt(new B.V(f.pos.x, f.pos.y, f.pos.z)) : 0) ?? 0; const sit = !!(f.rider || f.driven && f.pose === 'sit'); const off = sit ? Math.max(wy - f.pos.y - midOf(f), (f.pos.y + midOf(f) - wy) * 0.5) : Math.abs(f.pos.y - wy); seen[f.id] = Math.max(seen[f.id] ?? 0, +off.toFixed(2)); if (off > (sit ? 0.6 : 0.95)) bad[f.id] = [+off.toFixed(2), f.pose, +f.pos.y.toFixed(2), f.driven]; } };
  window.__talkers = (secs = 14) => {
    if (c.parts.ride.mounted) c.parts.ride.dismount();
    for (const f of cb.list) { if (!f.on) continue;
      for (const under of [false, true]) for (let i = 0; i < secs * 15; i++) { const a = i * 0.01; const r = 2.0;
        // (from below: up from 5 m down to the top over the time, as a diver would)
        const y = under ? Math.min(-0.4, f.pos.y - 3 + (i / (secs * 15)) * 3.4) : -0.25;
        if (!under || true) { P.pos.set(f.pos.x + Math.cos(a) * r, Math.max(y, -W.floorDepth(f.pos.x + Math.cos(a) * r, f.pos.z + Math.sin(a) * r) + 0.6), f.pos.z + Math.sin(a) * r); P.vel.set(0, 0, 0); P.air = 30; }
        B.tick(); if (c.parts.story.open) c.parts.story.hide(); check(); } }
    return { bad, seen, n: cb.list.filter((f) => f.on).length, st: c.parts.derby.stateName, step: c.ch3.s.step };
  };
};
module.exports = async (page, h) => {
  const one = async (tag, setup) => { await setup(); await page.evaluate(inPage); const r = await page.evaluate(() => window.__talkers(8)); console.log(tag, JSON.stringify(r)); L.check(`${tag}: everyone who offers TALK is at the surface`, Object.keys(r.bad).length === 0 && Object.keys(r.seen).length > 3, JSON.stringify(r.bad)); };
  const go = (save) => async () => { await L.gotoWV(page, h, save); await L.dive(page, 'snorkel'); await L.setup(page); };
  const only = process.env.ONLY;
  for (const step of ['arrive', 'grapes', 'catch', 'rideback', 'care', 'graze', 'mend']) { if (only && only !== step) continue;
    const early = ['arrive', 'grapes', 'catch'].includes(step);
    await one(step, go(early ? L.seedStep(step, { talked: step === 'arrive' ? [] : ['hello', 'hattie', 'dusty'] }) : step === 'mend' ? L.seed7() : L.seed6(step, { talked: ['hello', 'hattie', 'dusty'] }, L.STAL('Pickle', 'coral', 1)))); }
  if (!only || only === 'derby') {
    await one('derby', go(L.seed8()));
    await go(L.seed8())(); await L.toLine(page, 1);
    const r = await L.race(page, { seed: 3, gallop: true, help: true }); console.log('race', r.place, r.state);
    if (r.place !== 1) await page.evaluate(() => { window.__ch3.parts.derby.me.place = 1; });
    await L.readOn(page, 150); await page.evaluate(() => document.querySelector('#ch3-ending .go')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await page.evaluate(() => document.querySelector('#ch3-ending .go')?.click());
    await one('after the race, at the arch', async () => {}); await one('after the race, the riders gone home', async () => { await L.put(page, 60, -0.3, 60, 0, 0, 200); }); L.check('the riders are back on their loops', await page.evaluate(() => !window.__ch3.parts.derby.riders.some((r) => window.__ch3.parts.cowboys.folk[r.id].driven)));
    await one('done, reloaded', go(L.seedDone()));
    await one('done, a harder race picked', async () => { await go(L.seedDone())(); await page.evaluate(() => window.__ch3.parts.derby.choose('reef')); });
  }
  L.summary(h);
};
