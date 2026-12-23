# sheet.py out cols width files... : pictures side by side
import sys; from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); I=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
I=[i.resize((w,round(i.height*w/i.width))) for i in I]; H=max(i.height for i in I); R=-(-len(I)//c)
S=Image.new('RGB',(c*(w+8)-8,R*(H+8)-8),'white')
for n,i in enumerate(I): S.paste(i,(n%c*(w+8),n//c*(H+8)))
S.save(o)
