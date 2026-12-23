import sys
B='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/build/'
def ed(f, pairs, base=B):
    p=base+f; s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',f,n,a[:90]); sys.exit(1)
        s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s); print('ok',f,len(pairs))
