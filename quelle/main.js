// ---------- Spielablauf ----------
{
const $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d');
const store = (s, k, v) => { try { if (v === undefined) return JSON.parse(s.getItem('kk.' + k)); s.setItem('kk.' + k, JSON.stringify(v)); } catch (e) { return null; } };
const LS = (k, v) => { try { return store(localStorage, k, v); } catch (e) { return null; } }, SS = (k, v) => { try { return store(sessionStorage, k, v); } catch (e) { return null; } };
const calmMotion = matchMedia('(prefers-reduced-motion:reduce)').matches, TURN = 45;
const rid = () => Math.random().toString(36).slice(2, 10);
const me = { p: SS('pid') || rid(), nm: LS('name') || '', sp: LS('kind') ?? Math.floor(Math.random() * 6) }; SS('pid', me.p);
const BOTS = ['Knirps', 'Rumpel', 'Zwack', 'Mopsi', 'Bolle', 'Fussel'];

// g = Spielbeschreibung, log = alle Züge. Daraus ergibt sich der komplette Spielstand.
let g = null, S = null, log = [], done = 0, mode = 'demo', turnAt = 0, sentTurn = -1, aim = { w: 0, a: 45, p: 60, x: 0, fuel: 100 }, aimTurn = -1, overShown = false, botPlan = null;
let net = null, code = null, creator = false, joinedAt = 0, grace = 0, lastTick = Date.now(), cfg = { map: -1, bots: 0, skill: 1, tm: false }, humans = 2, lastPub = '', gone = new Map();

// ---------- Ton ----------
let ac = null, mute = LS('mute') || false;
const wake = () => { if (mute) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) {} };
addEventListener('pointerdown', wake, true); addEventListener('pointerup', wake, true);
function tone(f0, f1, dur, type = 'square', vol = .12, at = 0) {
  if (!ac || mute || mode === 'demo' || ac.state !== 'running') return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + dur);
}
let nb = null;
function noise(dur, f0, f1, vol) {
  if (!ac || mute || mode === 'demo' || ac.state !== 'running') return; const t = ac.currentTime;
  if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = nb; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(v).connect(ac.destination); s.start(t); s.stop(t + dur);
}

// ---------- Kamera ----------
const cam = { x: 700, y: 650, z: .7, tx: 700, ty: 650, tz: .7, wide: false, shake: 0 };
let VW = 1, VH = 1, DPR = 1, FX = [], TXT = [], T0 = 0, kick = [], crateDrop = 0;
function size() { const r = cv.getBoundingClientRect(); VW = Math.max(1, r.width); VH = Math.max(1, r.height); DPR = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); if (S) { cam.tz = baseZ(); } }
const wideZ = () => VW / (S.W + 60), baseZ = () => Math.max(.3, Math.min(1.25, cam.wide ? wideZ() : VW / (VW < 560 ? 720 : 1150)));
const ro = new ResizeObserver(size); ro.observe(cv);
const sx = x => (x - cam.x) * cam.z + VW / 2, sy = y => (y - cam.y) * cam.z + VH / 2, wx = x => (x - VW / 2) / cam.z + cam.x, wy = y => (y - VH / 2) / cam.z + cam.y;
function look(x, y) { cam.tx = x; cam.ty = y; }
function camStep(dt) {
  const k = 1 - Math.pow(.002, dt); cam.z += (cam.tz - cam.z) * k; const hw = VW / 2 / cam.tz, hh = VH / 2 / cam.tz;
  cam.tx = S.W + 160 < hw * 2 ? S.W / 2 : E.clamp(cam.tx, hw - 80, S.W + 80 - hw); cam.ty = Math.min(cam.ty, 1030 - hh);
  cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; cam.shake *= Math.pow(.01, dt);
}

// ---------- Start, Züge, Ablauf ----------
const nameOf = i => g.seats[i].nm, active = () => S.act, idle = () => S && S.phase === 'aim' && done === log.length;
const isMine = i => mode !== 'demo' && !g.seats[i].bot && (mode === 'local' || g.seats[i].p === me.p);
const myTurn = () => idle() && isMine(active()) && sentTurn !== done;
function begin(ng, nlog = [], m = mode) {
  g = ng; log = nlog.slice(); done = 0; mode = m; S = E.create(g); sentTurn = -1; aimTurn = -1; overShown = false; botPlan = null; FX = []; TXT = []; kick = []; gone.clear();
  while (done < log.length - 1 && S.phase !== 'over') { E.act(S, log[done++]); E.finish(S); }
  cam.wide = false; cam.tz = baseZ(); const T = S.tanks[S.act]; look(T.x, T.y - 90);
  if (mode !== 'demo') { show(null); $('hud').hidden = $('panel').hidden = false; $('end').hidden = true; setTimeout(size, 0); }
  turnAt = Date.now(); weapUI();
}
function pump() {
  while (S.phase === 'aim' && done < log.length) {
    const last = done === log.length - 1; botPlan = null; closeOver(); E.act(S, log[done++]);
    if (last && !document.hidden) { cam.tz = Math.min(cam.tz, baseZ()); return; } E.finish(S); FX = []; TXT = [];
  }
}
function commit(a) { if (!idle()) return; log.push(a); publish(); pump(); }
function fire() {
  if (!myTurn()) return; const a = E.enc(aim); weapClose();
  if (mode === 'local') { sentTurn = done; return commit(a); }
  sentTurn = done; net.presence({ act: [g.id, done, a] }); if (iAmHost()) commit(a); hudUI();
}
function newTurn() { // einmal pro Zug, sobald gezielt werden darf
  if (!idle() || aimTurn === done) return; aimTurn = done; turnAt = Date.now(); const i = active(), T = S.tanks[i];
  aim = { w: aim.w, a: Math.round(T.ang), p: Math.round(T.pow), x: Math.round(T.x), x0: Math.round(T.x), fuel: 100 }; if (mem[i]) aim.w = mem[i]; if (!T.am[aim.w]) aim.w = 0;
  cam.wide = false; cam.tz = baseZ(); look(T.x, T.y - 90); if (S.crate && S.crate.seen !== 1) { S.crate.seen = 1; crateDrop = 1; }
  if (mode !== 'demo') { if (isMine(i)) { toast(mode === 'local' && g.seats.filter(s => !s.bot).length > 1 ? nameOf(i) + ' ist dran' : 'Du bist dran!'); tone(520, 780, .16, 'triangle', .2); } else if (S.round === 9 && S.turn % S.tanks.length === 0) toast('Doppelter Schaden!'); }
  weapUI(); hudUI();
}
const mem = {};
let toastT = 0; function toast(t, ms = 1500) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }

