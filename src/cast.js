// Character templates: load once, normalise height, alias clip names, give the cast one look (levelled colour, rim light).
import { ownBuild } from './ownbuild.js';
import { THREE, load, opt, TOUCH, clamp, OFF } from './core.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';

export const TPL = {}; window.__TPL = TPL;
// clip aliases per model family -> idle, walk, run, attack, hit, die, shoot, roar, throw
const ALIAS = {
  'Zombie Scream': 'attack', 'Hit Reaction': 'hit', 'Gunshot Reaction': 'hit', 'Shot and Fall Forward': 'die', 'Shot and Fall Backward': 'die',
  'Walk Forward While Shooting': 'shoot', Idle: 'idle', Walk: 'walk', Run: 'run', Attack: 'attack', Hit: 'hit', Death: 'die', Scream: 'roar',
  Throw: 'throw', Roar: 'roar', HitBig: 'hit', DieB: 'die', Prowl: 'run',
  /* Steel Badge: Quaternius Ultimate Animated Character Pack (clip names carry a CharacterArmature| prefix, stripped below) */
  RecieveHit: 'hit', Defeat: 'slump', Shoot_OneHanded: 'shoot', Punch: 'attack', Victory: 'hands'
};
const LUMC = {};
function texLum(t) { const im = t && t.image; if (!im || !im.width) return 0.35; if (LUMC[t.uuid]) return LUMC[t.uuid];
  try { const cv = document.createElement('canvas'); cv.width = cv.height = 24; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let s = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 10) continue; const l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; if (l < 0.02) continue; s += l; n++ } return LUMC[t.uuid] = n ? s / n : 0.35 } catch (e) { return 0.35 } }
/* 0.8.5: the light a hit throws on the body round it: world position, strength (one for the whole cast: the newest hit) */
export const HITLIGHT = { value: new THREE.Vector4(0, 0, 0, 0) };
const GRADE = new THREE.Color(0.93, 0.95, 1.0), NOFLASH = { value: 0 }, NONEON = { value: new THREE.Vector3() }, NOLIFT = { value: new THREE.Vector3() };
// one material response for the world (0.17.0): no bright outliers (jersey barriers and crates glowed against the night street),
// no mirror-smooth or chrome props, same no-normal-map policy as the cast. Albedo x colour is capped at the cast's level.
export function unifyWorld(root) { const seen = new Set(); let n = 0;
  root.traverse(o => { if (!o.isMesh || !o.material) return; for (const m of [].concat(o.material)) { if (seen.has(m) || !m.isMeshStandardMaterial || m.transparent || m.blending !== THREE.NormalBlending) continue; seen.add(m);
    const tl = m.map ? texLum(m.map) : 1, cl = 0.299 * m.color.r + 0.587 * m.color.g + 0.114 * m.color.b, L = tl * cl;
    if (L > 0.42) { m.color.multiplyScalar(0.42 / L); n++ }
    if (m.roughness < 0.45 && !m.userData.wet) m.roughness = 0.45; if (m.metalness > 0.5 && !m.userData.metal) m.metalness = 0.5; m.normalMap = null; m.needsUpdate = true } });
  return n }
