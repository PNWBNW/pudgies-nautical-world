import sys
from PIL import Image
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert('RGB') for f in files]
w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (cols * (w + 4), rows * (h + 4)), (255, 0, 0))
for i, im in enumerate(ims): s.paste(im, ((i % cols) * (w + 4), (i // cols) * (h + 4)))
s.save(out)
