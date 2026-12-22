# Steel Badge cast builder (background Blender). Rebuilds each Sketchfab person on one clean canonical skeleton
# (Z up, facing -Y, metres, feet on 0), retargets the Mixamo clip library onto it (world-space deltas with a
# rest-direction correction, so A-pose and T-pose bodies both work), decimates, shrinks textures and exports a GLB.
import bpy, os, re, sys, json, math
from mathutils import Vector, Matrix, Quaternion
D = os.environ.get("SB_CAST") or os.path.join(os.environ.get("TEMP", "."), "sb_cast")   # sources of the 0.3.0 cast and the build report
SRC = D + r"\src"; OUTD = r"C:\Users\jayda\Downloads\Claude\repos\steel-badge\assets\cast"
MX = r"C:\Users\jayda\Downloads\Game Assets\Mixamo"
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
# --out=DIR writes the GLBs elsewhere; --keepres skips the decimation and keeps 2K textures (the first-person viewmodel's source:
#   blender -b --factory-startup --python tools/cast/build.py -- suit --norender --clips=idle --keepres --out=<dir>)
for a_ in argv:
    if a_.startswith('--out='): OUTD = a_[6:]
KEEPRES = '--keepres' in argv
ARCADE = '--arcade' in argv   # 0.4.0: Mixamo people cut to an arcade budget (tris from CHARS, textures 256 px)
MXRAW = r"C:\Users\jayda\Downloads\Game Assets\Mixamo\Steel Badge\raw"
ONLY = set(argv[0].split(',')) if argv and argv[0] != 'all' else None
RENDER = '--norender' not in argv
CLIPONLY = None
for a in argv:
    if a.startswith('--clips='): CLIPONLY = set(a[8:].split(','))
os.makedirs(OUTD, exist_ok=True); LOG = open(os.path.join(OUTD if KEEPRES else D, 'build_report.txt'), 'a')
def P(*a):
    print(*a); print(*a, file=LOG); LOG.flush()

SIDES = ('Left', 'Right')
FING = ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')
CANON = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'HeadTop']
PARENT = {'Spine': 'Hips', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck', 'HeadTop': 'Head'}
for s in SIDES:
    CANON += [s + 'Shoulder', s + 'Arm', s + 'ForeArm', s + 'Hand']
    PARENT.update({s + 'Shoulder': 'Spine2', s + 'Arm': s + 'Shoulder', s + 'ForeArm': s + 'Arm', s + 'Hand': s + 'ForeArm'})
    for f in FING:
        for i in (1, 2, 3):
            n = s + 'Hand' + f + str(i); CANON.append(n); PARENT[n] = s + 'Hand' if i == 1 else s + 'Hand' + f + str(i - 1)
    CANON += [s + 'UpLeg', s + 'Leg', s + 'Foot', s + 'ToeBase']
    PARENT.update({s + 'UpLeg': 'Hips', s + 'Leg': s + 'UpLeg', s + 'Foot': s + 'Leg', s + 'ToeBase': s + 'Foot'})
CHILD = {'Hips': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head', 'Head': 'HeadTop'}
for s in SIDES:
    CHILD.update({s + 'Shoulder': s + 'Arm', s + 'Arm': s + 'ForeArm', s + 'ForeArm': s + 'Hand', s + 'Hand': s + 'HandMiddle1', s + 'UpLeg': s + 'Leg', s + 'Leg': s + 'Foot', s + 'Foot': s + 'ToeBase'})
    for f in FING: CHILD[s + 'Hand' + f + '1'] = s + 'Hand' + f + '2'; CHILD[s + 'Hand' + f + '2'] = s + 'Hand' + f + '3'

MH = {'hips': 'Hips', 'spine': 'Spine', 'chest': 'Spine1', 'chest1': 'Spine2', 'neck': 'Neck', 'head': 'Head'}
MHS = {'shoulder': 'Shoulder', 'upper_arm': 'Arm', 'forearm': 'ForeArm', 'hand': 'Hand', 'thigh': 'UpLeg', 'shin': 'Leg', 'foot': 'Foot', 'toe': 'ToeBase'}
MHF = {'thumb': 'Thumb', 'f_index': 'Index', 'f_middle': 'Middle', 'f_ring': 'Ring', 'f_pinky': 'Pinky'}
def canon(name):
    n = re.sub(r'_\d+$', '', name)
    if ':' in n:
        n = n.split(':')[-1]
        if n == 'HeadTop_End': return 'HeadTop'
        return n if n in PARENT or n == 'Hips' else None
    if n in PARENT or n == 'Hips': return n
    if n == 'HeadTop_End': return 'HeadTop'
    if n in MH: return MH[n]
    m = re.match(r'^(\w+?)\.(L|R)$', n)
    if m and m.group(1) in MHS: return ('Left' if m.group(2) == 'L' else 'Right') + MHS[m.group(1)]
    m = re.match(r'^(thumb|f_index|f_middle|f_ring|f_pinky)\.0(\d)\.(L|R)$', n)
    if m: return ('Left' if m.group(3) == 'L' else 'Right') + 'Hand' + MHF[m.group(1)] + m.group(2)
    return None

def clear_scene():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.armatures, bpy.data.actions, bpy.data.materials, bpy.data.images, bpy.data.cameras, bpy.data.lights):
        for d in list(coll):
            if d.users == 0: coll.remove(d)

def frame_of(heads):
    """rotation taking a skeleton into the canonical frame: lateral (left) -> +X, up -> +Z, forward -> -Y"""
    up = (heads['Neck'] - heads['Hips']).normalized(); lat = (heads['LeftUpLeg'] - heads['RightUpLeg'])
    lat = (lat - up * lat.dot(up)).normalized(); fwd = lat.cross(up).normalized()
    return Matrix((lat, -fwd, up))  # rows

# ---------------- source clips ----------------
REF = {}
def load_clip(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]; A = next(o for o in new if o.type == 'ARMATURE')
    act = A.animation_data.action; f0, f1 = int(act.frame_range[0]), int(act.frame_range[1])
    mw = A.matrix_world; names = {}
    for b in A.data.bones:
        c = canon(b.name)
        if c and c not in names: names[c] = b.name
    sc = bpy.context.scene
    sc.frame_set(f0); A.data.pose_position = 'REST'; bpy.context.view_layer.update()
    heads = {c: mw @ A.data.bones[n].head_local for c, n in names.items()}
    R = frame_of(heads)
    if 'ref' not in REF:
        f_ = min(h.z for h in heads.values()); REF['ref'] = {c: R @ (h - Vector((0, 0, 0))) for c, h in heads.items()}
        z0_ = min(v.z for v in REF['ref'].values()); REF['ref'] = {c: v - Vector((0, 0, z0_)) for c, v in REF['ref'].items()}
    rest = {c: (mw.to_3x3() @ A.data.bones[n].matrix_local.to_3x3()).normalized().to_quaternion() for c, n in names.items()}
    yax = {c: (R @ (mw.to_3x3() @ A.data.bones[n].matrix_local.to_3x3() @ Vector((0, 1, 0)))).normalized() for c, n in names.items()}
    feet = min(heads[c].z for c in heads if 'ToeBase' in c or 'Foot' in c)
    hip_h = (heads['Hips'] - Vector((heads['Hips'].x, heads['Hips'].y, feet))).length
    dirs = {}
    for c in names:
        ch = CHILD.get(c)
        dirs[c] = (R @ (heads[ch] - heads[c])).normalized() if ch in heads else yax[c]
    A.data.pose_position = 'POSE'
    Rq = R.to_quaternion(); Rqi = Rq.inverted()
    frames = []
    for f in range(f0, f1 + 1):
        sc.frame_set(f)
        fr = {}
        for c, n in names.items():
            pb = A.pose.bones[n]; q = (mw.to_3x3() @ pb.matrix.to_3x3()).normalized().to_quaternion()
            fr[c] = Rq @ (q @ rest[c].inverted()) @ Rqi       # world delta in the canonical frame
        hp = mw @ A.pose.bones[names['Hips']].head
        fr['_hips'] = (R @ (hp - heads['Hips'])) / hip_h       # in hip heights
        frames.append(fr)
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions):
        if a.users == 0: bpy.data.actions.remove(a)
    return {'frames': frames, 'dirs': dirs, 'fps': sc.render.fps}

