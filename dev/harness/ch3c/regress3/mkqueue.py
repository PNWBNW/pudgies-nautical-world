import re,glob,os,sys
os.chdir('/tmp/claude-0/s/926375762468/scratchpad')
dur={}
for f in glob.glob('ch3c/**/_status.txt',recursive=True)+glob.glob('ch3b/**/_status.txt',recursive=True):
    for l in open(f,errors='replace'):
        m=re.match(r'^\d+ (.*?) \((\d+) ?s\)',l)
        if m: dur[m.group(1).strip()]=max(dur.get(m.group(1).strip(),0),int(m.group(2)))
base="""t4.js --mobile
t9.js --mobile
t16.js --mobile
clue/t.js
vfy/title.js
vfy/unlock.js
e5/vmenu.js
vfy/snorkel.js
maze/bot.js
OUT=ch3c/regress3/out/rime-base-build.json rime/base.js
vfy/perf-reef.js
vfy/perf-rime.js
vfy/rescue.js
vfy/roam.js
STRICT=1 ch2/full.js --mobile
STRICT=1 OUTFIT=scuba ch2/full.js --mobile
ch2/resume.js
ch2merge/replay/replay.js
ch2final/t/chirp.js
adv/tray.js
adv/keys.js
adv/trayvcard.js
keyfix/probe.js
vfyT/probe.js
OUT=ch3c/regress3/out/bfix-probe-build.json bfix/probe.js
OUT=ch3c/regress3/out/crown-build.json hprof/crown.js""".split('\n')
w2=[re.sub(r'^\d+ (.*?) \(\d+s\) :.*$',r'\1',l.rstrip()) for l in open('ch3c/regress/logs/ch3/_status.txt')]
later=[l.strip() for l in open('ch3c/regress/later.txt') if l.strip()]
out=[];seen=set()
def add(x):
    if x not in seen: seen.add(x); out.append(x)
for x in base+w2: add(x)
steps='arrive grapes catch tame rideback care mend derby done'.split()
for x in later:
    if 'part7c/water.js' in x:
        continue
    add(x)
for s in steps:
    add('STEPS=%s ch3c/part7c/water.js'%s); add('STEPS=%s ch3c/part7c/water.js --mobile'%s)
add('ch3c/part10/chapter.js --mobile')
# fix OUT paths for compat
out=[x.replace('ch3c/regress/out/','ch3c/regress3/out/') for x in out]
def est(x):
    if x in dur: return dur[x]
    k=re.sub(r'ch3c/regress3/out/','ch3c/regress/out/',x)
    if k in dur: return dur[k]
    if 'water.js' in x: return 230
    b=x.replace(' --mobile','')
    if b in dur: return dur[b]
    return 120
q=sorted(out,key=lambda x:-est(x))
with open('ch3c/regress3/queue.txt','w') as f:
    for x in q: f.write('%d\t%s\n'%(est(x),x))
print(len(q), sum(est(x) for x in q)/3/60,'min at PAR3')
