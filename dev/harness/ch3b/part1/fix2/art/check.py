# outline every cut-out's polygon on its picture, to check the masks by eye
import re, sys
from PIL import Image, ImageDraw
sys.argv=['x']; src=open('build.py').read()
SRC='/tmp/claude-0/s/926375762468/scratchpad/stillsart/'
blocks=re.split(r"\n    # (\d\d) ", src)
tiles=[]
for i in range(1,len(blocks),2):
    n=blocks[i]; body=blocks[i+1]
    im=Image.open(SRC+'p%s.jpg'%n).convert('RGB'); d=ImageDraw.Draw(im)
    for m in re.finditer(r"(\w+) = (\[\(.*?\)\])\n", body):
        try: pts=eval(m.group(2))
        except Exception: continue
        d.line(pts+[pts[0]], fill=(255,0,0), width=3)
    tiles.append(im.resize((688, round(688*im.height/im.width))))
W=688; sheet=Image.new('RGB',(W*2+5,(390)*((len(tiles)+1)//2)),(0,0,0))
for k,t in enumerate(tiles): sheet.paste(t,((k%2)*(W+5),(k//2)*390))
sheet.save('polys.png'); print(len(tiles))
