from PIL import Image,ImageDraw,ImageFont
import os; D=os.path.dirname(os.path.abspath(__file__))+'/shots/'
F=ImageFont.load_default(30); W,H=960,600; R=[('squib','Reef: Mimic Squib'),('jetter','Reef, deep: Midnight Jetter'),('shiver','Rime Coast: Shiver Squid'),('wvsquid','Waterville: Sunset Squid')]
S=Image.new('RGB',(W*2+20,60+(H+54)*4),'#fff'); d=ImageDraw.Draw(S)
d.text((W/2,30),'BEFORE, as the ink hits',fill='#222',font=F,anchor='mm'); d.text((W*1.5+20,30),'AFTER, the same moment',fill='#222',font=F,anchor='mm')
for i,(k,n) in enumerate(R):
    y=60+i*(H+54); d.text((8,y+22),n,fill='#444',font=F,anchor='lm')
    for j,v in enumerate(('base','build')): S.paste(Image.open(f'{D}{v}-{k}1-0.3.png').convert('RGB').resize((W,H),Image.LANCZOS),(j*(W+20),y+44))
S.save(D+'before-after.png')
