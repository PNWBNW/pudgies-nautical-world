// the preview's saves (chapter two done), from the tests' own helpers, written into build/js/preview.js
const fs = require('fs'), L8 = require('../ch3c/part8/lib.js');
const B = L8;
const start = B.ch2Done({ relics: { ...B.RELICS2 } });
const hunt = B.seed5('catch', { grapes: 4 });
const derby = L8.seed8();
const src = `// The private preview only: chapter three open from the first visit, and buttons on the title to start at three places.
{
  const SAVES = ${JSON.stringify({ start, hunt, derby })};
  const KEY = 'deep-breath-v1', MAP = 'deep-breath-map', GO = 'pnw-preview-go';
  const put = (id) => { localStorage.setItem(KEY, JSON.stringify(SAVES[id])); localStorage.setItem(MAP, 'waterville'); };
  // before the game loads: a chosen start, or a first visit
  try {
    const go = sessionStorage.getItem(GO);
    if (go && SAVES[go]) { sessionStorage.removeItem(GO); put(go); } else if (!localStorage.getItem(KEY)) put('start');
  } catch (_) { /* no storage: the game opens on chapter one */ }
  document.addEventListener('DOMContentLoaded', () => {
    const panel = document.querySelector('#title .panel'); if (!panel) return;
    const css = document.createElement('style');
    css.textContent = '#pv{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;margin:10px 0 2px;font-size:14px}#pv b{font-weight:600}#pv button{min-height:40px;padding:0 14px;border-radius:20px;border:2px solid #ffd36b;background:rgba(10,30,50,.55);color:#fff;font:600 14px Fredoka,system-ui,sans-serif;cursor:pointer}#pv button:active{transform:scale(.96)}';
    document.head.appendChild(css);
    const box = document.createElement('div'); box.id = 'pv'; box.innerHTML = '<b>Preview: start at</b>';
    for (const [id, word] of [['start', 'The beginning'], ['hunt', 'The stallion hunt'], ['derby', 'Riding and the derby']]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = word; b.dataset.go = id;
      b.addEventListener('click', () => { try { sessionStorage.setItem(GO, id); } catch (_) { return; } location.reload(); });
      box.appendChild(b);
    }
    (panel.querySelector('.maps') || panel.lastElementChild).after(box);
  });
}
`;
fs.writeFileSync(__dirname + '/build/js/preview.js', src);
const ix = __dirname + '/build/index.html'; let h = fs.readFileSync(ix, 'utf8');
h = h.replace(/<title>.*?<\/title>/, '<title>Pudgies Nautical World: chapter 3 preview</title>')
  .replace(/<meta name="claude:search" content="[^"]*">/, '<meta name="claude:search" content="A private work-in-progress preview of chapter three of Pudgies Nautical World, an unofficial fan-concept 3D underwater browser game. Swim round Waterville, meet the ranch folk, catch and tame a tide stallion, ride it and race the Coral Derby. Buttons on the title start at the beginning, the stallion hunt or the derby. The sea snails and the ending are not in it yet.">')
  .replace('<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n<script src="js/preview.js"></script>');
fs.writeFileSync(ix, h);
console.log(Object.keys(B).join(' ').slice(0, 300), src.length, /preview\.js/.test(h));
