import sys, glob
from PIL import Image, ImageDraw, ImageFont
SRC='/tmp/claude-0/s/926375762468/scratchpad/stillsart/pudgy2/'
F=ImageFont.truetype([f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'DejaVuSans-Bold' in f][0],15)
for n in sys.argv[1:]:
    im=Image.open(SRC+'p%s.jpg'%n).convert('RGB'); d=ImageDraw.Draw(im)
    for x in range(0,im.width,50):
        d.line([(x,0),(x,im.height)],fill=(255,0,0) if x%100==0 else (255,255,0),width=1)
    for y in range(0,im.height,50):
        d.line([(0,y),(im.width,y)],fill=(255,0,0) if y%100==0 else (255,255,0),width=1)
    for x in range(0,im.width,100):
        for y in (0,400):
            d.text((x+2,y+2),str(x),fill=(255,255,255),font=F,stroke_width=2,stroke_fill=(200,0,0))
    for y in range(100,im.height,100):
        for x in (0,700):
            d.text((x+2,y+2),str(y),fill=(255,255,255),font=F,stroke_width=2,stroke_fill=(0,0,200))
    im.save('grid/g%s.png'%n)
    print(n, im.size)
