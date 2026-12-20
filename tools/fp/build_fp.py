"""Steel Badge first-person viewmodel (assets/fp/fp_pistol.glb): a plain-clothes detective's two-handed service pistol. Background Blender:
  1. full-res suit man (the cast's 'suit', not decimated, 2K textures, Mixamo pistol idle):
       blender -b --factory-startup --python tools/cast/build.py -- suit --norender --clips=idle --keepres --out=<dir>
  2. blender -b --factory-startup --python tools/fp/build_fp.py -- <dir>/suit.glb <Game Assets>/Models/People/Jacob Character/jacob_v10.glb
       tools/fp/src/m1911_parts.glb assets/fp/fp_pistol.glb <render dir>
What it does: charcoal suit sleeves, white shirt cuffs and adult hands from the suit man. The fingers take the animator's Mixamo 'Pistol
Idle' grip (from the studio avatar, transferred as directions in the hand frame; the support hand's fingers close like the shooting
hand's). The M1911 (frame, slide, mag from m1911_parts.glb, the 0.2.0 build, scaled to true size) is fitted into the right fist (handle
axis on the knuckle line, grip rake). The gun is set low right in front of the eye, upright, barrel turned in toward the crosshair
line; both arms reach it by two-bone IK with the elbows dropped, the forearms take the wrist roll (no wrung cuffs), the support hand
wraps the left of the grip (thumbs forward along the frame), and the arms are cut at the shoulder, behind the eye. Factory rollmarks
are painted out of the pistol textures. Everything is re-rooted into the CAMERA frame (glTF: eye at the origin, -Z ahead, +Y up).
Nodes: armR, armL, frame, slide, mag, Muzzle, Eject, Grip.  Tuning by env vars (GPOS, YAW, PIT, EYEFWD, EYEUP, PR_POLE, PL_POLE, LFWD,
LPALM, HUP, HFW ...); the defaults are the shipped framing."""
import bpy, sys, os, math
import numpy as np
from mathutils import Vector as V, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index("--") + 1:]; SUIT, JAC, OLD, OUT, RD = a[:5]
E = lambda k, d: os.environ.get(k, d)
FR = int(E("FR", "10")); JFR = int(E("JFR", "20"))
PR = [float(x) for x in E("GPOS", "0.15,0.18,0.55").split(",")]   # grip centre: right, down, forward of the eye (m)
GK = float(E("GK", "1.42")); RAKE = math.radians(float(E("RAKE", "16")))
LROT = math.radians(float(E("LROT", "-30"))); LZ = float(E("LZ", "-0.012")); LNEED = int(E("LNEED", "40"))
os.makedirs(RD, exist_ok=True)
sc = bpy.context.scene; VL = bpy.context.view_layer
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def imp(fp):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=fp); new = [o for o in bpy.data.objects if o not in before]
    for o in [o for o in new if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o); new.remove(o)
    return new
def setact(A, key):
    act = next(x for x in bpy.data.actions if key in x.name); ad = A.animation_data or A.animation_data_create(); ad.action = act
    try:
        if act.slots: ad.action_slot = act.slots[0]
    except Exception: pass
    return ad
# ---- 1. the animator's pistol grip: finger directions in the hand frame, from the avatar's Mixamo 'Pistol Idle'
jn = imp(JAC); JA = next(o for o in jn if o.type == "ARMATURE"); jad = setact(JA, "Pistol Pistol Idle"); sc.frame_set(JFR); VL.update()
FING = ("Thumb", "Index", "Middle", "Ring", "Pinky")
def hframe(A, s):
    h = lambda n: A.pose.bones[n].head
    w = h(s + "Hand"); f = (h(s + "HandMiddle1") - w).normalized(); l = h(s + "HandIndex1") - h(s + "HandPinky1"); l = (l - f * l.dot(f)).normalized()
    return Matrix((f, l, f.cross(l))).transposed(), w   # columns f, l, n (armature space)
