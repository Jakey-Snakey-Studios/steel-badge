// 0.8.0: the picture. The world is drawn in linear light into a 4x multisampled buffer, soft contact shading (ambient occlusion) is
// worked out from its depth, and one pass tone maps and grades it onto the screen, writing the depth back as it goes. The sprite effects
// (hit sparks, tracers, flashes, smoke) and the first-person pistol are then drawn straight onto the screen exactly as before, so nothing
// about the gunplay's look changes. Phones and tablets keep the plain path.
import { THREE, S, R, cam, CAM, POST, TOUCH, LINES } from './core.js';
import { createParts } from 'jss-look';

const Q = new URLSearchParams(location.search);
export const FXL = 1;   /* the layer the sprite effects live on */
export const PIC = { on: !TOUCH && !LINES && Q.get('post') !== '0', ao: 1, view: Q.get('aoview') === '1' ? 1 : 0 };
/* the studio's shared look, put into this file's own passes: surface wear, the cheaper contact shadows, sharpening and grain. ?look=0 shows the picture without it */
export const LOOK = createParts({ cam, plain: !PIC.on, mood: { ao: { radius: 0.75, far: 70 }, vignette: 0, wear: { photos: true } } });
cam.layers.enable(FXL);
if (!PIC.on) { /* the plain path in core.js draws both layers at once */ }
else {
  const V2 = THREE.Vector2, size = new V2();
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
  rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const mk = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false });
  const aoA = mk(), aoB = mk();
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(tri), QS = new THREE.Scene(), QC = new THREE.Camera(); quad.frustumCulled = false; QS.add(quad);
  const VS = 'varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,0.0,1.0);}';
  const U = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, tA: { value: null }, px: { value: new V2() }, nf: { value: new V2() }, pj: { value: new V2() }, dir: { value: new V2() }, k: { value: 1 }, view: { value: PIC.view }, slow: { value: 0 }, rush: { value: 0 }, rip: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) }, nr: { value: 0 }, asp: { value: 1 }, fogC: { value: new THREE.Color() }, fogR: { value: new V2(34, 120) }, jssPx: { value: new V2() }, jssT: { value: 0 } };
  const LIN = 'uniform highp sampler2D tD;uniform vec2 nf;uniform vec2 pj;float lin(vec2 u){float d=texture2D(tD,u).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}\n';
  const mat = (fs, o = {}) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: fs, uniforms: U, depthTest: false, depthWrite: false, toneMapped: false }, o));
  /* contact shading at half size: 14 taps on a turning spiral, radius 0.75 m in the world, held between 6 and 90 pixels */
  const aoM = mat(LIN + `varying vec2 vUv;uniform vec2 px;
vec3 pos(vec2 u){float z=lin(u);return vec3((u*2.0-1.0)*pj*z,-z);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));}
void main(){vec3 P=pos(vUv);float z=-P.z;if(z>70.0){gl_FragColor=vec4(1.0,z/140.0,0.0,1.0);return;}
vec3 a=pos(vUv+vec2(px.x,0.0))-P,b=P-pos(vUv-vec2(px.x,0.0)),c=pos(vUv+vec2(0.0,px.y))-P,d=P-pos(vUv-vec2(0.0,px.y));
vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 N=normalize(cross(dx,dy));
const float RAD=0.75;float rs=clamp(RAD/(pj.y*z)*0.5/px.y,6.0,90.0);float ph=ign(gl_FragCoord.xy)*6.2831853,s=0.0;
for(int i=0;i<14;i++){float t=(float(i)+0.5)/14.0;float an=ph+float(i)*2.3999632;vec2 u=vUv+vec2(cos(an),sin(an))*sqrt(t)*rs*px;
vec3 v=pos(u)-P;float q=dot(v,v),n=dot(v,N)-0.012-0.0016*z;float f=max(0.0,1.0-q/(RAD*RAD));s+=f*f*max(0.0,n)/sqrt(q+1e-4);}
float ao=clamp(1.0-s*2.6/14.0,0.0,1.0);gl_FragColor=vec4(mix(ao,1.0,smoothstep(45.0,70.0,z)),z/140.0,0.0,1.0);}`);
  const blurM = mat(LIN + `varying vec2 vUv;uniform vec2 px;uniform vec2 dir;uniform sampler2D tA;
void main(){float z=lin(vUv),s=texture2D(tA,vUv).x*0.2,w=0.2;for(int i=1;i<=4;i++){float g=0.18-0.03*float(i);for(int k=-1;k<=1;k+=2){vec2 u=vUv+dir*px*float(i*k);
float q=lin(u),e=g*max(0.0,1.0-abs(q-z)/(0.04*z+0.05));s+=texture2D(tA,u).x*e;w+=e;}}gl_FragColor=vec4(s/w,0.0,0.0,1.0);}`);
  /* the grade: shade tinted a little cool, tone mapping, then a gentle contrast curve, warmer lights, cooler darks */
  const outM = mat(LIN + `varying vec2 vUv;uniform sampler2D tC;uniform sampler2D tA;uniform float k;uniform float view;uniform float slow;uniform float rush;uniform vec4 rip[24];uniform int nr;uniform float asp;uniform vec2 jssPx;uniform float jssT;
void main(){
/* 0.11.0 Reflex: rounds push rings through the air that bend what is behind them, and the edges of the glass split the colours */
vec2 U0=vUv;float rl=0.0;if(slow>0.01){for(int i=0;i<24;i++){if(i>=nr)break;vec4 r=rip[i];vec2 v=(vUv-r.xy)*vec2(asp,1.0);float L=length(v),w=0.003+r.z*0.3,x=(L-r.z)/w;if(abs(x)<3.0){float g=exp(-x*x);U0-=v/max(L,1e-4)*vec2(1.0/asp,1.0)*x*g*r.w;rl+=g*r.w*(x>0.0?1.0:0.35);}}}
vec4 c=texture2D(tC,U0);${LOOK.on ? '{' + LOOK.sharpen('tC', 'U0', 'c') + '}' : ''}if(slow>0.01){vec2 q=vUv-0.5;vec2 ca=q*dot(q,q)*0.022*slow;c.r=texture2D(tC,U0+ca).r;c.b=texture2D(tC,U0-ca).b;c.rgb*=1.0+min(rl*22.0,0.55);}
/* 0.10.0 Reflex: the edges streak outward while time is slow */
if(rush>0.01){vec2 q=vUv-0.5;float e=smoothstep(0.12,0.6,dot(q,q)*2.0)*rush;for(int i=1;i<=6;i++)c+=texture2D(tC,vUv-q*e*0.022*float(i));c/=7.0;}
float d=texture2D(tD,vUv).x,z=lin(vUv);float ao=mix(1.0,texture2D(tA,vUv).x,k);if(d>=1.0)ao=1.0;
vec3 sh=mix(vec3(0.10,0.12,0.17),vec3(1.0),ao);gl_FragColor=vec4(max(c.rgb,0.0)*mix(vec3(ao),sh,0.6),1.0);
#include <tonemapping_fragment>
vec3 g=gl_FragColor.rgb;float l=dot(g,vec3(0.2126,0.7152,0.0722));g=mix(vec3(l),g,mix(1.2,0.74,slow));g=max(g,0.0);if(slow>0.01){vec2 w=vUv-0.5;float hot=smoothstep(0.02,0.22,g.r-g.b);g*=mix(vec3(1.0),mix(vec3(0.80,1.0,1.20),vec3(1.12,1.0,0.9),hot)*(1.04-1.05*dot(w,w)),slow);}   /* cold air, but fire and brass keep their heat */
vec3 e=pow(g,vec3(1.0/2.2));e=mix(e,e*e*(3.0-2.0*e),0.42);e=mix(e,e*vec3(1.035,1.0,0.955),smoothstep(0.35,0.95,l));e=mix(e+vec3(-0.004,0.0,0.010),e,smoothstep(0.0,0.35,l));
g=pow(clamp(e,0.0,1.0),vec3(2.2));if(view>0.5)g=vec3(ao*ao);gl_FragColor=vec4(g,1.0);
#include <colorspace_fragment>
${LOOK.on ? '{ vec3 g = gl_FragColor.rgb; float y = dot(g, vec3(0.2126, 0.7152, 0.0722));' + LOOK.film + '}' : ''}
gl_FragDepth=d;}`, { toneMapped: true, depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(QS, QC) };
  function fit() { R.getDrawingBufferSize(size); if (rt.width === size.x && rt.height === size.y) return; rt.setSize(size.x, size.y);
    const w = Math.ceil(size.x / 2), h = Math.ceil(size.y / 2); aoA.setSize(w, h); aoB.setSize(w, h); LOOK.contact?.setSize(size.x, size.y); U.jssPx.value.set(1 / size.x, 1 / size.y); U.px.value.set(1 / w, 1 / h) }
  POST.rt = () => { fit(); return rt };
  POST.world = () => { fit(); const t = Math.tan(cam.fov * Math.PI / 360); U.pj.value.set(t * cam.aspect, t); U.nf.value.set(cam.near, cam.far); U.k.value = PIC.ao; U.view.value = PIC.view; U.slow.value = CAM.rx || 0; U.rush.value = CAM.rush || 0; U.asp.value = cam.aspect; { const L = CAM.rip || [], n = Math.min(24, L.length); U.nr.value = n; for (let i = 0; i < n; i++) U.rip.value[i].copy(L[i]) }
    const ac = R.autoClear, bg = S.background;
    cam.layers.set(0); R.setRenderTarget(rt); R.render(S, cam);
    R.autoClear = false; U.jssT.value = (U.jssT.value + 1) % 64; if (LOOK.contact) { LOOK.contact.render(R, null, rt); U.tA.value = LOOK.contact.out.texture } else { pass(aoM, aoA); U.tA.value = aoA.texture; U.dir.value.set(1, 0); pass(blurM, aoB); U.tA.value = aoB.texture; U.dir.value.set(0, 1); pass(blurM, aoA); U.tA.value = aoA.texture }
    pass(outM, null);
    /* the sprites and tracers, over the finished picture, hidden by the same depth */
    cam.layers.set(FXL); S.background = null; const mw = S.matrixWorldAutoUpdate; S.matrixWorldAutoUpdate = false; R.render(S, cam); S.matrixWorldAutoUpdate = mw;
    S.background = bg; cam.layers.set(0); cam.layers.enable(FXL); R.autoClear = ac };
}
