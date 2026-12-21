import sys
from PIL import Image, ImageDraw
SRC='/tmp/claude-0/s/926375762468/scratchpad/stillsart/'
for n in sys.argv[1:]:
    im=Image.open(SRC+'p%s.jpg'%n).convert('RGB'); d=ImageDraw.Draw(im)
    for x in range(0,im.width,50):
        d.line([(x,0),(x,im.height)],fill=(255,0,0) if x%200==0 else (255,255,0),width=1)
        if x%100==0: d.text((x+2,2),str(x),fill=(255,0,0))
    for y in range(0,im.height,50):
        d.line([(0,y),(im.width,y)],fill=(255,0,0) if y%200==0 else (255,255,0),width=1)
        if y%100==0: d.text((2,y+2),str(y),fill=(255,0,0))
    im.save('grid/g%s.png'%n)
