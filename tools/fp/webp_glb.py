# Re-encode a GLB's PNG/JPEG textures as WebP (EXT_texture_webp, as fp_pistol.glb and the cast already use), same pixel size.
# Colour maps at quality 90, normal maps at 95 (they show lossy noise sooner). Everything else in the file is copied unchanged.
# python tools/fp/webp_glb.py in.glb out.glb
import io, json, struct, sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl])
bin_start = 20 + jl + 8; bl = struct.unpack('<I', b[20 + jl:24 + jl])[0]; BIN = b[bin_start:bin_start + bl]
views = [bytes(BIN[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in j['bufferViews']]

normal_imgs = set()
for m in j.get('materials', []):
    if 'normalTexture' in m: normal_imgs.add(j['textures'][m['normalTexture']['index']].get('source'))

for i, im in enumerate(j.get('images', [])):
    if im.get('mimeType') not in ('image/png', 'image/jpeg'): continue
    pic = Image.open(io.BytesIO(views[im['bufferView']]))
    out = io.BytesIO(); pic.save(out, 'WEBP', quality=95 if i in normal_imgs else 90, method=6)
    print(f"image {i}{' (normal)' if i in normal_imgs else ''} {pic.size[0]}x{pic.size[1]} {pic.mode}: {len(views[im['bufferView']]) / 1e6:.2f} -> {out.tell() / 1e6:.2f} MB")
    views[im['bufferView']] = out.getvalue(); im['mimeType'] = 'image/webp'

for t in j.get('textures', []):
    if 'source' in t and j['images'][t['source']]['mimeType'] == 'image/webp':
        t.setdefault('extensions', {})['EXT_texture_webp'] = {'source': t.pop('source')}
for k in ('extensionsUsed', 'extensionsRequired'):
    if 'EXT_texture_webp' not in j.setdefault(k, []): j[k].append('EXT_texture_webp')

# repack the binary chunk, every view 4-byte aligned
blob = bytearray()
for v, data in zip(j['bufferViews'], views):
    while len(blob) % 4: blob.append(0)
    v['byteOffset'] = len(blob); v['byteLength'] = len(data); blob += data
while len(blob) % 4: blob.append(0)
j['buffers'][0]['byteLength'] = len(blob)
js = json.dumps(j, separators=(',', ':')).encode()
js += b' ' * ((4 - len(js) % 4) % 4)
total = 12 + 8 + len(js) + 8 + len(blob)
with open(dst, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, total)); f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
    f.write(struct.pack('<II', len(blob), 0x004E4942)); f.write(blob)
print(f'{src}: {len(b) / 1e6:.2f} MB -> {dst}: {total / 1e6:.2f} MB')
