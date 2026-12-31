// As many as four far apart in one game. Only the keys travel: all machines take the same steps, each step once everybody's keys for it are known.
// Who opened the room (the first one) stands in the middle: the others are tied to it alone, and it passes on what each of them does.
import { roll, seed, chance } from './chance.js'; import { M } from './sound.js';
const $ = (q) => document.querySelector(q), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STEP = 1000 / 60, VER = 6, MOST = 4, KINDS = ['cloud', 'capy', 'seal', 'duck'], PRE = 'mongle-sky-', LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const lib = () => (window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { s.remove(); no(Error('lib')); }; document.head.append(s); }));
export const online = (G, { load, clean, fresh }) => {
  const box = $('#room'); let peer = null, conn = null, code = '', wantCode = '', tries = 0, lost = 0, pinger = 0, late = 0, epoch = 0;
  /** Those tied to the one who opened the room: in play (the first is 2P), and waiting to come in. */
  let guests = [], queue = [], coming = null;
  const local = (type, a) => G.run(type, a, 0);
  G.now = () => (G.net ? G.net.tick * STEP : performance.now());
  /** Does something a little later, by the game's own clock when two play. */
  G.later = (f, ms) => { if (G.net) G.net.q.push([G.net.tick + Math.ceil(ms / STEP), f]); else setTimeout(f, ms); };
  /** Everything a player does goes through here: at once when alone, otherwise at a step both agree on. */
  G.send = (type, ...a) => { const N = G.net; if (!N) return local(type, a); if (N.out.length < 40) N.out.push([type, ...a]); };
  // ---- the room's own window: it belongs to no game step
  const view = (t, html, B = []) => { box.innerHTML = '<div><h2></h2><div class="tx"></div><div class="row"></div></div>'; box.querySelector('h2').textContent = t; box.querySelector('.tx').innerHTML = html; const R = box.querySelector('.row'); B.forEach(([l, f], i) => { const b = document.createElement('button'); b.textContent = l; b.className = i ? 'soft' : ''; b.onclick = () => f(b); R.append(b); }); box.classList.add('on'); };
  const shut = () => box.classList.remove('on'), toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.toggle('on', !!t); };
  const link = () => location.origin + location.pathname + '?room=' + code;
  const tell = (c, m) => { try { c?.send(m); } catch { /* closing */ } }, all = (m, but) => { for (const g of guests) if (!g.dead && g !== but) tell(g.c, m); if (coming && !coming.dead) tell(coming.c, m); };
  const cutOff = () => { clearInterval(pinger); clearTimeout(late); const L = [conn, ...guests.map((g) => g.c), ...queue.map((g) => g.c), coming?.c], p = peer; conn = peer = coming = null; guests = []; queue = []; M.off = 0; return () => { for (const c of L) try { c?.close(); } catch { /* gone already */ } try { p?.destroy(); } catch { /* gone already */ } }; };
  const drop = () => cutOff()();
  /** Out of the room, back to playing alone. */
  G.leave = (say) => { const was = !!G.net; tell(conn, { m: 'bye' }); all({ m: 'bye' }); for (const g of queue) tell(g.c, { m: 'bye' }); setTimeout(cutOff(), 200); toast(''); if (was) { G.net = null; seed(0); document.body.classList.remove('net'); load(null); G.mode(0); G.lobby(); } if (say) say(); else shut(); };
  const invite = async (b) => { const u = link(); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: '몽글 같이 하자!', url: u }); else { await navigator.clipboard.writeText(u); b.textContent = '복사했어요!'; } } catch (e) { if (e.name !== 'AbortError') { let i = box.querySelector('input'); if (!i) { i = document.createElement('input'); i.className = 'lk'; i.readOnly = true; i.value = u; box.querySelector('.tx').append(i); } i.select(); } } };
  G.room = () => { if (G.net) { const n = G.two.length - G.net.gone.length; return view('우리 방', `<b class="code">${code}</b><p>지금 ${n}명이 함께 있어요. ${n < MOST ? `${MOST - n}명 더 들어올 수 있어요.<br>놀고 있을 때 와도 바로 들어올 수 있어요.` : '모두 모였어요!'}</p>`, [['계속 같이 하기', shut], ...(n < MOST ? [['초대 주소 복사', invite]] : []), ['방에서 나가기', () => G.leave()]]); } view('온라인 같이 하기', '멀리 있는 친구와 한 화면에서 같이 모험해요. <b>네 명까지</b> 할 수 있어요.<br>한 명이 방을 만들고, 다른 친구들이 들어오면 돼요.', [['방 만들기', make], ['친구 방에 들어가기', () => ask()], ['닫기', shut]]); };
  const ask = (note = '') => { view('친구 방에 들어가기', `${note ? `<p class="no">${note}</p>` : ''}<p>친구가 알려 준 여섯 자리 숫자를 적어 주세요.</p><input id="rc" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="000000" aria-label="방 번호">`, [['들어가기', () => { const v = $('#rc').value.replace(/\D/g, ''); if (v.length === 6) join(v); else $('#rc').focus(); }], ['닫기', () => { drop(); shut(); }]]); const i = $('#rc'); i.focus(); i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') box.querySelector('.row button').click(); }; };
  const fail = (t, again) => { drop(); view('연결하지 못했어요', t, [['다시 해 보기', again], ['닫기', shut]]); };
  const WHY = { lib: '인터넷 연결을 확인해 주세요.', 'peer-unavailable': '그 번호의 방이 없어요. 번호가 맞는지, 친구가 방을 열어 두었는지 확인해 주세요.', network: '연결을 도와주는 서버에 닿지 못했어요. 잠시 뒤에 다시 해 주세요.', full: '그 방에는 벌써 네 명이 놀고 있어요.', old: '친구와 게임이 서로 달라요. 모두 새로고침한 뒤 다시 해 주세요.', slow: '친구에게 닿지 못했어요. 회사나 학교 인터넷은 막혀 있을 수 있으니, 다른 인터넷이나 휴대폰으로 해 보세요.' };
  // ---- opening a room, coming into one
  const make = async (keep) => {
    drop(); view('방을 만들고 있어요', '잠깐만 기다려 주세요…', [['그만두기', () => { drop(); shut(); }]]); const mine = (wantCode = keep === true && code ? code : String(100000 + Math.floor(Math.random() * 900000)));
    try { await lib(); } catch { return fail(WHY.lib, make); } if (wantCode !== mine) return; const p = (peer = new window.Peer(PRE + mine));
    p.on('open', () => { if (peer !== p) return; code = mine; tries = 0; if (!G.net) wait(); });
    p.on('error', (e) => { if (peer !== p) return; if (e.type === 'unavailable-id' && tries++ < 6) { setTimeout(() => peer === p && make(keep === true && tries < 5), keep === true ? 2500 : 50); return; } if (G.net || e.type === 'peer-unavailable') return; fail(WHY.network, () => make()); });
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => peer === p && !p.destroyed && p.disconnected && p.reconnect(), 1500); });
    p.on('connection', (c) => { if (peer !== p) return c.close(); hear(c); });
  };
  const wait = () => view('방이 열렸어요!', `<b class="code">${code}</b><p>친구에게 이 번호를 알려 주거나, 초대 주소를 보내 주세요.<br>친구가 들어오면 저절로 시작돼요.</p>`, [['초대 주소 복사', invite], ['그만두기', () => { drop(); shut(); }]]);
  const join = async (v) => {
    drop(); code = wantCode = v; view('친구 방에 들어가는 중', `<b class="code">${v}</b><p>잠깐만 기다려 주세요…</p>`, [['그만두기', () => { wantCode = ''; drop(); shut(); }]]);
    try { await lib(); } catch { return fail(WHY.lib, () => join(v)); } if (wantCode !== v) return; const p = (peer = new window.Peer()); late = setTimeout(() => peer === p && !G.net && fail(WHY.slow, () => join(v)), 25000);
    p.on('open', () => { if (peer !== p) return; const c = p.connect(PRE + v, { reliable: true, serialization: 'json' }); c.on('open', () => { if (peer !== p) return; conn = c; c.send({ m: 'hi', v: VER }); }); hear(c); });
    p.on('error', (e) => { if (peer !== p || G.net) return; clearTimeout(late); fail(WHY[e.type] || WHY.network, () => (e.type === 'peer-unavailable' ? ask() : join(v))); });
  };
  G.join = (v) => view('친구가 불렀어요!', `<b class="code">${v}</b><p>같이 모험하러 갈까요?</p>`, [['같이 하기', () => join(v)], ['혼자 할래요', shut]]);
  // ---- what the others say. It comes from outside, so nothing is taken as it is.
  const hear = (c) => { c.on('data', (d) => { if (d && typeof d === 'object') { try { heard(d, c); } catch (e) { console.error(e); } } }); const gone = () => { if (c === conn) broken(); else lose(c); }; c.on('close', gone); c.on('error', gone); };
  const HOST = ['sync', 'gone', 'come'], whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  /** The keys of the k-th player, up to step d.a. */
  const take = (N, k, d) => { if (!(d.a >= N.their[k]) || d.a > (N.watch ? 1e9 : N.tick + 900) || !Array.isArray(d.e) || d.e.length > 400) return false; for (const e of d.e) if (Array.isArray(e) && e[0] > N.their[k] && e[0] <= d.a && typeof e[1] === 'string' && (k === 0 || !HOST.includes(e[1]))) { const w = e.slice(1, 5); (N.theirs[k][e[0]] ||= []).push(w); if (!N.i && N.snap) N.log.push([e[0], k, w]); } N.their[k] = d.a; return true; };
  const speed = (N, want) => { want = clamp(want, 3, 24); if (N.delay < want) N.delay = want; else if (N.delay > want && ++N.calm > 8) { N.calm = 0; N.delay--; } };
  const heard = (d, c) => {
    const N = G.net;
    if (c === conn) { // a visitor hears only the one who opened the room
      lost = performance.now(); const mine = N && d.g === epoch;
      if (d.m === 'go') { if (d.v !== VER) return fail(WHY.old, G.room); const T = Array.isArray(d.two) ? d.two.filter((k, i, L) => KINDS.includes(k) && L.indexOf(k) === i) : []; if (T.length < 2 || T.length !== d.two.length || !whole(d.i, 1, T.length - 1)) return; begin(d.i, clean(d.save), +d.seed || 1, T, d.g, d.at); }
      else if (d.m === 'wait' && !N) { clearTimeout(late); view('친구들이 놀고 있어요', '한 판이 끝나면 저절로 들어가요. 조금만 기다려 주세요!', [['그만두기', () => { drop(); shut(); }]]); }
      else if (d.m === 'full' || d.m === 'old') fail(WHY[d.m], G.room);
      else if (d.m === 'bye') broken(1);
      else if (d.m === 'p') tell(c, { m: 'q', t: d.t }); else if (d.m === 'q' && N) { const r = performance.now() - d.t; if (r >= 0 && r < 5000) { N.rtt = N.rtt ? N.rtt * .8 + r * .2 : r; speed(N, Math.ceil((N.rtt + clamp(+d.o || 0, 0, 1500)) / 2 / STEP) + 2); } }
      else if (d.m === 'watch' && !N) { if (d.v !== VER) return fail(WHY.old, G.room); const T = Array.isArray(d.two) ? d.two.filter((k, i, L) => KINDS.includes(k) && L.indexOf(k) === i) : []; if (T.length < 2 || T.length > 3 || T.length !== d.two.length || !whole(d.t, 1, 1e9) || !Array.isArray(d.their) || !whole(d.i, T.length, MOST - 1) || d.their.length !== d.i || !d.o) return; watch(d, T); }
      else if (!mine) return;
      else if (d.m === 'log') { if (N.watch && Array.isArray(d.L)) for (const e of d.L) if (Array.isArray(e) && whole(e[0], N.tick, 1e9) && whole(e[1], 0, N.i - 1) && Array.isArray(e[2]) && typeof e[2][0] === 'string') (N.theirs[e[1]][e[0]] ||= []).push(e[2].slice(0, 4)); if (d.end) N.full = 1; }
      else if (d.m === 'i') { if (d.k === N.theirs.length && d.k < MOST && d.k !== N.i) { (N.early ||= []).push(d); return; } if (!whole(d.k, 0, N.theirs.length - 1) || d.k === N.i || !take(N, d.k, d)) return; if (!d.k) { N.at[0] = +d.t || 0; N.when[0] = performance.now(); } }
      else if (d.m === 'late') { N.calm = 0; N.delay = Math.min(24, N.delay + 1); }
      else if (d.m === 'away') { if (whole(d.k, 0, MOST - 1)) N.away[d.k] = !!d.on; }
      else if (d.m === 'gone') { if (whole(d.k, 1, G.two.length - 1) && d.k !== N.i) { N.their[d.k] = Infinity; hello('친구 한 명이 집에 갔어요'); } }
      else if (d.m === 'h') check(d.t, d.h);
      return;
    }
    if (conn || !peer) return; const g = guests.find((q) => q.c === c), w = queue.find((q) => q.c === c) || (coming?.c === c ? coming : null); if (g) g.lost = performance.now(); else if (w) w.lost = performance.now();
    if (d.m === 'hi' && !g && !w) { if (d.v !== VER) return tell(c, { m: 'old' }); if (guests.filter((q) => !q.dead).length + queue.length + (coming ? 1 : 0) >= MOST - 1) { tell(c, { m: 'full' }); setTimeout(() => c.close(), 500); return; } queue.push({ c, lost: performance.now(), rtt: 0, at: 0, when: performance.now() }); tell(c, { m: 'wait' }); admit(); }
    else if (d.m === 'p') tell(c, { m: 'q', t: d.t, o: Math.max(0, ...guests.filter((q) => q !== g && !q.dead).map((q) => q.rtt)) });
    else if (d.m === 'bye') lose(c);
    else if (w && w === coming) { if (d.g !== epoch) return; if (d.m === 'ready' && !w.sent && N && G.two.length < MOST) { w.sent = 1; G.send('come', KINDS.find((k) => !G.two.includes(k))); } else if (w.sent && ['i', 'h', 'away', 'late'].includes(d.m) && w.buf.length < 4000) w.buf.push(d); }
    else if (d.m === 'q' && N && g) { const r = performance.now() - d.t; if (r >= 0 && r < 5000) { g.rtt = g.rtt ? g.rtt * .8 + r * .2 : r; N.rtt = Math.max(...guests.map((q) => (q.dead ? 0 : q.rtt))); speed(N, Math.ceil(N.rtt / 2 / STEP) + 2); } }
    else if (!N || !g || g.dead || d.g !== epoch) return;
    else if (d.m === 'i') { const k = guests.indexOf(g) + 1; if (!take(N, k, d)) return; N.at[k] = +d.t || 0; N.when[k] = performance.now(); all({ m: 'i', g: epoch, k, a: d.a, e: d.e }, g); }
    else if (d.m === 'late') { if (d.k === 0) { N.calm = 0; N.delay = Math.min(24, N.delay + 1); } else if (whole(d.k, 1, guests.length)) tell(guests[d.k - 1].c, { m: 'late', g: epoch }); }
    else if (d.m === 'away') { const k = guests.indexOf(g) + 1; N.away[k] = !!d.on; all({ m: 'away', g: epoch, k, on: !!d.on }, g); }
    else if (d.m === 'h') check(d.t, d.h);
  };
  /** One of the visitors is no longer there. The others play on without it; at the next stop the places are given anew. */
  const lose = (c) => {
    if (queue.some((q) => q.c === c)) { queue = queue.filter((q) => q.c !== c); return; } if (coming?.c === c) { if (coming.sent) coming.dead = 1; else coming = null; return; } const N = G.net, k = guests.findIndex((q) => q.c === c) + 1; if (!k || guests[k - 1].dead || !N) return; guests[k - 1].dead = 1; if (guests.every((q) => q.dead) && !queue.length) return broken(1);
    N.their[k] = Infinity; all({ m: 'gone', g: epoch, k }); G.send('gone', k); hello('친구 한 명이 집에 갔어요');
  };
  /** Lets in who waits, and closes the gap of who left, whenever nothing is going on. */
  const admit = () => {
    if (!peer || conn) return; const N = G.net, holes = guests.some((q) => q.dead); if ((!queue.length && !holes && !coming) || coming?.sent) return;
    if (N) { const over = G.box && (G.w.won || G.w.game?.over), idle = G.scene === 'title' || (G.scene === 'map' && !G.busy && !G.box && !N.enter); if (G.tk || !(idle || (over && holes))) { if (!coming && queue.length && N.snap && G.two.length < MOST && (G.scene === 'road' || G.scene === 'play')) lead(N, queue.shift()); return; } }
    if (coming) { queue.unshift(coming); coming = null; }
    const map = N && G.scene !== 'title', keep = [0, ...guests.map((q, i) => (q.dead ? 0 : i + 1)).filter(Boolean)], S = G.S(), T = N ? keep.map((k) => G.two[k]) : [G.who]; for (const k of ['own', 'pow']) S[k] = [0, 1, 2, 3].map((i) => (i < keep.length ? S[k][keep[i]] || 0 : 0));
    const want = N ? [] : [G.two[1]]; for (let i = 0; i < queue.length; i++) T.push([...want, 'duck', 'cloud', 'capy', 'seal'].find((k) => !T.includes(k))); guests = [...guests.filter((q) => !q.dead), ...queue]; queue = []; if (T.length < 2) return broken(1);
    const no = 1 + Math.floor(Math.random() * 2e9), save = JSON.parse(JSON.stringify(S)), at = map ? 'map' : '', g = epoch + 1; guests.forEach((q, i) => { q.at = 0; q.when = performance.now(); tell(q.c, { m: 'go', v: VER, save, seed: no, two: T, i: i + 1, g, at }); }); begin(0, clean(save), no, T, g, at);
  };
  /** While the others play: how their road began and every key since then. The newcomer runs after them, unseen, until it has caught up. */
  const lead = (N, q) => { coming = q; q.lost = performance.now(); q.buf = []; q.sent = 0; q.dead = 0; tell(q.c, { m: 'watch', v: VER, g: epoch, ...N.snap, i: G.two.length, their: N.their.map((a, k) => (k ? (a === Infinity ? -1 : a) : N.sent)), left: guests.map((g, i) => (g.dead ? i + 1 : 0)).filter(Boolean) }); const L = N.log.filter((e) => e[0] >= N.snap.t); for (let i = 0; i <= L.length; i += 150) tell(q.c, { m: 'log', g: epoch, L: L.slice(i, i + 150), end: i + 150 > L.length ? 1 : 0 }); };
  const watch = (d, T) => {
    clearTimeout(late); epoch = whole(d.g, 1, 1e9) ? d.g : 1; load(clean(d.save), true); fresh(); const now = performance.now(), n = d.i, each = (f) => Array.from({ length: n }, f); G.net = { i: n, watch: 1, tick: d.t - 1, real: 0, their: d.their.map((a) => (a === -1 ? Infinity : +a || 0)), mine: {}, theirs: each(() => ({})), out: [], sent: 0, pack: [], q: [], delay: 8, rtt: 0, hash: {}, far: {}, stall: 0, slow: 0, calm: 0, wrong: 0, at: each(() => 0), when: each(() => now), away: [], gone: Array.isArray(d.gone) ? d.gone.filter((k) => whole(k, 1, n - 1)) : [], enter: d.enter };
    if (!Array.isArray(d.enter) || !['road', 'game'].includes(d.enter[0]) || !Array.isArray(d.enter[1]) || !/^[\w.-]{1,16}$/.test(d.enter[1][0])) { G.net = null; return fail(WHY.slow, G.room); }
    M.off = 1; G.duo = 1; G.two = [...T]; G.who = T[0]; G.unsnap(d.o); chance(d.s); document.body.classList.add('net'); lost = now; view('친구들에게 가는 중…', '금방 도착해요!', [['그만두기', () => G.leave()]]);
    clearInterval(pinger); pinger = setInterval(() => { const t = performance.now(); if (conn) tell(conn, { m: 'p', t }); if (t - lost > 20000) broken(); }, 1000);
  };
  const LATER = 40;
  /** The step in which the newcomer is there for everybody. Its first keys can count a little later, so nobody has to wait for them. */
  const enter = (N, kind) => {
    if (!KINDS.includes(kind) || G.two.includes(kind) || G.two.length >= MOST) return; const k = G.two.length, now = performance.now(), me = N.watch && k === N.i; G.come(kind); if (N.watch && !me) return; N.theirs.push({}); N.at.push(N.tick); N.when.push(now); N.their.push(me ? Infinity : N.tick + LATER);
    if (me) { N.watch = 0; M.off = 0; N.sent = N.tick + LATER; N.told = N.sent; N.real = 0; N.out = []; N.at[0] = N.at[0] || N.tick; shut(); hello(`어서 와요! 나는 ${k + 1}P예요`); } else hello(`${k + 1}P 친구가 왔어요!`);
    for (const d of N.early || []) take(N, k, d); N.early = null;
    if (!N.i) { const q = coming || { c: null, dead: 1, buf: [], rtt: 0 }; coming = null; const dead = q.dead; Object.assign(q, { dead: 0, lost: now, at: N.tick, when: now, rtt: q.rtt || 0 }); guests.push(q); for (const d of q.buf.splice(0)) heard(d, q.c); if (dead) lose(q.c); }
  };
  const begin = (i, save, no, two, g, at) => {
    const N0 = G.net, now = performance.now(), many = two.map(() => 0); clearTimeout(late); epoch = whole(g, 1, 1e9) ? g : 1; load(save, i > 0); fresh(); seed(no); G.net = { i, tick: 0, real: 0, their: two.map((_, k) => (k === i ? Infinity : 0)), mine: {}, theirs: two.map(() => ({})), out: [], sent: 0, pack: [], q: [], delay: N0?.delay || 6, rtt: N0?.rtt || 0, hash: {}, far: {}, stall: 0, slow: 0, calm: 0, wrong: 0, at: [...many], when: two.map(() => now), away: [], gone: [] }; G.duo = 1; G.two = [...two]; G.who = two[0]; G.turn = 0; G.turnP = 0; document.body.classList.add('net'); shut(); if (at === 'map') G.map(); else G.lobby(); toast(''); lost = now; hello(at === 'map' ? `이제 ${two.length}명이에요` : i && !N0 ? '방에 들어왔어요!' : '친구가 왔어요!');
    clearInterval(pinger); pinger = setInterval(() => { const t = performance.now(), m = { m: 'p', t }; if (conn) { tell(conn, m); if (t - lost > 20000) broken(); } else { all(m); for (const q of [...guests, ...queue, ...(coming ? [coming] : [])]) if (!q.dead && t - q.lost > 20000 && (q === coming || guests.includes(q))) lose(q.c); } }, 1000);
  };
  let hi = 0; const hello = (t) => { const e = $('#toast2'); e.textContent = t; e.classList.add('on'); clearTimeout(hi); hi = setTimeout(() => e.classList.remove('on'), 3200); };
  G.hello = hello;
  const broken = (bye) => { const host = G.net ? G.net.i === 0 : false, c = code; if (!G.net) { if (conn) fail(bye ? '친구가 방을 닫았어요.' : WHY.slow, () => join(c)); return; } G.leave(() => view(bye ? '친구들이 방에서 나갔어요' : '친구와 연결이 끊겼어요', host ? '깬 길과 물방울은 잘 저장되어 있어요.' : '친구 방이 아직 열려 있으면 다시 들어갈 수 있어요.', [[host ? '방 다시 열기' : '다시 들어가기', () => { code = c; host ? make(true) : join(c); }], ['혼자 하기', shut]])); };
  // ---- the steps
  const print = () => { let h = 7; const add = (v) => { const s = typeof v === 'number' ? v.toFixed(6) : String(v); for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; }, w = G.w; add(G.scene); add(G.id || ''); add(G.S().n); add(G.tk ? G.tk.i : -1); add(G.box ? G.box.id : -1); for (const p of w.ps) for (const k of ['x', 'y', 'vx', 'vy', 'hp', 'dir']) add(p[k]); for (const f of w.foes) { add(f.x); add(f.y); add(f.st); } add(w.shots.length); add(w.items.length); add(w.n); if (w.boss) { add(w.boss.x); add(w.boss.y); add(w.boss.hp); add(w.boss.st); } if (w.game) { add(w.game.left); w.game.score.forEach(add); } return h; };
  const check = (t, h) => { const N = G.net; if (!whole(t, 1, 1e9)) return; if (N.hash[t] === undefined) { if (t > N.tick) (N.far[t] ||= []).push(h); return; } if (N.hash[t] !== h) { N.wrong++; console.warn('두 화면이 달라요', t); if (N.i === 0 && !N.fix) { N.fix = 1; G.send('sync', JSON.parse(JSON.stringify(G.S())), 1 + Math.floor(Math.random() * 2e9)); } } };
  const out = (m) => { m.g = epoch; if (conn) tell(conn, m); else { m.k = 0; all(m); } };
  const flush = (N) => { if (N.watch) return; let any = 0; while (N.sent < N.tick + N.delay) { N.sent++; if (N.out.length) { const L = N.out.splice(0); N.mine[N.sent] = L; for (const e of L) { N.pack.push([N.sent, ...e]); if (!N.i && N.snap) N.log.push([N.sent, 0, e]); } any = 1; } } if (any || N.sent - (N.told || 0) >= 2) { N.told = N.sent; out({ m: 'i', a: N.sent, t: N.tick, e: N.pack }); N.pack = []; } };
  /** One step of everybody's game. */
  const one = (N, skip) => {
    const t = ++N.tick; if (N.enter) { const [k, a] = N.enter; if (!N.i) { N.snap = { t, save: JSON.parse(JSON.stringify(G.S())), s: chance(), o: G.snap(), two: [...G.two], gone: [...N.gone], enter: [k, a] }; N.log = []; for (const [H, i] of [[N.mine, 0], ...N.theirs.map((H, i) => [H, i]).slice(1)]) for (const q in H) for (const e of H[q]) N.log.push([+q, i, e]); } N.enter = null; G[k].now(...a); }
    G.two.map((_, i) => { const H = i === N.i ? N.mine : N.theirs[i], L = H[t]; delete H[t]; return L; }).forEach((L, i) => { for (const [type, ...a] of L || []) if (i === 0 || !HOST.includes(type)) { if (type === 'come') enter(N, a[0]); else G.run(type, a, i); } });
    const due = N.q.filter((o) => o[0] <= t); if (due.length) { N.q = N.q.filter((o) => o[0] > t); due.forEach((o) => o[1]()); }
    flush(N); G.view.skip = skip(); G.tick(1 / 60); G.view.skip = 0; if (t % 60 === 0 && !N.watch) { N.hash[t] = print(); delete N.hash[t - 900]; out({ m: 'h', t, h: N.hash[t] }); for (const h of N.far[t] || []) check(t, h); delete N.far[t]; }
  };
  /** The newcomer, running after the others. */
  const follow = (N) => { if (!N.full) return; const end = performance.now() + 40, ready = () => Math.min(...N.their); while (G.net === N && N.watch && N.tick + 1 <= ready() && performance.now() < end) one(N, () => 1); if (G.net === N && N.watch && ready() - N.tick < 30 && !N.asked) { N.asked = 1; out({ m: 'ready' }); } };
  /** Every picture: as many steps as time asks for and all sides allow. */
  G.steer = (dt) => {
    if (!conn) admit(); const N = G.net; if (N.watch) return follow(N); flush(N); const now = performance.now(), who = N.i ? [0] : guests.map((q, i) => (q.dead ? 0 : i + 1)).filter(Boolean), ready = () => Math.min(...N.their); let lead = 0; for (const k of who) lead += N.tick - (N.at[k] + (now - N.when[k] + (N.i ? N.rtt : guests[k - 1].rtt) / 2) / STEP); lead /= who.length || 1; N.real = Math.min(120, N.real + dt * 1000 * (lead > 1.5 ? .95 : lead < -1.5 ? 1.05 : 1)); if (lead < -20) N.real = Math.min(120, N.real + STEP * 2); let n = 0;
    while (G.net === N && N.real >= STEP && n < 7) {
      if (N.tick + 1 > ready()) break; N.real -= STEP; n++; one(N, () => N.real >= STEP && N.tick + 1 <= ready() && n < 6);
    }
    if (G.net !== N) return; const k = N.their.findIndex((a) => a < N.tick + 1); if (N.real >= STEP && !n) { N.stall += dt; N.slow += dt; if (N.slow > .12 && k >= 0 && !N.away[k]) { N.slow = 0; if (conn) out({ m: 'late', k }); else tell(guests[k - 1]?.c, { m: 'late', g: epoch }); } } else if (n) N.stall = 0; toast(N.stall > .8 ? (N.away[k] ? '친구가 잠깐 다른 창을 보고 있어요' : '친구를 기다리고 있어요…') : '');
  };
  G.sync = (save, no) => { const c = clean(save); load(c, G.net.i > 0); seed(+no || 1); G.net.q = []; G.net.snap = null; G.net.enter = null; G.net.fix = 0; G.net.hash = {}; G.net.far = {}; G.duo = 1; fresh(); G.busy = 0; if (G.S().seen) G.map(); else G.lobby(); hello('두 화면을 다시 맞췄어요'); };
  addEventListener('visibilitychange', () => { if (G.net) out({ m: 'away', on: document.hidden }); }); addEventListener('pagehide', () => { tell(conn, { m: 'bye' }); all({ m: 'bye' }); });
  $('#online').onclick = () => G.room();
  { const v = new URLSearchParams(location.search).get('room'); G.called = /^\d{6}$/.test(v || '') ? v : ''; }
};
