import sys
from PIL import Image,ImageDraw
out,h,cols,*fs=sys.argv[1:]; h=int(h); cols=int(cols); D='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/'
ims=[]
for f in fs:
    im=Image.open(D+f+'.png').convert('RGB'); im=im.resize((int(im.width*h/im.height),h)); ImageDraw.Draw(im).text((4,4),f,fill=(255,60,60)); ims.append(im)
rows=[ims[i:i+cols] for i in range(0,len(ims),cols)]; W=max(sum(i.width+6 for i in r) for r in rows)
sh=Image.new('RGB',(W,(h+6)*len(rows)),(30,30,30)); y=0
for r in rows:
    x=0
    for i in r: sh.paste(i,(x,y)); x+=i.width+6
    y+=h+6
sh.save(D+out+'.jpg',quality=88); print(sh.size)
