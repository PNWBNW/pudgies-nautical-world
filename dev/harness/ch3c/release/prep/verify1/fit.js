// the title at laptop and phone sizes with the fullest save: is everything on screen, or reachable by scrolling
const { L, snap } = require('./lib.js');
module.exports = async (page, h) => {
  const s = L.seedStep('done'); s.completed = { ch1: true, ch2: true, ch3: true }; await L.gotoWV(page, h, s);
  for (const [w, hh] of [[1280, 720], [1366, 657], [1440, 789], [1024, 600], [1024, 768], [844, 390], [844, 331], [667, 375], [568, 320], [390, 844], [390, 664], [360, 640]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250);
    const r = await page.evaluate(() => { const t = document.getElementById('title'), p = t.querySelector('.panel'), b = p.getBoundingClientRect(), g = [...t.querySelectorAll('.go, button')].find((x) => /dive in/i.test(x.textContent)).getBoundingClientRect(); return { panel: [b.top, b.bottom].map(Math.round), go: [g.top, g.bottom].map(Math.round), scroll: t.scrollHeight - t.clientHeight }; });
    console.log(w + 'x' + hh, JSON.stringify(r)); if (w === 1366) await snap(page, 'fit-1366'); if (w === 360) await snap(page, 'fit-360'); }
};
