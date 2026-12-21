// verify2 helpers (own, independent of the builder's ch3c/part4/lib.js). Seeds on ch3b/part3/lib.js (earlier part).
const B = require('../../../ch3b/part3/lib.js');
const fs = require('fs');
const RELICS3 = { ...B.RELICS2, hat: true, saddle: true, bridle: true };
const CH3 = (step, extra = {}) => ({ step, seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false, ...extra });
const seedStep = (step = 'arrive', extra = {}) => B.ch2Done({ relics: { ...RELICS3 }, look: { hat: true }, ch3: CH3(step, extra) });
async function gotoWV(page, h, save) { await B.goto(page, h, save, 'waterville'); }
async function dive(page, outfit = 'snorkel') {
  await page.evaluate(() => window.__dive.startDive());
  await page.waitForTimeout(400);
  if (outfit) await page.evaluate((o) => window.__dive.setOutfit(o), outfit);
  await page.evaluate(() => { window.__dive.input.state.enabled = true; });
}
const put = (page, x, y, z, yaw = 0, pitch = 0, frames = 20) => page.evaluate(([x, y, z, yaw, pitch, n]) => { const d = window.__dive, P = d.P; for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; d.step(1 / 30); } }, [x, y, z, yaw, pitch, frames]);
const run = (page, s) => page.evaluate((n) => { const d = window.__dive; for (let i = 0; i < n; i++) d.step(1 / 30); }, Math.round(s * 30));
const state = (page) => page.evaluate(() => {
  const c = window.__ch3, s = c.ch3.s, card = document.getElementById('story');
  return { step: s.step, talked: [...s.talked], word: c.C.act.word, open: c.parts.story.open, kind: c.parts.story.kind, speaker: c.parts.story.speaker,
    cardShown: !card.classList.contains('hidden'), title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent,
    btn: document.querySelector('#btnB span').textContent, btnLabel: document.getElementById('btnB').getAttribute('aria-label'),
    marks: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => b.getAttribute('aria-label')) };
});
const folk = (page, id) => page.evaluate((id) => { const f = window.__ch3.parts.cowboys.folk[id]; return { x: f.pos.x, y: f.pos.y, z: f.pos.z, ax: f.at.x, ay: f.at.y, az: f.at.z, on: f.on, vis: f.mesh.visible, h: f.h }; }, id);
// facing a point: P.fwd = (sin yaw cos pitch, sin pitch, cos yaw cos pitch)
const yawTo = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);
// the visible mark for a label, as a screen rect centre (or null)
const markRect = (page, label) => page.evaluate((label) => {
  for (const b of document.querySelectorAll('#ch3-marks .ch3-mark')) {
    if (b.classList.contains('hidden') || b.getAttribute('aria-label') !== label) continue;
    const r = b.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const top = document.elementFromPoint(cx, cy);
    return { x: cx, y: cy, w: r.width, h: r.height, hit: top === b || b.contains(top), top: top ? (top.id || top.tagName) : null };
  }
  return null;
}, label);
const snap = (page) => page.evaluate(() => { const d = window.__dive, P = d.P; d.camera.updateMatrixWorld(); return { pos: P.pos.toArray(), yaw: P.yaw, pitch: P.pitch, cam: Array.from(d.camera.matrixWorld.elements), stick: getComputedStyle(document.getElementById('stick')).opacity, stick2: getComputedStyle(document.getElementById('stick2')).opacity, moving: d.input.state.moving }; });
const maxDiff = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
// freeze the game's own frame loop (only our d.step drives it) -- returns nothing; render one frame by hand with draw()
const freeze = (page) => page.evaluate(() => { window.__dive.G.redraw = false; });
let fails = 0, passes = 0;
function check(name, ok, info = '') { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!ok) fails++; else passes++; return ok; }
function summary(h) { const e = h.log.filter((l) => /pageerror|\[error\]/.test(l)); check('no page errors / console errors', e.length === 0, e.slice(0, 3).join(' | ')); console.log(`RESULT ${fails ? 'FAIL' : 'PASS'} (${passes} passed, ${fails} failed)`); if (fails) process.exitCode = 1; }
const doc = () => fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8');
module.exports = { ...B, RELICS3, CH3, seedStep, gotoWV, dive, put, run, state, folk, yawTo, markRect, snap, maxDiff, freeze, check, summary, doc, SHOTS: __dirname + '/shots' };
