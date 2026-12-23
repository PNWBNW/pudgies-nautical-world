// V1: supper card shut by a real tap/key; real frames only after it; who moves, and how black the screen is when they do
const A = require('./lib.js'); const fs = require('fs');
module.exports = async (page, h) => { const { check, leg } = A;
  const s = JSON.parse(fs.readFileSync(__dirname + '/save-r3-rl.json')); console.log('start step', s.ch3.step, s.ch3.mended, JSON.stringify(s.ch3.talked));
  await A.boot(page, h, s); await A.dive(page);
  if (s.ch3.step === 'care') await leg(page, 'care');
  await page.evaluate(() => { window.__it = window.R.mend(); }); let r; do { r = await page.evaluate(() => { const r = window.__it.next(); return { done: r.done, v: r.value }; }); } while (!r.done && r.v !== 'supper');
  check('supper card up', r.v === 'supper', r);
  // look at Ma Hattie
  await page.evaluate(() => { const P = __dive.P, f = __ch3.parts.cowboys.folk; const q = ['hattie','sunny','rosa'].map(i=>f[i]).filter(Boolean); const t=q[0].pos; P.yaw = Math.atan2(t.x-P.pos.x,t.z-P.pos.z); for(let i=0;i<30;i++) R.tick(0.0001); });
  await page.waitForTimeout(1200); await A.shot(page, 'sup-open');
  await page.evaluate(() => { const F = __ch3.parts.cowboys.folk, last = {}, cam = __dive.camera; const L = window.__L = { mv: [], op: [], open: [] }; const V = __dive.P.pos.constructor, v = new V(); for (const i in F) last[i] = [F[i].pos.clone(), F[i].mesh.visible];
    const t0 = performance.now(); const f = () => { const e = document.getElementById('ch3-fade'), o = e ? (e.classList.contains('hidden') ? 0 : +getComputedStyle(e).opacity) : -1, t = Math.round(performance.now() - t0); const c = __ch3.parts.story.open;
      for (const i in F) { const d = F[i].pos.distanceTo(last[i][0]); if (d > 1.5 || F[i].mesh.visible !== last[i][1]) { v.copy(last[i][0]).project(cam); L.mv.push({ t, i, d: +d.toFixed(1), vis: [last[i][1], F[i].mesh.visible], from: +last[i][0].distanceTo(cam.position).toFixed(0), scr: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1, o, card: c }); } last[i][0].copy(F[i].pos); last[i][1] = F[i].mesh.visible; }
      if (!L.op.length || Math.abs(L.op[L.op.length - 1][1] - o) > 0.2) L.op.push([t, +o.toFixed(2)]); if (!window.__stopL) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.waitForTimeout(1500);
  for (let k = 0; k < 6; k++) { if (!(await page.evaluate(() => __ch3.parts.story.open))) break; if (A.MOB) await A.tapSel(page, '#btnB'); else await page.keyboard.press('e'); await page.waitForTimeout(700); if (k===1) await page.screenshot({ path: __dirname + '/shots/sup-mid-' + A.TAG + '.jpg', type: 'jpeg' }); }
  await page.waitForTimeout(4000); await A.shot(page, 'sup-after');
  const L = await page.evaluate(() => { window.__stopL = true; return { ...__L, goal: __ch3.parts.story.goalText(), st: R.st().derby, pos: R.st().pos, energy: R.st().energy }; }); console.log(JSON.stringify(L));
  const bad = L.mv.filter((m) => m.d > 1.5 && m.o < 0.97 && m.from < 75 && m.vis[0]); check('nobody near moves unless the screen is black', bad.length === 0, bad);
  check('they did move', L.mv.some((m) => m.i === 'hattie' && m.o > 0.97)); check('fade gone', L.op[L.op.length - 1][1] < 0.05, L.op);
  await A.summary(page, h, 'supper'); };
