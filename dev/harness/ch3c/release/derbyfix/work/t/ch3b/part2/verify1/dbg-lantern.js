// debug: unlock.js's first part, then the lantern catch, with the fish's state printed
module.exports = async (page, h) => {
  const ready = () => page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.setViewportSize({ width: 844, height: 390 });
  if (!process.env.SKIP1) {
    await page.goto(h.url); await ready(); await page.evaluate(() => localStorage.clear());
    await page.goto(h.url + '?map=rime'); await ready(); await page.waitForTimeout(600);
    await page.click('[data-map=rime]'); await page.waitForTimeout(700);
    await page.evaluate(() => localStorage.clear());
  }
  await page.goto(h.url); await page.waitForTimeout(1200);
  console.log('ready?', await page.evaluate(() => !!window.__dive));
  await page.click('#start'); await page.waitForTimeout(500);
  const r0 = await page.evaluate(() => ({ outfit: window.__dive.P.outfit, mode: window.__dive.G.mode, step: window.__dive.story.step }));
  console.log('after start', JSON.stringify(r0));
  // skip echo 1 by teleport
  await page.evaluate(() => { const d = window.__dive, P = d.P, t = d.story.target; P.pos.copy(t); P.air = 200; for (let i = 0; i < 60; i++) d.step(1 / 60); });
  console.log('step', await page.evaluate(() => window.__dive.story.step));
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P; P.air = 200;
    const f = d.fish.fish.find((f) => f.quest && !f.dead);
    if (!f) return { nofish: true, n: d.fish.fish.length };
    const out = [];
    P.pos.copy(f.pos); P.pos.z -= 7; P.pos.y += 0.5; P.yaw = 0; P.pitch = 0; for (let i = 0; i < 20; i++) d.step(1 / 60);
    for (let k = 0; k < 6 && !f.dead; k++) {
      P.pos.copy(f.pos); P.pos.z -= 3; P.yaw = 0; P.pitch = 0; P.cool = 0; f.immune = 0;
      d.input.state.a.pressed = true; d.input.state.a.down = false; d.input.state.a.released = true;
      let minD = 99;
      for (let i = 0; i < 40; i++) { d.step(1 / 60); minD = Math.min(minD, P.pos.distanceTo(f.pos)); }
      out.push({ k, dead: f.dead, state: f.state, minD: +minD.toFixed(2), dashT: P.dashT, mode: d.G.mode, paused: d.G.paused, en: d.input.state.enabled, sp: f.sp.id, camo: f.camo, immune: f.immune, outfit: P.outfit, stun: P.stunT });
    }
    return out;
  });
  console.log(JSON.stringify(r));
  console.log('errors', h.log.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 5));
};
