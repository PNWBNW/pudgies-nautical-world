// Exit: "A bot on the snorkel can find all 8 without an air warning". From the arrival spot, a bot with the thumbs
// (the part 5 bot: the stick and the view only) swims at the top to each snail, dives to it, holds still until it
// lets go (Old Wanderer: until she counts as found), comes back up for air, and so on round the lagoon (the Wet Barn
// through its door, a breath in the pocket); then brings them to Hollis and reads the card through, the baby named.
// The bot never gets an air warning (under 6 s of air away from the top).
const L = require('./lib.js');
const ORDER = ['s8', 's7', 's1', 's5', 's4', 's2', 's6', 's3'];
module.exports = async (page, h) => {
  const { check } = L;
  await L.gotoWV(page, h, L.seed9({}));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const leg = (id) => page.evaluate((id) => {
    const B = window.__b, d = window.__dive, P = d.P, S = window.__ch3.parts.snails, s = S.spots.find((q) => q.id === id), c = S.centre(id), V = B.V;
    const out = { id, t0: +B.t.toFixed(1), tries: 0 };
    const top = (x, z) => ({ x, y: -0.25, z });
    const has = () => (id === 's8' ? S.state().wanderer : S.state().carried.includes(id));
    const breathe = () => { B.wait(1.2, 0); };
    const hl = Math.hypot(s.up.x, s.up.z), hx = hl > 0.2 ? s.up.x / hl : 0, hz = hl > 0.2 ? s.up.z / hl : 0;
    const app = { x: c.x + s.up.x * 0.75 + hx * 0.2, y: Math.min(-0.6, c.y + s.up.y * 0.75 + 0.1), z: c.z + s.up.z * 0.75 + hz * 0.2 };
    if (!s.barn) app.y = Math.max(app.y, -d.world.floorDepth(app.x, app.z) + 0.7);   // (you can't go lower than just over the sand)
    const air0 = B.minAir; B.minAir = 1e9;
    if (s.barn) {   // the Wet Barn: in through the west door at the bottom, a breath in the pocket, then the stall rail
      const L = d.world.landmarks.wetBarn;
      B.swim(top(L.door.x - 6, L.door.z), 1, 1.2, 120); breathe();
      B.swim({ x: L.door.x - 3, y: L.door.y, z: L.door.z }, 1, 0.7, 20);
      B.swim({ x: L.door.x + 2, y: L.door.y + 0.3, z: L.door.z }, 0.8, 0.7, 20);
      B.swim({ x: L.pocket.x, y: L.pocket.y - 0.2, z: L.pocket.z }, 0.8, 0.7, 20); breathe();
      B.swim(app, 0.6, 0.45, 20);
      for (let k = 0; k < 4 && !has(); k++) { out.tries++; B.wait(2.2, 0); if (!has()) B.swim(c, 0.25, 0.9, 2); }
      B.swim({ x: L.pocket.x, y: L.pocket.y - 0.2, z: L.pocket.z }, 0.8, 0.7, 20); breathe();
      B.swim({ x: L.door.x + 2, y: L.door.y + 0.3, z: L.door.z }, 0.8, 0.7, 20);
      B.swim({ x: L.door.x - 3, y: L.door.y, z: L.door.z }, 1, 0.7, 20);
      B.swim(top(L.door.x - 6, L.door.z), 1, 0.5, 20); breathe();
    } else {
      B.swim(top(app.x + hx * 1.2, app.z + hz * 1.2), 1, 1.0, 140);
      breathe();
      B.swim(app, 0.6, 0.45, 20);
      for (let k = 0; k < 4 && !has(); k++) { out.tries++; B.wait(2.2, 0); if (!has()) B.swim(c, 0.25, 0.9, 2); }
      B.swim(top(P.pos.x + hx * 1.5, P.pos.z + hz * 1.5), 1, 0.4, 20); breathe();
    }
    out.got = has(); out.t1 = +B.t.toFixed(1); out.minAir = +B.minAir.toFixed(1); B.minAir = Math.min(B.minAir, air0); out.warn = B.warn; out.at = [+P.pos.x.toFixed(1), +P.pos.y.toFixed(1), +P.pos.z.toFixed(1)];
    return out;
  }, id);
  const res = [];
  for (const id of ORDER) { const r = await leg(id); res.push(r); console.log(JSON.stringify(r)); }
  let s = await L.sst(page);
  const air = await page.evaluate(() => ({ minAir: window.__b.minAir, warn: window.__b.warn, t: window.__b.t }));
  check('the bot finds all 8 on the snorkel (7 carried, Old Wanderer found)', s.carried.length === 7 && s.wanderer, JSON.stringify({ carried: s.carried, wanderer: s.wanderer }));
  check('without an air warning (never under 6 s of air away from the top)', !air.warn, JSON.stringify(air));
  // to Hollis: TALK, read on, pick the baby's name (1), read to the end
  const H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.hollis);
  await page.evaluate((H) => { const B = window.__b; B.swim({ x: H.x, y: -0.25, z: H.z - 2 }, 1, 1.2, 140); B.wait(0.5, 0); B.press('b'); for (let i = 0; i < 6; i++) B.tick(); }, H);
  const pages = await L.readCard(page, 40);
  await page.keyboard.press('Digit1'); await page.waitForTimeout(200);
  const rest = await L.readCard(page, 10);
  s = await L.sst(page);
  console.log(JSON.stringify([...pages, ...rest].map((p) => p.title)));
  check('given all 7 at once (named in turn), +35 pearl shells, the baby named with the 1 key', s.given.length === 7 && s.baby === 'Jellybean' && s.paid.snails.length === 7 && s.paid.wanderer, JSON.stringify({ given: s.given, baby: s.baby, shells: s.shells }));
  check('the whole run, in game time', true, `${air.t.toFixed(0)} s`);
  L.summary(h);
};
