// Major Invasion core: renderer, scene, camera, device tier, loaders, timers, small helpers.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HANDHELD, PHONE, fitModels } from './lowmem.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
export { THREE };

export const $ = id => document.getElementById(id);
// ?tier=touch|phone|desktop forces a device tier (testing the iPad budget on a laptop); ?pr= forces the pixel ratio
const Q = new URLSearchParams(location.search);
/* speed tests: ?off=gun,neon,feet,plain draws without one of the things added since 0.14.1, so each can be timed on its own */
export const OFF = new Set((Q.get('off') || '').split(','));
export const TOUCH = HANDHELD;   /* 0.8.1: a touchscreen PC is a PC */
export { PHONE };
export const SHOWCASE = /showcase/.test(location.hash);
document.documentElement.classList.toggle('touch', TOUCH);
export const rnd = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const ARENA = 40;

// ---------- renderer ----------
/* 0.4.0 arcade look: the 3D view draws at 384 lines (a mid-90s arcade board's height) and is blown up with hard pixels; ?lines=0 for full res */
export const LINES = Q.has('lines') ? +Q.get('lines') : 0;   /* 0.4.1: off by default (the user called the 384-line look garbage) */
export const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !TOUCH && !LINES, powerPreference: 'high-performance' });
export let PR = LINES ? LINES / innerHeight : (+Q.get('pr') || Math.min(devicePixelRatio, 1.25)); // one sharpness rule for every device
if (LINES) $('c').style.imageRendering = 'pixelated';
const PR_MIN = TOUCH ? 0.85 : 1.0;
R.setPixelRatio(PR); R.setSize(innerWidth, innerHeight);
// One light stack on every device (Dead Man's Hand recipe): AgX tone mapping, exponential fog, PMREM environment,
// a warm sodium key and a cold blue hemisphere fill. No desktop-only post look.
R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.22; // 0.22.0: brighter night (0.17.0 read as dark blue on dark blue)
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; // one shadow setup on every device (studio rule: unified shadow quality)
export const S = new THREE.Scene();
S.background = new THREE.Color(0x070b12); S.fog = new THREE.FogExp2(0x070b12, 0.0065); // 0.30.0: darker night, lit by the street lights
export const cam = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 1, 200);
export const POST = { f: null, world: null };   /* 0.4.1: a second pass after the world (the first-person viewmodel) */
export const draw = () => { if (POST.world) POST.world(); else R.render(S, cam); if (POST.f) POST.f() };   /* 0.8.0: post.js takes over the world pass on PC */
export function fitView() {
  if (LINES) { PR = LINES / innerHeight; R.setPixelRatio(PR) }
  R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight;
  // keep about 34 m of street across the short axis whatever the screen shape
  cam.fov = clamp(27 * (1.5 / Math.max(1.2, cam.aspect)) ** 0.35, 22, 33); // 0.22.0: higher and narrower (less lean on tall props)
  cam.updateProjectionMatrix();
}
addEventListener('resize', fitView); fitView();
// last resort only: the cost is cut elsewhere first, and it never drops below a sharp floor
const PR_FULL = PR;
export function fullRes() { if (!LINES && PR < PR_FULL) { PR = PR_FULL; R.setPixelRatio(PR) } }
export function lowerRes() { if (!LINES && PR > PR_MIN) { PR = Math.max(PR_MIN, PR - 0.15); R.setPixelRatio(PR) } }

// ---------- game clock timers (never setTimeout for gameplay) ----------
/* k: this step as a share of a 60 fps frame, for anything spawned every frame; h: life of a glow that is re-added every frame (as many frames long at any frame rate, so it is as bright at 165 fps as at 60) */
export const CLOCK = { t: 0, k: 1, h: 0.03 };
const LATER = [];
export const later = (dt, fn) => LATER.push({ at: CLOCK.t + dt, fn });
export function stepLater() { for (let i = LATER.length - 1; i >= 0; i--) if (LATER[i].at <= CLOCK.t) { const f = LATER[i].fn; LATER.splice(i, 1); f() } }
export const clearLater = () => LATER.length = 0;

