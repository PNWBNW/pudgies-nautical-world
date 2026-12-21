// Mending day can't be failed and has no timer: 10 minutes (game time) doing nothing, first floating by corral #3 with
// everyone at work (Little Abe drops his piece twice), then holding a piece, then far away: no card opens, no toast
// says fail/wrong/lost or counts down, nothing is taken away, the step stays 'mend', the pieces wait on the sand, and
// the save is not written over and over (a few writes at most). Then it can still be finished.
// node harness.js ch3c/part7/idle.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.addInitScript(() => { window.__toastLog = []; window.__writes = 0; const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'deep-breath-v1') window.__writes++; return si.call(this, k, v); }; });
  await L.gotoWV(page, h, L.seed7({ mended: 1 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.evaluate(() => { const hud = window.__dive.hud, t = hud.toast.bind(hud); hud.toast = (html, ...a) => { window.__toastLog.push(String(html)); return t(html, ...a); }; });
  const o = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, cr = c.C.L.corrals.find((k) => k.id === 3);
    const w0 = window.__writes, out = { cards: [], steps: new Set(), sandMin: 9, abe: 0 };
    const phase = (secs, x, y, z) => { for (let T = 0; T < secs; T += 1 / 30) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); B.tick(); if (p.story.open) out.cards.push(document.getElementById('story-title').textContent); out.steps.add(c.ch3.s.step); out.sandMin = Math.min(out.sandMin, m.pieces.filter((q) => q.where === 'sand').length); } };
    phase(240, cr.x - 12, -0.5, cr.z);                 // by the corral, at the surface (breathing), 4 minutes
    out.abe = m.state().abe;
    m.pickNow(); const heldBefore = m.state().held;
    phase(120, cr.x - 12, -0.5, cr.z);                 // holding a piece, 2 minutes
    out.heldAfter = m.state().held; out.heldBefore = heldBefore;
    phase(240, cr.x - 90, -0.5, cr.z + 30);            // far away, 4 minutes
    out.writes = window.__writes - w0;
    out.steps = [...out.steps]; out.minAir = B.minAir; out.warn = B.warn;
    out.st = m.state(); out.step = c.ch3.s.step; out.mended = c.ch3.s.mended;
    out.toasts = window.__toastLog.slice();
    out.timerish = [...document.querySelectorAll('#hud *')].filter((e) => e.children.length === 0 && /\b\d+:\d\d\b/.test(e.textContent) && e.offsetParent).map((e) => e.id + ':' + e.textContent);
    // and it can still be finished: plant what you hold, then the rest, then the rope
    m.plantNow(); for (let i = 0; i < 5; i++) { if (m.pickNow()) m.plantNow(); }
    m.strandNow(); m.giveNow();
    for (let i = 0; i < 90; i++) B.tick();
    out.end = { step: c.ch3.s.step, title: p.story.open ? document.getElementById('story-title').textContent : null };
    return out;
  });
  console.log(JSON.stringify(o));
  L.check('10 minutes doing nothing: no card opened', o.cards.length === 0, JSON.stringify(o.cards.slice(0, 3)));
  L.check('the step stays mend the whole time; nothing set or taken away (mended 1, the rest wait on the sand)', o.steps.join() === 'mend' && o.mended === 1 && o.sandMin === 3 && o.st.filled.join() === 'true,false,false,false,false', JSON.stringify(o.st));
  L.check('a piece held stays held (nothing runs out)', o.heldBefore >= 0 && o.heldAfter === o.heldBefore);
  L.check('no toast says fail, wrong, lost, hurry or time', !o.toasts.some((t) => /\b(fail|failed|wrong|lost|hurry|time|late)\b/i.test(t)), JSON.stringify(o.toasts));
  L.check('no clock or countdown on the HUD', o.timerish.length === 0, JSON.stringify(o.timerish));
  L.check('the save is not written over and over while idle', o.writes <= 3, `${o.writes} writes`);
  L.check('Little Abe dropped his piece twice while you were there', o.abe === 2, String(o.abe));
  L.check('still open afterwards: finished, the supper card, step derby', o.end.step === 'derby' && o.end.title === 'Supper on the pier', JSON.stringify(o.end));
  L.summary(h);
};
