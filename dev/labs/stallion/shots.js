// Stills of the tide stallion, through the game's own ink pass. node shots.js [name ...]  ->  shots/*.png
// Nothing is served: the page's requests are answered from disk (this folder; three and inkstyle.js from the game).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const LAB = __dirname, GAME = '/home/user/ch3-build', OUT = path.join(LAB, 'shots');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const ACC = [0xffd23f, 0x7cf03c, 0xf0189c, 0x2a6bff, 0xff7a1a, 0x7038ff];   // stallion.js, RIDER_ACCENTS
const ALL = ['seagrass', 'mist', 'kelp', 'coral', 'tide', 'sunpatch', 'pearl', 'mint', 'rose', 'sky', 'sunset', 'midnight'];   // stallion.js, COAT_NAMES
const only = process.argv.slice(2);
const want = (n) => !only.length || only.some((o) => n.startsWith(o));

const SIDE = { pos: [8.2, 0.35, 0.3], at: [0, 0.3, 0.3], fov: 40 };
const Q34 = { pos: [5.0, 1.7, 6.2], at: [0, 0.4, 0.3], fov: 40 };
const REAR = { pos: [5.6, 2.6, -4.9], at: [0, 0.6, 0.1], fov: 40 };
const FRONT = { pos: [0, 0.9, 8.6], at: [0, 0.4, 0], fov: 40 };
const TOP = { pos: [0, 12, 0.001], at: [0, 0, 0], up: [0, 0, 1], fov: 62 };
const TILE = { pos: [7.2, 0.8, 3.4], at: [0, 0.3, 0.3], fov: 40 };
const FACE = { pos: [2.3, 1.6, 4.6], at: [0, 1.25, 1.2], fov: 40 };
const FRONTC = { pos: [0, 1.35, 5.4], at: [0, 1.2, 1.2], fov: 40 };
const SIDEC = { pos: [5.2, 1.4, 1.3], at: [0, 1.3, 1.2], fov: 40 };
const GAIT = { pos: [9.0, 0.4, 0.1], at: [0, 0.3, 0.1], fov: 40 };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 1 });
  await ctx.route('http://lab.local/**', (r) => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname);
    const f = p === '/js/stallion.js' ? path.join(LAB, 'stallion.js') : p.startsWith('/js/') || p.startsWith('/vendor/') ? path.join(GAME, p) : path.join(LAB, p);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404 });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto('http://lab.local/viewer.html?auto=1&ink=1');
  await page.waitForFunction(() => window.__lab && window.__lab.ready, null, { timeout: 60000 });

  let info = null;
  const snap = async (cfg, w = 900, h = 600) => {
    await page.setViewportSize({ width: w, height: h });
    info = await page.evaluate((c) => window.__lab.shot(c), cfg);
    return page.screenshot({ type: 'png' });
  };
  const one = async (name, cfg) => { if (!want(name)) return; fs.writeFileSync(path.join(OUT, name + '.png'), await snap(cfg)); console.log(name); };
  // several small pictures on one sheet, each with a caption
  const sheet = async (name, tiles, cols, tw, th) => {
    if (!want(name)) return;
    const bufs = [];
    for (const t of tiles) bufs.push((await snap(t.cfg, tw, th)).toString('base64'));
    const rows = Math.ceil(tiles.length / cols);
    const p2 = await ctx.newPage();
    await p2.setViewportSize({ width: cols * tw, height: rows * th });
    await p2.setContent(`<body style="margin:0"><canvas id="k" width="${cols * tw}" height="${rows * th}"></canvas></body>`);
    await p2.evaluate(async ({ bufs, labels, cols, tw, th }) => {
      const k = document.getElementById('k').getContext('2d');
      k.fillStyle = '#4fd8e2'; k.fillRect(0, 0, 99999, 99999);
      for (let i = 0; i < bufs.length; i++) {
        const im = new Image(); im.src = 'data:image/png;base64,' + bufs[i]; await im.decode();
        const x = (i % cols) * tw, y = Math.floor(i / cols) * th;
        k.drawImage(im, x, y);
        if (!labels[i]) continue;
        k.font = '600 15px system-ui, sans-serif'; k.fillStyle = '#ffffffcc'; k.fillRect(x + 6, y + 6, k.measureText(labels[i]).width + 12, 22);
        k.fillStyle = '#063a44'; k.fillText(labels[i], x + 12, y + 22);
      }
    }, { bufs, labels: tiles.map((t) => t.label), cols, tw, th });
    fs.writeFileSync(path.join(OUT, name + '.png'), await p2.screenshot({ type: 'png' }));
    await p2.close();
    console.log(name);
  };

  const calm = { coat: 'pearl', simulate: 2.4 };
  const spook = { state: { spooked: true }, spookAfter: 1, simulate: 0.6 };
  const moodCfg = (mood, cam) => ({ items: [{ coat: mood === 'spooked' || mood === 'calm' ? 'seagrass' : 'pearl', mood, simulate: 2.6, ...(mood === 'spooked' ? spook : {}), ...(mood === 'curious' ? { lookAt: cam.pos } : {}) }], cam });
  await one('side', { items: [calm], cam: SIDE });
  await one('three-quarter', { items: [calm], cam: Q34 });
  await one('front', { items: [calm], cam: FRONT });
  await one('face-close', { items: [{ ...calm, lookAt: FACE.pos }], cam: FACE });
  await one('front-close', { items: [calm], cam: FRONTC });
  await one('side-close', { items: [calm], cam: SIDEC });
  await one('rear', { items: [calm], cam: REAR });
  await one('top-12m', { items: [{ coat: 'pearl', saddled: true, rider: true, state: { speed: 0.8 }, simulate: 2.2 }], cam: TOP });
  await one('top-12m-bare', { items: [{ coat: 'seagrass', state: { speed: 0.3 }, simulate: 2.2 }], cam: TOP });
  await one('top-12m-herd', { items: ['seagrass', 'coral', 'tide', 'sunpatch', 'pearl', 'mist'].map((coat, i) => ({ coat, saddled: i > 0, rider: i > 0, accent: i > 0 ? ACC[i - 1] : undefined, x: (i % 3 - 1) * 4.2, z: i < 3 ? 2.6 : -3.4, ry: (i - 2.5) * 0.12, state: { speed: 0.5 + 0.1 * i, turn: (i % 3 - 1) * 0.5 }, simulate: 2 + i * 0.13 })), cam: TOP });
  await one('derby-6', { items: ['sunpatch', 'mint', 'rose', 'sky', 'coral', 'midnight'].map((coat, i) => ({ coat, saddled: true, rider: true, accent: ACC[i], x: (i % 3 - 1) * 3.6, z: i < 3 ? 2.6 : -2.6, state: { speed: 1, turn: (i % 3 - 1) * 0.3 }, simulate: 2 + i * 0.13 })), cam: { pos: [0, 12, -3], at: [0, 0, 0.5], fov: 62 } });
  await one('saddle-rider', { items: [{ coat: 'pearl', saddled: true, rider: true, simulate: 2.4 }], cam: REAR });
  await one('saddle-rider-front', { items: [{ coat: 'pearl', saddled: true, rider: true, simulate: 2.4 }], cam: Q34 });
  await one('saddle-rider-side', { items: [{ coat: 'pearl', saddled: true, rider: true, simulate: 2.4 }], cam: SIDE });
  await one('saddle-rider-capsule', { items: [{ coat: 'tide', saddled: true, rider: 'capsule', simulate: 2.4 }], cam: SIDE });
  await one('saddle-no-rider', { items: [{ coat: 'pearl', saddled: true, simulate: 2.4 }], cam: REAR });
  await one('saddle-rider-gallop', { items: [{ coat: 'coral', saddled: true, rider: true, state: { speed: 1 }, simulate: 2.31 }], cam: SIDE });
  await one('bareback-rider', { items: [{ coat: 'sunpatch', rider: true, state: { speed: 0.5 }, simulate: 2.4 }], cam: Q34 });
  await one('distance-6-12-20m', { items: [{ coat: 'seagrass', x: -2.6, z: -6, ry: 1.1, simulate: 2 }, { coat: 'pearl', saddled: true, rider: true, x: 1.2, z: -12, ry: 1.2, simulate: 2.2 }, { coat: 'coral', x: 5.2, z: -20, ry: 1.2, simulate: 2.5 }, { coat: 'kelp', x: 9, z: -15, ry: -1.3, state: { speed: 1 }, simulate: 2.5 }], cam: { pos: [0, 0.6, 0], at: [0, 0.4, -10], fov: 62 } });
  for (const mood of ['calm', 'curious', 'happy', 'tired', 'spooked']) await one('mood-' + mood, moodCfg(mood, Q34));
  await sheet('moods', [
    { label: 'calm', cfg: moodCfg('calm', TILE) },
    { label: 'curious (looking at you)', cfg: moodCfg('curious', TILE) },
    { label: 'alert', cfg: { items: [{ coat: 'seagrass', state: { alert: 1 }, simulate: 2.6 }], cam: TILE } },
    { label: 'spooked', cfg: moodCfg('spooked', TILE) },
    { label: 'spooked: the dart', cfg: { items: [{ coat: 'seagrass', state: { spooked: true, speed: 1 }, spookAfter: 1, simulate: 0.45 }], cam: TILE } },
    { label: 'eating a grape', cfg: { items: [{ coat: 'seagrass', state: { eating: true }, grape: true, simulate: 3.0 }], cam: TILE } },
    { label: 'happy', cfg: moodCfg('happy', TILE) },
    { label: 'tired', cfg: moodCfg('tired', TILE) },
    { label: 'tell: twist left', cfg: { items: [{ coat: 'seagrass', tell: 'left', simulate: 1.2 }], cam: TILE } },
  ], 3, 450, 340);
  await sheet('faces', ['calm', 'curious', 'happy', 'tired', 'spooked', 'alert'].map((m) => ({ label: m, cfg: m === 'alert' ? { items: [{ coat: 'pearl', state: { alert: 1 }, simulate: 2.6 }], cam: FACE } : { items: [{ ...moodCfg(m, FACE).items[0], coat: 'pearl' }], cam: FACE } })), 3, 450, 340);
  // the rider (js/penguin.js's egg penguin in its own seated pose, update({ ride: 1 })): side, front, three-quarter, rear, above
  { const RS = { pos: [5.6, 1.3, -0.3], at: [0, 1.0, -0.3], fov: 34 }, RF = { pos: [0.5, 3.4, 6.0], at: [0, 1.25, -0.3], fov: 34 }, RQ = { pos: [3.8, 2.0, 4.4], at: [0, 1.05, -0.2], fov: 34 },
      RR = { pos: [3.0, 2.6, -5.0], at: [0, 1.0, -0.2], fov: 34 }, RT = { pos: [0, 6.5, -0.4], at: [0, 0, -0.3], up: [0, 0, 1], fov: 40 }, RL = { pos: [-5.6, 1.3, -0.3], at: [0, 1.0, -0.3], fov: 34 };
    const it = { coat: 'pearl', saddled: true, rider: true, simulate: 2.4, accent: ACC[4] };
    await sheet('rider-seat', [['side', RS], ['front', RF], ['three-quarter', RQ], ['rear', RR], ['other side', RL], ['above', RT]].map(([label, cam]) => ({ label, cfg: { items: [it], cam } })), 3, 460, 400);
    for (const [n, cam] of [['side', RS], ['front', RF], ['three-quarter', RQ]]) await one('rider-' + n, { items: [it], cam });
  }
  { const RS = { pos: [6.6, 1.3, 0.2], at: [0, 0.9, 0.2], fov: 34 }, R = (label, o) => ({ label, cfg: { items: [{ coat: 'pearl', saddled: true, rider: true, simulate: 2.4, ...o }], cam: RS } });
    await sheet('rider-moods', [R('calm', {}), R('alert', { state: { alert: 1 } }), R('startled (the jolt)', { state: { spooked: true }, spookAfter: 1, simulate: 0.12 }), R('happy', { mood: 'happy' }), R('tired', { mood: 'tired' }), R('cruise', { state: { speed: 0.65 } }), R('gallop', { state: { speed: 1 }, simulate: 2.31 }), R('tell: breach', { tell: 'breach', state: { alert: 0.6 } })], 4, 420, 380); }
  // the face, from a camera that goes with the head: head-on, three-quarter, side
  const HF = { head: [0, 0.1, 4.2], fov: 34 }, HQ = { head: [2.6, 0.5, 3.2], fov: 34 }, HS = { head: [4.2, 0.1, 0.2], fov: 34 };
  const faceItem = (m) => ({ coat: m === 'tired' || m === 'eating' ? 'seagrass' : m === 'spooked' ? 'coral' : 'pearl', simulate: 2.6, ...(m === 'alert' ? { state: { alert: 1 } } : m === 'blink' ? { blink: true } : m === 'eating' ? { state: { eating: true }, grape: true, simulate: 3.0 } : m === 'spooked' ? spook : { mood: m }) });
  const FACES = ['calm', 'curious', 'happy', 'tired', 'spooked', 'alert', 'blink', 'eating'];
  for (const [n, cam] of [['front', HF], ['three-quarter', HQ], ['side', HS]]) await sheet('faces-' + n, FACES.map((m) => ({ label: m, cfg: { items: [faceItem(m)], cam } })), 4, 450, 340);
  for (const m of ['calm', 'tired', 'spooked', 'happy']) await sheet('face-' + m, [['head-on', HF], ['three-quarter', HQ], ['side', HS]].map(([label, cam]) => ({ label: m + ', ' + label, cfg: { items: [faceItem(m)], cam } })), 3, 520, 420);
  await sheet('gait-strip', [0, 1, 2, 3, 4, 5].map((i) => ({ label: 'gallop ' + (i + 1) + '/6', cfg: { items: [{ coat: 'tide', saddled: true, rider: true, state: { speed: 1 }, seed: 0, simulate: 2 + i * (Math.PI * 2 / 10.9 / 6) }], cam: GAIT } })), 3, 450, 300);
  await sheet('gait-12-frames', Array.from({ length: 12 }, (_, i) => ({ label: 't + ' + (i * 48) + ' ms', cfg: { items: [{ coat: 'pearl', saddled: true, rider: true, state: { speed: 1 }, seed: 0, simulate: 2 + i * 0.048 }], cam: GAIT } })), 4, 340, 230);
  await sheet('gait-idle-to-gallop', [0, 0.2, 0.4, 0.6, 0.8, 1].map((speed) => ({ label: 'speed ' + speed, cfg: { items: [{ coat: 'coral', state: { speed }, seed: 0, simulate: 1.9 }], cam: GAIT } })), 3, 450, 300);
  await sheet('coats', ALL.map((coat) => ({ label: coat + (coat === 'pearl' ? ' (yours)' : ''), cfg: { items: [{ coat, simulate: 2.4, seed: 0 }], cam: SIDE } })), 4, 320, 300);
  // the herd: every coat, wild, together: from the chase camera (behind and above, as the game follows you) and from 12 m up
  const herdItems = (speed) => ALL.map((coat, i) => ({ coat, x: ((i % 4) - 1.5) * 3.4 + (Math.floor(i / 4) % 2) * 1.2, z: (1 - Math.floor(i / 4)) * 4.2, ry: ((i * 7) % 5 - 2) * 0.12, seed: i, mood: i % 3 === 0 ? 'happy' : 'calm', state: { speed }, simulate: 2 + i * 0.17 }));
  await one('herd-chase', { items: herdItems(0.35), cam: { pos: [0, 5.2, -13.5], at: [0, 0.5, 0.5], fov: 55 } });
  await one('herd-top', { items: herdItems(0.35), cam: { pos: [0, 15, 0.001], at: [0, 0, 0], up: [0, 0, 1], fov: 62 } });
  await one('herd-side', { items: herdItems(0), cam: { pos: [16, 3.2, 0], at: [0, 0.4, 0], fov: 50 } });
  // the rider's colours on every coat, from above: each row one colour (stallion.js, accentOn)
  await sheet('accents', ACC.flatMap((accent, r) => ALL.map((coat) => ({ label: r ? '' : coat.slice(0, 5), cfg: { items: [{ coat, saddled: true, accent, state: { speed: 0.6 }, simulate: 2.2, seed: 1 }], cam: { pos: [0, 6.5, -0.6], at: [0, 0, -0.2], up: [0, 0, 1], fov: 46 } } }))), 12, 140, 170);
  if (!only.length) {
    const live = await ctx.newPage();
    const errs = []; live.on('pageerror', (e) => errs.push(e.message));
    await live.goto('http://lab.local/viewer.html?ink=1'); await live.waitForTimeout(1500);
    console.log('viewer by hand:', errs.length ? errs.join(' | ') : 'no errors', await live.evaluate(() => document.querySelectorAll('#ui label').length), 'controls');
    await live.close();
    const box = await page.evaluate(() => {
      const L = window.__lab; L.shot({ items: [{ coat: 'pearl', simulate: 2 }], cam: { pos: [9, 0, 0] } });
      const s = L.herd[0].s, T = L.THREE, g = s.mesh.geometry, p = g.getAttribute('position'), v = new T.Vector3(), b = new T.Box3();
      const used = new Set(Array.from(g.index.array.slice(0, s.trianglesBody * 3)));
      s.group.updateMatrixWorld(true); s.mesh.skeleton.update();
      for (const i of used) { v.fromBufferAttribute(p, i); s.mesh.applyBoneTransform(i, v); b.expandByPoint(v); }
      const seat = s.seatAnchor.getWorldPosition(new T.Vector3());
      return { min: b.min.toArray().map((x) => +x.toFixed(2)), max: b.max.toArray().map((x) => +x.toFixed(2)), seat: seat.toArray().map((x) => +x.toFixed(2)) };
    });
    console.log('calm pose box', JSON.stringify(box));
  }
  console.log(JSON.stringify(info));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
