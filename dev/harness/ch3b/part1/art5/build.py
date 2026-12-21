# Blubber Bay stills (art3, art4, art5): builds the layered panels from the 16 approved pictures in the Pudgy Penguins style.
# Input: stillsart/pudgy2/pNN.jpg (all 1376 x 768; p07-blank / p08-blank: the same pictures with the note paper blank).
# Output: ch3-build/assets/stills/blubber/*.webp and the CUTS table pasted into ch3-build/js/blubberbay.js between the
# // <cuts> markers (crop boxes in source px).
# Each panel = a back plate (the picture, the places behind its cut-outs filled from their surroundings, so parallax
# never shows a double) + cut-outs. The pictures have bold black outlines, so a cut-out is a rough polygon drawn a
# little outside the outline and then shrink-wrapped onto it (wrap(): the light background inside the polygon is
# flooded away from the polygon's edge until it meets the dark line), which keeps the whole outline and no halo.
# Nothing is painted over the pictures any more (the door's mark, the key's crystal, Brinewick's pipe and the shop sign
# are in them). Panel 8's handwriting is lifted off the written paper (p08 minus p08-blank) into three strips that
# fade in over the blank paper.
# CHECK=1 also writes chk/*.png (each cut-out over magenta beside its back plate) to look at.
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = '/tmp/claude-0/s/926375762468/scratchpad/stillsart/pudgy2/'
OUT = os.environ.get('OUT', '/home/user/ch3-build/assets/stills/blubber/')
JS = '/home/user/ch3-build/js/blubberbay.js'
OUT_CHK = None
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
F = float(os.environ.get('F', 0.86))    # output scale (source px -> file px)
QB = int(os.environ.get('QB', 66))      # back plates' quality
QC = int(os.environ.get('QC', 72))      # cut-outs' quality
QA = int(os.environ.get('QA', 70))      # cut-outs' alpha quality
CHECK = os.environ.get('CHECK')
ONLY = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
SS = 4

def load(n): return Image.open(SRC + 'p%s.jpg' % n).convert('RGB')

def poly_mask(size, polys, feather=0.0, ellipses=()):
    W, H = size
    m = Image.new('L', (W * SS, H * SS), 0); d = ImageDraw.Draw(m)
    for p in polys: d.polygon([(x * SS, y * SS) for x, y in p], fill=255)
    for (cx, cy, rx, ry) in ellipses: d.ellipse([(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS], fill=255)
    m = m.resize((W, H), Image.LANCZOS)
    return m.filter(ImageFilter.GaussianBlur(feather)) if feather else m

def dil(a, n=1):
    for _ in range(n):
        b = a.copy()
        b[1:, :] |= a[:-1, :]; b[:-1, :] |= a[1:, :]; b[:, 1:] |= a[:, :-1]; b[:, :-1] |= a[:, 1:]
        b[1:, 1:] |= a[:-1, :-1]; b[:-1, :-1] |= a[1:, 1:]; b[1:, :-1] |= a[:-1, 1:]; b[:-1, 1:] |= a[1:, :-1]
        a = b
    return a
def ero(a, n=1): return ~dil(~a, n)

def wrap(img, pm, thr=78, depth=40, seal=2, opn=2):
    """shrink a polygon mask (L) onto the dark outline inside it: the background between the polygon's edge and the
    outline is flooded away (through pixels lighter than thr, at most depth px in, gaps up to 2*seal px sealed)"""
    lum = np.asarray(img.convert('L')).astype(np.int32)
    poly = np.asarray(pm) > 127
    dark = lum < thr
    blocked = dil(dark, seal)
    free = poly & ~blocked
    seed = dil(~poly, seal + 2) & free
    # the picture's own border is not an edge to flood from (a body cropped by the frame stays whole)
    fl = seed
    for _ in range(depth):
        nf = dil(fl) & free
        if (nf == fl).all(): break
        fl = nf
    fl = dil(fl, seal + 1) & ~dark          # back up to the line itself
    m = poly & ~fl
    if opn: m = dil(ero(m, opn), opn) & m   # hairs (a plank's line running off the character) go
    m = dil(m, 1)                           # the line's soft outer pixel
    return Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))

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