GRIP = {}
for s in ("Right", "Left"):
    Bf, w = hframe(JA, s); Bi = Bf.inverted()
    for F in FING:
        hs = [JA.pose.bones["%sHand%s%d" % (s, F, i)].head for i in (1, 2, 3)]
        d1 = Bi @ (hs[1] - hs[0]).normalized(); d2 = Bi @ (hs[2] - hs[1]).normalized(); d3 = d1.rotation_difference(d2) @ d2
        GRIP[(s, F)] = (d1, d2, d3)
LCURL = float(E("LCURL", "0.85"))
for F in FING[1:]:   # the support fingers wrap like the shooting hand (mirrored), so they close round the front of the grip
    m = [V((d.x, d.y, -d.z)) for d in GRIP[("Right", "Middle" if F == "Index" else F)]]   # (the shooting index is on the trigger, straight); GRIP[("Left", F)] = tuple(a_.slerp(b_, LCURL) for a_, b_ in zip(GRIP[("Left", F)], m))
for o in jn:
    if o.name in bpy.data.objects: bpy.data.objects.remove(o)
for x in list(bpy.data.actions):
    if "Pistol" in x.name or "idle" not in x.name: bpy.data.actions.remove(x)
# ---- 2. the suit man, clip pose frozen
sn = imp(SUIT); arm = next(o for o in sn if o.type == "ARMATURE"); body = next(o for o in sn if o.type == "MESH")
ad = setact(arm, "idle"); sc.frame_set(FR); VL.update()
for pb in arm.pose.bones:   # freeze the evaluated clip pose into the bones, then drop the action
    pb.matrix_basis = pb.matrix_basis.copy()
mb = {pb.name: pb.matrix_basis.copy() for pb in arm.pose.bones}; ad.action = None
for pb in arm.pose.bones: pb.matrix_basis = mb[pb.name]
VL.update()
AW = arm.matrix_world; AWi = AW.inverted()
def bw(n): return AW @ arm.pose.bones[n].head
def setrot(pb, q):
    M = pb.matrix.copy(); pb.matrix = Matrix.Translation(M.translation) @ (q.to_matrix() @ M.to_3x3()).to_4x4(); VL.update()
# distal segments: the rig's last finger bones don't point along the finger, so use the fingertip vertex (fixed in the bone's frame)
dg_ = bpy.context.evaluated_depsgraph_get(); me_ = bpy.data.meshes.new_from_object(body.evaluated_get(dg_), depsgraph=dg_); me_.transform(body.matrix_world)
gix = {g.index: g.name for g in body.vertex_groups}; TIPL = {}
for s_ in ("Right", "Left"):
    for F in FING:
        bn = "%sHand%s3" % (s_, F); pb = arm.pose.bones[bn]; hd = AW @ pb.head; bestd = -1; tip = None
        for v in body.data.vertices:
            if any(gix[g.group] == bn and g.weight > 0.5 for g in v.groups):
                d_ = (me_.vertices[v.index].co - hd).length
                if d_ > bestd: bestd, tip = d_, me_.vertices[v.index].co.copy()
        TIPL[bn] = (AW @ pb.matrix).inverted() @ tip
def fingers(s):
    Bf, w = hframe(arm, s)
    for F in FING:
        d = GRIP[(s, F)]
        for i in (1, 2, 3):
            pb = arm.pose.bones["%sHand%s%d" % (s, F, i)]
            if i < 3: cur = arm.pose.bones["%sHand%s%d" % (s, F, i + 1)].head - pb.head
            else: cur = AWi.to_3x3() @ ((AW @ pb.matrix) @ TIPL[pb.name] - AW @ pb.head)
            setrot(pb, cur.normalized().rotation_difference((Bf @ d[i - 1]).normalized()))
b3 = arm.pose.bones["RightHandIndex3"]; print("FP2 distal bone axis vs segment deg %.0f" % math.degrees(b3.matrix.to_3x3().col[1].angle(b3.head - arm.pose.bones["RightHandIndex2"].head)))
fingers("Right"); fingers("Left")
for s_ in ("Right", "Left"):
    Bf_, w_ = hframe(arm, s_); 
    for F in ("Index", "Middle", "Pinky"):
        pb = arm.pose.bones["%sHand%s3" % (s_, F)]; tip = AWi @ ((AW @ pb.matrix) @ TIPL[pb.name]); k1 = arm.pose.bones["%sHand%s1" % (s_, F)].head
        print("FP2 curl", s_, F, "tip in hand frame", tuple(round(x, 3) for x in (Bf_.inverted() @ (tip - k1))), "grip dirs", [tuple(round(x, 2) for x in d) for d in GRIP[(s_, F)]])
