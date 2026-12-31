// 잠 못 자는 하마 하암이: a rainbow piece shines under its pillow and rain drums on its roof; it has not slept for days. It yawns, flops, throws its pillow and lets the pond rise.
import { Boss, KING } from './boss.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sgn = (v) => Math.sign(v) || 1, ORDER = { 1: ['yawn', 'flop', 'pillow', 'flood'], 2: ['flood', 'flop', 'yawn', 'pillow'] };
export class Hippo extends Boss {
  constructor(w, A) { super(w, A); this.hands = []; this.bub = []; this.pil = null; this.lev = 0; this.pads = [0, 1, 2].map((i) => { const q = { k: 'lily', thin: 1, deep: 1.5, fast: .85, x: A.x0 + 2 + i * 4, y: -90, y0: -90, base: -90, w: 2.2, dx: 0, ph: i, boss: 1 }; w.L.isles.push(q); return q; }); }
  calm() { this.hands = []; super.calm(); this.hands = []; this.bub = []; this.pil = null; this.lev = 0; this.air = 0; this.suck = 0; this.gulp = 0; for (const q of this.pads || []) q.y = q.y0 = -90; }
  clear() { super.clear(); this.bub = []; this.pil = null; this.air = 0; this.suck = 0; }
  next() { this.go(ORDER[this.ph][this.n++ % 4]); }
  get hint() { return this.suck ? '입을 크게 벌렸어요! 공격을 쏙쏙 던져 넣어요' : this.st === 'flood' && this.t < 1.6 ? '물이 차올라요! 연잎 위로!' : ''; }
  touch(x, y, r = .2) { return this.fights && this.st !== 'sleep' && this.st !== 'wake' && Math.abs(x - this.x) < KING.w + r && y > this.y - .2 && y < this.y + KING.h + r; }
  /** What flies into the open mouth is swallowed: four of those and it has to sneeze. */
  hit(n, x, y) { const s = this.suck; if (!super.hit(n, x, y)) return false; if (s && this.st === 'yawn' && ++this.gulp >= 4) { this.suck = 0; this.w.say('ksneeze', this.x + this.dir * 1.2, this.y + 1.8); this.go('dizzy'); } return true; }
  step(dt) {
    if (this.chat) return; // it is talking
    const w = this.w, p = this.prey(), A = this.A, two = this.ph === 2, fast = two ? .8 : 1; this.t += dt; const t = this.t, at = (s) => t - dt < s && t >= s; this.inv = Math.max(0, this.inv - dt);
    const up = this.st === 'flood' && t > 1.5 && t < 5.6; this.lev = clamp(this.lev + (up ? 1.3 : -1.5) * dt, 0, 1.25); for (const q of this.pads) q.y0 = this.lev > .02 || (this.st === 'flood' && t > .3) ? A.y + this.lev - .02 + (this.lev < .02 ? .02 : 0) : -90; this.pads.forEach((q) => { if (q.y0 < -80) { q.y = -90; q.sink = 0; } });
    if (this.lev > .45) w.each((q) => { if (q.y < A.y + this.lev - .42 && !q.inv) { w.say('plunge', q.x, A.y + this.lev); w.hurt(sgn(q.x - this.x)); q.vy = 11.5; } });
    if (this.st === 'sleep') { if (w.ps.some((q) => w.up(q) && q.gnd && q.x > A.x0 + 1.5)) { this.on = 1; this.go('wake'); for (const q of w.ps) if (w.up(q) && q.x < A.x0 + .5) w.wrap(q, 0); } return; }
    if (this.fights) { w.each((q) => { q.x = clamp(q.x, A.x0 + .5, A.x1 - .5); }); if (!p.lost && !this.air && !this.suck && !['dizzy', 'pillow'].includes(this.st)) this.dir = sgn(p.x - this.x); } const S = this.st;
    if (S === 'wake') { if (t > 2.5) { this.go('rest'); if (!this.met) { this.met = 1; w.say('kmeet', this.x, this.y); } } } else if (S === 'rest') { if (t > (two ? .8 : 1.2) && !p.lost) this.next(); } else if (S === 'rage') { if (at(.7)) w.say('kroar', this.x, this.y); if (t > 1.9) this.go('flood'); }
    else if (S === 'yawn') { // a yawn that draws all in; then it blows out bubbles full of Z
      const a = .95 * fast, b = a + 2.3; if (at(.05)) w.say('kyawn', this.x, this.y); if (t > a && t < b) { if (!this.k) { this.k = 1; this.suck = 1; this.gulp = 0; w.say('ksuck', this.x, this.y); } w.each((q) => { const d = this.x - q.x; if (d * this.dir > 0) return; q.x += sgn(d) * (two ? 4.3 : 3.5) * (q.gnd ? 1 : 1.3) * dt; if (Math.abs(d) < KING.w + .75 && !q.inv) { w.hurt(-sgn(d)); q.vx = -sgn(d) * 11; } }); }
      if (t >= b) { this.suck = 0; const n = two ? 5 : 3; if (this.k - 1 < n && t > b + .35 + (this.k - 1) * .36) { const i = this.k++ - 1; this.bub.push({ x: this.x + this.dir * 1.5, y: this.y + 1.7, vx: this.dir * (5.2 + (i % 2) * 1.3), h: A.y + [.55, 1.9, .55, .55, 1.9][i], t: 0, i }); w.say('kbub', this.x + this.dir * 1.4, this.y + 1.7); } if (this.k - 1 >= n && t > b + .35 + n * .36 + .5) this.go('rest'); }
    } else if (S === 'flop') { // it trudges off its feet, comes down on its belly and nods off there
      const T = .55 * fast; if (!this.k) { if (at(.05)) w.say('kready', this.x, this.y); if (t > T) { this.k = 1; this.air = 1; this.gap = t; this.fx = this.x; this.tx = clamp(p.x + p.vx * .2, A.x0 + 2.2, A.x1 - 2.2); w.say('kjump', this.x, this.y); } }
      else { const u = clamp((t - this.gap) / 1.15, 0, 1); this.x = this.fx + (this.tx - this.fx) * Math.min(1, u * 1.25); this.y = A.y + 5.4 * 4 * u * (1 - u); if (u >= 1) { this.y = A.y; this.air = 0; w.say('kland', this.x, this.y); w.each((q) => { if (Math.abs(q.x - this.x) < 1.85 && q.y < A.y + 1.8) { w.hurt(q.x - this.x); q.x = this.x + sgn(q.x - this.x) * 2; } }); this.wave(this.x - 1.3, -1); this.wave(this.x + 1.3, 1); if (two && !this.again) { this.again = 1; this.k = 0; this.t = .1; } else { this.again = 0; this.go('dizzy'); } } }
    } else if (S === 'dizzy') { if (t > (two ? 2.8 : 3.4)) this.go('rest'); }
    else if (S === 'pillow') { // out low along the ground, back high over the heads
      const q = this.pil, T = .85 * fast; if (!this.k) { if (t < .1) this.dir = sgn(p.x - this.x); if (at(.1)) w.say('kready', this.x, this.y); if (t > T) { this.k = 1; this.pil = { x: this.x + this.dir * 1.3, y: A.y + 1.5, d: this.dir, back: 0, t: 0 }; w.say('kthrow', this.x, this.y); } }
      else if (q) { q.t += dt; q.x += q.d * (two ? 9.6 : 8.2) * dt; q.y += ((q.back ? A.y + 2.15 : A.y + .5) - q.y) * Math.min(1, 9 * dt); w.each((z) => { if (Math.abs(z.x - q.x) < .85 && z.y < q.y + .42 && z.y + 1.3 > q.y - .35) w.hurt(z.x - q.x || q.d); }); if (!q.back && (q.x > A.x1 - .8 || q.x < A.x0 + .8)) { q.back = 1; q.d *= -1; w.say('kfluff', q.x, q.y); } if (q.back && (q.x - this.x) * q.d > -1.2) { this.pil = null; this.gap = t; w.say('kready', this.x, this.y + 1); } }
      else if (two && this.k < 2) { this.k = 2; this.dir = sgn(p.x - this.x); this.pil = { x: this.x + this.dir * 1.3, y: A.y + 1.5, d: this.dir, back: 0, t: 0 }; w.say('kthrow', this.x, this.y); } else if (t > this.gap + .5) this.go('rest');
    } else if (S === 'flood') { // the pond comes in: up on the leaves, which sink under who stays too long
      if (!this.k) { this.k = 1; this.fx = this.x; const right = this.x > (A.x0 + A.x1) / 2; this.tx = right ? A.x1 - 2.3 : A.x0 + 2.3; this.pads.forEach((q, i) => { const c = right ? A.x0 + 1.5 + i * 3.35 : A.x1 - 1.5 - i * 3.35; q.x = c - 1.1; q.sink = 0; }); w.say('kflood', this.x, A.y); } if (t < 1.2) this.x = this.fx + (this.tx - this.fx) * clamp(t / 1.1, 0, 1); this.y = A.y + Math.max(0, this.lev - .35) * .8;
      if (t > 3 && !this.gave && w.ps.some((q) => q.hp < 3 && !q.bub) && !w.items.some((q) => q.k === 'heart')) { this.gave = 1; const q = this.pads[1]; w.items.push({ id: ++w.id, k: 'heart', x: q.x + 1.1, y: A.y + 5, vx: 0, vy: 0, t: 0 }); } if (t > 6.6) { this.y = A.y; this.go('rest'); }
    } else if (S === 'down') { if (t > 1.7) this.go('cry'); } else if (S === 'cry') { if (at(1.6)) w.say('kbloom', this.x, this.y); if (t > 2.8) this.go('glad'); } else if (S === 'glad') { if (!this.gate && t > .5) { this.gate = 1; w.say('kgate', w.L.goal, A.y); } }
    for (const b of this.bub) { b.t += dt; b.x += b.vx * dt; b.y += (b.h + Math.sin(b.t * 5) * .14 - b.y) * Math.min(1, 4 * dt); w.each((q) => { if (Math.abs(q.x - b.x) < .78 && q.y < b.y + .4 && q.y + 1.3 > b.y - .4) { w.hurt(q.x - b.x || b.vx); b.off = 1; } }); for (const s of w.shots) if (!s.spent && !b.off && Math.hypot(s.x - b.x, s.y - b.y) < .85) { b.off = 1; s.t = s.life; } if (b.x < A.x0 + .2 || b.x > A.x1 - .2) b.off = 1; if (b.off) w.say('kpop', b.x, b.y); } this.bub = this.bub.filter((b) => !b.off);
    for (const q of this.waves) { q.t += dt; if (q.t < 0) continue; q.x += q.s * q.v * dt; w.each((z) => { if (Math.abs(z.x - q.x) < .5 && z.y < A.y + .62) w.hurt(q.s); }); } this.waves = this.waves.filter((q) => q.x > A.x0 + .2 && q.x < A.x1 - .2);
    if (this.fights && S !== 'wake') w.each(() => this.body(dt));
  }
  /** Under its leap one may run through; otherwise as with any boss. */
  body(dt) { if (this.air) { const p = this.w.p; if (Math.abs(p.x - this.x) < KING.w && p.y + 1 > this.y && p.y < this.y + KING.h) this.w.hurt(p.x - this.x); return; } super.body(dt); }
}
