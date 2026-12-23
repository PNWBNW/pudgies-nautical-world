// part 8 test helpers, on top of part 7's
const L7 = require('../part7/lib.js');
const TALKED8 = [...L7.TALKED7, 'rope', 'supper'];
// a save at step 'derby' (mending day done), stallion with `energy`, `extra` into ch3
const seed8 = (extra = {}, energy = 1, step = 'derby') => L7.seed6(step, { talked: TALKED8.slice(), mended: 5, seenOpening: true, traded: true, ...extra }, L7.STAL('Clover', 'coral', energy));
const dst = (page) => page.evaluate(() => { const c = window.__ch3; return { ...c.parts.derby.state(), step: c.ch3.s.step, energy: +c.parts.ride.energy.toFixed(3), riding: c.parts.ride.riding }; });
// on your stallion, at the line, near Ma Hattie
const toLine = (page, energy = null) => page.evaluate((e) => {
  const c = window.__ch3, R = c.parts.ride, d = window.__dive, D = c.parts.derby, B = window.__b;
  if (R.mounted) R.dismount();
  R.place('near'); const ls = D.lineSpot; R.h.pos.set(ls.x - 4, -0.4, ls.z + 3); R.h.yaw = Math.PI * 0.75; R.mount(null, { seated: true });
  if (e !== null) R.energy = e;
  for (let i = 0; i < 6; i++) B.tick();
  return { at: [R.h.pos.x, R.h.pos.z], word: c.C.act.word };
}, energy);
module.exports = { ...L7, seed8, dst, toLine, TALKED8 };
// the race bot, in the page: window.__rb.run(opts) rides one whole race from the line (Ma Hattie talked to) to home.
// opts: { seed, help: true|false|null (null: as it comes, never pressing), gallop: false, still: false, rings: 0.75, lanes: false }
function rbInPage() {
  if (window.__rb) return;
  const d = window.__dive, st = d.input.state, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, B = window.__b;
  const ang = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const rb = window.__rb = { o: null, rng: null, log: [] };
  const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const poll0 = d.input.poll;
  let steer = 0, thr = 0, takeRing = new Map(), helpAt = -1, gal = 0;
  d.input.poll = (dt) => { poll0(dt); if (rb.o) { st.moveY = thr; st.moving = thr > 0; st.moveX = steer; st.lookX = 0; st.lookY = 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 2; } };
  rb.drive = () => {
    const o = rb.o, me = D.me, h = R.h; if (!h || !o) return;
    if (o.still) { steer = 0; thr = 0; return; }
    thr = 1;
    const s = me.s, look = o.look;
    let lat = o.lat0;
    // rings ahead: aim for the ones it means to take
    for (const rg of D.RINGS) { let dd = rg.s - s; if (dd < -300) dd += D.LEN; if (dd > -1 && dd < 22) { if (!takeRing.has(rg)) takeRing.set(rg, rb.rng() < o.rings); if (takeRing.get(rg)) { lat = rg.lat; break; } else if (o.avoid) { lat = 4.4; break; } } }
    // crates: keep between them (no items)
    for (const cr of D.CRATES) { let dd = cr.s - s; if (dd < -300) dd += D.LEN; if (dd > -2 && dd < 14 && Math.abs(lat - cr.lat) < 2.2) lat = 2; }
    // jellies: round them
    for (const j of D.JELLIES) { let dd = j.s - s; if (dd < -300) dd += D.LEN; if (dd > -1 && dd < 10 && Math.abs(lat - j.lat) < 2.4) lat = j.lat + (lat >= j.lat ? 2.6 : -2.6); }
    lat = Math.max(-5.5, Math.min(5.5, lat));
    const T = D.posAt(s + look, lat + (rb.rng() - 0.5) * o.noise);
    const want = Math.atan2(T.x - h.pos.x, T.z - h.pos.z), dy = ang(want, R.yaw);
    steer = Math.max(-1, Math.min(1, -dy * o.gain));
    // the gallop, now and then, on a straight (if allowed)
    st.a.pressed = false;
    if (o.gallop && R.pips > 1 && Math.abs(dy) < 0.15 && (gal -= 1 / 30) <= 0) { st.a.pressed = true; st.a.down = true; gal = 4; }
    // HELP
    if (c.C.act.word === 'HELP' && o.help) { if (helpAt < 0) helpAt = B.t + o.react; if (B.t >= helpAt) { helpAt = -1; st.b.pressed = true; st.b.down = true; } }
  };
  rb.start = (o) => {
    rb.o = { seed: 1, help: true, gallop: false, still: false, rings: 0.75, look: 9, gain: 3.5, noise: 0.6, react: 0.6, lat0: 0, ...o };
    rb.rng = mul(rb.o.seed * 7919 + 13);
    if (o.react !== undefined) rb.o.react0 = o.react;
    rb.o.look = 8 + rb.rng() * 4; rb.o.gain = 2.6 + rb.rng() * 1.6; rb.o.react = rb.o.react0 ?? 0.3 + rb.rng() * 2.2; rb.o.lat0 = (rb.rng() - 0.5) * 2;
    takeRing = new Map(); helpAt = -1; gal = 0;
  };
  rb.ticks = (n) => { for (let i = 0; i < n; i++) { rb.drive(); B.tick(); st.b.pressed = false; st.b.down = false; st.a.pressed = false; st.a.down = false; } };
  rb.stop = () => { rb.o = null; steer = 0; thr = 0; };
}
// one race from the line: talk to Ma Hattie, the 3-2-1, ride till you are home (or `maxT` s)
async function race(page, o = {}, maxT = 260) {
  await page.evaluate(rbInPage);
  await page.evaluate((o) => window.__rb.start(o), o);
  const r0 = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; return D.startNow(); });
  let T = 0, s = null;
  while (T < maxT) {
    s = await page.evaluate(() => { window.__rb.ticks(150); const D = window.__ch3.parts.derby; return { st: D.stateName, done: D.me.done }; });
    T += 5;
    if (s.done) break;
  }
  const out = await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__rb.stop(); return D.state(); });
  out.started = r0; out.T = T;
  return out;
}
module.exports.race = race;
module.exports.rbInPage = rbInPage;
// after you are home: read every card that opens (BUBBLE on through it), till the step is 'done' or maxT s.
// returns the pages read [{ title, text }]
async function readOn(page, maxT = 120) {
  const pages = [];
  for (let T = 0; T < maxT; T += 1) {
    const r = await page.evaluate(() => {
      const c = window.__ch3, B = window.__b, out = [];
      for (let i = 0; i < 30; i++) {
        if (c.parts.story.open) {
          out.push({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent });
          B.press('b'); for (let k = 0; k < 6; k++) B.tick();
        } else B.tick();
      }
      return { out, step: c.ch3.s.step, st: c.parts.derby.stateName };
    });
    for (const p of r.out) if (!pages.length || pages[pages.length - 1].text !== p.text || pages[pages.length - 1].title !== p.title) pages.push(p);
    if (r.step === 'done' && !(await page.evaluate(() => window.__ch3.parts.story.open))) break;
    if (r.st === 'line' && pages.length) break;   // (a race lost: back at the line)
  }
  return pages;
}
module.exports.readOn = readOn;
