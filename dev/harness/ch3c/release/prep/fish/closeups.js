const L = require('./lib.js'); const fs = require('fs');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 1100, height: 620 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  const url = await page.evaluate(async () => {
    const d = window.__dive, p = d.portraits, c = document.createElement('canvas'); c.width = 1320; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#5bb8d8'; x.fillRect(0, 0, 1320, 800);
    for (let i = 0; i < 60 && p.next(); i++);
    const ids = ['skipper', 'flutter', 'sergeant', 'needle', 'boxfish', 'wvsquid']; let i = 0;
    for (const id of ids) { const u = p.get(id); if (u) { const im = new Image(); im.src = u; await im.decode(); x.drawImage(im, (i % 3) * 440, (i / 3 | 0) * 400); } i++; }
    return c.toDataURL();
  });
  fs.writeFileSync(L.SHOTS + '/portraits.png', Buffer.from(url.split(',')[1], 'base64'));
  // in the water and over it, close: the game paused, the fish moved by hand, the camera put where it is wanted
  await page.addStyleTag({ content: '#hud, #toasts, .toast, #pause, .pause { opacity: 0 !important; }' });
  const shoot = async (name, fn) => {
    await page.evaluate((src) => { const d = window.__dive; d.G.paused = true; d.fish.reset(); eval('(' + src + ')')(d); }, fn.toString());
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    await page.screenshot({ path: L.SHOTS + '/' + name + '.png' });
  };
  await shoot('close-flutter', (d) => {
    const cam = d.camera; d.P.pos.set(-98, -2, -90); const gs = d.fish.spawnAt('flutter', -98, 2.6, -118, [2, 3], 2);
    for (let i = 0; i < 90; i++) d.fish.update(1 / 30, d.P, d.G.time += 1 / 30, cam);
    const f = d.fish.fish.filter((x) => x.sp.id === 'flutter'), c = f[0].pos.clone().add(f[1].pos).multiplyScalar(0.5);
    cam.position.set(c.x + 1.1, c.y + 0.35, c.z + 1.9); cam.lookAt(c); cam.updateMatrixWorld();
  });
  await shoot('close-skipper', (d) => {
    const cam = d.camera; d.P.pos.set(-98, -2, -90); d.fish.spawnAt('skipper', -98, 1, -118, [0.5, 1.4], 6);
    for (let i = 0; i < 40; i++) d.fish.update(1 / 30, d.P, d.G.time += 1 / 30, cam);
    const f = d.fish.fish.filter((x) => x.sp.id === 'skipper'), c = f[0].pos;
    cam.position.set(c.x + 1.6, c.y + 0.2, c.z + 1.8); cam.lookAt(c); cam.updateMatrixWorld();
  });
  await shoot('glide', (d) => {
    const cam = d.camera; d.fish.spawnAt('skipper', -98, 1, -118, [0.5, 1.4], 6);
    d.P.pos.set(-101, -1.4, -120); let n = 0;
    for (; n < 200; n++) { d.fish.update(1 / 60, d.P, d.G.time += 1 / 60, cam); const u = d.fish.fish.filter((x) => x.state === 'fly' && x.pos.y > 0.3); if (u.length >= 4) break; }
    const f = d.fish.fish.filter((x) => x.state === 'fly'); let c = f[0].pos.clone().multiplyScalar(0); f.forEach((x) => c.add(x.pos)); c.multiplyScalar(1 / f.length);
    cam.position.set(c.x - 3, 1.7, c.z - 3.6); cam.lookAt(c); cam.updateMatrixWorld();
  });
  await shoot('shoal', (d) => {
    const cam = d.camera; d.P.pos.set(-98, -2, -130); const V = d.P.pos.constructor;
    cam.position.set(-84, -2, -116); for (let i = 0; i < 10; i++) d.fish.update(1 / 30, d.P, d.G.time += 1 / 30, cam);
    const s = d.fish.shoals.list[0], f = s.fish[9]; cam.position.set(f.x + 2.5, f.y + 0.6, f.z + 2.5); cam.lookAt(new V(f.x, f.y, f.z)); cam.updateMatrixWorld();
    d.fish.update(1 / 30, d.P, d.G.time += 1 / 30, cam);
  });
};
