const L = require('./v2lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedV('done', { done: true, derbyWon: true, talked: ['hollis'] }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  for (const id of ['tumble', 'pip', 'hollis']) {
    const tf = await L.toFolk(page, id, 1.8);
    const r = await page.evaluate((id) => { const c = window.__ch3, B = window.__b, P = window.__dive.P, F = c.parts.cowboys.folk, out = [];
      for (let k = 0; k < 10; k++) { B.wait(0.4, 0); const f = F[id]; out.push({ w: c.C.act.word, u: +f.u.toFixed(2), on: f.on, shown: f.shown, room: !!f.room, d: +P.pos.distanceTo(f.at).toFixed(2), dpos: +P.pos.distanceTo(f.pos).toFixed(2), rowd: f.row.near(P), at: [+f.at.x.toFixed(1), +f.at.y.toFixed(1), +f.at.z.toFixed(1)], P: [+P.pos.x.toFixed(1), +P.pos.y.toFixed(1), +P.pos.z.toFixed(1)] }); }
      return { reach: c.parts.cowboys.TUNE && c.parts.cowboys.TUNE.REACH, out }; }, id);
    console.log(id, JSON.stringify(tf), JSON.stringify(r.reach), JSON.stringify(r.out.slice(0, 3)), JSON.stringify(r.out.slice(-1)));
  }
};
