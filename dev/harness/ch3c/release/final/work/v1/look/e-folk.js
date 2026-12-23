// close pictures with a free camera. ON=folk,player,riders,coats,sand SIZE=desk
const A = require('./lib.js'); const ON = (process.env.ON || 'player,folk,riders').split(','), T = process.env.SIZE || 'desk';
module.exports = async (p0, h) => { const page = await A.at(h, T);
  await A.goto(page, h, A.seedDone({}, { snailsGiven: ['s1', 's2', 's3'] }), 'waterville'); await A.startDive(page, 'snorkel'); await A.setup(page);
  await page.waitForTimeout(500); await A.ui(page, false);
  // the camera set at a point, looking at one, the game held still
  const look = async (name, cam, tgt, hideP = false) => { await page.evaluate(([c, t, hp]) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = !hp; d.camera.position.set(...c); d.camera.up.set(0, 1, 0); d.camera.lookAt(...t); d.camera.updateMatrixWorld(); d.topside?.update(0, d.camera, null); }, [cam, tgt, hideP]); await page.waitForTimeout(150); await A.shot(page, name + '-' + T); await page.evaluate(() => { const d = window.__dive; d.G.paused = false; d.penguin.root.visible = true; }); };
  if (ON.includes('player')) for (const outfit of ['snorkel', 'scuba']) for (const hat of [true, false]) {
    await page.evaluate(([o, hat]) => { const d = window.__dive; d.setOutfit(o, false); d.applyHat ? d.applyHat(hat) : 0; }, [outfit, hat]);
    await A.put(page, -90, -2, -120, 0.4, 0, 60);
    const p = await page.evaluate(([hat]) => { const d = window.__dive; const r = d.penguin.root; r.updateMatrixWorld(true); if (d.penguin.setHat) d.penguin.setHat(hat); return [d.P.pos.x, d.P.pos.y, d.P.pos.z, d.P.yaw]; }, [hat]);
    for (const [n, a, dy, r] of [['front', 0.35, 0.15, 3.1], ['side', 1.5, 0.1, 3.1], ['back', 3.0, 0.5, 3.1]]) await look(`player-${outfit}-${hat ? 'hat' : 'bare'}-${n}`, [p[0] + Math.sin(p[3] + a) * r, p[1] + dy, p[2] + Math.cos(p[3] + a) * r], [p[0], p[1], p[2]]);
  }
  if (ON.includes('folk')) { const list = await page.evaluate(() => window.__ch3.parts.cowboys.list.filter((f) => f.on).map((f) => ({ id: f.id, x: f.pos.x, z: f.pos.z, h: f.h, kind: f.kind }))); console.log(JSON.stringify(list));
    for (const f of list) { await A.put(page, f.x + 6, -0.6, f.z + 6, 0, 0, 30);
      const q = await page.evaluate((id) => { const f = window.__ch3.parts.cowboys.folk[id]; return [f.pos.x, f.pos.y, f.pos.z, f.yaw, f.h]; }, f.id); const [x, y, z, yaw, H] = q;
      for (const [n, a, r, up, ty] of [['above', 0.35, 2.3, 0.75, 0.1], ['under', 0.6, 2.8, -0.95, -0.35]]) await look(`folk-${f.id}-${n}`, [x + Math.sin(yaw + a) * r * H, n === 'under' ? Math.min(-0.5, y + up * H) : Math.max(0.45, y + up * H), z + Math.cos(yaw + a) * r * H], [x, y + ty * H, z], true); } }
};