def mirror_clip(cl):
    sw = lambda c: c.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')
    fr2 = []
    for fr in cl['frames']:
        o = {}
        for c, q in fr.items():
            if c == '_hips': o[c] = Vector((-q.x, q.y, q.z)); continue
            o[sw(c)] = Quaternion((q.w, q.x, -q.y, -q.z))
        fr2.append(o)
    dirs = {sw(c): Vector((-v.x, v.y, v.z)) for c, v in cl['dirs'].items()}
    return {'frames': fr2, 'dirs': dirs, 'fps': cl['fps']}

def basis(d, n):
    d = d.normalized(); n = (n - d * n.dot(d)).normalized(); return Matrix((d, n, d.cross(n))).transposed()

def pose_override(cl, poses, ramp=8, extra=None):
    """replace some bones' world deltas with fixed poses: poses[c] = (dir, palm-normal or None); ramps in over `ramp` frames"""
    out = []
    for i, fr in enumerate(cl['frames']):
        k = min(1.0, i / ramp) if ramp else 1.0; k = k * k * (3 - 2 * k); o = dict(fr)
        for c, (v, n) in poses.items():
            if c not in cl['dirs']: continue
            s = cl['dirs'][c]
            if n is None: q = s.rotation_difference(v)
            else:
                m = Vector((0, 0, -1)); q = (basis(v, n) @ basis(s, m).inverted()).to_quaternion()
            o[c] = fr[c].slerp(q, k) if c in fr else q
        if extra: extra(o, i, k)
        out.append(o)
    return {'frames': out, 'dirs': cl['dirs'], 'fps': cl['fps']}

def V(*a): return Vector(a).normalized()
def hands_up(cl):
    P_ = {}
    for s, sg in (('Left', 1), ('Right', -1)):
        P_[s + 'Arm'] = (V(sg * 0.85, -0.35, 0.38), None)
        P_[s + 'ForeArm'] = (V(sg * 0.12, -0.12, 1), V(0, -1, 0))
        P_[s + 'Hand'] = (V(sg * 0.1, -0.05, 1), V(0, -1, 0))
        for f in FING:
            for i in (1, 2, 3): P_[s + 'Hand' + f + str(i)] = (V(sg * (0.35 if f == 'Thumb' else 0.06), -0.1, 1), V(0, -1, 0))
    def tremble(o, i, k):
        a = math.sin(i * 0.9) * 0.02 * k
        for c in ('LeftArm', 'RightArm'):
            if c in o: o[c] = Quaternion(Vector((0, 1, 0)), a) @ o[c]
    return pose_override(cl, P_, ramp=7, extra=tremble)
def cower(cl):
    P_ = {}
    for s, sg in (('Left', 1), ('Right', -1)):
        P_[s + 'Arm'] = (V(sg * 0.45, -0.6, 0.65), None)
        P_[s + 'ForeArm'] = (V(-sg * 0.75, -0.25, 0.6), V(0, 0, -1))
        P_[s + 'Hand'] = (V(-sg * 0.8, 0.1, 0.55), V(0, 0, -1))
    def bow(o, i, k):
        for c, a in (('Neck', 0.35), ('Head', 0.5), ('Spine2', 0.15)):
            if c in o: o[c] = Quaternion(Vector((1, 0, 0)), a * k + math.sin(i * 1.3) * 0.015) @ o[c]
    return pose_override(cl, P_, ramp=5, extra=bow)

PL = 'Packs/Pistol Handgun Locomotion Pack/'; MG = 'Packs/Pro Magic Pack/'; RF = 'Major Invasion/Pro Rifle Pack/'
CLIPS = [
    ('idle', PL + 'pistol idle.fbx'), ('walk', PL + 'pistol walk.fbx'), ('run', PL + 'pistol run.fbx'),
    ('kneel', PL + 'pistol kneeling idle.fbx'), ('hit_p', 'Packs/Pistol Extras/pistol hit.fbx'),
    ('hit_f', MG + 'Standing React Large From Front.fbx'), ('hit_b', MG + 'Standing React Large From Back.fbx'),
    ('hit_l', MG + 'Standing React Large From Left.fbx'), ('hit_r', MG + 'Standing React Large From Right.fbx'),
    ('hits_f', MG + 'Standing React Small From Front.fbx'), ('hits_b', MG + 'Standing React Small From Back.fbx'),
    ('hits_l', MG + 'Standing React Small From Left.fbx'), ('hits_r', MG + 'Standing React Small From Right.fbx'),
    ('hit_head', 'Knuckle Row/Brannigan/head_hit.fbx'),
    ('die_head', RF + 'death from front headshot.fbx'), ('die_f', RF + 'death from the front.fbx'), ('die_b', RF + 'death from the back.fbx'),
    ('die_bhead', RF + 'death from back headshot.fbx'), ('die_crouch', RF + 'death crouching headshot front.fbx'),
    ('die_r', RF + 'death from right.fbx'), ('die_l', ('mirror', 'die_r')),
    ('die_sl', MG + 'Standing React Death Left.fbx'), ('die_sr', MG + 'Standing React Death Right.fbx'),
    ('die_sf', MG + 'Standing React Death Forward.fbx'), ('die_sb', MG + 'Standing React Death Backward.fbx'),
    ('idle_civ', MG + 'standing idle.fbx'), ('walk_civ', MG + 'Standing Walk Forward.fbx'), ('run_civ', MG + 'Standing Run Forward.fbx'),
    ('rope', 'Steel Badge/anims/Climbing A Rope.fbx'),   # 0.8.4: only the SWAT man uses it; tools/cast/rope.py cuts it into assets/cast/mx/rope.json
    ('swagger', 'Knuckle Row/Brannigan/walk_swagger.fbx'), ('throw', 'Packs/Soccer Game Pack/goalkeeper overhand throw.fbx'),   # 0.8.6: the boss's walk and the firebomber's throw, cut out the same way
    ('hands', ('hands', 'idle')), ('cower', ('cower', MG + 'Crouch Idle.fbx')),
]
LOOP = {'idle', 'walk', 'run', 'swagger', 'kneel', 'idle_civ', 'walk_civ', 'run_civ', 'cower', 'hands'}

# ---------------- characters ----------------
def classify(img, mat):
    s = (img or mat).lower()
    if re.search(r'teeth|tongue', s): return 'drop'
    if re.search(r'hair|bun|eyebrow|lash', s): return 'hair'
    if re.search(r'^eye|_eye|eye_|high-poly|eyeball', s): return 'eyes'
    if re.search(r'face|scalp|middleage|man_dressed|body|skin|avatarhead', s): return 'skin'
    return 'cloth'

USE_POSE = {}
TEXLOG = {}
AUTO = {'merc_a': 1, 'merc_b': 1, 'merc_c': 1, 'merc_d': 1, 'mafia': 1}
CHARS = {
    'merc_a': ('mercs', r'^Object_12$', 6500), 'merc_b': ('mercs', r'^Object_14$', 6500),
    'merc_c': ('mercs', r'^Object_16$', 6500), 'merc_d': ('mercs', r'^Object_18$', 6500),
    'mafia': ('mafia', r'Mafia_Character', 7000),
    'suit': ('suitman', r'.', 7000),
    'worker': ('prisoner', r'.', 4000),
    'civ_f1': ('bizf', r'.', 6500),
    'civ_f2': ('civf_b', r'.', 6500),
}
if ARCADE or '--mx' in argv:   # --mx: the Mixamo people at full quality (7,000 tris, 1024 px textures)
    CHARS = {('mx_' + f[:-4].replace('_nonPBR', '').lower()): (f, r'.', 2600 if ARCADE else 7000) for f in sorted(os.listdir(MXRAW)) if f.endswith('.fbx')}

def pick_armature(objs, rx):
    best, bs = None, -1
    for a in [o for o in objs if o.type == 'ARMATURE']:
        users = [o for o in objs if o.type == 'MESH' and any(m.type == 'ARMATURE' and m.object == a for m in o.modifiers)]
        sc = sum(1 for o in users for m in o.data.materials if m and re.search(rx, m.name))
        if sc > bs: best, bs = a, sc
    return best


