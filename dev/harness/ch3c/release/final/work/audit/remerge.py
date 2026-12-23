# an independent re-merge: main3 + each lane by git merge-file, compared with final/s4
import subprocess,os,shutil
R='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/'
O=R+'final/work/audit/m/out'
shutil.rmtree(O,ignore_errors=True); shutil.copytree(R+'final/main3',O)
L=[('sea','base','sea/build'),('slim','base','slim/build'),('prep','prep/fix/before','merged/build'),('derby','now','derbyfix/build'),('ink','ink/base','ink/build')]
def walk(d):
    s=set()
    for p,_,ff in os.walk(d):
        for f in ff: s.add(os.path.relpath(os.path.join(p,f),d))
    return s
rb=lambda p:open(p,'rb').read() if os.path.exists(p) else None
for n,b,l in L:
    for f in sorted(walk(R+b)|walk(R+l)):
        x,y=rb(f'{R}{b}/{f}'),rb(f'{R}{l}/{f}')
        if x==y: continue
        o=f'{O}/{f}'; z=rb(o)
        if y is None: print(n,'deletes',f); os.path.exists(o) and os.remove(o); continue
        if x is None:
            if z is not None and z!=y: print(n,'ADD/ADD differ',f)
            os.makedirs(os.path.dirname(o),exist_ok=True); open(o,'wb').write(y); print(n,'adds',f); continue
        if z is None: print(n,'changes a file not in main3',f); continue
        if z==y: continue
        if z==x: open(o,'wb').write(y); continue
        r=subprocess.run(['git','merge-file','--diff3','-L','ours','-L','base','-L',n,o,f'{R}{b}/{f}',f'{R}{l}/{f}'])
        if r.returncode: print(n,'CONFLICTS',r.returncode,f)
