// ---------- Spielablauf ----------
{
const $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d');
const store = (s, k, v) => { try { if (v === undefined) return JSON.parse(s.getItem('kk.' + k)); s.setItem('kk.' + k, JSON.stringify(v)); } catch (e) { return null; } };
const LS = (k, v) => { try { return store(localStorage, k, v); } catch (e) { return null; } }, SS = (k, v) => { try { return store(sessionStorage, k, v); } catch (e) { return null; } };
const calmMotion = matchMedia('(prefers-reduced-motion:reduce)').matches, TURN = 45;
const rid = () => Math.random().toString(36).slice(2, 10);
const VER = 5, sv = Save.get(), me = { p: SS('pid') || rid(), nm: LS('name') || sv.nm || '', sp: LS('kind') ?? (sv.nm ? sv.sp : Math.floor(Math.random() * 6)) };
const stats = () => Admin.on() ? { lv: 30, u: [5, 5, 5, 5, 5], h: Save.get().hat, ad: 1 } : { lv: Save.level().l, u: Save.get().u.slice(), h: HATS[Save.get().hat].lv <= Save.level().l ? Save.get().hat : 0, ad: 0 }; SS('pid', me.p);
const BOTS = ['Knirps', 'Rumpel', 'Zwack', 'Mopsi', 'Bolle', 'Fussel'];

// g = Spielbeschreibung, log = alle Züge. Daraus ergibt sich der komplette Spielstand.
let myAct = null, g = null, S = null, log = [], done = 0, mode = 'demo', turnAt = 0, sentTurn = -1, aim = { w: 0, a: 45, p: 60, x: 0, fuel: 100 }, aimTurn = -1, overShown = false, botPlan = null;
let net = null, code = null, creator = false, joinedAt = 0, grace = 0, lastTick = Date.now(), cfg = { map: -1, bots: 0, skill: 1, tm: false, fair: false }, humans = 2, lastPub = '', gone = new Map();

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
  f0 *= .9 + Math.random() * .2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = nb; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(v).connect(ac.destination); s.start(t); s.stop(t + dur);
}

// ---------- Kamera ----------
const cam = { x: 700, y: 650, z: .7, tx: 700, ty: 650, tz: .7, wide: false, shake: 0 };
let VW = 1, VH = 1, DPR = 1, FX = [], TXT = [], T0 = 0, kick = [];
function size() { const r = cv.getBoundingClientRect(); VW = Math.max(1, r.width); VH = Math.max(1, r.height); DPR = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); if (S) { cam.tz = baseZ(); } }
const lift = () => land() && VH < 560 ? 5 : 90; // im Querformat steht der Panzer mittig, über den Knöpfen
const reach = () => Math.max(.8, Math.min(1.5, VW / 260, (VH / 2 - 45) / 100)); // Fingerweg je Kraftpunkt, passt immer ins Bild
const land = () => innerWidth > innerHeight; // Knöpfe liegen dann über dem Bild
const wideZ = () => VW / (S.W + 60), baseZ = () => Math.max(.3, Math.min(1.25, cam.wide ? wideZ() : VW / (land() ? (VW < 1000 ? 980 : 1250) : VW < 560 ? 640 : 950)));
const ro = new ResizeObserver(size); ro.observe(cv);
const sx = x => (x - cam.x) * cam.z + VW / 2, sy = y => (y - cam.y) * cam.z + VH / 2, wx = x => (x - VW / 2) / cam.z + cam.x, wy = y => (y - VH / 2) / cam.z + cam.y;
function look(x, y) { cam.tx = x; cam.ty = y; }
function camStep(dt) {
  const k = 1 - Math.pow(.002, dt); cam.z += (cam.tz - cam.z) * k; const hw = VW / 2 / cam.tz, hh = VH / 2 / cam.tz, ov = land() && mode !== 'demo', side = (ov ? (VW < 700 ? 175 : 225) : 60) / cam.tz, under = (ov ? (VH < 560 ? 135 : 110) : 20) / cam.tz;
  cam.tx = S.W + side * 2 < hw * 2 ? S.W / 2 : E.clamp(cam.tx, hw - side, S.W + side - hw); cam.ty = Math.min(cam.ty, 1010 + under - hh);
  cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; cam.shake *= Math.pow(.01, dt);
}

// ---------- Start, Züge, Ablauf ----------
const nameOf = i => g.seats[i].nm, active = () => S.act, idle = () => S && S.phase === 'aim' && done === log.length;
const isMine = i => mode !== 'demo' && !g.seats[i].bot && (mode === 'local' || g.seats[i].p === me.p);
const myTurn = () => idle() && isMine(active()) && sentTurn !== done;
function begin(ng, nlog = [], m = mode) {
  g = ng; log = nlog.slice(); done = 0; mode = m; S = E.create(g); for (const k in trails) delete trails[k]; rec = null; freeze = slow = 0; sentTurn = -1; aimTurn = -1; overShown = false; botPlan = null; rp = best = null; $('panel').classList.remove('rp'); FX = []; TXT = []; kick = []; gone.clear();
  while (done < log.length - 1 && S.phase !== 'over') { E.act(S, log[done++]); E.finish(S); }
  cam.wide = false; cam.tz = baseZ(); const T = S.tanks[S.act]; look(T.x, T.y - lift());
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
  sentTurn = done; myAct = a; net.presence({ act: [g.id, done, a] }); if (iAmHost()) commit(a); hudUI();
}
function newTurn() { // einmal pro Zug, sobald gezielt werden darf
  if (!idle() || aimTurn === done) return; aimTurn = done; turnAt = Date.now(); const i = active(), T = S.tanks[i];
  aim = { w: aim.w, a: Math.round(T.ang), p: Math.round(T.pow), x: Math.round(T.x), x0: Math.round(T.x), fuel: T.ice ? 0 : T.fuel }; if (mem[i]) aim.w = mem[i]; if (!T.am[aim.w]) aim.w = 0;
  cam.wide = false; cam.tz = baseZ(); look(T.x, T.y - lift()); { const C = S.crates.find(C => !C.seen); for (const q of S.crates) q.seen = 1; if (C && mode !== 'demo' && C.k >= 0 && E.WEAPONS[C.k].rare) { const q = S.turn, n = g.id; setTimeout(() => { if (S && g.id === n && S.turn === q && S.phase === 'aim') { toast(E.WEAPONS[C.k].rare > 1 ? 'Legendäre Kiste gelandet!' : 'Seltene Kiste gelandet!', 1700); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .16, 'triangle', .15, i * .08)); } }, 1550); } }
  if (mode !== 'demo') { if (g.tr) { /* keine Ansage */ } else if (isMine(i)) { toast(mode === 'local' && g.seats.filter(s => !s.bot).length > 1 ? nameOf(i) + ' ist dran' : 'Du bist dran!'); tone(520, 780, .16, 'triangle', .2); } else if (S.round === 9 && S.turn % S.tanks.length === 0) toast('Doppelter Schaden!'); if (S.sky && S.skyTurn === S.turn) toast(S.sky === 'storm' ? 'Sturmrunde!' : 'Schweberunde!', 2600); }
  weapUI(); hudUI();
}
const mem = {};
// Grüße: laufen nur über die Anwesenheit, nie über den Spielstand
const moods = {}, moodSeen = new Map(); let moodNr = 0, moodAt = 0;
function sayMood(i) { const now = Date.now(), k = g.seats.findIndex(s => s.p === me.p); if (!net || mode !== 'net' || k < 0 || now - moodAt < 1500) return; moodAt = now; net.presence({ mood: [g.id, ++moodNr + now % 1e6 * 1000, i] }); moods[k] = { i, t: 0 }; tone(520, 760, .1, 'triangle', .14); }
function hearMoods(ps) { for (const q of ps) { const m = q.d.mood; if (q.me || !Array.isArray(m) || m[0] !== g.id || !Number.isInteger(m[1]) || !Number.isInteger(m[2]) || m[2] < 0 || m[2] > 5) continue; const old = moodSeen.get(q.p); moodSeen.set(q.p, m[1]); if (old === m[1] || (old === undefined && Date.now() - q.at > 3000)) continue; const k = g.seats.findIndex(s => s.p === q.p); if (k >= 0) { moods[k] = { i: m[2], t: 0 }; tone(620, 900, .1, 'triangle', .12); } } }
$('emo').replaceChildren(...MOODS.map((n, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 108; const k = c.getContext('2d'); k.scale(3, 3); k.translate(18, 18); drawMood(k, i); b.setAttribute('aria-label', n); b.append(c); b.onclick = () => sayMood(i); return b; }));
let toastT = 0; function toast(t, ms = 1500) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }

