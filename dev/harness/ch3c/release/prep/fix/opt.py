import json,math,random
D=json.load(open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/fix/rosa.json')); R=D['rows']
def cell(x,z): return R[min(124,max(0,round((z-10)*2)))][min(132,max(0,round((x+30)*2)))]
def fl(x,z): return cell(x,z)[0]
def top(x,z): return max(cell(x+a,z+b)[1] for a in(-.6,0,.6) for b in(-.6,0,.6))
def curve(P,m=40):
    n=len(P);out=[]
    for i in range(n):
        a,b,c,d=P[i-1],P[i],P[(i+1)%n],P[(i+2)%n]
        for k in range(m):
            t=k/m;q=[]
            for j in(0,1):
                v0=(c[j]-a[j])*.5;v1=(d[j]-b[j])*.5
                q.append((2*b[j]-2*c[j]+v0+v1)*t**3+(-3*b[j]+3*c[j]-2*v0-v1)*t*t+v0*t+b[j])
            out.append(q)
    return out
def seat(d,off,lo): return -min(2.6,max(lo,d-off))
def ev(P,off,lo):
    C=curve(P,24); return sorted((seat(-fl(x,z),off,lo)-1.4-top(x,z),round(x,1),round(z,1),fl(x,z)) for x,z in C)
P0=[[-20,40],[-12,58],[8,61],[24,47],[26.5,34],[22,20],[9,21.5],[-10,24]]
print(ev(P0,1.5,1.6)[:3])
random.seed(3)
best=P0;s=ev(P0,1.7,1.6)[0][0]-0
def sc(P):
    e=ev(P,1.7,1.6); return sum(x[0] for x in e[:10])/10-0.003*sum(math.hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(P,P0))
s=sc(best)
for it in range(9000):
    Q=[p[:] for p in best]; i=random.choice([0,1,2,3,4,5,7]); Q[i][0]+=random.gauss(0,1.8);Q[i][1]+=random.gauss(0,1.8); Q[i]=[round(v*2)/2 for v in Q[i]]
    t=sc(Q)
    if t>s: s=t;best=Q
print(s,best,ev(best,1.7,1.6)[:6])
