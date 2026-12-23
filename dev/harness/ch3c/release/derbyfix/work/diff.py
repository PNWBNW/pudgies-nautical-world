import json,sys,math
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
C=a['land']['derby']['course']
def cd(x,z):
    n=len(C);m=1e9
    for i in range(n):
        p=C[i];q=C[(i+1)%n];dx=q['x']-p['x'];dz=q['z']-p['z'];t=max(0,min(1,((x-p['x'])*dx+(z-p['z'])*dz)/(dx*dx+dz*dz)));m=min(m,math.hypot(x-p['x']-dx*t,z-p['z']-dz*t))
    return m
for k in a:
    if k in('fishKeys',):continue
    if a[k]==b[k]: print(k,'same');continue
    if k=='reef':
        for n in a[k]:
            if a[k][n]==b[k].get(n): continue
            A,B=a[k][n],b[k][n]; print('reef',n,len(A),len(B))
            for i,(p,q) in enumerate(zip(A,B)):
                if p!=q: print('   ',i,p[:5],'->',q[:5],'cd %.1f'%cd(q[0],q[2]))
    elif k=='floor':
        d=[(p,q[2]) for p,q in zip(a[k],b[k]) if p!=q]; print('floor changed at',len(d),'x',min(p[0][0] for p in d),max(p[0][0] for p in d),'z',min(p[0][1] for p in d),max(p[0][1] for p in d),'max drop',max(p[0][2]-p[1] for p in d))
    elif k in('land','derby'):
        def w(p,x,y):
            if isinstance(x,dict):
                for j in x: w(p+'.'+j,x[j],y.get(j))
            elif isinstance(x,list):
                for j in range(len(x)): w(p+'.%d'%j,x[j],y[j])
            elif x!=y: print('  ',p,x,'->',y)
        print(k);w('',a[k],b[k])
    elif isinstance(a[k],list) and len(a[k])==len(b[k]):
        print(k,'differs in',sum(p!=q for p,q in zip(a[k],b[k])),'of',len(a[k])); 
        if k not in('fish','wild'):
            for p,q in zip(a[k],b[k]):
                if p!=q: print('   ',p,'->',q)
    else: print(k,'differs',len(a[k]),len(b[k]))
if len(sys.argv)>3:
    print('boulders near'); [print(x[:4],'cd %.1f'%cd(x[0],x[2])) for x in b['boulders'] if cd(x[0],x[2])<13]
    for s in b['land']['snailSpots']: print('snail',s['id'],'cd %.1f'%cd(s['x'],s['z']))
