// verify2 bot: from the arrival spot, on the snorkel, the thumbs only (stick + view), find all 8 by my own route and my
// own approach (a hold-still place found from each snail's position alone: open water round it with a clear way up),
// at the top between dives; the Wet Barn straight in through its door to the rail (no breath in the pocket first),
// then up into the pocket, out again. Never an air warning (under 6 s away from the top), never floated up.
// Then swim to Hollis, TALK, read it all, name the baby with the 2 key. Game time and the lowest air are reported.
const L = require('./v2lib.js');
const ORDER = ['s8', 's5', 's1', 's7', 's2', 's3', 's6', 's4'];
module.exports = async (page, h) => {
  const { check } = L;
  await L.gotoWV(page, h, L.seedV('derby', { mended: 5, talked: ['rope', 'supper'] }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  const leg = (id) => page.evaluate((id) => {
    const B = window.__b, d = window.__dive, P = d.P, sn = window.__ch3.parts.snails, s = sn.spots.find((o) => o.id === id);
    const got = () => (id === 's8' ? sn.state().wanderer : sn.state().carried.includes(id));
    const out = { id, t0: +B.t.toFixed(1), tries: 0, legs: [] };
    const air0 = B.minAir; B.minAir = 1e9;
    const sw = (t, thr, r, maxT) => { const T = B.swim(t, thr, r, maxT); const dd = Math.hypot(t.x - P.pos.x, t.y - P.pos.y, t.z - P.pos.z); out.legs.push([+T.toFixed(1), +dd.toFixed(1)]); return dd; };
    const a = B.spotFor(id);
    if (!a) { out.err = 'no spot'; return out; }
    const W = { s2: [{ x: 10, z: 22 }], s3: [{ x: 6, z: 24 }, { x: -20, z: 18 }], s6: [], s4: [{ x: -40, z: 85 }, { x: 60, z: 70 }] }[id] || [];
    for (const w of W) sw({ x: w.x, y: -0.25, z: w.z }, 1, 1.5, 120);
    if (s.barn) {
      const Lb = d.world.landmarks.wetBarn;
      sw({ x: Lb.door.x - 5, y: -0.25, z: Lb.door.z }, 1, 1.2, 150); B.wait(1.5, 0);
      sw({ x: Lb.door.x - 2, y: Lb.door.y, z: Lb.door.z }, 1, 0.6, 15);
      sw({ x: Lb.door.x + 1.5, y: Lb.door.y + 0.2, z: Lb.door.z }, 0.9, 0.6, 15);
      sw(a, 0.6, 0.35, 20);
      for (let k = 0; k < 3 && !got(); k++) { out.tries++; const r = B.hold(id, 3); out.hold = r.held; if (!got()) sw(a, 0.3, 0.25, 3); }
      sw({ x: Lb.pocket.x, y: Lb.pocket.y - 0.2, z: Lb.pocket.z }, 0.9, 0.6, 20); B.wait(1.5, 0);
      sw({ x: Lb.door.x + 1.5, y: Lb.door.y + 0.2, z: Lb.door.z }, 0.9, 0.6, 20);
      sw({ x: Lb.door.x - 2, y: Lb.door.y, z: Lb.door.z }, 1, 0.6, 15);
      sw({ x: Lb.door.x - 5, y: -0.25, z: Lb.door.z }, 1, 0.5, 20); B.wait(1.5, 0);
    } else {
      sw({ x: a.x, y: -0.25, z: a.z }, 1, 1.0, 200); B.wait(1.5, 0);
      sw(a, 0.6, 0.35, 20);
      for (let k = 0; k < 3 && !got(); k++) { out.tries++; const r = B.hold(id, 3); out.hold = r.held; if (!got()) sw(a, 0.3, 0.25, 3); }
      sw({ x: P.pos.x, y: -0.25, z: P.pos.z }, 1, 0.3, 20); B.wait(1.5, 0);
    }
    out.got = got(); out.t1 = +B.t.toFixed(1); out.minAir = +B.minAir.toFixed(1); B.minAir = Math.min(B.minAir, air0); out.warn = B.warn; out.floats = B.floats;
    return out;
  }, id);
  const res = [];
  for (const id of ORDER) { const r = await leg(id); res.push(r); console.log(JSON.stringify(r)); }
  let s = await L.S(page);
  const air = await page.evaluate(() => ({ minAir: +window.__b.minAir.toFixed(1), warn: window.__b.warn, floats: window.__b.floats, t: +window.__b.t.toFixed(0) }));
  check('my bot finds all 8 on the snorkel (7 carried, Old Wanderer found)', s.carried.length === 7 && s.wanderer, JSON.stringify({ carried: s.carried, wanderer: s.wanderer }));
  check('every pickup took the 1.5 s hold (1.45..1.6 s)', res.filter((r) => r.hold != null).every((r) => r.hold >= 1.45 && r.hold <= 1.6), JSON.stringify(res.map((r) => [r.id, r.hold, r.tries])));
  check('no air warning on the snorkel, never floated up', !air.warn && air.floats === 0, JSON.stringify(air));
  // to Hollis
  const H = await page.evaluate(() => { const f = window.__ch3.parts.cowboys.folk.hollis; return { x: f.pos.x, z: f.pos.z }; });
  await page.evaluate((H) => { const B = window.__b; B.swim({ x: 20, y: -0.25, z: 10 }, 1, 2, 120); B.swim({ x: H.x + 2.2, y: -0.25, z: H.z - 0.5 }, 1, 0.8, 120); B.wait(1, 0); }, H);
  s = await L.S(page);
  check('at Hollis: TALK', s.word === 'TALK', String(s.word));
  const sh0 = s.shells;
  await page.evaluate(() => window.__b.press('b'));
  const pages = await L.readAll(page, 40);
  await page.keyboard.press('Digit2'); await page.waitForTimeout(200);
  const rest = await L.readAll(page, 10);
  s = await L.S(page);
  const titles = [...pages, ...rest].map((p) => p.title);
  console.log(JSON.stringify(titles));
  check('all 7 given in one card, named in order, +35, the baby named Gumball (2 key), the last word Hollis\'s', s.given.length === 7 && s.shells === sh0 + 35 && s.baby === 'Gumball' && ['Gumdrop', 'Captain', 'Sir Slime', 'Pebble', 'Doodle', 'Sprinkles', 'Marigold'].every((n) => titles.includes(n)) && titles[titles.length - 1] === 'Hollis Quill' && !s.open, JSON.stringify({ g: s.given, sh: s.shells - sh0, b: s.baby }));
  check('the whole run', true, `${air.t} s of game time, lowest air ${air.minAir} s`);
  L.summary(h);
};
