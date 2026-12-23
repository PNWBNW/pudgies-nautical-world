// verify2: after a slide-off, "the stallion swims to another patch (a trail of stirred sand shows where)" and the toast
// says "Follow the stirred sand". Does it get there, and is there a trail to follow? The penguin stays where it fell
// (a child reading the toast), or follows it.
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part6/verify2/vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const follow of [true, true]) for (const wi of [0]) {
    await L.boot(page, h, L.seed6('catch', { trust: 0 }));
    const r = await L.ev(page, ([follow, wi]) => {
      const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, st = p.stallion;
      const w = st.wild[wi], wd = C.L.weeds[wi % C.L.weeds.length];
      w.pos.set(wd.x + 4, Math.max(-3, wd.floor + 1.4), wd.z);
      for (let i = 0; i < 20; i++) { P.pos.set(w.pos.x - 3, w.pos.y + 0.5, w.pos.z); P.vel.set(0, 0, 0); B.tick(); }
      c.ch3.setStep('tame'); p.tame.start(w, {});
      let k = 0; while (p.tame.busy && k++ < 30 * 60) B.tick();   // does nothing: slides off
      const home0 = w.home, hm = st.homes[w.home], from = { x: w.pos.x, z: w.pos.z };
      let puffs = 0; const puff0 = C.fx.puff; C.fx.puff = (...a) => { puffs++; return puff0?.(...a); };
      const states = {}; const trace = [];
      for (let i = 0; i < 60 * 30; i++) {
        if (follow) { const tx = w.pos.x - 6 * Math.sin(w.yaw), tz = w.pos.z - 6 * Math.cos(w.yaw); B.swim(new B.V(tx, -1.5, tz), 0.6, 1, 1 / 30, 0.3); } else B.tick();
        states[w.state] = (states[w.state] || 0) + 1;
        if (i % 15 === 0 && i < 60) trace.push([i / 30, w.state + (d.G.paused ? '!paused' : '') + (p.story.open ? '!card(' + document.getElementById('story-title').textContent + ')' : '') + '@' + w.pos.x.toFixed(1) + ',' + w.pos.y.toFixed(1) + ',' + w.pos.z.toFixed(1) + ' spd=' + w.speed.toFixed(2) + ' vel=' + w.vel.length().toFixed(2) + ' tgt=' + w.tgt.x.toFixed(0)+','+w.tgt.y.toFixed(1)+','+w.tgt.z.toFixed(0) + ' owner=' + w.owner + ' reh=' + w.rehoming + ' t=' + w.t.toFixed(1) + ' G=' + JSON.stringify(Object.fromEntries(Object.entries(d.G).filter(([,v])=>typeof v!=='object'&&typeof v!=='function'))).slice(0,400) + ' PAUSED=' + d.G.paused + ' cls=' + document.body.className + ' vis=' + [...document.querySelectorAll('[id]')].filter((e)=>/card|story|modal|brinewick|journal|faint|help|menu|title/.test(e.id)&&!e.classList.contains('hidden')&&!e.hidden&&e.getClientRects().length).map((e)=>e.id+':'+e.textContent.trim().slice(0,60)).join('/') + ' step=' + c.ch3.s.step + ' busy=' + p.tame.busy + ' me ' + P.pos.x.toFixed(1) + ',' + P.pos.y.toFixed(1) + ',' + P.pos.z.toFixed(1) + ' yaw ' + w.yaw.toFixed(2), Math.round(Math.hypot(w.pos.x - hm.x, w.pos.z - hm.z))]);
      }
      C.fx.puff = puff0;
      return { slid: !p.tame.busy, step: c.ch3.s.step, home0, homeNow: w.home, startD: Math.round(Math.hypot(from.x - hm.x, from.z - hm.z)), endD: Math.round(Math.hypot(w.pos.x - hm.x, w.pos.z - hm.z)), puffs, states, trace: trace.map((t) => t.join(':')).join(' '), fav: st.fav === w };
    }, [follow, wi]);
    console.log(`follow ${follow} wild ${wi}:`, JSON.stringify(r));
    L.check(`slide-off (${follow ? 'following it' : 'staying put'}, stallion ${wi}): it reaches its new patch within 60 s`, r.endD < 15, `${r.startD} m -> ${r.endD} m`);
    L.check(`slide-off (${follow ? 'following it' : 'staying put'}, stallion ${wi}): a trail of stirred sand (>= 20 puffs)`, r.puffs >= 20, `${r.puffs} puffs; states ${JSON.stringify(r.states)}`);
  }
  L.summary(h);
};
