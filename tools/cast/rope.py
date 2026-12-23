# Cuts one clip out of a cast build and writes it as a three.js clip file, so the live cast GLBs stay as they are.
#   python tools/cast/rope.py <built mx_swat.glb> assets/cast/mx/guard_swat.glb assets/cast/mx/rope.json [clip name, else rope]   (it checks both share the same skeleton)
import sys, json, struct, math
def glb(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
def acc(j, B, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    assert a['componentType'] == 5126 and not v.get('byteStride'); return k, struct.unpack_from('<%df' % (a['count'] * k), B, o)
NAME = sys.argv[4] if len(sys.argv) > 4 else 'rope'
src, sb = glb(sys.argv[1]); ref, _ = glb(sys.argv[2])
R = {n.get('name'): n for n in ref['nodes']}; worst = 0
for n in src['nodes']:
    m = R.get(n.get('name'))
    if not m or 'mesh' in n: continue
    for k, d in (('translation', [0, 0, 0]), ('rotation', [0, 0, 0, 1])): worst = max(worst, max(abs(a - b) for a, b in zip(n.get(k, d), m.get(k, d))))
print('largest rest difference from the live skeleton %.5f' % worst); assert worst < 0.01
an = next(a for a in src['animations'] if a['name'].split('|')[-1] == NAME); T = []; dur = 0
for c in an['channels']:
    p = c['target']['path']
    if p == 'scale': continue
    s = an['samplers'][c['sampler']]; _, t = acc(src, sb, s['input']); _, v = acc(src, sb, s['output']); dur = max(dur, t[-1])
    T.append({'name': src['nodes'][c['target']['node']]['name'] + ('.quaternion' if p == 'rotation' else '.position'), 'type': 'quaternion' if p == 'rotation' else 'vector', 'times': [round(x, 4) for x in t], 'values': [round(x, 4) for x in v]})
json.dump({'clips': [{'name': NAME, 'duration': dur, 'tracks': T, 'uuid': NAME, 'blendMode': 2500}]}, open(sys.argv[3], 'w'), separators=(',', ':')); print(len(T), 'tracks', round(dur, 2), 's')
