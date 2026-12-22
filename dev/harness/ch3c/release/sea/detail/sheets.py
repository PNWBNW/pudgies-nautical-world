# before/after sheets of the twelve spots: run in shots/
from PIL import Image, ImageDraw
N='arrival pier under-pier barn-door barn-inside corral1 corral3 saddle-porch saddle-under weed-b flat-a pools'.split()
for m in ('','-m'):
  for h,ns in (('a',N[:6]),('b',N[6:])):
    w=800; rows=[]
    for n in ns:
      r=[]
      for t in ('before','after'):
        i=Image.open(f'{n}-{t}{m}.png').convert('RGB'); i=i.resize((w,int(i.height*w/i.width)),Image.LANCZOS); ImageDraw.Draw(i).text((300,6),f'{n} {t}',fill=(200,0,0)); r.append(i)
      rows.append(r)
    H=rows[0][0].height; o=Image.new('RGB',(w*2+6,(H+6)*len(rows)),'white')
    for y,r in enumerate(rows):
      for x,i in enumerate(r): o.paste(i,(x*(w+6),y*(H+6)))
    o.save(f'sheet-{h}{m}.jpg',quality=86)
