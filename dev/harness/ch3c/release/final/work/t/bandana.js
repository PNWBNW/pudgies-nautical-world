const L = require('../../../../part10/lib.js'), T = process.env.TAG || 'a';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 420, height: 300 });
  await L.gotoWV(page, h, L.seedDone({}, {}));
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.addStyleTag({ content: '#hud{display:none!important}' });
  if (process.env.PICS) for (const id of ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe']) {
    const f = await page.evaluate((id) => { const f = window.__ch3.parts.cowboys.folk[id]; return { x: f.pos.x, z: f.pos.z }; }, id);
    await L.put(page, f.x + 4, -0.6, f.z + 4, 0, 0, 60);
    for (let k = 0; k < 6; k++) {
      await page.evaluate(([id, k]) => { const d = window.__dive, f = window.__ch3.parts.cowboys.folk[id]; d.G.paused = true; d.penguin.root.visible = false; const a = f.yaw + k * Math.PI / 3 + 0.3, r = 0.95 * f.h, y = f.pos.y + (f.kind === 'ride' ? 0.55 : 0.12) * f.h; d.camera.position.set(f.pos.x + Math.sin(a) * r, y + 0.35, f.pos.z + Math.cos(a) * r); d.camera.lookAt(f.pos.x, y, f.pos.z); d.camera.updateMatrixWorld(); d.topside?.update(0, d.camera, null); }, [id, k]);
      await page.waitForTimeout(120); await page.screenshot({ path: __dirname + `/../shots/${T}-bd-${id}-${k}.png` });
      await page.evaluate(() => { window.__dive.G.paused = false; window.__dive.penguin.root.visible = true; });
    }
  }
  // the grazing herd: how soon one looks up at a slow diver looking its way
  const r = await page.evaluate(() => {
    const d = window.__dive, ST = window.__ch3.parts.stallion, B = window.__b, out = [];
    for (const D of [10, 14, 20]) for (const h of ST.wild.slice(0, 6)) {
      if (h.owner) continue;
      h.state = 'graze'; h.t = 30; h.look = null; h.seen = 0;
      const a = h.yaw + 2.2; const px = h.pos.x + Math.sin(a) * D, pz = h.pos.z + Math.cos(a) * D;
      const P = d.P; const hold = () => { P.pos.set(px, -0.5, pz); P.vel.set(0, 0, 0); };
      const face = (b) => { P.yaw = b; P.pitch = 0; };
      face(a); for (let i = 0; i < 45; i++) { hold(); face(a); h.state = 'graze'; h.t = 30; B.tick(); }   // looking away
      const e0 = h.eating; let tl = null, tt = null;
      for (let i = 0; i < 90; i++) { hold(); face(Math.atan2(h.pos.x - px, h.pos.z - pz)); B.tick(); if (tl === null && h.look) tl = (i + 1) / 30; }
      out.push([D, h.name || h.coat || '', e0, tl, +h.seen?.toFixed?.(2)]);
    }
    return out;
  });
  console.log(JSON.stringify(r));
};
