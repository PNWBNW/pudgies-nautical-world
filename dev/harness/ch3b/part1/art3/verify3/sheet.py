import sys
from PIL import Image, ImageDraw
# sheet.py out cols cellw img1 img2 ...
out, cols, cw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); files = sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in files]
ims = [im.resize((cw, round(im.height * cw / im.width)), Image.LANCZOS) for im in ims]
ch = max(im.height for im in ims) + 14; rows = -(-len(ims) // cols)
S = Image.new('RGB', (cols * cw, rows * ch), (20, 20, 20)); d = ImageDraw.Draw(S)
for i, (im, f) in enumerate(zip(ims, files)):
    x, y = (i % cols) * cw, (i // cols) * ch; S.paste(im, (x, y + 14)); d.text((x + 3, y + 1), f.split('/')[-1], fill=(255, 255, 0))
S.save(out)
