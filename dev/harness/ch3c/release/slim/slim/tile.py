import os,sys
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shots'); R=os.path.join(D,'raw')
V=['front','tq','side','back']
def tile(name,rows):
    ims=[[Image.open(os.path.join(R,n+'.png')).convert('RGB') for n in r] for r in rows]
    w=max(i.width for r in ims for i in r); h=max(i.height for r in ims for i in r); o=Image.new('RGB',(w*max(map(len,ims)),h*len(ims)),(255,255,255))
    for y,r in enumerate(ims):
        for x,i in enumerate(r): o.paste(i,(x*w,y*h))
    o.save(os.path.join(D,name+'.jpg'),quality=88)
tile('stand',[[f'stand-{o}-{v}' for v in V] for o in ('none','snorkel','scuba')])
tile('stand-hat',[[f'stand-{o}-hat-{v}' for v in V] for o in ('none','snorkel','scuba')])
tile('swim-dash',[[f'{p}-{o}-{v}' for v in V] for p in('swim','dash') for o in ('snorkel','scuba')])
tile('ride',[[f'ride-{o}-{v}' for v in V] for o in ('snorkel','scuba')])
F=['hattie','dusty','hollis','pip','tumble','sunny','rosa','abe','barnaby','jinx']
tile('folk-1',[[f'folk-{i}-{v}' for v in V] for i in F[:5]]); tile('folk-2',[[f'folk-{i}-{v}' for v in V] for i in F[5:]])
tile('folk-swim',[[f'folkswim-{i}-{v}' for v in V] for i in('dusty','barnaby','jinx')])
tile('face',[['face-none','face-snorkel'],['face-scuba','hat-top']])
