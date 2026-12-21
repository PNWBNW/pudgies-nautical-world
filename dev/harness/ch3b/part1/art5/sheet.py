import sys
from PIL import Image, ImageDraw
out=sys.argv[1]; cols=int(sys.argv[2]); files=sys.argv[3:]
ims=[Image.open(f).convert('RGB') for f in files]
w,h=ims[0].size; rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(cols*w+(cols-1)*6,rows*h+(rows-1)*6),'#f0f')
for i,im in enumerate(ims):
    d=ImageDraw.Draw(im); lab=files[i].split('/')[-1].replace('.png',''); d.rectangle([0,0,8*len(lab)+6,14],fill='black'); d.text((3,1),lab,fill='yellow')
    S.paste(im,((i%cols)*(w+6),(i//cols)*(h+6)))
S.save(out)