FINGER_RX = re.compile(r'Hand(Thumb|Index|Middle|Ring|Pinky)\d')
def _ss(a, b, x):
    k = min(1.0, max(0.0, (x - a) / max(1e-9, b - a))); return k * k * (3 - 2 * k)
def _tent(x, cs):
    """partition-of-unity weights over ascending centres cs (linear between neighbours, clamped at the ends)"""
    w = [0.0] * len(cs)
    if x <= cs[0]: w[0] = 1.0; return w
    if x >= cs[-1]: w[-1] = 1.0; return w
    for i in range(len(cs) - 1):
        if cs[i] <= x <= cs[i + 1]: u = (x - cs[i]) / (cs[i + 1] - cs[i]); w[i] = 1 - u; w[i + 1] = u; return w
    return w

def fit_fingers(vs, J, sd):
    """Mixamo-named finger chains from the hand mesh of a T/A-pose body. Hand frame: a = wrist->fingertips, l = across the palm
    towards the thumb (forward), n = palm normal. Knuckle line ~10 cm short of the fingertips; the four fingers share the width
    past it in equal bands (index on the thumb side); the thumb is what sticks out forward of the fingers' band, before the knuckles."""
    import numpy as np
    H = J[sd + 'Hand']; a = (H - J[sd + 'ForeArm']).normalized()
    hv = []
    for v in vs:
        d = v - H; t = d.dot(a)
        if t > -0.02 and (d - a * t).length < 0.12: hv.append((v, t))
    if len(hv) < 30: P(sd, 'fingers: too few hand verts', len(hv)); return None
    L = max(t for _, t in hv)
    if L < 0.06: P(sd, 'fingers: hand too short', round(L, 3)); return None
    q = np.array([tuple((v - H) - a * t) for v, t in hv if t > 0.3 * L])
    if len(q) < 10: return None
    ev, evec = np.linalg.eigh(np.cov(q.T)); l = Vector(evec[:, 2].tolist()); l = (l - a * l.dot(a)).normalized()
    if l.y > 0: l = -l                      # thumbs point forward (-Y) in a T or A pose
    n = a.cross(l).normalized()
    loc = [((v - H).dot(a), (v - H).dot(l), (v - H).dot(n)) for v, _ in hv]
    tk = L - min(0.55 * L, 0.10)
    fr = sorted(s for t, s, h in loc if t > tk + 0.01)
    if len(fr) < 8: P(sd, 'fingers: no finger region'); return None
    s_lo, s_hi = fr[int(0.03 * (len(fr) - 1))], fr[int(0.97 * (len(fr) - 1))]; W = max(0.03, s_hi - s_lo)
    palm = [h for t, s, h in loc if 0.2 * L <= t <= tk] or [0.0]; hm = sum(palm) / len(palm)
    def at(t, s, h): return H + a * t + l * s + n * h
    def hnear(t, s, ws):
        hs = [h for t_, s_, h in loc if abs(t_ - t) < 0.012 and abs(s_ - s) < ws]; return sum(hs) / len(hs) if hs else hm
    out = {'J': {}, 'tip': {}, 'H': H, 'a': a, 'l': l, 'n': n, 'tk': tk, 's_hi': s_hi, 'W': W, 'L': L}
    cs = []; tips = []
    for i, f in enumerate(('Index', 'Middle', 'Ring', 'Pinky')):
        c = s_hi - W * (i + 0.5) / 4; cs.append(c)
        tt = [t for t, s, h in loc if t > tk and abs(s - c) < W / 8]
        tip_t = max(tt) if tt else L; tip_t = max(tip_t, tk + 0.03); tips.append(tip_t)
        for j, u in enumerate((0.0, 0.45, 0.75)):
            t_ = tk + (tip_t - tk) * u; out['J'][sd + 'Hand' + f + str(j + 1)] = at(t_, c, hnear(t_, c, W / 8))
        out['tip'][sd + 'Hand' + f + '3'] = at(tip_t, c, hnear(tip_t, c, W / 8))
    th = [(t, s, h) for t, s, h in loc if t < tk + 0.02 and s > s_hi + 0.006]
    base = at(0.2 * tk, s_hi - 0.01, hm)
    if len(th) >= 6:
        tt, ts, th_ = max(th, key=lambda x: x[1] + 0.5 * x[0]); tip = at(tt, ts, th_)
    else: tip = at(tk + 0.02, s_hi + 0.03, hm)
    for j, u in enumerate((0.0, 0.4, 0.72)): out['J'][sd + 'HandThumb' + str(j + 1)] = base.lerp(tip, u)
    out['tip'][sd + 'HandThumb3'] = tip
    out.update(cs=cs, tips=tips, tbase=base, ttip=tip)
    P(sd, 'fingers fitted: hand len %.3f knuckle t %.3f width %.3f thumb verts %d, finger lens' % (L, tk, W, len(th)), [round(x - tk, 3) for x in tips])
    return out

def split_hand_weights(body, sd, hf):
    """share each hand vertex's <side>Hand weight out to the finger bones (distance/band based, smooth across joints and bands)"""
    gH = body.vertex_groups.get(sd + 'Hand')
    if gH is None: return
    G = {}
    for f in FING:
        for j in (1, 2, 3): nm = sd + 'Hand' + f + str(j); G[nm] = body.vertex_groups.get(nm) or body.vertex_groups.new(name=nm)
    H, a, l, n, tk, s_hi = hf['H'], hf['a'], hf['l'], hf['n'], hf['tk'], hf['s_hi']
    cs = hf['cs'][::-1]; names = ('Index', 'Middle', 'Ring', 'Pinky')[::-1]; tips = hf['tips'][::-1]
    tb, tt = hf['tbase'], hf['ttip']; tl = (tt - tb); tlen2 = max(1e-6, tl.dot(tl))
    moved = {'thumb': 0, 'fingers': 0}
    for v in body.data.vertices:
        wH = 0.0
        for ge in v.groups:
            if ge.group == gH.index: wH = ge.weight
        if wH <= 0: continue
        d = v.co - H; t = d.dot(a); s = d.dot(l)
        add = {}
        if t < tk + 0.03 and s > s_hi + 0.004:
            x = (v.co - tb).dot(tl) / tlen2; r = _ss(-0.05, 0.25, x)
            for j, w in enumerate(_tent(x, (0.2, 0.56, 0.86))): add[sd + 'HandThumb' + str(j + 1)] = r * w
            moved['thumb'] += 1
        elif t > tk - 0.025:
            r = _ss(tk - 0.025, tk + 0.012, t)
            for bi, bw in enumerate(_tent(s, cs)):
                if bw <= 0: continue
                u = (t - tk) / max(0.02, tips[bi] - tk)
                for j, w in enumerate(_tent(u, (0.225, 0.6, 0.875))): add[sd + 'Hand' + names[bi] + str(j + 1)] = add.get(sd + 'Hand' + names[bi] + str(j + 1), 0) + r * bw * w
            moved['fingers'] += 1
        else: continue
        tot = sum(add.values())
        gH.add([v.index], wH * (1 - tot), 'REPLACE')
        for nm, w in add.items():
            if w > 1e-4: G[nm].add([v.index], wH * w, 'ADD')
    P(sd, 'finger weights: verts moved', moved)

