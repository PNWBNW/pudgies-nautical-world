import sys,glob,os,numpy as np; from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/shots/'
def L(p): return np.asarray(Image.open(p).convert('RGB')).astype(float)
def lum(a): return a@np.array([.2126,.7152,.0722])
for p in sorted(sum([glob.glob(D+g+'-a.png') for g in sys.argv[1:]],[])):
    n=p[:-6]; a,b,c=L(p),L(n+'-b.png'),L(n+'-c.png'); la,lb,lc=map(lum,(a,b,c)); H,W=la.shape
    cov=(np.abs(c-b).max(2)>6).mean()*100   # blobs, from pixels
    s=(slice(int(.35*H),int(.8*H)),slice(int(.35*W),int(.65*W)))
    print(f"{os.path.basename(n):26s} cover {cov:4.0f}%  bright cloud {lb.mean()/la.mean()*100:4.0f}%  all {lc.mean()/la.mean()*100:4.0f}%  centre {lc[s].mean()/la[s].mean()*100:4.0f}%  black(<12): clean {(la<12).mean()*100:3.0f} all {(lc<12).mean()*100:3.0f}  mean {la.mean():.0f}>{lc.mean():.0f}")
