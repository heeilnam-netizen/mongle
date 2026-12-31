// Rules of the longer roads: sweets that change the attack, bells that call steps out of the air, and a great ball that comes rolling after you. No drawing in here.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sgn = (v) => Math.sign(v) || 1;
/** What a friend may carry instead of its own throw. 0 is none. */
export const POW = ['', 'jelly', 'boom', 'spin', 'candy'], POWN = ['', '통통 젤리', '부메랑 달', '팔랑개비', '별사탕'], RING = 9;
export function ready(L) {
  L.bells ||= []; L.chases ||= []; for (const b of L.bells) b.t = 0; for (const c of L.chases) Object.assign(c, { st: 'wait', x: c.x0 - 9, y: 0, vy: 0, cool: 0, slow: 0, roll: 0 });
  for (const i of L.isles) if (i.bell != null) { i.on = 0; i.off = 1; i.y = i.y0 = -99; }
}
/** The attack of whoever carries a sweet. */
export function cast(w, p) {
  const k = POW[p.pow], put = (o) => w.shots.push({ id: ++w.id, n: (p.sn = (p.sn || 0) + 1), k: p.kind, pw: k, tg: null, x: p.x + p.dir * .5, y: p.y + .75, vx: 0, vy: 0, d: p.dir, t: 0, life: 1, own: w.ps.indexOf(p), left: 3, b: 0, bc: 0, ...o }); p.thr = .24;
  if (k === 'spin') { p.twirl = .42; p.tcd = .6; if (!p.gnd && !p.tw) { p.tw = 1; p.vy = Math.max(p.vy, 8.5); p.air = 2; } whirl(w, p, 1); w.say('twirl', p.x, p.y + .7); return; }
  if (k === 'jelly') { p.tcd = .5; put({ vx: p.dir * 8.6 + p.vx * .2, vy: 4, life: 2.4 }); } else if (k === 'boom') { if (w.shots.some((s) => s.pw === 'boom' && s.own === w.ps.indexOf(p))) { p.thr = 0; p.tcd = .08; return; } p.tcd = .4; put({ life: 2.4 }); } else { p.tcd = .36; for (const a of [0, 3.4, -3.4]) put({ vx: p.dir * 14 + p.vx * .2, vy: a, life: .5 }); }
  w.say('throw', p.x + p.dir * .6, p.y + .8, { dir: p.dir, pw: k });
}
/** Round and round: all that is near flies off, and snow in the air is swept away. */
export function whirl(w, p, first) {
  for (const e of w.foes) if (Math.abs(e.x - p.x) < 1.85 && e.y - p.y > -1 && e.y - p.y < 1.7) w.strike(e, sgn(e.x - p.x), 9, 8); for (const b of w.L.boxes) if (!b.open && Math.abs(b.x - p.x) < 1.6 && b.y - p.y > -.8 && b.y - p.y < 2) w.undo(b);
  for (const b of w.snow) if (!b.off && Math.hypot(b.x - p.x, b.y - p.y - .6) < 1.8) { b.off = 1; w.say('poof', b.x, b.y); } if (first) w.boss?.near(p.x, 1.7, p.y - .5, p.y + 1.6, 1.5);
}
/** A thrown sweet on its way. */
export function volley(w, s, dt) {
  const L = w.L, oy = s.y, p = w.ps[s.own]; s.t += dt; s.bc = Math.max(0, s.bc - dt); const end = () => (s.t = s.life), J = s.pw === 'jelly', B = s.pw === 'boom';
  if (J) s.vy -= 25 * dt; if (B) { if (s.t < .5) { s.vx = s.d * 17 * (1 - s.t / .62); s.vy = 0; } else { const dx = p.x - s.x, dy = p.y + .75 - s.y, d = Math.hypot(dx, dy) || 1, v = Math.min(17, 4 + (s.t - .5) * 26); s.vx = dx / d * v; s.vy = dy / d * v; if (d < .7) end(); } }
  s.x += s.vx * dt; s.y += s.vy * dt; if (J && s.vy < 0) { const f = w.floor(s.x, oy); if (f && s.y < f.y + .3) { s.y = f.y + .3; s.vy = 8.6; if (++s.b > 4) end(); else w.say('bop', s.x, f.y); } }
  if (!B && L.isles.some((i) => !i.sag && !i.thin && s.y < i.y - .1 && s.y > i.y - 2.2 && s.x > i.x && s.x < i.x + i.w)) end();
  for (const e of w.foes) if (s.t < s.life && Math.abs(e.x - s.x) < .85 && s.y > e.y - .4 && s.y < e.y + 1.4 && w.strike(e, sgn(B ? e.x - p.x : s.vx), 9, 7)) { if (!B && (!J || !--s.left)) end(); }
  if (s.t < s.life && !s.bc && w.boss?.touch(s.x, s.y, .3)) { w.boss.hit(J ? 1.6 : 1, s.x, s.y); s.bc = .5; if (!B) end(); }
  for (const b of L.boxes) if (!b.open && s.t < s.life && Math.abs(b.x - s.x) < .7 && Math.abs(b.y - s.y) < .7) { w.undo(b); if (!B) end(); }
  if (B) { L.drops.forEach((d, i) => { if (!w.got[i] && Math.hypot(d.x - s.x, d.y - s.y) < 1) { w.got[i] = 1; w.n++; w.say('drop', d.x, d.y, { c: d.c, n: w.n }); } }); for (const q of w.items) if (q.t > .3 && Math.hypot(q.x - s.x, q.y - s.y) < 1) { q.x = s.x; q.y = s.y; q.vy = 0; } }
  if (s.t >= s.life && !(B && s.t < 2.4 && !p.lost)) w.say('fade', s.x, s.y, { kind: s.k });
}
export function feats(w, dt) {
  const L = w.L; for (const p of w.ps) { if (p.gnd) p.tw = 0; if (p.twirl > 0) { p.twirl = Math.max(0, p.twirl - dt); if (w.up(p)) { w.use(p); whirl(w, p); } } }
  for (const g of L.gates) if (g.foes) for (const q of g.seeds) if (!q.got && ['happy', 'gone'].includes(w.foes[q.foe].st)) { q.got = 1; g.n++; w.say('seed', g.x - .4, g.y + 2.3, { n: g.n, all: g.seeds.length, foe: 1 }); if (g.n === g.seeds.length) { g.open = 1; w.say('unlock', g.x, g.y); } }
  for (const b of L.bells) {
    b.t = Math.max(0, b.t - dt); let hit = 0; for (const s of w.shots) if (!s.spent && Math.hypot(s.x - b.x, s.y - b.y) < 1.05) { hit = 1; if (s.pw !== 'boom') s.t = s.life; } for (const s of w.waves) if (Math.abs(s.x - b.x) < .7 && Math.abs(s.y - b.y) < 1.8) hit = 1; for (const p of w.ps) if (w.up(p)) { const d = Math.hypot(p.x - b.x, p.y + .7 - b.y); if (d < 2 && (p.twirl > 0 || p.slide || p.pound > .17 || p.splash)) hit = 1; if (d < 3.4 && !b.told && !b.t) { b.told = 1; w.say('nearbell', b.x, b.y); } }
    if (hit && b.t < RING - .5) { b.t = RING; w.say('bell', b.x, b.y); }
  }
  for (const i of L.isles) if (i.bell != null) { const t = L.bells[i.bell].t, on = t > 0; if (on !== !!i.on) { i.on = on; i.off = on ? 0 : 1; i.y = i.y0 = on ? i.hy : -99; i.sink = 0; if (on) w.say('step', i.x + i.w / 2, i.hy); } i.warn = on && t < 2.4 ? 1 : 0; }
  // half way and near the end a sweet falls down for everybody, each time another kind
  const B = w.boss; if (B?.on && B.fights) B.had = 1; else if (B?.had && B.st === 'sleep') { B.had = 0; B.sweets = 0; for (const b of L.boxes) b.open = 0; w.say('refill', B.x, B.y + 3); } /* another try: the bundles on the way are full again */
  if (B?.fights) { const n = B.ph < 2 ? 0 : B.hp > B.max * .22 ? 1 : 2; if (n > (B.sweets || 0)) { B.sweets = n; w.ps.forEach((_, i) => w.items.push({ id: ++w.id, k: POW[1 + (L.world + n * 2 + i) % 4], x: (B.A.x0 + B.A.x1) / 2 + (i - (w.ps.length - 1) / 2) * 1.6, y: B.A.y + 7, vx: 0, vy: 0, t: 0 })); } else if (B.ph < 2) B.sweets = 0; }
  w.chased = 0; for (const c of L.chases) chase(w, c, dt);
}
/** How big it is: anyone can jump over it. */
export const FAT = .85;
/** It starts behind whoever comes last, rolls and hops over the gaps, slows down when it is hit, and bursts at the end of its way. */
function chase(w, c, dt) {
  const up = w.ps.filter((p) => w.up(p)); if (!up.length || c.st === 'done') return; const a = Math.min(...up.map((p) => p.x)), z = Math.max(...up.map((p) => p.x)); c.cool = Math.max(0, c.cool - dt);
  if (c.st === 'wait') { if (!c.cool && a > c.x0 + 2.5 && a < c.x1 - 15) { Object.assign(c, { st: 'run', x: a - 9.5, y: up[0].y + 3.5, vy: 0, slow: 0 }); w.say('chase', c.x, c.y); } return; }
  if (z < c.x - 2.6) { c.st = 'wait'; c.cool = 1.6; w.say('poof', c.x, c.y + 1); return; } w.chased = 1; c.slow = Math.max(0, c.slow - dt); const v = (c.slow ? 2.4 : 4.6 + clamp((a - c.x - 5) * .4, 0, 2)), o = c.x; c.x += v * dt; c.roll += (c.x - o) / FAT;
  const oy = c.y; c.vy -= 26 * dt; c.y += c.vy * dt; const f = c.vy < 0 && w.floor(c.x, oy + .7); if (f && c.y < f.y) { if (c.vy < -6) w.say('kthump', c.x, f.y); c.y = f.y; c.vy = 0; if (!w.floor(c.x + .7, c.y + .4) || w.floor(c.x + .7, c.y + .4).y < c.y - 3) c.vy = 9.5; } { const h = w.L.isles.find((i) => !i.thin && !i.path && !i.slide && i.x + i.w > c.x + .4); if (h && c.y < h.y - .6) { if (c.x > h.x - .8) c.y = h.y; c.vy = Math.max(c.vy, 11); } } // never below the ground it is on, or comes to
  for (const s of w.shots) if (!s.spent && s.t < s.life && Math.hypot(s.x - c.x, s.y - c.y - FAT) < 1.3) { if (s.pw !== 'boom') s.t = s.life; c.slow = Math.max(c.slow, .5); w.say('bop', s.x, s.y); }
  for (const e of w.foes) if (Math.abs(e.x - c.x) < 1.3 && Math.abs(e.y - c.y) < 1.6) w.strike(e, 1, 9, 7);
  w.each((p) => { const d = Math.abs(p.x - c.x); if (d < 1.15 && !p.gnd && p.vy < 2 && p.y > c.y + .7 && p.y < c.y + 1.75) { p.vy = 11.5; p.air = 1; p.pound = 0; p.flap = 1; c.slow = Math.max(c.slow, .8); w.say('boing', p.x, p.y); } /* from above it is a bouncy ball */ else if (d < .92 && p.y < c.y + 1.2 && p.y > c.y - 1.2) { if (!p.inv) w.hurt(1); p.vx = Math.max(p.vx, 9); c.slow = 1.5; } }); if (c.x > c.x1) { c.st = 'done'; w.say('burst', c.x, c.y + 1.2); w.use(w.ps[0]); w.gain(8, c.x, c.y + 2.4); }
}
