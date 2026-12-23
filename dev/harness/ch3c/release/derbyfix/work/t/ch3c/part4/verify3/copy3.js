// verify3/copy3.js: every word a player can read in part 4 comes from docs/CHAPTER3.md. Scraped from the DOM (not the
// module's tables): every person's whole card at every step, the hello, the rules board, the '?' card at every step,
// the toasts, BUBBLE's word and the marks' labels. Each quoted line, title and goal must be in the doc (quotes and
// apostrophes normalised).
const V = require('./v3lib.js');
const norm = (t) => t.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
module.exports = async (page, h) => {
  const D = norm(V.doc()), Dl = D.toLowerCase();
  const inDoc = (t) => D.includes(norm(t));
  await page.setViewportSize({ width: 844, height: 390 });
  const seen = new Map();   // text -> where
  const add = (t, where) => { t = norm(t); if (t && !seen.has(t)) seen.set(t, where); };
  for (const step of ['arrive', 'grapes', 'catch', 'tame', 'rideback', 'care', 'mend', 'derby', 'done']) {
    for (const talked of step === 'arrive' ? [[], ['hello', 'hattie']] : [['hello', 'hattie', 'dusty']]) {
      await V.gotoWV(page, h, V.seedStep(step, { talked }));
      await V.dive(page, 'snorkel');
      await page.waitForTimeout(300);
      if (step === 'arrive' && !talked.length) {   // the hello, as it opens by itself
        const ha = await V.folk(page, 'hattie');
        await V.put(page, ha.ax, -0.4, ha.az - 10, 0, 0, 10);
        const hp = await page.evaluate(() => { const st = window.__ch3.parts.story, out = []; for (let i = 0; i < 6 && st.open; i++) { out.push([document.getElementById('story-title').textContent, ...[...document.querySelectorAll('#story-text .ch3-p')].map((e) => e.textContent)]); st.next(); } return out; });
        V.check('the hello opened by itself, four pages (Tom line first)', hp.length === 4 && /Tom Finley sent you/.test(hp[0]), JSON.stringify(hp));
        hp.forEach((pg, i) => pg.forEach((t) => add(t, 'hello page ' + (i + 1))));
      }
      // the toasts so far
      const toasts = await page.evaluate(() => [...document.querySelectorAll('#toasts *, .toast')].map((e) => e.textContent));
      toasts.forEach((t) => add(t, 'toast ' + step));
      // '?'
      const q = await V.rect(page, '#quest'); await page.mouse.click(q.x, q.y); await page.waitForTimeout(200);
      let s = await V.state(page);
      if (s.open) { add(s.title, `? title ${step}`); for (const p of await page.evaluate(() => [...document.querySelectorAll('#story-text .ch3-p, #story-text li')].map((e) => e.textContent))) add(p, `? ${step}`); }
      await page.mouse.click(q.x, q.y); await page.waitForTimeout(150);
      // everyone, every page, through talkTo (the TALK path), read to the end
      const cards = await page.evaluate(() => {
        const c = window.__ch3, st = c.parts.story, out = [];
        for (const f of c.parts.cowboys.list) {
          st.hide();
          if (!st.talkTo(f.id)) { out.push({ id: f.id, none: true }); continue; }
          for (let i = 0; i < 12 && st.open; i++) { out.push({ id: f.id, title: document.getElementById('story-title').textContent, parts: [...document.querySelectorAll('#story-text .ch3-p, #story-text li')].map((e) => e.textContent), nav: [...document.querySelectorAll('#ch3-nav button')].map((b) => b.textContent + '|' + b.getAttribute('aria-label')) }); st.next(); }
        }
        st.hide(); st.readBoard();
        out.push({ id: 'board', title: document.getElementById('story-title').textContent, parts: [...document.querySelectorAll('#story-text .ch3-p, #story-text li')].map((e) => e.textContent) });
        st.hide();
        out.push({ id: 'labels', parts: [...document.querySelectorAll('#ch3-marks .ch3-mark')].map((b) => b.getAttribute('aria-label')).filter(Boolean) });
        return out;
      });
      for (const cd of cards) { if (cd.none) continue; if (cd.title) add(cd.title, `${cd.id} title ${step}`); for (const p of cd.parts) add(p, `${cd.id} ${step}${cd.id === 'labels' ? ' (aria label)' : ''}`); }
    }
  }
  const btnWords = await page.evaluate(() => [document.querySelector('#btnB span').textContent]);
  console.log('  distinct texts seen:', seen.size);
  const bad = [];
  for (const [t, where] of seen) {
    let ok;
    const quoted = t.match(/^(?:([A-Za-z .]+): )?"(.*)"$/);
    if (quoted) ok = inDoc(quoted[2]) && (!quoted[1] || Dl.includes(quoted[1].toLowerCase()));
    else if (/\(aria label\)/.test(where)) ok = true;   // (labels for screen readers: "Talk to <name>", "Read the rules board")
    else if (/^toast/.test(where)) ok = /^(Waterville ?)?Warm, bright, shallow$/.test(t) && Dl.includes('warm, bright, shallow');
    else ok = inDoc(t.replace(/\.$/, '')) || Dl.includes(t.replace(/\.$/, '').toLowerCase());
    console.log(`  ${ok ? 'ok ' : 'NOT'} [${where}] ${t.slice(0, 110)}`);
    if (!ok) bad.push({ t, where });
  }
  V.check('every line, title and goal shown is in docs/CHAPTER3.md', bad.length === 0, JSON.stringify(bad));
  V.check('no invented reply to "Tom sent you" (the doc has none)', ![...seen.keys()].some((t) => /Tom sent/.test(t) && !/^Tom: /.test(t)), '');
  V.summary(h);
};
