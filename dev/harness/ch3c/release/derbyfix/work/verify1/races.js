// my own riders, N seeds each, the race really started from TALK. STYLES="outer,inner,sloppy,decent" HELP=1|0|both N FROM RP (share of rings meant)
// after each: place, margin, where Sunny was (the strip's order) when she was sent back, stuck spots (<4 m/s, not by a wobble/help)
const V = require('./q.js');
module.exports = async (page, h) => {
  const styles = (process.env.STYLES || 'outer,inner,sloppy,decent').split(','), helps = process.env.HELP === '1' ? [true] : process.env.HELP === '0' ? [false] : [true, false], N = +(process.env.N || 10), FROM = +(process.env.FROM || 101), RP = process.env.RP ? +process.env.RP : null;
  await V.setup(page, h);
  for (const style of styles) for (const help of helps) {
    const rows = [];
    for (let seed = FROM; seed < FROM + N; seed++) {
      if ((seed - FROM) % 5 === 0) await V.setup(page, h); else await page.evaluate(() => window.__q.reset());
      const r = await page.evaluate(async ([style, help, seed, RP]) => {
        const Q = window.__q, c = window.__ch3, D = c.parts.derby, R = c.parts.ride; let a = seed * 7349 + 5; const rng = () => { a = (Math.imul(a ^ (a >>> 15), 2246822519) + 3266489917) | 0; let t = a; t ^= t >>> 13; t = Math.imul(t, 3266489909); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
        for (let i = 0; i < 4; i++) rng();
        const st = { outer: { l: -6.2, w: 0.4, lag: 5, g: 1.8, rp: 0.5, re: 2 }, inner: { l: 6.2, w: 0.4, lag: 5, g: 1.8, rp: 0.5, re: 2 }, sloppy: { l: 0, w: 5, lag: 8, g: 1.4, rp: 0.55, re: 3 }, decent: { l: 0, w: 1.2, lag: 2, g: 3, rp: 0.75, re: 1 } }[style]; if (RP !== null) st.rp = RP;
        const L0 = D.log.length ? D.log[D.log.length - 1].t : -1; const start = Q.go(); const lag = st.lag + Math.floor(rng() * 3), ph = rng() * 6, fr = 0.2 + rng() * 0.3, look = 7 + rng() * 4, re = st.re * (0.5 + rng());
        const take = new Map(); let held = -99, n = 0, aim = R.yaw, hT = -1, sun = null, slow = [], arrow = 0, maxLat = 0, lats = 0, tapped = false;
        Q.on = true; Q.my = 1;
        while (!D.me.done && n++ < 330 * 30) {
          const h = R.h, s = D.me.s, T = n / 30;
          if (c.C.act.word === 'HELP' && help) { if (hT < 0) hT = T + re; if (T >= hT && !tapped) { Q.tapB = true; tapped = true; } } else tapped = false;
          if (n % lag === 0) { let lat = st.l + Math.sin(T * fr + ph) * st.w; for (const g of D.RINGS) { let dd = g.s - s; if (dd < -D.LEN / 2) dd += D.LEN; if (dd > 0 && dd < 16) { const k = g.s + '/' + Math.floor(D.me.prog / D.LEN); if (!take.has(k)) take.set(k, rng() < st.rp); if (take.get(k)) lat = g.lat; break; } }
            const p = D.posAt(s + look, Math.max(-6.6, Math.min(6.6, lat))); aim = Math.atan2(p.x - h.pos.x, p.z - h.pos.z); }
          Q.mx = Math.max(-1, Math.min(1, -Q.ang(aim, R.yaw) * st.g)); Q.tick(1); lats += D.me.lat; maxLat = Math.max(maxLat, Math.abs(D.me.lat));
          if (R.mods.hold) held = T; if (T > 3 && T - held > 2 && R.speed < 5 && D.me.wobT <= 0 && !R.mods.hold && slow.length < 8) slow.push([+D.me.prog.toFixed(0), +D.me.lat.toFixed(1), +R.speed.toFixed(1), D.me.stallT > 0 ? 'bar' : '']);
          if (!document.getElementById('ch3-back').classList.contains('hidden')) arrow++;
          if (!sun && !help && D.log.some((e) => e.ev === 'missed' && e.t > L0 && !e.sunnyHome)) { const o = D.state().order; sun = [o.indexOf('sunny') + 1, o.join(' ')]; }
        }
        const s = D.state(), nx = Math.max(...D.riders.filter((r) => !r.done).map((r) => r.prog - r.debt)); const out = { place: D.me.place, t: +D.me.time.toFixed(1), rings: s.rings, bumps: D.me.bumps, by: s.tangle.by, helped: D.me.helped, margin: +(2 * D.LEN - nx).toFixed(0), sun, slow, arrow, mean: +(lats / n).toFixed(1), maxLat: +maxLat.toFixed(1), start };
        Q.my = 0; Q.mx = 0; for (let i = 0; i < 80 * 30 && D.riders.some((r) => !r.done); i++) Q.tick(1); out.fin = D.riders.slice().sort((a, b) => (a.place || 9) - (b.place || 9)).map((r) => r.id + (r.place || '-')).join(' '); Q.on = false; return out;
      }, [style, help, seed, RP]);
      rows.push(r); console.log(style, help ? 'help' : 'on', seed, JSON.stringify(r));
    }
    const m = rows.map((r) => r.margin), w = rows.filter((r) => r.place === 1).length; V.check(`${style} ${help ? 'help' : 'ride on'}: wins ${w}/${N}`, w === N, `margins ${m.join(' ')}; rings ${rows.map((r) => r.rings).join(' ')}; places ${rows.map((r) => r.place).join(' ')}`);
    if (help) V.check(`${style}: helped each time`, rows.every((r) => r.helped)); else { const k = rows.filter((r) => r.sun?.[0] === 2).length; V.check(`${style}: Sunny second when she turns back ${k}/${N}`, k > N / 2, rows.map((r) => r.sun?.[0]).join(' ')); V.check(`${style}: and it costs her the place (home later than 2nd)`, rows.filter((r) => !/sunny[12]/.test(r.fin)).length === N); }
    V.check(`${style}: never slow for no reason`, rows.every((r) => !r.slow.filter((q) => q[3] !== 'bar').length));
  }
  V.summary(h);
};
