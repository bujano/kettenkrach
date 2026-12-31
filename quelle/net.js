// ---------- Online-Verbindung ----------
// Drei Wege mit derselben Schnittstelle: presence(patch), peers(), leave().
// 1. "room" von Claude, wenn die Seite dort läuft. 2. Räume in der Firebase-Datenbank, sobald deren Regeln sie erlauben:
// normales HTTPS, klappt daher in jedem Netz. 3. PeerJS (WebRTC) als Ersatz, scheitert zwischen manchen Mobilfunknetzen.
const Net = (() => {
  let room = null, state = 'wait', onState = () => {};
  const inClaude = !!(window.claude && window.claude.use);
  const set = s => { state = s; onState(); };
  if (inClaude) {
    window.claude.use('room').then(r => { room = r; if (!r) return set('none'); r.onPeers(() => onState(), () => set('none')); set('ok'); }, () => set('none'));
  } else state = 'ok';

  async function claudeRoom(code) {
    const r = await room.join('kk3-' + code.toLowerCase()); let alive = true;
    const bad = () => { alive = false; };
    r.onPeers(() => {}, bad);
    return { presence: p => { r.presence(p).catch(() => {}); }, ok: () => alive && r.connected(), dead: () => !alive,
      peers: () => r.peers().filter(p => !p.sameTab && p.kind === 'viewer').map(p => ({ d: p.presence, at: p.updatedAt })), leave: () => r.leave().catch(() => {}) };
  }

  // Firebase: jeder schreibt nur geänderte Felder unter rooms/<Raum>/<Spieler> und hört über EventSource alle anderen
  const db = window.KK_CLOUD || CLOUD, path = c => `${db}/rooms/k3${c.toLowerCase()}`;
  async function dbOpen(code) { // true: Regeln erlauben Räume
    for (let i = 0; i < 2; i++) { const a = new AbortController(), t = setTimeout(() => a.abort(), 6000); try { const r = await fetch(path(code) + '.json?shallow=true', { signal: a.signal, cache: 'no-store' }); if (r.ok) return true; if (r.status === 401 || r.status === 403) return false; } catch (e) {} finally { clearTimeout(t); } }
    return false;
  }
  async function dbRoom(code, create, id) {
    const mine = {}, sent = {}, seen = new Map(), url = path(code), own = `${url}/${id}.json`; let es = null, last = 0, busy = false, fresh = true, closed = false, first = false, opened = 0;
    const field = (p, k, v) => { let o = seen.get(p); if (v === null) { if (o) delete o.d[k]; return; } let x; try { x = JSON.parse(v); } catch (e) { return; } if (!o) seen.set(p, o = { d: {}, at: 0 }); o.d[k] = x; };
    const player = (p, d) => { seen.delete(p); if (d && typeof d === 'object') for (const k in d) field(p, k, d[k]); };
    const alive = (p, snap) => { const o = seen.get(p); if (o) o.at = snap ? Math.min(Date.now(), (Number(o.d.hb) || 0) * 3000) : Date.now(); };
    function got(e, patch) {
      last = Date.now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m) return; const w = m.path.split('/').filter(Boolean), d = m.data;
      if (!w.length) { if (!patch) seen.clear(); for (const p in d || {}) { player(p, d[p]); alive(p, true); } first = true; }
      else if (w.length === 1) { if (patch) for (const k in d) field(w[0], k, d[k]); else player(w[0], d); alive(w[0]); }
      else { field(w[0], w[1], d); alive(w[0]); }
    }
    function listen() { if (es) es.close(); opened = Date.now(); const s = es = new EventSource(url + '.json'); s.addEventListener('put', e => { if (es === s) got(e, false); }); s.addEventListener('patch', e => { if (es === s) got(e, true); }); s.addEventListener('keep-alive', () => { last = Date.now(); }); }
    async function push() {
      if (busy || closed) return; const p = {}; let n = 0;
      if (fresh) for (const k in mine) { p[k] = JSON.stringify(mine[k]); n++; }
      else { for (const k in mine) { const j = JSON.stringify(mine[k]); if (sent[k] !== j) { p[k] = j; n++; } } for (const k in sent) if (!(k in mine)) { p[k] = null; n++; } }
      if (!n) return; busy = true; const a = new AbortController(), t = setTimeout(() => a.abort(), 7000);
      try { const r = await fetch(own, { method: fresh ? 'PUT' : 'PATCH', body: JSON.stringify(p), signal: a.signal }); if (r.ok) { fresh = false; for (const k in p) if (p[k] === null) delete sent[k]; else sent[k] = p[k]; } } catch (e) {} finally { clearTimeout(t); busy = false; }
    }
    const timer = setInterval(() => { push(); const now = Date.now(); if (now - Math.max(last, opened) > 12000) listen(); }, 150), vis = () => { if (!document.hidden && !closed && Date.now() - last > 4000) listen(); };
    const stop = () => { closed = true; clearInterval(timer); if (es) es.close(); document.removeEventListener('visibilitychange', vis); };
    document.addEventListener('visibilitychange', vis); listen();
    const others = () => [...seen].filter(([p, v]) => p !== id && v.d.p), t0 = Date.now(), fail = m => { stop(); throw new Error(m); };
    while (!first) { if (Date.now() - t0 > 12000) fail('net'); await new Promise(f => setTimeout(f, 80)); }
    if (!create) while (!others().some(([, v]) => Date.now() - v.at < 6e5)) { if (Date.now() - t0 > 20000) fail('nobody'); await new Promise(f => setTimeout(f, 100)); }
    return { presence: p => { for (const k in p) if (p[k] === null) delete mine[k]; else mine[k] = p[k]; }, ok: () => Date.now() - last < 9000, dead: () => false,
      peers: () => others().map(([, v]) => ({ d: v.d, at: v.at })), leave: () => { stop(); fetch(own, { method: 'DELETE', keepalive: true }).catch(() => {}); } };
  }

  let lib = null;
  const loadPeer = () => lib || (lib = new Promise((ok, no) => {
    const load = (src, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.append(s); };
    load('peerjs.min.js', () => load('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', () => { lib = null; no(new Error('net')); }));
  }));
  async function peerRoom(code, create) {
    await loadPeer();
    const id = 'kettenkrach-v3-' + code.toLowerCase(), mine = {}, seen = new Map(); let peer, conn = null, conns = new Map(), closed = false, dirty = false, up = false, was = false, hid = 0;
    const note = (k, d) => { if (!d || typeof d !== 'object') return; const j = JSON.stringify(d); if (j.length > 6000) return; const o = seen.get(k); if (!o || o.j !== j) seen.set(k, { j, d, at: Date.now() }); };
    const send = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) {} };
    const timer = setInterval(() => {
      if (!dirty) return; dirty = false;
      if (create) { const all = [['host', mine], ...[...seen].map(([k, v]) => [k, v.d])]; for (const [k, c] of conns) send(c, { all, you: k }); }
      else send(conn, { me: mine });
    }, 90);
    function dial() {
      if (closed) return; const c = conn = peer.connect(id, { reliable: true, serialization: 'json' });
      c.on('open', () => { up = true; dirty = true; });
      c.on('data', m => { if (!m || !Array.isArray(m.all)) return; const keep = new Set(); for (const [k, d] of m.all.slice(0, 16)) if (k !== m.you) { note(k, d); keep.add(k); } for (const k of [...seen.keys()]) if (!keep.has(k)) seen.delete(k); });
      const again = () => { if (conn !== c || closed) return; conn = null; up = false; setTimeout(dial, 1500); }; c.retry = again;
      c.on('close', again); c.on('error', again); setTimeout(() => { if (!c.open) { c.close(); again(); } }, 9000);
    }
    await new Promise((ok, no) => {
      let tries = 0;
      const open = () => {
        peer = create ? new Peer(id) : new Peer();
        peer.on('open', () => { if (create) { up = was = true; ok(); } else { dial(); const t0 = Date.now(), w = setInterval(() => { if (up) { clearInterval(w); ok(); } else if (Date.now() - t0 > 45000) { clearInterval(w); no(new Error('nobody')); } }, 150); } });
        peer.on('disconnected', () => { if (!closed && !peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500); });
        peer.on('error', e => {
          if (e.type === 'unavailable-id' && create && !was && tries++ < 28) { peer.destroy(); return setTimeout(open, 2500); } // nach Neuladen ist der Name kurz belegt
          if (e.type === 'peer-unavailable') { if (conn && conn.retry) conn.retry(); return; } // Gastgeber ist kurz weg, weiter versuchen
          if (!up && !was) no(new Error('net'));
        });
        peer.on('connection', c => {
          if (conns.size >= 11) return c.close(); conns.set(c.peer, c);
          c.on('open', () => { dirty = true; }); c.on('data', m => { if (m && m.me) { note(c.peer, m.me); dirty = true; } });
          c.on('close', () => { if (conns.get(c.peer) === c) { conns.delete(c.peer); seen.delete(c.peer); dirty = true; } });
        });
      };
      open();
    }).catch(e => { closed = true; clearInterval(timer); if (peer) peer.destroy(); throw e; });
    // Nach dem Wechsel in eine andere App (Link verschicken) die Anmeldung erneuern
    const vis = () => { if (document.hidden) hid = Date.now(); else if (!closed && hid && Date.now() - hid > 4000) { hid = 0; dirty = true; try { if (!peer.disconnected) peer.disconnect(); else peer.reconnect(); } catch (e) {} } };
    document.addEventListener('visibilitychange', vis);
    return { presence: p => { for (const k in p) if (p[k] === null) delete mine[k]; else mine[k] = p[k]; dirty = true; }, ok: () => up, dead: () => false,
      peers: () => [...seen.values()].map(v => ({ d: v.d, at: v.at })), leave: () => { closed = true; document.removeEventListener('visibilitychange', vis); clearInterval(timer); peer.destroy(); } };
  }
  return {
    inClaude, state: () => state, onState: f => { onState = f; },
    join: async (code, create, id) => inClaude ? claudeRoom(code) : await dbOpen(code) ? dbRoom(code, create, id) : peerRoom(code, create),
    announce: o => { if (room) room.presence({ open: o }).catch(() => {}); },
    openGames: () => !room ? [] : room.peers().filter(p => !p.sameTab && p.presence.open && typeof p.presence.open === 'object').map(p => p.presence.open)
      .filter(o => /^[A-Z]{4}$/.test(o.c)).map(o => ({ c: o.c, n: Number(o.n) || 1, nm: String(o.nm || '').slice(0, 14) }))
  };
})();