// one look for the whole cast: levelled albedo, a little desaturation toward the night grade, a coloured rim so they read on dark ground
function look(root, rim, boost, real = false) {
  /* 0.17.0: Mixamo's files ask for the heavier 'physical' material only for a specular tint this look flattens anyway: the plain one draws the same man for less */
  const sw = new Map(); if (!OFF.has('plain')) root.traverse(o => { if (!o.isMesh || !o.material || !o.material.isMeshPhysicalMaterial) return; let n = sw.get(o.material); if (!n) { n = new THREE.MeshStandardMaterial().copy(o.material); sw.set(o.material, n) } o.material = n });
  const rc = new THREE.Color(...rim), seen = new Set(); // 0.25.0: neutral and faint (see RIM in actors.js)
  root.traverse(o => { if (!o.isMesh || !o.material || seen.has(o.material)) return; const m = o.material; seen.add(m);
    if (m.emissive) { m.emissive.setRGB(0, 0, 0); m.emissiveMap = null }
    if (m.map && m.color) m.color.setScalar((real ? clamp(0.24 / Math.max(0.05, texLum(m.map)), 0.86, 1.3) : clamp(0.34 / Math.max(0.05, texLum(m.map)), 0.7, 1.6)) * boost);   /* real: black cloth stays black */
    /* 0.19.0, real: seen from a few metres, so a man keeps the bumps and the shine of his own cloth, leather and skin (PC) */
    if (m.roughness !== undefined) { if (real && !TOUCH && m.roughnessMap) { m.metalnessMap = null; m.metalness = 0; m.roughness = 1 } else { m.roughnessMap = null; m.metalnessMap = null; m.metalness = 0.05; m.roughness = real ? 0.78 : 0.62 } }
    if (!real || TOUCH) m.normalMap = null; if (real) for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = TOUCH ? 2 : 8;
    /* Steel Badge: never alpha-blend the cast (sorting fights); cut-out cards (hair, lashes) keep a hard alpha test, everything else is solid */
    const visor = /^glass|^hair_m157/.test(m.name || ''), cut = !visor && m.map && (m.transparent || m.alphaTest > 0) && /^hair|^eyes/.test(m.name || '');
    m.transparent = false; m.depthWrite = true; m.opacity = 1; m.alphaTest = cut ? 0.5 : 0; m.side = cut || visor ? THREE.DoubleSide : THREE.FrontSide;
    m.alphaToCoverage = !!cut && !TOUCH;   /* 0.19.0: the picture has 4 samples a pixel, so the edge of a hair card fades over them instead of ending in crumbs */
    if (visor) { m.color.setRGB(0.27, 0.3, 0.33); m.roughnessMap = null; m.metalness = 0.65; m.roughness = 0.13 }   /* 0.19.0: the riot visor is smoked glass: dark, with the sky and the lamps in it. Kept solid, so nothing has to be sorted */
    /* 0.3.0: uFlash is each crook's own uniform (his materials are cloned per spawn, the program is shared): the 2-frame white hit flash */
    m.onBeforeCompile = function (sh) { sh.uniforms.rimC = { value: rc }; sh.uniforms.gradeC = { value: GRADE }; sh.uniforms.uFlash = (this.userData && this.userData.flashU) || NOFLASH; sh.uniforms.uNeon = (this.userData && this.userData.neonU) || NONEON; sh.uniforms.uHit = HITLIGHT; sh.uniforms.uLift = (this.userData && this.userData.liftU) || NOLIFT;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 rimC;uniform vec3 uNeon;uniform vec3 uLift;uniform vec3 gradeC;uniform float uFlash;uniform vec4 uHit;\nfloat mh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}\nvoid main() {')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n/* 2 and up: he is melting away, eaten through from the edges of a cloth-sized grain */\nfloat uFl=uFlash;if(uFlash>=2.0){float mk=uFlash-2.0;\n#ifdef USE_MAP\nvec2 mp=vMapUv*110.0;\n#else\nvec2 mp=vViewPosition.xy*30.0;\n#endif\nfloat mv=mn(mp)*0.65+mn(mp*2.7)*0.35;mv=clamp((mv-0.12)/0.76,0.0,1.0)*0.98+0.02;if(mv<mk)discard;uFl=-0.75*(1.0-smoothstep(0.0,0.14,mv-mk))*min(1.0,mk*6.0);}\ngl_FragColor.rgb=uFl<0.0?gl_FragColor.rgb*(1.0+uFl):mix(gl_FragColor.rgb,vec3(1.0),uFl);\nif(uFlash>=2.0)gl_FragColor.rgb+=uNeon*max(0.0,-uFl)*1.3;\nif(uHit.w>0.0){vec3 hd=(viewMatrix*vec4(uHit.xyz,1.0)).xyz+vViewPosition;gl_FragColor.rgb+=(gl_FragColor.rgb+0.03)*vec3(1.7,1.15,0.45)*uHit.w*exp(-4.5*dot(hd,hd));}')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{float gl=dot(diffuseColor.rgb,vec3(0.299,0.587,0.114));diffuseColor.rgb=mix(diffuseColor.rgb,gl*gradeC,0.14);\n/* 0.19.0: black cloth raised to a dark colour of its own; the folds keep their contrast and anything lighter (shirt, tie, badges) is left alone */\ndiffuseColor.rgb+=uLift*(1.0-smoothstep(0.02,0.14,gl))*min(1.6,0.5+gl*25.0);}')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float rf=1.0-abs(dot(normalize(vViewPosition),nonPerturbedNormal));totalEmissiveRadiance+=rimC*rf*rf*rf*rf*0.6' + (OFF.has('neon') ? '' : '+uNeon*(0.03+0.5*rf*rf*rf)') + ';}') };
    m.customProgramCacheKey = () => 'cast12'; m.needsUpdate = true });
}
// load a model, measure it in its first pose and remember the scale for height h
// which local axis of a bone's parent points up in the world (0 x, 1 y, 2 z)
const _uq = new THREE.Quaternion(), _uv = new THREE.Vector3();
function upAxis(b) { if (!b.parent) return 1; b.parent.getWorldQuaternion(_uq); _uv.set(0, 1, 0).applyQuaternion(_uq.invert()); const a = [Math.abs(_uv.x), Math.abs(_uv.y), Math.abs(_uv.z)]; return a.indexOf(Math.max(...a)) }
export async function template(key, path, h, { rim = [0.3, 0.12, 0.08], boost = 1, optional = false, prepare = null, extra = null, real = false } = {}) {
  const [g, ex] = await Promise.all([optional ? opt(path, real) : load(path, real), extra ? fetch(extra).then(r => r.json()) : null]); if (!g) return null;
  // extra clips retargeted offline onto this rig (0.16.0: Mixamo's Pro Rifle Pack on the Meshy rifleman, tools/retarget)
  if (ex) for (const j of ex.clips) g.animations.push(THREE.AnimationClip.parse(j));
  const scene = g.scene; if (prepare) prepare(scene);
  { const rest = {}; scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isBone) rest[o.name] = { p: o.getWorldPosition(new THREE.Vector3()).toArray(), r: o.getWorldQuaternion(new THREE.Quaternion()).toArray(), l: o.quaternion.toArray(), up: o.parent && o.parent.name } });
    if (rest.Neck && rest.LeftToeBase && !OFF.has('feet')) for (const c of g.animations) { const tr = {}; for (const t of c.tracks) if (t.name.endsWith('.quaternion')) { t.values = Float32Array.from(t.values); tr[t.name.slice(0, -11)] = t.values }
      ownBuild(c.name.split('|').pop(), rest, tr, (n, q) => c.tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', [0], q))) } }
  scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = real && !TOUCH; o.frustumCulled = key === 'hero' } }); // 0.17.0: every character casts the same real shadow (one shadow look for the whole cast) // 0.16.0: the horde uses the blob shadows only (half the draw calls in a big fight)
  look(scene, rim, boost, real);
  const clips = {}; for (const c of g.animations) { const nm = c.name.split('|').pop(), a = ALIAS[nm] || nm; if (!clips[a]) clips[a] = c; clips[c.name] = c }
  const probe = SU.clone(scene); const mx = new THREE.AnimationMixer(probe); const first = clips.idle || clips.walk || clips.run || g.animations[0];
  if (first) { mx.clipAction(first).play(); mx.update(0.01) } probe.updateMatrixWorld(true);
  // generous bounds for culling the horde off screen (skinned bounds come from one pose)
  scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isSkinnedMesh) { o.computeBoundingSphere(); o.boundingSphere.radius *= 1.6 } });
  const b = new THREE.Box3().setFromObject(probe, true); const k = h / Math.max(0.001, b.max.y - b.min.y);
  // in-place clips: measure each clip's stride (metres per second at this height) from the root bone's travel, then strip
  // the root's horizontal travel so the game alone moves the character (0.14.0: the hero slid 1.4 m and snapped back)
  let rootB = null; probe.traverse(o => { if (!rootB && o.isBone) rootB = o });
  if (rootB) { mx.stopAllAction(); const pa = new THREE.Vector3(), pb = new THREE.Vector3();
    for (const c of g.animations) { const tr = c.tracks.find(t => t.name === rootB.name + '.position'); if (!tr) continue;
      const a = mx.clipAction(c); a.reset().play(); mx.setTime(0); probe.updateMatrixWorld(true); rootB.getWorldPosition(pa);
      mx.setTime(Math.max(0, c.duration - 1e-3)); probe.updateMatrixWorld(true); rootB.getWorldPosition(pb); a.stop();
      c.userData = c.userData || {}; c.userData.speed = Math.hypot(pb.x - pa.x, pb.z - pa.z) * k / Math.max(0.05, c.duration);
      /* Steel Badge: which way the clip carries the body (model space, +z = the way he faces); deaths keep their travel so the body lands where the fall takes it */
      { const L = Math.hypot(pb.x - pa.x, pb.z - pa.z); c.userData.tx = L > 1e-4 ? (pb.x - pa.x) / L : 0; c.userData.tz = L > 1e-4 ? (pb.z - pa.z) / L : 0; c.userData.travel = L * k }
      if (/^die/.test(c.name.split('|').pop())) continue;
      // 0.20.0: strip along the two axes that lie flat in the world. Blender rigs export with the armature turned 90 degrees,
      // so in the root's parent space 'up' can be z; stripping x and z there kept the forward slide and flattened the bob
      const v = tr.values, keep = upAxis(rootB); for (let i = 0; i < v.length; i += 3) for (let j = 0; j < 3; j++) if (j !== keep) v[i + j] = v[j] }
    // in-place walk and run clips: estimate the stride from how far a foot sweeps along the body per half cycle
    let foot = null; probe.traverse(o => { if (!foot && o.isBone && /left.?foot$/i.test(o.name)) foot = o });
    if (foot) for (const c of g.animations) { if (c.userData && c.userData.speed > 0.2) continue; if (!/walk|run|prowl|swagger/i.test(c.name)) continue;
      const a = mx.clipAction(c); a.reset().play(); let lo = 1e9, hi = -1e9; const fp = new THREE.Vector3(), rp = new THREE.Vector3();
      for (let i = 0; i <= 24; i++) { mx.setTime(c.duration * i / 24); probe.updateMatrixWorld(true); foot.getWorldPosition(fp); rootB.getWorldPosition(rp); const d = fp.z - rp.z, e = fp.x - rp.x, f = Math.abs(d) > Math.abs(e) ? d : e; lo = Math.min(lo, f); hi = Math.max(hi, f) }
      a.stop(); c.userData = c.userData || {}; c.userData.speed = (hi - lo) * k / Math.max(0.05, c.duration / 2) }
    /* 0.4.1 (from Dead Man's Hand): how fast the planted foot slides back in each walk or run clip, in m/s. 40 samples of the left foot
       against the hips, the lowest 40% of foot heights count as ground contact, the median slide speed is the clip's real ground speed.
       strideTs plays the clip at ground speed / this, so the feet never skate or run in place. */
    if (foot) for (const c of g.animations) { if (!/walk|run|prowl|swagger/i.test(c.name)) continue;
      const a = mx.clipAction(c); a.reset().play(); const N = 40, s = [], fp = new THREE.Vector3(), rp = new THREE.Vector3();
      for (let i = 0; i <= N; i++) { mx.setTime(Math.min(c.duration * i / N, c.duration - 1e-3)); probe.updateMatrixWorld(true); foot.getWorldPosition(fp); rootB.getWorldPosition(rp); s.push([fp.x - rp.x, fp.z - rp.z, fp.y]) }
      a.stop(); const ys = s.map(q => q[2]).sort((x, y) => x - y), thr = ys[Math.floor(N * 0.4)], v = [], dt = c.duration / N;
      for (let i = 1; i <= N; i++) if (s[i][2] <= thr && s[i - 1][2] <= thr) v.push(Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]) * k / dt);
      v.sort((x, y) => x - y); c.userData = c.userData || {}; if (v.length && v[v.length >> 1] > 0.3) c.userData.foot = v[v.length >> 1] } }
  const t = TPL[key] = { scene, clips, k, y: -b.min.y * k, h }; return t;
}
/* 0.19.0: mirror: left and right change places (the gun arm is posed afterwards by hold(), so the gun stays in the right hand); hips: the sway and the height of the hips come too, for a clip that stands on the ground, with the drift of the feet taken out (template() pins the hips, so in the easy stand both shoes slid 8 cm to and fro; the sway is turned by the angle square() in crooks.js will turn the whole body) (its fingers and the gun's socket are left out: the grip poses them) */
/* 0.17.0: hand one man's clip to the others: each bone points where the lender's points, and the bones whose direction is build (ownbuild.js) keep their owner's */
const KEEP = /^(Neck|Head|HeadTop|(Left|Right)(Shoulder|Foot|ToeBase))$/, NEXT = { Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck' }; for (const s of ['Left', 'Right']) { NEXT[s + 'Arm'] = s + 'ForeArm'; NEXT[s + 'ForeArm'] = s + 'Hand'; NEXT[s + 'Hand'] = s + 'HandMiddle1'; NEXT[s + 'UpLeg'] = s + 'Leg'; NEXT[s + 'Leg'] = s + 'Foot' }
/* 0.19.0: a man in a low squat stands up. tall: h = how high his hips go (share of his resting hip height), w = how much of the width between his feet is kept, under = how far they come in below the hips (1 = right under). The feet hold the
   places and the turn the clip starts with, drawn in toward each other; the hips go up and keep their sway; thigh and shin are laid between the two again (two-bone reach, the knee
   still bends the way it did). Changes the turns recorded for this moment (D, last entry) and hands back how far the hips rose */
function standUp(D, pb, m0, mid, tall) { const V = () => new THREE.Vector3(), W = n => pb[n].getWorldPosition(V()), mv = m0.at.clone().sub(mid).setY(0).setY(m0.dy);
  for (const s of ['Left', 'Right']) { const H = W(s + 'UpLeg'), K = W(s + 'Leg'), F = W(s + 'Foot'), a = H.distanceTo(K), b = K.distanceTo(F), th = K.clone().sub(H).normalize(), sh = F.clone().sub(K).normalize(), ax0 = F.clone().sub(H).normalize(), pole = K.clone().sub(H);
    pole.addScaledVector(ax0, -pole.dot(ax0)).normalize(); H.add(mv); const f0 = m0[s], T = m0.at.clone().add(f0.clone().sub(m0.at).multiplyScalar(tall.w)).add(m0.in).setY(f0.y - m0[s + 'Up']), ax = T.sub(H), c = Math.min(ax.length(), (a + b) * 0.995); ax.normalize(); pole.addScaledVector(ax, -pole.dot(ax)).normalize();
    const ca = clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1), K2 = H.clone().addScaledVector(ax, a * ca).addScaledVector(pole, a * Math.sqrt(1 - ca * ca)), F2 = H.clone().addScaledVector(ax, c);
    for (const [n, was, now] of [[s + 'UpLeg', th, K2.clone().sub(H).normalize()], [s + 'Leg', sh, F2.sub(K2).normalize()]]) D[n][D[n].length - 1].premultiply(new THREE.Quaternion().setFromUnitVectors(was, now)) } }
