import sys
from PIL import Image, ImageDraw
out,w,cols,*f=sys.argv[1:]; w=int(w); cols=int(cols); ims=[]
for p in f:
    i=Image.open(p).convert('RGB'); i=i.resize((w,i.height*w//i.width)); ImageDraw.Draw(i).text((4,i.height-14),p.split('/')[-1],fill=(200,0,0)); ims.append(i)
h=max(i.height for i in ims); r=-(-len(ims)//cols); s=Image.new('RGB',(w*cols+4*cols,(h+4)*r),'white')
for k,i in enumerate(ims): s.paste(i,((k%cols)*(w+4),(k//cols)*(h+4)))
s.save(out,quality=88)