STRETCH = float(os.environ.get('STRETCH', 0.3))
def sidefill(img, hole, M=30, fade=10):
    """the hole filled as pushpull does, but its left and right rims (M px in from each side, row by row) are the real
    picture just outside, carried in from the hole's edge: when a cut-out slides sideways over the plate (parallax) the
    strip it uncovers is scenery that carries on (horizon, deck edge, snow line), not a blur"""
    base = np.asarray(pushpull(img, hole)).astype(np.float64)
    a = np.asarray(img).astype(np.float64)
    unk = np.asarray(hole, dtype=np.float64) / 255.0 > 0.02
    out = base.copy(); H_, W_ = unk.shape
    def pp(k, L): k = k % (2 * L); return np.where(k < L, k, 2 * L - 1 - k)
    for y in range(H_):
        row = unk[y]
        if not row.any(): continue
        d = np.diff(np.concatenate([[0], row.astype(np.int8), [0]]))
        st = np.nonzero(d == 1)[0]; en = np.nonzero(d == -1)[0]
        for i in range(len(st)):
            s0, e0 = st[i], en[i]; L = e0 - s0
            kl = s0 - (en[i - 1] if i else 0); kr = (st[i + 1] if i + 1 < len(st) else W_) - e0
            k = np.arange(L, dtype=np.int64)
            fl = np.clip((M - k) / fade, 0, 1) if (s0 > 0 and kl >= 6) else np.zeros(L)
            fr = (np.clip((M - k) / fade, 0, 1) if (e0 < W_ and kr >= 6) else np.zeros(L))[::-1]
            ks = (k * STRETCH).astype(np.int64)     # the rim is the first few px outside, drawn out (a plain mirror doubles posts and chimneys)
            cl = a[y, s0 - 1 - pp(ks, max(kl, 1))] if fl.any() else np.zeros((L, 3))
            cr = a[y, e0 + pp(ks, max(kr, 1))][::-1] if fr.any() else np.zeros((L, 3))
            gl = fl * (L - k); gr = fr * (k + 1); g = gl + gr
            cov = np.maximum(fl, fr)[:, None]
            mix = (cl * gl[:, None] + cr * gr[:, None]) / np.maximum(g, 1e-9)[:, None]
            out[y, s0:e0] = mix * cov + base[y, s0:e0] * (1 - cov)
    res = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGB').filter(ImageFilter.GaussianBlur(1.1))   # (row-by-row steps smoothed)
    return Image.composite(res, img, hole)

def grow(m, px): return m.filter(ImageFilter.MaxFilter(px * 2 + 1)) if px > 0 else m
def hard(m): return m.point(lambda v: 255 if v > 3 else 0)
def hole_of(m, px=6): return grow(hard(m), px).filter(ImageFilter.GaussianBlur(2))
def union(*ms): return Image.fromarray(np.maximum.reduce([np.asarray(m) for m in ms]))

def save(img, name, q):
    img.save(OUT + name, 'WEBP', quality=q, method=6, alpha_quality=QA)
    return os.path.getsize(OUT + name)

CUTS = {}     # name -> [x, y, w, h] crop in source px
SIZES = {}
CHK = {}      # panel -> [(name, rgba full-size)]
BACKS = {}
def emit_back(n, img, name=None):
    out = img.resize((round(img.width * F), round(img.height * F)), Image.LANCZOS)
    nm = name or 'p%s' % n
    SIZES[nm] = save(out, nm + '.webp', QB)
    CUTS[nm] = [0, 0, img.width, img.height]
    BACKS[n] = img

def emit_cut(n, name, img, mask, opaque=False, q=None):
    bb = hard(mask).getbbox()
    x0, y0, x1, y1 = bb; x0 = max(0, x0 - 2); y0 = max(0, y0 - 2); x1 = min(img.width, x1 + 2); y1 = min(img.height, y1 + 2)
    c = img.crop((x0, y0, x1, y1)).convert('RGBA')
    if not opaque: c.putalpha(mask.crop((x0, y0, x1, y1)))
    if CHECK:
        full = Image.new('RGBA', img.size, (0, 0, 0, 0)); full.paste(c, (x0, y0)); CHK.setdefault(n, []).append((name, full))
    w, h = max(1, round((x1 - x0) * F)), max(1, round((y1 - y0) * F))
    c = c.resize((w, h), Image.LANCZOS)
    if opaque: c = c.convert('RGB')
    SIZES[name] = save(c, name + '.webp', q or (QC if not opaque else QB))
    CUTS[name] = [x0, y0, x1 - x0, y1 - y0]

def cut(n, img, name, polys, ellipses=(), thr=78, depth=40, do_wrap=True, feather=0.8, opn=2):
    """a cut-out layer: the polygons, shrink-wrapped onto the outline. Returns its mask (L)."""
    pm = poly_mask(img.size, polys, 0, ellipses)
    m = wrap(img, pm, thr, depth, opn=opn) if do_wrap else pm.filter(ImageFilter.GaussianBlur(feather))
    emit_cut(n, name, img, m)
    return m

