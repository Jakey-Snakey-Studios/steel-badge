# Steel Badge 0.11.0: relief, shine and colour for the officer, the badge, the gunship, the vault and the lobby (Review 8 notes).
#   python tools/polish_tex.py [only,these]
# The officer's own relief and shine maps come out of the Mixamo FBX (the first build dropped them); the gunship's are worked out from its photo paint.
import os, sys, io, json, struct, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); LIB = r'C:\Users\jayda\Downloads\Game Assets'; TT = os.path.join(LIB, 'Textures')
CAST, TEX = os.path.join(ROOT, 'assets', 'cast', 'tex'), os.path.join(ROOT, 'assets', 'tower', 'tex'); os.makedirs(CAST, exist_ok=True)
ONLY = set(sys.argv[1].split(',')) if len(sys.argv) > 1 else None; want = lambda n: ONLY is None or n in ONLY
rs = np.random.RandomState(11); random.seed(11)
def save(a, d, n, q=90):
    im = a if isinstance(a, Image.Image) else Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); f = os.path.join(d, n + '.webp'); im.save(f, quality=q, method=5); print(n, im.size, os.path.getsize(f) // 1024, 'KB', flush=True)
def F(s, f='arialbd.ttf'): return ImageFont.truetype(os.path.join(r'C:\Windows\Fonts', f), s)
def blur(h, r): return np.asarray(Image.fromarray(h.astype(np.float32), 'F').filter(ImageFilter.GaussianBlur(r))) if False else _gb(h, r)
def _gb(h, r):   # separable gaussian that wraps, so tiles stay seamless
    n = int(r * 3) | 1; x = np.arange(-n, n + 1); k = np.exp(-x * x / (2 * r * r)); k /= k.sum()
    H, W = h.shape; fy = np.fft.rfft2(h); kx = np.zeros(W); kx[x % W] = 0; np.add.at(kx, x % W, k); ky = np.zeros(H); np.add.at(ky, x % H, k)
    return np.fft.irfft2(fy * np.fft.fft(ky)[:, None] * np.fft.rfft(kx)[None, :], s=h.shape)
def nrm(h, k):   # height to an OpenGL normal map
    dx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; z = 1 / np.sqrt(1 + dx * dx + dy * dy); return np.stack([dx * z, dy * z, z], -1) * .5 + .5
def orm(ao, r, m): return np.stack([ao, r, m], -1)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(n, W, H=None):   # tiling value noise, n cells across
    H = H or W; g = rs.rand(n, n); g = np.pad(g, ((0, 1), (0, 1)), 'wrap'); y, x = np.linspace(0, n, H, False), np.linspace(0, n, W, False); yi, xi = y.astype(int), x.astype(int); fy, fx = (y - yi), (x - xi); fy = (fy * fy * (3 - 2 * fy))[:, None]; fx = (fx * fx * (3 - 2 * fx))[None]
    return (g[yi][:, xi] * (1 - fx) + g[yi][:, xi + 1] * fx) * (1 - fy) + (g[yi + 1][:, xi] * (1 - fx) + g[yi + 1][:, xi + 1] * fx) * fy
fbm = lambda n, W, o=5: sum(noise(n * 2 ** i, W) * .5 ** i for i in range(o)) / sum(.5 ** i for i in range(o))

if want('cop'):   # tan plates to midnight blue enamel, green cloth to navy weave, red stripes to white, bare steel kept
    b = open(os.path.join(LIB, 'Mixamo', 'Major Invasion', 'Characters', 'Vanguard.fbx'), 'rb').read(); P = []; i = 0
    while (i := b.find(b'\x89PNG', i)) >= 0: e = b.find(b'IEND', i) + 8; P.append(np.asarray(Image.open(io.BytesIO(b[i:e])).convert('RGB')).astype(np.float32) / 255); i = e
    d, s, n = P; S = s.mean(-1); mx, mn = d.max(-1), d.min(-1); sat = (mx - mn) / (mx + 1e-3); R, G, B = d[..., 0], d[..., 1], d[..., 2]; l = d @ np.array([.3, .59, .11], np.float32)
    red = sm(.35, .6, sat) * sm(.15, .3, R - G) * sm(.3, .45, R) * (G < .3); tan = sm(.35, .55, l) * (1 - red) * sm(.02, .1, R - B); steel = sm(.02, .07, B - R) * sm(.12, .2, l) * (1 - tan); rust = np.clip(1 - tan - red - steel, 0, 1) * sm(.1, .2, l) * sm(.02, .06, R - G); cloth = np.clip(1 - tan - red - steel - rust, 0, 1)
    k = lambda c: np.array(c, np.float32); pl = np.clip(l / .72, 0, 1.25)[..., None]; g = fbm(24, 1024)[..., None] * .16 + .92
    c = tan[..., None] * k([.040, .072, .150]) * pl ** 1.7 * g + red[..., None] * k([.78, .82, .86]) * (.5 + .7 * R[..., None]) + steel[..., None] * k([.42, .46, .52]) * (l[..., None] / .42) + rust[..., None] * k([.13, .145, .17]) * (.4 + l[..., None] * 1.6) + cloth[..., None] * (k([.016, .021, .034]) + l[..., None] * k([.10, .14, .22]))
    met = np.clip(steel * .9 + rust * .75 + tan * .25, 0, 1); rg = np.clip(tan * (.34 + .25 * (1 - S)) + red * .4 + steel * .28 + rust * .38 + cloth * .82, .15, 1); sr = np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, 9) ** (1 / 2.4) - .055)
    save(sr, CAST, 'cop_c'); save(n, CAST, 'cop_n', 93); save(orm(np.ones_like(rg), rg, met), CAST, 'cop_r')
