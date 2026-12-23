// Echo 5's riddle and its three ghost hints: the card text after each call, where the ghost heads from the start, from
// beside the ruins (the back door is nearer) and from inside the maze.
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(600);
  await page.click('#start'); await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const d = window.__dive, s = d.story, P = d.P, out = {};
    s.load({ step: 4, done: false, hints: 0 }); s.begin(); document.getElementById('story').classList.add('hidden');
    const V = P.pos.constructor, R = (p) => p.toArray().map((v) => +v.toFixed(1));
    out.riddle = document.getElementById('story-text').textContent;
    out.cards = [];
    for (let i = 0; i < 4; i++) {
      document.getElementById('story').classList.add('hidden');
      for (let k = 0; k < 400; k++) d.step(1 / 60);   // let the last ghost finish
      document.getElementById('quest').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      out.cards.push({ badge: document.getElementById('quest').dataset.hints, ghost: s.ghost.on, text: document.getElementById('story-text').textContent.slice(-260) });
    }
    const m = d.world.systems.find((x) => x.name === 'Knotted Halls');
    const first = (from) => { const pts = s.guide(from); return { from: R(from), first: R(pts[0]), n: pts.length, last: R(pts[pts.length - 1]) }; };
    out.fromSpawn = first(new V(0, -1, 16));
    out.fromRuins = first(new V(8, -92, 200));
    out.fromAnchorHall = first(m.named.AH.p.clone());
    out.mouths = m.mouths.map((o) => [o.name, R(o.pos)]);
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
};
