# contact sheets: sheet.py out.png cols width file...
import sys
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
ims = [(f, Image.open(f).convert('RGB')) for f in fs]
ims = [(f, i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)) for f, i in ims]
rows = [ims[i:i+cols] for i in range(0, len(ims), cols)]
H = sum(max(i.height for _, i in r) + 16 for r in rows); o = Image.new('RGB', (cols * (w + 4), H), '#222'); d = ImageDraw.Draw(o); y = 0
for r in rows:
    for k, (f, i) in enumerate(r): o.paste(i, (k * (w + 4), y + 14)); d.text((k * (w + 4) + 3, y + 1), f.split('/')[-1], fill='white')
    y += max(i.height for _, i in r) + 16
o.save(out)
