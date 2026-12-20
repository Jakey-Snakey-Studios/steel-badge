# Steel Badge, Harbor Run: builds every environment texture into assets/harbor/tex/ (WebP, <= 512 px).
# Photo bases are CC0 ambientCG / Poly Haven maps from the local Game Assets library; all signage and
# lettering is drawn here (our own names only). Run: python -I tools/harbor_tex.py
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'assets', 'harbor', 'tex')
LIB = r'C:\Users\jayda\Downloads\Game Assets\Textures'
FD = r'C:\Windows\Fonts'
os.makedirs(OUT, exist_ok=True)
random.seed(7); np.random.seed(7)

def F(name, size): return ImageFont.truetype(os.path.join(FD, name), size)
IMPACT, BLACK, BOLD, STEN, COND = 'impact.ttf', 'ariblk.ttf', 'arialbd.ttf', 'STENCIL.TTF', 'FRAMDCN.TTF'

def lib(name, w, h=None, ao=True):
    h = h or w; d = os.path.join(LIB, name)
    fs = os.listdir(d); c = next(f for f in fs if 'Color' in f or '_diff' in f)
    im = Image.open(os.path.join(d, c)).convert('RGB').resize((w, h), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    if ao:
        o = next((f for f in fs if 'AmbientOcclusion' in f), None)
        if o: a *= (np.asarray(Image.open(os.path.join(d, o)).convert('L').resize((w, h), Image.LANCZOS)).astype(np.float32) / 255)[..., None] * 0.6 + 0.4
    return a

def lum(a): return (a[..., 0] * 0.3 + a[..., 1] * 0.59 + a[..., 2] * 0.11)[..., None]
def tint(a, rgb, k=1.0, contrast=1.0):
    l = lum(a); l = (l - l.mean()) * contrast + l.mean(); return np.clip(l / max(l.mean(), 1e-3) * np.array(rgb, np.float32) / 255 * k, 0, 1)

def tnoise(w, h, cells, octaves=4, seed=None):
    """tileable fractal value noise, 0..1"""
    rs = np.random.RandomState(seed if seed is not None else random.randint(0, 1 << 30)); out = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o in range(octaves):
        c = cells * (2 ** o); g = rs.rand(c, c).astype(np.float32)
        g = np.concatenate([g, g[:1]], 0); g = np.concatenate([g, g[:, :1]], 1)
        im = Image.fromarray(g).resize((w + w // c, h + h // c), Image.BICUBIC)
        a = np.asarray(im)[:h, :w]; out += a * amp; tot += amp; amp *= 0.5
    out /= tot; return (out - out.min()) / (out.max() - out.min() + 1e-6)

def save(a, name, q=84):
    if isinstance(a, np.ndarray):
        im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA' if a.shape[-1] == 4 else 'RGB')
    else: im = a
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6); print('wrote', name, im.size)

def to_im(a): return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
def to_a(im): return np.asarray(im.convert('RGB')).astype(np.float32) / 255

def streaks(a, n, col, top=0, length=(30, 120), width=(1, 4), alpha=(0.25, 0.55), seed=None):
    """rust / grime runs dripping down from y = top"""
    rs = random.Random(seed); h, w = a.shape[:2]; m = np.zeros((h, w), np.float32)
    for _ in range(n):
        x = rs.randint(0, w - 1); y0 = top + rs.randint(-4, 10); L = rs.randint(*length); wd = rs.randint(*width); al = rs.uniform(*alpha)
        for y in range(max(0, y0), min(h, y0 + L)):
            f = 1 - (y - y0) / L; xx = int(x + math.sin(y * 0.05 + x) * 1.2)
            m[y, max(0, xx - wd // 2): xx + wd // 2 + 1] = np.maximum(m[y, max(0, xx - wd // 2): xx + wd // 2 + 1], al * f)
    m = np.asarray(to_im(m).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32) / 255
    return a * (1 - m[..., None]) + np.array(col, np.float32) / 255 * m[..., None]

def text(d, xy, s, font, fill, anchor='mm', stroke=0, sfill=None, spacing=0):
    if spacing:
        x, y = xy; tw = sum(d.textlength(ch, font=font) for ch in s) + spacing * (len(s) - 1)
        x0 = x - tw / 2 if anchor[0] == 'm' else x
        for ch in s: d.text((x0, y), ch, font=font, fill=fill, anchor='l' + anchor[1], stroke_width=stroke, stroke_fill=sfill); x0 += d.textlength(ch, font=font) + spacing
    else: d.text(xy, s, font=font, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill)

def wear(im, k=0.25, seed=None):
    """chip a painted layer: multiply alpha by a noise mask"""
    a = np.asarray(im).astype(np.float32) / 255; w, h = im.size
    n = tnoise(w, h, 8, 4, seed); keep = np.clip((n - k * 0.6) * 3.0, 0, 1)
    a[..., 3] *= keep; return Image.fromarray((a * 255).astype(np.uint8), 'RGBA')

def paste(base, layer):
    b = to_im(base).convert('RGBA'); b.alpha_composite(layer); return to_a(b)

# ---------------------------------------------------------------- ground
q = lib('Concrete047A', 512)
q = tint(q, (168, 160, 146), 1.0, 1.3)
n = tnoise(512, 512, 4, 4, 11)[..., None]; q *= 0.88 + n * 0.2
d = np.ones((512, 512), np.float32)
for p in (0, 511): d[:, p] *= 0.45; d[p, :] *= 0.45
d[:, 1] *= 0.8; d[1, :] *= 0.8; d[256, :] *= 0.55; d[257, :] *= 0.85
q *= d[..., None]
st = tnoise(512, 512, 3, 3, 12)[..., None]; q *= 1 - np.clip((st - 0.78) * 2, 0, 0.18)  # oil stains
save(q, 'quay')

a = lib('Asphalt022', 512); a = tint(a, (92, 92, 94), 1.0, 1.4); a *= (0.9 + tnoise(512, 512, 4, 4, 13) * 0.18)[..., None]
cr = Image.new('L', (512, 512), 0); dc = ImageDraw.Draw(cr)
for _ in range(7):
    x, y = random.randint(0, 511), random.randint(0, 511); pts = [(x, y)]
    for _ in range(14): x += random.randint(-14, 14); y += random.randint(4, 20); pts.append((x, y))
    dc.line(pts, fill=150, width=2)
a *= 1 - (np.asarray(cr).astype(np.float32) / 255 * 0.6)[..., None]
save(a, 'asphalt')

# ground paint atlas (RGBA, 512): rows of worn markings; UV rects are listed in harbor.js (PAINT)
pa = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); dp = ImageDraw.Draw(pa)
Y, Wt = (236, 186, 40, 255), (236, 236, 228, 255)
dp.rectangle((0, 0, 511, 31), fill=Y)                         # row 0: solid yellow line (y 0-32)
for i in range(0, 512, 128): dp.rectangle((i, 40, i + 80, 70), fill=Wt)   # row 1: dashed white (y 36-74)
for i in range(-64, 512, 40): dp.polygon([(i, 140), (i + 18, 140), (i + 82, 80), (i + 64, 80)], fill=Y)   # row 2: hatch (y 80-140)
dp.rectangle((0, 80, 511, 86), fill=Y); dp.rectangle((0, 134, 511, 140), fill=Y)
text(dp, (128, 200), 'STOP', F(IMPACT, 96), Wt)                # (0,150)-(256,250)
text(dp, (384, 200), 'SLOW', F(IMPACT, 96), Y)                 # (256,150)-(512,250)
text(dp, (128, 310), 'PIER 9', F(IMPACT, 88), Y)               # (0,260)-(256,360)
text(dp, (384, 310), 'GATE 3', F(IMPACT, 88), Wt)              # (256,260)-(512,360)
dp.polygon([(40, 470), (40, 420), (20, 420), (64, 372), (108, 420), (88, 420), (88, 470)], fill=Wt)  # arrow (0,370)-(128,480)
dp.rectangle((140, 380, 500, 500), outline=Y, width=10); dp.line((140, 380, 500, 500), fill=Y, width=10); dp.line((500, 380, 140, 500), fill=Y, width=10)  # keep-clear box
pa = wear(pa, 0.5, 21); save(pa, 'paint')

# ---------------------------------------------------------------- containers: one 512 atlas per colour
# side (0,0)-(512,256) for the 6.06 x 2.59 m long face; door end (0,256)-(256,512); roof (256,256)-(512,512)
CONT = {'red': (150, 52, 38), 'blue': (34, 78, 136), 'green': (46, 112, 70), 'yellow': (206, 150, 34), 'grey': (176, 178, 170), 'orange': (196, 96, 36)}
LOGO = {'red': ('HALCYON', 'FREIGHT'), 'blue': ('KESTREL', 'LINES'), 'green': ('ORCA BAY', 'SHIPPING'), 'yellow': ('SUNREACH', ''), 'grey': ('HALCYON', 'FREIGHT'), 'orange': ('PELICAN', 'CARGO')}
base_metal = lib('Metal038', 512)
for ci, (cn, col) in enumerate(CONT.items()):
    A = tint(base_metal, col, 1.0, 0.8)
    # ribs on the side: trapezoid corrugation, ~22 across
    x = np.arange(512); ph = (x % 23) / 23.0
    rib = np.where(ph < 0.12, 1.22, np.where(ph < 0.5, 1.0, np.where(ph < 0.62, 0.68, 0.9))).astype(np.float32)
    A[:256] *= rib[None, :, None]
    A[:256, :14] *= 0.62; A[:256, -14:] *= 0.62                                      # corner posts
    A[:12] *= 0.7; A[244:256] *= 0.6                                                 # top and bottom rails
    for y0 in (3, 248):
        for xx in (3, 499): A[y0:y0 + 6, xx:xx + 10] = 0.12                          # corner castings
    # door end: two leaves, four locking bars, hinges
    D = A[256:, :256]; D *= 0.95
    xx = np.arange(256); dph = (xx % 32) / 32.0; D *= np.where(dph < 0.5, 1.06, 0.92)[None, :, None]
    D[:, :10] *= 0.6; D[:, -10:] *= 0.6; D[:10] *= 0.65; D[-12:] *= 0.55; D[:, 126:130] *= 0.35
    for bx in (40, 92, 164, 216):
        D[14:-14, bx - 3:bx + 3] = D[14:-14, bx - 3:bx + 3] * 0.35 + 0.18
        D[118:134, bx - 2:bx + 12] = 0.22
    for hy in (40, 128, 216): D[hy:hy + 10, 2:12] = 0.15; D[hy:hy + 10, 244:254] = 0.15
    R = A[256:, 256:]; yy = np.arange(256); R *= np.where((yy % 21) < 10, 1.05, 0.9)[:, None, None]
    A = streaks(A, 26, (96, 52, 30), top=8, length=(20, 110), seed=ci)
    dirt = np.linspace(0, 1, 256)[:, None] ** 3 * 0.35; A[:256] *= 1 - dirt[..., None] * 0.6
    im = to_im(A).convert('RGBA'); L = Image.new('RGBA', im.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    tc = (245, 245, 240, 255) if cn not in ('grey', 'yellow') else (30, 34, 44, 255)
    l1, l2 = LOGO[cn]
    text(dl, (256, 112 if l2 else 128), l1, F(IMPACT, 92), tc, spacing=4)
    if l2: text(dl, (256, 186), l2, F(BLACK, 38), tc, spacing=10)
    code = '%sU %06d %d' % ({'red': 'HFC', 'grey': 'HFC', 'blue': 'KSL', 'green': 'OBS', 'yellow': 'SRX', 'orange': 'PLC'}[cn], random.randint(100000, 999999), random.randint(0, 9))
    text(dl, (472, 30), code, F(BOLD, 15), tc, anchor='rm'); text(dl, (472, 48), '22G1', F(BOLD, 15), tc, anchor='rm')
    text(dl, (128, 296), code, F(BOLD, 13), tc); text(dl, (128, 314), '22G1  MAX GROSS 30480 KG', F(BOLD, 9), tc)
    dl.rectangle((150, 400, 236, 444), fill=(220, 220, 210, 255)); text(dl, (193, 414), 'CSC SAFETY', F(BOLD, 9), (30, 30, 30, 255)); text(dl, (193, 430), 'APPROVAL', F(BOLD, 9), (30, 30, 30, 255))
    if cn == 'blue': text(dl, (90, 210), 'B M', F(IMPACT, 44), (230, 40, 40, 235))   # a gang tag on one colour
    im.alpha_composite(wear(L, 0.12, 30 + ci)); save(to_a(im), 'cont_' + cn)

# ---------------------------------------------------------------- warehouse
# wall: 4 m wide x 8 m tall, vertical box ribs, maroon dado band to 1.2 m, grime
w = tint(lib('Metal038', 512), (178, 186, 182), 1.0, 0.8)
x = np.arange(512); ph = (x % 64) / 64.0
w *= np.where(ph < 0.08, 1.18, np.where(ph < 0.42, 1.0, np.where(ph < 0.5, 0.66, 0.94)))[None, :, None].astype(np.float32)
band = int(512 * (1 - 1.2 / 8)); w[band:] = w[band:] / w[band:].mean(axis=(0, 1)) * np.array((118, 44, 36)) / 255 * 0.9
w[band - 5:band] *= 0.5
for yr in (40, 180, 330): w[yr:yr + 2] *= 0.7
w = streaks(w, 34, (110, 62, 34), top=0, length=(60, 260), seed=40); w = streaks(w, 14, (110, 62, 34), top=180, length=(40, 150), seed=41)
g = np.linspace(0, 1, 512)[:, None] ** 4; w *= (1 - g * 0.4)[..., None]
save(w, 'wh_wall')
# roof: corrugated, horizontal
r = lib('CorrugatedSteel009', 512); r = tint(r, (120, 118, 112), 1.0, 1.2); r = streaks(np.rot90(r).copy(), 30, (100, 60, 34), seed=42); save(r, 'roof')
# roller door 256 x 512 (3.5 m x 4.4 m): slats, hazard foot, stencil
rd = tint(lib('Metal038', 256, 512), (150, 160, 170), 1.0, 0.8)
yy = np.arange(512); rd *= np.where((yy % 16) < 3, 0.62, np.where((yy % 16) < 6, 1.15, 1.0))[:, None, None]
rd[480:] = 0.1; im = to_im(rd).convert('RGBA'); dr = ImageDraw.Draw(im)
for i in range(-40, 300, 36): dr.polygon([(i, 512), (i + 18, 512), (i + 50, 480), (i + 32, 480)], fill=(230, 180, 30, 255))
dr.rectangle((110, 440, 146, 452), fill=(40, 40, 40, 255))
L = Image.new('RGBA', im.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(L); text(dl, (128, 300), 'KEEP', F(STEN, 52), (230, 230, 220, 255)); text(dl, (128, 356), 'CLEAR', F(STEN, 52), (230, 230, 220, 255))
im.alpha_composite(wear(L, 0.4, 44)); a = streaks(to_a(im), 18, (100, 60, 40), seed=45); save(a, 'rdoor')
# industrial window 256: steel frame, 4 x 3 panes, sky reflection, a broken pane or two
wi = np.zeros((256, 256, 3), np.float32); yy = np.linspace(0, 1, 256)[:, None]
sky = np.array((150, 182, 210)) / 255 * (1 - yy) + np.array((52, 70, 88)) / 255 * yy; wi[:] = sky[:, None, :] if sky.ndim == 2 else sky
wi = np.broadcast_to(sky[:, None, :], (256, 256, 3)).copy()
for k in range(-256, 256, 60):
    for t in range(14):
        idx = np.arange(256); yv = idx; xv = idx + k + t
        ok = (xv >= 0) & (xv < 256); wi[yv[ok], xv[ok]] += 0.08
wi *= (0.85 + tnoise(256, 256, 6, 3, 50) * 0.25)[..., None]
for c in range(5): x0 = int(c * 255 / 4); wi[:, max(0, x0 - 5):x0 + 5] = 0.2
for rr in range(4): y0 = int(rr * 255 / 3); wi[max(0, y0 - 5):y0 + 5] = 0.2
wi[90:165, 70:122] = 0.05; wi[180:250, 200:250] *= 0.4
save(wi, 'window')

# ---------------------------------------------------------------- signs atlas (512): rects listed in harbor.js (SIGN)
sg = Image.new('RGB', (512, 512), (30, 30, 30)); ds = ImageDraw.Draw(sg)
def board(r, bg, edge=None):
    ds.rectangle(r, fill=bg)
    if edge: ds.rectangle(r, outline=edge, width=4)
# 0: gate banner (0,0)-(512,96)
board((0, 0, 511, 95), (22, 52, 110), (240, 240, 236)); text(ds, (256, 40), 'PORT HALCYON', F(IMPACT, 58), (250, 250, 245), spacing=3); text(ds, (256, 78), 'TERMINAL 3  ·  CONTAINER GATE', F(BOLD, 18), (236, 186, 40))
# 1: warehouse (0,96)-(512,192)
board((0, 96, 511, 191), (236, 232, 222), (150, 30, 30)); text(ds, (256, 134), 'HALCYON FREIGHT', F(IMPACT, 56), (160, 30, 30), spacing=2); text(ds, (256, 172), 'WAREHOUSE 4  ·  BONDED STORE', F(BOLD, 18), (30, 40, 60))
# 2: pier (0,192)-(192,288)
board((0, 192, 191, 287), (236, 186, 40), (20, 20, 20)); text(ds, (96, 240), 'PIER 9', F(IMPACT, 64), (20, 20, 20))
# 3: forklifts (192,192)-(352,288)
board((192, 192, 351, 287), (236, 186, 40), (20, 20, 20)); ds.rectangle((196, 196, 347, 226), fill=(20, 20, 20)); text(ds, (272, 212), 'DANGER', F(IMPACT, 26), (236, 186, 40)); text(ds, (272, 244), 'FORKLIFTS', F(IMPACT, 26), (20, 20, 20)); text(ds, (272, 272), 'OPERATING', F(IMPACT, 22), (20, 20, 20))
# 4: speed limit (352,192)-(448,288)
board((352, 192, 447, 287), (240, 240, 236)); ds.ellipse((358, 198, 441, 281), outline=(200, 30, 30), width=10); text(ds, (400, 240), '10', F(IMPACT, 40), (20, 20, 20))
# 5: no smoking (448,192)-(512,288)
board((448, 192, 511, 287), (240, 240, 236)); ds.ellipse((452, 210, 507, 265), outline=(200, 30, 30), width=6); ds.line((459, 218, 500, 258), fill=(200, 30, 30), width=6); text(ds, (480, 278), 'NO SMOKING', F(BOLD, 8), (20, 20, 20))
# 6: security hut (0,288)-(256,352)
board((0, 288, 255, 351), (200, 30, 36)); text(ds, (128, 320), 'SECURITY', F(IMPACT, 44), (250, 250, 245), spacing=3)
# 7: stop / report (256,288)-(512,352)
board((256, 288, 511, 351), (240, 240, 236), (200, 30, 36)); text(ds, (384, 308), 'ALL VEHICLES STOP', F(IMPACT, 26), (200, 30, 36)); text(ds, (384, 335), 'REPORT TO GATEHOUSE', F(BOLD, 16), (20, 20, 20))
# 8: crane girder (0,352)-(512,416)
board((0, 352, 511, 415), (236, 186, 40)); text(ds, (256, 384), 'HALCYON PORT AUTHORITY', F(IMPACT, 44), (20, 30, 60), spacing=2)
# 9: billboard (0,416)-(320,512)
board((0, 416, 319, 511), (240, 120, 30)); ds.ellipse((10, 424, 90, 504), fill=(250, 220, 60)); text(ds, (205, 452), 'SUNWAVE', F(IMPACT, 50), (250, 250, 245), stroke=3, sfill=(150, 40, 20)); text(ds, (205, 494), 'COLA  ·  ICE COLD', F(BOLD, 18), (40, 20, 10))
# 10: hazard stripes (320,416)-(416,512)
for i in range(320 - 96, 416, 24): ds.polygon([(i, 512), (i + 12, 512), (i + 108, 416), (i + 96, 416)], fill=(236, 186, 40))
ds.rectangle((320, 416, 320, 512), fill=(0, 0, 0))
for i in range(320 - 96, 416, 24): pass
# 11: no entry (416,416)-(512,512)
board((416, 416, 511, 511), (240, 240, 236)); ds.ellipse((424, 424, 503, 503), fill=(200, 30, 36)); ds.rectangle((436, 456, 491, 471), fill=(250, 250, 250))
s = to_a(sg); s *= (0.9 + tnoise(512, 512, 8, 3, 60) * 0.12)[..., None]; s = streaks(s, 30, (110, 70, 40), top=0, length=(10, 40), alpha=(0.1, 0.3), seed=61)
# keep the hazard tile clean of the black ground between stripes
save(s, 'signs')

# decals (RGBA 512): hull name (0,0)-(512,96), port of registry (0,96)-(512,144), draft marks (0,144)-(64,512), graffiti (64,144)-(320,320)
dc = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); dd = ImageDraw.Draw(dc)
text(dd, (256, 48), 'MERIDIAN STAR', F(IMPACT, 70), (245, 245, 240, 255), spacing=5)
text(dd, (256, 120), 'PORT HALCYON', F(BOLD, 34), (245, 245, 240, 255), spacing=8)
for i, yv in enumerate(range(160, 512, 58)): text(dd, (6, yv), str(8 - i) + 'M' if i % 2 == 0 else '', F(BOLD, 26), (245, 245, 240, 255), anchor='lm'); dd.rectangle((48, yv - 2, 62, yv + 2), fill=(245, 245, 240, 255))
text(dd, (192, 210), 'BLACK', F(IMPACT, 56), (40, 220, 90, 255), stroke=3, sfill=(10, 10, 10, 255)); text(dd, (192, 272), 'MERIDIAN', F(IMPACT, 56), (240, 40, 140, 255), stroke=3, sfill=(10, 10, 10, 255))
text(dd, (416, 230), 'BM', F(IMPACT, 110), (250, 250, 250, 230), stroke=4, sfill=(220, 30, 30, 255))
save(dc, 'decals')

# ---------------------------------------------------------------- ship
# hull tile: 8 m wide x 4.2 m tall (y -1.2 .. 3.0): red boot-top below 0.25 (water at -0.9), white line, navy topsides with plate seams
H = tint(lib('MetalPlates013', 512, 256), (44, 62, 102), 1.0, 0.7)
yv = np.arange(256); boot = 256 - int(256 * (0.35 / 4.2)) - 40
H[boot:] = H[boot:] / max(H[boot:].mean(), 1e-3) * np.array((140, 40, 32)) / 255 * 0.8
H[boot - 4:boot] = 0.85
for yy in (60, 130): H[yy:yy + 2] *= 0.6
for xx in range(0, 512, 128): H[:, xx:xx + 2] *= 0.6
H[:8] = H[:8] * 0.5 + 0.4                                                     # white gunwale
H = streaks(H, 40, (120, 62, 32), top=8, length=(30, 160), seed=80); H = streaks(H, 16, (120, 62, 32), top=60, length=(20, 80), seed=81)
save(H, 'hull')
# wheelhouse 512 x 256 = 10 m x 5.95 m (deck 3.05 .. 9): two decks, portholes low, a window band high
S_ = tint(lib('PaintedPlaster001', 512, 256) if os.path.isdir(os.path.join(LIB, 'PaintedPlaster001')) else lib('Metal038', 512, 256), (226, 224, 214), 1.0, 0.6)
im = to_im(S_); dw = ImageDraw.Draw(im)
for xx in range(40, 512, 64): dw.ellipse((xx - 13, 150, xx + 13, 176), fill=(40, 50, 60), outline=(150, 150, 150), width=3); dw.ellipse((xx - 6, 155, xx + 2, 163), fill=(140, 170, 200))
for xx in range(16, 500, 62): dw.rectangle((xx, 26, xx + 52, 76), fill=(30, 46, 66), outline=(60, 60, 60), width=3); dw.polygon([(xx + 4, 70), (xx + 30, 30), (xx + 40, 30), (xx + 14, 70)], fill=(80, 110, 140))
dw.rectangle((0, 110, 511, 116), fill=(150, 150, 146)); dw.rectangle((0, 0, 511, 6), fill=(60, 60, 60))
S_ = streaks(to_a(im), 40, (120, 70, 40), top=80, length=(20, 90), seed=82); S_ = streaks(S_, 20, (120, 70, 40), top=180, length=(20, 70), seed=83); save(S_, 'wheel')
dk = tint(lib('MetalPlates006', 256), (70, 104, 70), 1.0, 1.1); dk = streaks(dk, 10, (90, 60, 40), seed=84); save(dk, 'deck')

# ---------------------------------------------------------------- generic materials
save(lib('Planks037A', 512), 'planks')
save(tint(lib('brown_planks_05', 256), (150, 112, 70), 1.0, 1.1), 'pallet')
save(lib('Bricks105', 512), 'brick')
ys = tint(lib('Metal038', 256), (226, 170, 34), 1.0, 0.9); ys = streaks(ys, 16, (110, 70, 40), seed=85); save(ys, 'ysteel')
save(tint(lib('Metal038', 256), (74, 80, 88), 1.0, 1.0), 'steel')
save(lib('Rust009', 256), 'rust')
cw = tint(lib('Concrete036', 256, 512), (150, 146, 136), 1.0, 1.2); yv = np.linspace(0, 1, 512)[:, None]
alg = np.clip((yv - 0.55) * 3, 0, 1); cw = cw * (1 - alg[..., None] * 0.6) + np.array((40, 60, 40)) / 255 * alg[..., None] * 0.6; save(cw, 'quaywall')
fc = Image.open(os.path.join(LIB, 'Fence007A', 'Fence007A_1K-JPG_Color.jpg')).convert('RGB').resize((256, 256), Image.LANCZOS)
fo = Image.open(os.path.join(LIB, 'Fence007A', 'Fence007A_1K-JPG_Opacity.jpg')).convert('L').resize((256, 256), Image.LANCZOS)
fc.putalpha(fo); save(fc, 'fence', 90)
gr = lib('MetalWalkway010', 256); save(gr, 'grate')
save(tint(lib('Concrete034', 256), (196, 192, 182), 1.0, 1.0), 'conc')
for fn in ('Facade021A', 'Facade024A', 'Facade012'): save(lib(fn, 256, 512, ao=False), 'fac_' + fn[-3:].lower())

# ---------------------------------------------------------------- water, sky, skyline
n1 = tnoise(256, 256, 4, 5, 90); n2 = np.asarray(Image.fromarray(tnoise(256, 64, 8, 3, 91)).resize((256, 256), Image.BICUBIC))
wv = np.stack([n1 * 0.5 + n2 * 0.5] * 3, -1)
water = np.array((28, 92, 120)) / 255 * (0.75 + wv * 0.5)
hl = np.clip((n2 - 0.72) * 5, 0, 1)[..., None]; water = water * (1 - hl * 0.5) + np.array((200, 225, 235)) / 255 * hl * 0.5
save(water, 'water')
yy = np.linspace(0, 1, 256)[:, None]
yk = yy ** 1.6
skyc = np.array((52, 112, 196)) / 255 * (1 - yk) + np.array((192, 212, 226)) / 255 * yk
sky = np.broadcast_to(skyc[:, None, :], (256, 512, 3)).copy()
c1 = np.asarray(Image.fromarray(tnoise(512, 128, 8, 5, 95)).resize((512, 256), Image.BICUBIC)).astype(np.float32)
band = np.clip(1 - np.abs(yy - 0.62) * 2.6, 0, 1)
cl = np.clip((c1 - 0.52) * 4.0, 0, 1) * band
sh = np.clip((np.roll(c1, -6, 0) - 0.52) * 4.0, 0, 1) * band
col = np.array((252, 252, 250)) / 255 * (1 - 0.25 * np.clip(sh - cl * 0.5, 0, 1)[..., None]) * (0.86 + 0.14 * (1 - yy))[..., None]
sky = sky * (1 - cl[..., None] * 0.92) + col * cl[..., None] * 0.92
save(sky, 'sky')
# skyline ring (512 x 128, RGBA): hills, towers, cranes, hazy blue
sk = Image.new('RGBA', (512, 128), (0, 0, 0, 0)); dk2 = ImageDraw.Draw(sk)
hill = [(0, 128)] + [(x, 70 + 18 * math.sin(x * 0.02) + 10 * math.sin(x * 0.071 + 1)) for x in range(0, 513, 8)] + [(512, 128)]
dk2.polygon(hill, fill=(140, 162, 182, 255))
rs = random.Random(99); x = 0
while x < 512:
    wd = rs.randint(6, 18); ht = rs.randint(14, 58) if 140 < x < 360 else rs.randint(6, 26); c = rs.randint(108, 132)
    dk2.rectangle((x, 112 - ht, x + wd, 128), fill=(c, c + 16, c + 34, 255))
    for wy in range(112 - ht + 3, 124, 4):
        for wx in range(x + 2, x + wd - 1, 3):
            if rs.random() < 0.4: dk2.point((wx, wy), fill=(c + 20, c + 34, c + 50, 255))
    x += wd + rs.randint(0, 5)
for cx in (40, 70, 430, 470):
    dk2.line((cx, 128, cx, 66), fill=(110, 128, 150, 255), width=2); dk2.line((cx - 18, 70, cx + 30, 70), fill=(110, 128, 150, 255), width=2); dk2.line((cx, 66, cx + 30, 70), fill=(110, 128, 150, 255), width=1)
save(sk, 'skyline', 90)

# ---------------------------------------------------------------- crates (256): plank face, dark battens round the edge, a brace, stencil
for nm, col, words in (('crate', (176, 128, 74), ('HALCYON', 'THIS WAY UP')), ('crate2', (96, 108, 66), ('MACHINE', 'PARTS')), ('crate3', (170, 140, 96), ('FRAGILE', 'HANDLE WITH CARE'))):
    c = tint(lib('brown_planks_05', 256), col, 1.0, 1.2)
    yy = np.arange(256); c *= np.where((yy % 51) < 3, 0.55, 1.0)[:, None, None]
    e = 26; bat = tint(lib('brown_planks_05', 256), col, 0.72, 1.0)
    m = np.zeros((256, 256), bool); m[:e] = m[-e:] = True; m[:, :e] = m[:, -e:] = True
    for t in range(-14, 15):
        i = np.arange(256); j = i + t; ok = (j >= 0) & (j < 256); m[i[ok], j[ok]] = True
    c[m] = bat[m]
    c[e - 3:e] *= 0.55; c[-e:-e + 3] *= 0.55; c[:, e - 3:e] *= 0.55; c[:, -e:-e + 3] *= 0.55; c[:3] *= 0.5; c[-3:] *= 0.5; c[:, :3] *= 0.5; c[:, -3:] *= 0.5
    for (x0, y0) in ((8, 8), (240, 8), (8, 240), (240, 240)): c[y0:y0 + 8, x0:x0 + 8] = 0.2
    im = to_im(c).convert('RGBA'); L = Image.new('RGBA', im.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    tc = (24, 22, 20, 235) if nm != 'crate2' else (236, 232, 210, 235)
    text(dl, (128, 112), words[0], F(STEN, 40), tc); text(dl, (128, 152), words[1], F(BOLD, 15), tc)
    im.alpha_composite(wear(L, 0.2, 99)); save(to_a(im), nm)

# fuel tank shell (512 x 256 = one wrap round a 9 m tank): white paint, weld rings, rust runs, company band
tk = tint(lib('Metal038', 512, 256), (222, 222, 214), 1.0, 0.7)
for yv in (60, 120, 180): tk[yv:yv + 2] *= 0.7
for xv in range(0, 512, 85): tk[:, xv:xv + 2] *= 0.75
tk[20:44] = tk[20:44] * 0.3 + np.array((22, 52, 110)) / 255 * 0.7
im = to_im(streaks(tk, 50, (130, 80, 40), top=0, length=(40, 200), seed=101)).convert('RGBA'); dl = ImageDraw.Draw(im)
for xc in (128, 384): text(dl, (xc, 32), 'HALCYON FUEL', F(IMPACT, 20), (245, 245, 240, 255), spacing=2)
text(dl, (256, 150), 'No. 2', F(IMPACT, 40), (22, 52, 110, 255))
save(to_a(im), 'tank')

print('done')
