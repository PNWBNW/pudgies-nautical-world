// From the worst spots found so far, look round for the worst view near them (hill climb): reef and Waterville, build or live
const R = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(R + 'ch3c/part10/lib.js'), count = require('./count.js');
const MAP = process.env.MAP || 'reef';
const FROM = { reef: [[34, -21.5, -71, 5.85], [-45, -12, 30, 1.57], [-35.3, -26, 80, 0]], rime: [[130, -14, 60, 3], [34, -.3, 136, 3.14]], waterville: [[-80, -.3, -90, 1.01], [-30, -3.2, -94, 4.9], [34, -1.2, 26, 3.6]] }[MAP];
module.exports = async (page, h) => {
  await page.addInitScript(count); await page.setViewportSize({ width: 844, height: 390 });
  const save = MAP === 'waterville' ? (process.env.STEP === 'done' ? L.seedDone() : L.seed8()) : L.seedDone(); save.brinewick = 'later'; if (MAP === 'reef') save.story = { step: 2, done: false, hints: 0 };
  await L.goto(page, h, save, MAP); await L.dive(page, 'scuba'); await page.waitForTimeout(2500);
  for (const s of FROM) { const r = await page.evaluate(async ([s, N]) => {
    const d = window.__dive, P = d.P, fl = (await import('/js/world.js')).floorDepth; d.input.state.enabled = false; let a = 777; const rnd = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648 - .5; };
    const see = async ([x, y, z, yaw]) => { d.G.paused = false; for (let i = 0; i < 24; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 250; d.step(1 / 30); } return window.__perFrame(); };
    let best = s, b = await see(s), wc = b.calls; for (let k = 0; k < N; k++) { const w = k < N / 2 ? 1 : .4, q = [best[0] + rnd() * 24 * w, 0, best[2] + rnd() * 24 * w, best[3] + rnd() * 2.4 * w]; const f = fl(q[0], q[2]); if (!(f > 3)) continue; q[1] = Math.max(-f + 1.5, Math.min(-.3, best[1] + rnd() * 10 * w)); const r = await see(q); wc = Math.max(wc, r.calls); if (r.tri > b.tri) { b = r; best = q; } }
    return { best: best.map((v) => +v.toFixed(1)), tri: b.tri, calls: b.calls, worstCalls: wc }; }, [s, +(process.env.N || 90)]); console.log(process.env.GAME_ROOT.split('/').slice(-2).join('/'), MAP, JSON.stringify(s), JSON.stringify(r)); }
};
