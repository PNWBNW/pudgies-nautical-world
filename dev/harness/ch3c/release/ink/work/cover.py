import glob,numpy as np,os; from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/shots/cov/'
BOX={'laptop':(.405,.62,.585,.98),'land':(.41,.62,.59,.98),'up':(.32,.61,.67,.82)}   # where the diver is
for s in BOX:
    for n in range(4):
        r=[]; m=0
        for k in ('0.94','0.92','0.8','0.6','0.5','0.3'):
            fs=[f for f in glob.glob(D+f'{s}-{n}-{k}.png')]
            a=np.asarray(Image.open(fs[0]).convert('RGB')).astype(int); ink=~((a[...,1]>200)&(a[...,0]<60)&(a[...,2]<60)); H,W=ink.shape
            x0,y0,x1,y1=BOX[s]; b=ink[int(y0*H):int(y1*H),int(x0*W):int(x1*W)].mean(); m=max(m,b); r.append(f'{ink.mean()*100:.0f}')
        print(s,n,'cover % at k .94 .92 .8 .6 .5 .3:',*r,' diver box most',f'{m*100:.0f}%')
