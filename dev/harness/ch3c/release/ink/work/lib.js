// Opens the game on a map, dives in, and drives it by hand: the frame loop is stopped (paused) and step() is called with a fixed dt.
const seed = async (page, h, map) => {
  await page.goto(h.url.replace('index.html', 'style.css'));
  await page.evaluate((map) => { localStorage.clear(); if (map !== 'reef' ) localStorage.setItem('deep-breath-v1', JSON.stringify({ story: { step: 5, done: true, hints: 0 }, ch2: { done: true }, outfit: 'scuba', completed: { ch1: true, ch2: true } })); localStorage.setItem('deep-breath-map', map); }, map);
  await page.goto(h.url);
  await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
};
module.exports.seed = seed;
module.exports.SIZES = { laptop: [1440, 900], land: [844, 390], up: [390, 844] };
