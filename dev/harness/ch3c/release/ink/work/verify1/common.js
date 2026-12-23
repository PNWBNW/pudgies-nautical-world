// verifier's own driver
const SIZES = { laptop: [1440, 900], land: [844, 390], up: [390, 844] };
exports.SIZES = SIZES;
exports.open = async (page, h, map, size) => {
  await page.setViewportSize({ width: SIZES[size][0], height: SIZES[size][1] });
  await page.goto(h.url.replace('index.html', 'style.css'));
  await page.evaluate((m) => { localStorage.clear(); localStorage.setItem('deep-breath-v1', JSON.stringify({ story: { step: 5, done: true, hints: 0 }, ch2: { done: true }, outfit: 'scuba', completed: { ch1: true, ch2: true } })); localStorage.setItem('deep-breath-map', m); }, map);
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.evaluate(() => {
    const d = __dive, { P, G, fx } = d; G.chosen = 'scuba'; d.startDive(); G.journal = true;
    let im = null; d.scene.traverse((o) => { if (o.geometry?.attributes?.aInk) im = o; });
    window.V = { im, draw() { d.ink ? d.ink.render() : d.renderer.render(d.scene, d.camera); }, all: d.fish.fish || d.fish.all || d.fish.list,
      step(t, f) { for (let i = 0, n = Math.round(t * 30); i < n; i++) { P.air = 90; f?.(); d.step(1 / 30); } } };
  });
  const st = await page.evaluate(() => [__dive.mapId, !!V.im, V.all?.length].join()); console.log('open', st);
};
// one moment three ways: no ink at all, the cloud alone, everything (HUD hidden); then the real picture
exports.trio = async (page, dir, name) => {
  const go = async (sfx, cloud, blobs, hud) => {
    await page.evaluate(([c, b, hud]) => { const H = document.getElementById('hud'); document.getElementById('v1css')?.remove();
      const s = document.createElement('style'); s.id = 'v1css'; s.textContent = (hud ? '' : '#hud > *:not(#inkblind){visibility:hidden!important} #story,#toasts{visibility:hidden!important}') + (b ? '' : '#inkblind{visibility:hidden!important}'); document.head.appendChild(s);
      V.im.visible = !!c; V.draw(); }, [cloud, blobs, hud]);
    await page.waitForTimeout(50); await page.screenshot({ path: `${dir}/${name}-${sfx}.png` });
  };
  await go('a', 0, 0, 0); await go('b', 1, 0, 0); await go('c', 1, 1, 0); await go('full', 1, 1, 1);
};
