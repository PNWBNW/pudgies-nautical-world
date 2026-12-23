// verify1 helpers (my own; built on part 5-8's in-page bot: window.__b drives input.state like a thumb)
const L8 = require('../../part8/lib.js');
// a real chapter-3 save at a real step (STEPS), a stallion resting in corral #1 when step >= rideback
const seedV = (step = 'grapes', extra = {}, ranch = null, paid = null) => {
  const st = ['rideback', 'care', 'mend', 'derby', 'done'].includes(step);
  const s = L8.seed6(step, { talked: ['hello', 'hattie', 'dusty'], seenOpening: true, traded: true, ...extra }, st || ranch ? { ...(st ? L8.STAL('Pickle', 'coral', 1) : {}), ...(ranch || {}) } : null);
  if (paid) s.ch3paid = paid;
  return s;
};
const sst = (page) => page.evaluate(() => { const c = window.__ch3, S = c.parts.snails; return { ...S.state(), shells: window.__dive.G.shells, step: c.ch3.s.step, talked: [...c.ch3.s.talked], v: +window.__dive.P.vel.length().toFixed(3), air: +window.__dive.P.air.toFixed(1) }; });
const gtime = (page) => page.evaluate(() => window.__dive.G.time);
const gwait = async (page, sec) => { const t0 = await gtime(page); await page.waitForFunction((t) => window.__dive.G.time >= t, t0 + sec, { polling: 30, timeout: 180000 }); };
const cardNow = (page) => page.evaluate(() => { const c = document.getElementById('story'); return c.classList.contains('hidden') ? null : { title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, pick: !!document.getElementById('ch3-baby-pick') }; });
const btnB = (page) => page.evaluate(() => document.querySelector('#btnB span').textContent.trim());
module.exports = { ...L8, seedV, sst, gtime, gwait, cardNow, btnB };
