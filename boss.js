// 바위 대장 쿵쿵이: what it does, when it can be struck, and how it is cheered up. No drawing in here.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sgn = (v) => Math.sign(v) || 1, ease = (u) => u * u * (3 - 2 * u);
export const KING = { hp: 88, two: 34, w: 1.5, h: 2.75, hand: .72 };
const ORDER = { 1: ['fist', 'leap', 'sweep', 'rain'], 2: ['leap', 'fist', 'rain', 'sweep'] };
/** Every deed is announced first, can be dodged with a plain jump or a few steps, and ends in a moment to strike back. */
export class Boss {
  constructor(w, A) { this.w = w; this.A = A; this.max = KING.hp + 8 * ((w.L.world || 4) - 4) + KING.two * (w.ps.length - 1); /* each island's is a little stronger */ this.hp = this.max; this.ph = 1; this.home = A.x1 - 3.3; this.hands = [-1, 1].map((s) => ({ s, x: 0, y: 0, vx: 0, st: 'home', t: 0 })); this.waves = []; this.rocks = []; this.minions = w.foes.filter((e) => e.minion); this.calm(); this.st = 'sleep'; }
  /** How fast it lives: quicker when half is gone, and quicker still at the very end. */
  get fury() { const e = ((this.w.L.world || 3) - 3) * .03; return (this.ph < 2 ? 1.02 : this.hp > this.max * .22 ? 1.08 : 1.18) + e; }
  get dizzy() { return this.st === 'dizzy'; }
  get fights() { return this.on && !['down', 'cry', 'glad'].includes(this.st); }
  /** Back to its place; what it has lost stays lost. */
  calm() { this.on = 0; this.st = 'sleep'; this.t = 0; this.x = this.home; this.y = this.A.y; this.vy = 0; this.dir = -1; this.inv = 0; this.n = 0; this.gate = 0; this.waves.length = this.rocks.length = 0; this.hp = this.hp > 0 ? Math.min(this.hp, this.ph === 2 ? this.max / 2 : this.max) : this.ph === 2 ? this.max / 2 : this.max; for (const h of this.hands) { h.st = 'home'; h.x = this.x + h.s * 1.95; h.y = this.y; } for (const e of this.minions) e.st = 'gone'; }
  go(st) { this.st = st; this.t = 0; this.k = 0; this.h0 = this.side = null; this.gap = 0; this.gave = 0; this.w.say('k' + st, this.x, this.y); }
  /** It turns to another friend with every deed. */
  prey() { const w = this.w, n = w.ps.length; for (let i = 0; i < n; i++) { const p = w.ps[(this.n + i) % n]; if (w.up(p)) return p; } return w.ps[0]; }
  next() { this.go(ORDER[this.ph][this.n++ % 4]); }
  /** Is this point on the body, or on a hand that rests on the ground? */
  touch(x, y, r = .2) { return this.fights && this.st !== 'sleep' && this.st !== 'wake' && ((Math.abs(x - this.x) < KING.w + r && y > this.y - .2 && y < this.y + KING.h + r) || this.hands.some((h) => h.st === 'rest' && Math.abs(x - h.x) < KING.hand + r && y < h.y + .95 + r && y > h.y - .2)); }
  near(x, rx, y0, y1, n) { if (this.touch(clamp(this.x, x - rx, x + rx), clamp(this.y + 1, y0, y1), 0) || this.hands.some((h) => h.st === 'rest' && Math.abs(h.x - x) < rx + .5 && y0 < h.y + .9 && y1 > h.y)) this.hit(n, clamp(this.x, x - rx, x + rx), clamp(this.y + 1.4, y0, y1)); }
  hit(n, x, y) {
    if (!this.fights || this.inv || ['sleep', 'wake', 'rage'].includes(this.st)) return false; const w = this.w; n *= this.dizzy ? 2 : n < 2 ? .5 : .8; /* from afar it hardly notices; when it reels, everything counts */ const near = this.hp > this.max * .22; this.hp = Math.max(0, this.hp - n); this.inv = this.dizzy ? .22 : .32; w.stop = .05; w.say('khit', x, y, { n, big: this.dizzy }); if (near && this.ph === 2 && this.hp && this.hp <= this.max * .22) w.say('kfury', this.x, this.y + 3);
    if (!this.hp) { this.fall(); return true; } if (this.ph === 1 && this.hp <= this.max / 2) { this.ph = 2; this.n = 0; this.y = this.A.y; this.clear(); this.go('rage'); w.items.push({ id: ++w.id, k: 'heart', x: this.x, y: this.y + 2.6, vx: this.x > (this.A.x0 + this.A.x1) / 2 ? -4 : 4, vy: 8, t: 0 }); } return true;
  }
  clear() { this.waves.length = this.rocks.length = 0; for (const h of this.hands) h.st = 'back'; }
  fall() { this.clear(); this.y = this.A.y; this.go('down'); this.w.stop = .22; for (const e of this.minions) if (e.st !== 'gone' && e.st !== 'fly') { e.st = 'happy'; e.t = 0; } }
  wave(x, s) { this.waves.push({ x, s, v: this.ph === 2 ? 6.6 : 5.6, t: -.3 }); } // it gathers before it goes
  slam(h) { const w = this.w; h.y = this.A.y; h.st = 'rest'; h.t = 0; w.say('kslam', h.x, h.y); w.each((p) => { if (Math.abs(p.x - h.x) < .95 && p.y < this.A.y + 1.1) w.hurt(p.x - h.x); }); }
  step(dt) {
    if (this.chat) return; // it is talking
    const w = this.w, p = this.prey(), A = this.A, fast = this.ph === 2 ? .72 : 1; this.t += dt; const t = this.t, was = t - dt, at = (s) => was < s && t >= s; this.inv = Math.max(0, this.inv - dt);
    if (this.st === 'sleep') { if (w.ps.some((q) => w.up(q) && q.gnd && q.x > A.x0 + 1.5)) { this.on = 1; this.go('wake'); for (const q of w.ps) if (w.up(q) && q.x < A.x0 + .5) w.wrap(q, 0); } return; }
    if (this.fights) { w.each((q) => { q.x = clamp(q.x, A.x0 + .5, A.x1 - .5); }); if (!p.lost) this.dir = this.st === 'dizzy' ? this.dir : sgn(p.x - this.x); }
    const S = this.st;
    if (S === 'wake') { if (t > 2.5) { this.go('rest'); if (!this.met) { this.met = 1; w.say('kmeet', this.x, this.y); } } }
    else if (S === 'rest') { if (t > (this.ph === 2 ? .75 : 1.15) && !p.lost) this.next(); }
    else if (S === 'rage') { if (at(.7)) w.say('kroar', this.x, this.y); if (t > 1.9) this.go('hop'); }
    else if (S === 'fist') { // a hand looks for you from above, stops, and comes down
      const all = this.ph === 2 ? 3 : 2, h = this.hands[this.k % 2 ? (this.h0 ? 0 : 1) : (this.h0 ??= p.x < this.x ? 0 : 1)]; if (h.st === 'home' && this.k < all) { h.st = 'seek'; h.t = 0; } if (this.k >= all && this.hands.every((q) => q.st === 'home')) { this.h0 = null; this.go('rest'); }
    } else if (S === 'sweep') { // a hand runs along the ground: jump
      const all = this.ph === 2 ? 2 : 1, h = this.hands[(this.side ??= this.x > (A.x0 + A.x1) / 2 ? -1 : 1) < 0 ? this.k % 2 : 1 - this.k % 2]; if (h.st === 'home' && this.k < all && (!this.k || this.gap > 1.15)) { h.st = 'aside'; h.t = 0; h.dir = -this.side; this.k++; this.gap = 0; } this.gap += dt; if (this.k >= all && this.hands.every((q) => q.st === 'home')) { this.side = null; this.go('rest'); }
    } else if (S === 'leap') { // up out of sight, a shadow, and down with a wave to both sides; it makes itself dizzy
      if (t < .7 * fast) { this.y = A.y; } else if (!this.k) { this.k = 1; this.vy = 27; w.say('kjump', this.x, this.y); } if (this.k === 1) { this.y += this.vy * dt; if (this.y > A.y + 10) { this.k = 2; this.ht = 0; this.vy = 0; } } else if (this.k === 2) { this.ht += dt; if (this.ht < .85) this.x += (clamp(p.x, A.x0 + 3.2, A.x1 - 3.2) - this.x) * Math.min(1, 7 * dt); if (this.ht > (this.ph === 2 ? 1.45 : 1.6)) this.k = 3; } else if (this.k === 3) { this.vy = -31; this.y += this.vy * dt; if (this.y <= A.y) { this.y = A.y; w.say('kland', this.x, this.y); this.wave(this.x - 1.2, -1); this.wave(this.x + 1.2, 1); w.each((q) => { if (Math.abs(q.x - this.x) < 1.75 && q.y < A.y + 2.4) { w.hurt(q.x - this.x); q.x = this.x + sgn(q.x - this.x) * 1.9; } }); this.go('dizzy'); } }
    } else if (S === 'dizzy') { if (t > (this.ph === 2 ? 2.7 : 3.3)) this.go('hop'); }
    else if (S === 'hop') { // over your head to the far side, so nobody is ever shut in a corner; this one does no harm
      if (!this.k) { this.k = 1; this.fx = this.x; this.tx = p.x < (A.x0 + A.x1) / 2 ? A.x1 - 3.3 : A.x0 + 3.3; if (Math.abs(this.tx - this.x) < 1.2) { this.go('rest'); return; } } const u = clamp((t - .25) / .85, 0, 1); this.x = this.fx + (this.tx - this.fx) * ease(u); this.y = A.y + Math.sin(u * Math.PI) * 4.6; if (u >= 1) { this.y = A.y; w.say('kthump', this.x, this.y); this.go('rest'); } }
    else if (S === 'rain') { // it drums, and stones fall where a shadow shows; some of them are little ones
      const n = this.ph === 2 ? 8 : 6, d = .32 * fast + .04; if (t > .9 && this.k < n && t > .9 + this.k * d) { const i = this.k++, L = A.x1 - A.x0 - 2.4; this.rocks.push({ x: i % 3 === 0 ? clamp(p.x, A.x0 + 1, A.x1 - 1) : A.x0 + 1.2 + L * ((this.n * .37 + i * .618) % 1), y: A.y + 9.5, t: 0, pet: i % 3 === 1, i }); } if (this.k >= n && !this.rocks.length && t > .9 + n * d + .3) this.go('rest');
    } else if (S === 'down') { if (t > 1.7) this.go('cry'); } else if (S === 'cry') { if (at(1.6)) w.say('kbloom', this.x, this.y); if (t > 2.6) this.go('glad'); } else if (S === 'glad') { this.x += (clamp((A.x0 + A.x1) / 2 - .6, this.x - 3 * dt, this.x + 3 * dt) - this.x); if (!this.gate && t > .5) { this.gate = 1; w.say('kgate', w.L.goal, A.y); } }
    for (const h of this.hands) this.hand(h, dt, fast);
    for (const q of this.waves) { q.t += dt; if (q.t < 0) continue; q.x += q.s * q.v * dt; w.each((p) => { if (Math.abs(p.x - q.x) < .5 && p.y < A.y + .62) w.hurt(q.s); }); } this.waves = this.waves.filter((q) => q.x > A.x0 + .2 && q.x < A.x1 - .2);
    for (const r of this.rocks) { r.t += dt; if (r.t > .85) r.y -= 15 * dt; w.each((p) => { if (Math.abs(p.x - r.x) < .72 && r.y < p.y + 1.2 && r.y > p.y - .2) w.hurt(p.x - r.x); }); if (r.y <= A.y) { r.done = 1; const e = r.pet && this.minions.find((q) => q.st === 'gone' || (q.st === 'happy' && q.t > 1.5)); w.say('krock', r.x, A.y, { pet: !!e }); if (e) Object.assign(e, { x: r.x, y: A.y, x0: r.x, y0: A.y, st: 'walk', t: 0, vx: 0, vy: 0, inv: .3, seen: 0, dir: sgn(p.x - r.x) }); else if (w.ps.some((q) => q.hp < 3 && !q.bub) && !this.gave && !w.items.some((q) => q.k === 'heart')) w.items.push({ id: ++w.id, k: 'heart', x: r.x, y: A.y + .4, vx: 0, vy: 7, t: 0 }), (this.gave = 1); } } this.rocks = this.rocks.filter((r) => !r.done);
    if (this.fights && S !== 'wake') w.each(() => this.body(dt)); for (const e of this.minions) if (e.st !== 'gone') { if (e.st !== 'fly') e.x = clamp(e.x, A.x0 + .6, A.x1 - .6); else if (Math.abs(e.x - this.x) < KING.w + .35 && e.y < this.y + KING.h && e.y > this.y - .5 && this.fights && !e.k1) { e.k1 = 1; this.inv = 0; this.hit(3, e.x, e.y + .4); e.vx *= -.5; e.vy = 7; } if (e.st !== 'fly') e.k1 = 0; if (e.st === 'happy' && e.t > 2.5 && this.fights) { e.st = 'gone'; w.say('gone', e.x, e.y + .4); } }
  }
  hand(h, dt, fast) {
    const w = this.w, p = this.prey(), A = this.A; h.t += dt; const hx = this.x + h.s * 1.95, hy = this.y + (['dizzy', 'down', 'sleep'].includes(this.st) ? 0 : .62), to = (x, y, k) => { h.x += (x - h.x) * Math.min(1, k * dt); h.y += (y - h.y) * Math.min(1, k * dt); };
    if (h.st === 'home') { h.x = hx; h.y = hy; if (this.st === 'dizzy') h.y = this.A.y; } else if (h.st === 'back') { to(hx, hy, 9); if (Math.hypot(h.x - hx, h.y - hy) < .15) h.st = 'home'; }
    else if (h.st === 'seek') { const T = .95 * fast; if (h.t < T) to(clamp(p.x, A.x0 + .8, A.x1 - .8), A.y + 4.1, 8); else if (h.t < T + .5) h.y += .9 * dt; else { h.y -= 27 * dt; if (h.y <= A.y) { this.slam(h); this.k++; } } }
    else if (h.st === 'rest') { if (h.t > (this.st === 'fist' ? 1.05 * fast : .5)) h.st = 'back'; }
    else if (h.st === 'aside') { const x = h.dir > 0 ? A.x0 + .8 : A.x1 - .8; if (h.t < .55) to(x, A.y + (h.t < .4 ? 2.2 : 0), 12); else if (h.t < .95 * fast + .1) { h.x = x + Math.sin(h.t * 60) * .06; h.y = A.y; if (!h.said) { h.said = 1; w.say('kready', h.x, h.y); } } else { h.st = 'run'; h.said = 0; w.say('ksweep', h.x, h.y); } }
    else if (h.st === 'run') { h.y = A.y; h.x += h.dir * 8.2 * dt; w.each((p) => { if (Math.abs(p.x - h.x) < .82 && p.y < A.y + .85) w.hurt(p.x - h.x || h.dir); }); if (h.dir > 0 ? h.x > A.x1 - .7 : h.x < A.x0 + .7) h.st = 'back'; }
  }
  body(dt) { // its head may be jumped on, its sides may not be touched
    const w = this.w, p = w.p, dx = p.x - this.x, dy = p.y - this.y; if (Math.abs(dx) > KING.w + .3 || dy > KING.h || dy < -1.3) return;
    if (p.slide) return; if (p.vy < 0 && dy > KING.h - 1.1 && this.st !== 'leap' && this.st !== 'hop') { const n = p.pound ? 3 : 2; p.pound = 0; p.dig = 0; p.vy = 14; p.wet = 0; p.flap = 1; p.vx = sgn(dx) * 3; p.float = w.K.float; p.air = 2; w.say('stomp', p.x, p.y); this.hit(n, p.x, p.y); return; }
    if ((this.st === 'leap' && this.k) || this.st === 'hop') return; const s = sgn(dx || -this.dir); if (p.sun) this.hit(2, p.x + dx * -.3, p.y + 1); else if (!this.dizzy) w.hurt(s); const e = this.x + s * (KING.w + .32); p.x += clamp(e - p.x, -9 * dt, 9 * dt); if (p.vx * s < 0) p.vx = 0; p.x = clamp(p.x, this.A.x0 + .5, this.A.x1 - .5);
  }
}
