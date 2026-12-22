# Steel Badge, Harbor Run: relief (normal) and roughness maps for the harbour textures (0.8.0).
# Photo surfaces take the CC0 ambientCG / Poly Haven maps that belong to their own colour photo; the drawn parts (container ribs,
# locking bars, wall ribs, door slats, crate battens) get their relief from the same numbers harbor_tex.py draws them with, so light and
# colour agree. Run: python -I tools/harbor_pbr.py
import os
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'assets', 'harbor', 'tex')
LIB = r'C:\Users\jayda\Downloads\Game Assets\Textures'

def src(name, *keys):
    d = os.path.join(LIB, name)
    return os.path.join(d, next(f for f in sorted(os.listdir(d)) if any(k in f for k in keys) and f.endswith('.jpg')))
def nrm(name, w, h, k=1.0, rot=False):
    """the photo's own normal map as a slope field (dx, dy), scaled by k"""
    a = np.asarray(Image.open(src(name, 'NormalGL', 'nor_gl')).convert('RGB').resize((w, h), Image.LANCZOS)).astype(np.float32) / 127.5 - 1
    if rot: a = np.rot90(a); a = np.stack([-a[..., 1], a[..., 0], a[..., 2]], -1)
    z = np.clip(a[..., 2], 0.2, 1); return np.stack([a[..., 0] / z, a[..., 1] / z], -1) * k
def slope(h, mx, my):
    """height field in metres -> slopes; mx, my: metres the texture covers. Green is up (GL)"""
    H, W = h.shape; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * mx / W); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * my / H)
    return np.stack([-dx, dy], -1)
def save_n(s, name, q=88):
    s = np.clip(s, -2.2, 2.2); z = 1 / np.sqrt(1 + (s ** 2).sum(-1)); n = np.stack([s[..., 0] * z, s[..., 1] * z, z], -1)
    im = Image.fromarray(np.clip(n * 127.5 + 127.5, 0, 255).astype(np.uint8)); im.save(os.path.join(OUT, name + '_n.webp'), quality=q, method=6); print(name + '_n', im.size)
def save_r(name, photo, w, h, lo, hi, rot=False):
    """roughness photo stretched to lo..hi (green channel is what three.js reads)"""
    a = np.asarray(Image.open(src(photo, 'Roughness', 'rough')).convert('L').resize((w, h), Image.LANCZOS)).astype(np.float32)
    if rot: a = np.rot90(a)
    p0, p1 = np.percentile(a, 3), np.percentile(a, 97); a = np.clip((a - p0) / max(1, p1 - p0), 0, 1) * (hi - lo) + lo
    Image.fromarray((a * 255).astype(np.uint8)).save(os.path.join(OUT, name + '_r.webp'), quality=80, method=6); print(name + '_r')
def soft(h, n=2):
    for _ in range(n): h = (h + np.roll(h, 1, 0) + np.roll(h, -1, 0) + np.roll(h, 1, 1) + np.roll(h, -1, 1)) / 5
    return h
def trap(ph, a, b, c, d):
    """a trapezoid wave: rises over a..b, flat to c, falls to d"""
    return np.clip((ph - a) / (b - a), 0, 1) * np.clip((d - ph) / (d - c), 0, 1)

# ---- photo surfaces
for name, photo, k, lo, hi, rot in (('asphalt', 'Asphalt022', 1.0, 0.72, 0.98, False), ('planks', 'Planks037A', 1.0, 0.5, 0.92, False), ('brick', 'Bricks105', 1.0, 0.75, 0.98, False),
        ('conc', 'Concrete034', 1.0, 0.5, 0.9, False), ('grate', 'MetalWalkway010', 1.0, 0.35, 0.7, False), ('roof', 'CorrugatedSteel009', 1.0, 0.45, 0.8, True),
        ('deck', 'MetalPlates006', 1.0, 0.4, 0.85, False), ('pallet', 'brown_planks_05', 1.0, 0.7, 0.98, False)):
    save_n(nrm(photo, 1024, 1024, k, rot), name); save_r(name, photo, 512, 512, lo, hi, rot)

# ---- quay slabs (4 m tile, joints on the border and across the middle)
g = np.zeros((1024, 1024), np.float32)
for i in (0, 1, 2, 1021, 1022, 1023): g[:, i] = -0.012; g[i, :] = -0.012
for i in (511, 512, 513, 514): g[i, :] = -0.01
save_n(nrm('Concrete047A', 1024, 1024, 1.0) + slope(soft(g, 2), 4, 4), 'quay'); save_r('quay', 'Concrete047A', 512, 512, 0.6, 0.95)

