// 장갑 설인 꽁꽁이: it knitted mittens for everybody and nobody came. It throws snow, slides on its belly, lets mittens rain and rolls a ball of yarn.
import { Boss, KING } from './boss.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sgn = (v) => Math.sign(v) || 1, ORDER = { 1: ['snow', 'slide', 'ball', 'mitts'], 2: ['slide', 'mitts', 'ball', 'snow'] };
export const LOW = 1.45; // how high it is while it lies on its belly
export class Yeti extends Boss {
  constructor(w, A) { super(w, A); this.max -= 6; this.hp = this.max; this.hands = []; this.mitts = []; this.ball = null; }
  calm() { this.hands = []; super.calm(); this.hands = []; this.mitts = []; this.ball = null; this.run = 0; this.w.snow.length = 0; }
  clear() { super.clear(); this.mitts = []; this.ball = null; this.run = 0; this.w.snow.length = 0; }
  next() { this.go(ORDER[this.ph][this.n++ % 4]); }
  /** What the player is told while this goes on. */
  get hint() { return this.ball && !this.ball.back ? '털실 뭉치를 공격해서 돌려보내요!' : ''; }
  near2(x, y, r) { const b = this.ball; return b && !b.back && b.t > 0 && Math.hypot(x - b.x, y - b.y) < r; }
  touch(x, y, r = .2) { if (!this.fights || this.st === 'sleep' || this.st === 'wake') return false; return this.near2(x, y, .95 + r) || (Math.abs(x - this.x) < KING.w + r && y > this.y - .2 && y < this.y + (this.run ? LOW : KING.h) + r); }
  near(x, rx, y0, y1, n) { const b = this.ball; if (b && this.near2(clamp(b.x, x - rx, x + rx), clamp(b.y, y0, y1), .9)) return this.bat(); super.near(x, rx, y0, y1, n); }
  /** The ball of yarn flies back where it came from. */
  bat() { const b = this.ball, s = sgn(this.x - b.x); b.back = 1; b.vx = s * 12; b.vy = 5; this.w.stop = .06; this.w.say('kbat', b.x, b.y); }
  hit(n, x, y) { if (this.near2(x, y, 1.6) && Math.abs(x - this.ball.x) < Math.abs(x - this.x)) { this.bat(); return true; } return super.hit(n, x, y); }
  step(dt) {
    if (this.chat) return; // it is talking
    const w = this.w, p = this.prey(), A = this.A, two = this.ph === 2, fast = two ? .8 : 1; this.t += dt; const t = this.t, at = (s) => t - dt < s && t >= s; this.inv = Math.max(0, this.inv - dt);
    if (this.st === 'sleep') { if (w.ps.some((q) => w.up(q) && q.gnd && q.x > A.x0 + 1.5)) { this.on = 1; this.go('wake'); for (const q of w.ps) if (w.up(q) && q.x < A.x0 + .5) w.wrap(q, 0); } return; }
    if (this.fights) { w.each((q) => { q.x = clamp(q.x, A.x0 + .5, A.x1 - .5); }); if (!p.lost && !['slide', 'ball', 'dizzy'].includes(this.st)) this.dir = sgn(p.x - this.x); } const S = this.st;
    if (S === 'wake') { if (t > 2.5) { this.go('rest'); if (!this.met) { this.met = 1; w.say('kmeet', this.x, this.y); } } } else if (S === 'rest') { if (t > (two ? 1 : 1.4) && !p.lost) this.next(); } else if (S === 'rage') { if (at(.7)) w.say('kroar', this.x, this.y); if (t > 1.9) this.go('slide'); }
    else if (S === 'snow') { // big snowballs, one after the other; a shadow shows where each comes down
      const all = two ? 4 : 3, gap = .95 * fast, T = 1.05, g = 15; if (this.k < all && t > .85 + this.k * gap) { this.k++; const x0 = this.x + this.dir * .9, y0 = this.y + 2.5, tx = clamp(p.x + p.vx * .25, A.x0 + .7, A.x1 - .7); w.snow.push({ x: x0, y: y0, vx: (tx - x0) / T, vy: (A.y + .3 - y0) / T + g * T / 2, t: 0, tx, big: 1 }); w.say('ktoss', x0, y0); this.flung = t; } if (this.k >= all && t > .85 + all * gap + .9) this.go('rest');
    } else if (S === 'slide') { // down on its belly, a wriggle, and off along the ground to the far wall: jump over. There it bumps its head
      const T = .95 * fast; if (!this.k) { if (t < .1) this.dir = this.x > (A.x0 + A.x1) / 2 ? -1 : 1; if (at(.12)) w.say('kready', this.x, this.y); if (t > T) { this.k = 1; this.run = 1; w.say('kslide', this.x, this.y); } }
      else { this.x += this.dir * (two ? 10 : 8.6) * dt; if (this.dir > 0 ? this.x > A.x1 - 2.6 : this.x < A.x0 + 2.6) { this.x = this.dir > 0 ? A.x1 - 2.6 : A.x0 + 2.6; if (two && this.k < 2) { this.k = 2; this.dir *= -1; w.say('kthump', this.x, this.y); } else { this.run = 0; w.say('kland', this.x, this.y); this.go('dizzy'); } } }
    } else if (S === 'dizzy') { if (t > (two ? 3 : 3.6)) this.go('rest'); }
    else if (S === 'mitts') { // it throws its arms up and mittens come down, swinging as leaves do
      const n = two ? 7 : 5, d = .5 * fast; if (this.k < n && t > .8 + this.k * d) { const i = this.k++; this.mitts.push({ x0: i % 3 === 0 ? clamp(p.x, A.x0 + 1, A.x1 - 1) : A.x0 + 1.2 + (A.x1 - A.x0 - 2.4) * ((this.n * .37 + i * .618) % 1), x: 0, y: A.y + 8.2, t: 0, i }); w.say('krain', this.x, this.y); }
      if (this.k >= n && !this.mitts.length) { if (!this.gave && w.ps.some((q) => q.hp < 3 && !q.bub) && !w.items.some((q) => q.k === 'heart')) { this.gave = 1; w.items.push({ id: ++w.id, k: 'heart', x: this.x, y: this.y + 2.6, vx: this.x > (A.x0 + A.x1) / 2 ? -4 : 4, vy: 8, t: 0 }); } this.go('rest'); }
    } else if (S === 'ball') { // a ball of yarn hops to the wall and back; struck, it flies at its owner
      if (!this.k && t > .95 * fast) { this.k = 1; this.dir = sgn(p.x - this.x); this.ball = { x: this.x + this.dir * 1.7, y: A.y + 1.6, vx: this.dir * (two ? 5.8 : 4.8), vy: 3, t: 0, back: 0, wall: 0 }; w.say('kroll', this.ball.x, this.ball.y); } if (this.k && !this.ball && t > this.gap + .5) this.go('rest');
    } else if (S === 'down') { if (t > 1.7) this.go('cry'); } else if (S === 'cry') { if (at(1.6)) w.say('kbloom', this.x, this.y); if (t > 2.8) this.go('glad'); } else if (S === 'glad') { if (!this.gate && t > .5) { this.gate = 1; w.say('kgate', w.L.goal, A.y); } }
    const b = this.ball; if (b) {
      b.t += dt; b.vy -= 24 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < A.y + .75) { b.y = A.y + .75; b.vy = b.back ? 5 : 10; w.say('kbounce', b.x, A.y); } if (b.x < A.x0 + .8 || b.x > A.x1 - .8) { b.x = clamp(b.x, A.x0 + .8, A.x1 - .8); b.vx *= -1; b.wall++; }
      if (b.back) { if (Math.abs(b.x - this.x) < 1.5) { this.ball = null; this.inv = 0; const n = Math.min(this.hp - .01, 5); w.say('kland', this.x, this.y); if (super.hit(n, b.x, b.y) && this.st === 'ball') this.go('dizzy'); } }
      else { w.each((q) => { if (Math.abs(q.x - b.x) < .95 && q.y < b.y + .6 && q.y + 1.25 > b.y - .6) w.hurt(q.x - b.x || b.vx); }); if (b.wall && Math.abs(b.x - this.x) < 1.6) { this.ball = null; this.gap = t; w.say('kready', this.x, this.y + 1); } }
    }
    for (const m of this.mitts) { m.t += dt; if (m.land) { m.land += dt; continue; } m.y -= (m.t < .5 ? 5 : two ? 3.8 : 3.2) * dt; m.x = clamp(m.x0 + Math.sin(m.t * 2.6 + m.i) * .8, A.x0 + .5, A.x1 - .5); w.each((q) => { if (Math.abs(q.x - m.x) < .62 && m.y < q.y + 1.2 && m.y > q.y - .3) { w.hurt(q.x - m.x); m.land ||= .001; } }); if (m.y < A.y + .05) { m.y = A.y; m.land = .001; w.say('kpat', m.x, A.y); } } this.mitts = this.mitts.filter((m) => !(m.land > .9));
    if (this.fights && S !== 'wake') w.each(() => this.body(dt));
  }
  /** On its belly it is low: over it, or a hop off its back. */
  body(dt) {
    if (!this.run) return super.body(dt); const w = this.w, p = w.p, dx = p.x - this.x, dy = p.y - this.y; if (Math.abs(dx) > KING.w + .15 || dy > LOW) return; if (p.vy < 0 && dy > LOW - .75) { p.vy = 13; p.pound = 0; p.air = 2; w.say('stomp', p.x, p.y); return; } w.hurt(dx || -this.dir);
  }
}
