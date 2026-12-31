// Shapes, light and paint of the cloud game. Everything that stands still carries the light worked out by build_art.py.
import * as THREE from 'three';
export const LIN = (h) => new THREE.Color(h), SUN = new THREE.Vector3(-.5, .82, .58).normalize();
/** The things every paint shares: time, the sky behind, the hero that bends the grass. */
const D3 = (h) => new THREE.Color(h), VEC = (...a) => new THREE.Vector3(...a);
/** The sky of a world, from the ground up; what it was for the clouds is the plain one. */
const PLAIN = [VEC(.960, .820, .665), VEC(.915, .825, .690), VEC(.690, .830, .840), VEC(.330, .640, .850)];
export function theme(W) { PLAIN.forEach((c, i) => { const h = W?.sky?.[i], k = h && D3(h); k ? U.uS.value[i].set(k.r, k.g, k.b) : U.uS.value[i].copy(c); }); const m = W?.mist && D3(W.mist); m ? U.uMist.value.set(m.r, m.g, m.b) : U.uMist.value.set(.90, .77, .66); U.uBow.value = W?.bow ?? 1; }
export const U = { uS: { value: PLAIN.map((c) => c.clone()) }, uMist: { value: VEC(.90, .77, .66) }, uBow: { value: 1 }, uMood: { value: 0 }, uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uHero: { value: new THREE.Vector3(0, -99, 0) }, uMate: { value: new THREE.Vector3(0, -99, 0) } };
export const SKY = `uniform vec2 uRes; uniform float uT,uMood; uniform vec3 uS[4],uMist;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 skyAt(vec2 q){ float y=clamp(q.y+(q.x-.5)*.10,0.,1.);
  vec3 c=mix(uS[0],uS[1],smoothstep(.05,.34,y)); c=mix(c,uS[2],smoothstep(.30,.68,y)); c=mix(c,uS[3],smoothstep(.62,1.12,y));
  float s=ns(vec2(q.x*2.2+q.y*5.+uT*.004,q.y*13.-q.x*3.5))*.6+ns(vec2(q.x*5.+q.y*9.,q.y*30.-q.x*8.))*.4; c=mix(c,mix(vec3(.80,.56,.60),vec3(.34,.33,.60),smoothstep(.1,.95,y)),uMood*.62); return c+(s-.5)*.045*smoothstep(.2,.8,y); }`;
