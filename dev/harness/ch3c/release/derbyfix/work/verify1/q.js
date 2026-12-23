// verify1's own helpers (saves and the dive come from part 8's lib; the bot, the line-up and the checks are mine)
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part8/lib.js');
let p = 0, f = 0; const check = (n, ok, i = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (i !== '' ? '  ' + (typeof i === 'string' ? i : JSON.stringify(i)) : '')); ok ? p++ : f++; return ok; };
const summary = (h) => { const e = h.log.filter((l) => /pageerror|\[error\]/.test(l)); check('no page errors', !e.length, e.slice(0, 3).join('|')); console.log(`RESULT ${f ? 'FAIL' : 'PASS'} (${p} passed, ${f} failed)`); if (f) process.exitCode = 1; };
function inPage() {
  if (window.__q) return;
  const d = window.__dive, st = d.input.state, c = window.__ch3, D = c.parts.derby, R = c.parts.ride;
  const ang = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const Q = window.__q = { on: false, mx: 0, my: 0, lx: 0, ly: 0, tapB: false, tapA: false, t: 0, ang };
  const poll0 = d.input.poll; let sb = 0, sa = 0;
  d.input.poll = (dt) => { poll0(dt); if (!Q.on) return; st.moveY = Q.my; st.moveX = Q.mx; st.moving = !!(Q.my || Q.mx); st.lookX = Q.lx; st.lookY = Q.ly; st.lookDX = st.lookDY = 0; st.lookIdle = 2;
    if (Q.tapB) { st.b.pressed = st.b.down = true; Q.tapB = false; sb = 1; } else if (sb) { st.b.pressed = st.b.down = false; st.b.released = true; sb = 0; }
    if (Q.tapA) { st.a.pressed = st.a.down = true; Q.tapA = false; sa = 1; } else if (sa) { st.a.pressed = st.a.down = false; st.a.released = true; sa = 0; } };
  Q.tick = (n = 1) => { for (let i = 0; i < n; i++) { d.step(1 / 30); Q.t += 1 / 30; } };
  Q.reset = () => { c.parts.story.hide?.(); c.ch3.patch({ derbyWon: false, done: false, helpedAbe: null }); c.ch3.setStep('derby'); D.end(); D.begin(); Q.tick(3); };
  // beside Ma Hattie, TALK, the 3-2-1, until 'race' (hold: ticks after 'Go')
  Q.line = () => { if (R.mounted) R.dismount(); R.place('near'); const l = D.lineSpot; R.h.pos.set(l.x - 3, -0.4, l.z + 2.5); R.h.yaw = Math.atan2(l.x - R.h.pos.x, l.z - R.h.pos.z); R.mount(null, { seated: true }); R.energy = 1; Q.on = true; Q.mx = Q.my = 0; Q.tick(20); const w = c.C.act.word; Q.tapB = true; Q.tick(4); return w + '>' + D.stateName; };
  Q.go = () => { const r = Q.line(); let n = 0; while (D.stateName !== 'race' && n++ < 400) Q.tick(); return r + '>' + D.stateName; };
}
const setup = async (page, h, extra = {}, energy = 1) => { if (!h.log.length || true) { if ((page.viewportSize() || {}).width !== 844) await page.setViewportSize({ width: 844, height: 390 }); } await L.gotoWV(page, h, L.seed8(extra, energy)); await L.dive(page, 'snorkel'); await L.setup(page); await page.evaluate(inPage); };
const shot = (page, n) => page.screenshot({ path: __dirname + '/shots/' + n + '.png' });
module.exports = { L, check, summary, setup, shot };