# ---- container atlas (512 design, 2x here): side 6.06 x 2.59 m, door end and roof 2.44 m
S = 2; N = 512 * S; out = np.zeros((N, N, 2), np.float32)
x = np.arange(N) / S; ph = (x % 23) / 23.0
rib = trap(ph, 0.0, 0.12, 0.5, 0.62) * 0.036; h = np.tile(rib, (256 * S, 1)); y = np.arange(256 * S) / S
h[:, x < 14] = 0.045; h[:, x >= 498] = 0.045; h[y < 12] = 0.045; h[y >= 244] = 0.045
out[:256 * S] = slope(soft(h, 2), 6.06, 2.59)
xd = np.arange(256 * S) / S; yd = xd; d = np.tile(trap((xd % 32) / 32.0, 0.0, 0.1, 0.42, 0.52) * 0.02, (256 * S, 1))
d[:, xd < 10] = 0.05; d[:, xd >= 246] = 0.05; d[yd < 10] = 0.05; d[yd >= 244] = 0.05; d[:, (xd >= 126) & (xd < 130)] = -0.01
for bx in (40, 92, 164, 216):
    m = np.abs(xd - bx); d[14 * S:-14 * S] = np.maximum(d[14 * S:-14 * S], np.where(m < 3, 0.03 + 0.025 * np.sqrt(np.clip(1 - (m / 3) ** 2, 0, 1)), 0)[None])
    d[118 * S:134 * S, (bx - 2) * S:(bx + 12) * S] = 0.065
out[256 * S:, :256 * S] = slope(soft(d, 2), 2.44, 2.59)
r = np.tile((trap((yd % 21) / 21.0, 0.0, 0.1, 0.42, 0.52) * 0.02)[:, None], (1, 256 * S)); out[256 * S:, 256 * S:] = slope(soft(r, 2), 6.06, 2.44)
save_n(out + nrm('Metal038', N, N, 0.35), 'cont'); save_r('cont', 'Metal038', 512, 512, 0.42, 0.78)

# ---- warehouse wall (4 x 8 m): box ribs 0.5 m apart, sheet laps
S = 2; x = np.arange(N) / S; ph = (x % 64) / 64.0; w = np.tile(trap(ph, 0.0, 0.08, 0.42, 0.5) * 0.035, (N, 1)); y = np.arange(N) / S
for yr in (40, 180, 330): w[(y >= yr) & (y < yr + 2)] -= 0.006
save_n(slope(soft(w, 2), 4, 8) + nrm('Metal038', N, N, 0.4), 'wh_wall'); save_r('wh_wall', 'Metal038', 512, 512, 0.42, 0.8)

# ---- roller door slats (256 x 512 design)
yy = np.arange(1024) / 2; rd = np.tile((np.abs(np.sin((yy % 16) / 16 * np.pi)) * 0.018)[:, None], (1, 512)); save_n(slope(rd, 3.5, 4.4) + nrm('Metal038', 512, 1024, 0.4), 'rdoor')

# ---- steel, painted steel, hull plating
save_n(nrm('Metal038', 512, 512, 0.8), 'steel'); save_r('steel', 'Metal038', 512, 512, 0.35, 0.75)
H = np.zeros((512, 1024), np.float32)
for yv in (60, 130): H[yv * 2:yv * 2 + 4] = 0.02
for xx in range(0, 512, 128): H[:, xx * 2:xx * 2 + 4] = 0.02
save_n(slope(soft(H, 2), 8, 4.2) + nrm('MetalPlates013', 1024, 512, 0.7), 'hull')

# ---- sea: three octaves of tiling ripple
def tn(n, c, seed):
    g = np.random.RandomState(seed).rand(c, c).astype(np.float32); g = np.tile(g, (3, 3)); s = n // c
    return np.asarray(Image.fromarray(g).resize((3 * n, 3 * n), Image.BICUBIC))[n:2 * n, n:2 * n]
wv = tn(512, 8, 1) * 0.5 + tn(512, 16, 2) * 0.28 + tn(512, 32, 3) * 0.14 + tn(512, 64, 4) * 0.07; save_n(slope(wv * 0.28, 7, 7) * 2.0, 'water', 90)