// ---------- Online: jeder veröffentlicht seinen Stand, der erste Anwesende bestätigt Züge ----------
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n), int = (v, a, b) => E.clamp(Math.floor(Number(v)) || 0, a, b);
function cleanGame(q) {
  if (!q || !Array.isArray(q.seats) || q.seats.length < 2 || q.seats.length > 6 || typeof q.id !== 'string') return null;
  return { id: q.id.slice(0, 12), n: int(q.n, 0, 1e6), seed: int(q.seed, 0, 2147483647), map: int(q.map, 0, 3), tm: !!q.tm, skill: int(q.skill, 0, 2), seats: q.seats.map(s => ({ p: str(s && s.p, 12), nm: str(s && s.nm, 14) || 'Panzer', sp: int(s && s.sp, 0, 5), bot: !!(s && s.bot) })) };
}
const cleanLog = l => typeof l !== 'string' || l.length > 3400 ? [] : l === '' ? [] : l.split(';').slice(0, 160).filter(a => /^(-|-?\d+,-?\d+,\d+,-?\d+)$/.test(a));
function people(all) { // je Spieler der neueste Eintrag; still = länger nichts gehört
  const m = new Map(), now = Date.now();
  if (net) for (const q of net.peers()) { const p = str(q.d.p, 12); if (!p || p === me.p) continue; if (!all && now - q.at > 11000) continue; const o = m.get(p); if (!o || q.at > o.at) m.set(p, { p, at: q.at, d: q.d, nm: str(q.d.nm, 14) || 'Panzer', sp: int(q.d.sp, 0, 5), jt: Number(q.d.jt) || 0 }); }
  const l = [...m.values()]; l.push({ p: me.p, at: now, d: {}, nm: me.nm || 'Panzer', sp: me.sp, jt: joinedAt, me: true }); return l.sort((a, b) => a.jt - b.jt || (a.p < b.p ? -1 : 1));
}
const boss = () => people()[0];
function iAmHost() { if (mode !== 'net' || Date.now() < grace || (!Net.inClaude && !net.ok())) return false; const l = new Set(people().map(p => p.p)); const s = g.seats.find(s => !s.bot && l.has(s.p)); return !!s && s.p === me.p; }
function publish() { if (mode !== 'net' || !net) return; const l = log.join(';'); if (lastPub === g.id + l) return; lastPub = g.id + l; net.presence({ g, l }); }
function netTick() {
  if (!net) return; const now = Date.now();
  if (now - lastTick > 4000) grace = now + 3000; lastTick = now;
  net.presence({ hb: Math.floor(now / 3000) });
  if (net.dead()) { toast('Verbindung verloren'); return leave(); }
  const off = !Net.inClaude && !net.ok(); if (off && now - lostToast > 5000) { lostToast = now; toast('Warte auf den Gastgeber …', 4000); }
  const ps = people(); let bg = mode === 'net' ? g : null, bl = mode === 'net' ? log : [];
  for (const q of ps) if (!q.me && q.d.g) { const c = cleanGame(q.d.g); if (!c) continue; const l = cleanLog(q.d.l);
    if (!bg || c.n > bg.n || (c.n === bg.n && c.id < bg.id)) { bg = c; bl = l; } else if (c.id === bg.id && (l.length > bl.length || (l.length === bl.length && l.join() < bl.join()))) bl = l; }
  if (bg && (mode !== 'net' || bg.id !== g.id)) { if (!(bg.id === leftGame)) { begin(bg, bl, 'net'); publish(); if (!g.seats.some(s => s.p === me.p)) toast('Du schaust zu', 2500); } }
  else if (mode === 'net' && bl !== log) { const ok = log.every((a, i) => a === bl[i]); if (ok) log = bl.slice(); else begin(g, bl, 'net'); publish(); }
  if (mode !== 'net') { lobbyUI(ps); return; }
  if (idle() && iAmHost()) {
    const i = active(), s = g.seats[i], late = (now - turnAt) / 1000;
    if (s.bot) bot(); else if (s.p !== me.p) {
      const q = ps.find(q => q.p === s.p), a = q && q.d.act; if (q) gone.delete(s.p); else if (!gone.has(s.p)) gone.set(s.p, now);
      if (Array.isArray(a) && a[0] === g.id && a[1] === done && cleanLog(String(a[2])).length === 1) commit(String(a[2]));
      else if (late > TURN + 12 || (!q && now - gone.get(s.p) > 12000)) commit('-');
    }
  }
  if (myTurn()) { if (now - turnAt > TURN * 1000) fire(); else net.presence({ aim: [done, aim.a, aim.p, aim.x, aim.w] }); }
}
function bot() {
  if (!idle() || !g.seats[active()].bot) return;
  if (!botPlan) { const s = E.think(S, g.skill ?? 1); botPlan = { s, v: s.split(',').map(Number), at: performance.now() + 1500 }; }
  if (performance.now() > botPlan.at) { const s = botPlan.s; botPlan = null; commit(s); }
}
let leftGame = null, lostToast = 0;
setInterval(() => { if (mode === 'local' || mode === 'demo') { if (!document.hidden || mode === 'local') bot(); } else if (document.hidden && S) { if (S.phase === 'run') E.finish(S); newTurn(); pump(); } netTick(); if (!$('home').hidden) openUI(); }, 200);
document.addEventListener('visibilitychange', () => { lastT = 0; });