export async function load(name) {
  const r = await fetch(new URL(`art/${name}.bin`, import.meta.url)); if (!r.ok) throw Error(name); let b = await r.arrayBuffer(); const z = new Uint8Array(b, 0, 2); // on the web the shapes lie packed
  if (z[0] === 31 && z[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const v = new DataView(b), n = v.getUint32(4, true), m = v.getUint32(8, true); let o = 12; const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, n * 3), 3)); o += n * 12; g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o, n * 4), 4, true)); o += n * 4;
  g.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(b, o, n * 4), 4, true)); o += n * 8; g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, m), 1)); g.computeBoundingSphere(); return g;
}
/** Paint for what stands still. haze: how much of the sky lies before it; soft: how gently its edge ends (out of focus). */
export function still({ haze = 0, soft = 0, tint = '#ffffff', gain = 1, sway = 0, lift = 0, fade = 1, mist = 0 } = {}) {
  return new THREE.ShaderMaterial({ side: sway ? THREE.DoubleSide : THREE.FrontSide, transparent: soft > 0 || fade < 1, depthWrite: soft < .5, uniforms: { ...U, haze: { value: haze }, soft: { value: soft }, tint: { value: LIN(tint) }, gain: { value: gain }, lift: { value: lift }, sway: { value: sway }, fade: { value: fade }, mist: { value: mist } },
    vertexShader: `attribute vec4 color,aN; varying float wy; varying vec3 vC,vN,vV; uniform float uT,sway; uniform vec3 uHero,uMate;
      void main(){ vC=color.rgb*2.; vec4 w=modelMatrix*vec4(position,1.); wy=position.y; float s=aN.w;
      if(sway>0.&&s>0.){ float a=sin(uT*1.7+w.x*.9+w.z*1.3)*.5+sin(uT*2.9+w.x*2.3)*.25; vec3 d=w.xyz-uHero; float n=exp(-dot(d.xz,d.xz)*2.2)*smoothstep(1.2,0.,abs(d.y)); w.x+=s*(a*.055+sign(d.x)*n*.22)*sway; w.y-=s*n*.16*sway; d=w.xyz-uMate; n=exp(-dot(d.xz,d.xz)*2.2)*smoothstep(1.2,0.,abs(d.y)); w.x+=s*sign(d.x)*n*.22*sway; w.y-=s*n*.16*sway; }
      vN=mat3(modelMatrix)*aN.xyz; vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: SKY + `varying vec3 vC,vN,vV; varying float wy; uniform float mist,haze,soft,gain,lift,fade; uniform vec3 tint; void main(){ vec3 N=vN/max(length(vN),1e-4),V=normalize(vV); float nv=clamp(soft>0.?dot(N,V):abs(dot(N,V)),0.,1.); vec3 c=vC*tint*gain; if(mist>0.) c=mix(c,uMist,mist*smoothstep(-.9,-5.,wy)); c=mix(c,vec3(1.,.97,.95),lift); c+=vec3(.55,.75,1.)*pow(1.-nv,3.)*.08;
      vec3 k=skyAt(gl_FragCoord.xy/uRes); c*=mix(vec3(1.),vec3(.80,.74,.90),uMood*clamp(haze*2.2+.12,0.,1.)); c=mix(c,k,haze); c=clamp(c,0.,4.); float a=fade; if(soft>0.) a*=smoothstep(0.,soft,nv); gl_FragColor=vec4(c,a); }` });
}
/** three gives normals as three numbers; ours carry the sway in the fourth. */
export const own = (g) => { if (!g.attributes.aN) g.setAttribute('aN', g.attributes.normal); return g; };
/** Paint for what moves: light from all around (kept in the skin), a soft sun, and a bright rim. */
let curls = null;
/** A tile of short fat curls of wool, lying every which way: brightness is height. */
function wool() {
  if (curls) return curls; const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); g.lineCap = 'round'; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) { const x = R() * n, y = R() * n, a = R() * 6.283, l = 13 + R() * 15, b = (R() < .5 ? -1 : 1) * (16 + R() * 26), C = Math.cos(a), S = Math.sin(a), w = 14 + R() * 5, k = i / 1500, v = Math.round(140 + 60 * k + R() * 22);
    for (const X of [x - n, x, x + n]) for (const Y of [y - n, y, y + n]) { if (X < -50 || X > n + 50 || Y < -50 || Y > n + 50) continue; for (const [W, q, o] of [[w + 5, 112, 0], [w, v - 34, 0], [w * .68, v, -1], [w * .34, Math.min(255, v + 30), -2]]) { g.strokeStyle = `rgb(${q},${q},${q})`; g.lineWidth = W; g.beginPath(); g.moveTo(X - C * l, Y - S * l + o); g.quadraticCurveTo(X - S * b, Y + C * b + o, X + C * l, Y + S * l + o); g.stroke(); } } }
  const d = document.createElement('canvas'); d.width = d.height = n; const e = d.getContext('2d'); e.filter = 'blur(2.6px)'; for (const X of [-n, 0, n]) for (const Y of [-n, 0, n]) e.drawImage(c, X, Y); // soft, as wool is
  curls = new THREE.CanvasTexture(d); curls.wrapS = curls.wrapT = THREE.RepeatWrapping; curls.anisotropy = 8; return curls;
}
export function living(color, { shade = '#b9b4dc', spec = 0, rim = .3, wrap = .45, glow = 0, sun = 1, flat = 0, fuzz = 0, shell = 0, long = .05, yarn = 0, patch = null } = {}) {
  return new THREE.ShaderMaterial({ defines: { ...(flat ? { FLAT: 1 } : {}), ...(fuzz ? { FUZZ: 1 } : {}), ...(yarn ? { YARN: 1 } : {}), ...(patch ? { PATCH: 1 } : {}), ...(shell ? { SHELL: shell.toFixed(3) } : {}) }, uniforms: { ...U, base: { value: LIN(color) }, shade: { value: LIN(shade) }, L: { value: SUN }, spec: { value: spec }, rim: { value: rim }, wrap: { value: wrap }, glow: { value: glow }, sun: { value: sun }, hit: { value: 0 }, pile: { value: long }, ...(patch ? { pc: { value: LIN(patch.c) }, pe: { value: new THREE.Vector3(patch.y, patch.rx, patch.ry) } } : {}), ...(yarn ? { curl: { value: wool() } } : {}) },
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      varying vec3 vN,vV,vP,vO,vW; varying float vA; attribute vec4 color; uniform float pile;
      void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #ifdef FLAT
      vA=1.;
      #else
      vA=color.r*2.;
      #endif
      vP=position; vO=normal;
      #ifdef USE_INSTANCING
      transformed=(instanceMatrix*vec4(transformed,1.)).xyz; objectNormal=mat3(instanceMatrix)*(objectNormal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
      #endif
      #ifdef SHELL
      transformed+=objectNormal*pile*SHELL; transformed.y-=pile*SHELL*SHELL*.35;
      #endif
      vec4 w=modelMatrix*vec4(transformed,1.); vN=normalize(mat3(modelMatrix)*objectNormal); vW=w.xyz; vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vN,vV,vP,vO,vW; varying float vA;
      #ifdef YARN
      uniform sampler2D curl;
      #endif
      #ifdef PATCH
      uniform vec3 pc,pe; // a belly of another colour, painted on the skin
      #endif
      uniform vec3 base,shade,L; uniform float spec,rim,wrap,glow,sun,hit;
      float hh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      float hn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){ vec3 N=normalize(vN); float wool=1.,cov=1.;
      #ifdef YARN
      vec3 T=pow(abs(normalize(vO)),vec3(5.)); T/=T.x+T.y+T.z; float ht=texture2D(curl,vP.zy*1.12).g*T.x+texture2D(curl,vP.xz*1.12+.37).g*T.y+texture2D(curl,vP.xy*1.12+.71).g*T.z;
      #endif
      #ifdef SHELL
      vec3 q=vP*62.+vec3(hn(vP*19.),hn(vP*19.+7.),hn(vP*19.+13.))*5.; float s=hn(q)*.75+hn(q*.45+3.)*.35; 
      #ifdef YARN
      float th=.46+SHELL*.26;
      #else
      float th=.27+SHELL*.42;
      #endif
      float aw=max(fwidth(s)*.8,.02); cov=smoothstep(th-aw,th+aw,s); if(cov<.05) discard; wool=mix(.86,1.06,SHELL)*(.94+.12*hn(vP*26.));
      #ifdef YARN
      wool=mix(.86,1.08,smoothstep(.42,.82,ht)); cov*=.75;
      #endif
      #endif
      #ifdef FUZZ
      float a0=hn(vP*46.); N=normalize(N+(vec3(a0,hn(vP*46.+9.),hn(vP*46.+17.))-.5)*.55); wool=.9+.2*a0;
      #ifdef YARN
      N=normalize(vN); vec3 sx=dFdx(vW),sy=dFdy(vW),r1=cross(sy,N),r2=cross(N,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(ht)*r1+dFdy(ht)*r2); N=normalize(abs(dt)*N-.021*gr); wool=mix(.8,1.08,smoothstep(.42,.82,ht))*(.96+.08*a0);
      #endif
      #endif
      vec3 V=normalize(vV); float ao=mix(.42,1.,clamp(vA,0.,1.)),l=smoothstep(-wrap,1.,dot(N,L)),up=N.y*.5+.5;
      vec3 amb=mix(vec3(1.,.80,.74),vec3(.80,.90,1.),up)*.53; vec3 lit=amb*mix(shade,vec3(1.),.35+.65*ao)*ao+vec3(1.,.93,.82)*l*.6*sun*mix(.55,1.,ao); vec3 bs=base;
      #ifdef PATCH
      float pr=length(vec2(vP.x/pe.y,(vP.y-pe.x)/pe.z)),pw=max(fwidth(pr),.012); bs=mix(bs,pc,(1.-smoothstep(1.-pw,1.+pw,pr))*step(0.,vP.z));
      #endif
      vec3 c=bs*lit*wool;
      float nv=clamp(dot(N,V),0.,1.); c+=mix(vec3(1.,.9,.8),vec3(.8,.92,1.),up)*pow(1.-nv,2.6)*rim*(.35+.65*up)*ao; vec3 H=normalize(L+V); c+=vec3(1.,.97,.9)*spec*(pow(max(dot(N,H),0.),70.)*1.1+smoothstep(.86,.93,dot(N,normalize(vec3(-.45,.75,.6))))*.35); c+=base*glow; c=mix(c,vec3(1.,.55,.55),hit); gl_FragColor=vec4(c,cov); }`, alphaToCoverage: !!shell });
}
export function sky() { return new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: SKY + 'void main(){gl_FragColor=vec4(skyAt(gl_FragCoord.xy/uRes),1.);}' })); }
export function rainbow(R, W) { return new THREE.Mesh(new THREE.PlaneGeometry(R * 2.2, R * 1.1).translate(0, R * .55, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uMood: U.uMood, uBow: U.uBow, R: { value: R }, W: { value: W } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 p;uniform float R,W,uMood,uBow;vec3 band(int i){return i==0?vec3(1.,.42,.40):i==1?vec3(1.,.66,.38):i==2?vec3(.97,.84,.46):i==3?vec3(.50,.80,.48):i==4?vec3(.36,.62,.90):vec3(.64,.50,.90);}
  void main(){float u=(R-length(p))/W*6.;if(u<0.||u>6.)discard;int i=int(u);float f=fract(u);vec3 c=band(i);if(i<5)c=mix(c,band(i+1),smoothstep(.72,1.,f)*.5);if(i>0)c=mix(c,band(i-1),smoothstep(.28,0.,f)*.5);float a=.74*smoothstep(0.,.25,u)*smoothstep(6.,5.7,u)*smoothstep(.0,R*.5,p.y)*(1.-uMood*.8)*uBow;gl_FragColor=vec4(c,a);}` })); }
/** Felt: a woolly ground and shells of loose fibre over it. */
export const felt = (color, o = {}) => [living(color, { ...o, fuzz: 1, rim: .2, flat: o.tint, wrap: .6 }), ...(o.yarn ? [.3, .65, 1] : [.2, .4, .6, .8, 1]).map((shell) => living(color, { ...o, shell, rim: .32, flat: o.tint, wrap: .6 }))];
/** A soft dark spot on the ground, cut off where the ground ends. */
export function shadow() { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { a: { value: .4 }, x0: { value: -1e3 }, x1: { value: 1e3 }, z0: { value: -1.7 } }, vertexShader: 'varying vec2 q;varying vec3 w;void main(){q=uv*2.-1.;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: 'varying vec2 q;varying vec3 w;uniform float a,x0,x1,z0;void main(){float r=length(q);float k=a*(1.-smoothstep(.25,1.,r))*smoothstep(x0,x0+.35,w.x)*smoothstep(x1,x1-.35,w.x)*smoothstep(z0,z0+.3,w.z);gl_FragColor=vec4(.07,.20,.22,k);}' })); m.renderOrder = 2; return m; }
