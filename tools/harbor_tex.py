# Steel Badge, Harbor Run: builds every environment texture into assets/harbor/tex/ (WebP, PC resolution).
# Photo bases are CC0 ambientCG / Poly Haven maps from the local Game Assets library; all signage and
# lettering is drawn here (our own names only). Run: python -I tools/harbor_tex.py
#
# Resolution model: every texture keeps its original DESIGN size (e.g. 512x512 atlases) so pixel rects in harbor.js
# stay valid as normalised UVs. Structural numpy passes (ribs, bands, masks with literal pixel indices) run at the design
# size, are upscaled (LANCZOS) to the target size and get the photo's full-resolution high-pass multiplied back in (mk()).
# All text, boards, ellipses, polygons and lines are drawn straight at the target size through SD, a thin ImageDraw
# wrapper that multiplies coordinates, widths and font sizes by the scale, so lettering is crisp, never upscaled.
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'assets', 'harbor', 'tex')
LIB = r'C:\Users\jayda\Downloads\Game Assets\Textures'
FD = r'C:\Windows\Fonts'
os.makedirs(OUT, exist_ok=True)
random.seed(7); np.random.seed(7)
QUALITY = 82

class DF:  # a font in DESIGN units; SD resolves it to a real font at target scale
    def __init__(s, name, size): s.name, s.size = name, size
def F(name, size): return DF(name, size)
IMPACT, BLACK, BOLD, STEN, COND = 'impact.ttf', 'ariblk.ttf', 'arialbd.ttf', 'STENCIL.TTF', 'FRAMDCN.TTF'
_fc = {}

class SD:
    """ImageDraw wrapper working in design units: coords, widths and font sizes are multiplied by S.
    Rectangles/ellipses use inclusive design pixel rects (x1,y1 included) like the original script."""
    def __init__(s, im, S): s.im, s.S, s.d = im, S, ImageDraw.Draw(im)
    def f(s, font):
        k = (font.name, round(font.size * s.S))
        if k not in _fc: _fc[k] = ImageFont.truetype(os.path.join(FD, font.name), k[1])
        return _fc[k]
    def _r(s, xy):
        S = s.S; x0, y0, x1, y1 = xy; return (x0 * S, y0 * S, (x1 + 1) * S - 1, (y1 + 1) * S - 1)
    def _p(s, pts): return [(x * s.S, y * s.S) for x, y in pts]
    def _w(s, w): return max(1, round(w * s.S))
    def rectangle(s, xy, fill=None, outline=None, width=1): s.d.rectangle(s._r(xy), fill=fill, outline=outline, width=s._w(width))
    def ellipse(s, xy, fill=None, outline=None, width=1): s.d.ellipse(s._r(xy), fill=fill, outline=outline, width=s._w(width))
    def polygon(s, pts, fill=None, outline=None): s.d.polygon(s._p(pts), fill=fill, outline=outline)
    def line(s, pts, fill=None, width=1):
        if isinstance(pts[0], (int, float)): pts = [(pts[i], pts[i + 1]) for i in range(0, len(pts), 2)]
        s.d.line(s._p(pts), fill=fill, width=s._w(width))
    def point(s, xy, fill=None): s.d.rectangle((xy[0] * s.S, xy[1] * s.S, (xy[0] + 1) * s.S - 1, (xy[1] + 1) * s.S - 1), fill=fill)
    def textlength(s, t, font): return s.d.textlength(t, font=s.f(font)) / s.S
    def text(s, xy, t, font=None, fill=None, anchor='la', stroke_width=0, stroke_fill=None):
        s.d.text((xy[0] * s.S, xy[1] * s.S), t, font=s.f(font), fill=fill, anchor=anchor, stroke_width=round(stroke_width * s.S), stroke_fill=stroke_fill)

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

def save(a, name, q=QUALITY):
    if os.environ.get('ONLY') and name not in os.environ['ONLY'].split(','): return   # ONLY=paint python tools/harbor_tex.py
    if isinstance(a, np.ndarray):
        im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA' if a.shape[-1] == 4 else 'RGB')
    else: im = a
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6, alpha_quality=100); print('wrote', name, im.size)

