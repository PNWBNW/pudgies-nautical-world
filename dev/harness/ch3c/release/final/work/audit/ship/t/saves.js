// Preview saves (written by the preview build itself after some play at each step), then partial and corrupt saves, loaded in the release
const fs = require('fs'), path = require('path');
const R = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(R + 'ch3c/part10/lib.js'), PV = R + 'preview/build', NEW = process.env.GAME_ROOT;
module.exports = async (page, h) => {
  let root = NEW; await page.setViewportSize({ width: 844, height: 390 });
  await page.context().route('http://game.local/**', (r) => { const f = new URL(r.request().url()).pathname, p = root + (f === '/' ? '/index.html' : f); if (!fs.existsSync(p)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' }[path.extname(p)] || 'text/plain', body: fs.readFileSync(p) }); });
  const raws = [], ST = L.STAL('Clover', 'coral', 0.6), keep = (s, f) => { f(s); return s; };
  const PRE = { ...JSON.parse(fs.readFileSync(PV + '/js/preview.js', 'utf8').match(/const SAVES = (\{.*\});/)[1]) };
  const seeds = { 'preview: start': PRE.start, 'preview: hunt': PRE.hunt, 'preview: derby': PRE.derby, 'trade made, opening not finished': L.ch2Done({ ch3: { step: 'arrive', seenOpening: false, traded: true }, relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true } }),
    grapes: L.seed5('grapes', { grapes: 3 }), catch: L.seed5('catch', { grapes: 6, trust: .4 }), tame: L.seed6('tame', { grapes: 6, trust: .7 }), rideback: L.seed6('rideback', {}, ST), care: L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'saddled', 'fed'] }, ST), 'mend 2 of 5': L.seed7({ mended: 2, helpedAbe: true }), 'derby, lost twice': L.seed8({ tries: 2 }), 'derby won, not done': L.seed8({ derbyWon: true, tries: 1 }), 'done, no ending card yet': (() => { const s = L.seedDone(); s.ch3.talked = s.ch3.talked.filter((x) => x !== 'ending'); return s; })() };
  if (process.env.PART !== 'bad') { root = PV; for (const [n, s] of Object.entries(seeds)) { await L.goto(page, h, s, 'waterville'); const op = !!s.ch3?.seenOpening; if (op) { await L.dive(page); await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 240; i++) d.step(1 / 30); d.save(); }); } raws.push([n, await L.raw(page) || JSON.stringify(s), 'waterville', true]); } }
  else {
    const G = L.seedDone(), j = (f) => { const s = JSON.parse(JSON.stringify(G)); f(s); return JSON.stringify(s); };
    for (const [n, r] of Object.entries({ 'not JSON': '{"score": 12, "sto', 'the word null': 'null', 'a number': '7', 'an array': '[1,2]', 'a string': '"hi"', 'empty text': '', 'empty object': '{}', 'cut in half': JSON.stringify(G).slice(0, 300),
      'every block a string': j((s) => { for (const k in s) s[k] = 'x'; }), 'every block null': j((s) => { for (const k in s) s[k] = null; }), 'every block an array': j((s) => { for (const k in s) s[k] = [null, 'x', -3]; }), 'every block a number': j((s) => { for (const k in s) s[k] = 1e99; }),
      'ch3 unknown step, odd values': j((s) => { s.ch3 = { step: 'zzz', talked: 'x', grapes: 'NaN', trust: -5, mended: 99, snailsCarried: ['s99', null], tries: -1, helpedAbe: 'yes' }; }), 'mend without a stallion': j((s) => { s.ch3 = { step: 'mend', seenOpening: true, traded: true, talked: ['hello'] }; delete s.ranch; delete s.completed; }), 'derby without a stallion': j((s) => { s.ch3 = { step: 'derby', seenOpening: true, traded: true }; s.ranch = null; }), 'done without a stallion': j((s) => { s.ranch = {}; }),
      'stallion of an unknown coat, no name': j((s) => { s.ranch = { stallion: { coat: 'plaid', name: 7, energy: 'x' }, best: { coral: { time: 'x' }, reef: 3 }, tiers: ['zzz'] }; }), 'name with markup in it': j((s) => { s.ranch.stallion.name = '<img src=x onerror=1>'; }), 'done flag, step grapes': j((s) => { s.ch3.step = 'grapes'; }), 'mended 5, still mend': j((s) => { s.ch3 = { ...s.ch3, step: 'mend', mended: 5, done: false, derbyWon: false }; }), 'relics but no ch3': j((s) => { delete s.ch3; delete s.ranch; }) }))
      for (const m of n.startsWith('every') || n === 'not JSON' || n === 'an array' ? ['reef', 'rime', 'waterville'] : ['waterville']) raws.push([n, r, m, false]);
  }
  root = NEW;
  for (const [n, raw, map, strict] of raws) {
    const e0 = L.errors(h).length;
    await page.goto('http://game.local/style.css'); await page.evaluate(([r, m]) => { localStorage.clear(); localStorage.setItem('deep-breath-v1', r); localStorage.setItem('deep-breath-map', m); }, [raw, map]);
    await page.goto(h.url); const up = await page.waitForFunction(() => window.__dive, null, { timeout: 20000 }).then(() => 1, () => 0); let r = {};
    if (up) { const t0 = await L.raw(page); await page.waitForTimeout(300); await page.evaluate(() => window.__dive.startDive()); await page.waitForTimeout(500);
      r = await page.evaluate(() => { const d = window.__dive; d.input.state.enabled = true; for (let i = 0; i < 450; i++) d.step(1 / 30); d.save(); const s = JSON.parse(localStorage.getItem('deep-breath-v1')), c = window.__ch3; document.getElementById('menu').click(); return { map: d.mapId, mode: d.G.mode, nan: !Number.isFinite(d.P.pos.x + d.P.pos.y + d.G.score + d.P.air), score: s.score, shells: s.shells, step: s.ch3?.step, grapes: s.ch3?.grapes, trust: s.ch3?.trust, mended: s.ch3?.mended, tries: s.ch3?.tries, talked: s.ch3?.talked?.length, st: s.ranch?.stallion?.name, coat: s.ranch?.stallion?.coat, hook: c?.parts?.ride?.h ? 'stallion there' : '', goal: document.getElementById('goal')?.textContent.slice(0, 60), end: !!c?.parts?.end?.open, score0: d.G.score, rel: Object.keys(s.relics || {}).length, s }; });
      r.titleTouched = t0 !== raw; await page.waitForTimeout(400); }
    const s = r.s; delete r.s; const errs = L.errors(h).slice(e0), diffs = [];
    if (strict && s) { const o = JSON.parse(raw); for (const k of new Set([...Object.keys(o), ...Object.keys(s)])) { const a = JSON.stringify(o[k]), b = JSON.stringify(s[k]); if (a !== b) diffs.push(k + (['ch3', 'ranch', 'relics'].includes(k) ? `: ${a} -> ${b}` : '')); } }
    L.check(`${n} [${map}]`, up && !errs.length && r.mode === 'play' && !r.nan, JSON.stringify(r) + (errs.length ? ' ERR ' + errs[0].slice(0, 200) : '')); if (diffs.length) console.log('      changed:', diffs.join(' | ').slice(0, 600));
  }
  L.summary(h);
};
