// Talking: bubbles over the heads of those who speak, letters that come one by one with a voice, and the camera drawn near.
import { FOLK, PROLOGUE, ARRIVE, BRIDGE, ROAD, BIG, FINALE } from './story.js'; import { WORLDS } from './worlds.js'; import { keys } from './rules.js'; import { note } from './sound.js';
const $ = (q) => document.querySelector(q), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), SPEED = 26;
/** How each one sounds while speaking: height, length, kind of tone, loudness, bend. */
const TONE = { cloud: [560, .07, 'sine', .07, 1.14], capy: [235, .1, 'triangle', .12, .93], seal: [430, .06, 'triangle', .08, 1.05], duck: [370, .05, 'square', .03, .78], king: [112, .11, 'square', .05, .8], toad: [150, .1, 'sawtooth', .04, 1.3], yeti: [205, .1, 'triangle', .12, .82], hippo: [98, .13, 'triangle', .15, .86], moon: [330, .09, 'sine', .11, 1.08], folk: [480, .05, 'triangle', .06, 1.1] };
export const talking = (G, NAME) => {
  const box = $('#talk'), text = $('#tt'), S = () => G.S(); let mut = null;
  /** With more than one at our side they take turns to speak. */
  const other = () => { const L = G.w.ps.slice(1).filter((p) => !p.away); return L[(G.tk?.i || 0) % L.length] || G.w.ps[1]; };
  /** Who stands behind a word: name, colour class, voice, place of the head and the face that moves. */
  const speaker = (who) => {
    const w = G.w, lob = G.view.lobby, B = w.boss; if (!who) return { cls: 'tell' }; const f = FOLK[who]; if (f) return { name: f.name, cls: 'folk', pic: f.pic, tone: 'folk', hz: f.hz };
    const D = G.view.dolls?.[who]; if (D) return { name: WORLDS.find((q) => q.boss === who).call, cls: 'big', tone: who, face: D.face || D.f, at: () => [D.position.x, D.position.y + D.h] }; if (who === 'boss') { const k = w.L.bossKind; return { name: WORLDS[w.L.world - 1].call, cls: 'big', tone: k, face: G.view.king.face, at: () => [B.x, B.y + (k === 'hippo' ? 3.75 : k === 'moon' ? (B.st === 'glad' ? 2.9 : 3.45) : k === 'yeti' ? 3.5 : k === 'toad' ? (B.st === 'glad' ? 2.75 : 3.75) : B.st === 'glad' ? 4.55 : 3.15)] }; }
    const kind = who === 'me' ? (lob ? (G.duo ? G.two[0] : G.who) : w.ps[0].kind) : who === 'mate' ? other().kind : who, p = lob ? lob[kind] : w.ps.find((q) => q.kind === kind);
    return { name: NAME[kind], cls: kind, tone: kind, face: G.view.cast?.[kind]?.face, at: p && G.scene !== 'map' ? () => [p.x, p.y + (p.has ? 2.35 : 1.8)] : null };
  };
  const word = (l) => (typeof l[1] === 'string' ? l[1] : l[1][l[0] === 'mate' ? other().kind : G.duo ? G.two[0] : G.who]);
  const put = (s, t) => { box.className = 'on ' + s.cls + (s.at ? '' : ' flat') + (G.scene === 'road' ? ' up' : ''); $('#tn').textContent = s.name || ''; $('#tp').innerHTML = s.pic || ''; $('#tg').textContent = t; text.textContent = ''; };
  /** Keeps the bubble over the head, inside the window, its tail towards the one who speaks. */
  const place = (s) => { if (!s.at) { box.style.left = box.style.top = ''; return; } const [X, Y] = G.view.at(...s.at()), W = box.offsetWidth / 2 + 14, x = clamp(X, W, innerWidth - W), y = Math.max(box.offsetHeight + 12, Y - 14); box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.setProperty('--tail', clamp(X - x, -W + 50, W - 50) + 'px'); };
  const line = () => { const T = G.tk, l = T.lines[T.i]; T.s = speaker(l[0]); T.t = 0; T.n = 0; T.full = word(l); T.max = T.full.length; put(T.s, T.full); place(T.s); if (l[2]) G.view.mail(l[2], G.w); };
  /** Says these lines one after another, then does what comes next. The world waits, only the friends walk up. */
  G.talk = (lines, then, meet) => {
    lines = lines.filter((l) => l[0] !== 'mate' || (G.duo && !G.w.ps.slice(1).every((p) => p.away))); if (!lines.length) return then?.(); mut = null; document.body.classList.add('tale'); $('#card').classList.remove('on'); G.tk = { lines, i: 0, then, meet, t0: G.now(), ks: G.w.ps.map(() => keys()) }; G.w.talk = meet || 1; if (meet) G.w.boss.chat = 1; for (const k of G.ks) Object.assign(k, keys()); line();
  };
  const end = () => { const T = G.tk; G.hush(); T.then?.(); };
  /** Puts all talk away without what would follow. */
  G.hush = () => { document.body.classList.remove('tale'); G.tk = mut = null; box.className = ''; if (G.w) { G.w.talk = 0; if (G.w.boss) G.w.boss.chat = 0; for (const p of G.w.ps) p.inv = Math.max(p.inv, 1.2); } };
  G.next = (skip) => { const T = G.tk; if (!T || G.now() - T.t0 < 450) return; if (G.net && !skip) { if (G.now() - (T.at ?? -999) < 250) return; T.at = G.now(); } /* two may press at once */ if (skip) return end(); if (T.n < T.max) { T.n = T.max; text.textContent = T.full; return; } if (++T.i >= T.lines.length) end(); else line(); };
  /** A cry in the middle of things: it stops nothing. */
  G.shout = (who, t, sec = 2.6) => { if (G.tk) return; const s = speaker(who); mut = { s, left: sec, full: t }; put(s, t); text.textContent = t; box.classList.add('loud'); place(s); if (s.face) s.face.talk = 1; for (let i = 0; i < 5; i++) blip(s, i * .1); };
  const blip = (s, at = 0) => { const q = TONE[s.tone]; if (!q) return; const f = (s.hz || q[0]) * (.9 + Math.random() * .24); note(f, q[1], q[2], q[3], f * q[4], at); };
  /** Every frame: letters, voices, mouths, and the bubble's place. */
  G.talks = (dt) => {
    if (mut) { mut.left -= dt; place(mut.s); if (mut.s.face) mut.s.face.talk = mut.left > .9 ? .12 : 0; if (mut.left <= 0 || G.w.won) { const m = mut; mut = null; box.className = ''; m.then?.(); } return; }
    const T = G.tk; if (!T) return; T.t += dt; const n = Math.min(T.max, Math.max(T.n, Math.floor(T.t * SPEED))); if (n !== T.n) { for (let i = T.n; i < n; i++) if (i % 2 === 0 && /[가-힣]/.test(T.full[i])) { blip(T.s); break; } T.n = n; text.textContent = T.full.slice(0, n); } const on = T.n < T.max; if (T.s.face && on) T.s.face.talk = .1; box.classList.toggle('done', !on); place(T.s);
    // the friends walk up to the big one and look at it; nobody dozes off meanwhile
    const w = G.w; w.ps.forEach((p, i) => { p.still = Math.min(p.still, 1.5); if (!T.meet) return; const B = w.boss, k = T.ks[i], s = Math.sign(p.x - B.x) || -1, d = clamp(B.x + s * ((T.meet === 'end' ? 3 : 4.2) + i * 1.25), B.A.x0 + .8, B.A.x1 - .8) - p.x; k.l = d < -.22; k.r = d > .22; if (!k.l && !k.r && Math.abs(p.vx) < .5) p.dir = -s; });
  };
  G.then = (f) => (mut ? (mut.then = f) : f());
  // ---- where the story speaks
  const once = (id, lines, then) => { if (!lines || S().told[id]) return then?.(); S().told[id] = 1; G.keep(); G.talk(lines, then); };
  G.prologue = (then) => { document.body.classList.add('dawn'); G.talk(PROLOGUE, () => { document.body.classList.remove('dawn'); S().seen = 1; G.keep(); then(); }); };
  G.finale = (then) => { document.body.classList.add('dawn'); G.talk(FINALE, () => { document.body.classList.remove('dawn'); then(); }); }; G.arrive = (then) => { const w = S().w, way = S().way === 'road' ? 'road' : 'dice', L = ARRIVE[w].filter((l) => !l[2] || l[2] === way); if (!S().told['w' + w]) { S().told[way + w] = 1; once('w' + w, [...(BRIDGE[w] || []), ...L], then); } else { const M = L.filter((l) => l[2]); once(way + w, M.length ? M : null, then); } }; G.clue = (id) => once(id, ROAD[id]);
  /** What happens with a big one: it wakes and speaks, cries out half way, and makes up. */
  G.big = (k) => {
    const w = G.w, Q = BIG[w.L.world]; if (!Q || !G.id) return; const old = S().told['b' + w.L.world], me = G.duo ? G.two[0] : G.who;
    if (k === 'kmeet') G.talk(old ? Q.again : Q.meet, null, 'meet'); else if (k === 'krage' && !old) { G.shout('boss', Q.rage, 2.5); mut.then = () => G.w === w && w.boss.fights && G.shout('me', Q.calm[me], 2); } else if (k === 'kgate' && !old) S().told['b' + w.L.world] = 1, G.keep(), G.talk(Q.end, null, 'end');
  };
};
