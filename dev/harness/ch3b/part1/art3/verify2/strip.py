import sys,glob
from PIL import Image, ImageDraw
pat,out,step,n,cols,scale=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),float(sys.argv[6])
fs=sorted(glob.glob(pat))[::step][:n]
ims=[]
for f in fs:
    im=Image.open(f).convert('RGB'); im=im.resize((int(im.width*scale),int(im.height*scale)),Image.LANCZOS)
    d=ImageDraw.Draw(im); lab=f.split('-')[-2]; d.rectangle([0,0,50,12],fill='black'); d.text((2,0),lab,fill='yellow'); ims.append(im)
w,h=ims[0].size; rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(cols*w+(cols-1)*4,rows*h+(rows-1)*4),'#f0f')
for i,im in enumerate(ims): S.paste(im,((i%cols)*(w+4),(i//cols)*(h+4)))
S.save(out); print(out,S.size)
