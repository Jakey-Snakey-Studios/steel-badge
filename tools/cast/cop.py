# 0.10.0: the player on screen in the Reflex dive: a futuristic police officer (Mixamo) on the cast's skeleton, with the dives.
#   blender -b --factory-startup --python tools/cast/cop.py -- <vanguard|exo|both> <out dir> [strips]
# Reuses build.py whole (its loader, retarget and exporter); only the people, the clips and the texture size differ.
import sys, os
a = sys.argv[sys.argv.index('--') + 1:]; which, out = a[0], a[1]; strips = 'strips' in a; FINAL = which != 'both'   # final: only the clips the game plays
os.makedirs(out, exist_ok=True); os.environ['SB_CAST'] = out
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build.py'), encoding='utf-8').read()
src = src[:src.rindex('\nmain()\n')]
sys.argv = ['blender', '--', 'all', '--norender', '--out=' + out]
exec(compile(src, 'build.py', 'exec'), globals())
CH = '../../Major Invasion/Characters/'
ALL = {'vanguard': (CH + 'Vanguard.fbx', r'.', 16000), 'exo': (CH + 'Exo Gray.fbx', r'.', 16000)}
CHARS = ALL if which == 'both' else {'cop': ALL[which]}
SG = 'Packs/Soccer Game Pack/'
CLIPS = [('idle', PL + 'pistol idle.fbx'), ('kneel', PL + 'pistol kneeling idle.fbx'), ('rise', PL + 'pistol kneel to stand.fbx'), ('run', PL + 'pistol run.fbx'),
    ('dive1', SG + 'goalkeeper diving save.fbx'), ('dive2', SG + 'goalkeeper diving save (2).fbx'), ('block1', SG + 'goalkeeper body block.fbx'), ('block2', SG + 'goalkeeper body block (2).fbx'),
    ('slide1', SG + 'soccer tackle.fbx'), ('slide2', SG + 'soccer tackle (2).fbx'), ('slide3', SG + 'soccer tackle (3).fbx'), ('roll', 'Jakey Game/rifle dive roll.fbx'), ('fall', MG + 'Standing React Death Backward.fbx')]
if FINAL: CLIPS = [('idle', PL + 'pistol idle.fbx'), ('dive_r', SG + 'goalkeeper diving save (2).fbx'), ('dive_l', ('mirror', 'dive_r')), ('slide', SG + 'soccer tackle (2).fbx'), ('roll', 'Jakey Game/rifle dive roll.fbx')]
_build = build_char
def build_char(key, blend, rx, budget, clips):
    r = _build(key, blend, rx, budget, clips)
    if r and FINAL:   # police colours: the desert armour goes to near-black navy (its own shading kept), the visor to cyan
        import numpy as np
        for m in r[1].data.materials:
            for n in m.node_tree.nodes:
                if n.type != 'TEX_IMAGE' or not n.image: continue
                w, h = n.image.size; px = np.array(n.image.pixels[:], dtype=np.float32).reshape(-1, 4); l = px[:, :3] @ np.array([.3, .59, .11], dtype=np.float32); l = np.clip(l / max(1e-3, float(np.percentile(l, 97))), 0, 1.2)
                hi = np.clip((l - .62) / .4, 0, 1)[:, None]; l = l[:, None]
                c = (np.array([.02, .20, .28]) + l * np.array([.25, .75, .85])) if 'isor' in m.name else (np.array([.010, .012, .018]) + l * np.array([.075, .105, .17])) * (1 - hi) + hi * np.array([.27, .31, .38])
                px[:, :3] = np.clip(c, 0, 1); ni = bpy.data.images.new(n.image.name + '_pd', w, h); ni.pixels = px.ravel().tolist(); ni.pack(); n.image = ni
    return r
def render_checks(key, AR, body):
    """a strip per clip: eight moments, seen from the front three-quarter, following the hips"""
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_WORKBENCH'
    except TypeError: pass
    sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sc.render.resolution_x = sc.render.resolution_y = 260
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 42
    tr = AR.animation_data.nla_tracks
    for t in tr: t.mute = True
    for t in tr:
        t.mute = False; n = int(t.strips[0].frame_end); P('strip', key, t.name, n)
        for i in range(8):
            sc.frame_set(1 + int((n - 1) * i / 7)); bpy.context.view_layer.update(); hp = AR.matrix_world @ AR.pose.bones['Hips'].head
            d = Vector((0.6, -0.8, 0.12)).normalized(); cam.location = Vector((hp.x, hp.y, 0.8)) + d * 4.4; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (-d).to_track_quat('-Z', 'Y')
            sc.render.filepath = os.path.join(D, 'renders', '%s_%s_%d.png' % (key, t.name, i)); bpy.ops.render.render(write_still=True)
        t.mute = True
    bpy.data.objects.remove(cam)
RENDER = strips
main(); LOG.close()
