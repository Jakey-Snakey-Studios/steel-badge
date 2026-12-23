# The skyline photo behind the helipad has a big blank white wall in it that read as a mistake in the game. This gives it four floors of
# windows, taken from the building across the street in the same photo.  python tools/sky_wall.py   sky.webp -> skyb.webp
import numpy as np
from PIL import Image, ImageFilter
T = 'assets/tower/tex/'; im = Image.open(T + 'sky.webp').convert('RGB'); a = np.asarray(im).astype(np.float32); out = a.copy()
band = a[936:956, 889:963].copy(); g = band.mean(-1, keepdims=True); band = g * 0.75 + band * 0.25           # the greyer light on this side
wall = np.median(a[920:990, 2020:2100].reshape(-1, 3), 0); frame = np.median(band[0]); m = np.clip((frame - g[..., 0]) / frame * 3.2, 0, 1)
m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5))).astype(np.float32)[..., None] / 255
for r, y in enumerate((912, 935, 958, 981)):
    for c, x in enumerate((2012, 2108)):
        for i in range(band.shape[1]):
            p = y - (x - 2001) * 5 / 195 * (1 - r / 5); yy = int(np.floor(p)); t = p - yy; k = band.shape[1] - 1 - i   # mirrored, so the slope the photo already has follows its roof line
            M = np.zeros((21, 1)); B = np.zeros((21, 3)); M[:20] += m[:, k] * (1 - t); M[1:] += m[:, k] * t; B[:20] += band[:, k] * m[:, k] * (1 - t); B[1:] += band[:, k] * m[:, k] * t   # between pixels, so the slope is smooth
            out[yy:yy + 21, x + i] = out[yy:yy + 21, x + i] * (1 - M) + B
im = Image.fromarray(out.clip(0, 255).astype(np.uint8)); im.save(T + 'skyb.webp', quality=92, method=6); print(im.size)
im.crop((1940, 840, 2260, 1024)).resize((1280, 736)).save('tools/qa/shots/wall.jpg')
