import re,glob
S='/tmp/claude-0/s/926375762468/scratchpad/ch3c/regress3/logs/'
r={}
for t in ('build','rerun','solo','stale'):
    try: ls=open(S+t+'/_status.txt').read().splitlines()
    except: continue
    for l in ls:
        m=re.match(r'^(-?\d+) (.*?) \((\d+)s\) : (.*)$',l)
        if m: r.setdefault(m[2],[]).append((t,int(m[1]),int(m[3]),m[4]))
if __name__=='__main__':
    tot=0
    for k in sorted(r):
        d=min(x[2] for x in r[k]); tot+=d
        print(d,'|',k,'|',' / '.join('%s:%d'%(x[0],x[1]) for x in r[k]),'|',r[k][-1][3][-70:])
    print(len(r),tot)
