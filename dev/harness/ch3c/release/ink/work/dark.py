# how dark the sea alone gets, against the same view with no ink: mean brightness kept, and how much of the frame is near black
import sys,glob,os,numpy as np; from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/shots/'
def L(f): a=np.asarray(Image.open(f).convert('RGB')).astype(float)/255; return a@[.2126,.7152,.0722]
for tag in sys.argv[1:]:
    n=L(D+tag+'-none-sea.png'); out=[f'none {n.mean():.3f} (nearly black {(n<.06).mean()*100:.0f}%)']
    for f in sorted(glob.glob(D+tag+'-[0-9]*-sea.png')):
        a=L(f); out.append(f"{f.split('-')[-2]}s keeps {a.mean()/n.mean()*100:.0f}% (nearly black {(a<.06).mean()*100:.0f}%)")
    print(tag,'|',' | '.join(out))
