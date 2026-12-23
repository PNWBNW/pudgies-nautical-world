module.exports = async (page, h) => {
  await page.goto(h.url); await page.waitForTimeout(800);
  await page.tap('#start'); await page.waitForTimeout(500);
  console.log(await page.evaluate(() => { const e = document.elementFromPoint(290, 480); return e.id + ' ' + e.tagName; }));
  const r = await page.evaluate(async () => {
    const c = document.getElementById('game'), d = window.__dive;
    const ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: id === 1 }));
    ev('pointerdown', 1, 90, 600); ev('pointermove', 1, 90, 550);
    ev('pointerdown', 2, 290, 480); ev('pointermove', 2, 335, 510);
    await new Promise(r => setTimeout(r, 600));
    const s = d.input.state;
    return { my: s.moveY, lx: s.lookX, ly: s.lookY, yaw: d.P.yaw, pitch: d.P.pitch, op: document.getElementById('stick2').style.opacity };
  });
  console.log(JSON.stringify(r));
};