/* how far one foot hangs over the floor: each is set down on it */
const footUp = (pb, rs, s) => Math.min(...['Foot', 'ToeBase'].filter(n => pb[s + n]).map(n => pb[s + n].getWorldPosition(new THREE.Vector3()).y - rs[s + n].p.y));
/* the lowest joint of either foot, against where it lies when he stands flat: 0 = his soles are on the floor */
function soleY(W, rt, i, hipY) { let lo = 1e9; const q = new THREE.Quaternion(), v = new THREE.Vector3();
  for (const s of ['Left', 'Right']) { let y = hipY; const L = ['Hips', s + 'UpLeg', s + 'Leg', s + 'Foot', s + 'ToeBase']; for (let j = 1; j < L.length; j++) { const A = L[j - 1], B = L[j]; if (!rt[B] || !W[A]) break; q.copy(rt[A].q).invert().premultiply(W[A][i]); y += v.subVectors(rt[B].p, rt[A].p).applyQuaternion(q).y; if (j > 2) lo = Math.min(lo, y - rt[B].p.y) } }
  return lo }
const SWAP = n => n.startsWith('Left') ? 'Right' + n.slice(4) : n.startsWith('Right') ? 'Left' + n.slice(5) : n;
/* fingers: his finger turns and the gun's socket come too (a hand that holds something of its own); face: false for a man square() never turns */
export function lend(from, name, to, as, fps = 20, { mirror = false, hips = false, tall = null, fingers = false, face = true } = {}) { const A = TPL[from], src = A && A.clips[name]; if (!src) return; const bonesOf = r => { const o = {}; r.updateMatrixWorld(true); r.traverse(b => { if (b.isBone) o[b.name] = b }); return o };
  const P = SU.clone(A.scene), pb = bonesOf(P), rs = {}, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(); for (const n in pb) rs[n] = { q: pb[n].getWorldQuaternion(Q()), p: pb[n].getWorldPosition(V()) };
  const N = Math.max(2, Math.ceil(src.duration * fps)), times = [], HP = []; let D = {}, f0 = null, sq = 0, m0 = null; const mx = new THREE.AnimationMixer(P); mx.clipAction(src).play(); for (let i = 0; i <= N; i++) { const t = Math.min(src.duration - 1e-3, src.duration * i / N); times.push(t); mx.setTime(t); P.updateMatrixWorld(true); for (const n in pb) (D[n] ||= []).push(pb[n].getWorldQuaternion(Q()).multiply(rs[n].q.clone().invert())); if (hips) { const f = pb.LeftFoot.getWorldPosition(V()).add(pb.RightFoot.getWorldPosition(V())).multiplyScalar(0.5); const sl = pb.LeftArm.getWorldPosition(V()).sub(pb.RightArm.getWorldPosition(V())); if (!f0) { f0 = f.clone(); sq = face ? clamp(Math.atan2(sl.z, sl.x), -0.9, 0.9) : 0 } if (tall) { m0 ||= { at: f0.clone(), Left: pb.LeftFoot.getWorldPosition(V()), Right: pb.RightFoot.getWorldPosition(V()), dy: rs.Hips.p.y * tall.h - pb.Hips.getWorldPosition(V()).y, in: pb.Hips.getWorldPosition(V()).sub(f0).setY(0).multiplyScalar(tall.under), LeftUp: footUp(pb, rs, 'Left'), RightUp: footUp(pb, rs, 'Right') }; standUp(D, pb, m0, f, tall) } HP.push(pb.Hips.getWorldPosition(V()).setY(pb.Hips.getWorldPosition(V()).y + (m0 ? m0.dy : 0)).sub(rs.Hips.p).sub(f.sub(f0).setY(0).applyAxisAngle(new THREE.Vector3(0, 1, 0), sq)).multiplyScalar(1 / rs.Hips.p.y)) } } mx.stopAllAction();
  if (mirror) { const M = {}, r2 = {}; for (const n in D) M[SWAP(n)] = D[n].map(q => q.set(q.x, -q.y, -q.z, q.w)); for (const n in rs) { const p = rs[n].p; p.x = -p.x; r2[SWAP(n)] = { p } } D = M; for (const n in rs) if (r2[n]) rs[n] = r2[n]; for (const p of HP) p.x = -p.x }
  for (const k of [].concat(to)) { const T = TPL[k]; if (!T) continue; if (k === from && !mirror && !hips) { T.clips[as] = src; continue } const R = SU.clone(T.scene), tb = bonesOf(R), rt = {}, tracks = []; for (const n in tb) rt[n] = { q: tb[n].getWorldQuaternion(Q()), p: tb[n].getWorldPosition(V()) };
    const W = {}, root = []; R.traverse(b => { if (b.isBone && D[b.name]) root.push(b) });
    for (const b of root) { const n = b.name, ch = NEXT[n], C = Q(); if (!KEEP.test(n) && ch && rt[ch] && rs[ch]) C.setFromUnitVectors(rt[ch].p.clone().sub(rt[n].p).normalize(), rs[ch].p.clone().sub(rs[n].p).normalize()); W[n] = D[n].map(d => d.clone().multiply(C).multiply(rt[n].q));
      const pn = b.parent && W[b.parent.name], pq = pn ? null : b.parent.getWorldQuaternion(Q()).invert(), v = new Float32Array(W[n].length * 4); let last = null; W[n].forEach((w, i) => { const q = (pn ? pn[i].clone().invert() : pq.clone()).multiply(w); if (last && last.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); last = q; q.toArray(v, i * 4) }); if (!hips || fingers || !/Hand.*\d$|^Gun$/.test(n)) tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', times, v)) }
    if (hips) { const v = new Float32Array(HP.length * 3), pr = tb.Hips.parent; HP.forEach((p, i) => pr.worldToLocal((() => { const h = p.clone().multiplyScalar(rt.Hips.p.y).add(rt.Hips.p); if (tall) h.y -= soleY(W, rt, i, h.y); return h })()).toArray(v, i * 3)); tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, v)) }
    T.clips[as] = new THREE.AnimationClip(as, src.duration, tracks) } }