# ---- 3. the fist: circle through the middle/ring/pinky joints -> grip centre and axes
def circ3(Pts):
    c0 = Pts.mean(0); u, sv, vt = np.linalg.svd(Pts - c0); e1, e2 = vt[0], vt[1]
    xy = np.array([[(p - c0).dot(e1), (p - c0).dot(e2)] for p in Pts]); Am = np.hstack([2 * xy, np.ones((len(xy), 1))]); bm = (xy ** 2).sum(1)
    cx_, cy_, cc = np.linalg.lstsq(Am, bm, rcond=None)[0]; return c0 + e1 * cx_ + e2 * cy_, math.sqrt(max(cc + cx_ ** 2 + cy_ ** 2, 0))
cs = []; rs = []
for k in ("Middle", "Ring", "Pinky"):
    h = [np.array(bw("RightHand%s%d" % (k, j))) for j in (1, 2, 3)]; tv = h[2] + (h[2] - h[1]) * 0.9
    c, r = circ3(np.array([h[0], h[1], h[2], tv])); cs.append(c); rs.append(r)
c0 = V(tuple(np.array(cs).mean(0)))
fwd_t = (bw("RightHandMiddle1") - bw("RightHand")).normalized(); kn = bw("RightHandIndex1") - bw("RightHandPinky1"); up_t = (kn - fwd_t * kn.dot(fwd_t)).normalized()
print("FP2 fist radius mm", [round(r * 1000, 1) for r in rs])
def B(f, u): return Matrix((f.cross(u), f, u)).transposed()
# ---- 4. the pistol (old viewmodel parts, already assembled: frame, slide, mag; empties Grip, Muzzle, Eject; barrel +Y, up +Z)
gn = imp(OLD); go = {o.name: o for o in gn}
for o in gn:
    if o.type == "MESH": o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
gpos = {k: go[k].matrix_world.translation.copy() for k in ("Grip", "Muzzle", "Eject")}
for n in ("armR", "armL", "Grip", "Muzzle", "Eject"): bpy.data.objects.remove(go[n])   # (the new empties must take these exact names)
frame, slide, mag = go["frame"], go["slide"], go["mag"]
Lg = Matrix.Scale(GK, 4) @ (Matrix.Translation(gpos["Grip"])).inverted()   # fp world -> gun local (scaled, grip at origin, +Y barrel, +Z up)
gax = V((0, math.sin(RAKE), math.cos(RAKE))); fl = V((0, math.cos(RAKE), -math.sin(RAKE)))
R = (B(fwd_t, up_t) @ B(fl, gax).transposed()).to_4x4(); G0 = Matrix.Translation(c0) @ R @ Matrix.Translation(-gax * float(E("HUP", "-0.008")) + V((0, float(E("HFW", "0.01")), 0))); G0i = G0.inverted()
for o in (frame, slide, mag): o.data.transform(Lg)
loc = {k: Lg @ p for k, p in gpos.items()}
X = np.array([v.co[:] for v in frame.data.vertices]); print("FP2 gun length mm %.0f height mm %.0f; handle depth at grip mm %.0f" % (np.ptp(X[:, 1]) * 1000, np.ptp(X[:, 2]) * 1000, np.ptp(X[np.abs(X[:, 2]) < 0.01][:, 1]) * 1000))
# ---- 5. where the player holds it: eye from the shoulders, gun low right, barrel straight ahead, upright
FWD = V((0, -1, 0)); UPW = V((0, 0, 1)); RGT = FWD.cross(UPW)
SHR, SHL = bw("RightArm"), bw("LeftArm"); EYE = (SHR + SHL) / 2 + UPW * float(E("EYEUP", "0.25")) + FWD * float(E("EYEFWD", "-0.35"))
YAW = math.radians(float(E("YAW", "12"))); PIT = math.radians(float(E("PIT", "3")))   # barrel turned in toward the crosshair line, a touch of rise
Gd = Matrix.Translation(EYE + RGT * PR[0] - UPW * PR[1] + FWD * PR[2]) @ Matrix.Rotation(YAW, 4, UPW) @ Matrix.Rotation(PIT, 4, RGT) @ B(FWD, UPW).to_4x4()
def bm_(n): return AW @ arm.pose.bones[n].matrix
Mrh_g = G0i @ bm_("RightHand"); Mlh_g = G0i @ bm_("LeftHand")
Tr = Gd @ Mrh_g
# the support hand: rolled under the gun and slid toward the right fist (gun-local +X) until it touches
dg0 = bpy.context.evaluated_depsgraph_get(); me0 = bpy.data.meshes.new_from_object(body.evaluated_get(dg0), depsgraph=dg0); me0.transform(body.matrix_world)
gi0 = {g.index: g.name for g in body.vertex_groups}; LH = []; RH = []
for v in body.data.vertices:
    wl = sum(g.weight for g in v.groups if gi0[g.group].startswith("LeftHand")); wr = sum(g.weight for g in v.groups if gi0[g.group].startswith("RightHand"))
    if wl > 0.5: LH.append(G0i @ me0.vertices[v.index].co)
    elif wr > 0.5: RH.append(G0i @ me0.vertices[v.index].co)
