// Rules of the cloud game: where one may stand, how it moves, who is met, what a blow does. No drawing in here.
import { Boss } from './boss.js'; import { Toad } from './boss2.js'; import { Yeti } from './boss3.js'; import { Hippo } from './boss4.js'; import { Moon } from './boss5.js'; import { POW, ready, cast, volley, feats } from './feats.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sgn = (v) => Math.sign(v) || 1;
const NONE = {}, APART = 15.5, ROOM = 1.35; // how far two friends may be from each other
export const DT = 1 / 120, G = 33, COLORS = ['#f0563a', '#f7a531', '#ffd23f', '#3fc27a', '#3f86ea', '#a06be8'], HEARTS = 3, SOAK = 1.8; // seconds in the spring for a heart
/** What each friend is like. push: how far a bump throws it. */
export const KIND = { cloud: { run: 6.4, jump: 13.2, float: 1.25, push: 1, acc: 1 }, capy: { run: 5.7, jump: 13.3, float: 0, push: .3, acc: .8 }, seal: { run: 6, jump: 13.2, float: 0, push: 1.1, acc: .9 }, duck: { run: 6.2, jump: 13, float: 0, push: 1, acc: 1, flap: 1 } };
/** Held: l r jump down. Pressed just now: jp (jump), xp (attack), cp (own gift), dp (down). */
export const keys = () => ({ l: 0, r: 0, jump: 0, down: 0, x: 0, c: 0, jp: 0, xp: 0, cp: 0, dp: 0 });
export const PRESSED = { jump: 'jp', x: 'xp', c: 'cp', down: 'dp' };
/** Islands: kind, left end, height of the top. Widths belong to the art. */
export const WIDTH = { isleS: 5, isleM: 9, isleL: 14 };
const BOX = .46, TALL = 1.4; // half a bundle, height of a friend
export function level() {
  const I = [['isleL', 0, 0], ['isleM', 17, 0], ['isleS', 28.6, 1.3], ['isleL', 36.4, .3], ['isleS', 56.6, 1.6], ['isleS', 64, 3], ['isleM', 72, 1], ['isleL', 84.2, 0], ['isleM', 100.7, 1.4], ['isleS', 112.6, 2.8], ['isleL', 121, .6], ['isleL', 138.6, .6]].map(([k, x, y]) => ({ k, x, y, w: WIDTH[k] }));
  const C = [[53.2, 1.2], [44.5, 3.1], [62.2, 5.4]].map(([x, y]) => ({ x, y, w: 2.6, sq: 0, sv: 0 })), D = [];
  const arc = (x0, x1, y, h, n) => { for (let i = 0; i < n; i++) { const u = i / (n - 1); D.push({ x: x0 + (x1 - x0) * u, y: y + Math.sin(u * Math.PI) * h, c: D.length % 6 }); } };
  arc(5, 7, 1, 0, 3); arc(13.2, 17.6, 1.4, 1.5, 6); arc(24, 25.6, 1, 0, 3); arc(26, 29.4, 1.8, 1.4, 5); arc(34, 37, 2, 1.1, 4); arc(43.3, 45.7, 4.2, .5, 4); arc(50.3, 53.2, 1.6, 1.4, 4); arc(53.6, 57.4, 3.6, 1.4, 5); arc(61.6, 65, 6.6, .8, 5); arc(69.2, 72.6, 4.2, .6, 4); arc(80.8, 84.8, 2, 1.2, 5); arc(98, 101.6, 2.2, 1.2, 5); arc(109.8, 113, 3.4, 1.1, 4); arc(117.6, 121.6, 3.4, 1.2, 5);
  const B = [[8.4, 2.55, 'drop'], [9.4, 2.55, 'heart'], [22.6, 2.55, 'drop'], [31.1, 3.85, 'drop'], [38.8, 2.85, 'drop'], [39.8, 2.85, 'sun'], [40.8, 2.85, 'drop'], [67.4, 5.55, 'heart'], [77.4, 3.55, 'drop'], [91, .46, 'drop'], [91, 1.38, 'drop'], [104.6, 3.95, 'sun'], [105.6, 3.95, 'drop'], [125, 3.15, 'heart'], [126, 3.15, 'drop']].map(([x, y, k], i) => ({ x, y, k, i, open: 0 }));
  const F = [[11.8, 0, 1, 'stone'], [21, 0, 1.6, 'stone'], [42.4, .3, 1.6, 'stone'], [47.4, .3, 1, 'bur'], [59.9, 1.6, .7, 'stone'], [75.6, 1, 1.2, 'hop'], [87.4, 0, 1.1, 'stone'], [93.6, 0, .8, 'bur'], [95.4, 0, .7, 'stone'], [103.6, 1.4, 1, 'hop'], [107.4, 1.4, 1, 'bur'], [115.6, 2.8, .7, 'stone'], [125.4, .6, 1, 'bur'], [128, .6, .8, 'stone'], [130.2, .6, .8, 'hop'], ...Array(4).fill([145, .6, 1.4, 'stone', 1])].map(([x, y, r, k, minion]) => ({ x, y, r, k, minion }));
  return { isles: I, puffs: C, drops: D, boxes: B, foes: F, checks: [[37.6, .3], [73.4, 1], [102.2, 1.4], [133.4, .6]].map(([x, y]) => ({ x, y, on: 0 })), start: 4, goal: 150.2, gy: .6, end: 152.6, arena: { x0: 138.6, x1: 152.6, y: .6 } };
}
/** How high the ground is at x. A bridge of wool hangs between its ends and gives where one stands. */
export const top = (i, x) => { if (!i.sag) return i.y; if (i.slide) { const u = clamp((x - i.x) / i.w, 0, 1), v = Math.min(1, u / .86), q = Math.max(0, (u - .86) / .14); return i.y0 + (i.y1 - i.y0) * v * v * (3 - 2 * v) + q * q * 1.3; } const u = clamp((x - i.x - .75) / (i.w - 1.5), 0, 1), q = clamp(i.q ?? .5, .08, .92), v = u < q ? u / q : (1 - u) / (1 - q); return i.y0 + (i.y1 - i.y0) * u - i.sag * 4 * u * (1 - u) - (i.d || 0) * Math.sin(v * Math.PI / 2) * Math.min(1, 6 * u * (1 - u)); };
export class World {
  /** kind: one friend, or a list of friends who go together. */
  constructor(L, kind = 'cloud') {
    this.L = L; this.spas = []; this.snow = []; this.shots = []; this.waves = []; this.items = []; this.ev = []; this.t = 0; this.stop = 0; this.got = new Uint8Array(L.drops.length); this.n = 0; this.beat = 0; this.combo = 0; this.ct = 0; this.won = 0; this.id = 0; this.back = { x: L.start, y: 0 };
    this.ps = [kind].flat().map((kind, i) => ({ kind, bub: 0, out: 0, tg: null, hp: HEARTS, sun: 0, spa: 0, soak: 0, hat: 0, whoosh: 0, pow: 0, twirl: 0, tw: 0, slide: 0, scared: 0, splash: 0, flap: 1, x: L.start, y: 0, vx: 0, vy: 0, dir: 1, gnd: 1, coy: 0, buf: 0, bx: 0, bc: 0, bd: 0, float: 0, air: 0, rain: 0, bolt: 0, rcd: 0, tcd: 0, thr: 0, act: 0, pound: 0, hurt: 0, inv: 0, safe: L.start, sy: 0, still: 0, lost: 0 })); this.ps.forEach((p, i) => { p.x -= i * 1.2; p.safe = p.x; }); this.use(this.ps[0]);
    this.foes = L.foes.map((f, i) => ({ ...f, x0: f.x, y0: f.y, i, dir: -1, t: i, st: f.minion ? 'gone' : 'walk', vy: 0, vx: 0, inv: 0 })); this.boss = L.arena ? new ({ toad: Toad, yeti: Yeti, hippo: Hippo, moon: Moon }[L.bossKind] || Boss)(this, L.arena) : null; this.game = L.game ? L.game(this) : null; L.jets ||= []; L.rides ||= []; L.falls ||= []; L.gates ||= []; L.gems ||= []; ready(L); for (const g of L.gates) { g.open = 0; g.n = 0; for (const q of g.seeds) q.got = 0; } for (const q of L.gems) q.got = 0; for (const i of L.isles) if (i.path) { Object.assign(i, { s: 0, sail: 0, wait: 0, lone: 0 }); let d = 0; i.at = i.path.map(([x, y], n) => (d += n ? Math.hypot(x - i.path[n - 1][0], y - i.path[n - 1][1]) : 0)); [i.x, i.y] = i.path[0]; } this.G = G * (L.light || 1); this.tide = 0; for (const r of L.rides) Object.assign(r, { st: 'wait', t: 0, X: r.x, Y: r.y });
  }
  /** All rules below speak of one friend, p. This says whose turn it is. */
  use(p) { this.p = p; this.kind = p.kind; this.K = KIND[p.kind]; this.tg = p.tg; }
  up(p) { return !p.lost && !p.bub; }
  /** Once for every friend who is on its feet. */
  each(f) { const o = this.p; for (const p of this.ps) if (this.up(p)) { this.use(p); f(p); } this.use(o); }
  close(x) { let b = null; for (const p of this.ps) if (this.up(p) && (!b || Math.abs(p.x - x) < Math.abs(b.x - x))) b = p; return b || this.ps[0]; }
  mate(p) { return this.ps.find((q) => q !== p && !q.bub && !(q.lost && q.hp <= 0)); }
  say(k, x, y, o) { this.ev.push({ k, x, y, who: this.p?.kind, on: this.p?.on?.k, ...o }); }
  floor(x, y) { let f = null; for (const i of this.L.isles) if (x > i.x + .1 && x < i.x + i.w - .1) { const h = top(i, x); if (h <= y + .001 && (!f || h > f.y)) f = i.sag ? { ...i, y: h } : i; } return f; }
  gain(n, x, y) { this.n += n; this.say('gain', x, y, { n }); }
  /** A blow: the foe flies off, and whatever it meets on its way flies too. */
  strike(e, dir, up = 9, fast = 6) {
    if (e.st === 'fly' || e.st === 'happy' || e.st === 'gone') return false; e.st = 'fly'; e.t = 0; e.land = 0; if (e.minion && this.boss.fights && dir * (this.boss.x - e.x) > 0) { up = 7; fast = Math.max(fast, 9); } /* the little ones fly at the big one */ e.vx = dir * fast; e.vy = up; e.dir = -dir; if (!e.minion) this.beat++; this.combo = this.ct > 0 ? this.combo + 1 : 1; this.ct = 1.9; this.stop = .055; this.say('hit', e.x, e.y + .5, { n: this.combo }); this.gain(this.combo, e.x, e.y + 1); return true;
  }
  /** A bundle comes undone and gives what is in it. */
  undo(b) {
    if (b.open) return; b.open = 1; this.stop = Math.max(this.stop, .03); this.say('box', b.x, b.y, { i: b.i }); if (b.k === 'drop') this.gain(3, b.x, b.y + .6); else this.items.push({ id: ++this.id, k: b.k, x: b.x, y: b.y, vx: 1.6, vy: 7.5, t: 0 });
  }
  around(x, y, rx, y0, y1, up, fast) { let n = 0; for (const e of this.foes) if (Math.abs(e.x - x) < rx && e.y - y > y0 && e.y - y < y1 && this.strike(e, sgn(e.x - x), up, fast)) n++; for (const b of this.L.boxes) if (!b.open && Math.abs(b.x - x) < rx - .2 && b.y - y > y0 && b.y - y < y1 + .4) { this.undo(b); n++; } this.boss?.near(x, rx, y + y0, y + y1, 2); return n; }
  hurt(dx) {
    const p = this.p; if (!p.inv && !p.sun) p.ride = 0; if (p.inv || p.sun || p.slide || p.splash || p.lost || p.bub || this.won) return; if (p.pow) { this.say('unpow', p.x, p.y + 1, { pw: POW[p.pow] }); p.pow = 0; p.twirl = 0; } else if (this.kind === 'capy' && !p.hat) { p.hat = 15; this.shots.push({ id: ++this.id, n: 0, k: 'capy', tg: null, x: p.x, y: p.y + 1.35, vx: -sgn(dx) * 4, vy: 9, t: 0, life: .8, spent: 1 }); this.say('hat', p.x, p.y + 1.4); } else p.hp--; p.soak = 0; p.hurt = .45; p.inv = 1.6; p.pound = 0; p.vx = sgn(dx) * 6 * this.K.push; p.vy = 6.5 * (this.K.push < 1 ? .5 : 1); p.gnd = 0; p.air = 2; this.stop = .06; this.say('hurt', p.x, p.y, { hp: p.hp }); if (p.hp <= 0) this.faint();
  }
  /** Into a bubble: out when all hearts are gone, or just left behind. It drifts to its mate. */
  wrap(p, out) { if (p.bub) return; Object.assign(p, { ride: 0, bub: .001, out, vx: 0, vy: 0, gnd: 0, air: 2, rain: 0, bolt: 0, slide: 0, splash: 0, fill: 0, pound: 0, sun: 0, spa: 0, soak: 0, hurt: 0, inv: 0, wide: 0, scared: 0, still: 0, tg: null }); this.say('wrap', p.x, p.y, { out }); }
  drift(k, dt) {
    const p = this.p, q = this.mate(p); p.bub += dt; if (!q) return; const s = Math.sin(p.bub * 2.4), gx = q.x - q.dir * .5 + ((k.r | 0) - (k.l | 0)) * 1.2 - p.x, gy = q.y + 1.95 + s * .12 - p.y; p.x += clamp(gx * 2.4, -11, 11) * dt; p.y += clamp(gy * 2.4, -9, 9) * dt; if (Math.abs(gx) > .4) p.dir = sgn(gx); p.vy = s; p.gnd = 0;
    const by = Math.hypot(q.x - p.x, 0) < 1 && q.y > p.y - 1.55 && q.y < p.y + 1.2; if (this.up(q) && (this.won || (p.bub > .6 && by) || (!p.out && p.buf && Math.hypot(gx, gy) < 2) || p.bub > 9)) { p.bub = 0; if (p.out) p.hp = 2; p.out = 0; p.vy = 7; p.buf = 0; p.flap = 1; p.inv = 1.5; p.safe = q.safe; p.sy = q.sy; this.say('free', p.x, p.y); }
  }
  /** What only two can do: spring off a friend's head, and never lose each other. */
  pair(dt) {
    for (const p of this.ps) for (const q of this.ps) if (p !== q && this.up(p) && this.up(q) && !p.pound && p.vy < q.vy - 1 && Math.abs(p.x - q.x) < .62 && p.y > q.y + .7 && p.y < q.y + 1.35) { p.vy = p.held ? 16.5 : 7.5; p.air = 2; p.flap = 1; p.float = KIND[p.kind].float; this.say('boost', q.x, q.y + 1.3, { kind: q.kind, high: p.held }); }
    const [a, b] = this.ps; if (this.up(a) && this.up(b) && a.gnd && b.gnd && a.vx * b.vx > -1 && Math.abs(a.y - b.y) < .5 && Math.abs(a.x - b.x) < ROOM) { // side by side, not one inside the other; walking past still works
      const s = a.x === b.x ? 1 : sgn(a.x - b.x), v = (ROOM - Math.abs(a.x - b.x)) * 5 * dt; for (const [p, d] of [[a, s], [b, -s]]) { const x = p.x + d * v, f = this.floor(x, p.y + .05), A = this.boss?.fights && this.boss.A; if (f && Math.abs(f.y - p.y) < .1 && x > f.x + .2 && x < f.x + f.w - .2 && !(A && (x < A.x0 + .5 || x > A.x1 - .5))) p.x = x; }
    }
    if (this.up(a) && this.up(b) && Math.abs(a.x - b.x) > APART) this.wrap(a.x < b.x ? a : b, 0);
  }
  faint() { const p = this.p, q = this.mate(p); if (p.lost || p.bub) return; if (p.hp <= 0 && q) { this.wrap(p, 1); return; }
    p.ride = 0; p.lost = .001; p.lx = p.x; p.ly = p.y; p.sun = 0; p.pound = 0; p.rain = 0; if (p.hp <= 0) { p.safe = this.back.x; p.sy = this.back.y; this.say('faint', p.x, p.y); this.ps.filter((o) => o !== p).forEach((o) => Object.assign(o, { bub: 0, out: 0, hp: 0, lost: .001, lx: o.x, ly: o.y, safe: this.back.x - 1, sy: this.back.y })); } else this.say(this.kind === 'seal' ? 'yarn' : 'lost', p.x, p.y); if (p.hp > 0 && q && this.up(q)) { p.safe = q.safe; p.sy = q.sy; } }
  /** k: what is pressed, or a list with one for each friend. */
  step(k, dt = DT) {
    const L = this.L, ks = [k].flat(); if (!this.won) this.ps.forEach((p, i) => { const k = ks[i]; if (!k) return; if (k.jp) p.buf = .13; if (k.xp) p.bx = .2; if (k.cp) p.bc = .2; if (k.dp && !p.gnd) p.bd = .15; }); if (this.stop > 0) { this.stop -= dt; return; } // the world holds its breath at a blow
    this.t += dt; this.ct = Math.max(0, this.ct - dt); const still = this.ps.every((p) => p.lost); this.ps.forEach((p, i) => { this.use(p); this.walk(ks[i] || NONE, dt); }); this.use(this.ps[0]); if (still) return;
    for (const c of L.puffs) { c.sv += (-c.sq * 170 - c.sv * 9) * dt; c.sq += c.sv * dt; } this.ground(dt); if (this.ps[1]) this.pair(dt);
    this.things(dt); this.finds(); feats(this, dt); this.game?.step(dt); this.boss?.step(dt * (this.boss.fights ? this.boss.fury : 1)); for (const e of this.foes) this.foe(e, dt); this.foes.forEach((e) => { if (e.st === 'fly') { for (const o of this.foes) if (o !== e && Math.abs(o.x - e.x) < 1.05 && Math.abs(o.y - e.y) < 1.05) this.strike(o, sgn(e.vx), 8, 5.5); for (const b of L.boxes) if (!b.open && Math.abs(b.x - e.x) < .85 && Math.abs(b.y - e.y - .45) < .85) this.undo(b); } });
    if (!this.won && !L.game && (!this.boss || this.boss.gate && this.boss.t > 1.2)) this.each((p) => { if (!this.won && Math.abs(p.x - L.goal) < .7 && p.gnd) { this.won = .001; this.say('win', p.x, p.y); } }); if (this.won) this.won += dt;
  }
  /** What moves of the ground itself: tubs that drift on the warm water, and water that springs up now and then. */
  ground(dt) {
    const Z = this.L; if (Z.tide) this.tide = Z.tide * clamp(Math.sin(this.t * .82 - .9) * 1.7, -1, 1); if (Z.rides.length) this.fare(dt); if (Z.falls.length) this.shower(dt);
    for (const i of Z.isles) { if (i.tide) i.y0 = i.base + this.tide; if (i.blink) { const u = (this.t + i.ph) % 4.4; i.warn = u > 2.2 && u < 3 ? 1 : 0; const o = u >= 3; if (o && !i.off) { i.off = 1; i.y = i.y0 = -99; if (Math.abs(this.p.x - i.x) < 12) this.say('blink', i.x + i.w / 2, i.hy); } else if (!o && i.off) { i.off = 0; i.y = i.y0 = i.hy; } } }
    for (const i of this.L.isles) if (i.path) this.sail(i, dt); else if (i.slide) continue; else if (i.sag) { let on = 0; for (const p of this.ps) if (this.up(p) && p.gnd && p.on === i) { on = 1; i.q = (i.q ?? .5) + ((p.x - i.x) / i.w - (i.q ?? .5)) * Math.min(1, 14 * dt); } i.dv = (i.dv || 0) + ((on ? .34 : 0) - (i.d || 0)) * 150 * dt; i.dv *= Math.exp(-7 * dt); i.d = clamp((i.d || 0) + i.dv * dt, -.3, .8); for (const p of this.ps) if (p.gnd && p.on === i) p.y = top(i, p.x); } else if (i.thin) { const o = i.x; if (i.b > i.a) i.x = i.a + (i.b - i.a) * (.5 - .5 * Math.cos(this.t * Math.min(1.1, 3.6 / (i.b - i.a)) + i.ph)); i.dx = i.x - o; let on = 0; for (const p of this.ps) if (this.up(p) && p.gnd && p.on === i) { p.x += i.dx; on = 1; } i.sink = clamp((i.sink || 0) + (on ? 1 : -1.4) * dt * (i.fast || 1), 0, i.deep || .16); i.y = i.y0 - (i.deep ? Math.max(0, i.sink - .7) * 2.4 : i.sink); for (const p of this.ps) if (p.gnd && p.on === i) { if (i.y < -50) { p.gnd = 0; p.on = null; } else p.y = i.y; } }
    for (const j of this.L.jets) { j.t += dt; const u = j.t % 4.4, was = j.on; j.warn = u > 1 && u < 1.9 ? 1 : 0; j.on = u >= 1.9 ? 1 : 0; if (j.on && !was) this.say('jet', j.x, j.y + 4); j.h = clamp((j.h || 0) + (j.on ? 4 : -3) * dt, 0, 1); }
  }
  /** The basket under a balloon: it leaves when everybody is in, and comes back for whoever fell out. */
  sail(i, dt) {
    const all = this.ps.filter((p) => this.up(p)), on = all.filter((p) => p.gnd && p.on === i), end = i.at[i.at.length - 1], ox = i.x;
    if (i.sail === 0) { i.wait = on.length && on.length === all.length ? i.wait + dt : 0; if (i.wait > .35) { i.sail = 1; i.v = 0; i.lone = 0; this.say('sail', i.x + i.w / 2, i.y); } }
    else if (i.sail === 1) { i.v = Math.min(3.5, i.v + 2.5 * dt); i.s = Math.min(end, i.s + Math.min(i.v, .5 + (end - i.s) * 1.6) * dt); i.lone = on.length || all.some((p) => Math.abs(p.x - i.x - i.w / 2) < 4 && p.y > i.y - 1) ? 0 : i.lone + dt; if (i.lone > 2) i.sail = 2; else if (end - i.s < .05) i.sail = 3; }
    else if (i.sail === 2) { i.s = Math.max(0, i.s - 15 * dt); if (!i.s) { i.sail = 0; i.wait = 0; } }
    else if (!on.length && all.length && all.every((p) => p.x < i.path[0][0] + 1)) i.sail = 2;
    let n = 1; while (n < i.at.length - 1 && i.s > i.at[n]) n++; const [a, b] = [i.path[n - 1], i.path[n]], u = clamp((i.s - i.at[n - 1]) / (i.at[n] - i.at[n - 1]), 0, 1); i.x = a[0] + (b[0] - a[0]) * u; i.y = a[1] + (b[1] - a[1]) * u;
    for (const p of on) if (i.sail !== 2) { p.x += i.x - ox; p.y = i.y; if (i.sail === 1) p.x = clamp(p.x, i.x + .3, i.x + i.w - .3); }
  }
  /** Seeds that open a gate, and hidden stars. */
  finds() {
    const L = this.L; if (!L.gates.length && !L.gems.length) return; const near = (q, p) => Math.hypot(q.x - p.x, q.y - p.y - .7) < 1;
    this.each((p) => { for (const g of L.gates) if (!g.foes) for (const q of g.seeds) if (!q.got && near(q, p)) { q.got = 1; g.n++; this.say('seed', q.x, q.y, { n: g.n, all: g.seeds.length }); if (g.n === g.seeds.length) { g.open = 1; this.say('unlock', g.x, g.y); } } for (const q of L.gems) if (!q.got && near(q, p)) { q.got = 1; this.say('gem', q.x, q.y, { n: L.gems.filter((o) => o.got).length, all: L.gems.length }); } });
  }
  /** Umbrellas and falling stars that carry whoever takes hold of them. */
  fare(dt) {
    for (const r of this.L.rides) { r.t += dt; const T = r.T || 2.1; if (r.st === 'wait') { r.X = r.x; r.Y = r.y + Math.sin(this.t * 2 + r.x) * .08; }
      if (r.st === 'wait' || (r.st === 'go' && r.t < .5)) this.each((p) => { if (!p.ride && !p.hurt && !(p.rode > 0) && Math.abs(p.x - r.X) < .8 && r.Y > p.y - .7 && r.Y < p.y + 2.3 && (!p.gnd || r.Y < p.y + 2.2)) { p.ride = r; p.pound = p.slide = 0; if (r.st === 'wait') { r.st = 'go'; r.t = 0; } this.say('grab', r.X, r.Y, { ride: r.k }); } });
      if (r.st === 'go') { const u = clamp((r.t - .12) / T, 0, 1), s = u * u * (3 - 2 * u); r.X = r.x + (r.x1 - r.x) * s; r.Y = r.y + (r.y1 - r.y) * s + (r.k === 'umb' ? Math.sin(r.t * 3) * .12 * (1 - u) : Math.sin(u * Math.PI) * (r.arc || 0)); if (u >= 1 && !this.ps.some((p) => p.ride === r) || r.t > T + .3) { r.st = 'back'; r.t = 0; } }
      else if (r.st === 'back') { const u = clamp(r.t / 1.6, 0, 1); r.a = u; if (u >= 1) { r.st = 'wait'; r.a = 0; r.t = 0; } } }
  }
  /** Stars that come down where a light shows; what is left of one is worth picking up. */
  shower(dt) {
    for (const f of this.L.falls) { const o = f.t; f.t += dt; const u = f.t % 4.2; f.u = u; if (o % 4.2 > u) f.got = 0; if (o % 4.2 < 1.5 && u >= 1.5) { this.say('fallen', f.x, f.y); this.each((p) => { if (Math.abs(p.x - f.x) < .95 && Math.abs(p.y - f.y) < 1.5) this.hurt(p.x - f.x); }); } if (u > 1.75 && u < 3.9 && !f.got) this.each((p) => { if (!f.got && Math.abs(p.x - f.x) < .7 && Math.abs(p.y - f.y) < 1.1) { f.got = 1; this.gain(2, f.x, f.y + .6); this.say('drop', f.x, f.y + .5, { c: 2, n: this.n }); } }); }
  }
  /** One friend: walks, jumps, uses its gifts, lands, gathers. */
  walk(k, dt) {
    const p = this.p, L = this.L, K = this.K, dir = this.won ? 0 : (k.r | 0) - (k.l | 0); p.held = k.jump; if (p.hat && p.spa) p.hat = Math.max(0, p.hat - dt * 4); for (const n of ['whoosh', 'hat', 'hurt', 'inv', 'rcd', 'tcd', 'thr', 'act', 'sun', 'splash']) p[n] = Math.max(0, p[n] - dt); p.coy = p.gnd ? .1 : Math.max(0, p.coy - dt); p.still = dir || !p.gnd || p.rain || p.thr || p.act || p.splash ? 0 : p.still + dt;
    if (p.lost) { p.lost += dt; const u = clamp(p.lost / 1.1, 0, 1), s = u * u * (3 - 2 * u); p.x = p.lx + (p.safe - p.lx) * s; p.y = p.ly + (p.sy + .02 - p.ly) * s + Math.sin(u * Math.PI) * 3.2; p.vx = p.vy = 0; if (u >= 1) { p.lost = 0; p.inv = 1; if (p.hp <= 0) { this.boss?.on && this.boss.calm(); p.hp = HEARTS; this.say('hp', p.x, p.y); } } return; }
    if (p.bub) { p.buf = Math.max(0, p.buf - dt); this.drift(k, dt); return; }
    p.rode = Math.max(0, (p.rode || 0) - dt); if (p.ride) { const r = p.ride, i = this.ps.indexOf(p); p.x = clamp(r.X + (this.ps[1]?.ride === this.ps[0].ride && this.ps[1] ? (i ? .4 : -.4) : 0), .5, L.end - .5); p.y = r.Y - 1.5; p.vx = p.vy = 0; p.gnd = 0; p.air = 2; p.wide = 1; if (dir) p.dir = dir; if ((p.buf && r.t > .3) || r.st !== 'go' || r.t > (r.T || 2.1) + .12) { p.ride = 0; p.rode = .5; p.buf = 0; p.vy = 9.5; p.vx = 5 * sgn(r.x1 - r.x); p.flap = 1; p.float = K.float; this.say('jump', p.x, p.y); } p.bx = Math.max(0, p.bx - dt); L.drops.forEach((d, i) => { if (!this.got[i] && Math.hypot(d.x - p.x, d.y - p.y - .7) < 1.05) { this.got[i] = 1; this.n++; this.say('drop', d.x, d.y, { c: d.c, n: this.n }); } }); return; }
    if (dir && !p.hurt) p.dir = dir; const busy = this.won || p.hurt > 0;
    if (!p.hurt) { p.icy = p.gnd && !!p.on?.ice?.some(([a, b]) => p.x > a && p.x < b) && this.kind !== 'seal' ? 1 : 0; const ride = p.gnd && p.on?.slide, goal = ride ? 11.5 + dir * 2.5 : p.pound ? 0 : dir * K.run * (p.sun ? 1.18 : 1) * (p.rain ? .6 : p.splash ? .3 : 1), a = p.whoosh > 0 && !p.gnd ? 1.5 : ride ? 26 : K.acc * (p.gnd ? (dir ? (goal * p.vx < 0 ? 60 : 34) : 32) : dir || p.pound ? 26 : 9) * (p.icy ? .2 : 1); p.vx += clamp(goal - p.vx, -a * dt, a * dt); } if (p.slide) p.vx = p.sd * 13.5;
    if (p.buf && p.coy && !p.pound) { const sp = p.gnd && p.on?.sag && !p.on.slide; if (p.on?.slide) p.whoosh = 1.2; p.vy = K.jump * (sp ? 1.17 : 1) * (L.light ? .9 : 1); if (sp) { p.on.dv = 7; this.say('boing', p.x, p.y); } p.buf = p.coy = 0; p.gnd = 0; p.air = 1; p.slide = 0; p.float = K.float; this.say('jump', p.x, p.y); } else if (p.buf && K.flap && p.flap && !p.gnd && !p.pound && !busy) { p.flap = p.buf = 0; p.vy = 11.4; p.air = 2; this.say('flap', p.x, p.y); } if (p.gnd) p.flap = 1; p.buf = Math.max(0, p.buf - dt);
    this.skills(k, dt, busy);
    if (!k.jump && p.vy > 5 && p.air === 1) { p.vy *= .55; p.air = 2; } // a short press is a small jump
    const wide = k.jump && p.vy < 0 && p.float > 0 && !p.gnd && !p.hurt && !p.pound; if (wide) { if (!p.wide) this.say('float', p.x, p.y); p.float -= dt; } p.wide = wide ? 1 : 0;
    if (p.slide && !p.gnd) p.vy = 0; else if (p.pound) { p.pound += dt; p.vy = p.pound < .17 ? 1.2 : -21; } else p.vy = wide ? Math.max(L.light ? -1.1 : -1.5, p.vy - this.G * .5 * dt) : Math.max(L.light ? -10.5 : -17, p.vy - this.G * (p.vy > 0 ? 1 : 1.12) * dt);
    for (const j of L.jets) if (j.on && Math.abs(p.x - j.x) < j.w && p.y < j.top + .3 && !p.pound) { if (!p.jet) this.say('ride', p.x, p.y); p.jet = .2; p.air = 2; p.flap = 1; p.float = K.float; const g = clamp((j.top - p.y) * 5, -2, 10.5); p.vy += clamp(g - p.vy, -40 * dt, 90 * dt); } p.jet = Math.max(0, (p.jet || 0) - dt);
    const oy = p.y; p.x = clamp(p.x + p.vx * dt, .5, L.end - .5); for (const g of L.gates) if (!g.open && p.x > g.x - .75 && p.x < g.x + 2) { p.x = g.x - .75; p.vx = Math.min(0, p.vx); if (!(this.t - (g.told ?? -9) < 6)) { g.told = this.t; this.say('shut', g.x, g.y, { n: g.seeds.length - g.n, foe: g.foes }); } } p.y += p.vy * dt;
    for (const i of L.isles) { const top = i.y; if (!i.thin && p.y < top - .05 && p.y > top - 2.4 && oy < top - .05) { if (p.x > i.x - .45 && p.x < i.x + .5) { p.x = i.x - .45; p.vx = Math.min(0, p.vx); } else if (p.x < i.x + i.w + .45 && p.x > i.x + i.w - .5) { p.x = i.x + i.w + .45; p.vx = Math.max(0, p.vx); } } }
    const was = p.gnd, ox = p.x - p.vx * dt, f = p.vy <= 0 ? L.isles.find((i) => { if (p.x <= i.x - .18 || p.x >= i.x + i.w + .18) return 0; const h = top(i, p.x); return i.sag ? (oy >= top(i, ox) - .12 && p.y <= h + (was ? .14 : 0)) : oy >= i.y - .05 && p.y <= i.y; }) : null; let on = null;
    for (const b of L.boxes) { if (b.open || Math.abs(p.x - b.x) > BOX + .36 || p.y > b.y + BOX || p.y + TALL < b.y - BOX) continue; const top = b.y + BOX, low = b.y - BOX;
      if (p.vy <= 0 && oy >= top - .1) { if (p.pound) { this.undo(b); continue; } p.y = top; on = b; } else if (p.vy > 0 && oy + TALL <= low + .2) { p.y = low - TALL; p.vy = -1.5; p.air = 2; this.undo(b); } else { const s = sgn(p.x - b.x); p.x = b.x + s * (BOX + .37); if (p.vx * s < 0) p.vx = 0; } }
    p.on = f; if (f || on) { if (f) p.y = f.sag && !on ? top(f, p.x) : Math.max(p.y, f.y); if (f?.sag && !f.slide && !was) f.dv = (f.dv || 0) + clamp(-p.vy * .32, 0, 5); if (!was) this.say('land', p.x, p.y, { v: -p.vy }); const hard = p.pound > .17; p.vy = 0; p.gnd = 1; p.air = 0; p.wide = 0; p.pound = 0; if (hard) this.slam(); if (f?.slide && p.x > f.x + f.w - .3) { Object.assign(p, { gnd: 0, vy: 12.5, vx: 13, air: 2, coy: 0, whoosh: 1.2, flap: 1, float: K.float }); this.say('whee', p.x, p.y); } if (f && !f.thin && p.x > f.x + 1 && p.x < f.x + f.w - 1) { p.safe = p.x; p.sy = f.y; } } else p.gnd = 0;
    for (const c of L.puffs) { if (p.vy < 0 && Math.abs(p.x - c.x) < c.w / 2 && oy >= c.y - .1 && p.y <= c.y) { p.y = c.y; p.vy = k.jump || p.pound ? 17.5 : 14; p.pound = 0; p.float = K.float; p.flap = 1; p.air = 2; c.sv = -9; this.say('bounce', c.x, c.y); } }
    const wet = L.water != null && p.y < L.water + this.tide - .55; if (wet) this.say('plunge', p.x, L.water + this.tide); if (wet || p.y < (L.water != null ? -9 : -5.2)) { if (this.kind !== 'seal' && !(wet && this.kind === 'duck')) { p.hp--; this.say('hp', p.x, p.y); } /* its thread holds */ this.faint(); }
    L.drops.forEach((d, i) => { if (!this.got[i] && Math.hypot(d.x - p.x, d.y - p.y - .7) < .95) { this.got[i] = 1; this.n++; this.say('drop', d.x, d.y, { c: d.c, n: this.n }); } });
    for (const c of L.checks) if (!c.on && p.gnd && p.x > c.x - .9) { c.on = 1; this.back = { x: c.x, y: c.y }; for (const q of this.ps) if (q.hp < HEARTS && !q.bub) q.hp++; this.say('check', c.x, c.y); }
  }
  skills(k, dt, busy) {
    const p = this.p, f = this.floor(p.x, p.y + .05), firm = p.gnd && f && Math.abs(f.y - p.y) < .1;
    if (!busy && p.bd && !p.gnd && !p.pound && !p.rain) { p.pound = .001; p.bd = 0; p.vx *= .2; this.say('dive', p.x, p.y); } p.bd = p.gnd ? 0 : Math.max(0, p.bd - dt);
    this.tg = p.tg = this.aim(); if (!busy && (p.bx || k.x) && !p.tcd && !p.pound) { p.bx = 0; if (p.pow) cast(this, p); else p.tcd = this.kind === 'capy' ? .46 : .42; if (!p.pow) p.thr = .24; if (!p.pow) for (const a of p.sun ? [0, 3.4, -2.6] : [0]) this.shots.push({ id: ++this.id, n: p.sn = (p.sn || 0) + 1, k: this.kind, tg: a ? null : this.tg, x: p.x + p.dir * .4, y: p.y + .75, vx: p.dir * 13 + p.vx * .25, vy: a, t: 0, life: .75 }); if (!p.pow) this.say('throw', p.x + p.dir * .6, p.y + .8, { dir: p.dir }); }
    if (!busy && p.bc && !p.rcd && !p.pound) { p.bc = 0; if (this.kind === 'capy') { if (firm) this.well(f); else if (!p.gnd) { p.pound = .001; p.dig = 1; p.vx *= .2; this.say('dive', p.x, p.y); } } else if (this.kind === 'seal') { p.slide = .62; p.sd = p.dir; p.rcd = 1.15; this.say('slide', p.x, p.y); } else if (this.kind === 'duck') { p.wet = 1; p.rcd = 1.2; if (p.gnd) { p.splash = .5; p.fill = .17; this.say('hop', p.x, p.y); } else { p.pound = .001; p.vx *= .2; this.say('dive', p.x, p.y); } } else if (!p.rain) { p.rain = .85; p.bolt = .2; p.rcd = 1.5; this.say('rain', p.x, p.y); } }
    if (p.fill) { p.fill = Math.max(0, p.fill - dt); if (!p.fill && p.gnd) this.flood(); }
    if (p.slide) this.glide(dt); const T = this.tg; p.scared = this.kind === 'seal' && p.still > .2 && T && !T.king && Math.abs(T.x - p.x) < 4 ? 1 : 0;
    p.bx = Math.max(0, p.bx - dt); p.bc = Math.max(0, p.bc - dt); if (p.rain) p.rain = Math.max(0, p.rain - dt);
    if (p.bolt) { p.bolt = Math.max(0, p.bolt - dt); if (!p.bolt) { const q = this.tg, x = q ? q.x : p.x + p.dir * 1.6, h = this.floor(x, (q ? q.y : p.y) + .4), g = h ? h.y : p.y - 4; this.say('bolt', x, g, { top: Math.max(p.y + 1.2, g + 4.2) }); this.around(x, g, 2.1, -.6, Math.max(1, p.y - g + 1), 9.5, 4.5); } }
    // the spring is for one thing: whoever sits in it gets a heart back, and one golden heart to spare
    const s = this.spas.find((q) => q.t < q.life && Math.abs(q.x - p.x) < (p.act ? 1.6 : 1) && Math.abs(q.y - p.y) < .3); p.spa = p.gnd && s && !k.l && !k.r ? 1 : 0; if (p.spa) { if (p.hp <= HEARTS || p.act) p.x += (s.x - p.x) * Math.min(1, 5 * dt); if (p.hp <= HEARTS) { p.soak += dt / SOAK; if (p.soak >= 1) { p.soak = 0; p.hp++; this.say('heal', p.x, p.y + 1.2, { gold: p.hp > HEARTS }); s.told = p.hp > HEARTS; } } else { p.soak = 0; if (!s.told && !p.act) { s.told = 1; this.say('full', p.x, p.y + 1.2); } } } else p.soak = 0;
  }
  /** Both boots into the puddle: a wave runs off to either side and carries away whoever stands in it. */
  flood() { const p = this.p, f = this.floor(p.x, p.y + .05); p.wet = 0; this.say('splash', p.x, p.y); this.around(p.x, p.y, 1.3, -.4, 1.3, 10, 6); if (f && Math.abs(f.y - p.y) < .1) for (const d of [-1, 1]) this.waves.push({ id: ++this.id, n: this.wn = (this.wn || 0) + 1, x: p.x + d * .5, y: f.y, d, t: 0, life: .72, a: f.x + .2, b: f.x + f.w - .2, met: 0 }); }
  flow(dt) { const B = this.boss; for (const s of this.waves) { s.t += dt; s.x += s.d * 9.5 * dt; if (s.x < s.a || s.x > s.b) { s.x = clamp(s.x, s.a, s.b); s.t = Math.max(s.t, s.life - .12); } for (const e of this.foes) if (Math.abs(e.x - s.x) < .8 && Math.abs(e.y - s.y) < 1.3) this.strike(e, s.d, 10, 8); for (const b of this.L.boxes) if (!b.open && Math.abs(b.x - s.x) < .8 && b.y > s.y - .2 && b.y < s.y + 1.2) this.undo(b); if (!s.met && B?.touch(s.x, s.y + .5, .2)) { s.met = 1; B.hit(3, s.x, s.y + .8); s.t = Math.max(s.t, s.life - .15); } } this.waves = this.waves.filter((s) => s.t < s.life); }
  /** On its belly nothing stops it: all that is met flies off. */
  glide(dt) { const p = this.p, B = this.boss, x = p.x + p.sd * .5; p.slide = Math.max(0, p.slide - dt); p.dir = p.sd; for (const e of this.foes) if (Math.abs(e.x - x) < 1 && Math.abs(e.y - p.y) < 1.2) this.strike(e, p.sd, 7, 9); for (const b of this.L.boxes) if (!b.open && Math.abs(b.x - x) < 1 && b.y > p.y - .3 && b.y < p.y + 1.1) this.undo(b); if (B?.touch(x, p.y + .5, .25)) { B.hit(3, x + p.sd * .3, p.y + .8); p.slide = 0; p.vx = -p.sd * 7; p.vy = 7; p.gnd = 0; p.air = 2; p.hurt = 0; p.inv = Math.max(p.inv, .55); } if (!p.slide) p.vx *= .5; }
  /** Whom a blow would meet: the nearest one ahead. */
  aim() { if (this.talk) return null; const p = this.p, B = this.boss; let b = null, m = 8; for (const e of this.foes) if ((e.st === 'walk' || e.st === 'see' || e.st === 'puff')) { const d = (e.x - p.x) * p.dir; if (d > -.4 && d < m && Math.abs(e.y - p.y) < 2.6) { b = e; m = d; } } if (B?.fights && B.y < B.A.y + 2 && !['wake', 'rage'].includes(B.st)) { const d = (B.x - p.x) * p.dir - 1.2; if (d > -.4 && d < m) b = { x: B.x - p.dir * .9, y: B.y + .9, king: 1 }; } return b; }
  well(f) { const p = this.p, x = clamp(p.x, f.x + 1.25, f.x + f.w - 1.25); p.rcd = 1; p.act = .45; for (const s of this.spas) s.life = Math.min(s.life, s.t); this.spas.push({ x, y: f.y, t: 0, life: 12, id: this.sid = (this.sid || 0) + 1 }); this.say('spa', x, f.y); }
  slam() { const p = this.p, f = this.floor(p.x, p.y + .05); this.say('slam', p.x, p.y); if (p.dig && f && Math.abs(f.y - p.y) < .1) this.well(f); this.around(p.x, p.y, 2, -.6, 1.2, 9, 5); p.dig = 0; if (p.wet) { p.splash = .34; this.flood(); } }
  things(dt) {
    const L = this.L; this.flow(dt); this.hail(dt); for (const s of this.spas) s.t += dt; this.spas = this.spas.filter((s) => s.t < s.life + .5);
    for (const s of this.shots) { if (s.pw) { volley(this, s, dt); continue; } s.t += dt; if (s.spent) s.vy -= 26 * dt; else if (s.tg && (s.tg.king || s.tg.st === 'walk' || s.tg.st === 'see' || s.tg.st === 'puff')) s.y += clamp(s.tg.y + .45 - s.y, -7 * dt, 7 * dt); s.x += s.vx * dt; s.y += s.vy * dt; if (!s.spent && L.isles.some((i) => !i.sag && s.y < i.y - .1 && s.y > i.y - (i.thin ? .4 : 2.2) && s.x > i.x && s.x < i.x + i.w)) s.t = s.life;
      const off = () => { s.spent = 1; if (s.k !== 'cloud' && s.k !== 'duck') { s.vx *= -.3; s.vy = 7; s.life = s.t + .4; } else s.t = s.life; };
      if (!s.spent) for (const e of this.foes) if (Math.abs(e.x - s.x) < .75 && s.y > e.y - .3 && s.y < e.y + 1.25 && this.strike(e, sgn(s.vx))) { off(); break; }
      if (!s.spent && this.boss?.touch(s.x, s.y)) { this.boss.hit(1, s.x, s.y); off(); }
      if (!s.spent) for (const b of L.boxes) if (!b.open && s.t < s.life && Math.abs(b.x - s.x) < BOX + .2 && Math.abs(b.y - s.y) < BOX + .2) { this.undo(b); s.t = s.life; } if (s.t >= s.life) this.say('fade', s.x, s.y, { kind: s.k }); }
    this.shots = this.shots.filter((s) => s.t < s.life && s.y > -6);
    for (const q of this.items) { q.t += dt; const oy = q.y; q.vy -= 24 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const f = q.vy < 0 && L.isles.find((i) => !i.sag && q.x > i.x && q.x < i.x + i.w && oy >= i.y + .29 && q.y <= i.y + .3); if (f) { q.y = f.y + .3; q.vy = q.vy < -4 ? -q.vy * .45 : 0; if (!q.vy) q.vx *= Math.exp(-5 * dt); q.x = clamp(q.x, f.x + .4, f.x + f.w - .4); }
      this.each((p) => { if (q.t > .25 && q.t < 90 && Math.abs(q.x - p.x) < .8 && q.y > p.y - .4 && q.y < p.y + 1.7) { q.t = 99; if (q.k === 'heart') p.hp = Math.max(p.hp, Math.min(HEARTS, p.hp + 1)); else if (POW.includes(q.k)) p.pow = POW.indexOf(q.k); else p.sun = 10; this.say(POW.includes(q.k) ? 'pow' : q.k, p.x, p.y + .8, { pw: q.k }); } }); }
    this.items = this.items.filter((q) => q.t < 14 && q.y > -6);
  }
  foe(e, dt) {
    const p = this.close(e.x); e.t += dt; e.inv = Math.max(0, e.inv - dt); if (e.st === 'gone' || e.st === 'happy') return;
    if (e.st === 'fly') { const oy = e.y; e.vy -= 26 * dt; e.x += e.vx * dt; e.y += e.vy * dt; const f = e.vy < 0 && this.L.isles.find((i) => !i.sag && e.x > i.x && e.x < i.x + i.w && oy >= i.y - .05 && e.y <= i.y); if (f) { e.y = f.y; if (e.land++) { e.st = 'happy'; e.t = 0; this.say('happy', e.x, e.y); } else { e.vy = 5; e.vx *= .5; this.say('thud', e.x, e.y); } } else if (e.y < -5.5) { e.st = 'gone'; this.say('gone', e.x, -3); } return; }
    if (e.k === 'roll') { const o = e.x; e.v = clamp((e.v || 0) + e.dir * 5 * dt, -3.4, 3.4); e.x += e.v * dt; if (Math.abs(e.x - e.x0) > e.r) { e.x = clamp(e.x, e.x0 - e.r, e.x0 + e.r); e.v *= -.5; e.dir = -Math.sign(e.x - e.x0); } e.roll = (e.roll || 0) + e.x - o; }
    if (e.k === 'button' && e.st === 'walk') { // rolls on its edge, tips over at the end, gets up again
      if (e.flat > 0) { e.flat = Math.max(0, e.flat - dt); if (!e.flat) this.say('up', e.x, e.y); } else { const o = e.x; e.v = clamp((e.v || 0) + e.dir * 7 * dt, -4.4, 4.4); e.x += e.v * dt; if (Math.abs(e.x - e.x0) > e.r) { e.x = clamp(e.x, e.x0 - e.r, e.x0 + e.r); e.v = 0; e.dir = -Math.sign(e.x - e.x0); e.flat = 1.5; this.say('clack', e.x, e.y); } e.roll = (e.roll || 0) + e.x - o; } }
    if (e.k === 'skate') { const u = e.t % 1.5; if (e.st === 'walk' && u < .6) { const s = 6.4 * Math.sin(u / .6 * Math.PI); e.x += e.dir * s * dt; e.v = s; if (Math.abs(e.x - e.x0) > e.r) { e.x = e.x0 + sgn(e.x - e.x0) * e.r; e.dir = -sgn(e.x - e.x0); } } else e.v = 0; }
    if (e.k === 'moth' || e.k === 'bob') { if (e.st === 'walk' && e.k === 'bob') { e.dir = sgn(p.x - e.x); e.x = e.x0 + Math.sin(this.t * .9 + e.i * 2) * e.r; e.y = e.y0 + Math.sin(this.t * 1.7 + e.i) * .55; } else if (e.st === 'walk') { e.x += e.dir * 1.6 * dt; if (Math.abs(e.x - e.x0) > e.r) { e.x = e.x0 + sgn(e.x - e.x0) * e.r; e.dir = -sgn(e.x - e.x0); } e.y = e.y0 + 1.15 + Math.sin(this.t * 2.1 + e.i) * .75; } if (!this.won) this.each(() => { if (e.st === 'walk') this.meet(e); }); return; }
    if (e.k === 'doze' && e.st === 'walk') { e.m ||= 'zz'; const d = p.x - e.x; if (e.m === 'zz') { if (Math.abs(d) < 3.8 && Math.abs(p.y - e.y) < 2.6 && !e.cool) { e.m = 'up'; e.t = 0; e.dir = sgn(d); this.say('see', e.x, e.y); } } else if (e.m === 'up') { if (e.t > .65) { e.m = 'run'; e.t = 0; } } else { const o = e.x; e.x += e.dir * 4.6 * Math.min(1, e.t * 4) * dt; if (Math.abs(e.x - e.x0) > e.r) { e.x = clamp(e.x, e.x0 - e.r, e.x0 + e.r); e.t = 9; } e.roll = (e.roll || 0) + e.x - o; if (e.t > 1.4) { e.m = 'zz'; e.cool = 1.8; e.t = 0; } } }
    if (e.k === 'lotus' && e.st === 'puff') { if (e.t > .7 && !e.let) { e.let = 1; const s = sgn(this.close(e.x).x - e.x); for (const [a, b] of [[2.2, 9.5], [4.2, 8], [6.2, 6]]) this.snow.push({ x: e.x, y: e.y + 1, vx: a * s, vy: b, t: 0, k: 'water' }); this.say('spit', e.x, e.y + 1); } if (e.t > 1.3) { e.st = 'walk'; e.t = 0; e.let = 0; e.cool = 2.2; } }
    if (e.k === 'muff' && e.st === 'puff') { if (e.t > .55 && !e.let) { e.let = 1; const q = this.close(e.x), T = .8, g = 15, dx = clamp(q.x + q.vx * .3 - e.x, -7.5, 7.5); this.snow.push({ x: e.x, y: e.y + 1.2, vx: dx / T, vy: (q.y + .4 - e.y - 1.2) / T + g * T / 2, t: 0 }); this.say('toss', e.x, e.y + 1.2); } if (e.t > 1.05) { e.st = 'walk'; e.t = 0; e.let = 0; e.cool = 2; } }
    if (e.k === 'kettle' && e.st === 'puff') { const x = e.x + e.dir * 1.25; if (e.t > .55 && e.t < 1.35) this.each((q) => { if (Math.abs(q.x - x) < .85 && q.y > e.y - .3 && q.y < e.y + 1.1) this.hurt(q.x - e.x); }); if (e.t > 1.6) { e.st = 'walk'; e.t = 0; e.cool = 2.2; } }
    e.cool = Math.max(0, (e.cool || 0) - dt); const near = Math.abs(p.x - e.x) < 3.6 && Math.abs(p.y - e.y) < 2.5;
    if (e.k === 'lotus' && e.st === 'walk') { if (!e.cool && Math.abs(p.x - e.x) < 6.4 && Math.abs(p.y - e.y) < 3.2) { e.st = 'puff'; e.t = 0; this.say('swell', e.x, e.y); } } else if (e.st === 'walk' && !['roll', 'button', 'skate', 'doze'].includes(e.k)) { if (e.k === 'muff' && !e.cool && Math.abs(p.x - e.x) < 6.6 && Math.abs(p.x - e.x) > 1.4 && Math.abs(p.y - e.y) < 3.2) { e.st = 'puff'; e.t = 0; e.dir = sgn(p.x - e.x); this.say('wind2', e.x, e.y); return; } if (e.k === 'kettle' && near && e.seen && !e.cool && Math.abs(p.x - e.x) < 2.6) { e.st = 'puff'; e.t = 0; e.dir = sgn(p.x - e.x); this.say('boil', e.x, e.y); return; } if (near && !e.seen) { e.seen = 1; e.st = 'see'; e.t = 0; e.dir = sgn(p.x - e.x); this.say('see', e.x, e.y); } if (Math.abs(p.x - e.x) > 6) e.seen = 0; e.x += e.dir * (e.k === 'hop' ? (e.y > e.y0 ? 1.7 : 0) : .9) * dt; if (Math.abs(e.x - e.x0) > e.r) { e.dir = -Math.sign(e.x - e.x0); e.x = e.x0 - e.dir * e.r; } if (e.k === 'hop' && e.y <= e.y0 && e.t > .75) { e.vy = 8.4; e.t = 0; e.y = e.y0 + .001; } }
    else if (e.st === 'see') { if (e.t > .7) { e.st = 'walk'; e.t = 0; } } 
    if (e.y > e.y0) { e.vy -= 26 * dt; e.y += e.vy * dt; if (e.y <= e.y0) { e.y = e.y0; e.vy = 0; if (e.st === 'walk') e.t = 0; } }
    if (this.spas.some((s) => s.t < s.life && Math.abs(s.x - e.x) < 1.3 && Math.abs(s.y - e.y) < .5)) { e.st = 'happy'; e.t = 0; e.y = e.y0; if (!e.minion) this.beat++; this.say('happy', e.x, e.y); return; } // warm water: all anger is gone
    if (!this.won) this.each(() => { if (e.st !== 'fly') this.meet(e); });
  }
  /** Snow in the air: it bursts on whatever it meets. */
  hail(dt) {
    for (const b of this.snow) { b.t += dt; b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const pop = () => { if (!b.off) { b.off = 1; this.say(b.k ? 'plip' : 'poof', b.x, b.y); } }; this.each((p) => { if (!b.off && Math.abs(p.x - b.x) < .55 && b.y > p.y - .1 && b.y < p.y + 1.4) { pop(); this.hurt(p.x - b.x || b.vx); } }); for (const s of this.shots) if (!s.spent && Math.hypot(s.x - b.x, s.y - b.y) < .7) { pop(); s.t = s.life; } if (b.vy < 0 && !b.off) { const f = this.floor(b.x, b.y + .5); if (f && b.y < f.y + .15) pop(); } if (b.t > 4 || b.y < -6) b.off = 1; }
    this.snow = this.snow.filter((b) => !b.off);
  }
  meet(e) {
    const p = this.p, dx = p.x - e.x, dy = p.y - e.y; if ( Math.abs(dx) > .82 || dy > .86 || dy < -1) return;
    if (p.sun) { this.strike(e, -sgn(dx), 10, 7); return; }
    if (p.pound) { this.strike(e, -sgn(dx), 9, 5); return; }
    if (p.vy < -.5 && dy > .35 && !e.inv && e.k !== 'bur') { this.leap(e); this.say('stomp', e.x, e.y + .8); this.strike(e, p.dir, 4, 10); } else if (!e.inv && !(e.flat > 0)) this.hurt(dx);
  }
  leap(e) { const p = this.p; p.vy = 11; p.flap = 1; p.float = this.K.float; p.air = 2; e.inv = .28; this.stop = .04; }
}
