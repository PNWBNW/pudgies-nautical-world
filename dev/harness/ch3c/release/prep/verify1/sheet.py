import sys
from PIL import Image, ImageDraw
out, W, cols, *fs = sys.argv[1:]; W=int(W); cols=int(cols); ims=[]
for f in fs:
    im=Image.open(f).convert('RGB'); im=im.resize((W,int(im.height*W/im.width))); d=ImageDraw.Draw(im); d.rectangle([0,0,len(f.split('/')[-1])*6+6,12],fill='white'); d.text((2,1),f.split('/')[-1],fill='red'); ims.append(im)
rows=[ims[i:i+cols] for i in range(0,len(ims),cols)]; H=sum(max(i.height for i in r)+6 for r in rows)
s=Image.new('RGB',(cols*(W+6),H),'#222'); y=0
for r in rows:
    for k,i in enumerate(r): s.paste(i,(k*(W+6),y))
    y+=max(i.height for i in r)+6
s.save(out,quality=88)
