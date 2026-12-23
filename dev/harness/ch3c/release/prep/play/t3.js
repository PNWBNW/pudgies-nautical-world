module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/shots/';
  const tag = process.argv.includes('--mobile') ? 'm' : 'd';
  const st = () => page.evaluate(() => { const d = window.__dive; return { step: d.story.step, done: d.story.done, score: d.G.score, depth: +(-d.P.pos.y).toFixed(1), quest: document.getElementById('quest').textContent }; });
  await page.goto(h.url); await page.waitForTimeout(1200);
  await page.screenshot({ path: S + tag + '3-title.png' });
  await page.click('#start'); await page.waitForTimeout(1200);
  await page.screenshot({ path: S + tag + '3-intro.png' });
  await page.keyboard.down('KeyW');
  for (let i = 0; i < 20 && (await st()).step === 0; i++) await page.waitForTimeout(500);
  console.log('1', JSON.stringify(await st()));
  await page.screenshot({ path: S + tag + '3-echo1.png' });
  await page.waitForTimeout(8000);
  console.log('2 setup', JSON.stringify(await st()));
  await page.screenshot({ path: S + tag + '3-step2.png' });
  // chase bot: aim at quest target via assist, dash when locked
  const chase = async (secs) => { for (let i = 0; i < secs * 4; i++) { const s0 = (await st()).step; await page.evaluate(() => { const d = window.__dive; if (d.G.lock) { d.input.state.a.pressed = true; d.input.state.a.released = true; } }); await page.waitForTimeout(250); if ((await st()).step !== s0) return true; } return false; };
  // put the diver near the quest fish
  const near = () => page.evaluate(() => { const d = window.__dive; const f = d.fish.fish.find(f => f.quest); if (f) { d.P.pos.copy(f.pos); d.P.pos.z -= 7; d.P.yaw = 0; d.P.pitch = 0; } return !!f; });
  console.log('quest fish', await near());
  await page.waitForTimeout(400); await page.screenshot({ path: S + tag + '3-lantern.png' });
  console.log('caught lantern', await chase(30), JSON.stringify(await st()));
  await page.waitForTimeout(8000);
  await page.click('#outfit');
  console.log('3 setup', JSON.stringify(await st()));
  await page.evaluate(() => { const d = window.__dive; const t = d.story; const e = d.world; });
  // find the echo position via the goal: teleport using the hidden echo object in the scene
  await page.evaluate(() => { const d = window.__dive; let echo = null; d.camera.parent.traverse(o => { if (o.geometry && o.geometry.type === 'OctahedronGeometry' && o.parent && o.parent.children.length === 2 && !echo) echo = o.parent; }); d.P.pos.copy(echo.position); d.P.pos.z -= 6; d.P.yaw = 0; d.P.pitch = 0; d.P.air = 120; });
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyW');
  await page.keyboard.press('ShiftLeft'); await page.waitForTimeout(1200);
  await page.screenshot({ path: S + tag + '3-kelp.png' });
  await page.keyboard.down('KeyW');
  for (let i = 0; i < 16 && (await st()).step === 2; i++) await page.waitForTimeout(500);
  console.log('3', JSON.stringify(await st()));
  await page.waitForTimeout(8000);
  console.log('4 setup', JSON.stringify(await st()), await near());
  await page.waitForTimeout(500); await page.screenshot({ path: S + tag + '3-grouper.png' });
  console.log('grouper', await chase(60), JSON.stringify(await st()));
  await page.waitForTimeout(8000);
  await page.evaluate(() => { const d = window.__dive; d.P.air = 120; d.P.pos.set(-10, -40, 95); d.P.yaw = 0; d.P.pitch = -0.5; });
  await page.waitForTimeout(1500); await page.screenshot({ path: S + tag + '3-ruins.png' });
  for (let i = 0; i < 20 && !(await st()).done; i++) await page.waitForTimeout(500);
  console.log('5', JSON.stringify(await st()));
  await page.waitForTimeout(2500); await page.screenshot({ path: S + tag + '3-ending.png' });
};
