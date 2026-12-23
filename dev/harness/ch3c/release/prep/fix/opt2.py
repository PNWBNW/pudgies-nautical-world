import json,math,random
exec(open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/fix/opt.py').read().split("P0=")[0])
KX,KZ=map(float,__import__('sys').argv[1:3])
folk=[(KX-3.6,KZ-14.7),(KX-1.2,KZ-15.9),(KX+.6,KZ-11.5),(KX-2.2,KZ-12.1),(KX-3.9,KZ-11.1),(KX-1,KZ-22.5),(KX-3.6,KZ-23.4),(KX-5.6,KZ-22),(KX-5.4,KZ-26.3),(KX-1.6,KZ-27.1)]
O=[[-20,40],[-12,58],[8,61],[24,47],[26.5,34],[22,20],[9,21.5],[-10,24]]
N=[[-21,41],[-10.5,61],[8.5,59],[23,48.5],[26.5,31],[22,20.5],[9,21.5],[-12,25]]
def st(P,off,lo):
    C=curve(P,24); e=ev(P,off,lo); d=[round(min(math.hypot(x-a,z-b) for x,z in C),1) for a,b in folk]
    return [round(e[i][0],2) for i in (0,2,6,12)],e[:3],d
for P in(O,N): print(st(P,1.5,1.6)); print(st(P,1.8,1.6)); print(st(P,1.9,1.45))
random.seed(5)
def sc(P):
    e=ev(P,1.9,1.45); C=curve(P,16); pen=sum(max(0,2.3-min(math.hypot(x-a,z-b) for x,z in C)) for a,b in folk)
    return min(e[0][0],.4)*2+sum(min(x[0],.4) for x in e[:10])/10-pen-0.002*sum(math.hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(P,O))
best=[p[:] for p in N]; s=sc(best)
for it in range(7000):
    Q=[p[:] for p in best]; i=random.randrange(8); Q[i][0]+=random.gauss(0,2);Q[i][1]+=random.gauss(0,2); Q[i]=[round(v*2)/2 for v in Q[i]]
    t=sc(Q)
    if t>s: s=t;best=Q
print(best); print(st(best,1.9,1.45)); print(st(best,1.9,1.6))
