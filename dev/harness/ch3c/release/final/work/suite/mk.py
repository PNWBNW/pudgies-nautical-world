# makes the mended copies in mended/ from the original tests (which are left as they were). Each change says why.
import os,re
S='/tmp/claude-0/s/926375762468/scratchpad/'; M=S+'ch3c/release/final/work/suite/mended/'; P=S+'ch3c/release/prep/'
def mk(src,out,reps,lib=None):
    s=open(src).read()
    for a,b,n in reps:
        assert s.count(a)==n,(src,s.count(a),a[:70]); s=s.replace(a,b)
    if lib: s=re.sub(r"require\('\./lib\.js'\)","require('%s')"%lib,s)
    s=s.replace("__dirname + `/shots/","'"+M+"shots' + `/").replace("__dirname + '/shots/","'"+M+"shots/")
    s=s.replace("// ","// (a mended copy: suite/README.md says why)  ",1) if s.startswith('// ') else '// (a mended copy: suite/README.md says why)\n'+s
    open(M+out,'w').write(s)
os.makedirs(M+'shots',exist_ok=True)
# chapter 2's players: a real tap already on its way is let land before the made-up one (two presses of one skipped a page)
for f in ('flow.js','full.js','resume.js'): mk(P+'play/ch2/'+f,'ch2/'+f,[])
s=open(P+'play/ch2/lib.js').read(); s=re.sub(r"const OUT = .*","const OUT = '%sshots/ch2-' + (process.env.TAG || 'x') + '/'; require('fs').mkdirSync(OUT, { recursive: true });"%M,s,count=1); s=s.replace("waitForTimeout(2500)","waitForTimeout(2500)"); open(M+'ch2/lib.js','w').write(s)
L6=S+'ch3c/part6/lib.js'
# the gallop is 16 m/s and a pip is back in 3 s (the burst's length is read at the same share of the top speed: 12.5 of 14, 14.3 of 16; js/ride.js TUNE, decided after these tests were written); tired: 90% of 16
mk(S+'ch3c/part6/energy.js','part6/energy.js',[("cruise 9, gallop 14","cruise 9, gallop 16",1),("r.fresh.gallop - 14)","r.fresh.gallop - 16)",1),("(8.1, 12.6)","(8.1, 14.4)",1),("r.tired.gallop - 12.6)","r.tired.gallop - 14.4)",1),
 # a gallop eases back to a cruise gently (EASE 3 m/s2: 2.6 s from 16 to 8.1), so the tired cruise is read once that is over
 ("R.energy = 0.3; ride(2);","R.energy = 0.3; ride(4);",1)],L6)
mk(S+'ch3c/part6/ride-test.js','part6/ride-test.js',[("gallop: 14 m/s, over 12.5","gallop: 16 m/s, over 14.3",1),("R.speed > 12.5","R.speed > 14.3",1),("r.gallop.max - 14)","r.gallop.max - 16)",1),("a pip back in 4 s","a pip back in 3 s",1),("r.gallop.back - 4)","r.gallop.back - 3)",1)],L6)
# the first tame has a card on how to lean, and the bucks wait for it: these measure the bucks, so the card is already read
READ="talked: [...new Set([...(c.ch3.s.talked || []), 'tip-tame'])]"
mk(S+'ch3c/part6/tame-bot.js','part6/tame-bot.js',[("c.ch3.patch({ trust: mode === 'nothing' ? 0.4 : 0 });","c.ch3.patch({ trust: mode === 'nothing' ? 0.4 : 0, %s });"%READ,1)],L6)
mk(S+'ch3c/part6/input-real.js','part6/input-real.js',[("c.ch3.setStep('tame'); p.tame.start(w, {});","c.ch3.patch({ %s }); c.ch3.setStep('tame'); p.tame.start(w, {});"%READ,1),("a gallop (14 m/s","a gallop (16 m/s",1),("res.gallop.max > 13.5","res.gallop.max > 15.5",1),
 # the samples last game seconds, not a slow machine's real ones (where a second of real time was a third of a second of play)
 ("performance.now()","(window.__dive.G.time * 1000)",2)],L6)
