# one at a time: python3 -I run.py <queue> [budget] ; queue lines: id|scenario|flags|env|est|root(opt). Resumable. id with an ok/any result is skipped unless line starts with '!'
import subprocess,sys,os,time,re
S='/tmp/claude-0/s/926375762468/scratchpad/'; os.chdir(S)
A=S+'ch3c/release/final/work/audit/regress/'; F=S+'ch3c/release/final/'
q=sys.argv[1]; budget=float(sys.argv[2]) if len(sys.argv)>2 else 565
st=A+'status.txt'; done=set()
if os.path.exists(st):
    for l in open(st):
        p=l.split('|')
        if p[0].strip()!='124': done.add(p[1].strip())
t0=time.time(); left=0
for l in open(A+q):
    l=l.strip()
    if not l or l[0]=='#': continue
    p=(l.split('|')+['']*6)[:6]; id,sc,fl,env,est,root=[x.strip() for x in p]
    if id in done: continue
    el=time.time()-t0
    if el+float(est or 60)*1.25+12>budget: left+=1; continue
    e=dict(os.environ,TAG='aud'); e['GAME_ROOT']=root or F+'build'
    for t in env.split():
        k,v=t.split('=',1); e[k]=v
    lim=int(budget-(time.time()-t0)); f=open(A+'logs/'+id+'.log','w'); ts=time.time()
    runner='hprof/run.js' if sc.startswith('hprof/') else 'harness.js'
    rc=subprocess.call(['timeout',str(lim),'node',runner,sc.replace('suite/',F+'work/suite/',1) if sc.startswith('suite/') else sc]+fl.split(),env=e,stdout=f,stderr=subprocess.STDOUT); f.close()
    tx=[x for x in open(A+'logs/'+id+'.log',errors='replace') if 'GL Driver' not in x]; open(A+'logs/'+id+'.log','w').writelines(tx)
    res=[x.strip() for x in tx if re.search(r'RESULT|ALL PASS|passed|errors|TOTAL|SCENARIO FAILED',x)]
    bad=[x.strip() for x in tx if re.search(r'^\s*(FAIL|not ok|✗)|SCENARIO FAILED|PAGEERROR|CONSOLE error',x)]
    s='%d|%s|%ds|bad %d|%s'%(rc,id,time.time()-ts,len(bad),(res[-1] if res else '')[:160]); open(st,'a').write(s+'\n'); print(s,flush=True)
    for b in bad[:5]: print('     ',b[:260],flush=True)
print('LEFT',left,'elapsed',int(time.time()-t0))
