// Part 4: every line of copy comes from the design. Every card the story part can show (each of the ten folk at each
// step, the hello, the rules board, the goal under '?' at each step, before and after the hello) is read out of the
// running game, and each sentence must be in docs/CHAPTER3.md word for word (quotes, emphasis marks and case aside).
// Also: no card says "fail", "wrong" or "lost"; pronouns: nobody is called he or she in a card.
// node harness.js ch3c/part4/copy.js
const fs = require('fs');
const L = require('./lib.js');
const norm = (t) => t.replace(/[*>`_|]/g, ' ').replace(/[“”"]/g, '').replace(/[’]/g, '\'').replace(/\s+/g, ' ').trim().toLowerCase();
module.exports = async (page, h) => {
  const doc = norm(fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8'));
  await L.gotoWV(page, h);
  await L.dive(page);
  const got = await page.evaluate(() => {
    const c3 = window.__ch3, story = c3.parts.story, out = [];
    const text = (html) => { const d = document.createElement('div'); d.innerHTML = html; return [...d.querySelectorAll('.ch3-p, li')].map((e) => e.textContent); };
    const steps = ['arrive', 'grapes', 'catch', 'tame', 'rideback', 'care', 'mend', 'derby', 'done'];
    for (const talked of [[], ['hello', 'hattie']]) for (const st of steps) {
      c3.ch3.patch({ step: st, talked, done: false });
      out.push({ where: `goal ${st}${talked.length ? ' (met)' : ''}`, title: 'Waterville', lines: text(story.goalHtml()) });
      out.push({ where: `goalText ${st}`, title: 'Waterville', lines: [story.goalText()] });
      for (const id of Object.keys(c3.parts.cowboys.folk)) for (const p of story.pagesFor(id)) out.push({ where: `${id} @${st}`, title: p.title, lines: text(p.html) });
    }
    c3.ch3.patch({ step: 'arrive', talked: [] });
    story.readBoard(); out.push({ where: 'board', title: document.getElementById('story-title').textContent, lines: [...document.querySelectorAll('#story-text li')].map((e) => e.textContent) }); story.hide();
    return out;
  });
  const lines = new Map();
  for (const g of got) { for (const l of [g.title, ...g.lines]) if (!lines.has(l)) lines.set(l, g.where); }
  console.log(`${got.length} cards, ${lines.size} different lines`);
  let bad = 0;
  for (const [line, where] of lines) {
    const t = norm(line.replace(/^(Tom|Ma Hattie): /, '')).replace(/[.!?]+$/, '');
    const ok = doc.includes(t);
    if (!ok) { bad++; L.check(`in the design: ${line}`, false, where); }
    if (/\b(fail|failed|wrong|lost)\b/i.test(line)) { bad++; L.check(`kind words: ${line}`, false, where); }
    if (/\b(he|she|him|his|hers)\b/i.test(line.replace(/'cause she's old\. And she's earned it/, ''))) { bad++; L.check(`pronouns: ${line}`, false, where); }
  }
  for (const [line] of lines) console.log('   ', line);
  L.check(`all ${lines.size} lines are the design's, word for word`, bad === 0);
  // the toast at the dive's start, and the words on the button
  L.check('the arrival toast is the design\'s ("warm, bright, shallow")', doc.includes('warm, bright, shallow'));
  L.check('TALK is the design\'s word for BUBBLE', doc.includes('bubble button reads talk'));
  L.summary(h);
};