def to_im(a): return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
def to_a(im): return np.asarray(im.convert('RGB')).astype(np.float32) / 255

# ---- resolution helpers
def up(a, W, H):
    """LANCZOS upscale of a float HxWxC (or HxW) array to W x H, per channel in float mode"""
    if a.shape[1] == W and a.shape[0] == H: return a.astype(np.float32)
    if a.ndim == 2: return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((W, H), Image.LANCZOS))
    return np.stack([np.asarray(Image.fromarray(np.ascontiguousarray(a[..., c]).astype(np.float32), 'F').resize((W, H), Image.LANCZOS)) for c in range(a.shape[2])], -1)

def gblur(l, sigma):
    """wrap-around gaussian blur of a 2D float array (tiles stay seamless)"""
    r = max(1, int(sigma * 3)); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    o = np.zeros_like(l)
    for i, w in zip(range(-r, r + 1), k): o += np.roll(l, i, 1) * w
    l, o = o, np.zeros_like(l)
    for i, w in zip(range(-r, r + 1), k): o += np.roll(l, i, 0) * w
    return o

def detail(name, W, H, sigma, rot=False, k=1.0):
    """full-resolution high-pass of a photo map: lum / blurred lum, clamped, 1.0 = no change"""
    a = lib(name, W, H, ao=False)
    if rot: a = np.rot90(a).copy()
    l = lum(a)[..., 0]; f = np.clip(l / (gblur(l, sigma) + 1e-3), 0.6, 1.6)
    return ((f - 1) * k + 1)[..., None].astype(np.float32)

def mk(a, W, H, photo=None, rot=False, k=1.0):
    """structural design-res array -> target size (LANCZOS) with the photo's full-res detail multiplied back in"""
    S = W // a.shape[1]; o = up(a, W, H)
    if photo and S > 1: o = o * detail(photo, W, H, 1.5 * S, rot, k)
    return np.clip(o, 0, 1)

