// races called while you are far off the course: the cheer with no arrow over it, the first loss's words and the later ones', the way back to the line, and the next race
const V = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/verify1/q.js'); const L = V.L;
module.exports = async (page, h) => {
  await V.setup(page, h);
  const texts = [], arrows = [];
  for (let n = 1; n <= 3; n++) {
    const g = await page.evaluate(() => { const Q = window.__q, D = window.__ch3.parts.derby, r = Q.go(); return { r, tries: window.__ch3.ch3.s.tries }; });
    // off the course: 45 m out to sea of it, sitting still
    const r = await page.evaluate(() => {
      const Q = window.__q, d = window.__dive, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, S = c.parts.story; const back = document.getElementById('derby-back') || [...document.querySelectorAll('[id*=back]')][0];
      Q.mx = Q.my = 0; let i = 0, seen = 0, dur = 0;
      const hid = () => back.classList.contains('hidden') || getComputedStyle(back).display === 'none';
      const toastUp = () => /A cheer for you/.test(document.getElementById('toasts')?.textContent || document.body.textContent) ;
      Q.tick(30); R.h.pos.x += 0; const s = D.posAt(D.me.s, -14); if (R.warp) R.warp(s.x, s.z, R.yaw); let before = false;
      while (D.stateName === 'race' && i++ < 420 * 30) { Q.tick(1); if (!hid()) before = true; const cheer = D.log.length && /cheer/i.test(JSON.stringify(D.log[D.log.length - 1])); if (document.body.textContent.includes('A cheer for you!') && !D.me.done) { dur++; if (!hid()) seen++; if (dur === 20) break; } }
      return { id: back.id, before, dur, seen, prog: +D.me.prog.toFixed(0), st: D.stateName };
    });
    await page.evaluate(() => { window.__dive.G.paused = true; }); await page.waitForTimeout(150); await page.screenshot({ path: __dirname + `/../shots/lost-${n}.png` }); await page.evaluate(() => { window.__dive.G.paused = false; });
    const t = await page.evaluate(() => { const Q = window.__q, S = window.__ch3.parts.story, D = window.__ch3.parts.derby, out = []; let i = 0; while (!S.open && i++ < 40 * 30) Q.tick(1); i = 0; while (D.stateName !== 'line' && i++ < 40 * 30) { Q.tick(1); if (S.open) { out.push(document.getElementById('story-text').textContent); Q.tapB = true; Q.tick(8); } }
      const p = window.__dive.P.pos, l = D.lineSpot, g = D.posAt ? null : null; return { out, st: D.stateName, wait: +(i / 30).toFixed(1), toHattie: +Math.hypot(p.x - l.x, p.z - l.z).toFixed(1), mounted: window.__ch3.parts.ride.mounted, word: window.__ch3.C.act.word, energy: +window.__ch3.parts.ride.energy.toFixed(2) }; });
    console.log(n, JSON.stringify(g), JSON.stringify(r), JSON.stringify(t)); texts.push(t.out.join(' / ')); arrows.push(r);
    V.check(`loss ${n}: back at the line, in the saddle, near Ma Hattie`, t.st === 'line' && t.mounted && t.toHattie < 14, JSON.stringify(t));
  }
  V.check('the way-back arrow showed while off course, and never over the cheer', arrows.every((a) => a.before && a.dur > 5 && a.seen === 0), JSON.stringify(arrows));
  V.check('the first loss has both sentences, later ones only the second', /Not bad for a first ride/.test(texts[0]) && texts.slice(1).every((t) => !/first ride/.test(t) && /Let that stallion catch its breath, then again\?/.test(t)), texts.join(' || '));
  V.summary(h);
};
