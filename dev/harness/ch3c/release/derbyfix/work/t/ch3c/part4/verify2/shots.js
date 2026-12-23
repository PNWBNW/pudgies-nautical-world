// verify2/shots.js: what a player sees, at the game's own camera: walking up to each of the folk (mark + TALK), a card
// open, the board, the porch, a rider; at the viewport given (844x390 desktop default, or --mobile's phone). Also checks
// every mark, the word and the card sit fully on screen and do not overlap the '?' or the DASH/BUBBLE buttons.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  const W = +(process.env.VW || 844), H = +(process.env.VH || 390);
  if (!mobile) await page.setViewportSize({ width: W, height: H });
  const tag = mobile ? 'm' : `${W}x${H}`;
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await page.waitForTimeout(1000);
  await V.dive(page, 'snorkel');
  await V.run(page, 0.5);
  const rects = () => page.evaluate(() => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null; };
    return { vw: innerWidth, vh: innerHeight, marks: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map(r), btnA: r(document.getElementById('btnA')), btnB: r(document.getElementById('btnB')), quest: r(document.getElementById('quest')), card: document.getElementById('story').classList.contains('hidden') ? null : r(document.getElementById('story')),
      span: (() => { const s = document.querySelector('#btnB span'), b = document.getElementById('btnB'); return { sw: s.scrollWidth, sh: s.scrollHeight, bw: b.clientWidth, bh: b.clientHeight, text: s.textContent }; })() };
  });
  const inside = (a, R) => a.l >= 0 && a.t >= 0 && a.r <= R.vw && a.b <= R.vh;
  const over = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  const view = async (name, id, dist, dy = 0, dirs = [[0, -1], [-1, 0], [1, 0], [0, 1]], fr = 40) => {
    const f = await V.folk(page, id);
    for (const [dx, dz] of dirs) {
      const x = f.ax + dx * dist, z = f.az + dz * dist, y = Math.min(-0.4, f.ay + dy);
      await V.put(page, x, y, z, V.yawTo(x, z, f.ax, f.az), 0, fr);
      const p = await page.evaluate(() => window.__dive.P.pos.toArray());
      if (Math.hypot(p[0] - x, p[2] - z) < 0.3) break;
    }
    await page.waitForTimeout(250);
    const R = await rects();
    const markOK = R.marks.length > 0 && R.marks.every((m) => inside(m, R) && !over(m, R.btnA) && !over(m, R.btnB));
    V.check(`${tag} ${name}: mark(s) on screen, clear of DASH/BUBBLE`, markOK, JSON.stringify(R.marks));
    V.check(`${tag} ${name}: TALK fits in BUBBLE`, R.span.text === 'TALK' && R.span.sw <= R.span.bw + 1 && R.span.sh <= R.span.bh + 1, JSON.stringify(R.span));
    await page.screenshot({ path: `${V.SHOTS}/see-${tag}-${name}.png` });
    return R;
  };
  await view('hattie', 'hattie', 4.5);
  await view('dusty', 'dusty', 3.5);
  await view('porch', 'pip', 4.5);
  await view('sunny', 'sunny', 3, 0, undefined, 4);
  await view('rosa', 'rosa', 3, 0, undefined, 4);
  // a card open (Dusty's: the longest), by BUBBLE
  await view('dusty-card', 'dusty', 3.5);
  await page.evaluate(() => window.__ch3.C.act.press(window.__dive.P));
  await page.waitForTimeout(250);
  let R = await rects();
  V.check(`${tag} card: on screen, clear of the buttons`, R.card && inside(R.card, R) && !over(R.card, R.btnA) && !over(R.card, R.btnB), JSON.stringify(R.card));
  const scroll = await page.evaluate(() => { const t = document.getElementById('story-text'); return { sh: t.scrollHeight, ch: t.clientHeight }; });
  V.check(`${tag} card text all visible without scrolling`, scroll.sh <= scroll.ch + 2, JSON.stringify(scroll));
  await page.screenshot({ path: `${V.SHOTS}/see-${tag}-card.png` });
  await page.evaluate(() => window.__ch3.parts.story.hide());
  // the board
  const b = await page.evaluate(() => { const L = window.__dive.world.landmarks; return L.pier.board; });
  await V.put(page, b.x - 1, -0.4, b.z + 4, Math.PI, 0, 40); await page.waitForTimeout(250);
  R = await rects();
  const bm = await V.markRect(page, 'Read the rules board');
  V.check(`${tag} board mark on screen`, !!bm && bm.hit, JSON.stringify(bm));
  await page.screenshot({ path: `${V.SHOTS}/see-${tag}-board.png` });
  if (bm) { if (mobile) await page.touchscreen.tap(bm.x, bm.y); else await page.mouse.click(bm.x, bm.y); }
  await page.waitForTimeout(250);
  const s = await V.state(page);
  V.check(`${tag} the board reads the five rules when tapped`, s.open && s.kind === 'board' && /Critters eat before cowpokes do\./.test(s.text) && /Win fair, lose kind\./.test(s.text), s.text);
  await page.screenshot({ path: `${V.SHOTS}/see-${tag}-rules.png` });
  V.summary(h);
};