// ---------- Online: jeder veröffentlicht seinen Stand, der erste Anwesende bestätigt Züge ----------
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n), int = (v, a, b) => E.clamp(Math.floor(Number(v)) || 0, a, b);
const cleanStats = s => ({ lv: int(s && s.lv, 1, 30), u: [0, 1, 2, 3, 4].map(i => int(s && Array.isArray(s.u) && s.u[i], 0, 5)), h: int(s && s.h, 0, 5), ad: s && s.ad ? 1 : 0 });
function cleanGame(q) {
  if (!q || q.v !== VER || !Array.isArray(q.seats) || q.seats.length < 2 || q.seats.length > 6 || typeof q.id !== 'string') return null;
  return { v: VER, id: q.id.slice(0, 12), n: int(q.n, 0, 1e6), seed: int(q.seed, 0, 2147483647), map: int(q.map, 0, E.MAPS.length - 1), tm: !!q.tm, skill: int(q.skill, 0, 2), seats: q.seats.map(s => ({ p: str(s && s.p, 12), nm: str(s && s.nm, 14) || 'Panzer', sp: int(s && s.sp, 0, 5), bot: !!(s && s.bot), ...cleanStats(s) })) };
}
const cleanLog = l => typeof l !== 'string' || l.length > 3400 ? [] : l === '' ? [] : l.split(';').slice(0, 160).filter(a => /^(-|-?\d+,-?\d+,\d+,-?\d+)$/.test(a));
function people(all) { // je Spieler der neueste Eintrag; still = länger nichts gehört
  const m = new Map(), now = Date.now();
  if (net) for (const q of net.peers()) { const p = str(q.d.p, 12); if (!p || p === me.p) continue; if (!all && now - q.at > 11000) continue; const o = m.get(p); if (!o || q.at > o.at) m.set(p, { p, at: q.at, d: q.d, nm: str(q.d.nm, 14) || 'Panzer', sp: int(q.d.sp, 0, 5), jt: Number(q.d.jt) || 0, ...cleanStats(q.d) }); }
  const l = [...m.values()]; l.push({ p: me.p, at: now, d: {}, nm: me.nm || 'Panzer', sp: me.sp, jt: joinedAt, me: true, ...stats() }); return l.sort((a, b) => a.jt - b.jt || (a.p < b.p ? -1 : 1));
}
const boss = () => people()[0];
function iAmHost() { if (mode !== 'net' || Date.now() < grace || (!Net.inClaude && !net.ok())) return false; const l = new Set(people().map(p => p.p)); const s = g.seats.find(s => !s.bot && l.has(s.p)); return !!s && s.p === me.p; }
function publish() { if (mode !== 'net' || !net) return; const l = log.join(';'); if (lastPub === g.id + l) return; lastPub = g.id + l; net.presence({ g, l }); }
function netTick() {
  if (!net) return; const now = Date.now();
  if (now - lastTick > 4000) grace = now + 3000; lastTick = now;
  net.presence({ hb: Math.floor(now / 3000) }); if (now - seatAt > 2500) { seatAt = now; LS('seat', { c: code, p: me.p, t: now, j: joinedAt }); }
  if (net.dead()) { toast('Verbindung verloren'); return leave(); }
  const off = !Net.inClaude && !net.ok(); if (off && now - lostToast > 5000) { lostToast = now; toast('Warte auf den Gastgeber …', 4000); }
  const ps = people(); let bg = mode === 'net' ? g : null, bl = mode === 'net' ? log : [];
  for (const q of ps) if (!q.me && q.d.g) { const c = cleanGame(q.d.g); if (!c) continue; const l = cleanLog(q.d.l);
    if (!bg || c.n > bg.n || (c.n === bg.n && c.id < bg.id)) { bg = c; bl = l; } else if (c.id === bg.id && (l.length > bl.length || (l.length === bl.length && l.join() < bl.join()))) bl = l; }
  if (bg && (mode !== 'net' || bg.id !== g.id)) { if (!(bg.id === leftGame)) { begin(bg, bl, 'net'); publish(); if (!g.seats.some(s => s.p === me.p)) toast('Du schaust zu', 2500); } }
  else if (mode === 'net' && bl !== log) { const ok = log.every((a, i) => a === bl[i]); if (ok) log = bl.slice(); else begin(g, bl, 'net'); publish(); }
  if (mode !== 'net') { lobbyUI(ps); return; }
  hearMoods(ps);
  if (idle() && iAmHost()) {
    const i = active(), s = g.seats[i], late = (now - turnAt) / 1000;
    if (s.bot) bot(); else if (s.p === me.p) { if (sentTurn === done && myAct) commit(myAct); } // geschossen, bevor ich wieder Gastgeber war
    else {
      const q = ps.find(q => q.p === s.p), a = q && q.d.act; if (q) gone.delete(s.p); else if (!gone.has(s.p)) gone.set(s.p, now);
      if (Array.isArray(a) && a[0] === g.id && a[1] === done && cleanLog(String(a[2])).length === 1) commit(String(a[2]));
      else if (late > TURN + 12 || (!q && now - gone.get(s.p) > 12000)) commit('-');
    }
  }
  if (myTurn()) { if (now - turnAt > TURN * 1000) fire(); else net.presence({ aim: [done, aim.a, aim.p, Math.round(aim.x), aim.w] }); }
}
function bot() {
  if (!idle() || !g.seats[active()].bot) return;
  if (!botPlan) { const s = E.think(S, g.skill ?? 1); botPlan = { s, v: s.split(',').map(Number), at: performance.now() + 1500 }; }
  if (performance.now() > botPlan.at) { const s = botPlan.s; botPlan = null; commit(s); }
}
let leftGame = null, lostToast = 0, seatAt = 0; addEventListener('pagehide', () => { if (net) { seatAt = Date.now(); LS('seat', { c: code, p: me.p, t: 0, j: joinedAt }); } });
setInterval(() => { if (rp && document.hidden) stopReplay(); if (mode === 'local' || mode === 'demo') { if (!document.hidden || mode === 'local') bot(); } else if (document.hidden && S) { if (S.phase === 'run') E.finish(S); newTurn(); pump(); } netTick(); if (!$('home').hidden) openUI(); }, 200);
document.addEventListener('visibilitychange', () => { lastT = 0; });

async function enter(c, create) {
  me.nm = str($('nm').value, 14); if (!me.nm) { $('nm').focus(); msg('Trag zuerst deinen Namen ein.'); return; } LS('name', me.nm);
  if (Net.state() === 'none') return msg(NOPE); if (Net.state() === 'wait') return msg('Die Verbindung wird noch aufgebaut. Probier es gleich noch einmal.');
  if (!/^[A-Z]{4}$/.test(c)) return msg('Der Code hat vier Buchstaben.');
  busy(true); msg(create ? 'Raum wird geöffnet …' : 'Raum wird gesucht. Der Gastgeber muss das Spiel gerade offen haben …');
  let jt = 0; const seat = LS('seat'); if (seat && seat.c === c && /^[a-z0-9]{4,12}$/.test(seat.p) && (seat.p === me.p || Date.now() - seat.t > 8000)) { me.p = seat.p; SS('pid', me.p); jt = Number(seat.j) || 0; if (jt === 1) create = true; } // alter Platz, falls die Seite zwischendurch zu war
  try { net = await Net.join(c, create, me.p); } catch (e) { busy(false); return msg(e.message === 'nobody' ? 'Unter diesem Code ist gerade kein Raum offen.' : 'Verbindung klappt nicht. Prüf dein Internet und versuch es noch einmal.'); }
  busy(false); msg(''); code = c; creator = create; joinedAt = create ? 1 : jt || Date.now(); leftGame = null; lastPub = ''; grace = Date.now() + 1500; SS('room', { c, create });
  net.presence({ p: me.p, nm: me.nm, sp: me.sp, jt: joinedAt, ...stats() }); mode = 'demo'; show('lobby'); lobbyKey = ''; lobbyUI(people());
}
function leave() { if (net) { net.leave(); net = null; } Net.announce(null); code = null; SS('room', null); LS('seat', null); home(); }
function startNet() {
  const ps = people().slice(0, 6), seats = ps.map(q => ({ p: q.p, nm: q.nm, sp: q.sp, bot: false, lv: q.lv, u: q.u, h: q.h, ad: q.ad })); fill(seats, cfg.bots); if (seats.length < 2) return;
  let n = g && mode === 'net' ? g.n : 0; for (const q of people()) if (q.d.g) n = Math.max(n, int(q.d.g.n, 0, 1e6));
  begin(makeGame(seats, n + 1), [], 'net'); publish(); Net.announce(null);
}
function fill(seats, n) { for (let i = 0; i < n && seats.length < 6; i++) seats.push({ p: 'bot' + i, nm: BOTS[i], sp: (i * 2 + 1 + me.sp) % 6, bot: true, lv: stats().lv, u: cfg.skill === 2 ? stats().u : [0, 0, 0, 0, 0], h: (i * 2 + 1) % 6 }); }
const makeGame = (seats, n) => ({ v: VER, id: rid(), n, seed: Math.floor(Math.random() * 2147483647), map: cfg.map < 0 ? Math.floor(Math.random() * E.MAPS.length) : cfg.map, tm: cfg.tm && seats.length > 2, skill: cfg.skill, seats: cfg.fair ? seats.map(s => ({ ...s, lv: 30, u: [0, 0, 0, 0, 0], ad: 0 })) : seats });
function startRange(w) { const l = stats(), z = { bot: true, lv: 1, u: [0, 0, 0, 0, 0], h: 0 }; delete mem[0]; if (w > 0) mem[0] = w; begin({ ...makeGame([{ p: 'l0', nm: me.nm || 'Du', sp: me.sp, bot: false, ...l }, ...[1, 2, 3].map(i => ({ p: 'z' + i, nm: 'Ziel ' + i, sp: (me.sp + i) % 6, ...z }))], 1), tr: 1, tm: false }, [], 'local'); toast('Übungsplatz', 2200); }
function startLocal() { const seats = []; for (let i = 0; i < humans; i++) seats.push({ p: 'l' + i, nm: i ? 'Spieler ' + (i + 1) : me.nm || 'Spieler 1', sp: (me.sp + i) % 6, bot: false, ...stats(), h: i ? (stats().h + i) % 6 : stats().h }); fill(seats, cfg.bots); if (seats.length < 2) fill(seats, 1); for (const k in mem) delete mem[k]; begin(makeGame(seats, 1), [], 'local'); }
function demo() { mode = 'demo'; const seats = []; for (let i = 0; i < 4; i++) seats.push({ p: 'd' + i, nm: '', sp: (i * 2 + (i > 2 ? 1 : 0)) % 6, bot: true, lv: 30, u: [4, 3, 3, 0, 0], h: (i * 2 + 1) % 6 }); begin({ v: VER, id: 'demo', n: 0, seed: Math.floor(Math.random() * 1e9), map: Math.floor(Math.random() * E.MAPS.length), tm: false, skill: 1, seats }, [], 'demo'); }