if want('badge'):   # a struck metal shield: raised rim, star, ribbon and number
    N = 768; X = 3; W = N * X; im = Image.new('L', (W, W), 0); dr = ImageDraw.Draw(im)
    def shield(s, y0=.0): return [(W * (.5 + (x - .5) * s), W * (.5 + (y - .5) * s + y0)) for x, y in ((.5, .02), (.60, .09), (.74, .10), (.86, .05), (.95, .19), (.90, .34), (.93, .56), (.80, .78), (.5, .98), (.20, .78), (.07, .56), (.10, .34), (.05, .19), (.14, .05), (.26, .10), (.40, .09))]
    A = Image.new('L', (W, W), 0); ImageDraw.Draw(A).polygon(shield(1), fill=255); dr.polygon(shield(1), fill=150); dr.polygon(shield(.88), fill=70)
    star = [(W * (.5 + np.sin(i * np.pi / 7) * (.27 if i % 2 == 0 else .13)), W * (.47 - np.cos(i * np.pi / 7) * (.27 if i % 2 == 0 else .13))) for i in range(14)]; dr.ellipse((W * .20, W * .17, W * .80, W * .77), fill=110); dr.ellipse((W * .225, W * .195, W * .775, W * .745), fill=60); dr.polygon(star, fill=215)
    dr.ellipse((W * .40, W * .37, W * .60, W * .57), fill=130); blue = Image.new('L', (W, W), 0); ImageDraw.Draw(blue).ellipse((W * .235, W * .205, W * .765, W * .735), fill=255); ImageDraw.Draw(blue).polygon(star, fill=0)
    dr.rounded_rectangle((W * .10, W * .74, W * .90, W * .87), W * .03, fill=190) if False else None; dr.rectangle((W * .16, W * .69, W * .84, W * .80), fill=195); ImageDraw.Draw(blue).rectangle((W * .16, W * .69, W * .84, W * .80), fill=0)
    tx = Image.new('L', (W, W), 0); td = ImageDraw.Draw(tx); td.text((W * .5, W * .745), 'POLICE', font=F(int(W * .105)), fill=255, anchor='mm'); td.text((W * .5, W * .47), '41', font=F(int(W * .12)), fill=255, anchor='mm')
    dn = lambda q: np.asarray(q.resize((N, N), Image.LANCZOS)).astype(np.float32) / 255; h, a, bl, t = dn(im), dn(A), dn(blue), dn(tx); h = h - t * .25; h = _gb(h, 1.6) * .6 + _gb(h, 5) * .4; g = noise(90, N) * .10 + .95; sc = .8 + .5 * np.clip(h - _gb(h, 12) + .1, 0, 1)
    c = np.array([1.0, .74, .30]) * (sc * g)[..., None] * (.62 + .5 * h[..., None]); c = c * (1 - bl[..., None] * .92) + np.array([.03, .09, .26]) * bl[..., None]; c = c * (1 - t[..., None] * .9)
    save(Image.fromarray((np.dstack([np.clip(c, 0, 1), sm(.4, .6, a)]) * 255).astype(np.uint8), 'RGBA'), CAST, 'badge_c', 92); save(nrm(h, 14), CAST, 'badge_n', 93)
