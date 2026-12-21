from PIL import Image
S0='/tmp/claude-0/s/926375762468/scratchpad/stillsart/pudgy2/'
def comp(n,cuts,dx,box,z=2):
    b=Image.open('out/p%s.webp'%n).convert('RGBA')
    for name,(x,y) in cuts:
        c=Image.open('out/%s.webp'%name).convert('RGBA'); b.alpha_composite(c,(x+dx,y))
    o=Image.open(S0+'p%s.jpg'%n).convert('RGB').crop(box); r=b.convert('RGB').crop(box)
    w,h=o.size; S=Image.new('RGB',(w*z*2+6,h*z),'#f0f'); S.paste(o.resize((w*z,h*z),Image.LANCZOS),(0,0)); S.paste(r.resize((w*z,h*z),Image.LANCZOS),(w*z+6,0)); return S
a=comp('01',[('p01-you',(700,104))],-9,(880,250,1180,720)); b=comp('02',[('p02-brine',(286,159))],-7,(520,250,820,720)); c=comp('11',[('p11-you',(706,104)),('p11-tom',(287,84))],-6,(560,200,860,700))
S=Image.new('RGB',(a.width+b.width+c.width+12,1000),'#f0f'); S.paste(a,(0,0)); S.paste(b,(a.width+6,0)); S.paste(c,(a.width+b.width+12,0)); S=S.resize((S.width*2//3,S.height*2//3),Image.LANCZOS); S.save('chk/s-all.png')
