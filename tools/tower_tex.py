# Steel Badge, Tower Siege (Episode 2): surfaces, signs, screens and the sunset sky. Photo surfaces are CC0 ambientCG / Poly Haven, taken with
# their own normal and roughness maps; signs, screens, lift doors and deposit boxes are drawn over photo metal.
# python tools/tower_tex.py        (ONLY=signs,sky python tools/tower_tex.py redoes just those)
import os, random
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); OUT = os.path.join(ROOT, 'assets', 'tower', 'tex'); os.makedirs(OUT, exist_ok=True)
LIB = r'C:\Users\jayda\Downloads\Game Assets\Textures'; ONLY = [s for s in os.environ.get('ONLY', '').split(',') if s]
want = lambda n: not ONLY or n in ONLY
rs = np.random.RandomState(5); random.seed(5)
def src(d, *keys):
    p = os.path.join(LIB, d); return next((os.path.join(p, f) for f in sorted(os.listdir(p)) if f.lower().endswith(('.jpg', '.png')) and any(k.lower() in f.lower() for k in keys)), None)
def img(d, keys, w, h=None, mode='RGB'):
    f = src(d, *keys); return None if f is None else np.asarray(Image.open(f).convert(mode).resize((w, h or w), Image.LANCZOS)).astype(np.float32) / 255
