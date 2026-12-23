module.exports = async (page, h) => {
  await page.goto(h.url); await page.waitForTimeout(800); await page.click('#start'); await page.waitForTimeout(600);
  console.log(JSON.stringify(await page.evaluate(() => { const d = window.__dive, P = d.P; d.setOutfit('scuba');
    const f = d.fish.spawnQuest('grouper', 0, 40, 100); const out = {};
    P.pos.copy(f.pos); P.pos.z -= 8; d.fish.tagFish(f, P); out.afterTag = f.tags;
    for (let i = 0; i < 60 * 40; i++) { P.pos.copy(f.pos); P.pos.z -= 15; P.air = 300; d.step(1 / 60); } out.after40sNear = f.tags;
    for (let i = 0; i < 60 * 20; i++) { P.pos.copy(f.pos); P.pos.z -= 90; P.air = 300; d.step(1 / 60); } out.after20sFar = f.tags;
    return out; })));
};