def streak_mask(h, w, n, top=0, length=(30, 120), width=(1, 4), alpha=(0.25, 0.55), seed=None):
    rs = random.Random(seed); m = np.zeros((h, w), np.float32)
    for _ in range(n):
        x = rs.randint(0, w - 1); y0 = top + rs.randint(-4, 10); L = rs.randint(*length); wd = rs.randint(*width); al = rs.uniform(*alpha)
        for y in range(max(0, y0), min(h, y0 + L)):
            f = 1 - (y - y0) / L; xx = int(x + math.sin(y * 0.05 + x) * 1.2)
            m[y, max(0, xx - wd // 2): xx + wd // 2 + 1] = np.maximum(m[y, max(0, xx - wd // 2): xx + wd // 2 + 1], al * f)
    return np.asarray(to_im(m).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32) / 255

def streaks(a, n, col, top=0, length=(30, 120), width=(1, 4), alpha=(0.25, 0.55), seed=None, S=1):
    """rust / grime runs dripping down from y = top (design units; the mask is built at design size and scaled by S)"""
    H, W = a.shape[:2]
    m = streak_mask(H // S, W // S, n, top, length, width, alpha, seed)
    if S > 1: m = np.clip(np.asarray(Image.fromarray(m, 'F').resize((W, H), Image.BICUBIC)), 0, 1)
    return a * (1 - m[..., None]) + np.array(col, np.float32) / 255 * m[..., None]

def text(d, xy, s, font, fill, anchor='mm', stroke=0, sfill=None, spacing=0):
    if spacing:
        x, y = xy; tw = sum(d.textlength(ch, font=font) for ch in s) + spacing * (len(s) - 1)
        x0 = x - tw / 2 if anchor[0] == 'm' else x
        for ch in s: d.text((x0, y), ch, font=font, fill=fill, anchor='l' + anchor[1], stroke_width=stroke, stroke_fill=sfill); x0 += d.textlength(ch, font=font) + spacing
    else: d.text(xy, s, font=font, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill)

def wear(im, k=0.25, seed=None, S=1):
    """chip a painted layer: multiply alpha by a noise mask (built at design size, scaled up)"""
    a = np.asarray(im).astype(np.float32) / 255; w, h = im.size
    n = tnoise(w // S, h // S, 32 if S > 1 else 8, 4, seed); keep = np.clip((n - k * 0.6) * (3.0 if S == 1 else 7.0), 0, 1)   # 0.8.0: finer chips, so lettering stays whole; steeper at PC res: crisp chips, not smeared blobs
    if S > 1: keep = np.clip(np.asarray(Image.fromarray(keep, 'F').resize((w, h), Image.BICUBIC)), 0, 1)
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
save(mk(q, 1024, 1024, 'Concrete047A'), 'quay')   # photo maps are 1K, so 1024 is their native detail

a = lib('Asphalt022', 512); a = tint(a, (92, 92, 94), 1.0, 1.4); a *= (0.9 + tnoise(512, 512, 4, 4, 13) * 0.18)[..., None]
a = mk(a, 1024, 1024, 'Asphalt022')
cr = Image.new('L', (1024, 1024), 0); dc = SD(cr, 2)
for _ in range(7):
    x, y = random.randint(0, 511), random.randint(0, 511); pts = [(x, y)]
    for _ in range(14): x += random.randint(-14, 14); y += random.randint(4, 20); pts.append((x, y))
    dc.line(pts, fill=150, width=2)
a *= 1 - (np.asarray(cr).astype(np.float32) / 255 * 0.6)[..., None]
save(a, 'asphalt')

# ground paint atlas (RGBA, 512 design -> 2048): rows of worn markings; UV rects are listed in harbor.js (PAINT)
PS = 4
pa = Image.new('RGBA', (512 * PS, 512 * PS), (0, 0, 0, 0)); dp = SD(pa, PS)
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
dp.rectangle((140, 380, 500, 500), outline=Y, width=10); dp.line((146, 384, 494, 496), fill=Y, width=9); dp.line((494, 384, 146, 496), fill=Y, width=9)  # keep-clear box
# 0.8.0: road paint wears off the high points of the asphalt: fine chips at full resolution, driven by broad traffic wear plus the asphalt photo's own grain, with tyre dirt in the colour
def road_wear(im, seed):
    a = np.asarray(im).astype(np.float32) / 255; h, w = a.shape[:2]
    g = lib('Asphalt022', w).mean(-1); lo = np.asarray(Image.fromarray(g, 'F').resize((w // 32, h // 32), Image.BOX).resize((w, h), Image.BICUBIC)); g = (g - lo); g = g / (g.std() + 1e-5)
    broad = tnoise(w, h, 10, 3, seed); fine = tnoise(w, h, 128, 4, seed + 1); d = tnoise(w, h, 24, 5, seed + 2)
    a[..., 3] *= np.clip(0.5 + ((broad - 0.27) * 3.2 + (fine - 0.5) * 1.5 + g * 0.11) * 3.0, 0, 1)
    a[..., :3] *= np.clip(0.86 + g * 0.05 - np.clip(0.55 - d, 0, 1) * 0.7, 0.35, 1)[..., None]
    return Image.fromarray((a * 255).astype(np.uint8), 'RGBA')
pa = road_wear(pa, 21); save(pa, 'paint')

# ---------------------------------------------------------------- containers: one 512 atlas per colour (-> 2048)
# side (0,0)-(512,256) for the 6.06 x 2.59 m long face; door end (0,256)-(256,512); roof (256,256)-(512,512)
CS = 4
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
    im = to_im(mk(A, 512 * CS, 512 * CS, 'Metal038')).convert('RGBA'); L = Image.new('RGBA', im.size, (0, 0, 0, 0)); dl = SD(L, CS)
    tc = (245, 245, 240, 255) if cn not in ('grey', 'yellow') else (30, 34, 44, 255)
    l1, l2 = LOGO[cn]
    text(dl, (256, 112 if l2 else 128), l1, F(IMPACT, 92), tc, spacing=4)
    if l2: text(dl, (256, 186), l2, F(BLACK, 38), tc, spacing=10)
    code = '%sU %06d %d' % ({'red': 'HFC', 'grey': 'HFC', 'blue': 'KSL', 'green': 'OBS', 'yellow': 'SRX', 'orange': 'PLC'}[cn], random.randint(100000, 999999), random.randint(0, 9))
    text(dl, (472, 30), code, F(BOLD, 15), tc, anchor='rm'); text(dl, (472, 48), '22G1', F(BOLD, 15), tc, anchor='rm')
    text(dl, (128, 296), code, F(BOLD, 13), tc); text(dl, (128, 314), '22G1  MAX GROSS 30480 KG', F(BOLD, 9), tc)
    dl.rectangle((150, 400, 236, 444), fill=(220, 220, 210, 255)); text(dl, (193, 414), 'CSC SAFETY', F(BOLD, 9), (30, 30, 30, 255)); text(dl, (193, 430), 'APPROVAL', F(BOLD, 9), (30, 30, 30, 255))
    if cn == 'blue': text(dl, (90, 210), 'B M', F(IMPACT, 44), (230, 40, 40, 235))   # a gang tag on one colour
    im.alpha_composite(wear(L, 0.12, 30 + ci, CS)); save(to_a(im), 'cont_' + cn)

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
save(mk(w, 2048, 2048, 'Metal038'), 'wh_wall')
# roof: corrugated, horizontal (photo is 1K, so 1024 is its native detail)
r = lib('CorrugatedSteel009', 512); r = tint(r, (120, 118, 112), 1.0, 1.2); r = streaks(np.rot90(r).copy(), 30, (100, 60, 34), seed=42)
save(mk(r, 1024, 1024, 'CorrugatedSteel009', rot=True), 'roof')
# roller door 256 x 512 design (3.5 m x 4.4 m): slats, hazard foot, stencil -> 1024 x 2048
RS = 4
rd = tint(lib('Metal038', 256, 512), (150, 160, 170), 1.0, 0.8)
yy = np.arange(512); rd *= np.where((yy % 16) < 3, 0.62, np.where((yy % 16) < 6, 1.15, 1.0))[:, None, None]
rd[480:] = 0.1; im = to_im(mk(rd, 256 * RS, 512 * RS, 'Metal038')).convert('RGBA'); dr = SD(im, RS)
for i in range(-40, 300, 36): dr.polygon([(i, 512), (i + 18, 512), (i + 50, 480), (i + 32, 480)], fill=(230, 180, 30, 255))
dr.rectangle((110, 440, 146, 452), fill=(40, 40, 40, 255))
L = Image.new('RGBA', im.size, (0, 0, 0, 0)); dl = SD(L, RS); text(dl, (128, 300), 'KEEP', F(STEN, 52), (230, 230, 220, 255)); text(dl, (128, 356), 'CLEAR', F(STEN, 52), (230, 230, 220, 255))
im.alpha_composite(wear(L, 0.4, 44, RS)); a = streaks(to_a(im), 18, (100, 60, 40), seed=45, S=RS); save(a, 'rdoor')
# industrial window 256 design: steel frame, 4 x 3 panes, sky reflection, a broken pane or two -> 1024
wi = np.zeros((256, 256, 3), np.float32); yy = np.linspace(0, 1, 256)[:, None]
sky = np.array((150, 182, 210)) / 255 * (1 - yy) + np.array((52, 70, 88)) / 255 * yy
wi = np.broadcast_to(sky[:, None, :], (256, 256, 3)).copy()
for k in range(-256, 256, 60):
    for t in range(14):
        idx = np.arange(256); yv = idx; xv = idx + k + t
        ok = (xv >= 0) & (xv < 256); wi[yv[ok], xv[ok]] += 0.08
wi *= (0.85 + tnoise(256, 256, 6, 3, 50) * 0.25)[..., None]
for c in range(5): x0 = int(c * 255 / 4); wi[:, max(0, x0 - 5):x0 + 5] = 0.2
for rr in range(4): y0 = int(rr * 255 / 3); wi[max(0, y0 - 5):y0 + 5] = 0.2
wi[90:165, 70:122] = 0.05; wi[180:250, 200:250] *= 0.4
save(mk(wi, 1024, 1024), 'window')

# ---------------------------------------------------------------- steel personnel door (NEW 'sdoor'): 1.0 m x 2.1 m, the whole texture
# design 256 x 512 -> 1024 x 2048. Lever handle + lock on the right edge at 1.0 m (y = 512 - 1.0/2.1*512 ~ 268).
DS = 4
sd = tint(lib('Metal038', 256, 512), (108, 124, 112), 1.0, 0.5)
yv = np.linspace(0, 1, 512)[:, None, None]; sd *= 1 + (0.5 - yv) * 0.08
sd[:, :4] *= 0.78; sd[:, -4:] *= 0.78; sd[:4] *= 0.78; sd[-4:] *= 0.7                       # door skin edge rolls
sd *= (0.94 + tnoise(256, 512, 5, 4, 120) * 0.1)[..., None]
sd = streaks(sd, 14, (70, 62, 48), top=20, length=(40, 220), alpha=(0.1, 0.3), seed=121)
dirt = np.clip((np.linspace(0, 1, 512) - 0.78) / 0.22, 0, 1)[:, None] ** 1.5; sd *= 1 - dirt[..., None] * 0.28    # kick-zone grime
sd = mk(sd, 256 * DS, 512 * DS, 'Metal038')
im = to_im(sd).convert('RGBA'); dd = SD(im, DS)
def panel(r):   # recessed pressed panel: dark top/left lip, light bottom/right lip, shaded field
    x0, y0, x1, y1 = r
    dd.rectangle(r, fill=(72, 88, 78, 255)); dd.rectangle((x0 + 3, y0 + 3, x1 - 3, y1 - 3), fill=(96, 112, 100, 255))
    dd.line([(x0, y0), (x1, y0)], fill=(52, 64, 56, 255), width=3); dd.line([(x0, y0), (x0, y1)], fill=(52, 64, 56, 255), width=3)
    dd.line([(x0, y1), (x1, y1)], fill=(142, 158, 146, 255), width=3); dd.line([(x1, y0), (x1, y1)], fill=(142, 158, 146, 255), width=3)
    dd.rectangle((x0 + 7, y0 + 7, x1 - 7, y1 - 7), outline=(88, 104, 92, 255), width=1)
panel((34, 196, 222, 248)); panel((34, 306, 222, 440))
# wired-glass window, upper third: glass is drawn on its own small layer so the wire mesh is clipped to the pane
dd.rectangle((56, 34, 200, 142), fill=(44, 52, 48, 255))
gl = Image.new('RGBA', (132 * DS, 96 * DS), (150, 170, 172, 255)); dg = SD(gl, DS)
dg.polygon([(8, 96), (56, 0), (76, 0), (28, 96)], fill=(188, 206, 208, 255)); dg.polygon([(88, 96), (114, 14), (124, 14), (98, 96)], fill=(188, 206, 208, 255))
for i in range(-96, 132, 12):
    dg.line([(i, 0), (i + 96, 96)], fill=(84, 98, 96, 255), width=0.6); dg.line([(i + 96, 0), (i, 96)], fill=(84, 98, 96, 255), width=0.6)
im.alpha_composite(gl, (62 * DS, 40 * DS))
dd.rectangle((62, 40, 193, 135), outline=(36, 42, 40, 255), width=2)
dd.line([(56, 142), (200, 142)], fill=(130, 140, 134, 255), width=2)                                   # sill highlight
for (sx, sy) in ((59, 37), (197, 37), (59, 139), (197, 139)): dd.ellipse((sx - 2, sy - 2, sx + 2, sy + 2), fill=(110, 116, 112, 255))
# STAFF ONLY plate
dd.rectangle((78, 158, 178, 184), fill=(238, 236, 228, 255), outline=(190, 30, 34, 255), width=2); text(dd, (128, 172), 'STAFF ONLY', F(IMPACT, 15), (190, 30, 34, 255), spacing=1)
# lever handle + lock at 1.0 m on the right edge
dd.rectangle((206, 244, 240, 306), fill=(150, 154, 150, 255), outline=(78, 82, 80, 255), width=1)         # escutcheon plate
dd.ellipse((216, 252, 232, 268), fill=(190, 194, 190, 255), outline=(70, 74, 72, 255), width=1)           # rose
dd.rectangle((176, 256, 226, 264), fill=(196, 200, 196, 255), outline=(74, 78, 76, 255), width=1)         # lever arm pointing hinge-side
dd.ellipse((172, 254, 182, 266), fill=(196, 200, 196, 255), outline=(74, 78, 76, 255), width=1)           # lever tip
dd.line([(178, 258), (224, 258)], fill=(235, 238, 235, 255), width=1)                                      # lever highlight
dd.ellipse((218, 280, 230, 292), fill=(176, 160, 96, 255), outline=(70, 66, 40, 255), width=1)          # lock cylinder
dd.rectangle((223, 282, 224, 290), fill=(40, 36, 24, 255))                                                  # keyway
# hinges on the left edge, kick plate with screws
for hy in (60, 250, 430): dd.rectangle((0, hy, 8, hy + 26), fill=(70, 78, 72, 255)); dd.line([(0, hy + 13), (8, hy + 13)], fill=(40, 46, 42, 255), width=1)
dd.rectangle((14, 454, 242, 500), fill=(138, 142, 140, 255), outline=(70, 74, 72, 255), width=2)
for sx in (22, 234):
    for sy in (462, 492): dd.ellipse((sx - 2, sy - 2, sx + 2, sy + 2), fill=(96, 100, 98, 255))
dd.line([(14, 456), (242, 456)], fill=(180, 184, 182, 255), width=1)
sdoor = to_a(im)
sdoor = streaks(sdoor, 10, (84, 70, 50), top=180, length=(30, 140), alpha=(0.08, 0.22), seed=122, S=DS)
sdoor *= (1 - np.clip((np.linspace(0, 1, 512 * DS) - 0.9) / 0.1, 0, 1) ** 2 * 0.25)[:, None, None]
save(sdoor, 'sdoor')

# ---------------------------------------------------------------- signs atlas (512 design -> 2048): rects listed in harbor.js (SIGN)
SS = 4
sg = Image.new('RGB', (512 * SS, 512 * SS), (30, 30, 30)); ds = SD(sg, SS)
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
# 11: no entry (416,416)-(512,512)
board((416, 416, 511, 511), (240, 240, 236)); ds.ellipse((424, 424, 503, 503), fill=(200, 30, 36)); ds.rectangle((436, 456, 491, 471), fill=(250, 250, 250))
s = to_a(sg); s *= up(0.9 + tnoise(512, 512, 8, 3, 60) * 0.12, 512 * SS, 512 * SS)[..., None]; s = streaks(s, 30, (110, 70, 40), top=0, length=(10, 40), alpha=(0.1, 0.3), seed=61, S=SS)
save(s, 'signs')

# decals (RGBA 512 design -> 2048): hull name (0,0)-(512,96), port of registry (0,96)-(512,144), draft marks (0,144)-(64,512), graffiti (64,144)-(320,320)
dc = Image.new('RGBA', (512 * SS, 512 * SS), (0, 0, 0, 0)); dd = SD(dc, SS)
text(dd, (256, 48), 'MERIDIAN STAR', F(IMPACT, 70), (245, 245, 240, 255), spacing=5)
text(dd, (256, 120), 'PORT HALCYON', F(BOLD, 34), (245, 245, 240, 255), spacing=8)
for i, yv in enumerate(range(160, 512, 58)): text(dd, (6, yv), str(8 - i) + 'M' if i % 2 == 0 else '', F(BOLD, 26), (245, 245, 240, 255), anchor='lm'); dd.rectangle((48, yv - 2, 62, yv + 2), fill=(245, 245, 240, 255))
text(dd, (192, 210), 'BLACK', F(IMPACT, 56), (40, 220, 90, 255), stroke=3, sfill=(10, 10, 10, 255)); text(dd, (192, 272), 'MERIDIAN', F(IMPACT, 56), (240, 40, 140, 255), stroke=3, sfill=(10, 10, 10, 255))
text(dd, (416, 230), 'BM', F(IMPACT, 110), (250, 250, 250, 230), stroke=4, sfill=(220, 30, 30, 255))
save(dc, 'decals')

# ---------------------------------------------------------------- ship
# hull tile 512 x 256 design (-> 2048 x 1024): 8 m wide x 4.2 m tall (y -1.2 .. 3.0): red boot-top below 0.25, white line, navy topsides
HS = 4
H = tint(lib('MetalPlates013', 512, 256), (44, 62, 102), 1.0, 0.7)
yv = np.arange(256); boot = 256 - int(256 * (0.35 / 4.2)) - 40
H[boot:] = H[boot:] / max(H[boot:].mean(), 1e-3) * np.array((140, 40, 32)) / 255 * 0.8
H[boot - 4:boot] = 0.85
for yy in (60, 130): H[yy:yy + 2] *= 0.6
for xx in range(0, 512, 128): H[:, xx:xx + 2] *= 0.6
H[:8] = H[:8] * 0.5 + 0.4                                                     # white gunwale
H = mk(H, 512 * HS, 256 * HS, 'MetalPlates013')
H = streaks(H, 40, (120, 62, 32), top=8, length=(30, 160), seed=80, S=HS); H = streaks(H, 16, (120, 62, 32), top=60, length=(20, 80), seed=81, S=HS)
save(H, 'hull')
# wheelhouse 512 x 256 design = 10 m x 5.95 m (deck 3.05 .. 9): two decks, portholes low, a window band high (-> 2048 x 1024)
WP = 'PaintedPlaster001' if os.path.isdir(os.path.join(LIB, 'PaintedPlaster001')) else 'Metal038'
S_ = tint(lib(WP, 512, 256), (226, 224, 214), 1.0, 0.6)
im = to_im(mk(S_, 512 * HS, 256 * HS, WP)); dw = SD(im, HS)
for xx in range(40, 512, 64): dw.ellipse((xx - 13, 150, xx + 13, 176), fill=(40, 50, 60), outline=(150, 150, 150), width=3); dw.ellipse((xx - 6, 155, xx + 2, 163), fill=(140, 170, 200))
for xx in range(16, 500, 62): dw.rectangle((xx, 26, xx + 52, 76), fill=(30, 46, 66), outline=(60, 60, 60), width=3); dw.polygon([(xx + 4, 70), (xx + 30, 30), (xx + 40, 30), (xx + 14, 70)], fill=(80, 110, 140))
dw.rectangle((0, 110, 511, 116), fill=(150, 150, 146)); dw.rectangle((0, 0, 511, 6), fill=(60, 60, 60))
S_ = streaks(to_a(im), 40, (120, 70, 40), top=80, length=(20, 90), seed=82, S=HS); S_ = streaks(S_, 20, (120, 70, 40), top=180, length=(20, 70), seed=83, S=HS); save(S_, 'wheel')
dk = tint(lib('MetalPlates006', 256), (70, 104, 70), 1.0, 1.1); dk = mk(dk, 1024, 1024, 'MetalPlates006'); dk = streaks(dk, 10, (90, 60, 40), seed=84, S=4); save(dk, 'deck')

# ---------------------------------------------------------------- generic materials (photo maps are 1K: 1024 is their native detail)
save(lib('Planks037A', 1024), 'planks')
save(tint(lib('brown_planks_05', 1024), (150, 112, 70), 1.0, 1.1), 'pallet')
save(lib('Bricks105', 1024), 'brick')
ys = tint(lib('Metal038', 1024), (226, 170, 34), 1.0, 0.9); ys = streaks(ys, 16, (110, 70, 40), seed=85, S=4); save(ys, 'ysteel')
save(tint(lib('Metal038', 1024), (74, 80, 88), 1.0, 1.0), 'steel')
save(lib('Rust009', 1024), 'rust')
cw = tint(lib('Concrete036', 512, 1024), (150, 146, 136), 1.0, 1.2); yv = np.linspace(0, 1, 1024)[:, None]
alg = np.clip((yv - 0.55) * 3, 0, 1); cw = cw * (1 - alg[..., None] * 0.6) + np.array((40, 60, 40)) / 255 * alg[..., None] * 0.6; save(cw, 'quaywall')
fc = Image.open(os.path.join(LIB, 'Fence007A', 'Fence007A_1K-JPG_Color.jpg')).convert('RGB').resize((1024, 1024), Image.LANCZOS)
fo = Image.open(os.path.join(LIB, 'Fence007A', 'Fence007A_1K-JPG_Opacity.jpg')).convert('L').resize((1024, 1024), Image.LANCZOS)
fc.putalpha(fo); save(fc, 'fence', 88)
gr = lib('MetalWalkway010', 1024); save(gr, 'grate')
save(tint(lib('Concrete034', 1024), (196, 192, 182), 1.0, 1.0), 'conc')
for fn in ('Facade021A', 'Facade024A', 'Facade012'): save(lib(fn, 512, 1024, ao=False), 'fac_' + fn[-3:].lower())

# ---------------------------------------------------------------- water, sky, skyline
n1 = tnoise(512, 512, 4, 5, 90); n2 = np.asarray(Image.fromarray(tnoise(512, 128, 8, 3, 91)).resize((512, 512), Image.BICUBIC))
wv = np.stack([n1 * 0.5 + n2 * 0.5] * 3, -1)
water = np.array((28, 92, 120)) / 255 * (0.75 + wv * 0.5)
hl = np.clip((n2 - 0.72) * 5, 0, 1)[..., None]; water = water * (1 - hl * 0.5) + np.array((200, 225, 235)) / 255 * hl * 0.5
save(water, 'water')
yy = np.linspace(0, 1, 512)[:, None]
yk = yy ** 1.6
skyc = np.array((52, 112, 196)) / 255 * (1 - yk) + np.array((192, 212, 226)) / 255 * yk
sky = np.broadcast_to(skyc[:, None, :], (512, 1024, 3)).copy()
c1 = np.asarray(Image.fromarray(tnoise(1024, 256, 8, 5, 95)).resize((1024, 512), Image.BICUBIC)).astype(np.float32)
band = np.clip(1 - np.abs(yy - 0.62) * 2.6, 0, 1)
cl = np.clip((c1 - 0.52) * 4.0, 0, 1) * band
sh = np.clip((np.roll(c1, -12, 0) - 0.52) * 4.0, 0, 1) * band
col = np.array((252, 252, 250)) / 255 * (1 - 0.25 * np.clip(sh - cl * 0.5, 0, 1)[..., None]) * (0.86 + 0.14 * (1 - yy))[..., None]
sky = sky * (1 - cl[..., None] * 0.92) + col * cl[..., None] * 0.92
save(sky, 'sky')
# skyline ring (512 x 128 design -> 1024 x 256, RGBA): hills, towers, cranes, hazy blue
sk = Image.new('RGBA', (1024, 256), (0, 0, 0, 0)); dk2 = SD(sk, 2)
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

# ---------------------------------------------------------------- crates (256 design -> 1024): plank face, dark battens round the edge, a brace, stencil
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
    im = to_im(mk(c, 1024, 1024, 'brown_planks_05')).convert('RGBA'); L = Image.new('RGBA', im.size, (0, 0, 0, 0)); dl = SD(L, 4)
    tc = (24, 22, 20, 235) if nm != 'crate2' else (236, 232, 210, 235)
    text(dl, (128, 112), words[0], F(STEN, 40), tc); text(dl, (128, 152), words[1], F(BOLD, 15), tc)
    im.alpha_composite(wear(L, 0.2, 99, 4)); save(to_a(im), nm)

# fuel tank shell (512 x 256 design -> 2048 x 1024 = one wrap round a 9 m tank): white paint, weld rings, rust runs, company band
tk = tint(lib('Metal038', 512, 256), (222, 222, 214), 1.0, 0.7)
for yv in (60, 120, 180): tk[yv:yv + 2] *= 0.7
for xv in range(0, 512, 85): tk[:, xv:xv + 2] *= 0.75
tk[20:44] = tk[20:44] * 0.3 + np.array((22, 52, 110)) / 255 * 0.7
tk = mk(tk, 2048, 1024, 'Metal038')
im = to_im(streaks(tk, 50, (130, 80, 40), top=0, length=(40, 200), seed=101, S=4)).convert('RGBA'); dl = SD(im, 4)
for xc in (128, 384): text(dl, (xc, 32), 'HALCYON FUEL', F(IMPACT, 20), (245, 245, 240, 255), spacing=2)
text(dl, (256, 150), 'No. 2', F(IMPACT, 40), (22, 52, 110, 255))
save(to_a(im), 'tank')

print('done')