def auto_rig(objs, rx):
    """T-pose static mesh: fit the reference Mixamo skeleton to the body (slices through the mesh), bind with heat weights"""
    ms = [o for o in objs if o.type == 'MESH' and re.search(rx, o.name)]
    for o in ms:
        o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix.Identity(4)
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    body = bpy.context.view_layer.objects.active
    for o in list(bpy.data.objects):
        if o is not body: bpy.data.objects.remove(o, do_unlink=True)
    vs = [v.co.copy() for v in body.data.vertices]
    z0 = min(v.z for v in vs); z1 = max(v.z for v in vs); cx = (min(v.x for v in vs) + max(v.x for v in vs)) / 2
    low = [v for v in vs if v.z < z0 + 0.5 * (z1 - z0)]; cy = sum(v.y for v in low) / len(low)
    k = 1.8 / (z1 - z0); T = Matrix.Scale(k, 4) @ Matrix.Translation(Vector((-cx, -cy, -z0))); body.data.transform(T)
    vs = [v.co.copy() for v in body.data.vertices]
    ref = REF['ref']; top = ref['HeadTop'].z if 'HeadTop' in ref else max(v.z for v in ref.values()) * 1.06
    sz = 1.8 / (top * 1.04)
    span = max(abs(v.x) for v in vs); rspan = max(abs(ref[c].x) for c in ref if 'Hand' in c) * 1.06; sx = span / rspan
    J = {c: Vector((v.x * sx, v.y * sz, v.z * sz)) for c, v in ref.items()}
    def cen(sel, axes, fallback):
        pts = [v for v in vs if sel(v)]
        if len(pts) < 4: return fallback
        out = fallback.copy()
        for a in axes:
            lo_, hi_ = min(p[a] for p in pts), max(p[a] for p in pts); out[a] = (lo_ + hi_) / 2
        return out
    for c in ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'):
        j = J[c]; J[c] = cen(lambda v: abs(v.z - j.z) < 0.02 and abs(v.x) < 0.13, (1,), Vector((0, j.y, j.z)))
    for sd, sg in (('Left', 1), ('Right', -1)):
        # trace the arm from the fingertips inward (works for T and A poses): slice centres along x, following the arm's height
        side_vs = [v for v in vs if v.x * sg > 0.1 and v.z > 0.8]; tipx = max(v.x * sg for v in side_vs); poly = []; prev = None; xs = tipx - 0.008
        miss = 0; slope = 0.0
        while xs > 0.1 and miss < 6:
            pz = None if prev is None else prev + slope * 0.015
            sl = [v for v in side_vs if abs(v.x * sg - xs) < 0.012 and (pz is None or abs(v.z - pz) < 0.1)]
            if not sl: miss += 1; xs -= 0.015; continue
            miss = 0; zc = (min(v.z for v in sl) + max(v.z for v in sl)) / 2; yc = (min(v.y for v in sl) + max(v.y for v in sl)) / 2
            if len(poly) >= 3: slope = 0.7 * slope + 0.3 * ((zc - poly[-1].z) / max(0.015, abs(abs(poly[-1].x) - xs)))
            poly.append(Vector((sg * xs, yc, zc))); prev = zc; xs -= 0.015
        poly.reverse()
        ax = abs(ref[sd + 'Arm'].x) * sz
        pts = [p_ for p_ in poly if abs(p_.x) >= ax]
        if len(pts) >= 4 and min(abs(p_.x) for p_ in pts) < ax + 0.06:
            rA = (ref[sd + 'ForeArm'] - ref[sd + 'Arm']).length; rF = (ref[sd + 'Hand'] - ref[sd + 'ForeArm']).length; rH = rF * 0.62
            seg = [0.0]
            for i_ in range(1, len(pts)): seg.append(seg[-1] + (pts[i_] - pts[i_ - 1]).length)
            tot = seg[-1]
            def along(t):
                L_ = t * tot
                for i_ in range(1, len(pts)):
                    if seg[i_] >= L_: u = (L_ - seg[i_ - 1]) / max(1e-6, seg[i_] - seg[i_ - 1]); return pts[i_ - 1].lerp(pts[i_], u)
                return pts[-1].copy()
            J[sd + 'Arm'] = pts[0].copy(); J[sd + 'ForeArm'] = along(rA / (rA + rF + rH)); J[sd + 'Hand'] = along((rA + rF) / (rA + rF + rH))
            P('arm trace', sd, len(pts), 'pts, arm drop %.2f' % (pts[0].z - pts[-1].z))
        dh = J[sd + 'Hand'] - (Vector((ref[sd + 'Hand'].x * sx, ref[sd + 'Hand'].y * sz, ref[sd + 'Hand'].z * sz)))
        for c in list(J):
            if c.startswith(sd + 'Hand') and c != sd + 'Hand': J[c] = J[c] + dh
        sh = J[sd + 'Shoulder']; J[sd + 'Shoulder'] = Vector((sh.x * 0.6 + J[sd + 'Arm'].x * 0.15, J['Spine2'].y, max(J[sd + 'Arm'].z, J['Spine2'].z + 0.08)))
        for c in ('UpLeg', 'Leg', 'Foot'):
            j = J[sd + c]; J[sd + c] = cen(lambda v: abs(v.z - j.z) < 0.02 and v.x * sg > 0.01 and abs(v.x) < 0.35, (0, 1), j)
        f = J[sd + 'Foot']; toes = [v for v in vs if v.z < 0.07 and v.x * sg > 0.01 and abs(v.x) < 0.35]
        ty = min(v.y for v in toes) if toes else f.y - 0.15
        J[sd + 'ToeBase'] = Vector((f.x, f.y * 0.35 + ty * 0.65, 0.035))
    J['HeadTop'] = Vector((0, J['Head'].y, 1.8))
    for c in [c for c in J if re.search(r'Hand(Thumb|Index|Middle|Ring|Pinky)', c)]: del J[c]   # reference fingers dropped: rebuilt from the hand mesh below
    HF = {}
    for sd in SIDES:
        hf = fit_fingers(vs, J, sd)
        if hf: HF[sd] = hf; J.update(hf['J'])
    arm = bpy.data.armatures.new('auto'); A = bpy.data.objects.new('auto', arm); bpy.context.scene.collection.objects.link(A)
    bpy.context.view_layer.objects.active = A; bpy.ops.object.mode_set(mode='EDIT'); E = {}
    for c in CANON:
        if c not in J: continue
        eb = arm.edit_bones.new(c); eb.head = J[c]; ch = CHILD.get(c)
        d_ = (J[ch] - J[c]) if ch in J else ((J[c] - J[PARENT[c]]) * 0.7 if PARENT.get(c) in J else Vector((0, 0, 0.1)))
        if c == 'HeadTop': d_ = Vector((0, 0, 0.05))
        if 'ToeBase' in c: d_ = Vector((0, -0.07, 0))
        for hf in HF.values():
            if c in hf['tip']: d_ = hf['tip'][c] - J[c]
        if d_.length < 1e-3: d_ = Vector((0, 0, 0.03))
        eb.tail = J[c] + d_; E[c] = eb
    for c, eb in E.items():
        p = PARENT.get(c)
        if p in E: eb.parent = E[p]
        if FINGER_RX.search(c): eb.use_deform = False   # the heat pass weights the whole hand to <side>Hand; split_hand_weights shares it out
    E['HeadTop'].use_deform = False
    bpy.ops.object.mode_set(mode='OBJECT')
    # heat weights on a closed voxel proxy (the source is many open shells), then copied onto the real mesh
    px = body.copy(); px.data = body.data.copy(); bpy.context.scene.collection.objects.link(px)
    px.vertex_groups.clear(); rm = px.modifiers.new('rm', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.014
    bpy.context.view_layer.objects.active = px; bpy.ops.object.modifier_apply(modifier='rm')
    bpy.ops.object.select_all(action='DESELECT'); px.select_set(True); A.select_set(True); bpy.context.view_layer.objects.active = A
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    P('auto rig proxy', len(px.data.vertices), 'verts, unweighted', sum(1 for v in px.data.vertices if not any(g.weight > 0.01 for g in v.groups)))
    for vg in px.vertex_groups: body.vertex_groups.new(name=vg.name)
    dt = body.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = px; dt.use_vert_data = True; dt.data_types_verts = {'VGROUP_WEIGHTS'}
    dt.vert_mapping = 'POLYINTERP_NEAREST'; dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier='dt'); bpy.data.objects.remove(px, do_unlink=True)
    for sd, hf in HF.items(): split_hand_weights(body, sd, hf)
    for b in A.data.bones:
        if FINGER_RX.search(b.name): b.use_deform = True
    am = body.modifiers.new('rig', 'ARMATURE'); am.object = A; body.parent = A
    nz = sum(1 for v in body.data.vertices if not any(g.weight > 0.01 for g in v.groups))
    P('auto rig: unweighted after heat', nz, 'of', len(body.data.vertices))
    return A, [body], list(bpy.data.objects)

