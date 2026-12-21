import sys
from PIL import Image
tag=sys.argv[1]; D='/tmp/claude-0/s/926375762468/scratchpad/ch3b/part1/art3/shots/'
for k in range(4):
    ims=[Image.open(D+'%s-p%02d.png'%(tag,k*4+i+1)).convert('RGB') for i in range(4)]
    w,h=ims[0].size; s=Image.new('RGB',(w*2+4,h*2+4),(255,0,255))
    for i,im in enumerate(ims): s.paste(im,((i%2)*(w+4),(i//2)*(h+4)))
    s.save(D+'%s-sheet%d.png'%(tag,k+1))
