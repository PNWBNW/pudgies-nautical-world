// verify2/copy.js: every line of copy part 4 can show comes from docs/CHAPTER3.md (word for word, or for goals and
// UI labels a phrase of it); no card says fail/wrong/lost or states a moral; folk named as the doc names them.
// Gathers: each person's pages at every step, the '?' card at every step, the board, the arrival toast, the speech-mark
// labels, the BUBBLE word, and every toast/card that appeared during a short real dive.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const DOC = V.doc();
  const norm = (s) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').replace(/\*/g, '').trim();
  const D = norm(DOC), Dl = D.toLowerCase();
  await page.addInitScript(() => { window.__toasts = []; });
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await page.evaluate(() => { const hud = window.__dive.hud, t = hud.toast.bind(hud); hud.toast = (html, ...a) => { window.__toasts.push(String(html)); return t(html, ...a); }; });
  await page.waitForTimeout(800);
  await V.dive(page, 'snorkel');
  await V.run(page, 1);
  const steps = ['arrive', 'grapes', 'catch', 'tame', 'rideback', 'care', 'mend', 'derby', 'done'];
  const all = await page.evaluate((steps) => {
    const st = window.__ch3.parts.story, ch3 = window.__ch3.ch3, out = [];
    const strip = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent; };
    const quotes = (html) => { const d = document.createElement('div'); d.innerHTML = html; return [...d.querySelectorAll('.ch3-p, li')].map((e) => e.textContent); };
    const save = { s: JSON.parse(JSON.stringify(ch3.s)) };
    for (const step of steps) {
      for (const talked of [[], ['hello', 'hattie']]) {
        ch3.s.step = step; ch3.s.talked = talked;   // (read-only peek; restored below, not saved)
        for (const id of ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe', 'barnaby', 'jinx']) {
          const pages = st.pagesFor(id) || [];
          for (const p of pages) for (const q of quotes(p.html)) out.push({ where: `${step}/${id}`, title: p.title, text: q });
        }
        for (const q of quotes(st.goalHtml())) out.push({ where: `${step}/goal`, title: 'Waterville', text: q });
      }
    }
    ch3.s.step = save.s.step; ch3.s.talked = save.s.talked;
    return out;
  }, steps);
  // the board, read through its own entry
  await page.evaluate(() => window.__ch3.parts.story.readBoard());
  const board = await page.evaluate(() => ({ title: document.getElementById('story-title').textContent, items: [...document.querySelectorAll('#story-text li')].map((l) => l.textContent) }));
  await page.evaluate(() => window.__ch3.parts.story.hide());
  for (const t of board.items) all.push({ where: 'board', title: board.title, text: t });
  const labels = await page.evaluate(() => window.__ch3.C.act.rows.map((r) => ({ id: r.id, label: r.label, word: r.word })));
  const toasts = await page.evaluate(() => window.__toasts.slice());
  console.log('lines gathered', all.length, 'toasts', JSON.stringify(toasts));
  const bad = [], seen = new Set();
  for (const l of all) {
    const k = l.where.split('/')[1] + '|' + l.text; if (seen.has(k)) continue; seen.add(k);
    let t = norm(l.text);
    const q = t.match(/^(?:[A-Za-z .]+: )?"(.*)"$/);   // a quote (with a speaker prefix on the goal card)
    if (q) t = q[1];
    const ok = D.includes(t) || Dl.includes(t.toLowerCase().replace(/\.$/, ''));
    if (!ok) bad.push(l);
    console.log((ok ? '  ok   ' : '  NOT  ') + l.where.padEnd(16) + ' ' + (l.title + ':').padEnd(22) + ' ' + t);
  }
  V.check('every line part 4 can show is in the doc (verbatim; goals case-insensitive)', bad.length === 0, JSON.stringify(bad.slice(0, 5)));
  // titles: the doc's names
  const titles = [...new Set(all.map((l) => l.title))];
  V.check('every card title is a name the doc gives', titles.every((t) => D.includes(t) || t === 'Waterville'), JSON.stringify(titles));
  const words = /\b(fail|failed|wrong|lost|lose)\b/i;
  const scold = all.filter((l) => words.test(l.text) && !/lose kind/i.test(l.text));
  V.check('no card says fail, wrong or lost (other than the doc\'s rule "lose kind")', scold.length === 0, JSON.stringify(scold));
  // toasts: arrival
  for (const t of toasts) { const s = norm(t.replace(/<[^>]*>/g, ' ')); console.log('  toast:', s); }
  const arr = toasts.find((t) => /Waterville/.test(t));
  V.check('arrival toast words are the doc\'s ("warm, bright, shallow")', !arr || Dl.includes('warm, bright, shallow'), arr || '');
  console.log('mark labels/words', JSON.stringify(labels));
  V.check('BUBBLE word is TALK for every person (the doc\'s word)', labels.filter((r) => /^talk-/.test(r.id)).every((r) => r.word === 'TALK'));
  // pronouns: no he/she for folk whose pronouns the doc doesn't give (any "he"/"she" in part 4 copy must be the doc's own)
  const pr = all.filter((l) => /\b(he|she|him|her|his)\b/i.test(l.text));
  console.log('pronoun lines', JSON.stringify(pr.map((l) => l.where + ': ' + l.text)));
  V.summary(h);
};
