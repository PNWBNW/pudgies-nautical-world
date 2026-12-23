module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/shots/';
  await page.goto(h.url); await page.waitForTimeout(800);
  await page.tap('#start'); await page.waitForTimeout(1500);
  await page.screenshot({ path: S + 'm7-start.png' });
  // go sit inside a jellyfish
  const r = await page.evaluate(async () => {
    const d = window.__dive; d.setOutfit('scuba'); d.P.air = 90;
    let j = null; d.camera.parent.traverse(o => { if (!j && o.userData && o.userData.ph !== undefined && o.userData.s && o.children.length === 2) j = o; });
    d.P.pos.copy(j.position); d.P.pos.y -= 2; d.P.pos.z -= 6; d.P.yaw = 0; d.P.pitch = 0.2;
    await new Promise(r => setTimeout(r, 500));
    d.P.pos.copy(j.position); d.P.pos.y -= 1.5;
    await new Promise(r => setTimeout(r, 300));
    const a = { stun: d.P.stunT };
    d.input.state.moveY = 1;
    await new Promise(r => setTimeout(r, 1200));
    a.speedWhileStunned = d.P.vel.length(); a.stun2 = d.P.stunT;
    return a;
  });
  console.log(JSON.stringify(r));
  await page.screenshot({ path: S + 'm7-stun.png' });
  await page.waitForTimeout(5000);
  console.log('after', await page.evaluate(() => window.__dive.P.stunT));
  await page.evaluate(() => { const d = window.__dive; d.P.air = 90; d.P.pos.set(Math.sin(118 * 0.035) * 14 - 16, -44, 100); d.P.yaw = 0.7; d.P.pitch = -0.3; });
  await page.waitForTimeout(900);
  await page.screenshot({ path: S + 'm7-ruins.png' });
};