GV = []; GF = []
for o in (frame, slide, mag):
    b0 = len(GV); GV += [v.co.copy() for v in o.data.vertices]; GF += [tuple(b0 + i for i in p.vertices) for p in o.data.polygons]
GV0 = len(GV); GV += RH; GF += [(GV0 + i, GV0 + i, GV0 + i) for i in range(len(RH))]
T_ = BVHTree.FromPolygons(GV, GF)
def vec(k, d): return V([float(x) for x in E(k, d).split(",")]).normalized() if k != "LANCH" else V([float(x) for x in E(k, d).split(",")])
# support hand target in gun-local coords: fingers forward and across under the front of the grip, palm toward the handle (left side, from below)
Hb = bm_("LeftHand"); Bl, wl_ = hframe(arm, "Left"); Bl = AW.to_3x3() @ Bl
tipm = (AW @ arm.pose.bones["LeftHandMiddle3"].matrix) @ TIPL["LeftHandMiddle3"]
sgn = 1 if (tipm - bw("LeftHandMiddle1")).dot(Bl.col[2]) > 0 else -1     # which way the palm faces in this rig
Pc = (bw("LeftHand") + bw("LeftHandMiddle1")) / 2 + Bl.col[2] * sgn * 0.012
fd = vec("LFWD", "0.15,0.75,0.45"); pd = vec("LPALM", "1,0,-0.25"); pd = (pd - fd * pd.dot(fd)).normalized()
nd = pd * sgn; ld = nd.cross(fd); Hd = Matrix((fd, ld, nd)).transposed()
Rt = Hd @ Bl.inverted() @ Hb.to_3x3()        # bone rotation (gun-local) that puts the hand frame on (fd, ld, nd)
off = Hd @ Bl.inverted() @ (Pc - Hb.translation)
LH0 = [Hb.inverted() @ (G0 @ p) for p in LH]   # support-hand verts in the hand bone's frame
anch = vec("LANCH", "-0.022,0.0,0.0")
GVg = GV[:GV0]; GFg = [f for f in GF if f[0] < GV0]; TG = BVHTree.FromPolygons(GVg, GFg)
TRh = BVHTree.FromPolygons(GV[GV0:], [(i, i, i) for i in range(len(GV) - GV0)])
best = None; bsc = -1e9
for k in range(int(E("LK0", "-3")), int(E("LK1", "4"))):
    P_ = anch + pd * (k * 0.0015); M_ = Matrix.Translation(P_ - off) @ Rt.to_4x4(); ins = con = rh = 0
    for p in LH0[::2]:
        q = M_ @ p; lc, nr, ix, d = TG.find_nearest(q)
        if lc is not None and d < 0.03:
            if (q - lc).dot(nr) < -0.0005: ins += 1
            elif d < 0.003: con += 1
        r_ = TRh.find_nearest(q)
        if r_[0] is not None and r_[3] < 0.003: rh += 1
    sc_ = con + 0.5 * rh - 4 * ins
    if sc_ > bsc: bsc, best, bk = sc_, M_, (k, con, rh, ins)
