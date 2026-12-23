import sys; from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); im=[Image.open(p).convert('RGB') for p in sys.argv[4:]]
im=[i.resize((w,int(i.height*w/i.width))) for i in im]; h=max(i.height for i in im); r=-(-len(im)//cols)
s=Image.new('RGB',(cols*w,r*h))
for n,i in enumerate(im): s.paste(i,(n%cols*w,n//cols*h))
s.save(out)