// ---------- Menüs ----------
const NOPE = 'Online geht hier nur, wenn du bei Claude angemeldet und zu dieser Seite eingeladen bist. An einem Handy kannst du sofort spielen.';
const msg = t => { $('netmsg').textContent = t; }, busy = b => { $('bNew').disabled = $('bJoin').disabled = b; };
function show(id) { $('menu').hidden = !id; for (const k of ['home', 'setup', 'lobby', 'help', 'shop', 'arms']) $(k).hidden = k !== id; if (id === 'home') lvUI(); }
function home() { rp = null; $('panel').classList.remove('rp'); $('hud').hidden = $('panel').hidden = $('end').hidden = $('pause').hidden = true; weapClose(); $('toast').classList.remove('on'); show('home'); backUI(); demo(); }
function backUI() { const r = SS('room'), b = $('back'); b.replaceChildren(); if (r && /^[A-Z]{4}$/.test(r.c)) { const x = document.createElement('button'); x.textContent = 'Zurück in Raum ' + r.c; x.onclick = () => enter(r.c, r.create); b.append(x); } }
let openKey = ''; function openUI() { const l = Net.openGames().slice(0, 3), k = JSON.stringify(l) + Net.state(); if (k === openKey) return; openKey = k; if (Net.state() === 'none') msg(NOPE); $('open').replaceChildren(...l.map(o => { const b = document.createElement('button'); b.textContent = `Raum ${o.c} von ${o.nm || 'jemandem'} (${o.n})`; b.onclick = () => enter(o.c, false); return b; })); }
function tankIcon(kind, col, o = {}, w = 66) { const c = document.createElement('canvas'); c.width = w * 2; c.height = 104; const k = c.getContext('2d'); k.scale(1.9, 1.9); k.translate(31, 50); drawTank(k, kind, COL[col], 25, { t: 1, ...o }); return c; }
function kindsUI() { $('kinds').replaceChildren(...KINDS.map((n, i) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', n); b.setAttribute('aria-checked', i === me.sp); b.append(tankIcon(i, i, { hat: stats().h })); b.onclick = () => { me.sp = i; LS('kind', i); Save.set({ sp: i }); kindsUI(); }; return b; })); }
function nums(el, vals, cur, set) { el.replaceChildren(...vals.map(([v, t]) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', v === cur); b.onclick = () => { set(v); optsUI(); }; return b; })); }
function optsUI() {
  nums($('oH'), [1, 2, 3, 4].map(n => [n, n]), humans, v => { humans = v; });
  for (const box of document.querySelectorAll('.opts')) {
    const lobby = box.closest('#lobby'); if (!box.firstChild) box.innerHTML = '<div class="opt"><span>Computer</span><div class="num"></div></div><div class="opt"><span>Stärke</span><div class="num"></div></div><div class="opt"><span>Modus</span><div class="num"></div></div><div class="opt"><span>Upgrades</span><div class="num"></div></div><div class="opt"><span>Karte</span><select aria-label="Karte"></select></div>';
    const n = box.querySelectorAll('.num'), sel = box.querySelector('select'); if (!lobby && humans === 1 && !cfg.bots) cfg.bots = 1;
    nums(n[0], [0, 1, 2, 3].map(v => [v, v]), cfg.bots, v => { cfg.bots = v; }); nums(n[1], [[0, 'Leicht'], [1, 'Mittel'], [2, 'Fies']], cfg.skill, v => { cfg.skill = v; }); nums(n[2], [[false, 'Alle gegen alle'], [true, 'Teams']], cfg.tm, v => { cfg.tm = v; }); nums(n[3], [[false, 'Zählen'], [true, 'Faire Runde']], cfg.fair, v => { cfg.fair = v; });
    n[1].parentNode.hidden = !cfg.bots; if (!sel.options.length) { sel.append(new Option('Zufall', -1), ...E.MAPS.map((m, i) => new Option(m.name, i))); sel.onchange = () => { cfg.map = Number(sel.value); optsUI(); }; } sel.value = cfg.map;
  }
  lobbyKey = '';
}
let lobbyKey = '';
function lobbyUI(ps) {
  if ($('lobby').hidden) return; const b = ps[0], mineL = b.me, n = ps.length, k = JSON.stringify([ps.map(p => [p.nm, p.sp, p.p, p.lv, p.h, p.ad]), mineL, cfg, code]); if (k === lobbyKey) return; lobbyKey = k;
  $('rc').textContent = code; $('rhint').textContent = Net.inClaude ? 'Die anderen öffnen dieselbe Seite, tippen den Code ein und sind drin.' : 'Schick den Link an deine Freunde und komm dann hierher zurück. Der Raum läuft über dein Handy.';
  $('ppl').replaceChildren(...ps.map((p, i) => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = p.nm + (p.me ? ' (du)' : ''); const lv = document.createElement('small'); lv.textContent = p.ad ? 'Admin' : 'Level ' + p.lv; s.append(lv); li.append(tankIcon(p.sp, Math.min(i, 5), { hat: p.h, u: p.u }), s); return li; }));
  $('lobby').querySelector('.opts').hidden = !mineL; $('bStart').hidden = !mineL; const tot = Math.min(6, n) + cfg.bots; $('bStart').disabled = tot < 2;
  $('lmsg').textContent = mineL ? (tot < 2 ? (creator ? 'Warte auf Mitspieler oder nimm Computergegner dazu.' : 'Warte auf den Gastgeber. Er muss das Spiel gerade offen haben.') : cfg.tm && tot < 3 ? 'Für Teams braucht ihr mindestens drei Panzer.' : '') : b.nm + ' startet das Spiel.';
  Net.announce(mineL ? { c: code, n, nm: me.nm } : null);
}
const closeOver = () => { $('pause').hidden = true; weapClose(); }, weapClose = () => { $('weap').hidden = true; };
function weapUI() {
  if (!S || mode === 'demo') return; const T = S.tanks[isMine(active()) || mode === 'local' ? active() : Math.max(0, g.seats.findIndex(s => s.p === me.p))], w = E.WEAPONS[aim.w], c = n => n < 0 ? '∞' : n + '×';
  $('bWeap').querySelector('i').innerHTML = ICON[aim.w]; $('bWeap').querySelector('span').textContent = `${w.name} ${c(T.am[aim.w])}`;
  const lvl = g.seats[T.i].lv, order = E.WEAPONS.map((q, i) => i).sort((a, b) => !!T.am[b] - !!T.am[a] || a - b);
  $('wList').replaceChildren(...order.map(i => { const q = E.WEAPONS[i], lock = !T.am[i] && (q.rare || q.lv > lvl); const b = document.createElement('button'); b.innerHTML = `<i>${ICON[i]}</i><span>${q.name} ${lock ? '' : c(T.am[i])}</span><small>${lock && q.rare ? (q.rare > 1 ? 'Nur aus legendären Kisten' : 'Nur aus seltenen Kisten') : lock ? 'Ab Level ' + q.lv + ' oder aus Kisten' : q.txt}</small>`; b.disabled = !T.am[i]; b.setAttribute('aria-pressed', i === aim.w); b.onclick = () => { aim.w = i; mem[active()] = i; weapClose(); weapUI(); tone(400, 600, .06, 'triangle', .12); }; return b; }));
}
let hk = '';
function hudUI() {
  if (mode === 'demo') return; const i = active(), my = myTurn(), left = Math.max(0, Math.ceil(TURN - (Date.now() - turnAt) / 1000)), run = S.phase === 'run';
  const k = [i, my, run, S.wind, aim.a, aim.p, aim.fuel, mode === 'net' ? left : 0, sentTurn, S.phase].join(); if (k === hk) return; hk = k;
  $('who').textContent = rp ? 'Wiederholung' : g.tr ? 'Übungsplatz' : S.phase === 'over' ? 'Vorbei' : my ? (mode === 'net' ? 'Du bist dran' : nameOf(i)) : nameOf(i); $('who').style.color = COL[i][1];
  $('wind').querySelector('b').textContent = Math.abs(S.wind); $('wind').querySelector('svg').style.cssText = `transform:scaleX(${S.wind < 0 ? -1 : 1});opacity:${S.wind ? 1 : .25}`;
  $('clock').hidden = mode !== 'net' || !idle(); $('clock').textContent = left; $('clock').classList.toggle('low', left <= 10);
  $('panel').classList.toggle('off', !my); $('emo').hidden = mode !== 'net' || my || S.phase === 'over' || !g.seats.some(s => s.p === me.p); $('vAng').textContent = (aim.a <= 90 ? aim.a : 180 - aim.a) + '°'; $('vPow').textContent = aim.p; $('fuelBar').style.width = aim.fuel / S.tanks[i].fuel * 100 + '%';
}
function endUI() {
  overShown = true; const nm = i => nameOf(i), win = S.win, mineWin = S.tanks.some((T, i) => T.team === win && (mode === 'net' ? g.seats[i].p === me.p : !g.seats[i].bot));
  $('eT').textContent = win < 0 ? 'Unentschieden!' : g.tm ? (win ? 'Team Frost gewinnt!' : 'Team Glut gewinnt!') : nm(S.tanks.find(T => T.team === win).i) + ' gewinnt!';
  const l = S.tanks.slice().sort((a, b) => (b.team === win) - (a.team === win) || (b.out || 1e9) - (a.out || 1e9) || b.dmg - a.dmg);
  $('eL').replaceChildren(...l.map(T => { const li = document.createElement('li'), s = document.createElement('span'), d = document.createElement('small'); s.textContent = nm(T.i); d.textContent = `${T.dmg} Schaden, ${T.kills} erledigt`; li.append(tankIcon(g.seats[T.i].sp, T.i, { hat: g.seats[T.i].h, u: g.seats[T.i].u }), s, d); return li; }));
  $('end').hidden = false; $('pause').hidden = true; [0, 1, 2, 3].forEach(i => tone((mineWin ? [392, 494, 587, 784] : [392, 370, 330, 262])[i], (mineWin ? [392, 494, 587, 784] : [392, 370, 330, 262])[i], .24, 'triangle', .2, i * .13)); endHost(); rewardUI(); bestUI();
}

// ---------- Level und Werkstatt ----------
function rewardUI() {
  const i = mode === 'net' ? g.seats.findIndex(s => s.p === me.p) : 0, box = $('eX'); box.hidden = i < 0; if (i < 0) return; const T = S.tanks[i], win = T.team === S.win, vsBots = g.seats.filter(s => !s.bot).length < 2;
  const xp = Math.round((20 + T.dmg + 35 * T.kills + (win ? 50 : 0)) * (vsBots ? [.6, .8, 1][g.skill] : 1)), a = Save.award(g.id, { xp, win, kills: T.kills, p: [T.dmg, T.kills, win ? 1 : 0, 1, T.st.w.length, T.st.c, T.st.far] }); if (!a) { box.hidden = true; return; }
  const up = a.to.l > a.from.l, news = up ? [...E.WEAPONS.filter(w => w.lv > a.from.l && w.lv <= a.to.l).map(w => w.name), ...HATS.filter(h => h.lv > a.from.l && h.lv <= a.to.l).map(h => h.name)] : [];
  $('xT').textContent = up ? `Level ${a.to.l} erreicht!` : `Level ${a.to.l}`; $('xG').textContent = `+${a.xp} Punkte, +${a.coins} Schrauben`; $('xN').textContent = [a.won.length ? 'Tagesaufgabe geschafft: ' + a.won.join(', ') : '', news.length ? 'Neu für dich: ' + news.join(', ') : ''].filter(Boolean).join('. ');
  const bar = $('xB'); bar.style.width = (up ? 0 : a.from.have / a.from.need * 100) + '%'; setTimeout(() => { bar.style.width = a.to.have / a.to.need * 100 + '%'; }, 250); if (up) [523, 659, 784, 1047].forEach((f, k) => tone(f, f, .2, 'triangle', .18, .7 + k * .11));
  if (net) net.presence(stats());
}
function lvUI() { const l = Save.level(); $('sL').textContent = l.l; $('sB').style.width = l.have / l.need * 100 + '%'; $('sS').textContent = Save.coins(); if (!$('shop').hidden) shopUI(); }
function shopUI() {
  $('adm').hidden = !Admin.known(); $('bAdm').textContent = Admin.on() ? 'An' : 'Aus'; $('bAdm').setAttribute('aria-pressed', Admin.on());
  const l = Save.level(), d = Save.get(), c = Save.coins(); $('hL').textContent = 'Level ' + l.l; $('hB').style.width = l.have / l.need * 100 + '%'; $('hN').textContent = l.l >= 30 ? 'Höchstes Level' : `${l.have} von ${l.need} Punkten`; $('hS').textContent = c + ' Schrauben';
  const nx = E.WEAPONS.filter(w => w.lv > l.l).sort((a, b) => a.lv - b.lv)[0]; $('hX').textContent = nx ? `Nächste Waffe: ${nx.name} auf Level ${nx.lv}` : 'Alle Waffen freigeschaltet';
  $('tasks').replaceChildren(...Save.tasks().map(q => { const li = document.createElement('li'), p = document.createElement('p'), b = document.createElement('b'), u = document.createElement('u'), s = document.createElement('s'), o = document.createElement('span'); b.textContent = q.text; s.style.width = (q.done ? 100 : q.have / q.n * 100) + '%'; u.append(s); p.append(b, u); o.textContent = q.done ? 'Geschafft' : '+' + q.s; li.className = q.done ? 'done' : ''; li.append(p, o); return li; }));
  $('big').replaceChildren(tankIcon(me.sp, me.sp, { hat: stats().h, u: stats().u }));
  $('ups').replaceChildren(...E.UPS.map((u, i) => { const li = document.createElement('li'), n = d.u[i], b = document.createElement('button'), p = document.createElement('p'); p.innerHTML = `<b>${u.name}</b><small>${u.txt}</small><i>${[0, 1, 2, 3, 4].map(k => `<s${k < n ? ' class="on"' : ''}></s>`).join('')}</i>`; b.textContent = n >= 5 ? 'Voll' : Save.COST[n]; b.setAttribute('aria-label', n >= 5 ? u.name + ' voll ausgebaut' : `${u.name} verbessern für ${Save.COST[n]} Schrauben`); b.disabled = n >= 5 || c < Save.COST[n]; b.onclick = () => { if (Save.buy(i)) { tone(500, 900, .15, 'triangle', .2); lvUI(); } }; li.append(p, b); return li; }));
  $('hats').replaceChildren(...HATS.map((h, i) => { const b = document.createElement('button'), t = document.createElement('small'); const no = l.l < h.lv && !Admin.on(); t.textContent = no ? 'Level ' + h.lv : h.name; b.disabled = no; b.setAttribute('aria-pressed', d.hat === i); b.append(tankIcon(me.sp, me.sp, { hat: i }), t); b.onclick = () => { Save.set({ hat: i }); kindsUI(); lvUI(); }; return b; }));
  $('cloud').hidden = !Save.online; $('cT').textContent = !Save.online ? 'Dein Spielstand ist auf diesem Gerät gespeichert.' : { ok: 'Online gespeichert. Mit diesem Code spielst du auf jedem Gerät weiter. Heb ihn gut auf und zeig ihn niemandem:', off: 'Gerade keine Verbindung. Dein Stand liegt auf dem Handy und wird später hochgeladen.', deny: 'Die Datenbank lehnt das Speichern ab. Dein Stand liegt sicher auf dem Handy. Bitte prüfe die Regeln in Firebase.', wait: 'Verbinde mit dem Online-Speicher …' }[Save.state()]; $('cC').textContent = Save.code();
}
// Waffenkammer: alle Waffen mit Stärke, Herkunft und Kistenchance
const MANY = { tri: 3, hop: 4, split: 5, rain: 8, nail: 10, hive: 6, air: 7, wave: 12 };
function armsUI() {
  const lv = Save.level().l, W = E.WEAPONS.map((w, i) => ({ ...w, i, own: Admin.on() || !w.rare && (w.lv || 1) <= lv })), sets = [['Deine Waffen', W.filter(w => w.own)], ['Kommt mit höherem Level', W.filter(w => !w.own && !w.rare).sort((a, b) => a.lv - b.lv)], ['Spezialwaffen aus Lootdrops', W.filter(w => w.rare)]];
  $('aT').textContent = Admin.on() ? 'Admin-Modus: Du hast in jeder Runde alle Waffen unbegrenzt. Tippe auf eine, um sie auszuprobieren.' : `${W.filter(w => w.own).length} von ${W.length} Waffen hast du von Anfang an dabei. Tippe auf eine, um sie auszuprobieren.`;
  $('aL').replaceChildren(...[sets[2], sets[0], sets[1]].filter(s => s[1].length).flatMap(([t, l]) => { const h = document.createElement('h3'), d = document.createElement('div'); h.textContent = t; d.className = 'arms';
    d.append(...l.map(w => { const b = document.createElement('button'), n = MANY[w.k] || 1, p = Math.min(100, w.d * (1 + (n - 1) * .3) * 1.05), ch = Math.max(1, Math.round(E.chance(w.i) * 100)), bar = (t, v, x) => `<span class="bar"><em>${t}</em><u><s style="width:${v}%"></s></u><em>${x}</em></span>`;
      b.className = w.rare ? 'r' + w.rare : w.own ? '' : 'lock'; b.innerHTML = `<i>${ICON[w.i]}</i><b>${w.name}</b><small>${w.txt}</small>${w.d ? bar('Schaden', p, (n > 1 ? n + ' × ' : '') + w.d) + bar('Radius', Math.min(100, w.r / 1.8), w.r) : ''}<small class="tag">${Admin.on() ? 'Unbegrenzt' : w.rare ? 'Nur aus Kisten' : w.n < 0 ? 'Geht nie aus' : w.own ? w.n + '× im Startvorrat' : 'Ab Level ' + w.lv}${w.n < 0 ? '' : `, in ${ch} von 100 Kisten`}</small>`;
      b.onclick = () => startRange(w.i); return b; })); return [h, d]; }));
}
$('bArms').onclick = () => { show('arms'); armsUI(); $('arms').scrollTop = 0; };
$('bShop').onclick = () => { show('shop'); shopUI(); };
$('cCopy').onclick = async () => { try { await navigator.clipboard.writeText(Save.code()); $('cM').textContent = 'Code kopiert.'; } catch (e) { $('cM').textContent = 'Kopieren klappt hier nicht. Schreib den Code ab.'; } };
$('cLoad').onclick = async () => { $('cM').textContent = 'Lade …'; if (await Admin.enter($('cIn').value)) { $('cIn').value = ''; $('cM').textContent = 'Admin-Modus ist an. Dein Spielstand bleibt unverändert.'; $('shop').scrollTop = 0; return; } const e = await Save.load($('cIn').value); $('cM').textContent = e || 'Spielstand geladen.'; if (!e) { const d = Save.get(); $('cIn').value = ''; if (d.nm) { me.nm = d.nm; $('nm').value = d.nm; LS('name', d.nm); } me.sp = d.sp; LS('kind', d.sp); kindsUI(); lvUI(); } };
Save.onChange(() => lvUI()); Admin.onChange(() => { kindsUI(); lvUI(); if (net) net.presence(stats()); }); $('bAdm').onclick = () => Admin.set(!Admin.on());

function endHost() { const h = mode !== 'net' || boss().me; $('bAgain').hidden = !h; $('eM').textContent = h ? '' : boss().nm + ' kann die Revanche starten.'; }

$('nm').value = me.nm; $('nm').onchange = () => { me.nm = str($('nm').value, 14); LS('name', me.nm); Save.set({ nm: me.nm }); };
$('code').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); };
$('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
$('bNew').onclick = () => { let c = ''; for (let i = 0; i < 4; i++) c += 'ABCDEFGHKLMNPRSTUVWXYZ'[Math.floor(Math.random() * 22)]; enter(c, true); };
$('bJoin').onclick = () => enter($('code').value, false); $('bLocal').onclick = () => { optsUI(); show('setup'); }; $('bHelp').onclick = () => show('help');
$('bGo').onclick = startLocal; $('bRange').onclick = () => startRange(); $('bStart').onclick = startNet; $('bLeave').onclick = leave;
for (const b of document.querySelectorAll('[data-home]')) b.onclick = () => show('home'); for (const b of document.querySelectorAll('[data-close]')) b.onclick = closeOver;
for (const id of ['weap', 'pause']) $(id).onclick = e => { if (e.target === $(id)) closeOver(); };
$('bWeap').onclick = () => { if (myTurn()) { weapUI(); $('weap').hidden = false; } }; $('bFire').onclick = () => { if (mode === 'net' && Date.now() - turnAt < 700) return; fire(); };
$('bMenu').onclick = () => { if (rp) return stopReplay(); $('pMsg').textContent = mode === 'net' ? `Raum ${code}. Das Spiel läuft weiter, während das Menü offen ist.` : g.tr ? 'Übungsplatz: alle Waffen, unbegrenzte Munition, keine Punkte. Getroffene Ziele kommen woanders wieder.' : `Karte: ${E.MAPS[g.map].name}, Runde ${S.round}`; $('pause').hidden = false; };
const snd = () => { $('bSnd').textContent = mute ? 'Ton ist aus' : 'Ton ist an'; }; snd(); $('bSnd').onclick = () => { mute = !mute; LS('mute', mute); wake(); snd(); };
const out = () => { if (net) leave(); else home(); }; $('bQuit').onclick = out; $('bOut').onclick = out;
$('bAgain').onclick = () => { if (mode === 'net') startNet(); else startLocal(); };
$('bZoom').onclick = () => { cam.wide = !cam.wide; cam.tz = baseZ(); if (!cam.wide) { const T = S.tanks[S.act]; look(T.x, T.y - lift()); } else look(S.W / 2, 700); };
if (Net.inClaude) { $('share').innerHTML = '<claude-share></claude-share>'; } else {
  const b = document.createElement('button'); b.className = 'big'; b.textContent = 'Link teilen'; b.onclick = async () => { const url = location.origin + location.pathname + '#' + code; try { if (navigator.share) await navigator.share({ title: 'Kettenkrach', text: 'Spiel mit! Raum ' + code, url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Link kopiert'; } } catch (e) {} }; $('share').append(b);
}

// ---------- Eingabe ----------
const change = () => { if (S) hudUI(); };
let drive = 0, speed = 0, steep = 0, puffAt = 0;
function driving(dt) { // weiches Anfahren und Ausrollen
  if (!myTurn()) { drive = speed = 0; return; } speed += ((drive ? drive * 125 : 0) - speed) * Math.min(1, dt * (drive ? 7 : 14)); if (Math.abs(speed) < 4) { speed = 0; return; }
  if (!nudge('move', Math.sign(speed), Math.abs(speed) * dt)) speed = 0;
}
const gyf = x => { const a = E.clamp(Math.floor(x), 0, S.W - 1), k = x - a; return S.top[a] * (1 - k) + S.top[a + 1] * k; };
function nudge(k, d, step) {
  if (!myTurn()) return false;
  if (k === 'ang') aim.a = E.clamp(aim.a + d, -45, 225); if (k === 'pow') aim.p = E.clamp(aim.p + d, 5, 100);
  if (k === 'move') { if (S.tanks[active()].ice) { toast('Festgefroren!', 700); return false; } const by = step || 2, n = E.clamp(aim.x + d * by, Math.max(20, aim.x0 - S.tanks[active()].fuel), Math.min(S.W - 20, aim.x0 + S.tanks[active()].fuel)); if (n === aim.x) return false; if (E.gy(S, n + d * 5) < E.gy(S, n - d) - 14) { if (!steep) toast('Zu steil', 500); steep = 1; return false; } steep = 0; aim.x = n; aim.fuel = S.tanks[active()].fuel - Math.abs(n - aim.x0); cam.wide = false; look(aim.x, E.gy(S, aim.x) - lift()); if (T0 > puffAt) { puffAt = T0 + .09; noise(.1, 260, 110, .1); put({ k: 'puff', x: aim.x - d * 24, y: E.gy(S, aim.x) - 3, vx: -d * 30, vy: -22, r: R(4, 7), l: .5, c: SKIN[g.map].edge }); } }
  change(); return true;
}
for (const b of document.querySelectorAll('[data-h]')) {
  const [k, d] = b.dataset.h.split(','); let t = 0;
  const stop = () => { clearTimeout(t); t = 0; if (k === 'move') drive = 0; };
  b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} stop(); if (k === 'move') { drive = +d; speed = speed || +d * 45; return; } let n = 0; const go = () => { if (!nudge(k, +d)) return stop(); if (k !== 'move') tone(700, 700, .02, 'square', .03); n++; t = setTimeout(go, n < 2 ? 300 : n < 12 ? 80 : 30); }; go(); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = stop; b.oncontextmenu = e => e.preventDefault();
  b.onclick = e => { if (e.detail === 0) nudge(k, +d); }; // Tastatur
}
// Feineinstellung: seitlich über die Zahl wischen
for (const el of document.querySelectorAll('[data-s]')) {
  const k = el.dataset.s; let x0 = null, v0 = 0;
  el.onpointerdown = e => { if (!myTurn()) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} x0 = e.clientX; v0 = k === 'ang' ? aim.a : aim.p; el.classList.add('hot'); };
  el.onpointermove = e => { if (x0 === null || !myTurn()) return; const n = Math.round((e.clientX - x0) / 6); if (k === 'ang') aim.a = E.clamp(v0 - n, -45, 225); else aim.p = E.clamp(v0 + n, 5, 100); change(); };
  el.onpointerup = el.onpointercancel = () => { x0 = null; el.classList.remove('hot'); };
}
let hist = [], tapAt = null;
const ptr = new Map(); let grip = null, pinch = null, off = { x: 0, y: 0 };
const mini = () => land() ? { x: Math.round(VW * .5) + 6, y: 8, w: Math.round(VW * .5) - 14, h: 44 } : { x: 8, y: 60, w: Math.min(VW - 16, 560), h: 44 };
const tankPos = () => ({ x: sx(aim.x), y: sy(gyf(aim.x) - 21) });
function setAim(x, y) { const t = tankPos(), dx = x - t.x, dy = t.y - y, l = Math.hypot(dx, dy); if (l < 24) return; let a = Math.round(Math.atan2(dy, dx) * 180 / Math.PI); if (a < -90) a += 360; aim.a = E.clamp(a, -45, 225); aim.p = Math.round(E.clamp((l - 30) / reach() , 5, 100)); change(); }
const toMini = x => { const m = mini(); cam.wide = false; cam.tz = baseZ(); const w = E.clamp((x - m.x) / m.w, 0, 1) * S.W; look(w, E.gy(S, w) - lift()); };
cv.onpointerdown = e => {
  if (rp) return stopReplay();
  if (mode === 'demo') return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; try { cv.setPointerCapture(e.pointerId); } catch (_) {} ptr.set(e.pointerId, { x, y });
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.tz, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; grip = null; return; }
  if (ptr.size > 2) return; const m = mini(); if (x > m.x && x < m.x + m.w && y > m.y - 4 && y < m.y + m.h + 6) { grip = 'mini'; return toMini(x); }
  const t = myTurn() ? tankPos() : null, h = t && handle(); grip = t && (Math.hypot(x - t.x, y - t.y) < 85 || Math.hypot(x - h.x, y - h.y) < 52) ? 'aim' : 'pan'; hist = []; tapAt = grip === 'aim' && Math.hypot(x - t.x, y - t.y) < 34 ? { x, y, t: performance.now() } : null; off = grip === 'aim' && h && Math.hypot(x - h.x, y - h.y) < 52 ? { x: h.x - x, y: h.y - y } : { x: 0, y: 0 };
};
cv.onpointermove = e => {
  const q = ptr.get(e.pointerId); if (!q) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, dx = x - q.x, dy = y - q.y; q.x = x; q.y = y;
  if (ptr.size === 2 && pinch) { const [a, b] = [...ptr.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; cam.tz = cam.z = E.clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, Math.max(.2, wideZ()), 1.8); cam.wide = false; cam.tx = cam.x -= (mx - pinch.mx) / cam.z; cam.ty = cam.y -= (my - pinch.my) / cam.z; pinch.mx = mx; pinch.my = my; return; }
  if (grip === 'mini') toMini(x); else if (grip === 'aim') { if (tapAt && Math.hypot(x - tapAt.x, y - tapAt.y) < 9) return; tapAt = null; if (myTurn()) { setAim(x + off.x, y + off.y); hist.push([performance.now(), aim.a, aim.p]); if (hist.length > 40) hist.shift(); } } else if (grip === 'pan') { cam.tx = cam.x - dx / cam.z; cam.ty = cam.y - dy / cam.z; cam.x = cam.tx; cam.y = cam.ty; }
};
cv.onpointerup = cv.onpointercancel = e => { ptr.delete(e.pointerId);
  if (grip === 'aim' && myTurn()) {
    if (tapAt) { if (performance.now() - tapAt.t < 300) { aim.a = 180 - aim.a; tone(500, 700, .08, 'triangle', .14); change(); } } // Tippen dreht das Rohr um
    else { const now = performance.now(), l = hist[hist.length - 1], q = hist.filter(v => now - v[0] > 70).pop(); if (l && q && Math.abs(l[1] - q[1]) < 7 && Math.abs(l[2] - q[2]) < 7) { aim.a = q[1]; aim.p = q[2]; change(); } } // Wackler beim Loslassen ignorieren
    tapAt = null;
  }
 if (ptr.size < 2) pinch = null; if (!ptr.size) grip = null; };
cv.onwheel = e => { if (mode !== 'demo') cam.tz = E.clamp(cam.tz * (e.deltaY < 0 ? 1.1 : .9), Math.max(.2, wideZ()), 1.8); };
for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
const KEYS = { ArrowLeft: ['ang', 1], ArrowRight: ['ang', -1], ArrowUp: ['pow', 1], ArrowDown: ['pow', -1] }, DRIVE = { a: -1, d: 1 };
addEventListener('keydown', e => {
  if (e.key === 'Escape' && mode !== 'demo' && $('end').hidden) { if (!$('weap').hidden || !$('pause').hidden) closeOver(); else $('bMenu').click(); return; }
  if (mode === 'demo' || e.metaKey || e.ctrlKey || /INPUT|SELECT/.test(e.target.tagName) || !$('weap').hidden || !$('pause').hidden || !$('end').hidden) return;
  const k = e.key.toLowerCase();
  if (KEYS[e.key]) { const [a, d] = KEYS[e.key]; for (let i = 0; i < (e.shiftKey ? 5 : 1); i++) nudge(a, d); e.preventDefault(); }
  else if (DRIVE[k]) { if (!e.repeat) { drive = DRIVE[k]; speed = speed || drive * 45; } }
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) fire(); }
  else if (k === 'w') $('bWeap').click(); else if (k === 'f') { if (!myTurn()) return; aim.a = 180 - aim.a; change(); } else if (k === 'm') $('bZoom').click();
});
addEventListener('keyup', e => { if (DRIVE[e.key.toLowerCase()]) drive = 0; if (e.key === ' ' && mode !== 'demo' && $('end').hidden && $('pause').hidden && $('weap').hidden) e.preventDefault(); }); addEventListener('blur', () => { drive = 0; });
function handle() { const t = tankPos(), a = E.rad(aim.a), l = 30 + aim.p * reach(); return { x: t.x + Math.cos(a) * l, y: t.y - Math.sin(a) * l }; }

// ---------- Effekte ----------
const put = o => { if (FX.length < 420) FX.push(Object.assign({ vx: 0, vy: 0, g: 0, t: 0 }, o)); }, R = (a, b) => a + Math.random() * (b - a);
function events() {
  const K = SKIN[g.map];
  for (const e of S.ev) {
    if (e.e === 'shot') { rec = isMine(S.act) && S.shots.length ? { s: S.shots[S.shots.length >> 1], pts: [], a: S.last.a, p: S.last.p } : null; if (rec) trails[S.act] = rec; put({ k: 'glow', x: e.x, y: e.y, r: 70, l: .16, c: '#ffe9a0' }); kick[S.act] = 9; noise(.22, 2200, 200, .3); tone(e.k === 'beam' ? 1800 : 240, 60, .2, e.k === 'beam' ? 'sawtooth' : 'square', .1); for (let i = 0; i < 8; i++) put({ k: 'puff', x: e.x, y: e.y, vx: Math.cos(E.rad(e.a)) * R(20, 120) + R(-20, 20), vy: -Math.sin(E.rad(e.a)) * R(20, 120), r: R(4, 9), l: R(.3, .6), c: '#fff6e0' }); }
    if (e.e === 'shot' && e.k === 'nuke' && mode !== 'demo') { alarm = 2.4; for (let i = 0; i < 3; i++) { tone(420, 760, .36, 'sawtooth', .1, i * .74); tone(760, 420, .36, 'sawtooth', .1, i * .74 + .37); } }
    if (e.e === 'shot' && e.k === 'snipe') { noise(.3, 6000, 500, .4); tone(1500, 90, .16, 'sawtooth', .12); }
    if (e.e === 'snipe') { put({ k: 'ring', x: e.x, y: e.y, r: 46, l: .3, c: e.hit ? '#ff5b4d' : '#fff' }); if (e.hit) for (const a of [0, 1, 2, 3]) put({ k: 'beam', x: e.x + Math.cos(a * TAU / 4) * 16, y: e.y + Math.sin(a * TAU / 4) * 16, x2: e.x + Math.cos(a * TAU / 4) * 52, y2: e.y + Math.sin(a * TAU / 4) * 52, l: .6, r: 3, c: '#ff5b4d' }); }
    if (e.e === 'plane') { put({ k: 'plane', x: e.x - e.d * 470, y: e.y, vx: e.d * 360, d: e.d, l: 3.1 }); noise(1.8, 320, 140, .3); look(e.x, e.y + (VH / 2 - (land() ? 120 : 165)) / cam.tz); hold = 1.1; }
    if (e.e === 'fuse') { put({ k: 'suck', x: e.x, y: e.y, r: 190, l: .7, c: '#ffd13f' }); tone(200, 1600, .68, 'sine', .16); look(e.x, e.y - 90); hold = 1; }
    if (e.e === 'nuke') { put({ k: 'shroom', x: e.x, y: E.gy(S, e.x) - 30, l: 4.4 }); cloud = 3.1; cam.tz = Math.min(cam.tz, VH / 740); look(e.x, e.y - 150); hold = 3.1; if (!calmMotion) { blink = .9; cam.shake = 34; } noise(2.6, 700, 30, .65); tone(60, 24, 2.2, 'sine', .36); for (let i = 0; i < 3; i++) put({ k: 'ring', x: e.x, y: e.y, r: 260 + i * 170, l: .7 + i * .25, c: '#fff3c9' }); for (let i = 0; i < 22; i++) { const d = i % 2 ? 1 : -1; put({ k: 'puff', x: e.x + d * R(20, 90), y: e.y + R(-20, 30), vx: d * R(60, 300), vy: R(-26, 4), r: R(18, 36), l: R(1.4, 2.6), c: '#e8cfae' }); } }
    if (e.e === 'boom') {
      const r = e.r; if (cloud <= 0) { look(e.x, Math.min(e.y, 800) - 60); hold = .55; } cam.shake = Math.max(cam.shake, calmMotion ? 0 : r * .16); noise(.25 + r / 160, 900, 50, Math.min(.6, .22 + r / 220)); tone(130, 32, .25 + r / 300, 'sine', .32);
      put({ k: 'ring', x: e.x, y: e.y, r: r * 1.35, l: .4, c: '#fff' }); put({ k: 'ball', x: e.x, y: e.y, r: r * 1.2, l: .55 }); put({ k: 'glow', x: e.x, y: e.y, r: r * 3.6, l: .5, c: '#ffb35c' }); if (r > 80 && !calmMotion) blink = .32;
      for (let i = 0; i < 6 + r / 9; i++) { const a = R(0, TAU), v = R(160, 330) + r * 2; put({ k: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 300, r: R(1.5, 3), l: R(.25, .55), c: i % 2 ? '#fff3b8' : '#ffb03b' }); }
      for (let i = 0; i < 9 + r / 7; i++) { const a = R(0, TAU), v = R(40, 190) + r; put({ k: 'bit', x: e.x + Math.cos(a) * r * .5, y: e.y + Math.sin(a) * r * .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, g: 620, r: R(2.5, 6), l: R(.6, 1.2), c: i % 3 ? K.g : K.edge }); }
      for (let i = 0; i < 7; i++) put({ k: 'puff', x: e.x + R(-r, r) * .5, y: e.y + R(-r, r) * .4, vx: R(-24, 24), vy: R(-70, -20), r: r * R(.18, .36), l: R(.7, 1.3), t: R(-.42, -.28), c: K.night ? '#7d6796' : '#d9c8b6' });
    }
    if (e.e === 'keg') { tone(70, 30, .5, 'sine', .3); for (let i = 0; i < 10; i++) put({ k: 'bit', x: e.x, y: e.y - 14, vx: R(-260, 260), vy: R(-420, -120), g: 700, r: R(3, 6), l: 1.2, c: i % 2 ? '#e63b2f' : '#2b1c30' }); }
    if (e.e === 'zap') { put({ k: 'zap', x: e.x, y: e.y, x2: e.x2, y2: e.y2, l: .55 }); noise(.2, 5000, 1200, .22); tone(1400, 200, .18, 'sawtooth', .08); hold = .6; look(e.x2, e.y2); }
    if (e.e === 'sun') { put({ k: 'beam', x: e.x, y: e.y + 10, x2: e.x, y2: e.y - 1500, l: .9, r: 30, c: '#ffd13f' }); put({ k: 'ball', x: e.x, y: e.y, r: 70, l: .6 }); if (!calmMotion) blink = .55; cam.shake = calmMotion ? 0 : 14; noise(.8, 1800, 60, .5); tone(90, 40, .7, 'sawtooth', .16); hold = 1; look(e.x, e.y - 60); }
    if (e.e === 'frost') { put({ k: 'ring', x: e.x, y: e.y, r: e.r * 1.5, l: .5, c: '#c6f4ff' }); for (let i = 0; i < 26; i++) put({ k: 'bit', x: e.x, y: e.y, vx: R(-190, 190), vy: R(-240, 40), g: 260, r: R(2, 5), l: R(.6, 1.1), c: i % 2 ? '#fff' : '#8ee6f5' }); tone(2000, 900, .3, 'triangle', .12); }
    if (e.e === 'pull') { for (let i = 0; i < 3; i++) put({ k: 'suck', x: e.x, y: e.y, r: 250 - i * 60, l: .5 + i * .08, c: '#ff9c9c' }); tone(120, 500, .5, 'sawtooth', .1); look(e.x, e.y - 40); hold = .7; }
    if (e.e === 'shield') { put({ k: 'ring', x: e.x, y: e.y - 15, r: 60, l: .5, c: '#8ee6f5' }); [440, 660].forEach((f, i) => tone(f, f * 1.2, .2, 'sine', .18, i * .1)); }
    if (e.e === 'block') { TXT.push({ x: e.x, y: e.y - 76, s: '-' + e.d, t: 0, c: '#8ee6f5' }); put({ k: 'ring', x: e.x, y: e.y - 15, r: 48, l: .3, c: '#e4fbff' }); tone(900, 500, .12, 'sine', .14); }
    if (e.e === 'mine') { tone(240, 160, .12, 'square', .08); put({ k: 'puff', x: e.x, y: e.y - 5, r: 9, l: .5, c: K.edge }); }
    if (e.e === 'hurt' && mode !== 'demo' && S.tanks[e.i].team !== S.tanks[S.act].team) {
      if (feat.turn !== S.turn || feat.g !== g.id) feat = { turn: S.turn, g: g.id, hit: new Set(), ko: 0, said: new Set() }; const T = S.tanks[e.i], A = S.tanks[S.act]; feat.hit.add(e.i); if (!T.alive) feat.ko++;
      const say = (k, s) => { if (feat.said.has(k)) return; feat.said.add(k); TXT.push({ x: e.x, y: e.y - 118, s, t: -.25, c: '#ffd166', px: 34, n: feat.said.size - 1 }); [660, 880, 1100].forEach((f, i) => tone(f, f, .12, 'triangle', .13, .2 + i * .07)); };
      if (feat.ko === 2) say('ko', 'Doppel-K. o.!'); else if (feat.hit.size === 2) say('zwei', 'Doppeltreffer!'); else if (feat.hit.size === 3) say('drei', 'Dreifachtreffer!');
      if (S.ev.some(q => q.e === 'snipe' && q.hit)) say('snipe', 'Volltreffer!');
      if (Math.abs(A.x - T.x) > 900) say('weit', 'Weitschuss!'); if (T.alive && T.hp <= 8) say('knapp', 'Gerade noch!');
    }
    if (e.e === 'hurt') { flash[e.i] = .22; squash[e.i] = .3; if (!calmMotion && mode !== 'demo') { freeze = Math.max(freeze, e.d > 24 ? .09 : .05); if (S.tanks[e.i].hp <= 0) slow = 1; } TXT.push({ x: e.x, y: e.y - 62, s: '-' + e.d, t: 0, c: '#fff' }); tone(300, 140, .1, 'sawtooth', .08); }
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
// ---------- Wiederholung: der Zug mit dem meisten Schaden, aus dem Zugprotokoll neu gerechnet ----------
let rp = null, best = null;
function findBest() {
  const Q = E.create(g); let b = null;
  for (let n = 0; n < log.length && Q.phase === 'aim'; n++) { const A = Q.tanks[Q.act], foe = T => T.team !== A.team, hp = Q.tanks.map(T => T.hp), k = Q.tanks.filter(T => foe(T) && T.alive).length; E.act(Q, log[n]); E.finish(Q);
    const d = Q.tanks.reduce((s, T, i) => s + (foe(T) ? Math.max(0, hp[i] - T.hp) : 0), 0), ko = k - Q.tanks.filter(T => foe(T) && T.alive).length; if (!b || d + ko * 15 >= b.v) b = { v: d + ko * 15, n, d, i: A.i }; }
  return b && b.d >= 20 ? b : null;
}
function startReplay() {
  if (!best || rp || S.phase !== 'over') return; const mk = () => { const Q = E.create(g); for (let n = 0; n < best.n; n++) { E.act(Q, log[n]); E.finish(Q); } E.act(Q, log[best.n]); return Q; };
  const P = mk(), foe = P.tanks[P.act].team; let hit = 0; while (P.phase === 'run' && !hit) { P.ev = []; E.step(P); if (P.ev.some(e => e.e === 'hurt' && P.tanks[e.i].team !== foe)) hit = P.t; }
  rp = { S, hit, wait: .9 }; S = mk(); FX = []; TXT = []; acc = freeze = slow = alarm = cloud = 0; hold = 0; rec = null; feat = { turn: -1 }; $('panel').classList.add('rp'); $('end').hidden = true; const T = S.tanks[S.act]; cam.wide = false; cam.tz = baseZ(); look(T.x, T.y - lift()); toast('Wiederholung', 1300);
}
function stopReplay() { if (!rp) return; S = rp.S; rp = null; feat = { turn: -1 }; $('panel').classList.remove('rp'); FX = []; TXT = []; freeze = slow = alarm = cloud = blink = 0; cam.tz = baseZ(); $('end').hidden = false; }
function bestUI() { best = g.tr ? null : findBest(); $('bBest').hidden = !best; if (best) { const s = document.createElement('span'); s.textContent = `: ${nameOf(best.i)}, ${best.d} Schaden`; $('bBest').replaceChildren('Bester Schuss', s); } }
$('bBest').onclick = startReplay;
let feat = { turn: -1 }, alarm = 0, cloud = 0, hold = 0, blink = 0, freeze = 0, slow = 0, rec = null; const flash = [], trails = {}, squash = [], fell = [];

function draw(dt) {
  const c = cx, t = T0, shx = cam.shake * Math.sin(t * 71), shy = cam.shake * Math.cos(t * 83), z = cam.z, map = g.map;
  c.setTransform(DPR, 0, 0, DPR, 0, 0); drawSky(c, VW, VH, map, cam, t); if (!calmMotion) drawAir(c, VW, VH, map, cam, t);
  const wT = () => c.setTransform(DPR * z, 0, 0, DPR * z, DPR * (VW / 2 - cam.x * z + shx), DPR * (VH / 2 - cam.y * z + shy)); wT();
  const x0 = wx(0) - 12, x1 = wx(VW) + 12; 
  // Seitenflächen außerhalb des Spielfelds
  drawProps(c, S, map, x0, x1, t); drawGround(c, S, map, x0, x1, Math.max(1100, wy(VH) + 20), t);
  for (const k of S.kegs) { c.save(); c.translate(k.x, k.y + 2); drawKeg(c, t, k.on); c.restore(); }
  for (const q of S.mines) { c.save(); c.translate(q.x, q.y + 1); drawMine(c, t, q.on); c.restore(); }
  const live = idle() && active(), aiming = aimView();
  for (const C of S.crates) { C.d = Math.max(0, (C.d ?? 1) - dt * .9); const q = C.k < 0 ? 0 : E.WEAPONS[C.k].rare || 0; c.save(); c.translate(C.x, C.y - C.d * 520); if (C.d > 0) { c.fillStyle = ['#ff5b4d', '#3d8bff', '#ffc42b'][q]; c.beginPath(); c.arc(0, -56, 27, Math.PI, 0); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-26, -56); c.lineTo(-9, -24); c.moveTo(26, -56); c.lineTo(9, -24); c.stroke(); } if (q) drawRays(c, t, q, calmMotion); drawCrate(c, t, C.k, q); c.restore(); }
  for (const T of S.tanks) {
    const act = aiming && aiming.i === T.i, x = act ? aiming.x : T.x, y = act && T.y >= E.gy(S, T.x) - 1 ? gyf(x) : T.y, sl = (gyf(x + 14) - gyf(x - 14)) / 28;
    if (fell[T.i] && T.vy === 0) { squash[T.i] = .4; for (let i = 0; i < 6; i++) put({ k: 'puff', x: x + R(-22, 22), y, vx: R(-50, 50), vy: R(-30, -5), r: R(5, 9), l: .5, c: '#e8d9c6' }); } fell[T.i] = T.vy > 2.5; squash[T.i] = Math.max(0, (squash[T.i] || 0) - dt);
    if (T.alive && T.hp < T.mx * .35 && Math.random() < dt * 7) put({ k: 'puff', x: x + R(-6, 6), y: y - 34, vx: R(-8, 8) + S.wind, vy: -46, r: R(4, 8), l: 1.1, c: '#5b4f60' });
    kick[T.i] = Math.max(0, (kick[T.i] || 0) - dt * 40); if (!T.alive && !T.sunk) T.sunk = 1;
    c.save(); c.translate(x, y + 2); { const q = calmMotion ? 0 : squash[T.i] > 0 ? Math.sin(squash[T.i] * 26) * squash[T.i] * .7 : 0, b = calmMotion || !T.alive ? 0 : Math.sin(t * 2.4 + T.i) * .012 + (act && Math.abs(speed) > 5 && isMine(T.i) ? Math.sin(t * 34) * .025 : 0); c.scale(1 + q - b, 1 - q + b); } drawTank(c, g.seats[T.i].sp, COL[T.i], act ? aiming.a : T.ang, { t, i: T.i, dead: !T.alive, tilt: E.clamp(Math.atan(sl), -.6, .6), kick: kick[T.i], hat: g.seats[T.i].h, u: T.u, ice: T.ice, roll: x });
    if (T.alive && flash[T.i] > 0) { flash[T.i] -= dt; c.globalAlpha = Math.min(.75, flash[T.i] * 4); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -20, 17, Math.PI, 0); c.lineTo(27, -9); c.lineTo(25, 2); c.lineTo(-25, 2); c.lineTo(-27, -9); c.fill(); c.globalAlpha = 1; }
    if (T.alive && T.sh > 0) { const q = c.createRadialGradient(-10, -30, 6, 0, -16, 42); q.addColorStop(0, '#ffffff30'); q.addColorStop(.75, '#8ee6f530'); q.addColorStop(1, '#8ee6f5b0'); c.fillStyle = q; c.beginPath(); c.ellipse(0, -15, 40 + Math.sin(t * 3), 37, 0, 0, TAU); c.fill(); c.strokeStyle = '#e4fbff'; c.lineWidth = 1.6; c.stroke(); c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, -15, 31, -2.6, -1.9); c.stroke(); }
    c.restore();
  }
  for (const f of S.fires) { const r = 5 + (f.l % 7) * .7; disc(c, f.x, f.y - r * .8, r + 3, '#ff5b2ebb'); disc(c, f.x, f.y - r * .5, r * .65, '#ffd23f'); }
  for (const s of S.shots) {
    if (s.tr && s.tr.length > 5 && s.st !== 'dig' && s.st !== 'wave') { const q = { star: '#ffb347', fire: '#ff8a3c', frost: '#c6f4ff', bee: '#ffe08a', chain: '#fff3a0', magnet: '#ff9c9c' }[s.k] || '#ffffff', n = s.tr.length / 2, W = s.k === 'moon' ? 22 : s.k === 'big' ? 17 : s.k === 'pin' || s.k === 'bee' ? 6 : 10; c.lineCap = 'round'; c.strokeStyle = q; for (let i = 1; i < n; i++) { c.globalAlpha = i / n * .7; c.lineWidth = W * i / n; c.beginPath(); c.moveTo(s.tr[i * 2 - 2], s.tr[i * 2 - 1]); c.lineTo(s.tr[i * 2], s.tr[i * 2 + 1]); c.stroke(); } c.globalAlpha = 1; }
    if (Math.random() < .25 && FX.length < 300) put({ k: 'puff', x: s.x, y: s.y, r: s.k === 'big' ? 8 : 4, l: .45, c: { star: '#ffb347', fire: '#ffb347', frost: '#c6f4ff', bee: '#ffe08a', chain: '#fff3a0', magnet: '#ffb3b3' }[s.k] || '#ffffff' });
    const r = { big: 12, bit: 5, tri: 6, roll: 9, pin: 3, bee: 5, moon: 16, hive: 9 }[s.k] || 7; if (s.st === 'dig' || s.st === 'wave') continue; c.save(); c.translate(s.x, s.y);
    if (s.k === 'roll') { c.rotate(s.x / 9); disc(c, 0, 0, 10, '#5e2f14'); disc(c, 0, 0, 7.5, '#c9762f'); c.fillStyle = '#5e2f14'; c.fillRect(-7, -1.4, 14, 2.8); }
    else if (s.k === 'home') { c.rotate(Math.atan2(s.vy, s.vx)); rr(c, -11, -4, 18, 8, 4, '#e8384a'); disc(c, 4, -1, 2.6, '#fff'); c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(-11, -4); c.lineTo(-19 - Math.random() * 6, 0); c.lineTo(-11, 4); c.fill(); }
    else if (s.k === 'bee') { c.rotate(Math.sin(t * 20 + s.vx) * .2); c.globalAlpha = .7; for (const q of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(q * 3, -6, 3, 6 * Math.abs(Math.sin(t * 40)) + 2, q * .5, 0, TAU); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#ffc42b'; c.beginPath(); c.ellipse(0, 0, 8, 5.4, 0, 0, TAU); c.fill(); c.fillStyle = '#2b1c30'; c.fillRect(-3, -5, 2.4, 10); c.fillRect(2, -4.6, 2.4, 9.2); }
    else if (s.k === 'snipe') { c.rotate(Math.atan2(s.vy, s.vx)); rr(c, -46, -1.6, 40, 3.2, 1.6, '#fff6cfb0'); rr(c, -11, -4.4, 21, 8.8, 4.4, '#2b1c30'); rr(c, -9, -2.8, 17, 5.6, 2.8, '#ffc42b'); }
    else if (s.k === 'shell' || s.k === 'nuke') { c.rotate(Math.atan2(s.vy, s.vx)); if (s.k === 'nuke') c.scale(1.9, 1.9); drawBomb(c, s.k === 'nuke'); }
    else if (s.k === 'pin') { c.rotate(Math.atan2(s.vy, s.vx)); rr(c, -10, -1.8, 16, 3.6, 1.8, '#e3dcf0'); disc(c, -10, 0, 3.6, '#ef5fb8'); }
    else if (s.k === 'moon') { const q = c.createRadialGradient(0, 0, 10, 0, 0, 34); q.addColorStop(0, '#fff8'); q.addColorStop(1, '#fff0'); disc(c, 0, 0, 34, q); c.rotate(s.age * .02); disc(c, 0, 0, 16, '#b9b2c8'); disc(c, -5, -5, 4, '#8f87a0'); disc(c, 6, 4, 5, '#8f87a0'); disc(c, 4, -8, 2.4, '#8f87a0'); }
    else if (s.k === 'boomer') { c.rotate(s.age * .35); c.strokeStyle = '#2b1c30'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-10, 6); c.lineTo(0, -6); c.lineTo(10, 6); c.stroke(); c.strokeStyle = '#4b9bff'; c.lineWidth = 5; c.stroke(); }
    else { disc(c, 0, 0, r + 2, '#fff8'); disc(c, 0, 0, r, { star: '#ff7a2e', fire: '#ff5b2e', bit: COL[S.shots.indexOf(s) % 6][0], tele: '#7b46e0', dirt: '#8a4b22', frost: '#7ddcf7', chain: '#ffd13f', swap: '#7b46e0', sun: '#ffd13f', hive: '#f0a21c', nail: '#ef5fb8', magnet: '#e8384a', mine: '#5d4a78' }[s.k] || '#2b2333'); disc(c, -r * .3, -r * .35, r * .3, '#fff9'); } c.restore();
  }
  FX = FX.filter(f => (f.t += dt) < f.l);
  for (const f of FX) { if (f.t < 0) continue; const k = f.t / f.l; f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; c.globalAlpha = f.k === 'puff' ? (1 - k) * .75 : 1 - k * k;
    if (f.k === 'glow') { const q = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); q.addColorStop(0, f.c + 'b0'); q.addColorStop(.4, f.c + '45'); q.addColorStop(1, f.c + '00'); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k; disc(c, f.x, f.y, f.r, q); c.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'shroom') { c.globalAlpha = 1; drawShroom(c, f.x, f.y, f.t, f.l); }
    else if (f.k === 'plane') { c.globalAlpha = Math.min(1, k * 8, (1 - k) * 6); c.save(); c.translate(f.x, f.y); c.scale(f.d, 1); drawPlane(c, t); c.restore(); }
    else if (f.k === 'suck') { c.strokeStyle = f.c; c.lineWidth = 5; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - k) + 6, 0, TAU); c.stroke(); }
    else if (f.k === 'ring') { c.strokeStyle = f.c; c.lineWidth = 9 * (1 - k) + 1; c.beginPath(); c.arc(f.x, f.y, f.r * (.4 + .6 * Math.sqrt(k)), 0, TAU); c.stroke(); }
    else if (f.k === 'ball') { const R1 = f.r * Math.min(1, .45 + k * 2.2), z = f.z = f.z || Math.floor(Math.random() * 99), blob = (x, y, r, hot) => { const q = c.createRadialGradient(x, y - r * .1, 0, x, y, r); q.addColorStop(0, hot); q.addColorStop(.4, k < .45 ? '#ffd45e' : '#ff8f3a'); q.addColorStop(.72, k < .6 ? '#ff7a2e' : '#a53a35'); q.addColorStop(1, '#8a243000'); disc(c, x, y, r, q); };
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + z, u = .5 + hash(z + i) * .28; blob(f.x + Math.cos(a) * R1 * u, f.y + Math.sin(a) * R1 * u - k * 18, R1 * (.34 + hash(z + i + 20) * .22), k < .3 ? '#fff6cf' : '#ffb84d'); } blob(f.x, f.y - k * 10, R1 * .82, k < .4 ? '#ffffff' : '#ffe07a'); }
    else if (f.k === 'spark') { c.lineCap = 'round'; c.strokeStyle = f.c; c.lineWidth = f.r; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - f.vx * .045, f.y - f.vy * .045); c.stroke(); }
    else if (f.k === 'zap') { c.lineJoin = 'round'; for (const [w, q] of [[9, '#ffc42b'], [3.5, '#fff']]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(f.x, f.y); for (let i = 1; i < 8; i++) { const h = hash(i + Math.floor(f.t * 24) * 9) - .5; c.lineTo(f.x + (f.x2 - f.x) * i / 8 + h * 26, f.y + (f.y2 - f.y) * i / 8 + (hash(i * 5 + Math.floor(f.t * 24)) - .5) * 26); } c.lineTo(f.x2, f.y2); c.stroke(); } }
    else if (f.k === 'beam') { c.lineCap = 'round'; for (const [w, q] of [[f.r * 2, f.c], [f.r * .8, '#fff']]) { c.strokeStyle = q; c.lineWidth = w * (1 - k); c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x2, f.y2); c.stroke(); } }
    else if (f.k === 'puff' && f.r > 11) { const r = f.r * (1.1 + k * .9), q = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); q.addColorStop(0, f.c + 'c0'); q.addColorStop(.55, f.c + '80'); q.addColorStop(1, f.c + '00'); disc(c, f.x, f.y, r, q); }
    else disc(c, f.x, f.y, f.k === 'puff' ? f.r * (1 + k * .8) : f.r * (1 - k * .5), f.c); }
  c.globalAlpha = 1; c.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (S.sky === 'storm' && !calmMotion) { c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; const d = S.wind < 0 ? -1 : 1; for (let i = 0; i < 20; i++) { const q = 260 + hash(i) * 380, X = ((hash(i + 9) * VW + d * t * q) % (VW + 120) + VW + 120) % (VW + 120) - 60, Y = hash(i + 30) * VH, L = 26 + hash(i) * 46; c.globalAlpha = .16 + hash(i + 4) * .2; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + L * d, Y + 3); c.stroke(); } c.globalAlpha = 1; }
  { const q = c.createRadialGradient(VW / 2, VH * .5, Math.min(VW, VH) * .45, VW / 2, VH * .5, Math.max(VW, VH) * .75); q.addColorStop(0, '#1a0a2000'); q.addColorStop(1, '#1a0a2055'); c.fillStyle = q; c.fillRect(0, 0, VW, VH); }
  if (blink > 0) { blink -= dt * 1.6; c.fillStyle = `rgba(255,246,214,${Math.max(0, blink)})`; c.fillRect(0, 0, VW, VH); }
  cloud = Math.max(0, cloud - dt);
  if (mode === 'demo') return;
  // Lebensbalken und Namen in Bildschirmgröße
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (const T of S.tanks) if (T.alive) { const act = aiming && aiming.i === T.i, x = sx(act ? aiming.x : T.x), y = sy(act ? E.gy(S, aiming.x) : T.y) - 58 * z - 14; if (x < -60 || x > VW + 60) continue;
    rr(c, x - 26, y, 52, 10, 5, '#123037'); rr(c, x - 24, y + 2, 48 * T.hp / T.mx, 6, 3, T.hp > T.mx * .55 ? '#5fe08a' : T.hp > T.mx * .25 ? '#ffc42b' : '#ff5b4d'); if (T.sh > 0) rr(c, x - 24, y + 2, 48 * Math.min(1, T.sh / 70), 3, 1.5, '#8ee6f5'); label(nameOf(T.i), x, y - 5, 14, COL[T.i][2]);
    if (idle() && S.act === T.i) { const b = y - 30 + Math.sin(t * 6) * 3; c.fillStyle = '#fff'; c.strokeStyle = '#123037'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 9, b - 9); c.lineTo(x + 9, b - 9); c.lineTo(x, b + 2); c.closePath(); c.stroke(); c.fill(); } }
  if (alarm > 0) drawAlarm(c, VW, VH, alarm = Math.max(0, alarm - dt), 2.4, calmMotion, land() ? 86 : 122);
  for (const k in moods) { const m = moods[k], T = S.tanks[k]; if (!T || (m.t += dt) > 2.8) { delete moods[k]; continue; } // Sprechblase
    const a = aiming && aiming.i === T.i, x = E.clamp(sx(a ? aiming.x : T.x), 36, VW - 36), y = Math.max(land() ? 96 : 148, sy(T.y) - 58 * z - 62), q = Math.min(1, m.t * 7) * (1 + .18 * Math.max(0, 1 - m.t * 4)) * Math.min(1, (2.8 - m.t) * 6); c.save(); c.translate(x, y + 26); c.scale(q, q); c.translate(0, -26); c.fillStyle = '#fff4dd'; c.strokeStyle = '#123037'; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.roundRect(-25, -25, 50, 46, 15); c.moveTo(-7, 20); c.lineTo(0, 30); c.lineTo(7, 20); c.stroke(); c.fill(); c.translate(0, -2 + (calmMotion ? 0 : Math.sin(m.t * 9) * 1.5)); drawMood(c, m.i); c.restore(); }
  for (const f of TXT) { f.t += dt; const y = sy(f.y) - Math.max(0, f.t) * 34; c.globalAlpha = Math.min(1, Math.max(0, 1.5 - f.t) * 2); if (f.t < 0 && f.px) continue; let yy = y; if (f.px) { const top = land() ? 92 : 150; f.low ??= y < top + 60; yy = f.low ? Math.max(top, sy(f.y + 118) + 62) + 36 * f.n : Math.max(top + 36, y) - 36 * f.n; } label(f.s, f.px ? E.clamp(sx(f.x), Math.min(VW / 2, 120), Math.max(VW / 2, VW - 120)) : sx(f.x), yy, (f.px || 26) * (f.t < 0 ? 1 : 1 + .7 * Math.max(0, 1 - f.t * 6)), f.c, 6); } c.globalAlpha = 1; TXT = TXT.filter(f => f.t < 1.5);
  const old = myTurn() && trails[active()]; // Spur des letzten eigenen Schusses als Hilfe zum Nachstellen
  if (old && old.pts.length > 4) { const n = old.pts.length; c.fillStyle = '#ffffff'; c.globalAlpha = .55; for (let i = 0; i < n; i += 2) { c.beginPath(); c.arc(sx(old.pts[i][0]), sy(old.pts[i][1]), 2, 0, TAU); c.fill(); } const [X, Y] = old.pts[n - 1], u = sx(X), v = sy(Y); c.globalAlpha = .9; c.lineCap = 'round'; for (const [w, q] of [[7, '#123037'], [3, '#ffd166']]) { c.lineWidth = w; c.strokeStyle = q; c.beginPath(); c.moveTo(u - 7, v - 7); c.lineTo(u + 7, v + 7); c.moveTo(u + 7, v - 7); c.lineTo(u - 7, v + 7); c.stroke(); } label(`${old.a <= 90 ? old.a : 180 - old.a}° / ${old.p}`, u, v - 14, 14, '#ffd166'); c.globalAlpha = 1; }
  if (myTurn()) { // Zielhilfe: nur der Anfang der Flugbahn
    const T = { x: aim.x, y: gyf(aim.x) }, m = E.muzzle(T, aim.a); let vx, x = m.x, y = m.y; const k = E.WEAPONS[aim.w].k, ph = E.phys(k), sp = aim.p * E.V * ph.v, gr = S.g * ph.g, wd = S.wind * .0011 * (k === 'snipe' ? 0 : 1); vx = Math.cos(E.rad(aim.a)) * sp; let vy = -Math.sin(E.rad(aim.a)) * sp; const ax = k === 'boomer' ? -vx * E.BACK : 0;
    if (k !== 'heal' && k !== 'shield') for (let i = 1; i <= 36; i++) { if (k !== 'beam') { vx += wd + ax; vy += gr; } x += vx; y += vy; if (y > E.gy(S, x)) break; if (i % 4 === 0) { disc(c, sx(x), sy(y), 4.4 - i * .06, '#123037'); disc(c, sx(x), sy(y), 3 - i * .045, '#fff'); } }
    const h = handle(); disc(c, h.x, h.y, 15, '#fff'); disc(c, h.x, h.y, 11, '#f0503f'); disc(c, h.x, h.y, 4, '#fff');
    if (grip === 'aim') label(`${aim.a <= 90 ? aim.a : 180 - aim.a}°  ${aim.p}`, h.x, Math.max(land() ? 80 : 134, h.y - 26), 22, '#fff', 6);
  }
  for (const s of S.shots) if (sy(s.y) < 60) { const ty = land() ? 60 : 112; const x = E.clamp(sx(s.x), 16, VW - 16); c.fillStyle = '#fff'; c.strokeStyle = '#123037'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 9, ty + 14); c.lineTo(x, ty); c.lineTo(x + 9, ty + 14); c.closePath(); c.stroke(); c.fill(); }
  const M = mini(), K = SKIN[map], Y = y => M.y + 4 + E.clamp((y - 250) / 740, 0, 1) * (M.h - 6); // Übersichtskarte
  c.save(); c.beginPath(); c.roundRect(M.x, M.y, M.w, M.h, 10); c.fillStyle = '#123037b8'; c.fill(); c.clip(); c.fillStyle = K.edge; c.beginPath(); c.moveTo(M.x, M.y + M.h); for (let i = 0; i <= M.w; i += 3) c.lineTo(M.x + i, Y(S.top[Math.round(i / M.w * S.W)])); c.lineTo(M.x + M.w, M.y + M.h); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 2; const vx0 = M.x + wx(0) / S.W * M.w, vw = VW / z / S.W * M.w; c.beginPath(); c.roundRect(E.clamp(vx0, M.x + 1, M.x + M.w), M.y + 1, Math.min(vw, M.w - 2), M.h - 2, 9); c.stroke();
  for (const C of S.crates) { const q = C.k < 0 ? 0 : E.WEAPONS[C.k].rare || 0, n = q ? 8 : 6; c.fillStyle = '#123037'; if (q) c.fillRect(M.x + C.x / S.W * M.w - n / 2 - 1.5, Y(C.y) - n - 2.5, n + 3, n + 3); c.fillStyle = ['#d98b45', '#5aa5ff', '#ffc42b'][q]; c.fillRect(M.x + C.x / S.W * M.w - n / 2, Y(C.y) - n - 1, n, n); }
  for (const T of S.tanks) if (T.alive) { const x = M.x + T.x / S.W * M.w, y = Y(T.y) - 4; disc(c, x, y, 6, '#fff'); disc(c, x, y, 4.3, COL[T.i][0]); } for (const s of S.shots) disc(c, M.x + s.x / S.W * M.w, Y(s.y), 2.5, '#fff'); c.restore();
}
function label(s, x, y, px, col, lw = 4) { const c = cx; c.font = `${px}px "Lilita One",Nunito,sans-serif`; c.lineWidth = lw; c.strokeStyle = '#123037'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
// was der aktive Spieler gerade einstellt, auch bei Mitspielern
const seen = { t: -1 };
function aimView() {
  if (!idle()) return sentTurn === done - 1 ? null : null; const i = active(), T = S.tanks[i];
  if (isMine(i)) return { i, a: aim.a, x: aim.x }; let a = T.ang, x = T.x;
  if (botPlan) { a = botPlan.v[1]; } else if (mode === 'net') { const q = people(true).find(q => q.p === g.seats[i].p), v = q && q.d.aim; if (Array.isArray(v) && v[0] === done && v.every(Number.isFinite)) { a = E.clamp(v[1], -45, 225); x = E.clamp(E.clamp(v[3], T.x - T.fuel - 20, T.x + T.fuel + 20), 0, S.W); } }
  if (seen.t !== done || seen.g !== g.id) { seen.t = done; seen.g = g.id; seen.a = T.ang; seen.x = T.x; } seen.a += (a - seen.a) * .08; seen.x += (x - seen.x) * .15; return { i, a: seen.a, x: seen.x };
}

// ---------- Hauptschleife ----------
let lastT = 0, acc = 0, overAt = 0;
function frame(now) {
  requestAnimationFrame(frame); if (!S) return; const dt = lastT ? Math.min(.05, (now - lastT) / 1000) : .016; lastT = now; T0 += dt;
  if (mode !== 'demo') driving(dt);
  if (S.phase === 'aim') { newTurn(); pump(); }
  if (rp && rp.wait > 0) rp.wait -= dt;
  else if (S.phase === 'run') {
    if (rp) { const d = rp.hit - S.t; slow = rp.hit && d < 26 && d > -14 ? .1 : 0; } // Zeitlupe rund um den Treffer
    if (freeze > 0) { freeze -= dt; acc = 0; } else { slow = Math.max(0, slow - dt); acc += dt * 60 * 1.1 * (slow > 0 ? .32 : 1); } while (acc >= 1 && S.phase === 'run') { acc--; E.step(S); if (rec) { if (!S.shots.includes(rec.s)) rec = null; else if (S.t % 3 === 0 && rec.pts.length < 260) rec.pts.push([rec.s.x, rec.s.y]); } for (const s of S.shots) { (s.tr = s.tr || []).push(s.x, s.y); if (s.tr.length > 36) s.tr.splice(0, 2); } events(); if (freeze > 0) break; } hold -= dt;
    if (hold <= 0 && S.shots.length && mode !== 'demo' && grip !== 'pan') { const s = S.shots[S.shots.length >> 1]; look(s.x, Math.min(s.y, E.gy(S, s.x) - 60) + 30); }
  } else if (S.ev.length) events();
  if (rp && S.phase !== 'run') stopReplay();
  if (S.phase === 'over') { overAt += dt; if (mode === 'demo') { if (overAt > 3) { overAt = 0; demo(); } } else if (overAt > 1 && !overShown) endUI(); else if (overShown && mode === 'net' && !$('end').hidden) endHost(); } else overAt = 0;
  if (mode === 'demo') { cam.tz = Math.max(.42, VW / 1250); if (!S.shots.length && !(hold > 0)) look(S.tanks[S.act].x, 0); cam.ty = 760 + (VH > VW ? 90 : 0); if (VH > VW) cam.ty = 1030 - VH / 2 / cam.tz + VH * .36 / cam.tz; }
  const demoY = cam.ty; camStep(dt); if (mode === 'demo') cam.y = demoY; hudUI(); draw(dt);
}
kindsUI(); optsUI(); size(); home(); requestAnimationFrame(frame);
// Neue Version? version.txt wird am Zwischenspeicher vorbei gelesen
const BUILD = '/*VERSION*/'; let askedAt = 0;
async function checkVersion() {
  if (Net.inClaude || document.hidden || Date.now() - askedAt < 60000) return; askedAt = Date.now();
  try { const r = await fetch('version.txt?' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const v = (await r.text()).trim(); if (!/^[0-9a-f]{10}$/.test(v) || v === BUILD || location.search === '?v=' + v) return; $('bNeu').hidden = false; $('bNeu').onclick = () => location.replace(location.pathname + '?v=' + v + location.hash); } catch (e) {}
}
checkVersion(); setInterval(checkVersion, 60000); document.addEventListener('visibilitychange', checkVersion);
const invite = location.hash.slice(1).toUpperCase(); if (/^[A-Z]{4}$/.test(invite)) { $('code').value = invite; msg('Du wurdest in Raum ' + invite + ' eingeladen. Tippe auf Beitreten.'); }
Net.onState(() => { openKey = ''; });
}
