import sys
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
ims = []
for f in fs:
    i = Image.open(f).convert('RGB'); h = int(i.height * w / i.width); i = i.resize((w, h), Image.LANCZOS); ImageDraw.Draw(i).text((6, 4), f.split('/')[-1][:-4], fill=(255, 0, 0)); ims.append(i)
H = max(i.height for i in ims); rows = -(-len(ims) // cols); s = Image.new('RGB', (cols * w, rows * H))
for k, i in enumerate(ims): s.paste(i, ((k % cols) * w, (k // cols) * H))
s.save(out, quality=88)
