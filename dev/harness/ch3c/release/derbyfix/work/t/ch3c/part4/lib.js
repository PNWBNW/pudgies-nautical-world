// part 4 test helpers (on top of ch3b/part3/lib.js): seed a chapter-three save at a step, dive, place, run, tap.
const B = require('../../ch3b/part3/lib.js');
const RELICS3 = { ...B.RELICS2, hat: true, saddle: true, bridle: true };
// a chapter-2-done save with the opening seen and the trade made, at `step`
const seedStep = (step = 'arrive', extra = {}) => B.ch2Done({ relics: { ...RELICS3 }, look: { hat: true },
  ch3: { step, seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false, ...extra } });
async function gotoWV(page, h, save = seedStep()) { await B.goto(page, h, save, 'waterville'); }
async function dive(page, outfit = 'snorkel') { await B.startDive(page, outfit); await page.evaluate(() => { window.__dive.input.state.enabled = true; }); }
// put the diver somewhere, still (frames of 1/30 s; the game's own frame loop keeps running too)
const put = (page, x, y, z, yaw = 0, pitch = 0, frames = 20) => page.evaluate(([x, y, z, yaw, pitch, n]) => { const d = window.__dive, P = d.P; for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; d.step(1 / 30); } }, [x, y, z, yaw, pitch, frames]);
const run = (page, seconds) => page.evaluate((n) => { const d = window.__dive; for (let i = 0; i < n; i++) d.step(1 / 30); }, Math.round(seconds * 30));
const card = (page) => page.evaluate(() => { const c = document.getElementById('story'); return c.classList.contains('hidden') ? null : { title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent }; });
const st = (page) => page.evaluate(() => { const c = window.__ch3, s = c.ch3.s; return { step: s.step, talked: [...s.talked], word: c.C.act.word, open: c.parts.story.open, speaker: c.parts.story.speaker, kind: c.parts.story.kind, btn: document.querySelector('#btnB span').textContent, marks: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => b.getAttribute('aria-label')) }; });
const who = (page, id) => page.evaluate((id) => { const f = window.__ch3.parts.cowboys.folk[id]; return { x: f.pos.x, y: f.pos.y, z: f.pos.z, ax: f.at.x, ay: f.at.y, az: f.at.z, on: f.on, vis: f.mesh.visible, h: f.h }; }, id);
module.exports = { ...B, RELICS3, seedStep, gotoWV, dive, put, run, card, st, who };