print("FP2 support hand step/contact/onright/inside", bk, "palm", tuple(round(x, 3) for x in (best @ (Hb.inverted() @ Pc))))
Tl = Gd @ best
# two-bone IK from the joint heads, elbows down and out; wrists copy the target rotation
def ik2(side, T, pole):
    a_, f_, h_ = (arm.pose.bones[side + n] for n in ("Arm", "ForeArm", "Hand"))
    Ta = AWi @ T.translation; Pa = AWi @ pole
    S, E_, W = a_.head.copy(), f_.head.copy(), h_.head.copy(); la, lb = (E_ - S).length, (W - E_).length
    dn = (Ta - S); d = min(dn.length, (la + lb) * 0.999); dn.normalize()
    x = (la * la - lb * lb + d * d) / (2 * d); y = math.sqrt(max(0.0, la * la - x * x))
    pp = (Pa - S); pp = (pp - dn * pp.dot(dn)).normalized(); En = S + dn * x + pp * y
    setrot(a_, (E_ - S).rotation_difference(En - S))
    E2, W2 = f_.head.copy(), h_.head.copy(); setrot(f_, (W2 - E2).rotation_difference(Ta - E2))
    t = bpy.data.objects.new("T" + side, None); sc.collection.objects.link(t); t.matrix_world = Matrix.LocRotScale(T.translation, T.to_quaternion(), V((1, 1, 1)))
    cr = h_.constraints.new("COPY_ROTATION"); cr.target = t; cr.target_space = "WORLD"; cr.owner_space = "WORLD"; VL.update()
    print("FP2 %s reach %.2f of chain" % (side, (T.translation - bw(side + "Arm")).length / (la + lb)))
pr_ = [float(x) for x in E("PR_POLE", "0.45,-0.55").split(",")]; pl_ = [float(x) for x in E("PL_POLE", "-0.15,-0.8").split(",")]
ik2("Right", Tr, SHR + RGT * pr_[0] + UPW * pr_[1])
ik2("Left", Tl, SHL + RGT * pl_[0] + UPW * pl_[1])
def thumb(side, tgt_local):   # lay the thumb along the left of the frame: aim its tip at a point on the frame
    t1 = arm.pose.bones[side + "HandThumb1"]; t3 = arm.pose.bones[side + "HandThumb3"]
    tipw = (AW @ t3.matrix) @ TIPL[side + "HandThumb3"]; cur = AWi.to_3x3() @ (tipw - AW @ t1.head)
    want = AWi @ (Gd @ tgt_local) - t1.head
    setrot(t1, cur.rotation_difference(want))
    tipw = (AW @ t3.matrix) @ TIPL[side + "HandThumb3"]; print("FP2 %s thumb tip miss mm %.0f" % (side, ((Gd.inverted() @ tipw) - tgt_local).length * 1000))
thumb("Right", V([float(x) for x in E("RTHP", "-0.022,0.065,0.055").split(",")]))
thumb("Left", V([float(x) for x in E("LTHP", "-0.03,0.07,0.03").split(",")]))
# support thumb laid forward along the left of the frame
# forearm twist: take the wrist roll into the forearm (as a real radius/ulna does), so the cuff and sleeve don't wring and balloon
TWF = float(E("TWF", "0.9"))
for side in ("Right", "Left"):
    f_ = arm.pose.bones[side + "ForeArm"]; h_ = arm.pose.bones[side + "Hand"]
    Mf = f_.matrix.to_3x3().normalized(); Mh = h_.matrix.to_3x3().normalized()
    Rf = f_.bone.matrix_local.to_3x3().normalized(); Rh = h_.bone.matrix_local.to_3x3().normalized()
    Dl = (Mf.inverted() @ Mh) @ (Rf.inverted() @ Rh).inverted(); q = Dl.to_quaternion()
    ax = (h_.head - f_.head).normalized(); axl = (Mf.inverted() @ ax).normalized()
    tw = V((q.x, q.y, q.z)).dot(axl); ang = 2 * math.atan2(tw, q.w)
    if ang > math.pi: ang -= 2 * math.pi
    if ang < -math.pi: ang += 2 * math.pi
    setrot(f_, Quaternion(ax, ang * TWF)); print("FP2 %s forearm twist deg %.0f" % (side, math.degrees(ang)))
