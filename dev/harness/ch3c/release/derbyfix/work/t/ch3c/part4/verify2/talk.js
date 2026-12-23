// verify2/talk.js: one thumb can talk; talking never moves the camera or the penguin; a mark within 6 m only.
// Real input only: a touch (--mobile) or mouse click on the speech mark, a touch/click on BUBBLE, the E key (desktop).
// For each of the eight folk out today. Control drift (the same wait with no tap) is measured next to each tap.
const V = require('./vlib.js');
const NAMES = { hattie: 'Ma Hattie Marlow', dusty: 'Dusty Reed', hollis: 'Hollis Quill', pip: 'Pip', tumble: 'Tumble', sunny: 'Sunny Marlow', rosa: 'Rosa Driftwood', abe: 'Little Abe Sprocket' };
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await page.waitForTimeout(1200);
  await V.dive(page, 'snorkel');
  await V.run(page, 1);
  const tap = async (x, y) => { if (mobile) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
  const tapEl = async (sel) => { const r = await page.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel); await tap(r.x, r.y); };
  // stand dist metres from the folk's talking point, facing them
  const stand = async (id, dist) => {
    const f = await V.folk(page, id);
    // come at them from the open side (the side away from the island/barn): try a few headings, keep the first in open water
    const tries = [[0, -1], [-1, 0], [1, 0], [0, 1], [-0.7, -0.7], [0.7, -0.7]];
    for (const [dx, dz] of tries) {
      const x = f.ax + dx * dist, z = f.az + dz * dist, y = Math.min(-0.4, f.ay);
      await V.put(page, x, y, z, V.yawTo(x, z, f.ax, f.az), 0, 12);
      const p = await page.evaluate(() => window.__dive.P.pos.toArray());
      if (Math.hypot(p[0] - x, p[2] - z) < 0.3) return { x, y, z };
    }
    return null;
  };
  const closeCard = async () => { for (let i = 0; i < 6; i++) { const s = await V.state(page); if (!s.open) return true; await tapEl('#story-x'); await page.waitForTimeout(120); } return !(await V.state(page)).open; };

  for (const id of (process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(NAMES))) {
    const label = 'Talk to ' + NAMES[id];
    // far: no mark, no word
    await stand(id, 9);
    await V.run(page, 0.2);
    let s = await V.state(page);
    V.check(`${id}: at 9 m no TALK and no mark`, s.word !== 'TALK' && !s.marks.includes(label), JSON.stringify({ word: s.word, marks: s.marks }));
    const at = await stand(id, 3.5);
    await V.run(page, 0.3);
    s = await V.state(page);
    V.check(`${id}: at 3.5 m BUBBLE reads TALK and the mark shows`, s.word === 'TALK' && s.btn === 'TALK' && s.marks.includes(label), JSON.stringify({ at, word: s.word, btn: s.btn, marks: s.marks }));
    V.check(`${id}: BUBBLE's aria-label says Talk`, s.btnLabel === 'Talk', s.btnLabel);
    // --- the mark, by a real touch/click ---
    let m = await V.markRect(page, label);
    V.check(`${id}: mark is a >=44 px target and on top at its centre`, !!m && m.w >= 44 && m.h >= 44 && m.hit, JSON.stringify(m));
    if (m) {
      // control: no tap, the same wait
      const c0 = await V.snap(page); await page.waitForTimeout(250); const c1 = await V.snap(page);
      const ctrlPos = V.maxDiff(c0.pos, c1.pos), ctrlCam = V.maxDiff(c0.cam, c1.cam);
      m = await V.markRect(page, label);
      const a = await V.snap(page);
      await tap(m.x, m.y);
      await page.waitForTimeout(250);
      const b = await V.snap(page);
      s = await V.state(page);
      V.check(`${id}: tapping the mark opens their card`, s.open && s.kind === 'talk' && s.speaker === id && s.cardShown, JSON.stringify({ open: s.open, kind: s.kind, speaker: s.speaker, title: s.title }));
      const dp = V.maxDiff(a.pos, b.pos), dc = V.maxDiff(a.cam, b.cam);
      V.check(`${id}: tap moved neither penguin nor camera beyond the no-tap drift`, a.yaw === b.yaw && a.pitch === b.pitch && dp <= ctrlPos + 0.02 && dc <= ctrlCam + 0.02, `yaw ${a.yaw}->${b.yaw} pitch ${a.pitch}->${b.pitch} dpos ${dp.toFixed(4)} (ctrl ${ctrlPos.toFixed(4)}) dcam ${dc.toFixed(4)} (ctrl ${ctrlCam.toFixed(4)})`);
      V.check(`${id}: no stick appeared under the tap`, b.stick === '0' && b.stick2 === '0' && !b.moving, `${b.stick} ${b.stick2} ${b.moving}`);
      V.check(`${id}: marks hide while the card is open`, s.marks.length === 0, JSON.stringify(s.marks));
      if (id === 'sunny' || id === 'rosa' || id === 'abe') {
        await V.run(page, 2.5);
        const r = await V.folk(page, id), p = await page.evaluate(() => window.__dive.P.pos.toArray());
        V.check(`${id}: the rider reins in beside you while talking`, Math.hypot(r.x - p[0], r.z - p[2]) < 4, `dist ${Math.hypot(r.x - p[0], r.z - p[2]).toFixed(2)}`);
        const p2 = await page.evaluate(() => window.__dive.P.pos.toArray());
        V.check(`${id}: you were not moved while they reined in`, Math.hypot(p2[0] - at.x, p2[2] - at.z) < 0.4, `${p2.map((v) => v.toFixed(2))} vs ${at.x.toFixed(2)},${at.z.toFixed(2)}`);
      }
      V.check(`${id}: card closes with its X`, await closeCard());
    }
    // --- BUBBLE, by a real touch/click: opens; each press reads on; the last shuts. No ring, no air spent ---
    if (id === 'sunny' || id === 'rosa' || id === 'abe') { await V.put(page, -98, -2, -130, 0, 0, 5); await V.run(page, 6); }   // (let a rider settle back onto their loop first)
    await stand(id, 3.5); await V.run(page, 0.3);
    const air0 = await page.evaluate(() => window.__dive.P.air);
    const a2 = await V.snap(page);
    const pre = await V.state(page); const fr = await V.folk(page, id); const pp = await page.evaluate(() => window.__dive.P.pos.toArray());
    console.log(`  ${id} before BUBBLE: word=${pre.word} dist=${Math.hypot(fr.ax - pp[0], fr.ay - pp[1], fr.az - pp[2]).toFixed(2)}`);
    await tapEl('#btnB'); await page.waitForTimeout(200);
    s = await V.state(page);
    const b2 = await V.snap(page);
    V.check(`${id}: BUBBLE (tap) opens their card`, s.open && s.speaker === id, JSON.stringify({ open: s.open, speaker: s.speaker }));
    V.check(`${id}: BUBBLE tap did not turn the penguin`, a2.yaw === b2.yaw && a2.pitch === b2.pitch, `${a2.yaw} ${b2.yaw}`);
    const pages = await page.evaluate(() => window.__ch3.parts.story.pages);
    let presses = 0;
    for (let i = 0; i < 8 && (await V.state(page)).open; i++) { await tapEl('#btnB'); await page.waitForTimeout(200); presses++; }
    const air1 = await page.evaluate(() => window.__dive.P.air), cd = await page.evaluate(() => window.__dive.P.bubbleCd);
    V.check(`${id}: BUBBLE reads on through ${pages} page(s) then shuts`, !(await V.state(page)).open && presses === pages, `presses ${presses} pages ${pages}`);
    V.check(`${id}: no bubble ring blown, no air spent by TALK`, cd <= 0 && air1 >= air0 - 1.0, `air ${air0.toFixed(2)} -> ${air1.toFixed(2)} cd ${cd}`);
    // --- the E key (desktop) ---
    if (!mobile) {
      await stand(id, 3.5); await V.run(page, 0.3);
      await page.keyboard.down('KeyE'); await page.waitForTimeout(80); await page.keyboard.up('KeyE'); await page.waitForTimeout(150);
      s = await V.state(page);
      V.check(`${id}: E opens their card`, s.open && s.speaker === id, JSON.stringify({ open: s.open, speaker: s.speaker }));
      await closeCard();
    }
  }
  // after all that: no hello was ever forced, BUBBLE back to its own word far from everyone
  await V.put(page, -98, -2, -130, 0, 0, 20);
  await V.run(page, 0.3);
  const s = await V.state(page);
  V.check('far from everyone BUBBLE reads BUBBLE again', s.word === null && /bubble/i.test(s.btn) && s.btnLabel === 'Bubble ring', JSON.stringify({ w: s.word, b: s.btn, l: s.btnLabel }));
  await page.screenshot({ path: V.SHOTS + `/talk-end${mobile ? '-m' : ''}.png` });
  V.summary(h);
};
