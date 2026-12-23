# every line a lane added must be in the build; every line it removed must be gone (counts vs the pre-merge main3)
import os,sys,difflib,collections
R='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/'
B=R+'final/build' if len(sys.argv)<2 else sys.argv[1]
L={'sea':('base','sea/build'),'slim':('base','slim/build'),'prep':('prep/fix/before','merged/build'),'derby':('now','derbyfix/build'),'ink':('ink/base','ink/build'),'part10':('now','final/main3')}
rd=lambda p:open(p,errors='replace').read().split('\n') if os.path.exists(p) else []
for n,(b,l) in L.items():
    fs=set()
    for d in (R+b,R+l):
        for p,_,ff in os.walk(d):
            for f in ff:
                q=os.path.relpath(os.path.join(p,f),d)
                if q.endswith(('.js','.css','.html')) and 'vendor' not in q: fs.add(q)
    for f in sorted(fs):
        x,y,z=rd(f'{R}{b}/{f}'),rd(f'{R}{l}/{f}'),rd(f'{B}/{f}')
        if x==y: continue
        cx,cy,cz=map(collections.Counter,(x,y,z))
        for t in cy:
            if t.strip() and cy[t]>cx[t] and cz[t]<cy[t] and cz[t]<=cx[t]: print(f'{n} {f} MISSING: {t.strip()[:230]}')
        for t in cx:
            if t.strip() and cx[t]>cy[t] and cz[t]>cy[t] and len(t.strip())>4: print(f'{n} {f} STILL: {t.strip()[:230]}')