for side, T in (("Right", Tr), ("Left", Tl)):
    hb = bm_(side + "Hand"); print("FP2 %s wrist err mm %.1f rot err deg %.1f" % (side, (hb.translation - T.translation).length * 1000, math.degrees(hb.to_quaternion().rotation_difference(T.to_quaternion()).angle)))
# ---- 6. bake the posed body; cut forearms + hands (with the sleeve and cuff)
for o in (frame, slide, mag): o.data.transform(Gd)
dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(body.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(body.matrix_world)
gi = {g.index: g.name for g in body.vertex_groups}; NV = len(body.data.vertices)
W = {k: np.zeros(NV) for k in ("R", "L", "Rarm", "Larm")}
for v in body.data.vertices:
    for g in v.groups:
        nm = gi[g.group]
        for s, S in (("R", "Right"), ("L", "Left")):
            if nm.startswith(S + "ForeArm") or nm.startswith(S + "Hand"): W[s][v.index] += g.weight
            elif nm == S + "Arm": W[s + "arm"][v.index] += g.weight
KEEP = float(E("KEEP", "0.3"))
import bmesh
def cut(side, name):
    o = bpy.data.objects.new(name, me.copy()); sc.collection.objects.link(o)
    keep = W[side] + W[side + "arm"] > KEEP   # forearm, hand and the whole upper arm: the cut is at the shoulder, behind the eye, never on screen
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep[v.index]], context="VERTS"); bm.to_mesh(o.data); bm.free()
    print("FP2", name, "verts", len(o.data.vertices)); return o
SLV = float(E("SLV", "0.92"))   # slim the sleeves toward the forearm axis (leave the cuff and the hand alone)
if SLV < 1:
    for s_, S in (("R", "Right"), ("L", "Left")):
        Wp = bw(S + "Hand"); Ep = bw(S + "ForeArm"); ax = (Ep - Wp); Lx = ax.length; ax.normalize()
        for v in me.vertices:
            if W[s_][v.index] + W[s_ + "arm"][v.index] < 0.3: continue
            t = (v.co - Wp).dot(ax)
            if t <= 0.035: continue
            k = min(1.0, (t - 0.035) / 0.06); c_ = Wp + ax * t; v.co = c_ + (v.co - c_) * (1 - (1 - SLV) * k)
armR = cut("R", "armR"); armL = cut("L", "armL")
for o in (armR, armL):
    for p in o.data.polygons: p.use_smooth = True
# contact check: hand verts inside / near the gun
GV = []; GF = []
for o in (frame, slide):
    b0 = len(GV); GV += [v.co.copy() for v in o.data.vertices]; GF += [tuple(b0 + i for i in p.vertices) for p in o.data.polygons]
gt = BVHTree.FromPolygons(GV, GF)
for o in (armR, armL):
    ins = 0; near = 0
    for v in o.data.vertices:
        loc_, nor, idx, d = gt.find_nearest(v.co)
        if loc_ is None or d > 0.03: continue
        if (v.co - loc_).dot(nor) < -0.001: ins += 1
        elif d < 0.004: near += 1
    print("FP2", o.name, "verts inside gun", ins, "touching", near)
for o in list(sn):
    if o.name in bpy.data.objects: bpy.data.objects.remove(o)
