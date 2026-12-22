// An older chapter's scenario, run on this copy with its pictures sent here instead of its own folder:
// OLD=ch3c/part4/talk.js bash run.sh ch3c/release/slim/lean/verify2/old.js [--mobile]   (BASE=1 for the base)
const path = require('path'), fs = require('fs');
module.exports = async (page, h) => {
  const file = path.resolve('/tmp/claude-0/s/926375762468/scratchpad', process.env.OLD), dir = __dirname + '/shots/old/' + process.env.OLD.replace(/\W+/g, '-') + '/';
  const patch = (o) => { const s = o.screenshot.bind(o); o.screenshot = (a = {}) => s(a.path ? { ...a, path: (fs.mkdirSync(dir, { recursive: true }), dir + path.basename(a.path)) } : a); };
  patch(page); h.context.on('page', patch);
  await require(file)(page, h);
};
