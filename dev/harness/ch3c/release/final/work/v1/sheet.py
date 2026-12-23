import sys; from PIL import Image, ImageDraw
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sys.argv[4:]
ims=[]
for f in fs:
    i=Image.open(f).convert('RGB'); i=i.resize((w,int(i.height*w/i.width))); ImageDraw.Draw(i).text((4,i.height-14),f.split('/')[-1],fill='red'); ims.append(i)
h=max(i.height for i in ims); rows=-(-len(ims)//cols)
s=Image.new('RGB',(cols*w,rows*h))
for k,i in enumerate(ims): s.paste(i,((k%cols)*w,(k//cols)*h))
s.save(out,quality=85)