// ---------- loading (retries: Pages returns 503s while it publishes) ----------
// 0.25.1: the street, city and kit models ship Draco-compressed (decoder bundled in lib/draco, no CDN)
const GL = fitModels(new GLTFLoader()); GL.setMeshoptDecoder(MeshoptDecoder); GL.setDRACOLoader(new DRACOLoader().setDecoderPath('lib/draco/').setDecoderConfig({ type: 'wasm' }));
const TL = new THREE.TextureLoader();
/* The loading bar counts everything that really loads (models, pictures, sounds), through three.js's own loading manager. A model counts for more
   than a sound. How much an episode needs is remembered from the last time (want), so the bar never runs backwards as models ask for more files */
export const LOAD = { req: 0, done: 0, k: 1, want: 0, r0: 0, d0: 0, id: '', onProg: null };
const WANT = { harbor: 579, tower: 285 }, lkey = () => 'sb_load_' + (TOUCH ? 't' : 'd') + '_' + LOAD.id;
const weigh = u => /\.glb/.test(u) ? 4 : /\.mp3/.test(u) ? 0.3 : 1;
const prog = () => { LOAD.k = Math.max(LOAD.k, Math.min(1, (LOAD.done - LOAD.d0) / Math.max(1, LOAD.want, LOAD.req - LOAD.r0))); LOAD.onProg && LOAD.onProg(LOAD.k) };
export const count = { on(u) { LOAD.req += weigh(u) }, off(u) { LOAD.done += weigh(u); prog() } };
{ const M = THREE.DefaultLoadingManager, a = M.itemStart, b = M.itemEnd; M.itemStart = u => { count.on(u); a.call(M, u) }; M.itemEnd = u => { count.off(u); b.call(M, u) } }
export function loadBegin(id) { let w = 0; LOAD.id = id; try { w = +localStorage.getItem(lkey()) || 0 } catch (e) {} Object.assign(LOAD, { k: 0, want: w || WANT[id] || 0, r0: LOAD.done, d0: LOAD.done }); prog() }
export function loadEnd() { try { localStorage.setItem(lkey(), Math.round(LOAD.req - LOAD.r0)) } catch (e) {} LOAD.k = 1; LOAD.onProg && LOAD.onProg(1) }
const retry = (f, p) => f(p).catch(() => new Promise(r => setTimeout(r, 900)).then(() => f(p))).catch(() => new Promise(r => setTimeout(r, 2500)).then(() => f(p + '?r=' + Date.now())));
const FLOATIFY = ['position', 'normal', 'uv', 'tangent'];
// 0.27.1: no transmission anywhere. A transmissive material (zombie hair, vehicle glass) makes three.js draw the whole scene a second
// time into a linear, untonemapped buffer, so every material compiled a second shader on first sight mid-fight: the hard stutters.
// Plain see-through glass looks the same from the top-down camera.
function noTransmission(m) { if (!(m.transmission > 0)) return; m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, 0.5); m.depthWrite = false; m.needsUpdate = true }
function dequant(g, keepN) { g.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) { noTransmission(m); if (m.normalMap && !keepN) { m.normalMap = null; m.needsUpdate = true } } // no normal maps on any device (fill rate; unified look)
  if (!o.geometry) return; for (const n of FLOATIFY) { const a = o.geometry.attributes[n]; if (!a || a.array instanceof Float32Array) continue;
  const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k);
  o.geometry.setAttribute(n, new THREE.BufferAttribute(f, a.itemSize)) } }); return g }
export function load(p, keepN = false) { return retry(q => GL.loadAsync(q), p).then(g => dequant(g, keepN)) }
export const opt = (p, keepN) => load(p, keepN).catch(e => { console.warn('optional asset skipped', p, e); return null });
export function tex(n, rep = [1, 1], srgb = false) {
  const t = TL.load('assets/tex/' + (TOUCH ? 's/' : '') + n + '.webp');
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = TOUCH ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function fxTex(p) { const t = TL.load(p); t.colorSpace = THREE.SRGBColorSpace; return t }
export const PBR = (n, rep, o = {}) => new THREE.MeshStandardMaterial({ map: tex(n + '_c', rep, true), normalMap: null /* no normal maps on any device: they don't read from this camera and cost fill rate */, roughness: o.rough ?? 0.9, metalness: o.metal ?? 0, color: o.col ?? 0xffffff });
export const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })();