if want('heli'):   # paint: panel lines and rivets sunk in, bare worn edges shinier
    b = open(os.path.join(ROOT, 'assets', 'tower', 'props', 'heli.glb'), 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n
    for q in j['images']:
        nm = {'hull_02_baseColor': 'heli2', 'hull_01_0_baseColor': 'heli1'}.get(q['name']);
        if not nm: continue
        v = j['bufferViews'][q['bufferView']]; c = np.asarray(Image.open(io.BytesIO(b[o + v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')).astype(np.float32) / 255; l = c.mean(-1); hi = l - _gb(l, 6); H = np.clip(hi, -.16, .05); H = _gb(H, .8)
        fine = fbm(64, 2048, 4); r = np.clip(.44 + (.42 - l) * .55 + (fine - .5) * .35, .22, .9); m = np.clip(.45 + (l - .4) * .8, .1, .75)
        save(np.asarray(Image.fromarray((np.clip(nrm(H, 5.5), 0, 1) * 255).astype(np.uint8)).resize((2048, 2048))).astype(np.float32) / 255, TEX, nm + '_n', 88); im = Image.fromarray((np.clip(orm(np.ones_like(r), r, m), 0, 1) * 255).astype(np.uint8)).resize((1024, 1024), Image.BOX); save(im, TEX, nm + '_r', 86)
if want('rotor'):   # blades smeared into a disc: two soft bright sweeps, thin at the hub, a paler tip band
    N = 512; y, x = np.mgrid[0:N, 0:N]; X, Y = (x + .5) / N * 2 - 1, (y + .5) / N * 2 - 1; r = np.hypot(X, Y); t = np.arctan2(Y, X); s = np.zeros((N, N))
    for q in (0, np.pi):
        d = (t - q) % (2 * np.pi); s += np.exp(-d / .55) + np.exp(-((d - 2 * np.pi) / .05) ** 2)
    a = (.20 + .55 * s) * sm(.05, .14, r) * (1 - sm(.965, .995, r)) * (.75 + .25 * np.sin(r * 60) ** 2 * .4); tip = sm(.90, .92, r) * (1 - sm(.95, .97, r)); c = np.stack([.12 + .80 * tip, .12 + .62 * tip, .13 + .12 * tip], -1); save(Image.fromarray((np.clip(np.dstack([c, a]), 0, 1) * 255).astype(np.uint8), 'RGBA'), TEX, 'rotor', 90)
if want('vault'):   # safe-deposit doors in three sizes, brushed steel with brass locks and number plates, cut deep
    N = 2048; h = np.zeros((N, N), np.float32); bra = Image.new('L', (N, N), 0); bd = ImageDraw.Draw(bra); dk = Image.new('L', (N, N), 0); kd = ImageDraw.Draw(dk); num = Image.new('L', (N, N), 0); nd = ImageDraw.Draw(num); tone = np.ones((N, N), np.float32); yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); K = 201
    rows = [(12, 128)] * 8 + [(8, 170.67)] * 3 + [(4, 256)] * 2; y = 0.; U = N / sum(v for _, v in rows); f = F(24)
    for cols, hh in rows:
        hh *= U; w = N / cols
        for i in range(cols):
            x0, y0, x1, y1 = i * w, y, (i + 1) * w, y + hh; a, b2, c2, d2 = int(y0), int(np.ceil(y1)), int(x0), int(np.ceil(x1)); Y, X = yy[a:b2, c2:d2], xx[a:b2, c2:d2]; e = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y))
            v = sm(3, 7, e) * .55 + sm(13, 20, e) * .45 - sm(24, 27, e) * .22; h[a:b2, c2:d2] = np.maximum(h[a:b2, c2:d2], v); tone[a:b2, c2:d2] = random.uniform(.84, 1.1)
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; q = 11 if cols == 12 else 15 if cols == 8 else 19
            for s in (-1, 1): kx, ky = cx + s * w * .15, cy + hh * .16; bd.ellipse((kx - q, ky - q, kx + q, ky + q), fill=255); kd.ellipse((kx - q * .28, ky - q * .5, kx + q * .28, ky + q * .05), fill=255); kd.rectangle((kx - q * .13, ky - q * .2, kx + q * .13, ky + q * .55), fill=255)
            bd.rectangle((cx - 30, cy - hh * .24 - 14, cx + 30, cy - hh * .24 + 14), fill=255); nd.text((cx, cy - hh * .24), str(K), font=f, fill=255, anchor='mm'); K += 1
            for s in (.24, .76): bd.rectangle((x0 + 5, y0 + hh * s - 13, x0 + 13, y0 + hh * s + 13), fill=140)
        y += hh
    z = lambda q: np.asarray(q).astype(np.float32) / 255; B, D, M = z(bra), z(dk), z(num); H = h + _gb(B, 1.5) * .4 - _gb(D, 1) * .6 - _gb(M, .8) * .15; ao = np.clip(1 - np.clip(_gb(H, 9) - H, 0, 1) * 1.7, .15, 1) * (.35 + .65 * sm(0, .5, h)); br = _gb(rs.rand(N, N), .7); br = np.repeat(br[:, :1], N, 1) * .5 + _gb(noise(300, N), 1) * .5; dirt = fbm(6, N)
    st = np.array([.50, .515, .53]) * tone[..., None] * (.88 + .22 * br[..., None]) * (.82 + .3 * dirt[..., None]); c = st * (1 - B[..., None]) + np.array([.86, .60, .24]) * B[..., None] * (.8 + .3 * dirt[..., None]); c = c * ao[..., None] * (1 - D[..., None] * .95) * (1 - M[..., None] * .85); r = np.clip(.30 + .16 * br + .30 * (dirt - .4) + .3 * (1 - ao), .16, .9)
    half = lambda a: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((1024, 1024), Image.BOX)).astype(np.float32) / 255; save(c, TEX, 'vaultbox', 88); save(nrm(H, 3.2), TEX, 'vaultbox_n', 90); save(half(np.repeat(r[..., None], 3, 2)), TEX, 'vaultbox_r', 85)
if want('marble'):   # black marble with fine pale and gold veins
    N = 1024; w1, w2 = fbm(3, N, 6), fbm(4, N, 6); base = fbm(5, N, 6); v = np.zeros((N, N)); 
    for a, p, wd in ((w1, .5, .010), (w2, .47, .007), (.5 * w1 + .5 * w2, .53, .005), (base, .5, .004)): v = np.maximum(v, np.exp(-np.abs(a - p) / wd) * (.35 + .65 * noise(9, N)))
    c = np.array([.045, .048, .055]) * (.6 + base[..., None] * .9) + v[..., None] ** 1.6 * np.array([.62, .54, .40]) * .6; save(c, TEX, 'marble'); 
if want('walnut'):   # book-matched walnut boards with a shadow gap: 4 boards across, 1 tall
    N = 1024; s = np.asarray(Image.open(os.path.join(TT, 'WoodFloor064', next(f for f in os.listdir(os.path.join(TT, 'WoodFloor064')) if 'Color' in f))).convert('RGB').resize((N, N))).astype(np.float32) / 255
    X = np.linspace(0, 1, N, False)[None]; Y = np.linspace(0, 1, N, False)[:, None]; h = np.zeros((N, N)); c = np.zeros((N, N, 3)); yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); q = N // 4
    for i in range(4):
        cx = 60 + 40 * (i // 2); u = np.abs(np.arange(q) - (0 if i % 2 else q)).astype(np.float32); d = np.hypot((u[None] + 12) * 1.0, 0); ph = noise(3, q, N) * 1.4 + noise(6, q, N) * .45; g = .5 + .5 * np.sin((d / 17 + ph * 5.2 + np.sin(np.linspace(0, 6.283, N, False))[:, None] * 1.2) * 1.0 * 2); g = g * .55 + .45 * noise(40, q, N) * .6; fib = np.repeat(rs.rand(1, q), N, 0) * .5 + noise(160, q, N)[:, :q] * .5
        t = np.clip(g * .7 + fib * .35, 0, 1)[..., None]; c[:, i * q:(i + 1) * q] = np.array([.145, .072, .036]) * (1 - t) + np.array([.42, .235, .125]) * t; e = np.minimum(np.arange(q), q - 1 - np.arange(q)); h[:, i * q:(i + 1) * q] = sm(1, 6, e)[None]
    c *= (.25 + .75 * h)[..., None]; e = np.minimum(np.arange(N), N - 1 - np.arange(N)); hv = sm(1, 6, e)[:, None]; c *= (.25 + .75 * hv)[..., None]; h = np.minimum(h, hv); save(c ** .92, TEX, 'walnut'); save(nrm(h, 2.2), TEX, 'walnut_n')
if want('art'):   # framed photographs for the walls: crops of the sunset city panorama, two printed as duotones (atlas 2 x 2)
    os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'; import cv2; a = cv2.imread(os.path.join(TT, 'HDRI', 'Poly Haven', 'sunset_jhbcentral_4k.hdr') if os.path.exists(os.path.join(TT, 'HDRI', 'Poly Haven', 'sunset_jhbcentral_4k.hdr')) else os.path.join(TT, 'HDRI', 'sunset_jhbcentral_4k.hdr'), cv2.IMREAD_UNCHANGED)[..., ::-1].astype(np.float32)
    A = np.zeros((1024, 1024, 3), np.float32)
    for i, x in enumerate((300, 1350, 2300, 3150)):
        p = cv2.resize(a[560:1072, x:x + 768], (512, 512), interpolation=cv2.INTER_AREA); p = p / (p + np.median(p.mean(-1)) * 1.1); p = np.clip(p, 0, 1) ** .52; p = np.clip((p - .5) * 1.35 + .5, 0, 1)
        if i % 2: g = p.mean(-1, keepdims=True); p = np.array([.05, .08, .16]) * (1 - g) + np.array([.98, .84, .58]) * g
        A[(i // 2) * 512:(i // 2 + 1) * 512, (i % 2) * 512:(i % 2 + 1) * 512] = p
    save(A, TEX, 'art', 88)
if want('carpettile'):   # carpet tiles laid quarter-turned, a few in a lighter stripe: 8 x 8 tiles over 4.8 m
    N = 2048; q = 256; d = os.path.join(TT, 'Fabric086'); s = np.asarray(Image.open(os.path.join(d, next(f for f in os.listdir(d) if 'Color' in f))).convert('L').resize((q * 2, q * 2), Image.LANCZOS)).astype(np.float32) / 255; s = s / s.mean(); c = np.zeros((N, N, 3)); lin = np.repeat((_gb(rs.rand(q, q), .8)[:1] - .5) * 3 + 1, q, 0)
    for i in range(8):
        for j in range(8):
            a, b = rs.randint(0, q), rs.randint(0, q); t = s[a:a + q, b:b + q] ** 1.5 * lin; t = np.rot90(t) if (i + j) % 2 else t; e = np.minimum(np.arange(q), q - 1 - np.arange(q)); g = np.minimum(sm(0, 3, e)[None], sm(0, 3, e)[:, None]); k = np.array([.085, .115, .175]) if (i * 3 + j) % 8 not in (2, 5) else np.array([.15, .185, .25]); c[i * q:(i + 1) * q, j * q:(j + 1) * q] = k * (t * (.90 + .10 * ((i + j) % 2) + rs.uniform(-.05, .05)) * (.7 + .3 * g))[..., None]
    save(np.clip(c, 0, 1) ** (1 / 1.5), TEX, 'carpettile', 86)
