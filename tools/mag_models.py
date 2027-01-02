"""0.21.0: the Magnum and Buckshot pickups, cut out of two credited gun models: the Desert Eagle's magazine with its top round, and the Saiga-12's magazine.
python tools/mag_models.py "<Game Assets>/Models/Guns/Sketchfab (CC BY)" <out folder>
Each is baked upright, 0.55 m tall, broad side to +z, with its own textures at 512 px."""
import io, json, struct, sys, os
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def load(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
def acc(j, B, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = CT[a['componentType']]; c = NC[a['type']]; off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or c * np.dtype(t).itemsize
    return np.array([np.frombuffer(B, t, c, off + k * st) for k in range(a['count'])]) if st != c * np.dtype(t).itemsize else np.frombuffer(B, t, a['count'] * c, off).reshape(-1, c)
def mat(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    T = np.eye(4); T[:3, 3] = n.get('translation', [0, 0, 0]); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); S = np.diag(list(n.get('scale', [1, 1, 1])) + [1])
    R = np.eye(4); R[:3, :3] = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]; return T @ R @ S
def world(j):
    W = {}
    def go(i, M): W[i] = M @ mat(j['nodes'][i]); [go(c, W[i]) for c in j['nodes'][i].get('children', [])]
    for r in j['scenes'][j.get('scene', 0)]['nodes']: go(r, np.eye(4))
    return W
def build(f, keep, upper, name):
    j, B = load(f); W = world(j); parts = []; ref = []
    for i, n in enumerate(j['nodes']):
        if 'mesh' not in n: continue
        for p in j['meshes'][n['mesh']]['primitives']:
            P = acc(j, B, p['attributes']['POSITION']).astype(float); P = P @ W[i][:3, :3].T + W[i][:3, 3]
            if any(k in n['name'] for k in upper): ref.append(P)
            if any(k in n['name'] for k in keep):
                N = acc(j, B, p['attributes']['NORMAL']).astype(float) @ np.linalg.inv(W[i][:3, :3]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
                parts.append([P, N, acc(j, B, p['attributes']['TEXCOORD_0']).astype(np.float32), acc(j, B, p['indices']).ravel().astype(np.uint32), p['material'], 'Bullet' in n['name']])
    # stand it along the magazine's own length (not the gun's axes), feed end up; a loose round is moved from the chamber to lie on the lips
    B0 = np.vstack([p[0] for p in parts if not p[5]]); c = B0.mean(0); w, E = np.linalg.eigh(np.cov((B0 - c).T)); up = E[:, 2] * (np.sign(E[:, 2] @ (np.vstack(ref).mean(0) - c)) or 1); wide = E[:, 1]; R = np.array([wide, up, np.cross(wide, up)])
    Q = (B0 - c) @ R.T; lo, hi = Q.min(0), Q.max(0); c = c + (lo + hi) / 2 @ R; k = 0.55 / (hi - lo)[1]; L = [p for p in parts if p[5]]
    if L: l = np.vstack([p[0] for p in L]); m = (l.min(0) + l.max(0)) / 2; r = np.ptp((l - m) @ R.T, axis=0)[1]; t = c + R[1] * ((hi - lo)[1] / 2 + r * 0.25); [p.__setitem__(0, p[0] - m + t) for p in L]
    bin_, views, accs, prims, mats, texs, imgs, cache = bytearray(), [], [], [], [], [], [], {}
    def view(b, target=None):
        while len(bin_) % 4: bin_.append(0)
        views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(b), **({'target': target} if target else {}))); bin_.extend(b); return len(views) - 1
    def tex(t):
        if t is None: return None
        s = j['textures'][t['index']]; q = s.get('source', s.get('extensions', {}).get('EXT_texture_webp', {}).get('source')); im = j['images'][q]; v = j['bufferViews'][im['bufferView']]; I = Image.open(io.BytesIO(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB'); I.thumbnail((512, 512), Image.LANCZOS); b = io.BytesIO(); I.save(b, 'JPEG', quality=88); imgs.append(dict(bufferView=view(b.getvalue()), mimeType='image/jpeg')); texs.append(dict(source=len(imgs) - 1)); return dict(index=len(texs) - 1)
    def material(m):
        if m in cache: return cache[m]
        s = j['materials'][m]; q = s.get('pbrMetallicRoughness', {}); e = {k: q[k] for k in ('baseColorFactor', 'metallicFactor', 'roughnessFactor') if k in q}
        for k in ('baseColorTexture', 'metallicRoughnessTexture'):
            if k in q: e[k] = tex(q[k])
        r = dict(name=s.get('name', 'm'), pbrMetallicRoughness=e)
        if 'normalTexture' in s: r['normalTexture'] = tex(s['normalTexture'])
        mats.append(r); cache[m] = len(mats) - 1; return cache[m]
    for P, N, U, I, m, _ in parts:
        P = ((P - c) @ R.T * k).astype(np.float32); N = (N @ R.T).astype(np.float32); at = {}
        for nm, X, t in (('POSITION', P, 'VEC3'), ('NORMAL', N, 'VEC3'), ('TEXCOORD_0', U, 'VEC2')):
            accs.append(dict(bufferView=view(X.tobytes(), 34962), componentType=5126, count=len(X), type=t, **(dict(min=X.min(0).tolist(), max=X.max(0).tolist()) if nm == 'POSITION' else {}))); at[nm] = len(accs) - 1
        accs.append(dict(bufferView=view(I.tobytes(), 34963), componentType=5125, count=len(I), type='SCALAR')); prims.append(dict(attributes=at, indices=len(accs) - 1, material=material(m)))
    while len(bin_) % 4: bin_.append(0)
    g = dict(asset=dict(version='2.0', generator='mag_models.py'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name=name)], meshes=[dict(primitives=prims)], materials=mats, textures=texs, images=imgs, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(bin_))]); J = json.dumps(g, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
    out = os.path.join(OUT, name + '.glb'); open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(bin_)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(bin_), 0x4E4942) + bytes(bin_)); print(name, os.path.getsize(out) // 1024, 'KB', sum(len(p[3]) for p in parts) // 3, 'tris', 'size', ((hi - lo) * k).round(2), 'det', round(np.linalg.det(R), 2), mats)
build(os.path.join(SRC, 'desert_eagle_44', 'desert_eagle.glb'), ['Magazine_low', 'MagazineBase', 'Bullet_low', 'BulletCase'], ['Barrel_low'], 'mag44')
build(os.path.join(SRC, 'saiga_12', 'saiga_12.glb'), ['Mag_'], ['Reciever'], 'mag12')
