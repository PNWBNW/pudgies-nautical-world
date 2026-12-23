// The whole story, end to end, by teleport: five echoes, the ghost after each, the shard, the ending screen.
// node harness.js t4.js   (screenshots land in story/)
module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch3b/part2/verify1/shots/';
  await page.setViewportSize({ width: 844, height: 390 });
  const st = () => page.evaluate(() => { const d = window.__dive, s = d.story; return { step: s.step, done: s.done, where: s.where, score: d.G.score, depth: +(-d.P.pos.y).toFixed(1), target: s.target.toArray().map((n) => +n.toFixed(1)), needsScuba: s.needsScuba, ghost: s.ghost.on }; });
  const ff = (secs) => page.evaluate((n) => { const d = window.__dive; for (let i = 0; i < n; i++) d.step(1 / 60); }, Math.round(secs * 60));
  const shot = async (name) => { await page.waitForTimeout(250); await page.screenshot({ path: S + name + '.png' }); };
  // stand `back` metres from the target, looking at it (dx, dz: which side)
  const face = (back, up = 0.4) => page.evaluate(([back, up]) => {
    const d = window.__dive, P = d.P, t = d.story.target;
    let best = null;
    for (let k = 0; k < 16; k++) { const a = k * 0.3927, p = t.clone(); p.x += Math.sin(a) * back; p.z += Math.cos(a) * back; p.y += up; const c = d.world.solidDist(p); if (!best || c > best.c) best = { p, c, a }; if (c > 2) break; }
    P.pos.copy(best.p); P.vel.set(0, 0, 0); P.yaw = best.a + Math.PI; P.pitch = Math.atan2(-up, back); P.stunT = 0;
    for (let i = 0; i < 40; i++) d.step(1 / 60);
  }, [back, up]);
  // turn the diver's view to the ghost
  const look = () => page.evaluate(() => { const d = window.__dive, P = d.P, g = d.story.ghost.pos, dx = g.x - P.pos.x, dy = g.y - P.pos.y - 0.6, dz = g.z - P.pos.z; P.yaw = Math.atan2(dx, dz); P.pitch = Math.max(-1, Math.min(1, Math.atan2(dy, Math.hypot(dx, dz)))); P.vel.set(0, 0, 0); for (let i = 0; i < 12; i++) d.step(1 / 60); });
  const fail = (m) => { console.log('FAIL', m); process.exitCode = 1; };

  await page.goto(h.url); await page.waitForTimeout(1200);
  await shot('t4-title');
  await page.click('#start'); await page.waitForTimeout(500);
  // two thumbs: the left swims, the right steers
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await touch('touchStart', [{ x: 90, y: 300, id: 1 }]);
  await touch('touchMove', [{ x: 90, y: 240, id: 1 }]);
  await page.waitForTimeout(400);
  await touch('touchStart', [{ x: 90, y: 240, id: 1 }, { x: 600, y: 250, id: 2 }]).catch((e) => console.log('ts2', e.message));
  await touch('touchMove', [{ x: 90, y: 240, id: 1 }, { x: 640, y: 250, id: 2 }]);
  await page.waitForTimeout(400);
  const y1 = await page.evaluate(() => window.__dive.P.yaw);
  await touch('touchEnd', []);
  console.log('yaw after right-stick right (should be negative):', y1.toFixed(2));
  await ff(2.6);
  await shot('t4-ghost-start');
  await ff(1.2); await look();
  await shot('t4-ghost-start-swims');
  console.log('start', JSON.stringify(await st()), 'card:', await page.evaluate(() => document.getElementById('story-title').textContent));

  for (let i = 0; i < 5; i++) {
    const s = await st();
    if (s.done) break;
    if (s.step !== i) fail(`expected step ${i}, at ${s.step}`);
    // every echo must be in water, not rock
    const ok = await page.evaluate(() => { const d = window.__dive, t = d.story.target; return { solid: +d.world.solidDist(t).toFixed(2), cave: !!d.world.inCave(t, 0), y: +t.y.toFixed(1) }; });
    if (ok.solid < 0.5) fail('echo in rock: ' + JSON.stringify(ok));
    // (SNORKEL=1: stay on the snorkel the whole way; its breath topped up as the scuba's would be)
    await page.evaluate(([i, snork]) => { const d = window.__dive, P = d.P; P.air = snork ? 30 : 200; P.floatUp = false; if (!snork && i >= 2 && P.outfit !== 'scuba') d.setOutfit('scuba'); document.getElementById('story').classList.add('hidden'); }, [i, !!process.env.SNORKEL]);
    if (i === 1) {
      await page.evaluate(() => { const d = window.__dive, P = d.P, f = d.fish.fish.find((f) => f.quest && !f.dead); P.pos.copy(f.pos); P.pos.z -= 7; P.pos.y += 0.5; P.yaw = 0; P.pitch = 0; for (let i = 0; i < 20; i++) d.step(1 / 60); });
      await shot('t4-echo2-lantern');
      const r = await page.evaluate(() => {
        const d = window.__dive, P = d.P, f = d.fish.fish.find((f) => f.quest && !f.dead);
        for (let k = 0; k < 6 && !f.dead; k++) { P.pos.copy(f.pos); P.pos.z -= 3; P.yaw = 0; P.pitch = 0; P.cool = 0; f.immune = 0; d.input.state.a.pressed = true; d.input.state.a.down = false; d.input.state.a.released = true; for (let i = 0; i < 40; i++) d.step(1 / 60); }
        return f.dead;
      });
      if (!r) { fail('lantern not caught'); console.log('DUMP', JSON.stringify(await page.evaluate(() => { const d = window.__dive, P = d.P, f = d.fish.fish.find((f) => f.quest); return { f: f && { dead: f.dead, state: f.state, pos: f.pos.toArray().map(n => +n.toFixed(2)), immune: f.immune, camo: f.camo, cave: !!f.group?.cave, sd: +d.world.solidDist(f.pos).toFixed(2), floor: +d.world.floorDepth?.(f.pos.x, f.pos.z)?.toFixed?.(2) }, P: { pos: P.pos.toArray().map(n => +n.toFixed(2)), stun: P.stunT, cool: P.cool, dash: P.dashT, outfit: P.outfit, air: P.air, float: P.floatUp, leap: P.leap, surf: P.atSurface }, G: { mode: d.G.mode, paused: d.G.paused, lock: !!d.G.lock, slow: d.G.slowT }, en: d.input.state.enabled }; }))); }
    } else if (i === 4) {
      await face(11, 2.5);
      await shot('t4-shard-ruins');
      await face(6.5, 1.2);
      await shot('t4-shard-close');
      await page.evaluate(() => { const d = window.__dive; d.P.stunT = 0; d.P.pos.copy(d.story.target); d.step(1 / 60); });
    } else {
      if (i === 2) {
        await face(6, 0.5);
        await shot('t4-echo3-kelp-hidden');
        await page.evaluate(() => { const d = window.__dive; d.P.bubbleCd = 0; d.input.state.b.pressed = true; for (let k = 0; k < 70; k++) d.step(1 / 60); });
        if (!(await page.evaluate(() => { let e = null; window.__dive.camera.parent.traverse((o) => { if (o.name === 'echo') e = o; }); return e.visible; }))) fail('bubble ring did not shake the echo loose');
      }
      await face(i === 3 ? 4.5 : 5, 0.4);
      await shot('t4-echo' + (i + 1) + '-' + (s.where || '').replace(/[^a-z]+/gi, '-').toLowerCase());
      await page.evaluate(() => { const d = window.__dive, P = d.P, t = d.story.target; P.pos.sub(t).setLength(2.2).add(t); for (let k = 0; k < 4; k++) d.step(1 / 60); });
    }
    const a = await st();
    console.log(i, s.where, 'depth', -s.target[1], 'scuba', s.needsScuba, '->', JSON.stringify(a), '|', await page.evaluate(() => document.getElementById('story-text').textContent));
    if (i < 4) {
      if (a.step !== i + 1) fail(`echo ${i + 1} not collected`);
      if (!a.ghost) fail('no ghost after echo ' + (i + 1));
      await ff(1.5); await look(); await shot(`t4-ghost${i + 1}-appears`);
      await ff(1.0); await look(); await shot(`t4-ghost${i + 1}-swims`);
      const g = await page.evaluate(() => { const d = window.__dive, g = d.story.ghost; return { on: g.visible, solid: +d.world.solidDist(g.pos).toFixed(2), toTarget: +g.pos.distanceTo(d.story.target).toFixed(1) }; });
      if (g.solid < 0) fail('ghost in rock ' + JSON.stringify(g));
      await ff(6);
      const b = await page.evaluate(() => ({ ghost: window.__dive.story.ghost.visible, card: document.getElementById('story-title').textContent, hidden: document.getElementById('story').classList.contains('hidden') }));
      if (b.ghost) fail('ghost still there after 9 s');
      console.log('   ghost', JSON.stringify(g), 'next card:', b.card, b.hidden ? '(hidden)' : '');
    }
  }
  await ff(2.2); await page.waitForTimeout(300);
  const end = await page.evaluate(() => ({ shown: !document.getElementById('ending').classList.contains('hidden'), text: document.getElementById('ending').innerText.replace(/\s+/g, ' '), paused: window.__dive.G.paused, saved: JSON.parse(localStorage.getItem('deep-breath-v1')).story }));
  console.log('ending', JSON.stringify(end));
  if (!end.shown) fail('ending screen not shown');
  const fits = () => page.evaluate(() => { const p = document.querySelector('#ending .panel').getBoundingClientRect(), b = document.getElementById('ending-close').getBoundingClientRect(), pn = document.querySelector('#ending .panel'); return { w: innerWidth, h: innerHeight, panel: [Math.round(p.left), Math.round(p.top), Math.round(p.right), Math.round(p.bottom)], button: [Math.round(b.top), Math.round(b.bottom)], scrolls: pn.scrollHeight > pn.clientHeight + 1 }; });
  await shot('t4-ending-390'); console.log('fit 390', JSON.stringify(await fits()));
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {}); await page.waitForTimeout(200);   // a phone goes full screen at Start; headless Chromium cannot resize a full-screen window
  await page.setViewportSize({ width: 844, height: 300 }); await shot('t4-ending-300'); console.log('fit 300', JSON.stringify(await fits()));
  await page.setViewportSize({ width: 390, height: 844 }); await shot('t4-ending-portrait'); console.log('fit portrait', JSON.stringify(await fits()));
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(400);   // let the layout settle before the tap
  if (await page.evaluate(() => document.getElementById('ending').classList.contains('hidden'))) fail('the ending screen closed by itself');
  await page.click('#ending-close'); await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('quest').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await shot('t4-after');
  const fin = await st();
  if (process.env.SNORKEL && (await page.evaluate(() => window.__dive.P.outfit)) !== 'snorkel') fail('SNORKEL=1 but the outfit changed');
  console.log('final', JSON.stringify(fin), 'outfit', await page.evaluate(() => window.__dive.P.outfit), '| ? says:', await page.evaluate(() => document.getElementById('story-title').textContent + ' / ' + document.getElementById('story-text').textContent));
  if (!fin.done) fail('not done');
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  console.log('errors:', errs.length, errs.slice(0, 5).join(' | '));
  if (errs.length) process.exitCode = 1;
};