def save(a, n, q=88):
    im = a if isinstance(a, Image.Image) else Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)); im.save(os.path.join(OUT, n + '.webp'), quality=q, method=5, alpha_quality=100); print(n, im.size, os.path.getsize(os.path.join(OUT, n + '.webp')) // 1024, 'KB')
def surf(name, d, w, tint=(1, 1, 1), con=1.0, rough=(0.0, 1.0), h=None):
    if not want(name): return
    c = img(d, ('Color', '_diff'), w, h); m = c.mean((0, 1)); save(np.clip((c - m) * con + m, 0, 1) * np.array(tint), name)
    n = img(d, ('NormalGL', 'nor_gl'), w, h)
    if n is not None: save(n, name + '_n', 90)
    r = img(d, ('Roughness', '_rough'), w // 2, h and h // 2, 'L')
    if r is not None: lo, hi = np.percentile(r, 2), np.percentile(r, 98); r = rough[0] + np.clip((r - lo) / max(1e-3, hi - lo), 0, 1) * (rough[1] - rough[0]); save(np.repeat(r[..., None], 3, 2), name + '_r', 85)
F = lambda s, f='impact.ttf': ImageFont.truetype(os.path.join(r'C:\Windows\Fonts', f), s)
def text(d, xy, s, f, fill, sp=0):
    if not sp: d.text(xy, s, font=f, fill=fill, anchor='mm'); return
    ws = [d.textlength(c, font=f) for c in s]; x = xy[0] - (sum(ws) + sp * (len(s) - 1)) / 2
    for c, w in zip(s, ws): d.text((x + w / 2, xy[1]), c, font=f, fill=fill, anchor='mm'); x += w + sp

surf('stone', 'Tiles141', 2048, (0.97, 0.95, 0.92), 0.8, (0.08, 0.34))        # polished lobby floor
surf('stonewall', 'Tiles139', 1024, (1.08, 1.02, 0.95), 0.9, (0.2, 0.5))
surf('darkstone', 'Tiles138', 1024, (0.8, 0.82, 0.9), 1.0, (0.1, 0.35))
surf('panel', 'dark_paneled_wood', 1024, (1.5, 1.35, 1.25), 1.0, (0.25, 0.55))
surf('wood', 'WoodFloor064', 1024, (1.15, 1.05, 0.95), 1.0, (0.2, 0.45))
surf('carpet', 'Fabric086', 1024, (0.27, 0.36, 0.52), 1.6, (0.85, 1.0))
surf('plaster', 'PaintedPlaster017', 1024, (1.2, 1.18, 1.12), 1.0, (0.6, 0.9))
surf('gravel', 'Gravel043', 1024, (1.15, 1.1, 1.05), 1.0, (0.7, 1.0))
surf('roofconc', 'Concrete034', 1024, (0.86, 0.84, 0.82), 1.3, (0.55, 0.9))
surf('brushed', 'Metal032', 1024, (1.0, 1.0, 1.0), 1.0, (0.25, 0.5))
for n, d in (('fac_a', 'Facade021A'), ('fac_b', 'Facade022A'), ('fac_c', 'Facade023A'), ('fac_d', 'Facade024A'), ('fac_e', 'Facade017')): surf(n, d, 1024, (1.35, 1.25, 1.15), 1.1, (0.15, 0.7))

if want('liftdoor'):   # two brushed leaves, a centre seam, an engraved bank crest line
    b = img('Metal032', ('Color',), 1024); b = b.mean(-1, keepdims=True); st = rs.rand(1024, 1)[..., None].repeat(1, 1); b = np.repeat(b * 0.5 + 0.38, 3, 2) * np.array((1.0, 0.97, 0.9)); b *= 0.93 + 0.14 * np.repeat(rs.rand(1, 1024), 1024, 0)[..., None]
    im = Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
    d.rectangle((509, 0, 515, 1024), fill=(20, 20, 22, 255))
    for x0 in (40, 552): d.rectangle((x0, 40, x0 + 432, 984), outline=(60, 54, 44, 170), width=4); d.rectangle((x0 + 5, 45, x0 + 437, 989), outline=(255, 246, 220, 90), width=2); d.line((x0, 420, x0 + 432, 420), fill=(176, 136, 60, 255), width=10); d.line((x0, 442, x0 + 432, 442), fill=(176, 136, 60, 255), width=3)
    save(im, 'liftdoor')
if want('boxes'):   # a wall of safe-deposit boxes: 8 x 12 numbered doors in photo steel
    W, H = 1536, 1536; b = img('Metal032', ('Color',), W).mean(-1, keepdims=True); im = Image.fromarray((np.clip(np.repeat(b * 0.7 + 0.18, 3, 2) * np.array((1.02, 0.95, 0.8)), 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA'); hgt = np.zeros((H, W), np.float32); n = 201; cw, ch = W // 8, H // 12; f = F(26, 'arialbd.ttf')
    for r in range(12):
        for c in range(8):
            x, y = c * cw, r * ch; k = random.randint(-14, 14); d.rectangle((x + 4, y + 4, x + cw - 5, y + ch - 5), fill=(128 + k, 118 + k, 96 + k, 70)); d.rectangle((x + 1, y + 1, x + cw - 2, y + ch - 2), outline=(26, 22, 18, 255), width=4); d.line((x + 6, y + 7, x + cw - 7, y + 7), fill=(255, 245, 215, 120), width=2)
            for kx in (0.38, 0.62): X, Y = x + cw * kx, y + ch * 0.64; d.ellipse((X - 11, Y - 11, X + 11, Y + 11), fill=(186, 146, 66, 255), outline=(50, 38, 18, 255), width=2); d.rectangle((X - 2, Y - 7, X + 2, Y + 7), fill=(24, 18, 10, 255))
            d.rounded_rectangle((x + cw / 2 - 34, y + 18, x + cw / 2 + 34, y + 50), 4, fill=(196, 160, 84, 255), outline=(60, 44, 20, 255)); d.text((x + cw / 2, y + 34), str(n), font=f, fill=(30, 22, 10, 255), anchor='mm'); n += 1; hgt[y + 6:y + ch - 6, x + 6:x + cw - 6] = 1
    save(im, 'boxes'); h = np.asarray(Image.fromarray(hgt, 'F').filter(ImageFilter.GaussianBlur(2))) if False else hgt
    dx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * 0.6; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.6; z = 1 / np.sqrt(1 + dx * dx + dy * dy); save(np.stack([dx * z, dy * z, z], -1) * 0.5 + 0.5, 'boxes_n', 90)
if want('ceiling'):   # 0.6 m mineral tiles in a steel grid; the glow map marks the light panels (one tile in 4 x 2)
    N = 1024; p = img('PaintedPlaster017', ('Color',), N).mean(-1, keepdims=True); sp = (rs.rand(N, N, 1) > 0.965) * 0.10; a = np.repeat(np.clip(p * 0.35 + 0.52 - sp, 0, 1), 3, 2); im = Image.fromarray((a * 255).astype(np.uint8)); d = ImageDraw.Draw(im); g = Image.new('RGB', (N, N)); e = ImageDraw.Draw(g); c = N // 4
    for i in range(4):
        for j in range(4):
            d.rectangle((i * c, j * c, i * c + c - 1, j * c + c - 1), outline=(176, 176, 172), width=6); d.rectangle((i * c + 6, j * c + 6, i * c + c - 7, j * c + c - 7), outline=(120, 120, 116), width=2)
            if (i, j) in ((1, 0), (3, 2)): d.rectangle((i * c + 12, j * c + 12, i * c + c - 13, j * c + c - 13), fill=(255, 250, 238)); e.rectangle((i * c + 12, j * c + 12, i * c + c - 13, j * c + c - 13), fill=(255, 238, 208))
    save(im, 'ceiling'); save(g, 'ceiling_e')
if want('signs'):   # atlas 2048 x 2048 on a 512 grid (rects in tower.js SIGN)
    S = 4; im = Image.new('RGBA', (512 * S, 512 * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); R = lambda *r: tuple(v * S for v in r); NAVY, GOLD, WHT = (16, 28, 52, 255), (206, 164, 82, 255), (244, 242, 234, 255)
    text(d, (256 * S, 36 * S), 'HALCYON TRUST', F(46 * S, 'georgiab.ttf'), GOLD, 3 * S)                                     # 0,0-512,72 cut-out letters
    d.rectangle(R(0, 80, 256, 144), fill=NAVY); text(d, (128 * S, 112 * S), 'TRADING FLOOR', F(22 * S, 'georgiab.ttf'), WHT, S); d.rectangle(R(4, 84, 252, 140), outline=GOLD, width=S)
    d.rectangle(R(256, 80, 512, 144), fill=NAVY); text(d, (384 * S, 112 * S), 'DEPOSIT VAULT', F(22 * S, 'georgiab.ttf'), WHT, S); d.rectangle(R(260, 84, 508, 140), outline=GOLD, width=S)
    d.rectangle(R(0, 152, 128, 184), fill=(18, 116, 62, 255)); text(d, (64 * S, 168 * S), 'EXIT', F(26 * S, 'arialbd.ttf'), WHT, 3 * S)
    d.rectangle(R(128, 152, 320, 184), fill=(196, 150, 20, 255)); text(d, (224 * S, 168 * S), 'ROOF ACCESS', F(22 * S), (20, 18, 14, 255), S)
    d.rectangle(R(320, 152, 384, 216), fill=NAVY); text(d, (352 * S, 184 * S), '41', F(46 * S, 'georgiab.ttf'), GOLD); d.rectangle(R(384, 152, 448, 216), fill=NAVY); text(d, (416 * S, 184 * S), 'L', F(46 * S, 'georgiab.ttf'), GOLD); d.rectangle(R(448, 152, 512, 216), fill=NAVY); text(d, (480 * S, 184 * S), 'R', F(46 * S, 'georgiab.ttf'), GOLD)
    d.rectangle(R(0, 192, 128, 256), fill=(190, 26, 30, 255)); text(d, (64 * S, 212 * S), 'NO ENTRY', F(22 * S), WHT, S); text(d, (64 * S, 238 * S), 'ROTOR DANGER', F(17 * S), WHT, S)
    d.rectangle(R(128, 192, 316, 256), fill=(24, 26, 30, 255)); text(d, (222 * S, 212 * S), 'RECEPTION', F(24 * S, 'georgiab.ttf'), GOLD, S); text(d, (222 * S, 238 * S), 'All Visitors Must Sign In', F(12 * S, 'georgia.ttf'), WHT)
    for i, (a, c) in enumerate((('PORT HALCYON', (30, 60, 110)), ('SUNWAVE', (220, 120, 30)), ('ORCA BAY', (20, 100, 80)))):                   # rooftop billboards y 264-328
        d.rectangle(R(i * 170, 264, i * 170 + 166, 328), fill=c + (255,)); text(d, ((i * 170 + 83) * S, 296 * S), a, F(26 * S), WHT, S)
    save(im, 'signs', 92)
if want('helipad'):   # worn H, ring and chevrons over photo concrete
    N = 2048; c = img('Concrete034', ('Color',), N); m = c.mean((0, 1)); c = np.clip((c - m) * 1.6 + 0.30, 0, 1) * np.array((0.96, 0.99, 1.04)); L = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(L); W, Y = (232, 230, 222, 255), (222, 172, 36, 255); q = N / 2
    d.ellipse((q - 900, q - 900, q + 900, q + 900), outline=W, width=60); d.ellipse((q - 760, q - 760, q + 760, q + 760), outline=Y, width=26)
    d.rectangle((q - 330, q - 440, q - 190, q + 440), fill=W); d.rectangle((q + 190, q - 440, q + 330, q + 440), fill=W); d.rectangle((q - 200, q - 70, q + 200, q + 70), fill=W)
    l = np.asarray(L).astype(np.float32) / 255; g = img('Asphalt022', ('Color',), N).mean(-1); g = (g - np.asarray(Image.fromarray(g, 'F').resize((64, 64), Image.BOX).resize((N, N), Image.BICUBIC))); g /= g.std(); b = np.asarray(Image.fromarray(rs.rand(24, 24).astype(np.float32), 'F').resize((N, N), Image.BICUBIC))
    al = l[..., 3] * np.clip(0.5 + ((b - 0.2) * 3 + g * 0.12) * 2.5, 0, 1) * 0.94; save(c * (1 - al[..., None]) + l[..., :3] * (0.88 + g[..., None] * 0.04) * al[..., None], 'helipad')
if want('screens'):   # 4 x 4 trading screens (glow): price charts, tickers, tables
    N = 1024; im = Image.new('RGB', (N, N), (4, 8, 16)); d = ImageDraw.Draw(im); c = N // 4; f, f2 = F(15, 'consola.ttf'), F(22, 'consolab.ttf')
    for i in range(16):
        x, y = (i % 4) * c, (i // 4) * c; d.rectangle((x, y, x + c - 1, y + c - 1), fill=(6, 12, 24)); d.rectangle((x, y, x + c, y + 26), fill=(18, 44, 84)); d.text((x + 8, y + 2), random.choice(['HLC', 'ORCA', 'SNWV', 'PLCN', 'KSTL', 'MRDN']) + f' {random.uniform(8, 420):.2f}', font=f2, fill=(230, 236, 244)); up = random.random() < 0.45; col = (60, 224, 130) if up else (255, 82, 74)
        if i % 3 == 0:
            for r in range(12): v = random.uniform(-4, 4); d.text((x + 8, y + 34 + r * 18), f'{random.choice(["HLC","ORC","SNW","PLC","KST","MRD"])}  {random.uniform(5, 400):7.2f}  {v:+.2f}%', font=f, fill=(70, 224, 140) if v > 0 else (255, 96, 86))
        elif i % 3 == 1:
            v = 120.0; P = []
            for k in range(0, c - 16, 6): v = float(np.clip(v + random.gauss(-1.0 if up else 1.0, 9), 40, c - 20)); P.append((x + 8 + k, y + v))
            for k in range(1, 6): d.line((x, y + 26 + k * 38, x + c, y + 26 + k * 38), fill=(20, 34, 56))
            d.polygon(P + [(P[-1][0], y + c - 4), (P[0][0], y + c - 4)], fill=tuple(v // 5 for v in col)); d.line(P, fill=col, width=4)
        else:
            v = 130.0
            for k in range(12, c - 12, 14): o = v; v = float(np.clip(v + random.gauss(0, 16), 50, c - 30)); q = (60, 224, 130) if v < o else (255, 82, 74); d.line((x + k + 4, y + min(o, v) - 12, x + k + 4, y + max(o, v) + 12), fill=q, width=2); d.rectangle((x + k, y + min(o, v), x + k + 8, y + max(o, v) + 2), fill=q)
        d.rectangle((x, y, x + c - 1, y + c - 1), outline=(0, 0, 0), width=4)
    save(im, 'screens', 92)
if want('sky'):   # the photographed city sunset: horizon up, plus 6 degrees below it; stored as sRGB of linear / K
    import cv2
    a = cv2.imread(os.path.join(LIB, 'HDRI', 'Poly Haven', 'sunset_jhbcentral_4k.hdr'), cv2.IMREAD_UNCHANGED)[..., ::-1].astype(np.float32); H, W = a.shape[:2]; K = 2.2
    print('zenith', a[:150].mean((0, 1)), 'horizon', np.median(a[int(H * .44):int(H * .49)].reshape(-1, 3), 0))
    lum = a.mean(-1, keepdims=True); a = np.clip(lum + (a - lum) * 1.45, 0, None)      # a richer sunset than the flat capture
    v = np.linspace(0, 1, H)[:, None]; warm = np.exp(-((v - 0.47) / 0.10) ** 2)[..., None]; a = a * (1 + warm * (np.array((1.30, 0.98, 0.76)) - 1) * 0.8)
    s = np.clip(a[:H // 2] / K, 0, 1); s = np.where(s < 0.0031308, s * 12.92, 1.055 * s ** (1 / 2.4) - 0.055); s = s + (rs.rand(*s.shape) - 0.5) / 255; save(s, 'sky', 93)
