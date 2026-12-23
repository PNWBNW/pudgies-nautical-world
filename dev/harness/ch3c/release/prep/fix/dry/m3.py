import os,subprocess,sys,shutil
base,lane,main,out=sys.argv[1:5]; shutil.copytree(main,out,dirs_exist_ok=True)
def L(d): return {os.path.relpath(os.path.join(p,f),d) for p,_,fs in os.walk(d) for f in fs}
rd=lambda d,f: open(os.path.join(d,f),'rb').read()
B,N=L(base),L(lane); tot=0
for f in sorted(B|N):
    if f in B and f in N and rd(base,f)==rd(lane,f): continue
    o=os.path.join(out,f)
    if f not in N:
        print('delete',f); os.path.exists(o) and os.remove(o); continue
    if f not in B or not os.path.exists(o):
        print('new',f, 'EXISTS' if os.path.exists(o) else ''); os.makedirs(os.path.dirname(o),exist_ok=True); shutil.copy(os.path.join(lane,f),o); continue
    r=subprocess.run(['git','merge-file','-p','--diff3',o,os.path.join(base,f),os.path.join(lane,f)],capture_output=True)
    print(f, 'clean' if r.returncode==0 else f'CONFLICTS {r.returncode}'); tot+=r.returncode; open(o,'wb').write(r.stdout)
print('conflicts',tot)
