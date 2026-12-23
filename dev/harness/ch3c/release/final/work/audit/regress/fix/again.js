// after a called race: when does the line open again, what does an eager TALK do before it, and is the next race a real one that can be won, on to 'done'
const V = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/verify1/q.js');
module.exports = async (page, h) => {
  await V.setup(page, h);
  for (const eager of [false]) {
  const r = await page.evaluate((eager) => { const Q = window.__q, D = window.__ch3.parts.derby, c = window.__ch3, S = c.parts.story; Q.go(); Q.on = true; Q.mx = Q.my = 0; let n = 0; while (D.stateName === 'race' && n++ < 400 * 30) Q.tick(1); while (!S.open && n++ < 420 * 30) Q.tick(1); while (S.open) { Q.tapB = true; Q.tick(10); }
    const o = { t: [] }; let last = ''; const m = () => { const x = D.stateName + '/' + c.C.act.word + '/' + S.open; if (x !== last) { last = x; o.t.push(x); } }; m(); for (let i = 0; i < 20 * 30; i++) { if (eager && i === 15) Q.tapB = true; Q.tick(1); m(); if (S.open && !(eager && i < 40)) { o.t.push(document.getElementById("story-title").textContent); Q.tapB = true; Q.tick(8); } if (D.stateName === "race" || (!eager && D.stateName === 'line')) break; } o.w = +(Q.t).toFixed(1);
    if (D.stateName === 'line') { Q.tapB = true; Q.tick(4); for (let i = 0; i < 300 && D.stateName !== 'race'; i++) Q.tick(1); } o.st = D.stateName; o.tries = c.ch3.s.tries; o.energy = c.parts.ride.energy; o.fromProg = D.me.prog;
    for (let i = 0; i < 300 * 30 && !D.me.done; i++) { const T = D.posAt(D.me.s + 8, 0), R = c.parts.ride; Q.my = 1; Q.mx = Math.max(-1, Math.min(1, -Q.ang(Math.atan2(T.x - R.h.pos.x, T.z - R.h.pos.z), R.yaw) * 3)); if (c.C.act.word === 'HELP') Q.tapB = true; Q.tick(1); } Q.my = Q.mx = 0; o.place = D.me.place; o.cards = []; for (let i = 0; i < 160 * 30 && !(c.ch3.s.step === 'done' && !S.open); i++) { Q.tick(1); if (S.open) { o.cards.push(document.getElementById('story-text').textContent.slice(0, 80)); Q.tapB = true; Q.tick(8); } } o.step = c.ch3.s.step; return o; }, eager);
  console.log(JSON.stringify(r)); V.check((eager ? 'eager TALK' : 'waits') + ': raced again, won, done', r.place === 1 && r.step === 'done'); }
  V.summary(h);
};