mk(P+'play/part6/care-slow.js','part6/care-slow.js',[],L6)
# part 10's ending card pauses play after the win: Keep exploring is pressed, as a player does, and then the last riders come home
s=open(S+'ch3c/part10/full8.js').read().replace("'../part8/lib.js'","'"+S+"ch3c/part8/lib.js'"); open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/.f8.js','w').write(s); # (and the ribbon is on the bridle from the win to the chapter's end, then on corral #1's gate, as the ending card says: both halves are checked)
mk(S+'ch3c/release/final/work/suite/.f8.js','part8/full.js',[
 ("  const pages = await L.readOn(page, 200);","""  const won = await page.evaluate(() => { const D = window.__ch3.parts.derby, B = window.__b; let i = 0; while (!window.__ch3.parts.story.open && i++ < 300) B.tick(); const m = D.ribbonMesh; return { step: window.__ch3.ch3.s.step, title: document.getElementById('story-title').textContent, vis: m.visible, parent: m.parent && m.parent.name, stallion: window.__ch3.parts.ride.h.visible, gate: D.ribbonGate.visible }; });
  check('won: the ribbon on the bridle (on its head, shown), not yet on the gate', won.vis && won.stallion && won.parent === 'head' && !won.gate && won.step === 'derby', JSON.stringify(won));
  const pages = await L.readOn(page, 200);""",1),
 ("return { vis: m.visible, parent: m.parent && m.parent.name, stallion: window.__ch3.parts.ride.h.visible }; });\n","const g = D.ribbonGate, p = new m.position.constructor(); g.updateMatrixWorld(true); p.setFromMatrixPosition(g.matrixWorld); return { vis: m.visible, gate: g.visible && !!g.parent, at: [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)], corral: window.__ch3.C.L.corrals[0] }; });\n",1),
 ("check('the ribbon on the bridle (on its head, shown)', rib.vis && rib.stallion, JSON.stringify(rib));","check('the chapter over: the ribbon on the gate of corral #1, not on the bridle too', !rib.vis && rib.gate, JSON.stringify(rib));",1)]); os.remove(S+'ch3c/release/final/work/suite/.f8.js')
# the ?stills developer entry is gone (cutscene), and the Replay two question's new words ("your treasures stay")
s=open(P+'fix/cutscene2.js').read().replace("'../tests/part3b/lib.js'","'"+P+"tests/part3b/lib.js'"); open(M+'part3b/cutscene.js','w').write(s)
s=open(P+'play/ch2merge/replay/replay-fix.js').read(); s=re.sub(r"const S = .*","const S = '%sshots/' + (process.env.TAG || 'r') + '-';"%M,s,count=1); open(M+'replay/replay.js','w').write(s)
print('ok')
# the derby fix lowered the ride's channel off Marlow's north shore, so the open water's distances grew by that much (merge steps s2: 30344.57, s3: 30352.654); everything else must be as before
os.makedirs(M+'sea',exist_ok=True)
s=open(S+'ch3c/release/sea/detail/clear.js').read(); s=s.replace("require('./lib.js')","require('"+S+"ch3c/release/sea/detail/lib.js')").replace("__dirname + '/logs/solids-before.json'","'"+M+"sea/solids-after-derbyfix.json'"); open(M+'sea/clear.js','w').write(s)
open(M+'sea/solids-after-derbyfix.json','w').write('{"masses":36,"boulders":40,"colliders":40,"dist":30352.654,"shells":70}')
# the same for a finished save loaded again: the ribbon is on the gate, not on the bridle
mk(S+'ch3c/part8/done.js','part8/done.js',[("return { vis: D.ribbonMesh.visible,","return { gate: D.ribbonGate.visible && !!D.ribbonGate.parent, vis: D.ribbonMesh.visible,",1),("check('riding: the ribbon on its head, and no race to start', r.vis && r.parent === 'head' && r.state === 'off'","check('riding: the ribbon on the gate of corral #1, not on its head too, and no race to start', !r.vis && r.gate && r.state === 'off'",1)],S+'ch3c/part8/lib.js')
