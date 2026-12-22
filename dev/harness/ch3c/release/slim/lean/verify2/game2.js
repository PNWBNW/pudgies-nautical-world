// the real game on all three maps: played with the real keys (or the touch stick), errors listened for, pictures; BASE=1 for the first egg
const L = require('../../../../part6/lib.js'), fs = require('fs');
const MOB = process.argv.includes('--mobile'), WHO = process.env.BASE ? 'base' : 'now', OUT = __dirname + '/shots/game/';
fs.mkdirSync(OUT, { recursive: true });
module.exports = async (page, h) => {
  const err = []; page.on('pageerror', (e) => err.push('page: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') err.push('console: ' + m.text().slice(0, 200)); });
  if (!MOB) await page.setViewportSize({ width: 960, height: 540 });
  const pic = (n) => page.screenshot({ path: `${OUT}${n}${MOB ? '-m' : ''}-${WHO}.png`, scale: 'css' });
  // the camera put round somebody, the frame held
  const near = async (n, c) => { await page.evaluate((c) => { const d = window.__dive, r = (window.__r0 ||= d.ink.render), c3 = window.__ch3; d.ink.render = r; d.step(1 / 60); const s = c3?.parts?.story; if (s?.open && s.hide) s.hide(); const f = c.who ? c3.parts.cowboys.folk[c.who] : null, o = f ? f.mesh.position : c.horse ? c3.parts.ride.h.pos : d.P.pos, y = f ? f.mesh.rotation.y : c.horse ? c3.parts.ride.h.yaw : d.P.yaw, a = y + c.az; d.camera.position.set(o.x + Math.sin(a) * c.dist, o.y + (c.up || 0), o.z + Math.cos(a) * c.dist); d.camera.lookAt(o.x, o.y + (c.look || 0), o.z); d.camera.updateMatrixWorld(); r.call(d.ink); d.ink.render = () => {}; }, c); await pic(n); await page.evaluate(() => { window.__dive.ink.render = window.__r0; }); };
  const play = async (tag) => { // swim for real
    if (!MOB) { await page.keyboard.down('w'); await page.waitForTimeout(1300); await pic(tag + '-swim'); await page.keyboard.down('d'); await page.waitForTimeout(500); await pic(tag + '-turn'); await page.keyboard.up('d'); await page.keyboard.up('w'); }
    else await pic(tag + '-swim');
    const s = await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 30; i++) d.step(1 / 60); return [d.P.pos.x, d.P.pos.y, d.P.pos.z].map((x) => +x.toFixed(1)); }); return s; };
  await L.goto(page, h, L.ch2Done({}), 'reef'); await pic('reef-title'); await L.startDive(page, 'snorkel'); console.log('reef', JSON.stringify(await play('reef'))); await near('reef-near', { az: 0.5, dist: 4.2, up: 0.5 }); const e1 = err.length;
  await L.setMap(page, 'rime').catch(() => {}); await L.startDive(page, 'scuba'); console.log('rime', await page.evaluate(() => window.__dive.mapId), JSON.stringify(await play('rime'))); await near('rime-near', { az: 0.5, dist: 4.2, up: 0.4 }); await near('rime-back', { az: 2.5, dist: 4.2, up: 0.9 }); const e2 = err.length;
  await L.gotoWV(page, h, L.seedStep('arrive')); await pic('wv-title'); await L.dive(page, 'snorkel'); console.log('wv', await page.evaluate(() => window.__dive.mapId), JSON.stringify(await play('wv'))); await near('wv-near', { az: 0.5, dist: 4.2, up: 0.5 });
  const go = (id, off) => page.evaluate(([id, off]) => { const d = window.__dive, f = window.__ch3.parts.cowboys.folk[id], P = d.P; d.input.state.enabled = false; for (let i = 0; i < 90; i++) { P.pos.set(f.mesh.position.x + off, Math.min(-0.3, f.mesh.position.y), f.mesh.position.z + off); P.vel.set(0, 0, 0); P.air = 250; d.step(1 / 30); } return { on: f.on, pose: f.pose, vis: f.mesh.visible }; }, [id, off]);
  for (const id of ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe']) { const r = await go(id, 2.2); console.log(id, JSON.stringify(r)); await near('wv-' + id, { who: id, az: 0.5, dist: ['pip', 'tumble'].includes(id) ? 3 : 4.4, up: 0.3 }); }
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'tip-care', 'fed'] }, L.STAL('Pickle', 'coral', 1))); await L.dive(page, 'snorkel');
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive; d.input.state.enabled = true; if (R.riding) R.dismount(); R.place('near'); R.h.pos.set(-150, -1.48, -150); R.h.yaw = 0.4; R.mount(null, { seated: true }); for (let i = 0; i < 40; i++) d.step(1 / 30); });
  await pic('ride-chase'); await near('ride-tq', { horse: 1, az: 0.6, dist: 5.2, up: 1.2, look: 0.8 }); await near('ride-side', { horse: 1, az: 1.57, dist: 5.2, up: 1, look: 0.8 });
  L.check('no errors on the reef', e1 === 0, err.slice(0, e1).join(' | ')); L.check('none in Rime Bay', e2 === e1, err.slice(e1, e2).join(' | ')); L.check('none at the ranch', err.length === e2, err.slice(e2).join(' | '));
  L.summary(h);
};
