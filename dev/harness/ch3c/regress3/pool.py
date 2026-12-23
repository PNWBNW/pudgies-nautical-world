# pool runner: python3 -I pool.py <queue> <tag> [budget=565] [par=3] [factor=1.15] [game_root]
import subprocess,sys,os,time,re
os.chdir('/tmp/claude-0/s/926375762468/scratchpad')
q,tag=sys.argv[1],sys.argv[2]
budget=float(sys.argv[3]) if len(sys.argv)>3 else 565
par=int(sys.argv[4]) if len(sys.argv)>4 else 3
fac=float(sys.argv[5]) if len(sys.argv)>5 else 1.15
root=sys.argv[6] if len(sys.argv)>6 else '/home/user/ch3-build'
logs='ch3c/regress3/logs/'+tag; os.makedirs(logs,exist_ok=True)
st=logs+'/_status.txt'
done=set()
if os.path.exists(st):
    for l in open(st):
        m=re.match(r'^-?\d+ (.*?) \(\d+s\)',l)
        if m and not l.startswith('124 '): done.add(m.group(1))
items=[]
for l in open(q):
    l=l.rstrip('\n')
    if not l: continue
    e,x=l.split('\t',1); items.append((int(e),x))
todo=[it for it in items if it[1] not in done]
t0=time.time(); run=[]
def name(x): return re.sub(r'[ /=]','_',x)
def launch(e,x):
    toks=x.split(); env=dict(os.environ); env['GAME_ROOT']=root; args=[]
    for t in toks:
        if not args and '=' in t: k,v=t.split('=',1); env[k]=v
        else: args.append(t)
    runner='hprof/run.js' if args[0].startswith('hprof/') else 'harness.js'
    lim=max(30,int(budget+5-(time.time()-t0)))
    f=open(logs+'/'+name(x)+'.log','w')
    p=subprocess.Popen(['timeout',str(lim),'node',runner]+args,env=env,stdout=f,stderr=subprocess.STDOUT)
    run.append((p,x,time.time(),f))
def finish(p,x,ts,f,rc):
    f.close(); fn=logs+'/'+name(x)+'.log'
    txt=[l for l in open(fn,errors='replace') if 'GL Driver' not in l]
    open(fn,'w').writelines(txt)
    res=[l.strip() for l in txt if re.search(r'^RESULT|^V3RESULT|ALL PASS|passed|PASS|FAIL|SCENARIO FAILED',l)]
    errs=sum(1 for l in txt if 'PAGEERROR' in l)
    s='%d %s (%ds) : %d pageerr | %s'%(rc,x,time.time()-ts,errs,(res[-1] if res else '')[:300])
    open(st,'a').write(s+'\n'); print(s,flush=True)
while True:
    el=time.time()-t0
    while len(run)<par:
        cand=None
        for it in todo:
            if el+it[0]*fac+10<budget: cand=it; break
        if not cand: break
        todo.remove(cand); launch(*cand)
    if not run: break
    pid,stt=os.wait()
    for r in run[:]:
        if r[0].pid==pid: run.remove(r); r[0].returncode=os.waitstatus_to_exitcode(stt); finish(*r,r[0].returncode)
print('LEFT',len(todo),'elapsed',int(time.time()-t0))
