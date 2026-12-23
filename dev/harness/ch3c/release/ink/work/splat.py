# Draws the ink splats: a body and arms with round ends melted together, traced to a short smooth path. Prints the paths, writes splat.html to look at.
import math, json
def smin(a,b,k):
    h=max(k-abs(a-b),0)/k; return min(a,b)-h*h*k/4
def cap(p,a,b,r1,r2):
    dx,dy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)-(r1+(r2-r1)*t)
# bodies: circles (x,y,r); arms: (angle deg, 0 right, 90 down; reach; neck half width; bulb radius)
# (nothing long points down: the drips run out there)
S=[
 dict(b=[(96,98,54),(100,114,52),(116,96,42)], a=[(-172,88,9,13),(-128,72,16,17),(-88,90,6,11),(-42,78,15,18),(2,92,7,13),(34,76,14,16),(150,84,8,14)]),
 dict(b=[(104,98,54),(96,112,50),(82,98,44)], a=[(-154,88,7,13),(-112,72,17,17),(-66,86,10,15),(-24,94,6,10),(12,76,15,17),(42,86,7,12),(144,80,14,15),(176,90,5,9)]),
 dict(b=[(98,98,55),(106,112,50),(118,94,42)], a=[(-140,84,10,15),(-98,92,6,10),(-74,76,12,14),(-30,88,8,14),(16,80,15,17),(48,82,8,12),(138,82,12,15),(170,90,7,13)]),
]
def field(s):
    def f(x,y):
        d=1e9
        for (cx,cy,r) in s['b']: d=smin(d,math.hypot(x-cx,y-cy)-r,14)
        for (an,L,n,r) in s['a']:
            c,sn=math.cos(math.radians(an)),math.sin(math.radians(an))
            e=(100+c*(L-0),100+sn*(L-0)); d=smin(d,cap((x,y),(100+c*30,100+sn*30),e,n*1.5,n*.8),12); d=smin(d,math.hypot(x-e[0],y-e[1])-r,7)
        return d
    return f
def trace(f,step=1.0):
    x,y=100,100
    while f(x,y)<0: x+=.25
    x0,y0=x,y; pts=[]
    for i in range(4000):
        e=.05; gx=(f(x+e,y)-f(x-e,y))/(2*e); gy=(f(x,y+e)-f(x,y-e))/(2*e); g=math.hypot(gx,gy)
        d=f(x,y); x-=gx/g*d; y-=gy/g*d; pts.append((x,y))
        x+=-gy/g*step; y+=gx/g*step
        if i>50 and math.hypot(x-x0,y-y0)<step: break
    return pts
def resample(p,n):
    # denser where it bends
    m=len(p); w=[]
    for i in range(m):
        a,b,c=p[i-4],p[i],p[(i+4)%m]
        t=abs((math.atan2(c[1]-b[1],c[0]-b[0])-math.atan2(b[1]-a[1],b[0]-a[0])+math.pi)%(2*math.pi)-math.pi)
        w.append(.16+t)
    w=[sum(w[(i+j)%m] for j in range(-6,7)) for i in range(m)]
    T=sum(w); out=[]; acc=0; k=0
    for i in range(m):
        while k<n and acc>=k*T/n: out.append(p[i]); k+=1
        acc+=w[i]
    return out
def path(q):
    n=len(q); F=lambda v:('%d'%round(v))
    t=[((q[(i+1)%n][0]-q[i-1][0]),(q[(i+1)%n][1]-q[i-1][1])) for i in range(n)]
    def h(i,sg):  # handle length follows the neighbour's distance
        j=(i+sg)%n; L=math.dist(q[i],q[j])/3; g=math.hypot(*t[i]); return (q[i][0]+sg*t[i][0]/g*L*1.06,q[i][1]+sg*t[i][1]/g*L*1.06)
    a,b=h(0,1),h(1,-1); s='M%s %sC%s %s %s %s %s %s'%tuple(map(F,(*q[0],*a,*b,*q[1])))
    s+='S'+' '.join('%s %s %s %s'%tuple(map(F,(*h(i%n,-1),*q[i%n]))) for i in range(2,n+1))
    return s+'Z'
out=[]
for s in S:
    p=trace(field(s)); A=abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/2
    d=path(resample(p,42)); out.append(d); xs=[a[0] for a in p]; ys=[a[1] for a in p]
    print(len(p),'area/box',round(A/4e4,3),'box',[round(v) for v in (min(xs),max(xs),min(ys),max(ys))],len(d))
json.dump(out,open('splat.json','w'))
print('\n'.join(out))
