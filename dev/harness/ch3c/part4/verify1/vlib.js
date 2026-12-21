// verify1 helpers (seeding from ch3c/part4/lib.js; own checks)
const L = require('../lib.js');
const cam = (page) => page.evaluate(() => { const c = window.__dive.camera; return { x: c.position.x, y: c.position.y, z: c.position.z, qx: c.quaternion.x, qy: c.quaternion.y, qz: c.quaternion.z, qw: c.quaternion.w }; });
const pp = (page) => page.evaluate(() => { const P = window.__dive.P; return { x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw, pitch: P.pitch, air: P.air, cd: P.bubbleCd }; });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const qdiff = (a, b) => 1 - Math.abs(a.qx * b.qx + a.qy * b.qy + a.qz * b.qz + a.qw * b.qw);
const center = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height } : null; }, sel);
async function tap(page, pt, mobile) { if (mobile) await page.touchscreen.tap(pt.x, pt.y); else await page.mouse.click(pt.x, pt.y); }
module.exports = { ...L, cam, pp, dist, qdiff, center, tap };
