import sys
from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]
rows=[ims[k:k+cols] for k in range(0,len(ims),cols)]; H=sum(max(i.height for i in r)+4 for r in rows)
S=Image.new('RGB',(cols*(w+4),H)); y=0
for r in rows:
  for k,i in enumerate(r): S.paste(i,(k*(w+4),y))
  y+=max(i.height for i in r)+4
S.save(out)