# the same penguin stands in panels 1, 11 and 14 (the pictures share the pose): head and body, drawn a little outside the line
HEAD = [(845, 160), (868, 150), (872, 126), (893, 102), (917, 102), (932, 126), (952, 138), (947, 160), (985, 170), (1022, 198), (1044, 240), (1050, 290)]
LAMP = [(398, 52), (417, 52), (428, 88), (452, 98), (478, 116), (478, 137), (463, 142), (453, 193), (468, 203), (470, 236), (447, 264), (427, 264), (427, 468), (437, 498), (434, 520), (448, 560), (445, 598), (455, 610), (453, 637), (408, 643), (362, 635), (362, 610), (376, 598), (373, 560), (384, 520), (384, 498), (390, 468), (390, 264), (370, 264), (347, 240), (347, 203), (366, 193), (356, 142), (337, 137), (335, 116), (363, 98), (390, 88)]

def build():
    def want(n): return ONLY is None or n in ONLY
    # 01 Blubber Bay at dusk: the harbour behind; the lamp, then you
    n = '01'
    if want(n):
        im = load(n)
        you = HEAD + [(1045, 332), (1078, 380), (1112, 440), (1134, 492), (1108, 503), (1110, 560), (1088, 592), (1052, 608), (1048, 628), (1050, 662), (1012, 686), (958, 686), (925, 662), (925, 636), (888, 636), (884, 652), (832, 672), (783, 664), (758, 642), (764, 612), (786, 600), (762, 570), (746, 520), (748, 478), (714, 500), (686, 492), (686, 450), (738, 398), (772, 353), (781, 330), (778, 270), (786, 223), (812, 183)]
        my = cut(n, im, 'p01-you', [you])
        emit_back(n, sidefill(im, hole_of(my)))     # the lamp stays painted in the back plate (see panel 3)

    # 02 Brinewick on his porch, pointing his pipe at the lamp
    n = '02'
    if want(n):
        im = load(n)
        brine = [(340, 250), (348, 215), (378, 183), (428, 165), (482, 162), (534, 175), (570, 203), (594, 240), (596, 300), (606, 318), (612, 345), (640, 340), (700, 318), (738, 310), (746, 334), (742, 350), (762, 360), (778, 372), (776, 402), (762, 418), (724, 418), (708, 404), (700, 398), (668, 424), (632, 456), (628, 480), (634, 540), (620, 592), (606, 606), (628, 624), (632, 648), (592, 666), (530, 664), (498, 644), (492, 620), (452, 628), (454, 652), (438, 676), (428, 694), (402, 694), (392, 678), (352, 678), (328, 658), (330, 626), (346, 606), (316, 582), (296, 522), (280, 472), (280, 428), (296, 392), (322, 366), (314, 336), (326, 298), (342, 288)]
        mb = cut(n, im, 'p02-brine', [brine])
        emit_back(n, sidefill(im, hole_of(mb)))

    # 03 the Lamp House door, the mark carved over it; the lamp post in front. The key (panel 4's) is its own layer.
    n = '03'
    if want(n):
        im = load(n)
        emit_back(n, im)     # nothing is cut out: the lamp post stays painted where it is (a fill behind it smeared the harbour)

    # 04 the key in the lock: its bow (the crystal in it) turns; dust puffs
    n = '04'
    if want(n):
        im = load(n)
        shaft = poly_mask(im.size, [[(527, 337), (784, 330), (784, 395), (527, 391)]], 0.7)
        mb = wrap(im, poly_mask(im.size, [[(779, 326), (800, 322), (800, 404), (779, 400)]], 0, [(880, 369, 112, 146)]), 70, 16, opn=0)
        mb = union(mb, poly_mask(im.size, [[(777, 331), (800, 330), (800, 396), (777, 394)]], 0.6))
        emit_cut(n, 'key', im, union(shaft, mb))
        emit_cut(n, 'p04-bow', im, mb)
        puff = [(641, 495), (654, 503), (690, 532), (706, 518), (728, 514), (748, 524), (756, 548), (768, 566), (770, 596), (756, 618), (736, 624), (724, 640), (700, 645), (674, 640), (656, 622), (652, 596), (656, 572), (668, 558)]
        mp = poly_mask(im.size, [puff], 0.9)
        emit_cut(n, 'p04-puff', im, mp)
        # behind the bow: plain door (the hole is wide enough to lose the bow's outline and shadow), the plank's edge
        # running on, and the shaft carried on to a square end (what you see while the bow is edge-on, mid-turn)
        back = pushpull(im, hole_of(mb, 12))
        d = ImageDraw.Draw(back); col = im.getpixel((772, 150))
        d.line([(772, 236), (781, 500)], fill=col, width=4)
        ba = np.asarray(back).copy(); src = np.asarray(im)
        ba[326:402, 740:781] = src[326:402, 740:781]
        ba[326:402, 781:801] = src[326:402, 778:779]
        ba[331:397, 798:801] = src[333, 700]
        back = Image.fromarray(ba)
        # behind the puff: the lock plate's rings carried round (each pixel takes its colour from the two ends of its own
        # ring, the ellipse through it about the plate's middle, where the puff stops)
        hp = np.asarray(grow(hard(mp), 6)) > 127
        cx, cy, rx, ry = 519.5, 379.0, 232.5, 281.0
        ba = np.asarray(back).astype(np.float64); out = ba.copy()
        H_, W_ = hp.shape
        for y, x in zip(*np.nonzero(hp)):
            u, v = (x - cx) / rx, (y - cy) / ry
            rho = np.hypot(u, v); th = np.arctan2(v, u); dth = 0.6 / (rho * 250)
            ends = []
            for sgn in (-1, 1):
                k = 0
                while True:
                    k += 1; t = th + sgn * k * dth
                    px = int(round(cx + rho * rx * np.cos(t))); py = int(round(cy + rho * ry * np.sin(t)))
                    if not (0 <= px < W_ and 0 <= py < H_): ends.append((k, ba[y, x])); break
                    if not hp[py, px] and k > 0:
                        # a few px further on, past the soft edge
                        t2 = th + sgn * (k + 4) * dth
                        px = int(round(cx + rho * rx * np.cos(t2))); py = int(round(cy + rho * ry * np.sin(t2)))
                        ends.append((k + 4, ba[py, px])); break
            (k1, c1), (k2, c2) = ends
            out[y, x] = (c1 * k2 + c2 * k1) / (k1 + k2)
        fill = Image.fromarray(out.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
        back = Image.composite(fill, back, Image.fromarray((hp * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)))
        emit_back(n, back)

    # 05 the dusty room, the hat on its peg
    n = '05'
    if want(n):
        im = load(n)
        hat = [(322, 212), (330, 200), (345, 188), (362, 178), (385, 170), (398, 167), (403, 173), (419, 171), (423, 157), (436, 151), (449, 157), (448, 180), (462, 185), (487, 195), (491, 207), (499, 213), (515, 231), (523, 250), (523, 270), (529, 300), (541, 318), (539, 334), (531, 344), (541, 362), (539, 377), (525, 391), (519, 413), (501, 433), (489, 441), (481, 451), (470, 444), (466, 453), (452, 461), (430, 465), (408, 463), (387, 453), (377, 441), (367, 420), (361, 398), (355, 360), (347, 330), (335, 300), (325, 275), (329, 265), (321, 255), (319, 240), (327, 232), (319, 222)]
        pm = np.asarray(poly_mask(im.size, [hat])) > 127
        # the polygon runs a little outside the hat in places: the lit wall caught between it and the hat's outline goes
        # (pale pixels reached from the polygon's edge, at most 12 px in), so no pale rim rides along with the hat
        free = pm & (np.asarray(im.convert('L')).astype(np.int32) > int(os.environ.get('T5', 112)))
        fl = dil(~pm, 2) & free
        for _ in range(12): fl = dil(fl) & free
        mh = Image.fromarray(((pm & ~dil(fl, 1)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
        emit_cut(n, 'p05-hat', im, mh)
        emit_back(n, pushpull(im, hole_of(mh)))

    # 06 the hat, close up, the folded note in its band (the brim rocks)
    n = '06'
    if want(n):
        im = load(n)
        hat6 = [(318, 475), (322, 428), (352, 382), (394, 358), (428, 342), (482, 334), (506, 346), (524, 344), (538, 290), (552, 238), (574, 196), (606, 170), (650, 160), (702, 170), (762, 186), (822, 188), (860, 200), (882, 238), (894, 282), (916, 272), (946, 290), (916, 374), (950, 378), (994, 382), (1012, 396), (1044, 394), (1094, 414), (1108, 446), (1076, 476), (1014, 506), (944, 546), (862, 586), (782, 612), (702, 626), (602, 640), (550, 646), (478, 638), (418, 618), (366, 590), (340, 554), (320, 522)]
        mh = cut(n, im, 'p06-hat', [hat6], thr=60, depth=24)
        emit_back(n, sidefill(im, hole_of(mh)))

    # 07 the note slides out of the hatband and unfolds: p06's folded note lifts off p07's hat, p07's written note lands
    n = '07'
    if want(n):
        im6 = load('06'); im7 = load('07')
        d = np.abs(np.asarray(im7).astype(np.int32) - np.asarray(im6).astype(np.int32)).max(2) > 30   # where the two pictures differ
        d = dil(ero(d, 1), 2)
        zone = lambda polys, ell=(): np.asarray(poly_mask(im7.size, polys, 0, ell)) > 127
        opz = zone([[(690, 540), (940, 362), (1160, 430), (1150, 520), (1085, 570), (925, 645), (800, 600)]], [(1128, 386, 48, 40), (1112, 578, 50, 40)])
        fz = zone([[(766, 346), (908, 270), (952, 288), (924, 372), (905, 382), (878, 384), (858, 400), (830, 414), (800, 426), (772, 440)]]) & ~opz
        lum = lambda im: np.asarray(im.convert('L')).astype(np.int32)
        soft = lambda m: Image.fromarray((ero(dil(m, 5), 4) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))   # the paper (light), its ink closed over
        om = soft(opz & d & (lum(im7) > 150)); fm = soft(fz & d & (lum(im6) > 150))
        emit_cut(n, 'p07-open', im7, om)
        emit_cut(n, 'p07-fold', im6, fm)
        emit_back(n, Image.composite(im6, im7, hole_of(Image.fromarray(((opz & d) * 255).astype(np.uint8)), 6)))     # under the note: the brim and the table, as panel 6 has them

    # 08 the note: the blank paper, and the handwriting in three strips that fade in one after another
    n = '08'
    if want(n):
        blank = load('08-blank'); im = load(n)
        d = np.abs(np.asarray(im).astype(np.int32) - np.asarray(blank).astype(np.int32)).max(2)
        paper = np.asarray(poly_mask(im.size, [[(185, 487), (669, 153), (1148, 240), (985, 474), (794, 690)]])) > 127
        ink = dil((d > 34) & paper, 1)
        ink = dil(ero(ink, 1), 1)                    # single stray pixels go
        ys, xs = np.nonzero(ink)
        v = ys - 0.257 * xs                          # the lines slope down to the right: v is a line's height
        row = np.digitize(v, [68, 156, 245, 340])    # 0..4: Note to self: / trade Tom Finley / the compass. / Don't forget this time. / - X
        # a letter belongs to the line most of it sits in (tails reach into the next line): label connected letters
        lab = -np.ones(ink.shape, np.int32); parent = []
        def find(a):
            while parent[a] != a: parent[a] = parent[parent[a]]; a = parent[a]
            return a
        for y, x in zip(ys, xs):
            nb = [lab[y - 1, x - 1], lab[y - 1, x], lab[y - 1, x + 1], lab[y, x - 1]]
            nb = [find(k) for k in nb if k >= 0]
            if not nb: lab[y, x] = len(parent); parent.append(len(parent))
            else:
                r = min(nb); lab[y, x] = r
                for k in nb: parent[k] = r
        roots = np.array([find(k) for k in range(len(parent))])
        L = roots[lab[ys, xs]]
        votes = {}
        for l, r in zip(L, row): votes.setdefault(l, [0] * 5)[r] += 1
        owner = {l: int(np.argmax(c)) for l, c in votes.items()}
        rows = np.array([owner[l] for l in L])
        for k, (name, rs) in enumerate([('p08-w1', (0,)), ('p08-w2', (1, 2)), ('p08-w3', (3, 4))]):
            m = np.zeros(ink.shape, bool); sel = np.isin(rows, rs); m[ys[sel], xs[sel]] = True
            a = Image.fromarray((dil(m, 3) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))
            emit_cut(n, name, im, a, q=78)
        emit_back(n, blank)

    # 09 you, the hat in one flipper and the compass in the other
    n = '09'
    if want(n):
        im = load(n)
        you = [(420, 138), (436, 108), (460, 90), (484, 100), (504, 122), (510, 148), (548, 166), (580, 202), (596, 250), (600, 292), (592, 328), (606, 340), (650, 346), (688, 334), (722, 420), (692, 446), (652, 456), (630, 448), (636, 468), (660, 478), (678, 510), (678, 562), (654, 592), (624, 596), (616, 612), (606, 624), (632, 638), (638, 668), (602, 686), (544, 686), (506, 664), (502, 646), (464, 650), (462, 676), (432, 704), (368, 706), (336, 684), (332, 650), (344, 634), (310, 602), (290, 542), (280, 470), (284, 418), (290, 374), (316, 336), (328, 314), (324, 270), (334, 213), (360, 172), (396, 148)]
        hat = [(682, 318), (690, 309), (705, 305), (720, 309), (739, 307), (747, 290), (755, 267), (769, 255), (790, 253), (815, 259), (833, 261), (843, 269), (849, 290), (851, 300), (859, 315), (873, 317), (885, 323), (899, 335), (901, 345), (890, 356), (906, 361), (913, 372), (909, 392), (901, 412), (891, 431), (881, 433), (877, 441), (867, 453), (859, 463), (848, 463), (840, 458), (836, 471), (815, 473), (790, 469), (769, 463), (765, 451), (758, 442), (748, 449), (737, 443), (719, 425), (705, 413), (699, 400), (689, 376), (683, 352), (685, 338), (679, 328)]
        my = union(wrap(im, poly_mask(im.size, [you]), 46, 30), poly_mask(im.size, [hat], 0.8))
        emit_cut(n, 'p09-you', im, my)
        emit_back(n, sidefill(im, hole_of(my)))

    # 10 Tom Finley outside the general store, boots up on a barrel (the boots tap)
    n = '10'
    if want(n):
        im = load(n)
        boots = [(721, 350), (738, 334), (759, 347), (771, 372), (776, 362), (789, 339), (809, 343), (814, 385), (826, 405), (847, 405), (873, 397), (882, 409), (872, 419), (886, 440), (888, 458), (884, 476), (868, 488), (850, 487), (832, 478), (800, 478), (773, 473), (748, 473), (733, 460), (733, 440), (726, 410), (721, 377)]
        tom = [(880, 404), (906, 392), (940, 360), (972, 332), (972, 306), (986, 282), (980, 242), (980, 204), (998, 186), (1040, 200), (1074, 178), (1132, 176), (1150, 212), (1154, 232), (1192, 242), (1206, 274), (1200, 306), (1184, 316), (1204, 314), (1230, 320), (1220, 352), (1210, 402), (1190, 452), (1182, 472), (1178, 492), (1176, 562), (1178, 602), (1184, 684), (1148, 688), (1138, 622), (1134, 604), (1044, 604), (1040, 642), (1034, 704), (1024, 724), (996, 720), (998, 652), (996, 610), (922, 594), (916, 622), (908, 654), (876, 660), (874, 640), (884, 582), (878, 546), (878, 530), (866, 520), (856, 496), (868, 484), (886, 470), (888, 440), (876, 420)]
        mb = cut(n, im, 'p10-boots', [boots], depth=12, opn=4)
        mt = cut(n, im, 'p10-tom', [tom], depth=22)
        hole = hole_of(union(mb, mt))
        ha = np.asarray(hole).copy(); a = np.asarray(im).copy()
        for x in range(828, 868):
            col = np.nonzero(ha[:470, x] > 5)[0]
            if len(col): a[col, x] = a[col.min() - 3, x]; ha[col, x] = 0
        emit_back(n, sidefill(Image.fromarray(a), Image.fromarray(ha)))

    # 11 Tom turns the compass over; you hold the hat
    n = '11'
    if want(n):
        im = load(n)
        tom = [(286, 228), (290, 178), (326, 148), (380, 136), (390, 106), (426, 84), (500, 80), (530, 96), (540, 130), (582, 124), (612, 142), (610, 182), (590, 208), (576, 216), (594, 250), (600, 300), (596, 328), (606, 344), (596, 366), (606, 384), (646, 418), (656, 450), (646, 478), (626, 494), (634, 520), (626, 572), (606, 592), (610, 614), (636, 640), (638, 664), (602, 674), (548, 674), (516, 654), (512, 630), (448, 630), (448, 664), (426, 688), (378, 686), (348, 670), (340, 604), (326, 592), (306, 542), (300, 470), (312, 420), (330, 384), (336, 344), (308, 350), (284, 344), (290, 314), (296, 286), (330, 296), (336, 274), (320, 268), (298, 264), (280, 246)]
        you = HEAD + [(1044, 330), (1064, 380), (1080, 440), (1084, 478), (1108, 492), (1112, 560), (1088, 592), (1052, 608), (1048, 628), (1050, 662), (1012, 686), (958, 686), (925, 662), (925, 636), (888, 636), (884, 652), (832, 672), (783, 664), (758, 642), (764, 612), (786, 600), (762, 570), (750, 512), (718, 498), (702, 442), (708, 408), (728, 398), (738, 380), (756, 356), (774, 338), (781, 322), (778, 270), (786, 223), (812, 183)]     # (the flipper over the hat, whole)
        mt = cut(n, im, 'p11-tom', [tom])
        my = cut(n, im, 'p11-you', [you])
        emit_back(n, sidefill(im, hole_of(union(mt, my))))

    # 12 Tom takes the saddle and bridle down off the peg (they swing under his flipper)
    n = '12'
    if want(n):
        im = load(n)
        tom = [(290, 238), (294, 208), (308, 194), (338, 178), (364, 166), (364, 128), (376, 116), (402, 113), (440, 112), (462, 106), (506, 124), (520, 148), (552, 120), (584, 136), (580, 186), (562, 218), (576, 226), (594, 252), (600, 290), (594, 312), (604, 308), (630, 316), (634, 348), (608, 388), (620, 420), (620, 462), (626, 520), (622, 576), (604, 606), (582, 620), (590, 638), (618, 658), (622, 686), (586, 704), (530, 698), (496, 688), (486, 662), (446, 658), (448, 694), (424, 724), (376, 720), (342, 700), (340, 644), (322, 604), (284, 566), (282, 536), (302, 526), (306, 470), (322, 420), (336, 392), (336, 378), (314, 386), (296, 374), (300, 346), (320, 328), (334, 334), (336, 304), (320, 300), (296, 282), (282, 262)]
        saddle = [(750, 104), (786, 101), (802, 108), (815, 154), (827, 213), (850, 238), (870, 265), (884, 300), (884, 328), (868, 358), (848, 373), (836, 386), (846, 432), (836, 447), (831, 462), (834, 500), (831, 542), (825, 564), (796, 572), (765, 569), (753, 542), (758, 528), (724, 532), (698, 518), (688, 486), (696, 458), (672, 446), (672, 562), (655, 584), (630, 592), (606, 574), (598, 526), (600, 410), (596, 340), (598, 320), (603, 258), (612, 243), (635, 240), (655, 249), (659, 268), (677, 277), (694, 286), (722, 257), (746, 230), (753, 160), (751, 134)]
        mt = cut(n, im, 'p12-tom', [tom], thr=62, depth=30, opn=3)
        sp = poly_mask(im.size, [saddle])
        # the saddle carries on a little under Tom's flipper (its own colours spread in), so a swing never opens a gap
        sim = pushpull(im, grow(hard(mt), 1))
        ms = wrap(sim, sp, 46, 20, opn=1)
        emit_cut(n, 'p12-saddle', sim, ms)
        emit_back(n, sidefill(im, hole_of(union(mt, ms))))

    # 13 the trade: the two halves of the split panel (the white gap between them closes)
    n = '13'
    if want(n):
        im = load(n)
        left = Image.new('L', im.size, 0); ImageDraw.Draw(left).rectangle([0, 0, 657, im.height], fill=255)
        right = Image.new('L', im.size, 0); ImageDraw.Draw(right).rectangle([718, 0, im.width, im.height], fill=255)
        emit_cut(n, 'p13-a', im, left, opaque=True); emit_cut(n, 'p13-b', im, right, opaque=True)

    # 14 Tom points out to sea, the sunset behind; you hold the saddle and bridle
    n = '14'
    if want(n):
        im = load(n)
        tom = [(286, 228), (290, 178), (326, 148), (380, 136), (390, 106), (426, 84), (500, 80), (530, 96), (540, 130), (582, 124), (612, 142), (610, 182), (590, 208), (576, 216), (594, 250), (598, 292), (640, 296), (688, 256), (714, 256), (722, 286), (702, 342), (658, 390), (614, 402), (620, 420), (634, 470), (634, 520), (626, 572), (606, 592), (610, 614), (636, 640), (638, 664), (602, 674), (548, 674), (516, 654), (512, 630), (448, 630), (448, 664), (426, 688), (378, 686), (348, 670), (340, 604), (326, 596), (296, 562), (270, 502), (246, 494), (250, 458), (286, 398), (316, 368), (336, 344), (308, 350), (284, 344), (290, 314), (296, 286), (330, 296), (336, 274), (320, 268), (298, 264), (280, 246)]
        you = HEAD + [(1044, 318), (1066, 342), (1080, 398), (1080, 440), (1076, 466), (1104, 488), (1112, 560), (1088, 592), (1052, 608), (1048, 628), (1050, 662), (1012, 686), (958, 686), (925, 662), (925, 636), (888, 636), (884, 652), (832, 672), (783, 664), (758, 642), (764, 612), (782, 600), (762, 596), (744, 560), (734, 502), (718, 470), (714, 430), (740, 388), (772, 353), (781, 330), (778, 270), (786, 223), (812, 183)]
        mt = cut(n, im, 'p14-tom', [tom])
        my = cut(n, im, 'p14-you', [you])
        emit_back(n, sidefill(im, hole_of(union(mt, my))))

    # 15 you put the hat on
    n = '15'
    if want(n):
        im = load(n)
        you = [(456, 208), (464, 166), (500, 158), (532, 174), (556, 180), (584, 118), (604, 74), (660, 54), (732, 58), (796, 68), (814, 108), (822, 158), (850, 164), (880, 156), (922, 166), (950, 198), (944, 232), (966, 270), (986, 330), (996, 400), (992, 460), (976, 520), (958, 580), (946, 628), (968, 648), (990, 690), (996, 768), (466, 768), (458, 700), (468, 610), (488, 552), (436, 502), (400, 446), (388, 380), (396, 298), (436, 232)]
        my = cut(n, im, 'p15-you', [you])
        emit_back(n, pushpull(im, hole_of(my)))

    # 16 you dive off the pier, the splash ring waiting below
    n = '16'
    if want(n):
        im = load(n)
        you = [(516, 238), (534, 218), (564, 212), (564, 170), (586, 144), (640, 132), (672, 146), (692, 170), (736, 164), (760, 184), (752, 212), (742, 228), (762, 232), (820, 190), (840, 202), (840, 228), (852, 224), (874, 248), (884, 288), (908, 306), (930, 338), (934, 374), (906, 386), (878, 372), (866, 378), (868, 412), (836, 428), (812, 408), (792, 420), (742, 430), (688, 420), (638, 400), (612, 394), (590, 420), (534, 426), (508, 402), (524, 362), (570, 336), (570, 300), (574, 274), (548, 280), (524, 264)]
        my = cut(n, im, 'p16-you', [you])
        ring = poly_mask(im.size, [[(318, 566), (356, 600), (400, 556), (442, 580), (640, 580), (676, 556), (700, 590), (752, 574), (760, 610)]], 3.0, [(540, 640, 266, 84)])
        emit_cut(n, 'p16-ring', im, ring)
        emit_back(n, pushpull(im, hole_of(union(my, ring), 5)))

os.makedirs(OUT, exist_ok=True)
if ONLY is None:
    for f in os.listdir(OUT):
        if f.endswith('.webp'): os.remove(OUT + f)
build()
total = sum(SIZES.values())
print('art bytes', total, '(%.0f KB)' % (total / 1024), 'files', len(SIZES))
for k in sorted(SIZES): print('  %-12s %6.1f KB' % (k, SIZES[k] / 1024), CUTS[k])
if CHECK:
    for n, cuts in CHK.items():
        back = BACKS.get(n)
        W, H = cuts[0][1].size
        mg = Image.new('RGBA', (W, H), (255, 0, 255, 255)); al = Image.new('L', (W, H), 0)
        for _, c in cuts: mg.alpha_composite(c); al = union(al, c.getchannel('A'))
        x0, y0, x1, y1 = al.getbbox(); x0 = max(0, x0 - 30); y0 = max(0, y0 - 30); x1 = min(W, x1 + 30); y1 = min(H, y1 + 30)
        w = x1 - x0; sheet = Image.new('RGB', (w * 2 + 6, y1 - y0), (0, 0, 0))
        sheet.paste(mg.convert('RGB').crop((x0, y0, x1, y1)), (0, 0))
        if back: sheet.paste(back.crop((x0, y0, x1, y1)), (w + 6, 0))
        sheet.save(HERE + 'chk/c%s.png' % n); print('chk', n, (x0, y0), sheet.size)
if not os.environ.get('NOJS'):
    js = open(JS).read()
    old = json.loads(re.search(r'const CUTS = (\{.*?\});', js).group(1)); old.update(CUTS); old.pop('p03-post', None); old.pop('p01-lamp', None)
    table = 'const CUTS = ' + json.dumps({k: v for k, v in sorted(old.items())}, separators=(',', ':')) + ';'
    js2 = re.sub(r'// <cuts>.*?// </cuts>', '// <cuts> (made by the art build; crop boxes in source px)\n' + table + '\n// </cuts>', js, flags=re.S)
    open(JS, 'w').write(js2); print('CUTS written')