async function enter(c, create) {
  me.nm = str($('nm').value, 14); if (!me.nm) { $('nm').focus(); msg('Trag zuerst deinen Namen ein.'); return; } LS('name', me.nm);
  if (Net.state() === 'none') return msg(NOPE); if (Net.state() === 'wait') return msg('Die Verbindung wird noch aufgebaut. Probier es gleich noch einmal.');
  if (!/^[A-Z]{4}$/.test(c)) return msg('Der Code hat vier Buchstaben.');
  busy(true); msg(create ? 'Raum wird geöffnet …' : 'Raum wird gesucht. Der Gastgeber muss das Spiel gerade offen haben …');
  try { net = await Net.join(c, create); } catch (e) { busy(false); return msg(e.message === 'nobody' ? 'Unter diesem Code ist gerade kein Raum offen.' : 'Verbindung klappt nicht. Prüf dein Internet und versuch es noch einmal.'); }
  busy(false); msg(''); code = c; creator = create; joinedAt = create ? 1 : Date.now(); leftGame = null; lastPub = ''; grace = Date.now() + 1500; SS('room', { c, create });
  net.presence({ p: me.p, nm: me.nm, sp: me.sp, jt: joinedAt }); mode = 'demo'; show('lobby'); lobbyKey = ''; lobbyUI(people());
}
function leave() { if (net) { net.leave(); net = null; } Net.announce(null); code = null; SS('room', null); home(); }
function startNet() {
  const ps = people().slice(0, 6), seats = ps.map(q => ({ p: q.p, nm: q.nm, sp: q.sp, bot: false })); fill(seats, cfg.bots); if (seats.length < 2) return;
  let n = g && mode === 'net' ? g.n : 0; for (const q of people()) if (q.d.g) n = Math.max(n, int(q.d.g.n, 0, 1e6));
  begin(makeGame(seats, n + 1), [], 'net'); publish(); Net.announce(null);
}
function fill(seats, n) { for (let i = 0; i < n && seats.length < 6; i++) seats.push({ p: 'bot' + i, nm: BOTS[i], sp: (i * 2 + 1 + me.sp) % 6, bot: true }); }
const makeGame = (seats, n) => ({ id: rid(), n, seed: Math.floor(Math.random() * 2147483647), map: cfg.map < 0 ? Math.floor(Math.random() * 4) : cfg.map, tm: cfg.tm && seats.length > 2, skill: cfg.skill, seats });
function startLocal() { const seats = []; for (let i = 0; i < humans; i++) seats.push({ p: 'l' + i, nm: i ? 'Spieler ' + (i + 1) : me.nm || 'Spieler 1', sp: (me.sp + i) % 6, bot: false }); fill(seats, cfg.bots); if (seats.length < 2) fill(seats, 1); for (const k in mem) delete mem[k]; begin(makeGame(seats, 1), [], 'local'); }
function demo() { mode = 'demo'; const seats = []; for (let i = 0; i < 4; i++) seats.push({ p: 'd' + i, nm: '', sp: (i * 2 + (i > 2 ? 1 : 0)) % 6, bot: true }); begin({ id: 'demo', n: 0, seed: Math.floor(Math.random() * 1e9), map: Math.floor(Math.random() * 4), tm: false, skill: 1, seats }, [], 'demo'); }