def build_char(key, blend, rx, budget, clips):
    clear_scene()
    if blend.endswith('.fbx'):
        before = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=os.path.join(MXRAW, blend), use_anim=False)
        objs = [o for o in bpy.data.objects if o not in before]
    else:
        with bpy.data.libraries.load(os.path.join(SRC, blend + '.blend')) as (s, d): d.objects = s.objects
        for o in d.objects: bpy.context.scene.collection.objects.link(o)
        objs = list(d.objects)
    if AUTO.get(key):
        A, _m, objs = auto_rig(objs, rx)
    else: A = pick_armature(objs, rx)
    if A.animation_data: A.animation_data.action = None
    A.data.pose_position = 'REST'; bpy.context.view_layer.update()
    meshes = [o for o in objs if o.type == 'MESH' and any(m.type == 'ARMATURE' and m.object == A for m in o.modifiers)]
    mw = A.matrix_world; src = {}
    for b in A.data.bones:
        c = canon(b.name)
        if c and c not in src: src[c] = b
    heads = {c: mw @ b.head_local for c, b in src.items()}
    if USE_POSE.get(key):
        # some Sketchfab skins only line up in their imported pose: take that pose as the new rest (geometry and joints)
        A.data.pose_position = 'POSE'; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        for o in meshes:
            if o.data.shape_keys:
                for sk_ in list(o.data.shape_keys.key_blocks)[1:]: o.shape_key_remove(sk_)
                o.shape_key_remove(o.data.shape_keys.key_blocks[0])
        dg.update(); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        for o in meshes:
            ev = o.evaluated_get(dg); me = ev.to_mesh()
            if len(me.vertices) == len(o.data.vertices):
                co = [0.0] * (3 * len(me.vertices)); me.vertices.foreach_get('co', co); o.data.vertices.foreach_set('co', co)
            ev.to_mesh_clear()
        heads = {c: mw @ A.pose.bones[b.name].head for c, b in src.items()}
        A.data.pose_position = 'REST'
    missing = [c for c in ('Hips', 'Spine', 'Neck', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot') if c not in heads]
    if missing: P(key, 'MISSING bones', missing, [b.name for b in A.data.bones][:40]); return None
    R = frame_of(heads)
    sk = [R @ h for h in heads.values()]; lo = Vector([min(v[i] for v in sk) for i in range(3)]); hi = Vector([max(v[i] for v in sk) for i in range(3)])
    span = (hi - lo).length; keep = []
    for o in meshes:
        mats = [m for m in o.data.materials if m]
        imgs = [n.image.name for m in mats if m.node_tree for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image]
        cls = classify(imgs[0] if imgs else None, mats[0].name if mats else o.name)
        if cls == 'drop' or not len(o.data.vertices): continue
        if o.data.shape_keys:
            for sk_ in list(o.data.shape_keys.key_blocks)[1:]: o.shape_key_remove(sk_)
            o.shape_key_remove(o.data.shape_keys.key_blocks[0])
        M = R.to_4x4() @ o.matrix_world
        cs = [M @ v.co for v in o.data.vertices]; c = sum(cs, Vector()) / len(cs)
        if not all(lo[i] - 0.3 * span <= c[i] <= hi[i] + 0.3 * span for i in range(3)):
            P(key, 'drop stray mesh', o.name, len(o.data.polygons)); continue
        o.data.transform(M); o.parent = None; o.matrix_world = Matrix.Identity(4)
        for m in list(o.modifiers): o.modifiers.remove(m)
        keep.append((o, cls))
    zs = [v.co.z for o, _ in keep for v in o.data.vertices]; z0, z1 = min(zs), max(zs); k = 1.8 / (z1 - z0)
    hc = R @ heads['Hips']; off = Vector((-hc.x, -hc.y, -z0))
    T = Matrix.Scale(k, 4) @ Matrix.Translation(off)
    for o, _ in keep: o.data.transform(T)
    J = {c: T @ (R @ h) for c, h in heads.items()}
    # broken glTF leaf bones (e.g. prisoner/bizf HeadTop_End) sit at the world origin in rest: their "joint" is at the feet, so the
    # Head bone would point down and its rest-direction correction (up vs down, anti-parallel) flips the head 180 degrees into the chest
    for c in [c for c, h in heads.items() if c != 'Hips' and h.length < 1e-4]: P(key, 'drop joint at origin', c); del J[c]
    hd_ = J['Head']; up_ = (J['Head'] - J['Neck']).normalized()
    if 'HeadTop' not in J or (J['HeadTop'] - hd_).dot(up_) < 0.05 or J['HeadTop'].z < hd_.z + 0.05:
        J['HeadTop'] = hd_ + Vector((0, 0, 0.2)); P(key, 'HeadTop rebuilt above Head', tuple(round(x, 3) for x in J['HeadTop']))
    for c in ('Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'HeadTop'):
        p_ = PARENT[c]
        if c in J and p_ in J and J[c].z < J[p_].z - 0.005: P(key, 'WARN spine chain joint below its parent', c, p_)
    arm = bpy.data.armatures.new(key + '_rig'); AR = bpy.data.objects.new(key + '_rig', arm); bpy.context.scene.collection.objects.link(AR)
    bpy.context.view_layer.objects.active = AR; bpy.ops.object.mode_set(mode='EDIT')
    E = {}
    for c in CANON:
        if c not in J: continue
        eb = arm.edit_bones.new(c); eb.head = J[c]
        ch = CHILD.get(c)
        if ch in J: d_ = J[ch] - J[c]
        elif c == 'HeadTop': d_ = Vector((0, 0, 0.06))
        elif 'ToeBase' in c: d_ = Vector((0, -0.07, 0))
        elif PARENT.get(c) in J: d_ = (J[c] - J[PARENT[c]]).normalized() * max(0.02, (J[c] - J[PARENT[c]]).length * 0.8)
        else: d_ = Vector((0, 0, 0.1))
        if d_.length < 1e-4: d_ = Vector((0, 0, 0.05))
        eb.tail = J[c] + d_
        eb.align_roll(Vector((0, 0, 1)) if abs(d_.normalized().y) > 0.7 else Vector((0, -1, 0)))
        E[c] = eb
    for c, eb in E.items():
        p = PARENT.get(c)
        while p and p not in E: p = PARENT.get(p)
        if p: eb.parent = E[p]; eb.use_connect = False
    h = J['RightHand']; hd = ((J['RightHandMiddle1'] if 'RightHandMiddle1' in J and not AUTO.get(key) else h + (h - J['RightForeArm']).normalized() * 0.08) - h)
    hdir = hd.normalized()
    # auto-rigged bodies keep their pre-finger Gun socket (forearm line, 4.4 cm past the wrist) so the game's pistol offsets still fit
    if 'RightHandIndex1' in J and 'RightHandPinky1' in J and not AUTO.get(key): th = J['RightHandIndex1'] - J['RightHandPinky1']
    else: th = Vector((0, -1, 0))
    th = (th - hdir * th.dot(hdir)).normalized(); palm = th.cross(hdir).normalized()
    g = arm.edit_bones.new('Gun'); g.head = h + hd * 0.55 + palm * 0.025; g.tail = g.head + hdir * 0.1; g.align_roll(th); g.parent = E['RightHand']; g.use_deform = False
    E['HeadTop'].use_deform = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for o, cls in keep:
        tgt = {}
        for vg in o.vertex_groups:
            b = A.data.bones.get(vg.name); c = None
            while b is not None:
                c = canon(b.name)
                if c in E and c != 'HeadTop': break
                c = None; b = b.parent
            tgt[vg.index] = c
        acc = {}
        for v in o.data.vertices:
            for ge in v.groups:
                c = tgt.get(ge.group)
                if c and ge.weight > 0: acc.setdefault(c, {}); acc[c][v.index] = acc[c].get(v.index, 0) + ge.weight
        o.vertex_groups.clear()
        for c, wm in acc.items():
            vg = o.vertex_groups.new(name=c)
            for vi, w in wm.items(): vg.add([vi], min(1.0, w), 'REPLACE')
        for m in o.data.materials:
            if m: m['cls'] = cls
    objs2 = [o for o, _ in keep]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs2: o.select_set(True)
    bpy.context.view_layer.objects.active = objs2[0]; bpy.ops.object.join(); body = bpy.context.view_layer.objects.active; body.name = key
    for o in list(bpy.data.objects):
        if o not in (body, AR): bpy.data.objects.remove(o, do_unlink=True)
    bones_pos = {c: (J[c], J.get(CHILD.get(c), J[c] + Vector((0, 0, 0.05)))) for c in E if c != 'HeadTop'}
    gi = {vg.name: vg for vg in body.vertex_groups}; fixed = 0; pruned = 0
    # prune weights from bones far from the vertex (stray influences stretch skin across the body)
    def segd(co, c):
        a, b = bones_pos[c]; ab = b - a; t = max(0, min(1, (co - a).dot(ab) / max(1e-6, ab.dot(ab)))); return (a + ab * t - co).length
    gname = {vg.index: vg.name for vg in body.vertex_groups}
    for v in body.data.vertices:
        ws = [(gname[g.group], g.weight) for g in v.groups if g.weight > 0 and gname[g.group] in bones_pos]
        if len(ws) < 1: continue
        ds = {c: segd(v.co, c) for c, _ in ws}; dmin = min(ds.values())
        for c, w in ws:
            if ds[c] > max(0.16, 2.2 * dmin + 0.05): gi[c].remove([v.index]); pruned += 1
    for v in body.data.vertices:
        if any(ge.weight > 0.01 for ge in v.groups): continue
        best, bd = None, 1e9
        for c, (a, b) in bones_pos.items():
            ab = b - a; t = max(0, min(1, (v.co - a).dot(ab) / max(1e-6, ab.dot(ab)))); dd = (a + ab * t - v.co).length
            if dd < bd: best, bd = c, dd
        vg = gi.get(best) or body.vertex_groups.new(name=best); gi[best] = vg; vg.add([v.index], 1.0, 'REPLACE'); fixed += 1
    bpy.context.view_layer.objects.active = body
    body.data.calc_loop_triangles(); tris = len(body.data.loop_triangles)
    if tris > budget and not KEEPRES:
        md = body.modifiers.new('dec', 'DECIMATE'); md.ratio = budget / tris; md.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier='dec')
    body.data.calc_loop_triangles(); tris2 = len(body.data.loop_triangles)
    bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    body.parent = AR; md = body.modifiers.new('rig', 'ARMATURE'); md.object = AR
    seen = set()
    for m in body.data.materials:
        if not m or m.name in seen: continue
        seen.add(m.name); cls = m.get('cls', 'cloth')
        if m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE' and n.image and n.image.size[0] > 0 and n.image.name not in seen:
                    seen.add(n.image.name); lim = 256 if ARCADE else (512 if cls in ('hair', 'eyes') else (2048 if KEEPRES else 1024))
                    w, hh = n.image.size; TEXLOG.setdefault(key, []).append('%s:%s %dx%d->%d' % (cls, n.image.name[:18], w, hh, min(lim, max(w, hh))))
                    if max(w, hh) > lim: n.image.scale(max(1, int(w * lim / max(w, hh))), max(1, int(hh * lim / max(w, hh))))
                if n.type == 'BSDF_PRINCIPLED':
                    try: n.inputs['Metallic'].default_value = 0; n.inputs['Roughness'].default_value = 0.8
                    except Exception: pass
            for n in [n for n in m.node_tree.nodes if n.type == 'NORMAL_MAP']: m.node_tree.nodes.remove(n)
            keepn = set(); stack = [l.from_node for l in m.node_tree.links if l.to_node.type == 'BSDF_PRINCIPLED' and l.to_socket.name in ('Base Color', 'Alpha')]
            while stack:
                n_ = stack.pop()
                if n_.name in keepn: continue
                keepn.add(n_.name); stack += [l.from_node for l in m.node_tree.links if l.to_node == n_]
            if any(n.type == 'BSDF_PRINCIPLED' for n in m.node_tree.nodes):
                for n in [n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.name not in keepn]: m.node_tree.nodes.remove(n)
            for n in [n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and (n.image.channels < 3 or n.image.depth in (8, 16))]:
                im = n.image; w, hh = im.size; px = list(im.pixels); ch = im.channels; out_ = [0.0] * (w * hh * 4)
                for i in range(w * hh):
                    g_ = px[i * ch]; out_[i * 4:i * 4 + 4] = [g_, g_, g_, px[i * ch + 1] if ch == 2 else 1.0]
                ni = bpy.data.images.new(im.name + '_rgb', w, hh, alpha=True); ni.pixels = out_; ni.pack(); n.image = ni
        m.name = cls + '_' + re.sub(r'[^A-Za-z0-9]', '', m.name)[:20]
    AR.rotation_mode = 'QUATERNION'; bpy.context.view_layer.update()
    Rt = {b.name: b.matrix_local.to_3x3().to_quaternion() for b in arm.bones}
    L = {b.name: b.matrix_local.copy() for b in arm.bones}
    tdir = {}
    for c in E:
        ch = CHILD.get(c)
        tdir[c] = (J[ch] - J[c]).normalized() if ch in J else (arm.bones[c].matrix_local.to_3x3() @ Vector((0, 1, 0))).normalized()
    feet = min(J[c].z for c in J if 'Foot' in c or 'ToeBase' in c); hip_h = J['Hips'].z - feet
    order = [c for c in CANON if c in E]
    AR.animation_data_create()
    info = {}
    for name, cl in clips.items():
        frames = cl['frames']; n = len(frames)
        C = {}
        # Mixamo's reduced-finger downloads (the pistol pack) carry only Thumb and Index: the index chain stands for the whole
        # mitten, so Middle/Ring/Pinky follow it (same world delta, same rest correction as the target's own index segment)
        SUB = {}
        for c in order:
            m_ = re.match(r'^(Left|Right)Hand(Middle|Ring|Pinky)(\d)$', c)
            if m_ and c not in cl['dirs'] and m_.group(1) + 'HandIndex' + m_.group(3) in cl['dirs']: SUB[c] = m_.group(1) + 'HandIndex' + m_.group(3)
        if SUB and name == 'idle': P(key, 'fingers driven by the clip index chain:', len(SUB), 'bones')
        for c in order:
            sd = cl['dirs'].get(SUB.get(c, c)); C[c] = (tdir[SUB[c]] if SUB.get(c) in tdir else tdir[c]).rotation_difference(sd) if sd is not None else Quaternion()
            if sd is not None and tdir[c].angle(sd) > math.radians(100):
                # near anti-parallel: the correction's axis is arbitrary (a 180 deg flip); a body is never built that far off the clip's rest
                if name == 'idle': P(key, 'WARN rest-direction correction %.0f deg on %s skipped' % (math.degrees(tdir[c].angle(sd)), c))
                C[c] = Quaternion()
        act = bpy.data.actions.new(key + '|' + name)
        try:
            slot = act.slots.new(id_type='OBJECT', name=AR.name)
            from bpy_extras import anim_utils
            cb = anim_utils.action_ensure_channelbag_for_slot(act, slot); FC = cb.fcurves
        except Exception as e:
            slot = None; FC = act.fcurves
        data = {c: [] for c in order}; hloc = []
        for fr in frames:
            M = {}
            for c in order:
                Dq = fr.get(SUB.get(c, c))
                if Dq is None:
                    p = PARENT.get(c)
                    while p and p not in fr: p = PARENT.get(p)
                    Dq = fr.get(p, Quaternion())
                W = (Dq @ C[c] @ Rt[c]).to_matrix()
                p = PARENT.get(c)
                while p and p not in E: p = PARENT.get(p)
                if p is None:
                    pos = J['Hips'] + fr['_hips'] * hip_h
                    Mw = Matrix.Translation(pos) @ W.to_4x4(); Bm = L[c].inverted() @ Mw
                    hloc.append(Bm.to_translation()); q = Bm.to_quaternion()
                else:
                    rel = L[p].inverted() @ L[c]
                    Bq = (rel.to_3x3().inverted() @ M[p].to_3x3().inverted() @ W).to_quaternion()
                    Mw = M[p] @ rel @ Bq.to_matrix().to_4x4(); q = Bq
                M[c] = Mw
                if data[c] and data[c][-1].dot(q) < 0: q = -q
                data[c].append(q)
        def thin(vals, tol):
            keep = [0]; a = 0
            while a < len(vals) - 1:
                b = a + 1
                while b + 1 < len(vals):
                    ok = True
                    for i in range(a + 1, b + 2):
                        t = (i - a) / (b + 1 - a)
                        if max(abs(vals[a][j] + (vals[b + 1][j] - vals[a][j]) * t - vals[i][j]) for j in range(len(vals[0]))) > tol: ok = False; break
                    if not ok: break
                    b += 1
                keep.append(b); a = b
            return keep
        def write(dp, nch, vals, tol):
            ks = thin(vals, tol)
            for i in range(nch):
                fc = FC.new(dp, index=i); fc.keyframe_points.add(len(ks)); co = []
                for f in ks: co += [f + 1, vals[f][i]]
                fc.keyframe_points.foreach_set('co', co); fc.keyframe_points.foreach_set('interpolation', [1] * len(ks)); fc.update()
            return len(ks)
        nk = 0
        for c in order: nk += write('pose.bones["%s"].rotation_quaternion' % c, 4, [tuple(q) for q in data[c]], 0.004 if 'Hand' in c and c[-1].isdigit() else 0.0025)
        nk += write('pose.bones["Hips"].location', 3, [tuple(v) for v in hloc], 0.004)
        tr = AR.animation_data.nla_tracks.new(); tr.name = name
        st = tr.strips.new(name, 1, act)
        try:
            if slot is not None: st.action_slot = slot
        except Exception: pass
        h0, h1 = frames[0]['_hips'], frames[-1]['_hips']
        info[name] = (n, tuple(round(x, 2) for x in (h1 - h0)))
    AR.animation_data.action = None
    P(key, 'pruned', pruned, 'tris', tris, '->', tris2, 'bones', len(arm.bones), 'unweighted fixed', fixed, 'mats', [m.name for m in body.data.materials])
    P(key, 'textures', TEXLOG.get(key))
    P(key, 'hips travel (hip heights, x=left y=back z=up):', {k: v[1] for k, v in info.items() if k not in LOOP})
    return AR, body

def verify(key, AR, body):
    """numbers for the log: head up and facing with the chest in the pistol idle; right-hand curl vs the rest pose"""
    sc = bpy.context.scene; tr = AR.animation_data.nla_tracks; mw = AR.matrix_world
    if not tr.get('idle'): return
    for t in tr: t.mute = True
    bn = AR.data.bones; pbs = AR.pose.bones
    fing = next((f for f in ('Middle', 'Index', 'Ring') if 'RightHand' + f + '3' in bn), None)
    tipv = None
    if fing:
        g = body.vertex_groups.get('RightHand' + fing + '3')
        if g:
            pc = (bn['RightHand'].head_local + bn['RightHand' + fing + '1'].head_local) / 2; best = -1
            for v in body.data.vertices:
                for ge in v.groups:
                    if ge.group == g.index and ge.weight > 0.5 and (v.co - pc).length > best: best = (v.co - pc).length; tipv = v.index
    def meas(rest=False):
        r = {}
        if rest:
            hp = lambda c: mw @ bn[c].head_local; tp = lambda c: mw @ bn[c].tail_local; co = lambda i: body.matrix_world @ body.data.vertices[i].co
        else:
            bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); pe = AR.evaluated_get(dg).pose.bones
            ev = body.evaluated_get(dg); me = ev.to_mesh(); vco = [ev.matrix_world @ me.vertices[tipv].co] if tipv is not None else []; ev.to_mesh_clear()
            hp = lambda c: mw @ pe[c].head; tp = lambda c: mw @ pe[c].tail; co = lambda i: vco[0]
        r['hz'] = hp('HeadTop').z - hp('Head').z
        if not rest:
            fw = lambda c: ((mw.to_3x3() @ pe[c].matrix.to_3x3() @ bn[c].matrix_local.to_3x3().inverted()) @ Vector((0, -1, 0))).normalized()
            r['face'] = fw('Head').dot(fw('Spine2'))
        if fing:
            pc = (hp('RightHand') + hp('RightHand' + fing + '1')) / 2
            r['bone'] = (tp('RightHand' + fing + '3') - pc).length
            if tipv is not None: r['mesh'] = (co(tipv) - pc).length
        return r
    r0 = meas(True)
    tr['idle'].mute = False; n = int(tr['idle'].strips[0].frame_end)
    for f in sorted({1, n // 4, n // 2, (3 * n) // 4, n}):
        sc.frame_set(f); r1 = meas()
        P(key, 'verify idle f%d: HeadTop-Head dz %+.3f m, face.chest %+.2f' % (f, r1['hz'], r1['face']),
          ('| R %s tip-palm bone %.3f (rest %.3f, %.0f%%)' % (fing, r1['bone'], r0['bone'], 100 * r1['bone'] / r0['bone'])) if fing else '| no finger bones',
          ('mesh %.3f (rest %.3f, %.0f%%)' % (r1['mesh'], r0['mesh'], 100 * r1['mesh'] / r0['mesh'])) if 'mesh' in r1 else '')
    tr['idle'].mute = True
    for t in tr: t.mute = False

def render_hand(key, AR, body):
    """512 px Workbench close-up of the right hand in the pistol idle"""
    sc = bpy.context.scene; tr = AR.animation_data.nla_tracks
    try: sc.render.engine = 'BLENDER_WORKBENCH'
    except TypeError: pass
    sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
    sc.render.resolution_x = sc.render.resolution_y = 512
    for t in tr: t.mute = True
    tr['idle'].mute = False; sc.frame_set(15); bpy.context.view_layer.update()
    pb = AR.pose.bones['RightHand']; c = AR.matrix_world @ ((pb.head + pb.tail) / 2)
    cam = bpy.data.objects.new('hcam', bpy.data.cameras.new('hcam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50
    for tag, d in (('a', Vector((-0.6, -1, 0.35))), ('b', Vector((0.2, -0.4, 1)))):
        d = d.normalized(); cam.location = c + d * 0.45; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (-d).to_track_quat('-Z', 'Y')
        sc.render.filepath = os.path.join(D, 'renders', '%s_hand_idle_%s.png' % (key, tag)); bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)
    for t in tr: t.mute = False

def render_checks(key, AR, body):
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_WORKBENCH'
    except TypeError: pass
    sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'
    sc.render.resolution_x, sc.render.resolution_y = 300, 400
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 50
    def snap(tag, frame, view):
        sc.frame_set(frame); bpy.context.view_layer.update()
        d = {'front': Vector((0, -1, 0.05)), 'tq': Vector((0.75, -0.75, 0.12)), 'side': Vector((1, 0, 0.05))}[view].normalized()
        tgt = Vector((0, 0, 0.9)); cam.location = tgt + d * 4.8
        cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (-d).to_track_quat('-Z', 'Y')
        sc.render.filepath = os.path.join(D, 'renders', '%s_%s_%s.png' % (key, tag, view)); bpy.ops.render.render(write_still=True)
    tr = AR.animation_data.nla_tracks
    for t in tr: t.mute = True
    snap('rest', 1, 'front'); snap('rest', 1, 'tq')
    for nm, fr in (('idle', 10), ('hands', 20), ('die_f', 60), ('cower', 20), ('run_civ', 8), ('hit_l', 12)):
        t = tr.get(nm)
        if not t: continue
        t.mute = False; snap(nm, fr, 'tq'); t.mute = True
    bpy.data.objects.remove(cam)


# ---------------- 0.5.3: criminal dress (ski mask, beanie, bandana, shades, leather gloves) ----------------
DRESS = {'mx_ch31': ['mask', 'gloves'], 'mx_ch28': ['beanie', 'shades', 'gloves'], 'mx_ch18': ['bandana', 'gloves'],
         'mx_ch33': ['shades'], 'mx_ch23': ['shades', 'gloves']}
def _knit(name, base, rib=True):
    import numpy as np
    W = 64; im = bpy.data.images.new(name, W, W); y, x = np.mgrid[0:W, 0:W]
    n = np.random.RandomState(7).rand(W, W) * 0.10
    r = (0.85 + 0.15 * np.cos(x * np.pi / 2)) if rib else np.ones((W, W))
    a = np.clip(r - n, 0, 1); px = np.zeros((W, W, 4)); 
    for i in range(3): px[..., i] = base[i] * a
    px[..., 3] = 1; im.pixels = px.ravel().tolist(); im.pack(); return im
def _mat(name, base, rough, rib=True):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = _knit(name + '_tex', base, rib); nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = 0; m['cls'] = 'cloth'; return m
def dress(key, AR, body):
    opts = DRESS.get(key)
    if not opts: return
    import bmesh
    H = AR.matrix_world @ AR.data.bones['Head'].head_local; T = AR.matrix_world @ AR.data.bones['HeadTop'].head_local; hh = T.z - H.z
    gi = {g.index: g.name for g in body.vertex_groups}
    me = body.data; mw = body.matrix_world
    HEAD = {'Head', 'HeadTop'}; HAND = {n for n in gi.values() if 'Hand' in n}
    def wsum(v, names): return sum(g.weight for g in v.groups if gi.get(g.group) in names)
    vh = [wsum(v, HEAD) for v in me.vertices]; vk = [wsum(v, HAND) for v in me.vertices]; co = [mw @ v.co for v in me.vertices]
    # the face's front at eye height, and the eye line (eyes sit about half way from the head joint to the crown)
    eyeZ = H.z + 0.47 * hh
    band = [c for c, w in zip(co, vh) if w > 0.5 and abs(c.z - eyeZ) < 0.025 and abs(c.x - H.x) < 0.035]
    front = min(c.y for c in band) if band else H.y - 0.09
    P('dress', key, opts, 'eyeZ %.3f front %.3f hh %.3f' % (eyeZ, front, hh))
    mats = {}
    def mi(k, base, rough, rib=True):
        if k not in mats: me.materials.append(_mat('cloth_' + key + '_' + k, base, rough, rib)); mats[k] = len(me.materials) - 1
        return mats[k]
    for p in me.polygons:
        ids = p.vertices; c = sum((co[i] for i in ids), Vector()) / len(ids); w = sum(vh[i] for i in ids) / len(ids); k = sum(vk[i] for i in ids) / len(ids)
        rel = (c.z - H.z) / hh; frontish = c.y < H.y - 0.02
        if 'gloves' in opts and k > 0.5: p.material_index = mi('gloves', (0.05, 0.045, 0.04), 0.45, False); continue
        if w < 0.5: continue
        if 'mask' in opts:
            slit = frontish and abs(c.z - eyeZ) < 0.022 and abs(c.x - H.x) < 0.07
            if not slit: p.material_index = mi('mask', (0.045, 0.045, 0.05), 0.95)
        if 'beanie' in opts and (rel > 0.58 or (rel > 0.42 and not frontish)): p.material_index = mi('beanie', (0.2, 0.22, 0.12), 0.95)
        if 'bandana' in opts and rel < 0.36 and c.y < H.y + 0.03: p.material_index = mi('bandana', (0.42, 0.06, 0.05), 0.9, False)
    if 'shades' in opts:
        # two lenses, a bridge and two arms back to the ears (the 0.5.3 first try, one slab, read as a censor bar)
        bm = bmesh.new()
        def blob(cx, cy, cz, sx, sy, sz, seg=10):
            r = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=6, radius=1.0)
            for v in r['verts']: v.co = Vector((cx + v.co.x * sx, cy + v.co.y * sy, cz + v.co.z * sz))
        def bar(c0, c1, t):
            r = bmesh.ops.create_cube(bm, size=1.0); d = c1 - c0; mid = (c0 + c1) / 2
            for v in r['verts']: v.co = Vector((mid.x + v.co.x * max(abs(d.x), t), mid.y + v.co.y * max(abs(d.y), t), mid.z + v.co.z * max(abs(d.z), t)))
        for sx in (-1, 1):
            blob(sx * 0.031, 0.0, 0.0, 0.026, 0.006, 0.018)
            bar(Vector((sx * 0.057, 0.002, 0.006)), Vector((sx * 0.07, 0.085, 0.004)), 0.004)
        bar(Vector((-0.008, -0.002, 0.008)), Vector((0.008, -0.002, 0.008)), 0.004)
        sh = bpy.data.meshes.new('shades'); bm.to_mesh(sh); bm.free()
        o = bpy.data.objects.new('shades', sh); bpy.context.scene.collection.objects.link(o)
        o.location = (H.x, front - 0.004, eyeZ + 0.003)
        sm = bpy.data.materials.new('shades_' + key); sm.use_nodes = True; bs = next(n for n in sm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        bs.inputs['Base Color'].default_value = (0.015, 0.02, 0.03, 1); bs.inputs['Roughness'].default_value = 0.08; bs.inputs['Metallic'].default_value = 0.6; sm['cls'] = 'cloth'
        sh.materials.append(sm); vg = o.vertex_groups.new(name='Head'); vg.add(list(range(len(sh.vertices))), 1.0, 'REPLACE')
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active = body; bpy.ops.object.join()

def main():
    os.makedirs(OUTD, exist_ok=True); os.makedirs(os.path.join(D, 'renders'), exist_ok=True)
    clear_scene(); bpy.context.scene.render.fps = 30
    clips = {}
    for name, spec in CLIPS:
        if CLIPONLY and name not in CLIPONLY and not (name == 'idle'): continue
        if isinstance(spec, tuple):
            if spec[0] == 'mirror':
                if spec[1] in clips: clips[name] = mirror_clip(clips[spec[1]])
                else: continue
            elif spec[0] == 'hands': clips[name] = hands_up({'frames': clips[spec[1]]['frames'][:30], 'dirs': clips[spec[1]]['dirs'], 'fps': 30})
            elif spec[0] == 'cower': clips[name] = cower(load_clip(os.path.join(MX, spec[1])))
        else: clips[name] = load_clip(os.path.join(MX, spec))
        P('clip', name, len(clips[name]['frames']), 'frames')
    for key, (blend, rx, budget) in CHARS.items():
        if ONLY and key not in ONLY: continue
        try:
            r = build_char(key, blend, rx, budget, clips)
            if not r: continue
            AR, body = r
            # 0.5.3 dress pass (recoloured polygons and sphere shades) was rejected by the user; opt-in only
            try:
                if '--dress' in sys.argv: dress(key, AR, body)
            except Exception: import traceback; P(key, 'dress failed', traceback.format_exc())
            try: verify(key, AR, body)
            except Exception: import traceback; P(key, 'verify failed', traceback.format_exc())
            if '--handrender' in argv and key in ('merc_a', 'mafia'): render_hand(key, AR, body)
            if RENDER: render_checks(key, AR, body)
            for t in AR.animation_data.nla_tracks: t.mute = False
            bpy.ops.object.select_all(action='DESELECT'); AR.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active = AR
            fp = os.path.join(OUTD, key + '.glb'); kw = dict(filepath=fp, export_format='GLB', use_selection=True, export_animations=True,
                export_animation_mode='NLA_TRACKS', export_skins=True, export_morph=False, export_yup=True, export_image_format='WEBP',
                export_image_quality=82, export_optimize_animation_size=True, export_def_bones=False, export_reset_pose_bones=True, export_force_sampling=False)
            for _ in range(6):
                try: bpy.ops.export_scene.gltf(**kw); break
                except TypeError as e:
                    bad = re.search(r'"(\w+)"', str(e)); P('export arg drop', e)
                    if bad and bad.group(1) in kw: kw.pop(bad.group(1))
                    else: raise
            P(key, 'exported', fp, os.path.getsize(fp) // 1024, 'KB')
        except Exception as e:
            import traceback; P(key, 'FAILED', traceback.format_exc())
main()
LOG.close()
