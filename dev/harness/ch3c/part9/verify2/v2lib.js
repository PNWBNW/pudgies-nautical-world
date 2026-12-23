// verify2 helpers: on top of the part 5..8 libs (gotoWV, dive, setup = the thumbs bot window.__b, check, summary, read)
const L8 = require('../../part8/lib.js');
const KEY = 'deep-breath-v1';
// a chapter-2-done save at a real step (default 'mend', mending day open), a stallion, `ch3x` into ch3, `ranchx` into the ranch
const seedV = (step = 'mend', ch3x = {}, ranchx = {}, paid = null) => {
  const talked = ['hello', 'hattie', 'dusty', 'saddled', 'fed', 'brushed', 'bedded', 'tip-tame', ...(ch3x.talked || [])];
  const s = L8.seed6(step, { seenOpening: true, traded: true, ...ch3x, talked }, { ...L8.STAL('Clover', 'coral', 1), ...ranchx });
  if (paid) s.ch3paid = paid;
  return s;
};
const S = (page) => page.evaluate(() => { const c = window.__ch3, d = window.__dive, sn = c.parts.snails; return { ...sn.state(), shells: d.G.shells, step: c.ch3.s.step, talked: [...c.ch3.s.talked], open: c.parts.story.open, btn: (document.querySelector('#btnB span') || {}).textContent, pip: !document.getElementById('ch3-snail-pips').classList.contains('hidden'), air: d.P.air, y: d.P.pos.y }; });
// in the page: my own approach and hold helpers on the bot (window.__b)
function v2InPage() {
  const B = window.__b, d = window.__dive, w = d.world, P = d.P, V = B.V, sn = window.__ch3.parts.snails;
  if (B.v2) return; B.v2 = true;
  const q = new V();
  const free = (x, y, z, r) => w.solidDist(q.set(x, y, z)) > r;
  // a place to hold still beside a snail, found only from its position: a ring round it, open water, a clear way up
  B.spotFor = (id) => {
    const c = sn.centre(id), s = sn.spots.find((o) => o.id === id); let best = null;
    for (const r of [0.75, 0.9, 1.0]) for (let k = 0; k < 24; k++) for (const dy of [0.3, 0.0, 0.6, -0.2, 0.9]) {
      const a = (k / 24) * Math.PI * 2, x = c.x + Math.cos(a) * r, y = c.y + dy, z = c.z + Math.sin(a) * r;
      if (y > -0.5) continue;
      if (!free(x, y, z, 0.56)) continue;
      if (!s.barn) { let ok = true; for (let yy = y; yy < -0.3; yy += 0.15) if (!free(x, yy, z, 0.5)) { ok = false; break; } if (!ok) continue; }
      const sc = r + Math.abs(dy) * 0.4;
      if (!best || sc < best.sc) best = { x, y, z, sc };
    }
    return best;
  };
  // hold still (no thumbs) up to maxT s: frame by frame, when you went under 0.3 m/s by it and when it came
  B.hold = (id, maxT = 4) => {
    const got = () => (id === 's8' ? sn.state().wanderer : sn.state().carried.includes(id));
    B.bot = true; B.thr = 0; let T = 0, tStill = null, tGot = null, curlMid = null, maxV = 0;
    while (T < maxT) {
      B.tick(); T += 1 / 30;
      const st = sn.state(), v = P.vel.length();
      if (tStill === null && st.target === id && v < 0.3) tStill = T;
      if (tStill !== null) maxV = Math.max(maxV, v);
      if (tStill !== null && curlMid === null && T - tStill > 0.7) curlMid = { you: st.curls[sn.spots.findIndex((o) => o.id === id)], babies: st.babies.slice() };
      if (got()) { tGot = T; break; }
    }
    B.bot = false;
    return { tStill, tGot, held: tGot !== null && tStill !== null ? +(tGot - tStill).toFixed(3) : null, curlMid, maxV: +maxV.toFixed(3) };
  };
}
const v2 = async (page) => { await L8.setup(page); await page.evaluate(v2InPage); };
module.exports = { ...L8, KEY, seedV, S, v2 };
// teleport (no frames stepped: nothing dwells), still, facing (tx, tz)
const tp = (page, x, y, z, tx = null, tz = null) => page.evaluate(([x, y, z, tx, tz]) => { const P = window.__dive.P; P.pos.set(x, y, z); P.vel.set(0, 0, 0); if (tx !== null) P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0; }, [x, y, z, tx, tz]);
// read the open card on with BUBBLE, collecting every page (title, text, html) till it shuts or a page waits
const readAll = (page, max = 30) => page.evaluate((max) => {
  const B = window.__b, st = window.__ch3.parts.story, out = [];
  for (let k = 0; k < max && st.open; k++) {
    const html = document.getElementById('story-text').innerHTML;
    out.push({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent.trim(), html });
    if (document.getElementById('ch3-baby-pick') && window.__ch3.parts.snails.state().babyDue) break;
    B.press('b'); for (let i = 0; i < 4; i++) B.tick();
  }
  return out;
}, max);
// in front of someone at the surface, `off` metres south of them, facing them; settle, return the word on BUBBLE
const toFolk = (page, id, off = 2.2) => page.evaluate(([id, off]) => {
  const c = window.__ch3, B = window.__b, P = window.__dive.P, F = c.parts.cowboys.folk, f = F[id];
  // from the side away from the others nearby (so the nearest TALK is this one)
  let ax = 0, az = 0; for (const k of Object.keys(F)) { const g = F[k]; if (k === id || !g.on) continue; const dx = f.pos.x - g.pos.x, dz = f.pos.z - g.pos.z, dd = Math.hypot(dx, dz); if (dd < 8 && dd > 0.01) { ax += dx / dd; az += dz / dd; } }
  const al = Math.hypot(ax, az); if (al < 0.01) { ax = 0; az = -1; } else { ax /= al; az /= al; }
  const x = f.pos.x + ax * off, z = f.pos.z + az * off;
  P.pos.set(x, -0.3, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(f.pos.x - x, f.pos.z - z); P.pitch = 0;
  B.wait(1.2, 0);
  if (f.kind === 'swim') { B.wait(2.0, 0); const x2 = f.pos.x + ax * off, z2 = f.pos.z + az * off; P.pos.set(x2, -0.3, z2); P.vel.set(0, 0, 0); P.yaw = Math.atan2(f.pos.x - x2, f.pos.z - z2); B.wait(1.2, 0); }   // (a kid swims up to its spot at the top: go to where it is now)
  return { word: c.C.act.word, btn: document.querySelector('#btnB span').textContent, f: [f.pos.x, f.pos.y, f.pos.z] };
}, [id, off]);
module.exports.tp = tp; module.exports.readAll = readAll; module.exports.toFolk = toFolk;
// game-time wait (the game's own frames)
module.exports.gwait = async (page, sec) => { const t0 = await page.evaluate(() => window.__dive.G.time); await page.waitForFunction((t) => window.__dive.G.time >= t, t0 + sec, { polling: 30, timeout: 180000 }); };
