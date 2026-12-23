import sys
from PIL import Image
out,cols,*fs=sys.argv[1:]; cols=int(cols); D='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/shots/'
ims=[Image.open(D+f+'.png').convert('RGB') for f in fs]; W=max(i.width for i in ims); H=max(i.height for i in ims); r=-(-len(ims)//cols)
s=Image.new('RGB',(W*cols,H*r))
for i,m in enumerate(ims): s.paste(m,((i%cols)*W,(i//cols)*H))
if s.width>1700: s=s.resize((1700,int(s.height*1700/s.width)))
s.save(D+out+'.png')
