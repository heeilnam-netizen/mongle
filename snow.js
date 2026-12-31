// The yarn land: ice that lets no foot rest, bridges of wool that give and spring, buttons that roll and tip over, and little ones who throw snow.
import * as THREE from 'three';
import { U, living } from './art.js'; import { Face, Spring } from './hero.js'; import { top } from './rules.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), M = (g, m, x = 0, y = 0, z = 0, s = [1, 1, 1], p = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(...s); p?.add(o); return o; }, grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p?.add(g); return g; }, ball = (r) => new THREE.SphereGeometry(r, 28, 20);
/** A sheet of ice on the ground, from a to b. */
export function ice(a, b, y) {
  const w = b - a, m = new THREE.Mesh(new THREE.PlaneGeometry(w + .3, 2.7).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { w: { value: w }, uT: U.uT }, vertexShader: 'varying vec2 q;varying vec3 v;void main(){q=position.xz;vec4 p=modelMatrix*vec4(position,1.);v=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec2 q;varying vec3 v;uniform float w,uT;void main(){vec2 h=vec2(w*.5,1.2),d=abs(q)-h+.75;float r=length(max(d,0.))+min(max(d.x,d.y),0.)-.75;r+=sin(q.x*3.1+q.y*2.)*.035+sin(q.x*7.3-q.y*4.)*.02;float a=1.-smoothstep(-.03,.0,r);if(a<.01)discard;
      vec3 c=mix(vec3(.36,.66,.86),vec3(.58,.84,.95),smoothstep(-1.1,1.1,q.y));float s=q.x*.8+q.y*.9+v.x*.16;s=fract(s*.42);c+=vec3(.5,.45,.35)*(smoothstep(.0,.03,s)*smoothstep(.16,.13,s)*.55+smoothstep(.2,.22,s)*smoothstep(.27,.25,s)*.4);c=mix(c,vec3(.93,.98,1.),smoothstep(-.13,-.02,r)*.75);float g=abs(fract(q.x*.31+sin(q.y*1.7)*.22)-.5);c+=vec3(.12)*smoothstep(.012,.0,g);gl_FragColor=vec4(c,a*.94);}` }));
  m.position.set((a + b) / 2, y + .011, .1); m.renderOrder = 1; return m;
}
const O = new THREE.Object3D(), C0 = new THREE.Color();
/** A knitted band over a gap. It hangs a little, gives under a foot and springs back. */
export class Bridge {
  constructor(v, i) {
    this.i = i; const n = this.n = Math.round(i.w / .27), R = this.root = grp(v.s), inst = (g, m, c) => { const o = new THREE.InstancedMesh(g, m, c); o.frustumCulled = false; R.add(o); return o; };
    this.base = inst(new THREE.BoxGeometry(.32, .1, 1.7), living('#d98aa6', { flat: 1, shade: '#a86a96' }), n); const st = new THREE.SphereGeometry(1, 10, 8); this.a = inst(st, living('#f3a9bd', { flat: 1, rim: .25, shade: '#b87aa6' }), n * 14); this.b = inst(st, living('#f6e3cd', { flat: 1, rim: .25, shade: '#c79aa8' }), n * 14); this.rope = inst(st, living('#a893d8', { flat: 1, rim: .3, shade: '#7a6ab8' }), n * 8); this.seen = -1;
    for (const x of [i.x + .12, i.x + i.w - .12]) for (const z of [-.86, .86]) { const y = top(i, x); M(new THREE.CylinderGeometry(.09, .1, .8, 16), living('#c98f62', { flat: 1, shade: '#9a6a7a' }), x, y + .3, z, [1, 1, 1], R); M(ball(.15), living('#ffd27a', { flat: 1, rim: .3, shade: '#d09a6a' }), x, y + .76, z, [1, 1, 1], R); }
  }
  show(on) {
    this.root.visible = on; if (!on) return; const i = this.i, k = Math.round((i.d || 0) * 400) + Math.round((i.q || 0) * 90) * 1e4; if (k === this.seen) return; this.seen = k; let A = 0, B = 0, Q = 0; const h = i.w / this.n;
    for (let s = 0; s < this.n; s++) { const x = i.x + (s + .5) * h, y = top(i, x), an = Math.atan2(top(i, x + .1) - top(i, x - .1), .2), odd = Math.floor(s / 3) % 2; O.rotation.set(0, 0, an); O.scale.set(1, 1, 1); O.position.set(x, y - .1, 0); O.updateMatrix(); this.base.setMatrixAt(s, O.matrix);
      for (let c = 0; c < 7; c++) for (const e of [-1, 1]) { O.position.set(x, y - .055, (c - 3) * .235 + e * .055); O.rotation.set(0, -e * .42, an); O.scale.set(.17, .06, .068); O.updateMatrix(); odd ? this.b.setMatrixAt(B++, O.matrix) : this.a.setMatrixAt(A++, O.matrix); }
      for (const z of [-.86, .86]) for (let e = 0; e < 4; e++) { const px = i.x + (s + e / 4) * h, t = (s * 4 + e) * .55; O.position.set(px, top(i, px) - .02 + Math.sin(t) * .02, z + Math.cos(t) * .02); O.rotation.set(0, .5, an + .5); O.scale.set(.1, .085, .085); O.updateMatrix(); this.rope.setMatrixAt(Q++, O.matrix); } }
    this.a.count = A; this.b.count = B; for (const m of [this.base, this.a, this.b, this.rope]) m.instanceMatrix.needsUpdate = true;
  }
}
/** 또르르: a big coat button. It rolls on its edge, tips over at the end of its way, lies a while and gets up again. */
export class Button {
  constructor(view, n = 0) {
    this.v = view; const [c, s] = [['#e98a9c', '#b8608a'], ['#6fb6d8', '#4a7ab0'], ['#f2bd5c', '#c98458']][n % 3], m = this.m = living(c, { flat: 1, spec: .55, rim: .35, shade: s }), d = living(s, { flat: 1, shade: '#6a4a7a' }); this.root = grp(view.s); this.sq = grp(this.root); this.tip = grp(this.sq); this.r = grp(this.tip, 0, .5, 0);
    const rim = [[0, .06], [.3, .06], [.37, .1], [.42, .15], [.47, .14], [.5, .07], [.5, -.07], [.47, -.13], [.4, -.14], [0, -.12]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), b = M(new THREE.LatheGeometry(rim, 48).rotateX(PI / 2), m, 0, 0, 0, [1, 1, 1], this.r); for (const [x, y] of [[-.13, .16], [.13, .16], [-.13, -.17], [.13, -.17]]) M(ball(.055), d, x, y, .06, [1, 1, .35], this.r); const th = living('#fff3df', { flat: 1, shade: '#c9a9b8' }); for (const s of [-1, 1]) { const o = M(new THREE.CapsuleGeometry(.026, .4, 4, 8), th, 0, 0, .085, [1, 1, 1], this.r); o.rotation.z = s * .68; }
    b.updateMatrixWorld(true); this.face = new Face(grp(this.r), b, { x: .2, y: 0, eye: .048, tall: 1.6, cheek: '#ff9aa8', mouth: .05, dark: '#4a2a3e', mouthY: -.31 }); this.y = new Spring(260, 11); this.f = new Spring(120, 9); this.t = n;
  }
  show(e, dt) {
    this.t += dt; const t = this.t, fly = e.st === 'fly', hap = e.st === 'happy', h = hap ? Math.abs(Math.sin(t * 5.5)) * .3 : 0; if (this.st !== e.st) { if (fly || hap) this.y.v = 6; this.st = e.st; } const flat = !fly && !hap && e.flat > 0, u = flat ? clamp(e.flat, 0, 1.5) : 0, s = clamp(this.y.to(0, dt), -.4, .4), L = this.f.to(flat && u > .25 ? 1 : 0, dt); if (flat && !this.was) this.y.v = -5; this.was = flat;
    this.root.position.set(e.x + (flat && u < .6 ? Math.sin(t * 44) * .03 : 0), e.y + h, 0); this.sq.scale.set(1 - s * .5, 1 + s, 1 - s * .5); this.tip.rotation.x = -L * 1.28; this.tip.position.y = L * .09; if (hap) this.r.rotation.z *= 1 - Math.min(1, dt * 8); else this.r.rotation.z = fly ? this.r.rotation.z - Math.sign(e.vx || 1) * 16 * dt : -(e.roll || 0) / .5; this.m.uniforms.hit.value = 0; this.face.show(dt, { shut: (hap && h > .1) || (flat && u > .6), open: fly ? 1.1 : hap ? .9 : 0, wide: 1.1 });
    if (!fly && !hap && !flat && this.v.R() < dt * Math.abs(e.v || 0) * 4) this.v.spark(e.x - Math.sign(e.v) * .4, e.y + .08, 1, { a: PI / 2, w: 1.4, v: 1.4, s: .28, l: .4, al: .7 });
  }
}
/** 뭉치: a small ball of snow with ear muffs. It winds up and throws. */
export class Muff {
  constructor(view, n = 0) {
    this.v = view; const [c, d] = [['#f08ca4', '#b8608a'], ['#7ac3b8', '#4a8a98'], ['#f2b95e', '#c98458']][n % 3], B = this.m = living('#c9d3f0', { flat: 1, rim: .3, wrap: .6, shade: '#8f8fd0' }), E = living(c, { flat: 1, rim: .35, shade: d }), H = living(d, { flat: 1, rim: .3 }); this.root = grp(view.s); this.turn = grp(this.root); this.sq = grp(this.turn); this.bob = grp(this.sq);
    const b = M(ball(.45), B, 0, .5, 0, [1.04, .95, .98], this.bob); for (const s of [-1, 1]) { const g = grp(this.bob, s * .46, .56, 0); M(ball(.17), E, 0, 0, 0, [.72, 1, 1], g); for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; M(ball(.065), E, s * .03, Math.cos(a) * .13, Math.sin(a) * .13, [1, 1, 1], g); } } M(new THREE.TorusGeometry(.48, .035, 10, 40, PI), H, 0, .56, 0, [1, 1, 1], this.bob);
    b.updateMatrixWorld(true); this.face = new Face(grp(this.bob), b, { x: .15, y: .52, eye: .052, tall: 1.6, cheek: '#ff9ab0', mouth: .06, dark: '#3b2a4c' }); this.feet = [-1, 1].map((s) => { const o = M(ball(.1), H, s * .18, .07, .04, [1, .75, 1.3], this.sq); o.s = s; return o; }); this.hands = [-1, 1].map((s) => { const g = grp(this.bob, s * .42, .46, .12); M(ball(.11), E, 0, -.1, 0, [.9, 1.1, .9], g); g.s = s; return g; }); this.own = M(ball(.2), living('#e6ecfb', { flat: 1, rim: .3, shade: '#a9b0e0' }), 0, 1.22, .05, [1, 1, 1], this.bob); this.y = new Spring(260, 11); this.yaw = new Spring(90, 14); this.t = n;
  }
  show(e, dt) {
    this.t += dt; const t = this.t, walk = e.st === 'walk', arm = e.st === 'puff', fly = e.st === 'fly', hap = e.st === 'happy', see = e.st === 'see'; if (this.st !== e.st) { if (fly) { this.y.x = -.4; this.y.v = 8; this.s0 = t; } if (hap || see) this.y.v = 5; this.st = e.st; } if (arm && e.t > .55 && !this.let) { this.y.v = 6; this.let = 1; } if (!arm) this.let = 0; const h = hap ? Math.abs(Math.sin(t * 5.5)) * .3 : 0, wind = arm && e.t < .55; this.root.position.set(e.x, e.y, 0);
    const s = clamp(this.y.to(wind ? -.18 : 0, dt), -.5, .4), sa = fly ? -(t - this.s0) * 15 * Math.sign(e.vx || 1) : 0; this.sq.scale.set(1 - s * .5, 1 + s, 1 - s * .5); this.sq.rotation.z = sa; this.sq.position.set(Math.sin(sa) * .5, h + .5 - .5 * Math.cos(sa), 0); this.turn.rotation.y = this.yaw.to(hap || fly ? 0 : e.dir * .62, dt); const c = t * 7; this.bob.rotation.z = walk ? Math.sin(c) * .07 : wind ? e.dir * .16 : arm ? -e.dir * .12 : 0; this.feet.forEach((f) => { const a = c + (f.s > 0 ? 0 : PI); f.position.y = .07 + (walk ? Math.max(0, Math.sin(a)) * .07 : 0); }); this.hands.forEach((q) => (q.rotation.z = q.s * (hap || wind ? 2.6 : arm ? 1.1 : see ? 1.6 : .3 + (walk ? Math.sin(c) * .15 : 0)))); this.own.visible = wind; this.own.scale.setScalar(wind ? clamp(e.t / .3, .1, 1) : 1); this.m.uniforms.hit.value = 0;
    this.face.show(dt, { shut: hap && h > .12, open: fly ? 1.2 : wind ? .5 : hap ? .8 : 0, wide: see || fly ? 1.25 : wind ? .7 : .95, look: [0, 0] });
  }
}
/** The snowballs on their way. */
export class Balls {
  constructor(v) { this.v = v; const m = living('#e6ecfb', { flat: 1, rim: .35, shade: '#9aa4e0' }); this.p = Array.from({ length: 10 }, () => { const o = M(ball(.2), m, 0, 0, 0, [1, 1, 1], v.s); o.visible = false; return o; }); }
  show(w, dt) { this.p.forEach((o, i) => { const b = w.snow[i]; o.visible = !!b; if (b) { o.position.set(b.x, b.y, .1); o.scale.setScalar(b.big ? 2.1 : 1); if (this.v.R() < dt * 30) this.v.spark(b.x, b.y, 1, { v: .4, s: .2, l: .35, al: .7 }); } }); }
}
