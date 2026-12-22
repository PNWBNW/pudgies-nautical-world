import os,sys
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shots','game')
m='-m' if '--mobile' in sys.argv else ''
S={'reef':['reef-chase','reef-front','reef-top'],'rime':['rime-chase','rime-front','rime-back'],'folk':['wv-hattie','wv-dusty','wv-pip'],'meet':['wv-meet-hattie','wv-meet-dusty','wv-mend'],'ride':['wv-ride','wv-ride-side','wv-ride-front']}
for k,names in S.items():
    ims=[[Image.open(os.path.join(D,f'{n}{m}-{w}.png')).convert('RGB') for w in('base','now')] for n in names]
    W,H=ims[0][0].size; o=Image.new('RGB',(W*2,H*len(ims)))
    for y,r in enumerate(ims):
        for x,i in enumerate(r): o.paste(i,(x*W,y*H))
    o.save(os.path.join(D,f'sheet-{k}{m}.jpg'),quality=86)
