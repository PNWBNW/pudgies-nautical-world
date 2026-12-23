// The private preview only: chapter three open from the first visit, and buttons on the title to start at three places.
{
  const SAVES = {"start":{"score":500,"shells":9,"story":{"step":5,"done":true,"hints":0},"shellIds":[1,2],"rimeShellIds":[3],"ch2":{"step":"done","clues":[],"met":true,"held":[],"placed":[],"wrong":0,"key":true,"done":true},"relics":{"compass":true,"tooth":true,"horn":true,"lens":true,"key":true},"completed":{"ch1":true,"ch2":true}},"hunt":{"score":500,"shells":9,"story":{"step":5,"done":true,"hints":0},"shellIds":[1,2],"rimeShellIds":[3],"ch2":{"step":"done","clues":[],"met":true,"held":[],"placed":[],"wrong":0,"key":true,"done":true},"relics":{"compass":true,"tooth":true,"horn":true,"lens":true,"key":true,"hat":true,"saddle":true,"bridle":true},"completed":{"ch1":true,"ch2":true},"look":{"hat":true},"ch3":{"step":"catch","seenOpening":true,"traded":true,"talked":["hello","hattie","dusty"],"grapes":4,"trust":0,"snailsCarried":[],"mended":0,"helpedAbe":null,"derbyWon":false,"tries":0,"done":false}},"derby":{"score":500,"shells":9,"story":{"step":5,"done":true,"hints":0},"shellIds":[1,2],"rimeShellIds":[3],"ch2":{"step":"done","clues":[],"met":true,"held":[],"placed":[],"wrong":0,"key":true,"done":true},"relics":{"compass":true,"tooth":true,"horn":true,"lens":true,"key":true,"hat":true,"saddle":true,"bridle":true},"completed":{"ch1":true,"ch2":true},"look":{"hat":true},"ch3":{"step":"derby","seenOpening":true,"traded":true,"talked":["hello","hattie","dusty","saddled","fed","brushed","bedded","tip-tame","rope","supper"],"grapes":0,"trust":0,"snailsCarried":[],"mended":5,"helpedAbe":null,"derbyWon":false,"tries":0,"done":false},"ranch":{"stallion":{"name":"Clover","coat":"coral","energy":1},"snailsGiven":[],"wandererFound":false,"best":{},"tiers":[]}}};
  const KEY = 'deep-breath-v1', MAP = 'deep-breath-map', GO = 'pnw-preview-go';
  SAVES.squid = { ...SAVES.hunt, outfit: 'scuba' };
  const put = (id) => { localStorage.setItem(KEY, JSON.stringify(SAVES[id])); localStorage.setItem(MAP, 'waterville'); };
  // 'Meet a squid': once the dive starts, begin 13 m from one in open water, looking at it, with its colours showing
  function meetSquid() {
    let q = null, tries = 0;
    const wait = setInterval(() => {
      const d = window.__dive; if (!d || d.G.mode !== 'play') return;
      const { P } = d, near = d.fish.fish.filter((f) => f.sp.id === 'wvsquid' && !f.dead);
      if (!near.length && ++tries < 100) return;
      clearInterval(wait); if (!near.length) return;
      let best = null;
      for (const f of near) for (let i = 0; i < 24; i++) {
        const a = i / 24 * 6.283, x = f.pos.x + Math.cos(a) * 13, z = f.pos.z + Math.sin(a) * 13, y = Math.min(-2, f.pos.y + 1.5);
        const mx = (x + f.pos.x) / 2, mz = (z + f.pos.z) / 2, k = Math.min(6, d.world.solids.dist(x, y, z)) + Math.min(6, d.world.solids.dist(mx, y, mz));
        if (!best || k > best.k) best = { k, f, x, y, z };
      }
      q = best.f; P.pos.set(best.x, best.y, best.z); P.vel.set(0, 0, 0);
      const v = q.pos.clone().sub(P.pos); P.yaw = Math.atan2(v.x, v.z); P.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z));
      let n = 0; const show = setInterval(() => { q.reveal = 1; if (++n > 240) clearInterval(show); }, 100);
    }, 100);
  }
  // before the game loads: a chosen start, or a first visit
  try {
    const go = sessionStorage.getItem(GO);
    if (go && SAVES[go]) { sessionStorage.removeItem(GO); put(go); if (go === 'squid') meetSquid(); } else if (!localStorage.getItem(KEY)) put('start');
  } catch (_) { /* no storage: the game opens on chapter one */ }
  document.addEventListener('DOMContentLoaded', () => {
    const panel = document.querySelector('#title .panel'); if (!panel) return;
    const css = document.createElement('style');
    css.textContent = '#pv{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;margin:10px 0 2px;font-size:14px}#pv b{font-weight:600}#pv button{min-height:40px;padding:0 14px;border-radius:20px;border:2px solid #ffd36b;background:rgba(10,30,50,.55);color:#fff;font:600 14px Fredoka,system-ui,sans-serif;cursor:pointer}#pv button:active{transform:scale(.96)}';
    document.head.appendChild(css);
    const box = document.createElement('div'); box.id = 'pv'; box.innerHTML = '<b>Preview: start at</b>';
    for (const [id, word] of [['start', 'The beginning'], ['hunt', 'The stallion hunt'], ['derby', 'Riding and the derby'], ['squid', 'Meet a squid']]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = word; b.dataset.go = id;
      b.addEventListener('click', () => { try { sessionStorage.setItem(GO, id); } catch (_) { return; } location.reload(); });
      box.appendChild(b);
    }
    (panel.querySelector('.maps') || panel.lastElementChild).after(box);
  });
}
