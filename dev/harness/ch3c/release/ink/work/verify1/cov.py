import os,numpy as np; from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/shots/cv-'; L=lambda p:np.asarray(Image.open(D+p+'.png').convert('RGB')).astype(int)
for s in('laptop','land','up'):
    p=L(s+'-p'); m=np.abs(p-L(s+'-n')).max(2)>12
    H,W=m.shape; ys,xs=np.where(m); print(s,'diver px',m.sum(),'box',round(xs.min()/W,2),round(ys.min()/H,2),round(xs.max()/W,2),round(ys.max()/H,2))
    for n in range(4):
        r=[];o=0
        for k in('1','0.95','0.93','0.91','0.8','0.65','0.5'):
            i=np.abs(L(f'{s}-{n}-{k}')-p).max(2)>6; r.append(round(i.mean()*100)); o=max(o,(i&m).sum()/m.sum()*100)
        print('  ',n,r,'over diver %.1f%%'%o)
