// 솥뚜껑 두꺼비 뚜껑이: a toad too hot to bathe. It hops, rolls its lid, shoots its tongue and makes hot water spring up.
import { Boss, KING } from './boss.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sgn = (v) => Math.sign(v) || 1, ORDER = { 1: ['hops', 'lid', 'tongue', 'steam'], 2: ['steam', 'lid', 'hops', 'tongue'] };
export class Toad extends Boss {
  constructor(w, A) { super(w, A); this.max -= 8; this.hp = this.max; this.jets = []; this.hands = []; this.lid = { on: 1, x: 0, d: 0 }; this.tng = 0; }
  /** While its lid is away its bare head is out: that counts as a moment to strike, like being dizzy. */
  get dizzy() { return this.st === 'dizzy' || (this.st === 'lid' && this.lid && !this.lid.on); }
  calm() { const h = this.hp; this.hands = []; super.calm(); if (h > 0) this.hp = Math.min(this.hp, h); /* what was won stays won when one has to start over */ this.hands = []; this.jets = []; this.lid = { on: 1, x: this.x, d: 0 }; this.tng = 0; this.air = 0; }
  clear() { super.clear(); this.jets = []; if (this.lid) this.lid.on = 1; this.tng = 0; this.air = 0; }
  next() { this.go(ORDER[this.ph][this.n++ % 4]); }
  touch(x, y, r = .2) { return this.fights && this.st !== 'sleep' && this.st !== 'wake' && Math.abs(x - this.x) < KING.w + r && y > this.y - .2 && y < this.y + KING.h + r; }
  step(dt) {
    if (this.chat) return; // it is talking
    const w = this.w, p = this.prey(), A = this.A, two = this.ph === 2, fast = two ? .92 : 1.12; this.t += dt; const t = this.t, at = (s) => t - dt < s && t >= s; this.inv = Math.max(0, this.inv - dt);
    if (this.st === 'sleep') { if (w.ps.some((q) => w.up(q) && q.gnd && q.x > A.x0 + 1.5)) { this.on = 1; this.go('wake'); for (const q of w.ps) if (w.up(q) && q.x < A.x0 + .5) w.wrap(q, 0); } return; }
    if (this.fights) { w.each((q) => { q.x = clamp(q.x, A.x0 + .5, A.x1 - .5); }); if (!p.lost && !this.air && !['lid', 'tongue', 'dizzy'].includes(this.st)) this.dir = sgn(p.x - this.x); } const S = this.st;
    if (S === 'wake') { if (t > 2.5) { this.go('rest'); if (!this.met) { this.met = 1; w.say('kmeet', this.x, this.y); } } } else if (S === 'rest') { if (t > (two ? 1.1 : 1.5) && !p.lost) this.next(); } else if (S === 'rage') { if (at(.7)) w.say('kroar', this.x, this.y); if (t > 1.9) this.go('steam'); }
    else if (S === 'hops') { // three hops after you; the last one jams the lid over its eyes
      const all = 3, u = (t - this.gap) / (.82 * fast), wait = .42 * fast; if (!this.air) { if (t - this.gap > wait) { this.air = 1; this.gap = t; this.fx = this.x; /* the last hop goes back to the middle, so nobody is pressed to the wall */ this.tx = clamp(this.k > 1 ? (A.x0 + A.x1) / 2 : this.x + clamp(p.x - this.x, -3, 3), A.x0 + 1.9, A.x1 - 1.9); this.w.say('kjump', this.x, this.y); } }
      else { const k = clamp(u, 0, 1); this.x = this.fx + (this.tx - this.fx) * k; this.y = A.y + Math.sin(k * Math.PI) * 3.7; if (k >= 1) { this.air = 0; this.y = A.y; this.gap = t; this.k++; w.each((q) => { if (Math.abs(q.x - this.x) < 1.45 && q.y < A.y + 1.2) { w.hurt(q.x - this.x); q.x = this.x + sgn(q.x - this.x) * 1.9; } }); if (this.k >= all) { w.say('kland', this.x, this.y); this.wave(this.x - 1.2, -1); this.wave(this.x + 1.2, 1); this.go('dizzy'); } else w.say('kthump', this.x, this.y); } }
    } else if (S === 'dizzy') { if (t > (two ? 2.9 : 3.5)) this.go('rest'); }
    else if (S === 'lid') { // off comes the lid, rolls to the wall and back: jump twice
      const l = this.lid; if (l.on) { if (this.k) { if (t > this.gap + .4) this.go('rest'); } else if (t > .95 * fast) { l.on = 0; l.d = this.dir; l.x = this.x + l.d * 1.5; l.back = 0; l.met = 0; this.k = 1; w.say('ksweep', l.x, A.y); } }
      else { l.x += l.d * (two ? 7.6 : 6.6) * dt; w.each((q) => { if (Math.abs(q.x - l.x) < .72 && q.y < A.y + .75 && !l.met) { w.hurt(q.x - l.x || l.d); l.met = 1; } }); /* it bumps only once a throw */ if (!l.back && (l.x > A.x1 - .7 || l.x < A.x0 + .7)) { l.back = 1; l.d *= -1; w.say('kthump', l.x, A.y); } if (l.back && (l.x - this.x) * l.d > -1.1) { l.on = 1; this.gap = t; w.say('kready', this.x, this.y + 2.6); } }
    } else if (S === 'tongue') { // a long tongue at the height of your knees
      const T = .8 * fast; if (at(T - .02)) w.say('ktongue', this.x + this.dir * 1.4, this.y + .8); const q = t - T; this.tng = q < 0 ? 0 : q < .2 ? q / .2 : q < .55 ? 1 : Math.max(0, 1 - (q - .55) / .25); if (this.tng > .05) { const a = this.x + this.dir * 1.2, b = a + this.dir * 8.2 * this.tng; w.each((z) => { if (z.y < A.y + .95 && z.x > Math.min(a, b) - .3 && z.x < Math.max(a, b) + .3) w.hurt(this.dir); }); } if (q > .85) { this.tng = 0; if (two && !this.k) { this.k = 1; this.t = 0; this.dir = sgn(p.x - this.x); } else this.go('rest'); }
    } else if (S === 'steam') { // the ground bubbles first, then hot water springs up there
      const all = two ? 2 : 1, n = two ? 3 : 2; if (this.k < all && t > .7 + this.k * 1.75 * fast) { this.k++; w.say('krain', this.x, this.y); for (let i = 0; i < n; i++) this.jets.push({ x: i ? A.x0 + 1.2 + (A.x1 - A.x0 - 2.4) * ((this.k * .29 + i * .382) % 1) : clamp(p.x + (this.k > 1 ? this.dir * 1.6 : 0), A.x0 + .8, A.x1 - .8), t: 0, up: 0 }); } if (this.k >= all && !this.jets.length) { if (!this.gave && w.ps.some((q) => q.hp < 3 && !q.bub) && !w.items.some((q) => q.k === 'heart')) { this.gave = 1; w.items.push({ id: ++w.id, k: 'heart', x: this.x, y: this.y + 2.6, vx: this.x > (A.x0 + A.x1) / 2 ? -4 : 4, vy: 8, t: 0 }); } this.go('rest'); }
    } else if (S === 'down') { if (t > 1.7) this.go('cry'); } else if (S === 'cry') { if (at(1.6)) w.say('kbloom', this.x, this.y); if (t > 2.8) this.go('glad'); } else if (S === 'glad') { if (!this.gate && t > .5) { this.gate = 1; w.say('kgate', w.L.goal, A.y); } }
    for (const j of this.jets) { j.t += dt; if (j.t > 1.25 && !j.up) { j.up = 1; w.say('kjet', j.x, A.y); } if (j.up && j.t < 1.9) w.each((q) => { if (Math.abs(q.x - j.x) < .56 && q.y < A.y + 3.6) { w.hurt(q.x - j.x); } }); } this.jets = this.jets.filter((j) => j.t < 2.1);
    for (const q of this.waves) { q.t += dt; if (q.t < 0) continue; q.x += q.s * q.v * dt; w.each((z) => { if (Math.abs(z.x - q.x) < .5 && z.y < A.y + .62) w.hurt(q.s); }); } this.waves = this.waves.filter((q) => q.x > A.x0 + .2 && q.x < A.x1 - .2);
    if (this.fights && S !== 'wake') w.each(() => this.body(dt));
  }
  /** Under a hop one may run through; otherwise as with any boss. */
  body(dt) { if (this.air) { const p = this.w.p; if (Math.abs(p.x - this.x) < KING.w && p.y > this.y - .4 && p.y < this.y + KING.h) this.w.hurt(p.x - this.x); return; } super.body(dt); }
}