// a live character from a template
export function rig(t) {
  const m = t.clips && Object.keys(t.clips).length ? SU.clone(t.scene) : t.scene.clone(true);
  m.scale.multiplyScalar(t.k); m.position.y = t.y;
  const root = new THREE.Group(); root.add(m);
  const c = { root, m, mx: Object.keys(t.clips).length ? new THREE.AnimationMixer(m) : null, acts: {}, cur: null, t };
  if (c.mx) for (const [n, clip] of Object.entries(t.clips)) c.acts[n] = c.mx.clipAction(clip);
  return c;
}
export function play(c, name, { fade = 0.15, once = false, ts = 1 } = {}) {
  const a = c.acts[name]; if (!a) return false;
  if (c.cur === a && !once) { a.setEffectiveTimeScale(ts); return true }
  a.reset(); a.setEffectiveTimeScale(ts); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1);
  if (c.cur && c.cur !== a) a.crossFadeFrom(c.cur, fade, false); a.play(); c.cur = a; return true;
}
// time scale that matches a looping clip's stride to the actual ground speed (no foot sliding)
export function strideTs(c, name, speed, lo = 0.35, hi = 2.7) { const a = c.acts[name], u = a && a.getClip().userData, cs = u && (u.foot || u.speed); return cs > 0.2 ? clamp(speed / cs, lo, hi) : 1 }
export const clipLen = (c, n) => c.acts[n] ? c.acts[n].getClip().duration : 1;
export function bone(c, re) { let h = null; c.m.traverse(o => { if (!h && o.isBone && re.test(o.name)) h = o }); return h }
