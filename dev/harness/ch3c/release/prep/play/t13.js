module.exports = async (page, h) => {
  await page.goto(h.url); await page.waitForTimeout(800); await page.click('#start'); await page.waitForTimeout(600);
  await page.evaluate(() => { const d = window.__dive; d.P.pos.copy(d.story.target); });
  await page.waitForTimeout(8500);
  console.log(JSON.stringify(await page.evaluate(() => { const d = window.__dive, P = d.P, out = [];
    const f = d.fish.fish.find(f => f.quest && !f.dead);
    out.push({ step: d.story.step, fish: f && [f.pos.x, -f.pos.y, f.pos.z].map(n => +n.toFixed(1)), distFromStart: f && +Math.hypot(f.pos.x, f.pos.z - 16).toFixed(1) });
    for (let i = 0; i < 60 * 90; i++) { P.pos.set(0, -1, 16); P.air = 30; d.step(1 / 60); }
    out.push({ after90s: f && [f.pos.x, -f.pos.y, f.pos.z].map(n => +n.toFixed(1)), dead: f && f.dead, same: f === d.fish.fish.find(f => f.quest && !f.dead) });
    return out; })));
};
