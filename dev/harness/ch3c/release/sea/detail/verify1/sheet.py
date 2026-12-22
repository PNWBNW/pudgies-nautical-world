import sys
from PIL import Image,ImageDraw
out=sys.argv[1];cols=int(sys.argv[2]);W=int(sys.argv[3]);fs=sys.argv[4:]
im=[Image.open(f).convert('RGB') for f in fs];im=[i.resize((W,i.height*W//i.width)) for i in im];H=max(i.height for i in im)
s=Image.new('RGB',(cols*W,(H+2)*((len(im)+cols-1)//cols)))
for k,i in enumerate(im):
  s.paste(i,(k%cols*W,k//cols*(H+2)));ImageDraw.Draw(s).text((k%cols*W+6,k//cols*(H+2)+4),fs[k].split('/')[-1][:-4],fill=(200,0,0))
s.save(out,quality=88)
