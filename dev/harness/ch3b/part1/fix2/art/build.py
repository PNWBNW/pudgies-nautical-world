# Blubber Bay stills: builds the layered panels from the 16 painted pictures.
# Input: the painted pictures (stillsart/pNN.jpg). Output: ch3-build/assets/stills/blubber/*.webp and a CUTS table
# pasted into ch3-build/js/blubberbay.js between the // <cuts> markers.
# Each panel = a back plate (the picture, with the places behind its cut-outs filled from their surroundings so that
# parallax never shows a double) + cut-outs (feathered polygon masks around a character or an object), cropped to
# their own box. Overlays painted here: the Shardbearer's mark (clam.js's shape) on the door and on the key, Brinewick's
# pipe, clean compass faces (the needles are SVG layers in blubberbay.js), the shop sign cut off at the edge.
import json, math, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = '/tmp/claude-0/s/926375762468/scratchpad/stillsart/'
OUT = '/home/user/ch3-build/assets/stills/blubber/'
JS = '/home/user/ch3-build/js/blubberbay.js'
F = float(os.environ.get('F', 0.64))           # output scale (source px -> file px)
QB = int(os.environ.get('QB', 34))   # back plates' quality
QC = int(os.environ.get('QC', 40))   # cut-outs' quality
SS = 4              # supersampling for masks and drawings
INK = (42, 29, 23)

def load(n): return Image.open(SRC + 'p%s.jpg' % n).convert('RGB')

