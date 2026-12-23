const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part10/lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedDone());
  for (const ns of [0, 1]) for (const [w, hh] of [[1280, 720], [1366, 768], [1440, 900], [1024, 768], [1280, 600], [390, 844], [360, 640], [844, 390]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250);
    const r = await page.evaluate((ns) => { const n = document.getElementById('nosave'), t = document.getElementById('title'), p = document.querySelector('#title .panel'); if (n && n.id) n.hidden = !ns; const b = p.getBoundingClientRect(), s = getComputedStyle(t), ps = getComputedStyle(p); return { top: Math.round(b.top), bottom: Math.round(b.bottom), panelScroll: [p.scrollHeight, p.clientHeight], over: s.overflowY + '/' + ps.overflowY, title: [t.scrollHeight, t.clientHeight] }; }, ns);
    if (/^(1280x720|1024x768)$/.test(w + 'x' + hh)) await page.screenshot({ path: __dirname + `/../shots/title-${ns}-${w}.png` }); console.log('SIZE', ns ? 'nosave' : 'normal', w + 'x' + hh, JSON.stringify(r));
  }
};