for o in [o for o in bpy.data.objects if o.name.startswith("T")]: bpy.data.objects.remove(o)
# ---- 7. paint the factory rollmarks (slide and frame lettering, in the normal map) out of the pistol's textures: each patch is
# filled with the median of its border plus the fine grain of a clean patch of the slide, feathered at the edges
RM = [(564, 277, 590, 416), (70, 541, 368, 574)]   # x0, y0, x1, y1 from the top-left of the 1024 px UV layout
mat = frame.data.materials[0]
for nd in mat.node_tree.nodes:
    if nd.type == "TEX_IMAGE" and nd.image and nd.image.size[0] == 1024:
        im = nd.image; Wd, Hd = im.size; A_ = np.empty(Wd * Hd * 4, np.float32); im.pixels.foreach_get(A_); A_ = A_.reshape(Hd, Wd, 4)[::-1]
        clean = A_[280:420, 650:680, :3]; nz = clean - clean.mean((0, 1))
        for x0, y0, x1, y1 in RM:
            ring = np.concatenate([A_[y0 - 3:y0, x0:x1, :3].reshape(-1, 3), A_[y1:y1 + 3, x0:x1, :3].reshape(-1, 3), A_[y0:y1, x0 - 3:x0, :3].reshape(-1, 3), A_[y0:y1, x1:x1 + 3, :3].reshape(-1, 3)])
            med = np.median(ring, 0); h, w = y1 - y0, x1 - x0
            nzt = np.tile(nz, (h // nz.shape[0] + 1, w // nz.shape[1] + 1, 1))[:h, :w]
            yy, xx = np.mgrid[0:h, 0:w]; m = np.clip(np.minimum.reduce([yy, xx, h - 1 - yy, w - 1 - xx]) / 2.0, 0, 1)[..., None]
            A_[y0:y1, x0:x1, :3] = A_[y0:y1, x0:x1, :3] * (1 - m) + (med + nzt) * m
        im.pixels.foreach_set(A_[::-1].ravel()); im.update(); im.pack(); print("FP2 rollmarks painted out of", im.name)
for im in bpy.data.images:
    if im.size[0] > 1024 and im.users: im.scale(1024, 1024)
# ---- 8. re-root into the camera frame and export
G = Matrix.Translation(EYE) @ B(FWD, UPW).to_4x4(); Gi = G.inverted()
for o in (armR, armL, frame, slide, mag): o.data.transform(Gi); o.matrix_world = Matrix()
def emp(n, p):
    e = bpy.data.objects.new(n, None); sc.collection.objects.link(e); e.location = Gi @ (Gd @ p); return e
eGr = emp("Grip", V((0, 0, 0))); eM = emp("Muzzle", loc["Muzzle"]); eE = emp("Eject", loc["Eject"])
print("FP2 grip (camera frame, blender axes)", tuple(round(x, 4) for x in eGr.location), "muzzle", tuple(round(x, 4) for x in eM.location))
VL.update()
for o in (armR, armL, frame):
    bb = np.array([o.matrix_world @ V(c) for c in o.bound_box]); print("FP2 bbox", o.name, np.round(bb.min(0), 3), np.round(bb.max(0), 3))
bpy.ops.object.select_all(action="DESELECT")
for o in (armR, armL, frame, slide, mag, eM, eE, eGr): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_image_format="WEBP", export_image_quality=85, export_animations=False, export_skins=False, export_morph=False, export_apply=True)
print("FP2 exported", os.path.getsize(OUT))
# ---- 9. renders (camera frame: +Y ahead, +Z up, +X right); the game's view is about 56 deg vertical at 16:9
sc.render.engine = "BLENDER_WORKBENCH"; sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "TEXTURE"
sc.render.resolution_x = 960; sc.render.resolution_y = 540
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_start = 0.01
def view(fn, loc, look, ang=56):
    cam.data.sensor_fit = "VERTICAL"; cam.data.angle_y = math.radians(ang); cam.location = loc; cam.rotation_euler = V(look).normalized().to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(RD, fn); bpy.ops.render.render(write_still=True)
g = eGr.location.copy()
view("eye.png", V((0, 0, 0)), (0, 1, 0))
view("close.png", g + V((-0.05, -0.2, 0.1)), (0.05, 0.2, -0.1), 40)
view("side.png", g + V((0.3, 0.02, 0.02)), (-1, 0, 0), 40)
view("left.png", g + V((-0.3, 0.05, 0.0)), (1, 0, 0), 40)
view("front.png", g + V((-0.22, 0.3, -0.04)), (0.22, -0.3, 0.04), 40)
view("below.png", g + V((0.0, 0.1, -0.3)), (0, 0, 1.0), 40)