def poly_mask(size, polys, feather=1.2, ellipses=()):
    W, H = size
    m = Image.new('L', (W * SS, H * SS), 0); d = ImageDraw.Draw(m)
    for p in polys: d.polygon([(x * SS, y * SS) for x, y in p], fill=255)
    for (cx, cy, rx, ry) in ellipses: d.ellipse([(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS], fill=255)
    m = m.resize((W, H), Image.LANCZOS)
    return m.filter(ImageFilter.GaussianBlur(feather)) if feather else m

def pushpull(img, hole):
    """fill the pixels where hole (L, 255 = unknown) from the known ones around, smoothly (a push-pull pyramid)"""
    a = np.asarray(img, dtype=np.float64) / 255.0
    w = 1.0 - (np.asarray(hole, dtype=np.float64) / 255.0 > 0.02)
    C = [a * w[..., None]]; Wt = [w]
    while max(C[-1].shape[:2]) > 1:
        c, ww = C[-1], Wt[-1]
        h2, w2 = (c.shape[0] + 1) // 2 * 2, (c.shape[1] + 1) // 2 * 2
        c = np.pad(c, ((0, h2 - c.shape[0]), (0, w2 - c.shape[1]), (0, 0)), mode='edge')
        ww = np.pad(ww, ((0, h2 - ww.shape[0]), (0, w2 - ww.shape[1])), mode='edge')
        C.append((c[0::2, 0::2] + c[1::2, 0::2] + c[0::2, 1::2] + c[1::2, 1::2]))
        Wt.append((ww[0::2, 0::2] + ww[1::2, 0::2] + ww[0::2, 1::2] + ww[1::2, 1::2]))
    est = C[-1] / np.maximum(Wt[-1], 1e-9)[..., None]
    for l in range(len(C) - 2, -1, -1):
        h, wd = C[l].shape[:2]
        up = np.stack([np.asarray(Image.fromarray(est[..., k].astype(np.float32), 'F').resize((wd, h), Image.BILINEAR)) for k in range(3)], -1)
        al = np.clip(Wt[l], 0, 1)[..., None]
        est = (C[l] / np.maximum(Wt[l], 1e-9)[..., None]) * al + up * (1 - al)
    out = Image.fromarray((np.clip(est, 0, 1) * 255).astype(np.uint8), 'RGB')
    return Image.composite(out, img, hole)

def shift_fill(img, hole, dx, dy):
    """fill the hole with the picture's own pixels from (dx, dy) away (wood grain, planks), feathered in"""
    src = img.transform(img.size, Image.AFFINE, (1, 0, dx, 0, 1, dy), resample=Image.BILINEAR)
    return Image.composite(src, img, hole)

def grow(m, px): return m.filter(ImageFilter.MaxFilter(px * 2 + 1)) if px > 0 else m

def overlay(img, box, draw_fn):
    """draw with anti-aliasing: draw_fn(d, X) on a supersampled RGBA canvas over box (x0, y0, x1, y1); X(x, y) maps source px"""
    x0, y0, x1, y1 = box
    cv = Image.new('RGBA', ((x1 - x0) * SS, (y1 - y0) * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(cv)
    X = lambda x, y: ((x - x0) * SS, (y - y0) * SS)
    draw_fn(d, X)
    cv = cv.resize((x1 - x0, y1 - y0), Image.LANCZOS)
    base = img.crop(box).convert('RGBA'); base.alpha_composite(cv)
    img.paste(base.convert('RGB'), box[:2])

# the Shardbearer's mark (js/clam.js SHARD_PTS / drawMark2D): a ring, a jagged shard inside it, three short rays above
SHARD = [(0, 0.27), (0.1, 0.07), (0.055, -0.03), (0.08, -0.25), (-0.05, -0.12), (-0.11, 0.05)]
def draw_mark(d, X, cx, cy, s, col, ink, lw_ink):
    def ring(width, c):
        r = s * 0.92; x, y = X(cx, cy); R = r * SS; wd = width * SS
        d.ellipse([x - R - wd / 2, y - R - wd / 2, x + R + wd / 2, y + R + wd / 2], outline=c, width=int(wd))
    def shard(c, grow_px=0):
        pts = []
        for (px, py) in SHARD:
            vx, vy = px / 0.36 * s, -py / 0.36 * s
            L = math.hypot(vx, vy) or 1
            pts.append(X(cx + vx + vx / L * grow_px, cy + vy + vy / L * grow_px))
        d.polygon(pts, fill=c)
    def rays(width, c):
        for a in (-0.5, 0, 0.5):
            ca, sa = math.cos(a - math.pi / 2), math.sin(a - math.pi / 2)
            p0, p1 = X(cx + ca * s * 1.13, cy + sa * s * 1.13), X(cx + ca * s * 1.4, cy + sa * s * 1.4)
            d.line([p0, p1], fill=c, width=int(width * SS))
            for p in (p0, p1): r = width * SS / 2; d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=c)
    ring(s * 0.17 + 2 * lw_ink, ink); shard(ink, lw_ink); rays(s * 0.13 + 2 * lw_ink, ink)
    ring(s * 0.17, col); shard(col); rays(s * 0.13, col)

def save(img, name, q):
    img.save(OUT + name, 'WEBP', quality=q, method=6, alpha_quality=50)
    return os.path.getsize(OUT + name)

CUTS = {}   # name -> { n: panel source, r: [x, y, w, h] crop in source px }
total = 0
def emit_back(n, img):
    global total
    out = img.resize((round(img.width * F), round(img.height * F)), Image.LANCZOS)
    total += save(out, 'p%s.webp' % n, QB)
    CUTS['p' + n] = {'n': n, 'r': [0, 0, img.width, img.height]}

def emit_cut(n, name, img, mask, opaque=False):
    global total
    bb = mask.point(lambda v: 255 if v > 3 else 0).getbbox()
    x0, y0, x1, y1 = bb; x0 = max(0, x0 - 2); y0 = max(0, y0 - 2); x1 = min(img.width, x1 + 2); y1 = min(img.height, y1 + 2)
    c = img.crop((x0, y0, x1, y1)).convert('RGBA')
    if not opaque: c.putalpha(mask.crop((x0, y0, x1, y1)))
    w, h = max(1, round((x1 - x0) * F)), max(1, round((y1 - y0) * F))
    c = c.resize((w, h), Image.LANCZOS)
    if opaque: c = c.convert('RGB')
    total += save(c, name + '.webp', QC if not opaque else QB)
    CUTS[name] = {'n': n, 'r': [x0, y0, x1 - x0, y1 - y0]}

def cutout(n, img, back, name, polys, ellipses=(), fill='pp', grow_px=5, shift=(0, 0), feather=1.2):
    """cut a feathered polygon out of img as its own layer, and fill the same place in back"""
    m = poly_mask(img.size, polys, feather, ellipses)
    emit_cut(n, name, img, m)
    hole = grow(m.point(lambda v: 255 if v > 3 else 0), grow_px).filter(ImageFilter.GaussianBlur(2))
    if fill == 'shift': return shift_fill(back, hole, *shift)
    if fill == 'none': return back
    return pushpull(back, hole)

def face(img, cx, cy, rx, ry, rot):   # a clean compass face (cream, a ring of ticks), so an SVG needle can swing on it
    def f(d, X):
        pts = []
        for k in range(48):
            t = k / 48 * 2 * math.pi; x, y = rx * math.cos(t), ry * math.sin(t)
            c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
            pts.append(X(cx + x * c - y * s, cy + x * s + y * c))
        d.polygon(pts, fill=(239, 230, 204))
        for k in range(8):
            t = k / 8 * 2 * math.pi; c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
            for r0, r1 in [(0.78, 0.92)]:
                xa, ya = rx * r0 * math.cos(t), ry * r0 * math.sin(t); xb, yb = rx * r1 * math.cos(t), ry * r1 * math.sin(t)
                d.line([X(cx + xa * c - ya * s, cy + xa * s + ya * c), X(cx + xb * c - yb * s, cy + xb * s + yb * c)], fill=(120, 96, 70), width=SS * 2)
    overlay(img, (int(cx - rx - 6), int(cy - rx - 6), int(cx + rx + 7), int(cy + rx + 7)), f)

def build():
    # 01 Blubber Bay at dusk: the town and harbour behind; the player and the lamp in front
    n = '01'; im = load(n); back = im.copy()
    player = [(345, 260), (380, 222), (430, 205), (490, 205), (540, 232), (565, 272), (572, 330), (565, 372), (600, 420), (612, 470), (592, 492), (556, 500), (550, 560), (552, 590), (500, 590), (450, 595), (388, 590), (372, 548), (360, 505), (340, 478), (300, 472), (302, 420), (330, 388), (342, 330)]
    lamp = [(1203, 92), (1238, 68), (1300, 52), (1338, 55), (1338, 450), (1345, 503), (1400, 520), (1480, 512), (1584, 496), (1584, 672), (1050, 672), (1100, 640), (1180, 602), (1248, 600), (1262, 520), (1300, 503), (1302, 100), (1265, 100), (1262, 128), (1285, 160), (1288, 245), (1205, 245), (1200, 160), (1225, 128), (1222, 98)]
    back = cutout(n, im, back, 'p01-fore', [player, lamp])
    emit_back(n, back)

    # 02 Brinewick on his porch, pointing his pipe at the lamp
    n = '02'; im = load(n)
    def pipe(d, X):   # a short pipe in the pointing flipper, bowl toward the lamp
        d.line([X(612, 384), X(668, 372)], fill=INK, width=SS * 12); d.line([X(612, 384), X(668, 372)], fill=(98, 60, 34), width=SS * 6)
        bowl = [X(660, 352), X(700, 350), X(698, 378), X(690, 390), X(670, 392), X(660, 380)]
        d.polygon(bowl, fill=INK); d.polygon([X(664, 356), X(695, 354), X(693, 376), X(687, 386), X(672, 387), X(664, 378)], fill=(120, 72, 40))
        d.ellipse([*X(664, 349), *X(696, 359)], fill=INK); d.ellipse([*X(667, 351), *X(693, 357)], fill=(60, 34, 20))
        d.line([X(670, 366), X(674, 382)], fill=(170, 112, 66), width=SS * 3)
    overlay(im, (600, 340, 712, 400), pipe)
    back = im.copy()
    brine = [(300, 230), (350, 198), (420, 190), (482, 203), (517, 240), (527, 300), (542, 335), (600, 350), (640, 362), (705, 345), (706, 395), (640, 402), (598, 420), (556, 440), (556, 520), (552, 600), (527, 640), (522, 692), (470, 697), (430, 702), (417, 722), (393, 722), (388, 702), (330, 702), (308, 682), (248, 642), (212, 600), (212, 520), (222, 460), (248, 408), (268, 330), (283, 270)]
    back = cutout(n, im, back, 'p02-brine', [brine])
    emit_back(n, back)

    # 03 the Lamp House door, the mark carved over it; the lamp post in front
    n = '03'; im = load(n)
    def carve(d, X):
        d.ellipse([*X(640, 172), *X(732, 264)], fill=(92, 66, 48))
        d.ellipse([*X(646, 178), *X(726, 258)], fill=(112, 82, 58))
        draw_mark(d, X, 686, 222, 30, (58, 38, 26), (150, 116, 84), 1.5)
    overlay(im, (630, 160, 744, 276), carve)
    back = im.copy()
    post = [(260, 42), (288, 40), (300, 58), (345, 60), (368, 72), (376, 96), (366, 102), (357, 88), (342, 92), (350, 110), (378, 140), (394, 150), (392, 238), (365, 246), (322, 246), (306, 230), (306, 498), (322, 512), (346, 560), (366, 578), (364, 702), (300, 712), (222, 694), (226, 586), (262, 560), (268, 503), (262, 98)]
    back = cutout(n, im, back, 'p03-post', [post])
    emit_back(n, back)

    # 04 the key in the lock: its bow (the mark on it) turns; dust puffs
    n = '04'; im = load(n)
    # take the diamond out: the door's own grain from 300 px to the right
    dia = poly_mask(im.size, [[(905, 250), (940, 330), (905, 425), (870, 330)]], 1.0)
    im = shift_fill(im, grow(dia.point(lambda v: 255 if v > 3 else 0), 6).filter(ImageFilter.GaussianBlur(2)), 300, 0)
    overlay(im, (840, 250, 990, 430), lambda d, X: draw_mark(d, X, 913, 346, 46, (226, 178, 84), INK, 3))
    back = im.copy()
    bow = [(686, 300), (720, 290), (760, 300), (790, 300), (800, 260), (830, 215), (880, 185), (930, 180), (985, 200), (1030, 245), (1055, 310), (1058, 380), (1040, 440), (1000, 485), (950, 502), (895, 500), (845, 475), (810, 430), (795, 395), (760, 398), (722, 402), (690, 392)]
    key = [(515, 318), (540, 308), (690, 300)] + bow[1:-1] + [(690, 392), (540, 380), (515, 360)]
    emit_cut(n, 'key', im, poly_mask(im.size, [key]))
    back = cutout(n, im, back, 'p04-bow', [bow], fill='shift', shift=(290, 0), grow_px=4)
    puff = [(590, 455), (640, 432), (700, 430), (745, 450), (760, 490), (748, 525), (705, 538), (660, 532), (640, 500), (600, 480)]
    back = cutout(n, im, back, 'p04-puff', [puff], fill='pp', grow_px=3)
    emit_back(n, back)

    # 05 the dusty room, the hat on its peg
    n = '05'; im = load(n); back = im.copy()
    hat = [(998, 200), (1048, 168), (1110, 162), (1152, 178), (1168, 198), (1252, 202), (1262, 226), (1228, 278), (1178, 292), (1152, 322), (1122, 372), (1082, 418), (1040, 448), (988, 438), (952, 402), (936, 350), (948, 298), (972, 268), (982, 230)]
    back = cutout(n, im, back, 'p05-hat', [hat])
    emit_back(n, back)

    # 06 the hat, close up (the brim rocks)
    n = '06'; im = load(n); back = im.copy()
    hat6 = [(238, 470), (258, 400), (318, 352), (420, 342), (474, 352), (498, 288), (528, 178), (578, 132), (650, 126), (760, 146), (862, 156), (952, 178), (992, 248), (1042, 256), (1032, 330), (1014, 378), (1102, 402), (1182, 422), (1208, 470), (1182, 502), (1102, 528), (902, 578), (722, 618), (562, 644), (468, 638), (398, 622), (298, 582), (248, 532)]
    back = cutout(n, im, back, 'p06-hat', [hat6])
    emit_back(n, back)

    # 07 the note slides out of the hatband and unfolds: p06's folded note lifts off p07's hat, p07's open note lands
    n = '07'; im6 = load('06'); im7 = load('07')
    open_ = [(555, 562), (640, 535), (760, 505), (930, 452), (1012, 442), (1092, 472), (1112, 488), (1268, 538), (1242, 557), (1176, 562), (1122, 602), (1097, 627), (1052, 652), (1037, 667), (952, 702), (842, 717), (778, 702), (718, 692), (688, 662), (618, 617), (598, 592)]
    om = poly_mask(im7.size, [open_], 1.0)
    emit_cut(n, 'p07-open', im7, om)
    back = Image.composite(im6, im7, grow(om.point(lambda v: 255 if v > 3 else 0), 4).filter(ImageFilter.GaussianBlur(2)))
    fold = [(818, 262), (870, 252), (1022, 254), (1036, 282), (1012, 322), (1006, 392), (968, 408), (895, 418), (820, 420), (815, 340)]
    emit_cut(n, 'p07-fold', im6, poly_mask(im6.size, [fold], 1.0))
    emit_back(n, back)

    # 08 the note on the table (the paper is still; the table drifts under it)
    n = '08'; im = load(n); back = im.copy()
    paper = [(242, 150), (298, 84), (1052, 78), (1127, 148), (1138, 230), (1138, 592), (1112, 622), (1052, 692), (328, 692), (242, 622), (236, 400)]
    back = cutout(n, im, back, 'p08-paper', [paper], feather=1.0)
    emit_back(n, back)

    # 09 you, with the hat and the compass (a clean face: the needle is an SVG layer that trembles)
    n = '09'; im = load(n); face(im, 969, 364, 26, 21, -25); back = im.copy()
    you = [(195, 420), (200, 330), (238, 250), (298, 203), (380, 186), (452, 212), (512, 232), (572, 236), (564, 292), (540, 318), (562, 250), (600, 178), (660, 146), (706, 126), (762, 136), (822, 166), (858, 222), (872, 288), (882, 328), (930, 326), (945, 296), (1002, 290), (1044, 302), (1044, 362), (1028, 402), (1002, 442), (952, 462), (908, 472), (912, 560), (898, 622), (862, 650), (872, 676), (800, 679), (770, 664), (690, 664), (676, 679), (594, 679), (598, 642), (562, 622), (527, 587), (527, 500), (540, 472), (508, 458), (468, 442), (452, 422), (400, 452), (320, 504), (238, 504), (202, 468)]
    back = cutout(n, im, back, 'p09-you', [you])
    emit_back(n, back)

    # 10 Tom Finley outside the general store, boots up on a barrel (the boots tap; the gold tooth glints)
    n = '10'; im = load(n); back = im.copy()
    tom = [(878, 180), (930, 148), (1010, 132), (1092, 138), (1152, 188), (1204, 212), (1218, 260), (1204, 312), (1184, 336), (1204, 400), (1204, 472), (1152, 502), (1132, 552), (1062, 588), (940, 594), (858, 562), (828, 522), (852, 500), (878, 470), (868, 432), (838, 402), (868, 360), (902, 332), (888, 292), (872, 232)]
    boots = [(618, 360), (640, 342), (668, 348), (690, 380), (704, 337), (732, 330), (762, 378), (792, 406), (842, 416), (872, 438), (884, 470), (874, 492), (842, 508), (760, 503), (720, 503), (658, 498), (636, 472), (622, 420)]
    back = cutout(n, im, back, 'p10-boots', [boots])
    back = cutout(n, im, back, 'p10-tom', [tom])
    emit_back(n, back)

    # 11 Tom turns the compass over (a clean face: the needle swings and settles)
    n = '11'; im = load(n); face(im, 645, 327, 22, 17, -55); back = im.copy()
    tom = [(254, 215), (298, 148), (368, 88), (440, 62), (522, 67), (562, 107), (602, 127), (668, 132), (673, 165), (642, 200), (618, 225), (628, 258), (662, 260), (704, 268), (709, 300), (704, 346), (693, 402), (652, 432), (622, 442), (637, 502), (632, 562), (617, 602), (602, 662), (520, 668), (430, 688), (368, 673), (328, 642), (298, 602), (283, 540), (288, 460), (298, 390), (272, 340), (282, 290), (258, 252)]
    you = [(798, 300), (828, 258), (890, 242), (952, 242), (1002, 262), (1033, 318), (1043, 400), (1053, 448), (1068, 468), (1113, 518), (1138, 590), (1123, 642), (1082, 668), (1000, 683), (940, 673), (880, 668), (818, 663), (787, 622), (772, 562), (757, 522), (737, 500), (757, 450), (787, 410)]
    back = cutout(n, im, back, 'p11-tom', [tom])
    back = cutout(n, im, back, 'p11-you', [you])
    emit_back(n, back)

    # 12 Tom takes the saddle and bridle down (they swing; the bit sparkles). The shop sign cut off at the edge goes.
    n = '12'; im = load(n)
    sign = poly_mask(im.size, [[(1258, 44), (1376, 44), (1376, 122), (1258, 122)]], 2)
    im = pushpull(im, sign)
    tom = [(378, 150), (420, 98), (500, 58), (560, 37), (642, 37), (702, 78), (762, 107), (818, 117), (802, 170), (782, 230), (762, 260), (772, 318), (812, 348), (872, 418), (918, 448), (923, 502), (902, 532), (852, 562), (832, 602), (832, 700), (852, 768), (468, 768), (438, 700), (418, 600), (418, 520), (378, 450), (338, 380), (318, 330), (298, 290), (302, 248), (330, 237), (360, 252), (373, 215)]
    saddle = [(528, 480), (558, 448), (598, 418), (608, 358), (640, 347), (700, 347), (792, 342), (842, 368), (882, 418), (892, 470), (852, 522), (802, 562), (792, 622), (777, 702), (752, 732), (718, 727), (703, 692), (698, 642), (622, 642), (612, 692), (592, 717), (538, 707), (528, 642), (542, 560)]
    sm = poly_mask(im.size, [saddle])
    emit_cut(n, 'p12-saddle', im, sm)
    tom_img = pushpull(im, grow(sm.point(lambda v: 255 if v > 3 else 0), 4).filter(ImageFilter.GaussianBlur(2)))   # Tom without the saddle on him
    tm = poly_mask(im.size, [tom])
    emit_cut(n, 'p12-tom', tom_img, tm)
    hole = grow(Image.fromarray(np.maximum(np.asarray(tm), np.asarray(sm))).point(lambda v: 255 if v > 3 else 0), 5).filter(ImageFilter.GaussianBlur(2))
    back = pushpull(im, hole)
    emit_back(n, back)

    # 13 the trade: the two halves slide together
    n = '13'; im = load(n)
    half = im.width // 2
    left = Image.new('L', im.size, 0); ImageDraw.Draw(left).rectangle([0, 0, 687, im.height], fill=255)
    right = Image.new('L', im.size, 0); ImageDraw.Draw(right).rectangle([688, 0, im.width, im.height], fill=255)
    emit_cut(n, 'p13-a', im, left, opaque=True); emit_cut(n, 'p13-b', im, right, opaque=True)

    # 14 Tom points out to sea: the sky and the sea behind; the pier and Tom in the middle; you in front
    n = '14'; im = load(n); back = im.copy()
    pier = [(0, 605), (40, 598), (110, 575), (190, 548), (213, 520), (218, 440), (238, 380), (225, 340), (258, 288), (300, 265), (360, 268), (402, 293), (468, 348), (470, 362), (430, 400), (412, 460), (410, 472), (430, 500), (560, 505), (640, 510), (700, 518), (792, 540), (795, 575), (762, 622), (702, 672), (642, 722), (602, 768), (0, 768)]
    post = [(776, 636), (837, 636), (837, 768), (776, 768)]
    you = [(735, 555), (760, 500), (800, 430), (818, 360), (858, 318), (900, 302), (938, 298), (998, 268), (1060, 265), (1112, 288), (1137, 330), (1162, 390), (1152, 432), (1112, 457), (1062, 462), (1044, 482), (1048, 560), (1042, 612), (1002, 642), (992, 682), (940, 692), (880, 684), (820, 684), (788, 652), (768, 602)]
    back = cutout(n, im, back, 'p14-pier', [pier, post])
    back = cutout(n, im, back, 'p14-you', [you])
    emit_back(n, back)

    # 15 you put the hat on (pop-zoom, bounce, a glint)
    n = '15'; im = load(n); back = im.copy()
    you = [(418, 215), (468, 178), (568, 178), (578, 98), (620, 69), (700, 67), (802, 77), (822, 128), (837, 198), (922, 207), (972, 217), (977, 255), (942, 292), (882, 322), (877, 360), (902, 418), (952, 498), (992, 618), (997, 702), (960, 712), (925, 682), (912, 768), (468, 768), (468, 702), (428, 707), (393, 692), (398, 600), (438, 498), (488, 418), (508, 350), (498, 322), (438, 282)]
    back = cutout(n, im, back, 'p15-you', [you])
    emit_back(n, back)

    # 16 you dive off the pier
    n = '16'; im = load(n); back = im.copy()
    you = [(420, 540), (428, 430), (470, 388), (518, 372), (526, 290), (545, 270), (572, 288), (600, 336), (640, 258), (720, 203), (800, 173), (860, 148), (905, 126), (920, 150), (926, 218), (950, 222), (987, 222), (992, 245), (967, 277), (927, 297), (912, 342), (882, 402), (842, 452), (802, 492), (762, 512), (702, 542), (642, 572), (562, 592), (547, 612), (508, 607), (498, 582), (468, 567)]
    back = cutout(n, im, back, 'p16-you', [you])
    emit_back(n, back)

for f in os.listdir(OUT):
    if f.endswith('.webp'): os.remove(OUT + f)
build()
print('art bytes', total, '(%.0f KB)' % (total / 1024))
js = open(JS).read()
table = 'const CUTS = ' + json.dumps({k: v['r'] for k, v in sorted(CUTS.items())}, separators=(',', ':')) + ';'
js2 = re.sub(r'// <cuts>.*?// </cuts>', '// <cuts> (made by the art build; crop boxes in source px)\n' + table + '\n// </cuts>', js, flags=re.S)
if js2 == js and '// <cuts>' not in js: print('NOTE: no // <cuts> markers in blubberbay.js yet'); print(table)
else: open(JS, 'w').write(js2); print('CUTS written')