// ---------- Menüs ----------
const NOPE = 'Online geht hier nur, wenn du bei Claude angemeldet und zu dieser Seite eingeladen bist. An einem Handy kannst du sofort spielen.';
const msg = t => { $('netmsg').textContent = t; }, busy = b => { $('bNew').disabled = $('bJoin').disabled = b; };
function show(id) { $('menu').hidden = !id; for (const k of ['home', 'setup', 'lobby', 'help']) $(k).hidden = k !== id; }
function home() { $('hud').hidden = $('panel').hidden = $('end').hidden = $('pause').hidden = true; weapClose(); $('toast').classList.remove('on'); show('home'); backUI(); demo(); }
function backUI() { const r = SS('room'), b = $('back'); b.replaceChildren(); if (r && /^[A-Z]{4}$/.test(r.c)) { const x = document.createElement('button'); x.textContent = 'Zurück in Raum ' + r.c; x.onclick = () => enter(r.c, r.create); b.append(x); } }
let openKey = ''; function openUI() { const l = Net.openGames().slice(0, 3), k = JSON.stringify(l) + Net.state(); if (k === openKey) return; openKey = k; if (Net.state() === 'none') msg(NOPE); $('open').replaceChildren(...l.map(o => { const b = document.createElement('button'); b.textContent = `Raum ${o.c} von ${o.nm || 'jemandem'} (${o.n})`; b.onclick = () => enter(o.c, false); return b; })); }
function tankIcon(kind, col, w = 66) { const c = document.createElement('canvas'); c.width = w * 2; c.height = 104; const k = c.getContext('2d'); k.scale(1.9, 1.9); k.translate(31, 50); drawTank(k, kind, COL[col], 25, { t: 1 }); return c; }
function kindsUI() { $('kinds').replaceChildren(...KINDS.map((n, i) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', n); b.setAttribute('aria-checked', i === me.sp); b.append(tankIcon(i, i)); b.onclick = () => { me.sp = i; LS('kind', i); kindsUI(); }; return b; })); }
function nums(el, vals, cur, set) { el.replaceChildren(...vals.map(([v, t]) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', v === cur); b.onclick = () => { set(v); optsUI(); }; return b; })); }
function optsUI() {
  nums($('oH'), [1, 2, 3, 4].map(n => [n, n]), humans, v => { humans = v; });
  for (const box of document.querySelectorAll('.opts')) {
    const lobby = box.closest('#lobby'); if (!box.firstChild) box.innerHTML = '<div class="opt"><span>Computer</span><div class="num"></div></div><div class="opt"><span>Stärke</span><div class="num"></div></div><div class="opt"><span>Modus</span><div class="num"></div></div><div class="opt"><span>Karte</span><select aria-label="Karte"></select></div>';
    const n = box.querySelectorAll('.num'), sel = box.querySelector('select'); if (!lobby && humans === 1 && !cfg.bots) cfg.bots = 1;
    nums(n[0], [0, 1, 2, 3].map(v => [v, v]), cfg.bots, v => { cfg.bots = v; }); nums(n[1], [[0, 'Leicht'], [1, 'Mittel'], [2, 'Fies']], cfg.skill, v => { cfg.skill = v; }); nums(n[2], [[false, 'Alle gegen alle'], [true, 'Teams']], cfg.tm, v => { cfg.tm = v; });
    n[1].parentNode.hidden = !cfg.bots; if (!sel.options.length) { sel.append(new Option('Zufall', -1), ...E.MAPS.map((m, i) => new Option(m.name, i))); sel.onchange = () => { cfg.map = Number(sel.value); optsUI(); }; } sel.value = cfg.map;
  }
  lobbyKey = '';
}
let lobbyKey = '';
function lobbyUI(ps) {
  if ($('lobby').hidden) return; const b = ps[0], mineL = b.me, n = ps.length, k = JSON.stringify([ps.map(p => [p.nm, p.sp, p.p]), mineL, cfg, code]); if (k === lobbyKey) return; lobbyKey = k;
  $('rc').textContent = code; $('rhint').textContent = Net.inClaude ? 'Die anderen öffnen dieselbe Seite, tippen den Code ein und sind drin.' : 'Schick den Link an deine Freunde und komm dann hierher zurück. Der Raum läuft über dein Handy.';
  $('ppl').replaceChildren(...ps.map((p, i) => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = p.nm + (p.me ? ' (du)' : ''); li.append(tankIcon(p.sp, Math.min(i, 5)), s); return li; }));
  $('lobby').querySelector('.opts').hidden = !mineL; $('bStart').hidden = !mineL; const tot = Math.min(6, n) + cfg.bots; $('bStart').disabled = tot < 2;
  $('lmsg').textContent = mineL ? (tot < 2 ? (creator ? 'Warte auf Mitspieler oder nimm Computergegner dazu.' : 'Noch niemand hier. Stimmt der Code?') : cfg.tm && tot < 3 ? 'Für Teams braucht ihr mindestens drei Panzer.' : '') : b.nm + ' startet das Spiel.';
  Net.announce(mineL ? { c: code, n, nm: me.nm } : null);
}
const closeOver = () => { $('pause').hidden = true; weapClose(); }, weapClose = () => { $('weap').hidden = true; };
function weapUI() {
  if (!S || mode === 'demo') return; const T = S.tanks[isMine(active()) || mode === 'local' ? active() : Math.max(0, g.seats.findIndex(s => s.p === me.p))], w = E.WEAPONS[aim.w], c = n => n < 0 ? '∞' : n + '×';
  $('bWeap').querySelector('i').innerHTML = ICON[aim.w]; $('bWeap').querySelector('span').textContent = `${w.name} ${c(T.am[aim.w])}`;
  $('wList').replaceChildren(...E.WEAPONS.map((q, i) => { const b = document.createElement('button'); b.innerHTML = `<i>${ICON[i]}</i><span>${q.name} ${c(T.am[i])}</span><small>${q.txt}</small>`; b.disabled = !T.am[i]; b.setAttribute('aria-pressed', i === aim.w); b.onclick = () => { aim.w = i; mem[active()] = i; weapClose(); weapUI(); tone(400, 600, .06, 'triangle', .12); }; return b; }));
}
let hk = '';
function hudUI() {
  if (mode === 'demo') return; const i = active(), my = myTurn(), left = Math.max(0, Math.ceil(TURN - (Date.now() - turnAt) / 1000)), run = S.phase === 'run';
  const k = [i, my, run, S.wind, aim.a, aim.p, aim.fuel, mode === 'net' ? left : 0, sentTurn, S.phase].join(); if (k === hk) return; hk = k;
  $('who').textContent = S.phase === 'over' ? 'Vorbei' : my ? (mode === 'net' ? 'Du bist dran' : nameOf(i)) : nameOf(i); $('who').style.color = COL[i][1];
  $('wind').querySelector('b').textContent = Math.abs(S.wind); $('wind').querySelector('svg').style.cssText = `transform:scaleX(${S.wind < 0 ? -1 : 1});opacity:${S.wind ? 1 : .25}`;
  $('clock').hidden = mode !== 'net' || !idle(); $('clock').textContent = left; $('clock').classList.toggle('low', left <= 10);
  $('panel').classList.toggle('off', !my); $('vAng').textContent = (aim.a <= 90 ? aim.a : 180 - aim.a) + '°'; $('vPow').textContent = aim.p; $('fuelBar').style.width = aim.fuel + '%';
}
function endUI() {
  overShown = true; const nm = i => nameOf(i), win = S.win, mineWin = S.tanks.some((T, i) => T.team === win && (mode === 'net' ? g.seats[i].p === me.p : !g.seats[i].bot));
  $('eT').textContent = win < 0 ? 'Unentschieden!' : g.tm ? (win ? 'Team Frost gewinnt!' : 'Team Glut gewinnt!') : nm(S.tanks.find(T => T.team === win).i) + ' gewinnt!';
  const l = S.tanks.slice().sort((a, b) => (b.team === win) - (a.team === win) || (b.out || 1e9) - (a.out || 1e9) || b.dmg - a.dmg);
  $('eL').replaceChildren(...l.map(T => { const li = document.createElement('li'), s = document.createElement('span'), d = document.createElement('small'); s.textContent = nm(T.i); d.textContent = `${T.dmg} Schaden, ${T.kills} erledigt`; li.append(tankIcon(g.seats[T.i].sp, T.i), s, d); return li; }));
  $('end').hidden = false; $('pause').hidden = true; [0, 1, 2, 3].forEach(i => tone((mineWin ? [392, 494, 587, 784] : [392, 370, 330, 262])[i], (mineWin ? [392, 494, 587, 784] : [392, 370, 330, 262])[i], .24, 'triangle', .2, i * .13)); endHost();
}
function endHost() { const h = mode !== 'net' || boss().me; $('bAgain').hidden = !h; $('eM').textContent = h ? '' : boss().nm + ' kann die Revanche starten.'; }

$('nm').value = me.nm; $('nm').onchange = () => { me.nm = str($('nm').value, 14); LS('name', me.nm); };
$('code').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); };
$('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
$('bNew').onclick = () => { let c = ''; for (let i = 0; i < 4; i++) c += 'ABCDEFGHKLMNPRSTUVWXYZ'[Math.floor(Math.random() * 22)]; enter(c, true); };
$('bJoin').onclick = () => enter($('code').value, false); $('bLocal').onclick = () => { optsUI(); show('setup'); }; $('bHelp').onclick = () => show('help');
$('bGo').onclick = startLocal; $('bStart').onclick = startNet; $('bLeave').onclick = leave;
for (const b of document.querySelectorAll('[data-home]')) b.onclick = () => show('home'); for (const b of document.querySelectorAll('[data-close]')) b.onclick = closeOver;
for (const id of ['weap', 'pause']) $(id).onclick = e => { if (e.target === $(id)) closeOver(); };
$('bWeap').onclick = () => { if (myTurn()) { weapUI(); $('weap').hidden = false; } }; $('bFire').onclick = fire;
$('bMenu').onclick = () => { $('pMsg').textContent = mode === 'net' ? `Raum ${code}. Das Spiel läuft weiter, während das Menü offen ist.` : `Karte: ${E.MAPS[g.map].name}, Runde ${S.round}`; $('pause').hidden = false; };
const snd = () => { $('bSnd').textContent = mute ? 'Ton ist aus' : 'Ton ist an'; }; snd(); $('bSnd').onclick = () => { mute = !mute; LS('mute', mute); wake(); snd(); };
const out = () => { if (net) leave(); else home(); }; $('bQuit').onclick = out; $('bOut').onclick = out;
$('bAgain').onclick = () => { if (mode === 'net') startNet(); else startLocal(); };
$('bZoom').onclick = () => { cam.wide = !cam.wide; cam.tz = baseZ(); if (!cam.wide) { const T = S.tanks[S.act]; look(T.x, T.y - 90); } else look(S.W / 2, 700); };
if (Net.inClaude) { $('share').innerHTML = '<claude-share></claude-share>'; } else {
  const b = document.createElement('button'); b.className = 'big'; b.textContent = 'Link teilen'; b.onclick = async () => { const url = location.href.split('#')[0] + '#' + code; try { if (navigator.share) await navigator.share({ title: 'Kettenkrach', text: 'Spiel mit! Raum ' + code, url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Link kopiert'; } } catch (e) {} }; $('share').append(b);
}

// ---------- Eingabe ----------
const change = () => { if (S) hudUI(); };
function nudge(k, d) {
  if (!myTurn()) return false;
  if (k === 'ang') aim.a = E.clamp(aim.a + d, -45, 225); if (k === 'pow') aim.p = E.clamp(aim.p + d, 5, 100);
  if (k === 'move') { const n = aim.x + d * 2; if (aim.fuel <= 0 || n < 20 || n > S.W - 20) return false; if (E.gy(S, n + d * 4) < E.gy(S, aim.x) - 15) { toast('Zu steil', 500); return false; } aim.x = n; aim.fuel = Math.max(0, Math.round((aim.fuel - 2) * 10) / 10); cam.wide = false; look(aim.x, E.gy(S, aim.x) - 90); if (aim.fuel % 8 < 2) noise(.07, 300, 120, .1); }
  change(); return true;
}
for (const b of document.querySelectorAll('[data-h]')) {
  const [k, d] = b.dataset.h.split(','); let t = 0;
  const stop = () => { clearTimeout(t); t = 0; };
  b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} stop(); let n = 0; const go = () => { if (!nudge(k, +d)) return stop(); if (k !== 'move') tone(700, 700, .02, 'square', .03); n++; t = setTimeout(go, k === 'move' ? 28 : n < 2 ? 320 : n < 14 ? 75 : 26); }; go(); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = stop; b.oncontextmenu = e => e.preventDefault();
  b.onclick = e => { if (e.detail === 0) nudge(k, +d); }; // Tastatur
}
const ptr = new Map(); let grip = null, pinch = null;
const mini = () => ({ x: 8, y: 60, w: Math.min(VW - 16, 420), h: 44 });
const tankPos = () => ({ x: sx(aim.x), y: sy(E.gy(S, aim.x) - 21) });
function setAim(x, y) { const t = tankPos(), dx = x - t.x, dy = t.y - y, l = Math.hypot(dx, dy); if (l < 14) return; let a = Math.round(Math.atan2(dy, dx) * 180 / Math.PI); if (a < -90) a += 360; aim.a = E.clamp(a, -45, 225); aim.p = Math.round(E.clamp((l - 30) / Math.min(1.5, VW / 260) , 5, 100)); change(); }
const toMini = x => { const m = mini(); cam.wide = false; cam.tz = baseZ(); const w = E.clamp((x - m.x) / m.w, 0, 1) * S.W; look(w, E.gy(S, w) - 90); };
cv.onpointerdown = e => {
  if (mode === 'demo') return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; try { cv.setPointerCapture(e.pointerId); } catch (_) {} ptr.set(e.pointerId, { x, y });
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.tz, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; grip = null; return; }
  if (ptr.size > 2) return; const m = mini(); if (x > m.x && x < m.x + m.w && y > m.y - 4 && y < m.y + m.h + 6) { grip = 'mini'; return toMini(x); }
  const t = myTurn() ? tankPos() : null, h = t && handle(); grip = t && (Math.hypot(x - t.x, y - t.y) < 85 || Math.hypot(x - h.x, y - h.y) < 48) ? 'aim' : 'pan';
};
cv.onpointermove = e => {
  const q = ptr.get(e.pointerId); if (!q) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, dx = x - q.x, dy = y - q.y; q.x = x; q.y = y;
  if (ptr.size === 2 && pinch) { const [a, b] = [...ptr.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; cam.tz = cam.z = E.clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, Math.max(.2, wideZ()), 1.8); cam.wide = false; cam.tx = cam.x -= (mx - pinch.mx) / cam.z; cam.ty = cam.y -= (my - pinch.my) / cam.z; pinch.mx = mx; pinch.my = my; return; }
  if (grip === 'mini') toMini(x); else if (grip === 'aim') { if (myTurn()) setAim(x, y); } else if (grip === 'pan') { cam.tx = cam.x - dx / cam.z; cam.ty = cam.y - dy / cam.z; cam.x = cam.tx; cam.y = cam.ty; }
};
cv.onpointerup = cv.onpointercancel = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null; if (!ptr.size) grip = null; };
cv.onwheel = e => { if (mode !== 'demo') cam.tz = E.clamp(cam.tz * (e.deltaY < 0 ? 1.1 : .9), Math.max(.2, wideZ()), 1.8); };
for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => { if (mode === 'demo' || /INPUT|SELECT|BUTTON/.test(e.target.tagName)) return; const k = { ArrowLeft: ['ang', 1], ArrowRight: ['ang', -1], ArrowUp: ['pow', 1], ArrowDown: ['pow', -1], a: ['move', -1], d: ['move', 1] }[e.key]; if (k) { nudge(...k); e.preventDefault(); } if (e.key === ' ') { e.preventDefault(); fire(); } });
function handle() { const t = tankPos(), a = E.rad(aim.a), l = 30 + aim.p * Math.min(1.5, VW / 260); return { x: t.x + Math.cos(a) * l, y: t.y - Math.sin(a) * l }; }

// ---------- Effekte ----------
const put = o => { if (FX.length < 420) FX.push(Object.assign({ vx: 0, vy: 0, g: 0, t: 0 }, o)); }, R = (a, b) => a + Math.random() * (b - a);
function events() {
  const K = SKIN[g.map];
  for (const e of S.ev) {
    if (e.e === 'shot') { kick[S.act] = 9; noise(.22, 2200, 200, .3); tone(e.k === 'beam' ? 1800 : 240, 60, .2, e.k === 'beam' ? 'sawtooth' : 'square', .1); for (let i = 0; i < 8; i++) put({ k: 'puff', x: e.x, y: e.y, vx: Math.cos(E.rad(e.a)) * R(20, 120) + R(-20, 20), vy: -Math.sin(E.rad(e.a)) * R(20, 120), r: R(4, 9), l: R(.3, .6), c: '#fff6e0' }); }
    if (e.e === 'boom') {
      const r = e.r; look(e.x, Math.min(e.y, 800) - 60); hold = .55; cam.shake = Math.max(cam.shake, calmMotion ? 0 : r * .16); noise(.25 + r / 160, 900, 50, Math.min(.6, .22 + r / 220)); tone(130, 32, .25 + r / 300, 'sine', .32);
      put({ k: 'ring', x: e.x, y: e.y, r: r * 1.35, l: .4, c: '#fff' }); put({ k: 'ball', x: e.x, y: e.y, r: r * 1.05, l: .34, c: '#fff3b8' }); put({ k: 'ball', x: e.x, y: e.y, r: r * .98, l: .5, c: '#ff8a34', b: 1 });
      for (let i = 0; i < 9 + r / 7; i++) { const a = R(0, TAU), v = R(40, 190) + r; put({ k: 'bit', x: e.x + Math.cos(a) * r * .5, y: e.y + Math.sin(a) * r * .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, g: 620, r: R(2.5, 6), l: R(.6, 1.2), c: i % 3 ? K.g : K.edge }); }
      for (let i = 0; i < 7; i++) put({ k: 'puff', x: e.x + R(-r, r) * .5, y: e.y + R(-r, r) * .4, vx: R(-24, 24), vy: R(-70, -20), r: r * R(.18, .36), l: R(.6, 1.2), c: K.night ? '#a083bd' : '#e8d9c6' });
    }
    if (e.e === 'hurt') { TXT.push({ x: e.x, y: e.y - 62, s: '-' + e.d, t: 0, c: '#fff' }); tone(300, 140, .1, 'sawtooth', .08); }
    if (e.e === 'heal') { TXT.push({ x: e.x, y: e.y - 62, s: '+35', t: 0, c: '#8affb0' }); [520, 660, 880].forEach((f, i) => tone(f, f, .14, 'triangle', .16, i * .08)); }
    if (e.e === 'grab') { TXT.push({ x: e.x, y: e.y - 40, s: e.k < 0 ? '+25' : E.WEAPONS[e.k].name, t: -.3, c: '#ffe27a' }); [660, 990].forEach((f, i) => tone(f, f, .12, 'triangle', .16, i * .09)); for (let i = 0; i < 12; i++) put({ k: 'bit', x: e.x, y: e.y - 12, vx: R(-120, 120), vy: R(-240, -60), g: 500, r: R(2, 5), l: .8, c: i % 2 ? '#d98b45' : '#ffe27a' }); }
    if (e.e === 'beam') { put({ k: 'beam', x: e.x, y: e.y, x2: e.x2, y2: e.y2, l: .6, r: 9, c: '#ff5fb0' }); look(e.x2, e.y2); hold = .6; }
    if (e.e === 'pop') { noise(.15, 3000, 600, .2); for (let i = 0; i < 18; i++) put({ k: 'bit', x: e.x, y: e.y, vx: R(-160, 160), vy: R(-160, 100), g: 260, r: R(2, 4), l: .9, c: COL[i % 6][0] }); }
    if (e.e === 'dust') put({ k: 'puff', x: e.x, y: e.y, vy: -40, r: R(4, 8), l: .5, c: K.edge });
    if (e.e === 'mark') { put({ k: 'beam', x: e.x, y: e.y, x2: e.x, y2: e.y - 900, l: .9, r: 5, c: '#ffd166' }); tone(900, 1500, .4, 'sine', .14); }
    if (e.e === 'tele') { for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) { put({ k: 'ring', x, y: y - 15, r: 60, l: .5, c: '#c9a8ff' }); for (let i = 0; i < 12; i++) put({ k: 'bit', x, y: y - 15, vx: R(-130, 130), vy: R(-200, 20), r: R(2, 5), l: .6, c: '#c9a8ff' }); } tone(300, 1400, .3, 'sine', .16); look(e.x2, e.y2); }
    if (e.e === 'dirt') { noise(.5, 500, 90, .4); for (let i = 0; i < 24; i++) put({ k: 'bit', x: e.x + R(-60, 60), y: e.y - R(0, 60), vx: R(-60, 60), vy: R(-160, -20), g: 500, r: R(3, 7), l: .9, c: K.g }); }
    if (e.e === 'dead') { for (let i = 0; i < 26; i++) put({ k: 'bit', x: e.x, y: e.y, vx: R(-220, 220), vy: R(-420, -80), g: 700, r: R(3, 7), l: 1.4, c: i % 2 ? '#6b6166' : '#ffc42b' }); }
    if (e.e === 'skip' && mode !== 'demo') toast('Zug verpasst', 900);
  }
  S.ev = [];
}
let hold = 0;

function draw(dt) {
  const c = cx, t = T0, shx = cam.shake * Math.sin(t * 71), shy = cam.shake * Math.cos(t * 83), z = cam.z, map = g.map;
  c.setTransform(DPR, 0, 0, DPR, 0, 0); drawSky(c, VW, VH, map, cam, t);
  const wT = () => c.setTransform(DPR * z, 0, 0, DPR * z, DPR * (VW / 2 - cam.x * z + shx), DPR * (VH / 2 - cam.y * z + shy)); wT();
  const x0 = wx(0) - 12, x1 = wx(VW) + 12; 
  // Seitenflächen außerhalb des Spielfelds
  drawGround(c, S, map, x0, x1, Math.max(1100, wy(VH) + 20));
  const live = idle() && active(), aiming = aimView();
  if (S.crate) { const C = S.crate; crateDrop = Math.max(0, crateDrop - dt * .9); c.save(); c.translate(C.x, C.y - crateDrop * 520); if (crateDrop > 0) { c.fillStyle = '#ff5b4d'; c.beginPath(); c.arc(0, -56, 27, Math.PI, 0); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-26, -56); c.lineTo(-9, -24); c.moveTo(26, -56); c.lineTo(9, -24); c.stroke(); } drawCrate(c, t, C.k); c.restore(); }
  for (const T of S.tanks) {
    const act = aiming && aiming.i === T.i, x = act ? aiming.x : T.x, y = act && T.y >= E.gy(S, T.x) - 1 ? E.gy(S, x) : T.y, sl = (E.gy(S, x + 14) - E.gy(S, x - 14)) / 28;
    kick[T.i] = Math.max(0, (kick[T.i] || 0) - dt * 40); if (!T.alive && !T.sunk) T.sunk = 1;
    c.save(); c.translate(x, y + 2); drawTank(c, g.seats[T.i].sp, COL[T.i], act ? aiming.a : T.ang, { t, i: T.i, dead: !T.alive, tilt: E.clamp(Math.atan(sl), -.6, .6), kick: kick[T.i] }); c.restore();
  }
  for (const f of S.fires) { const r = 5 + (f.l % 7) * .7; disc(c, f.x, f.y - r * .8, r + 3, '#ff5b2ebb'); disc(c, f.x, f.y - r * .5, r * .65, '#ffd23f'); }
  for (const s of S.shots) {
    if (Math.random() < .8 && FX.length < 300) put({ k: 'puff', x: s.x, y: s.y, r: s.k === 'big' ? 8 : 4, l: .45, c: s.k === 'star' || s.k === 'fire' ? '#ffb347' : '#ffffff' });
    const r = { big: 12, bit: 5, tri: 6, roll: 9 }[s.k] || 7; if (s.st === 'dig') continue; c.save(); c.translate(s.x, s.y);
    if (s.k === 'roll') { c.rotate(s.x / 9); disc(c, 0, 0, 10, '#5e2f14'); disc(c, 0, 0, 7.5, '#c9762f'); c.fillStyle = '#5e2f14'; c.fillRect(-7, -1.4, 14, 2.8); }
    else if (s.k === 'home') { c.rotate(Math.atan2(s.vy, s.vx)); rr(c, -11, -4, 18, 8, 4, '#e8384a'); disc(c, 4, -1, 2.6, '#fff'); c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(-11, -4); c.lineTo(-19 - Math.random() * 6, 0); c.lineTo(-11, 4); c.fill(); }
    else { disc(c, 0, 0, r + 2, '#fff8'); disc(c, 0, 0, r, { star: '#ff7a2e', fire: '#ff5b2e', bit: COL[S.shots.indexOf(s) % 6][0], tele: '#7b46e0', dirt: '#8a4b22' }[s.k] || '#2b2333'); disc(c, -r * .3, -r * .35, r * .3, '#fff9'); } c.restore();
  }
  FX = FX.filter(f => (f.t += dt) < f.l);
  for (const f of FX) { const k = f.t / f.l; f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; c.globalAlpha = f.k === 'puff' ? (1 - k) * .75 : 1 - k * k;
    if (f.k === 'ring') { c.strokeStyle = f.c; c.lineWidth = 9 * (1 - k) + 1; c.beginPath(); c.arc(f.x, f.y, f.r * (.4 + .6 * Math.sqrt(k)), 0, TAU); c.stroke(); }
    else if (f.k === 'ball') { c.globalCompositeOperation = f.b ? 'destination-over' : 'source-over'; if (f.b) c.globalCompositeOperation = 'source-over'; disc(c, f.x, f.y, f.r * Math.min(1, .35 + k * 2.2), f.c); }
    else if (f.k === 'beam') { c.lineCap = 'round'; for (const [w, q] of [[f.r * 2, f.c], [f.r * .8, '#fff']]) { c.strokeStyle = q; c.lineWidth = w * (1 - k); c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x2, f.y2); c.stroke(); } }
    else disc(c, f.x, f.y, f.k === 'puff' ? f.r * (1 + k * .8) : f.r * (1 - k * .5), f.c); }
  c.globalAlpha = 1; c.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (mode === 'demo') return;
  // Lebensbalken und Namen in Bildschirmgröße
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (const T of S.tanks) if (T.alive) { const act = aiming && aiming.i === T.i, x = sx(act ? aiming.x : T.x), y = sy(act ? E.gy(S, aiming.x) : T.y) - 58 * z - 14; if (x < -60 || x > VW + 60) continue;
    rr(c, x - 26, y, 52, 10, 5, '#123037'); rr(c, x - 24, y + 2, 48 * T.hp / 100, 6, 3, T.hp > 55 ? '#5fe08a' : T.hp > 25 ? '#ffc42b' : '#ff5b4d'); label(nameOf(T.i), x, y - 5, 14, COL[T.i][2]);
    if (idle() && S.act === T.i) { const b = y - 30 + Math.sin(t * 6) * 3; c.fillStyle = '#fff'; c.strokeStyle = '#123037'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 9, b - 9); c.lineTo(x + 9, b - 9); c.lineTo(x, b + 2); c.closePath(); c.stroke(); c.fill(); } }
  for (const f of TXT) { f.t += dt; const y = sy(f.y) - Math.max(0, f.t) * 34; c.globalAlpha = Math.min(1, Math.max(0, 1.5 - f.t) * 2); label(f.s, sx(f.x), y, 26, f.c, 6); } c.globalAlpha = 1; TXT = TXT.filter(f => f.t < 1.5);
  if (myTurn()) { // Zielhilfe: nur der Anfang der Flugbahn
    const T = { x: aim.x, y: E.gy(S, aim.x) }, m = E.muzzle(T, aim.a); let vx = Math.cos(E.rad(aim.a)) * aim.p * E.V, vy = -Math.sin(E.rad(aim.a)) * aim.p * E.V, x = m.x, y = m.y; const k = E.WEAPONS[aim.w].k;
    if (k !== 'heal') for (let i = 1; i <= 36; i++) { if (k !== 'beam') { vx += S.wind * .0011; vy += E.G; } x += vx; y += vy; if (y > E.gy(S, x)) break; if (i % 4 === 0) { disc(c, sx(x), sy(y), 4.4 - i * .06, '#123037'); disc(c, sx(x), sy(y), 3 - i * .045, '#fff'); } }
    const h = handle(); c.strokeStyle = '#ffffffb0'; c.lineWidth = 2.5; c.setLineDash([3, 6]); const p = tankPos(); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(h.x, h.y); c.stroke(); c.setLineDash([]); disc(c, h.x, h.y, 15, '#fff'); disc(c, h.x, h.y, 11, '#f0503f'); disc(c, h.x, h.y, 4, '#fff');
    if (grip === 'aim') label(`${aim.a <= 90 ? aim.a : 180 - aim.a}°  ${aim.p}`, h.x, Math.max(134, h.y - 26), 22, '#fff', 6);
  }
  for (const s of S.shots) if (sy(s.y) < 60) { const x = E.clamp(sx(s.x), 16, VW - 16); c.fillStyle = '#fff'; c.strokeStyle = '#123037'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 9, 126); c.lineTo(x, 112); c.lineTo(x + 9, 126); c.closePath(); c.stroke(); c.fill(); }
  const M = mini(), K = SKIN[map], Y = y => M.y + 4 + E.clamp((y - 250) / 740, 0, 1) * (M.h - 6); // Übersichtskarte
  c.save(); c.beginPath(); c.roundRect(M.x, M.y, M.w, M.h, 10); c.fillStyle = '#123037b8'; c.fill(); c.clip(); c.fillStyle = K.edge; c.beginPath(); c.moveTo(M.x, M.y + M.h); for (let i = 0; i <= M.w; i += 3) c.lineTo(M.x + i, Y(S.top[Math.round(i / M.w * S.W)])); c.lineTo(M.x + M.w, M.y + M.h); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 2; const vx0 = M.x + wx(0) / S.W * M.w, vw = VW / z / S.W * M.w; c.beginPath(); c.roundRect(E.clamp(vx0, M.x + 1, M.x + M.w), M.y + 1, Math.min(vw, M.w - 2), M.h - 2, 9); c.stroke();
  if (S.crate) { c.fillStyle = '#d98b45'; c.fillRect(M.x + S.crate.x / S.W * M.w - 3, Y(S.crate.y) - 7, 6, 6); }
  for (const T of S.tanks) if (T.alive) { const x = M.x + T.x / S.W * M.w, y = Y(T.y) - 4; disc(c, x, y, 6, '#fff'); disc(c, x, y, 4.3, COL[T.i][0]); } for (const s of S.shots) disc(c, M.x + s.x / S.W * M.w, Y(s.y), 2.5, '#fff'); c.restore();
}
function label(s, x, y, px, col, lw = 4) { const c = cx; c.font = `${px}px "Lilita One",Nunito,sans-serif`; c.lineWidth = lw; c.strokeStyle = '#123037'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
// was der aktive Spieler gerade einstellt, auch bei Mitspielern
const seen = { t: -1 };
function aimView() {
  if (!idle()) return sentTurn === done - 1 ? null : null; const i = active(), T = S.tanks[i];
  if (isMine(i)) return { i, a: aim.a, x: aim.x }; let a = T.ang, x = T.x;
  if (botPlan) { a = botPlan.v[1]; } else if (mode === 'net') { const q = people(true).find(q => q.p === g.seats[i].p), v = q && q.d.aim; if (Array.isArray(v) && v[0] === done && v.every(Number.isFinite)) { a = E.clamp(v[1], -45, 225); x = E.clamp(E.clamp(v[3], T.x - 130, T.x + 130), 0, S.W); } }
  if (seen.t !== done || seen.g !== g.id) { seen.t = done; seen.g = g.id; seen.a = T.ang; seen.x = T.x; } seen.a += (a - seen.a) * .08; seen.x += (x - seen.x) * .15; return { i, a: seen.a, x: seen.x };
}

// ---------- Hauptschleife ----------
let lastT = 0, acc = 0, overAt = 0;
function frame(now) {
  requestAnimationFrame(frame); if (!S) return; const dt = lastT ? Math.min(.05, (now - lastT) / 1000) : .016; lastT = now; T0 += dt;
  if (S.phase === 'aim') { newTurn(); pump(); }
  if (S.phase === 'run') {
    acc += dt * 60 * 1.1; while (acc >= 1 && S.phase === 'run') { acc--; E.step(S); events(); } hold -= dt;
    if (hold <= 0 && S.shots.length && mode !== 'demo' && grip !== 'pan') { const s = S.shots[S.shots.length >> 1]; look(s.x, Math.min(s.y, E.gy(S, s.x) - 60) + 30); }
  } else if (S.ev.length) events();
  if (S.phase === 'over') { overAt += dt; if (mode === 'demo') { if (overAt > 3) { overAt = 0; demo(); } } else if (overAt > 1 && !overShown) endUI(); else if (overShown && mode === 'net' && !$('end').hidden) endHost(); } else overAt = 0;
  if (mode === 'demo') { cam.tz = Math.max(.42, VW / 1250); if (!S.shots.length && !(hold > 0)) look(S.tanks[S.act].x, 0); cam.ty = 760 + (VH > VW ? 90 : 0); if (VH > VW) cam.ty = 1030 - VH / 2 / cam.tz + VH * .36 / cam.tz; }
  const demoY = cam.ty; camStep(dt); if (mode === 'demo') cam.y = demoY; hudUI(); draw(dt);
}
kindsUI(); optsUI(); size(); home(); requestAnimationFrame(frame);
const hash = location.hash.slice(1).toUpperCase(); if (/^[A-Z]{4}$/.test(hash)) { $('code').value = hash; msg('Du wurdest in Raum ' + hash + ' eingeladen. Tippe auf Beitreten.'); }
Net.onState(() => { openKey = ''; });
}
