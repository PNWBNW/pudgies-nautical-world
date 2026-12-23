import sys
from PIL import Image
o,w=sys.argv[1],int(sys.argv[2]); fs=sys.argv[3:]; ims=[Image.open(f).convert('RGB') for f in fs]; W=560
ims=[i.resize((W,int(i.height*W/i.width))) for i in ims]; H=max(i.height for i in ims); n=(len(ims)+w-1)//w
s=Image.new('RGB',(W*w,H*n))
for k,i in enumerate(ims): s.paste(i,(k%w*W,k//w*H))
s.save(o)
