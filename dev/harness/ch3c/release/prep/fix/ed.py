# ed.py: exact replacements, each must occur exactly once (or n times). Usage: from ed import R
import sys,os
B='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/merged/build/'
def R(f,old,new,n=1):
    p=B+f; s=open(p,encoding='utf8',newline='').read(); c=s.count(old)
    if c!=n: print('!! %s: %d of %r'%(f,c,old[:90])); sys.exit(1)
    open(p,'w',encoding='utf8',newline='').write(s.replace(old,new)); print('ok',f,old[:50].replace('\n','|'))
