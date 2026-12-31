// Two far apart in one game. Only the keys travel: both machines take the same steps, each step once both know what both did in it.
import { roll, seed } from './chance.js';
const $ = (q) => document.querySelector(q), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STEP = 1000 / 60, VER = 1, PRE = 'mongle-sky-', LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const lib = () => (window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { s.remove(); no(Error('lib')); }; document.head.append(s); }));
export const online = (G, { load, clean, fresh }) => {
  const box = $('#room'); let peer = null, conn = null, code = '', wantCode = '', tries = 0, lost = 0, pinger = 0;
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
  const drop = () => { clearInterval(pinger); const c = conn, p = peer; conn = peer = null; try { c?.close(); } catch { /* gone already */ } try { p?.destroy(); } catch { /* gone already */ } };
  /** Out of the room, back to playing alone. */
  G.leave = (say) => { const was = !!G.net; try { conn?.send({ m: 'bye' }); } catch { /* no longer there */ } const c = conn, p = peer; conn = peer = null; clearInterval(pinger); setTimeout(() => { try { c?.close(); } catch { /* */ } try { p?.destroy(); } catch { /* */ } }, 200); toast(''); if (was) { G.net = null; seed(0); document.body.classList.remove('net'); load(null); G.mode(0); G.lobby(); } if (say) say(); else shut(); };
  G.room = () => { if (G.net) return view('방에서 나갈까요?', '친구와의 놀이를 끝내고 혼자 하기로 돌아가요.', [['계속 같이 하기', shut], ['나가기', () => G.leave()]]); view('온라인 둘이 하기', '멀리 있는 친구와 한 화면에서 같이 모험해요.<br>한 명이 방을 만들고, 다른 한 명이 들어오면 돼요.', [['방 만들기', make], ['친구 방에 들어가기', () => ask()], ['닫기', shut]]); };
  const ask = (note = '') => { view('친구 방에 들어가기', `${note ? `<p class="no">${note}</p>` : ''}<p>친구가 알려 준 여섯 자리 숫자를 적어 주세요.</p><input id="rc" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="000000" aria-label="방 번호">`, [['들어가기', () => { const v = $('#rc').value.replace(/\D/g, ''); if (v.length === 6) join(v); else $('#rc').focus(); }], ['닫기', () => { drop(); shut(); }]]); const i = $('#rc'); i.focus(); i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') box.querySelector('.row button').click(); }; };
  const fail = (t, again) => { drop(); view('연결하지 못했어요', t, [['다시 해 보기', again], ['닫기', shut]]); };
  const WHY = { lib: '인터넷 연결을 확인해 주세요.', 'peer-unavailable': '그 번호의 방이 없어요. 번호가 맞는지, 친구가 방을 열어 두었는지 확인해 주세요.', network: '연결을 도와주는 서버에 닿지 못했어요. 잠시 뒤에 다시 해 주세요.', full: '그 방에는 벌써 두 명이 놀고 있어요.', old: '두 사람의 게임이 서로 달라요. 둘 다 새로고침한 뒤 다시 해 주세요.', slow: '친구에게 닿지 못했어요. 회사나 학교 인터넷은 막혀 있을 수 있으니, 다른 인터넷이나 휴대폰으로 해 보세요.' };
  // ---- opening a room, coming into one
  const make = async (keep) => {
    drop(); view('방을 만들고 있어요', '잠깐만 기다려 주세요…', [['그만두기', () => { drop(); shut(); }]]); const mine = (wantCode = keep === true && code ? code : String(100000 + Math.floor(Math.random() * 900000)));
    try { await lib(); } catch { return fail(WHY.lib, make); } if (wantCode !== mine) return; const p = (peer = new window.Peer(PRE + mine));
    p.on('open', () => { if (peer !== p) return; code = mine; tries = 0; if (!G.net) wait(); });
    p.on('error', (e) => { if (peer !== p) return; if (e.type === 'unavailable-id' && tries++ < 6) { setTimeout(() => peer === p && make(keep === true && tries < 5), keep === true ? 2500 : 50); return; } if (G.net || e.type === 'peer-unavailable') return; fail(WHY.network, () => make()); });
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => peer === p && !p.destroyed && p.disconnected && p.reconnect(), 1500); });
    p.on('connection', (c) => { c.on('open', () => { if (peer !== p) return c.close(); if (conn || G.net) { c.send({ m: 'full' }); setTimeout(() => c.close(), 500); return; } conn = c; }); hear(c); });
  };
  const wait = () => view('방이 열렸어요!', `<b class="code">${code}</b><p>친구에게 이 번호를 알려 주거나, 초대 주소를 보내 주세요.<br>친구가 들어오면 저절로 시작돼요.</p>`, [['초대 주소 복사', async (b) => { const u = link(); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: '몽글 같이 하자!', url: u }); else { await navigator.clipboard.writeText(u); b.textContent = '복사했어요!'; } } catch (e) { if (e.name !== 'AbortError') { let i = box.querySelector('input'); if (!i) { i = document.createElement('input'); i.className = 'lk'; i.readOnly = true; i.value = u; box.querySelector('.tx').append(i); } i.select(); } } }], ['그만두기', () => { drop(); shut(); }]]);
  const join = async (v) => {
    drop(); code = wantCode = v; view('친구 방에 들어가는 중', `<b class="code">${v}</b><p>잠깐만 기다려 주세요…</p>`, [['그만두기', () => { wantCode = ''; drop(); shut(); }]]);
    try { await lib(); } catch { return fail(WHY.lib, () => join(v)); } if (wantCode !== v) return; const p = (peer = new window.Peer()), late = setTimeout(() => peer === p && !G.net && fail(WHY.slow, () => join(v)), 25000);
    p.on('open', () => { if (peer !== p) return; const c = p.connect(PRE + v, { reliable: true, serialization: 'json' }); c.on('open', () => { if (peer !== p) return; conn = c; c.send({ m: 'hi', v: VER }); }); hear(c); });
    p.on('error', (e) => { if (peer !== p || G.net) return; clearTimeout(late); fail(WHY[e.type] || WHY.network, () => (e.type === 'peer-unavailable' ? ask() : join(v))); });
  };
  G.join = (v) => view('친구가 불렀어요!', `<b class="code">${v}</b><p>같이 모험하러 갈까요?</p>`, [['같이 하기', () => join(v)], ['혼자 할래요', shut]]);
  // ---- what the other one says. It comes from outside, so nothing is taken as it is.
  const hear = (c) => { c.on('data', (d) => { if (d && typeof d === 'object') { try { heard(d, c); } catch (e) { console.error(e); } } }); const gone = () => { if (c === conn) broken(); }; c.on('close', gone); c.on('error', gone); };
  const heard = (d, c) => {
    if (c !== conn) { if (conn || !['full'].includes(d.m)) return; } const N = G.net; lost = performance.now();
    if (d.m === 'hi' && peer && !N) { if (d.v !== VER) { c.send({ m: 'old' }); return; } const seedNo = 1 + Math.floor(Math.random() * 2e9), save = G.S(), two = [G.who, G.two[1] === G.who ? null : G.two[1]]; if (!two[1]) two[1] = two[0] === 'duck' ? 'cloud' : 'duck'; c.send({ m: 'go', v: VER, save, seed: seedNo, two }); begin(0, clean(save), seedNo, two); }
    else if (d.m === 'go' && !N) { if (d.v !== VER) return fail(WHY.old, G.room); begin(1, clean(d.save), +d.seed || 1, ['cloud', 'capy', 'seal', 'duck'].includes(d.two?.[0]) && ['cloud', 'capy', 'seal', 'duck'].includes(d.two?.[1]) && d.two[0] !== d.two[1] ? d.two : ['cloud', 'duck']); }
    else if (d.m === 'full' || d.m === 'old') fail(WHY[d.m], G.room);
    else if (d.m === 'bye') broken(1);
    else if (d.m === 'p') c.send({ m: 'q', t: d.t }); else if (d.m === 'q' && N) { const r = performance.now() - d.t; if (r >= 0 && r < 5000) { N.rtt = N.rtt ? N.rtt * .8 + r * .2 : r; const want = clamp(Math.ceil(N.rtt / 2 / STEP) + 2, 3, 16); if (N.delay < want) N.delay = want; else if (N.delay > want && ++N.calm > 8) { N.calm = 0; N.delay--; } } }
    else if (!N) return;
    else if (d.m === 'i') { if (!(d.a >= N.their) || d.a > N.tick + 600 || !Array.isArray(d.e) || d.e.length > 400) return; for (const e of d.e) if (Array.isArray(e) && e[0] > N.their && e[0] <= d.a && typeof e[1] === 'string' && (e[1] !== 'sync' || N.i === 1)) (N.theirs[e[0]] ||= []).push(e.slice(1, 5)); N.their = d.a; N.peerAt = +d.t || 0; N.peerWhen = performance.now(); }
    else if (d.m === 'late') { N.calm = 0; N.delay = Math.min(20, N.delay + 1); }
    else if (d.m === 'away') N.away = !!d.on;
    else if (d.m === 'h') { N.hash[d.t] === undefined ? (N.far[d.t] = d.h) : check(d.t, d.h); }
  };
  const begin = (i, save, no, two) => {
    clearTimeout(0); load(save, i === 1); fresh(); seed(no); G.net = { i, tick: 0, real: 0, their: 0, mine: {}, theirs: {}, out: [], sent: 0, pack: [], q: [], delay: 6, rtt: 0, hash: {}, far: {}, stall: 0, slow: 0, calm: 0, wrong: 0, peerAt: 0, peerWhen: performance.now(), away: false }; G.duo = 1; G.two = [...two]; G.who = two[0]; G.turn = 0; G.turnP = 0; document.body.classList.add('net'); shut(); G.lobby(); toast(''); lost = performance.now(); hello(i ? '친구 방에 들어왔어요! 나는 2P예요' : '친구가 왔어요! 나는 1P예요');
    clearInterval(pinger); pinger = setInterval(() => { if (!conn) return; try { conn.send({ m: 'p', t: performance.now() }); } catch { /* closing */ } if (performance.now() - lost > 20000) broken(); }, 1000);
  };
  let hi = 0; const hello = (t) => { const e = $('#toast2'); e.textContent = t; e.classList.add('on'); clearTimeout(hi); hi = setTimeout(() => e.classList.remove('on'), 3200); };
  const broken = (bye) => { const host = G.net ? G.net.i === 0 : false, c = code; if (!conn && !G.net) return; const was = !!G.net; if (!was) { conn = null; return; } G.leave(() => view(bye ? '친구가 방에서 나갔어요' : '친구와 연결이 끊겼어요', host ? '깬 길과 물방울은 잘 저장되어 있어요.' : '친구 방이 아직 열려 있으면 다시 들어갈 수 있어요.', [[host ? '방 다시 열기' : '다시 들어가기', () => { code = c; host ? make(true) : join(c); }], ['혼자 하기', shut]])); };
  // ---- the steps
  const print = () => { let h = 7; const add = (v) => { const s = typeof v === 'number' ? v.toFixed(6) : String(v); for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; }, w = G.w; add(G.scene); add(G.id || ''); add(G.S().n); add(G.tk ? G.tk.i : -1); add(G.box ? G.box.id : -1); for (const p of w.ps) for (const k of ['x', 'y', 'vx', 'vy', 'hp', 'dir']) add(p[k]); for (const f of w.foes) { add(f.x); add(f.y); add(f.st); } add(w.shots.length); add(w.items.length); add(w.n); if (w.boss) { add(w.boss.x); add(w.boss.y); add(w.boss.hp); add(w.boss.st); } if (w.game) { add(w.game.left); w.game.score.forEach(add); } return h; };
  const check = (t, far) => { const N = G.net; if (N.hash[t] !== far) { N.wrong++; console.warn('두 화면이 달라요', t); if (N.i === 0 && !N.fix) { N.fix = 1; G.send('sync', JSON.parse(JSON.stringify(G.S())), 1 + Math.floor(Math.random() * 2e9)); } } delete N.hash[t]; delete N.far[t]; };
  const flush = (N) => { let any = 0; while (N.sent < N.tick + N.delay) { N.sent++; if (N.out.length) { const L = N.out.splice(0); N.mine[N.sent] = L; for (const e of L) N.pack.push([N.sent, ...e]); any = 1; } } if (any || N.sent - (N.told || 0) >= 2) { N.told = N.sent; try { conn?.send({ m: 'i', a: N.sent, t: N.tick, e: N.pack }); } catch { /* closing */ } N.pack = []; } };
  /** Every picture: as many steps as time asks for and both sides allow. */
  G.steer = (dt) => {
    const N = G.net; flush(N); const lead = N.tick - (N.peerAt + (performance.now() - N.peerWhen + N.rtt / 2) / STEP); N.real = Math.min(120, N.real + dt * 1000 * (lead > 1.5 ? .95 : lead < -1.5 ? 1.05 : 1)); if (lead < -20) N.real = Math.min(120, N.real + STEP * 2); let n = 0;
    while (G.net === N && N.real >= STEP && n < 7) {
      if (N.tick + 1 > N.their) break; N.tick++; N.real -= STEP; n++; const t = N.tick, both = N.i ? [N.theirs[t], N.mine[t]] : [N.mine[t], N.theirs[t]]; delete N.mine[t]; delete N.theirs[t];
      both.forEach((L, i) => { for (const [type, ...a] of L || []) if (type === 'sync' ? i === 0 : 1) G.run(type, a, i); }); const due = N.q.filter((o) => o[0] <= t); if (due.length) { N.q = N.q.filter((o) => o[0] > t); due.forEach((o) => o[1]()); }
      flush(N); G.view.skip = N.real >= STEP && N.tick + 1 <= N.their && n < 6; G.tick(1 / 60); G.view.skip = 0; if (t % 60 === 0) { N.hash[t] = print(); try { conn?.send({ m: 'h', t, h: N.hash[t] }); } catch { /* closing */ } if (N.far[t] !== undefined) check(t, N.far[t]); }
    }
    if (G.net !== N) return; if (N.real >= STEP && !n) { N.stall += dt; N.slow += dt; if (N.slow > .12 && !N.away) { N.slow = 0; try { conn?.send({ m: 'late' }); } catch { /* closing */ } } } else if (n) N.stall = 0; toast(N.stall > .8 ? (N.away ? '친구가 잠깐 다른 창을 보고 있어요' : '친구를 기다리고 있어요…') : '');
  };
  G.sync = (save, no) => { const c = clean(save); load(c, G.net.i === 1); seed(+no || 1); G.net.q = []; G.net.fix = 0; G.net.hash = {}; G.net.far = {}; G.duo = 1; fresh(); G.busy = 0; if (G.S().seen) G.map(); else G.lobby(); hello('두 화면을 다시 맞췄어요'); };
  addEventListener('visibilitychange', () => { if (G.net) try { conn?.send({ m: 'away', on: document.hidden }); } catch { /* closing */ } }); addEventListener('pagehide', () => { try { conn?.send({ m: 'bye' }); } catch { /* closing */ } });
  $('#online').onclick = () => G.room();
  { const v = new URLSearchParams(location.search).get('room'); G.called = /^\d{6}$/.test(v || '') ? v : ''; }
};
