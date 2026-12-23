// Shared bits for the part-1 (stills) scenarios: open the game on the reef title, load the player and the scene in the
// page (dynamic import, as the brief says), and a recorder for the callbacks. Nothing here touches the game's state.
exports.openTitle = async (page, h, { w = 844, hh = 390, calm = false } = {}) => {
  await page.setViewportSize({ width: w, height: hh });
  if (calm) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(h.url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__dive, null, { timeout: 60000 });
  await page.waitForTimeout(800);
};
// what the page has stored, every key, as text (to compare byte for byte)
exports.storage = (page) => page.evaluate(() => JSON.stringify({ local: Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]), session: Object.keys(sessionStorage).sort().map((k) => [k, sessionStorage.getItem(k)]) }));
// start a play in the page; window.__T records the callbacks (with the panel showing when each came)
exports.play = (page, o = {}) => page.evaluate(async (o) => {
  const S = await import('/js/stills.js'), B = await import('/js/blubberbay.js');
  const T = window.__T = { grants: [], done: [], result: null, panels: B.BLUBBER_BAY.length };
  const s = window.__S = window.__S || S.createStills();
  const opts = { skippable: !!o.skippable, onGrant: (i) => T.grants.push({ i, showing: s.index }), onDone: () => T.done.push({ showing: s.index, t: performance.now() }) };
  if (o.reducedMotion != null) opts.reducedMotion = o.reducedMotion;
  s.play(B.BLUBBER_BAY, opts).then((r) => { T.result = r; });
  return T.panels;
}, o);
exports.state = (page) => page.evaluate(() => {
  const s = window.__S, box = document.getElementById('stills'), sk = box && box.querySelector('.st-skip');
  return { playing: s.playing, index: s.index, T: window.__T, open: !!box && !box.hidden, skip: !!sk && !sk.hidden && sk.getBoundingClientRect().width > 0,
    bubbles: box ? box.querySelectorAll('.st-panel:last-child .st-b').length : 0, cap: box ? box.querySelector('.st-cap').textContent : '' };
});
exports.waitIndex = (page, i, timeout = 8000) => page.waitForFunction((i) => window.__S && window.__S.index === i, i, { timeout });
exports.errors = (h) => h.log.filter((l) => /pageerror|\[error\]/.test(l));
let fails = 0;
exports.check = (ok, what, extra = '') => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (extra ? ' ' + extra : '')); };
exports.done = (name) => { console.log(name + ': ' + (fails ? fails + ' FAIL' : 'ALL PASS')); if (fails) process.exitCode = 1; };