// ---------- shared scratch ----------
export const V = () => new THREE.Vector3();
export const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4();

// ---------- camera feel: follow with aim lead, trauma shake, recoil kick, hit-stop ----------
export const CAM = { x: 0, z: 0, tx: 0, tz: 0, trauma: 0, kx: 0, kz: 0, h: 24.5, back: 11.4, stop: 0, motion: 1, lead: 1, zoom: 0, shot: 0, sx: 0, sz: 0 };
// Shot cam (the action cousin of Dead Man's Hand's Dead Eye): slow motion, a punch-in on the spot and a short grade shift
export function shotCam(x, z, dur = 0.7) { if (CAM.motion < 0.5) return hitStop(0.06); CAM.shot = Math.max(CAM.shot, dur); CAM.sx = x; CAM.sz = z; document.documentElement.classList.add('shot') }
export const timeScale = () => Math.min(CAM.shot > 0 ? 0.3 : 1, CAM.slow || 1);   /* CAM.slow: 0.10.0 Reflex */
export const shake = k => CAM.trauma = Math.min(1, CAM.trauma + k * CAM.motion);
export const hitStop = s => CAM.stop = Math.max(CAM.stop, s);
export const kick = (dx, dz) => { CAM.kx += dx * CAM.motion; CAM.kz += dz * CAM.motion };
export function stepCam(dt, px, pz, ax, az) {
  if (CAM.shot > 0) { CAM.shot -= dt; if (CAM.shot <= 0) document.documentElement.classList.remove('shot') }
  CAM.zoom += ((CAM.shot > 0 ? 1 : 0) - CAM.zoom) * (1 - Math.exp(-dt * 9));
  // shot cam leans toward the event but never further than keeps the hero comfortably in frame (0.14.0)
  const sd = Math.hypot(CAM.sx - px, CAM.sz - pz), lean = CAM.zoom * Math.min(0.5, 6 / Math.max(6, sd));
  CAM.tx = lerp(px + ax * 3.2 * CAM.lead, CAM.sx, lean); CAM.tz = lerp(pz + az * 2.4 * CAM.lead, CAM.sz, lean);
  const k = 1 - Math.exp(-dt * 7);
  CAM.x += (CAM.tx - CAM.x) * k; CAM.z += (CAM.tz - CAM.z) * k;
  CAM.kx *= Math.exp(-dt * 18); CAM.kz *= Math.exp(-dt * 18);
  CAM.trauma = Math.max(0, CAM.trauma - dt * 1.5);
  const s = CAM.trauma * CAM.trauma, t = CLOCK.t * 31;
  const sx = s * 0.9 * (Math.sin(t * 1.3) + Math.sin(t * 2.9) * 0.5), sz = s * 0.9 * (Math.cos(t * 1.7) + Math.sin(t * 3.7) * 0.5);
  const x = clamp(CAM.x, -ARENA + 8, ARENA - 8) + CAM.kx + sx, z = clamp(CAM.z, -ARENA + 4, ARENA - 6) + CAM.kz + sz;
  const zk = 1 - CAM.zoom * 0.22; cam.position.set(x, CAM.h * zk, z + CAM.back * zk); cam.lookAt(x, 0.6 * CAM.zoom, z - 1.2);
  cam.rotation.z += s * 0.02 * Math.sin(t * 2.3);
}

/* 0.4.0 retro pass: cut every texture under root down to arcade size (tiling 256 px, atlases and signs 512 px) with hard-pixel magnification */
const RETRO_DONE = new WeakSet();
export function retroTextures(root, { tile = 256, atlas = 512 } = {}) {
  if (!LINES) return; const KEYS = ['map', 'emissiveMap'];
  root.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) for (const k of KEYS) { const t = m[k]; if (!t || RETRO_DONE.has(t)) continue; RETRO_DONE.add(t);
    const im = t.image; if (!im || !im.width) continue; const lim = t.wrapS === THREE.RepeatWrapping ? tile : atlas, sc = Math.min(1, lim / Math.max(im.width, im.height));
    if (sc < 1) { const cv = document.createElement('canvas'); cv.width = Math.max(4, Math.round(im.width * sc)); cv.height = Math.max(4, Math.round(im.height * sc));
      const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height); t.image = cv }
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 1; t.needsUpdate = true } });
}
