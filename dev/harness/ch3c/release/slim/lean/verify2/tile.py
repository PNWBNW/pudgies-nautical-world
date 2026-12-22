# tile.py: first egg left, C right, in-game sheets
import sys
from PIL import Image
D='shots/game/'
sets={'g1':['reef-swim','reef-turn','reef-near','rime-swim','rime-near','rime-back'],'g2':['wv-near','ride-chase','ride-tq','ride-side','wv-hattie','wv-dusty'],'g3':['wv-hollis','wv-pip','wv-tumble','wv-sunny','wv-rosa','wv-abe']}
for s,l in sets.items():
    for m in ['','-m']:
        t=[]
        for n in l:
            try: t.append([Image.open(f'{D}{n}{m}-{w}.png').convert('RGB') for w in('base','now')])
            except FileNotFoundError: pass
        w=480; h=int(t[0][0].height*w/t[0][0].width)
        cols=2; rows=(len(t)+1)//2
        o=Image.new('RGB',(cols*(2*w+12),rows*(h+8)),'white')
        for i,(a,b) in enumerate(t):
            x=(i%2)*(2*w+12); y=(i//2)*(h+8)
            o.paste(a.resize((w,h)),(x,y)); o.paste(b.resize((w,h)),(x+w+2,y))
        o.save(f'shots/{s}{m}.jpg',quality=88); print(s,m,o.size)
