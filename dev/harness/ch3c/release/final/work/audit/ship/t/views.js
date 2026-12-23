// The busiest view anywhere on a map: 240 seeded spots over the whole map x 2 headings, water top to floor. MAP, STEP, N
const R = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(R + 'ch3c/part10/lib.js'), count = require('./count.js');
const MAP = process.env.MAP || 'reef', STEP = process.env.STEP || '', N = +(process.env.N || 240);
module.exports = async (page, h) => {
  await page.addInitScript(count); await page.setViewportSize({ width: 844, height: 390 });
  const save = MAP !== 'waterville' ? L.seedDone() : STEP === 'done' ? L.seedDone() : STEP === 'derby' ? L.seed8() : L.seed7({}, STEP || 'grapes');
  save.brinewick = 'later'; save.leanSeen = true; if (MAP === 'reef') save.story = { step: 2, done: false, hints: 0 }; await L.goto(page, h, save, MAP); await L.dive(page, 'scuba'); await page.waitForTimeout(2500);
  const _s = 0; const p0 = await page.evaluate(() => [window.__dive.renderer.info.programs.length, window.__dive.mapId]);
  const out = await page.evaluate(async (N) => {
    const W = await import('/js/world.js'), d = window.__dive, P = d.P; let a = 12345; const rnd = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
    const rows = [], js = []; d.input.state.enabled = false;
    for (let k = 0, tries = 0; k < N && tries < 5000; tries++) {
      const x = rnd() * 380 - 190, z = rnd() * 380 - 190, q = rnd(), yaw = rnd() * 6.28, f = W.floorDepth(x, z);
      if (!(f > 3)) continue; k++;
      const y = q < 0.35 ? -0.3 : -Math.min(95, 0.5 + (f - 2.5) * (q - 0.35) / 0.65);
      for (const yw of [yaw, yaw + 3.1]) {
        d.G.paused = false; for (let i = 0; i < 24; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yw; P.pitch = q < 0.5 ? -0.15 : 0.1; P.air = 250; const t = performance.now(); d.step(1 / 30); js.push(performance.now() - t); }
        const r = await window.__perFrame(); rows.push({ ...r, x: x | 0, y: +y.toFixed(1), z: z | 0, yaw: +yw.toFixed(2) });
      }
    }
    js.sort((p, q) => p - q); const at = (p) => +js[Math.floor((js.length - 1) * p)].toFixed(2);
    const T = [...rows].sort((p, q) => q.tri - p.tri), C = [...rows].sort((p, q) => q.calls - p.calls);
    return { paused: d.G.paused, fish: d.fish.fish.length, n: rows.length, tri: T.slice(0, 3), calls: C.slice(0, 2), p50: T[T.length >> 1].tri, step: { p50: at(.5), p95: at(.95), p99: at(.99), max: at(1) } };
  }, N);
  const p1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log(JSON.stringify({ root: h.url && process.env.GAME_ROOT.split('/').slice(-2).join('/'), MAP: p0[1], STEP, programs: [p0[0], p1], ...out }));
  L.check('no page errors', L.errors(h).length === 0, L.errors(h).slice(0, 2).join('|'));
};
