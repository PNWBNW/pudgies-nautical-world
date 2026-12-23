module.exports = async (page, h) => {
  await page.goto(h.url); await page.waitForTimeout(800); await page.click('#start'); await page.waitForTimeout(600);
  console.log(JSON.stringify(await page.evaluate(() => { const d = window.__dive, P = d.P, out = {};
    out.snorkel = P.air; d.setOutfit('scuba'); for (let i = 0; i < 200; i++) d.step(1 / 60); out.scubaFull = P.air;
    out.vents = d.world.vents.length; const v = d.world.vents[0]; out.vent = [v.x, v.y, v.z].map(n => +n.toFixed(1));
    P.pos.set(v.x + 12, v.y + 2, v.z); P.air = 40; for (let i = 0; i < 120; i++) d.step(1 / 60); out.awayAfter2s = +P.air.toFixed(1);
    P.pos.set(v.x, v.y + 2, v.z); P.vel.set(0, 0, 0); for (let i = 0; i < 120; i++) { P.pos.set(v.x, v.y + 2, v.z); d.step(1 / 60); } out.onVentAfter2s = +P.air.toFixed(1);
    return out; })));
};
