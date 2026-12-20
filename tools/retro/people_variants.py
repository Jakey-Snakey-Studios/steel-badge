# Steel Badge: builds crook and civilian variants from the PSX People free demo (heyheythere, CC BY 4.0).
# Crops the 4096 atlas to the 1024x512 corner the demo uses, repaints the office worker's 384 px page
# into suited / jacketed crooks, and writes a GLB per variant whose UVs point at its own texture.
# python -I tools/retro/people_variants.py <repo root>
import json, struct, sys, os
import numpy as np
from PIL import Image

ROOT = sys.argv[1]
P = os.path.join(ROOT, 'assets', 'retro', 'people')
AW, AH = 1024, 512
atlas = np.asarray(Image.open(os.path.join(P, 'textures', 'atlas.png')).convert('RGBA'))[:AH, :AW].astype(np.float32)

def lum(a): return a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11

def tint(page, y0, y1, x0, x1, rgb, keep=None, gain=1.0):
    """Recolour a block keeping its shading (wrinkles): colour * local luminance / block mean."""
    blk = page[y0:y1, x0:x1]; L = lum(blk); m = L.mean() or 1
    out = np.clip(np.array(rgb, np.float32)[None, None, :] * (L / m)[..., None] * gain, 0, 255)
    if keep is not None: out = np.where(keep[..., None], blk[..., :3], out)
    blk[..., :3] = out

def vmask(h, w, x0, top, bottom, half):
    """True inside a V (shirt opening) centred on page column x0, widest at row top."""
    yy, xx = np.mgrid[0:h, 0:w]
    k = np.clip((bottom - (yy + top)) / max(bottom - top, 1), 0, 1)
    return (np.abs(xx - x0) < half * k) & (yy + top < bottom)

def fill(page, y0, y1, x0, x1, rgb, cond=None):
    blk = page[y0:y1, x0:x1]; L = lum(blk)
    c = np.clip(np.array(rgb, np.float32)[None, None, :] * (0.75 + 0.5 * L / max(L.mean(), 1))[..., None], 0, 255)
    if cond is not None: c = np.where(cond[..., None], c, blk[..., :3])
    blk[..., :3] = c

def hair(page, rgb):
    blk = page[0:100]; L = lum(blk); r, g, b = blk[..., 0], blk[..., 1], blk[..., 2]
    skin = (r > 170) & (g > 120)
    m = (L < 150) & ~skin
    m[36:60, 110:276] = False  # the glasses band
    c = np.clip(np.array(rgb, np.float32)[None, None, :] * (L / 110)[..., None], 0, 255)
    blk[..., :3] = np.where(m[..., None], c, blk[..., :3])

def no_glasses(page):
    band = page[36:62, 108:278]; L = lum(band)
    eye = np.zeros(L.shape, bool); eye[8:18, 44:74] = True; eye[8:18, 94:126] = True
    m = (L < 120) & ~eye
    skin = page[70:71, 108:278, :3]
    band[..., :3] = np.where(m[..., None], np.repeat(skin, band.shape[0], 0), band[..., :3])

def shades(page):
    for x0, x1 in ((116, 184), (198, 266)):
        page[42:58, x0:x1, :3] = [14, 14, 18]
        page[44:46, x0 + 6:x0 + 18, :3] = [70, 74, 84]

def suit(page, jacket, shirt, tie=None):
    torso = page[144:240]
    v = vmask(96, 384, 192, 0, 64, 22)
    tint(page, 144, 240, 0, 384, jacket, keep=None)
    sh = np.clip(np.array(shirt, np.float32), 0, 255)
    torso[..., :3] = np.where(v[..., None], sh * (0.9 + 0.1 * np.random.rand(96, 384, 1)), torso[..., :3])
    if tie:
        t = vmask(96, 384, 192, 0, 60, 5)
        torso[..., :3] = np.where(t[..., None], np.array(tie, np.float32), torso[..., :3])
    torso[20:52, 212:252, :3] = torso[20:52, 256:296, :3]  # cover the shirt-pocket badge with plain jacket
    tint(page, 288, 384, 0, 192, jacket)  # sleeves

VARIANTS = {
    # name: painter(page)
    'crook_suit_black': lambda p: (suit(p, (34, 35, 42), (226, 226, 220), (120, 18, 22)), shades(p), hair(p, (22, 20, 20))),
    'crook_suit_grey': lambda p: (suit(p, (92, 94, 100), (30, 34, 52), (200, 170, 60)), no_glasses(p), hair(p, (40, 28, 20)), tint(p, 288, 384, 192, 384, (70, 72, 78)), tint(p, 240, 288, 0, 192, (70, 72, 78))),
    'crook_leather': lambda p: (suit(p, (70, 44, 30), (205, 205, 200)), no_glasses(p), hair(p, (25, 22, 20)), tint(p, 288, 384, 192, 384, (48, 58, 86)), tint(p, 240, 288, 0, 192, (48, 58, 86))),
    'crook_boss': lambda p: (suit(p, (196, 188, 168), (28, 26, 30), (150, 20, 24)), no_glasses(p), hair(p, (58, 40, 30)), tint(p, 288, 384, 192, 384, (186, 178, 160)), tint(p, 240, 288, 0, 192, (186, 178, 160))),
    'civ_office': lambda p: None,
}

def write_glb(src, dst, uri, su, sv):
    b = bytearray(open(src, 'rb').read()); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); bin0 = 20 + jl + 8
    done = set()
    for m in j['meshes']:
        for p in m['primitives']:
            ai = p['attributes']['TEXCOORD_0']
            if ai in done: continue
            done.add(ai); a = j['accessors'][ai]; v = j['bufferViews'][a['bufferView']]
            off = bin0 + v.get('byteOffset', 0) + a.get('byteOffset', 0)
            uv = np.frombuffer(bytes(b[off:off + a['count'] * 8]), '<f4').reshape(-1, 2).copy()
            uv[:, 0] *= su; uv[:, 1] *= sv
            b[off:off + a['count'] * 8] = uv.astype('<f4').tobytes()
            if 'min' in a: a['min'] = [float(x) for x in uv.min(0)]; a['max'] = [float(x) for x in uv.max(0)]
    j['images'][0]['uri'] = uri
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    rest = bytes(b[20 + jl:])
    out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + len(rest)) + struct.pack('<I', len(js)) + b'JSON' + js + rest
    open(dst, 'wb').write(out)

su, sv = 4096 / AW, 4096 / AH
np.random.seed(7)
for name, paint in VARIANTS.items():
    a = atlas.copy(); paint(a[0:384, 0:384])
    Image.fromarray(a.astype(np.uint8)).save(os.path.join(P, 'textures', name + '.png'), optimize=True)
    write_glb(os.path.join(P, 'glb', 'office_worker.glb'), os.path.join(P, 'glb', name + '.glb'), '../textures/' + name + '.png', su, sv)
Image.fromarray(atlas.astype(np.uint8)).save(os.path.join(P, 'textures', 'civ_woman.png'), optimize=True)
write_glb(os.path.join(P, 'glb', 'survivor_woman.glb'), os.path.join(P, 'glb', 'civ_woman.glb'), '../textures/civ_woman.png', su, sv)
print('ok', list(VARIANTS) + ['civ_woman'])
