// what Ma Hattie and Dusty say at every step, from the real TALK button; each line looked for in the doc
const fs = require('fs'), { L, snap } = require('./lib.js');
const doc = fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const step of ['grapes', 'catch', 'rideback', 'care', 'mend', 'derby', 'done']) {
    const s = step === 'grapes' || step === 'catch' ? L.seedStep(step, { talked: ['hello', 'hattie', 'dusty'] }) : L.seed6(step, { talked: ['hello', 'hattie', 'dusty', 'tip-tame', ...(['mend', 'derby', 'done'].includes(step) ? ['fed', 'brushed', 'bedded', 'saddled'] : []), ...(['derby', 'done'].includes(step) ? ['rope', 'supper'] : [])], mended: ['derby', 'done'].includes(step) ? 5 : 0, derbyWon: step === 'done', done: step === 'done' }, L.STAL('Clover', 'coral', 1));
    await L.gotoWV(page, h, s); await L.dive(page, 'snorkel');
    for (const id of ['hattie', 'dusty']) {
      const o = await page.evaluate(async (id) => { const c = window.__ch3, d = window.__dive, P = d.P, S = c.parts.story, f = c.parts.cowboys.folk[id], out = []; S.hide(); const w = c.parts.cowboys.where(id); if (!w) return { none: true };
        for (let i = 0; i < 40; i++) { const g = c.parts.cowboys.where(id); P.pos.set(g.x + 2.4, Math.min(-0.3, g.y), g.z + 1.4); P.yaw = Math.atan2(-2.4, -1.4); P.pitch = 0; P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
        const word = c.C.act.word, ok = S.talkTo(id); for (let i = 0; i < 8 && S.open; i++) { out.push(document.getElementById('story-title').textContent + ': ' + document.getElementById('story-text').textContent); S.next(); } return { word, ok, out }; }, id);
      console.log(step, id, JSON.stringify(o));
      for (const l of o.out || []) for (const m of l.matchAll(/"([^"]+)"/g)) L.check(step + ' ' + id + ' in the doc', doc.includes(m[1]), m[1].slice(0, 60));
      if (id === 'hattie' && step !== 'grapes' && step !== 'catch') L.check(step + ': no first hello again', !(o.out || []).some((l) => /catch your own|Derby's coming up/.test(l)));
      if (id === 'dusty' && !['grapes', 'catch'].includes(step)) L.check(step + ': no sea grape lesson', !(o.out || []).some((l) => /Sea grapes\. Little/.test(l)));
    }
  }
  L.summary(h);
};
