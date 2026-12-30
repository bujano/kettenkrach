// ---------- Spielstand: Level, Schrauben, Upgrades ----------
// Liegt immer auf dem Handy. Ist CLOUD gesetzt (Adresse einer Firebase Realtime Database),
// wird er zusätzlich online unter einem zufälligen, 16-stelligen Code gesichert.
const CLOUD = 'https://kettenkrach-default-rtdb.europe-west1.firebasedatabase.app';
const HATS = [{ name: 'Ohne', lv: 1 }, { name: 'Wollmütze', lv: 3 }, { name: 'Bauhelm', lv: 5 }, { name: 'Propeller', lv: 8 }, { name: 'Zylinder', lv: 11 }, { name: 'Krone', lv: 15 }];
const Save = (() => {
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', COST = [40, 70, 110, 160, 220], MAX = 30, base = window.KK_CLOUD || CLOUD;
  const newCode = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); return [...b].map(x => ABC[x % 32]).join(''); };
  const num = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v)) || 0));
  const clean = o => { o = o && typeof o === 'object' ? o : {}; return { xp: num(o.xp, 0, 1e6), t: num(o.t, 0, 1e14), u: [0, 1, 2, 3, 4].map(i => num(o.u && o.u[i], 0, 5)), hat: num(o.hat, 0, 5), games: num(o.games, 0, 1e6), wins: num(o.wins, 0, 1e6), kills: num(o.kills, 0, 1e6), last: String(o.last || '').slice(0, 12), nm: String(o.nm || '').slice(0, 14), sp: num(o.sp, 0, 5) }; };
  let raw = null; try { raw = JSON.parse(localStorage.getItem('kk.save')); } catch (e) {}
  let d = clean(raw), code = raw && /^[A-Z2-9]{16}$/.test(raw.code) ? raw.code : newCode(), state = base ? 'wait' : 'local', timer = 0, listen = () => {}, running = null;
  const keep = () => { try { localStorage.setItem('kk.save', JSON.stringify({ ...d, code })); } catch (e) {} };
  const need = l => 100 + 50 * l; // Punkte von Level l zu l+1
  const level = (xp = d.xp) => { let l = 1; while (l < MAX && xp >= need(l)) { xp -= need(l); l++; } return { l, have: l >= MAX ? need(l) : xp, need: need(l) }; };
  const spent = () => d.u.reduce((s, n) => s + COST.slice(0, n).reduce((a, b) => a + b, 0), 0), coins = () => Math.max(0, Math.floor(d.xp / 3) + 25 * (level().l - 1) - spent());
  const url = c => `${base.replace(/\/+$/, '')}/saves/${c}.json`;
  async function get(c) { const r = await fetch(url(c), { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); const j = await r.json(); if (!j) return null; try { return clean({ ...JSON.parse(j.d), xp: j.xp, t: j.t }); } catch (e) { return null; } }
  function sync() { // immer erst lesen: der weiter gespielte Stand gewinnt
    if (!base) return Promise.resolve(); if (running) return running.then(sync);
    running = (async () => {
      try {
        const o = await get(code);
        if (o && (o.xp > d.xp || (o.xp === d.xp && o.t > d.t))) { d = o; keep(); }
        else if ((!o && d.xp > 0) || (o && (o.xp !== d.xp || o.t !== d.t))) { const r = await fetch(url(code), { method: 'PUT', body: JSON.stringify({ v: 1, xp: d.xp, t: d.t, d: JSON.stringify(d) }) }); if (!r.ok) throw new Error(r.status); }
        state = 'ok';
      } catch (e) { state = /^40[13]$/.test(e.message) ? 'deny' : 'off'; }
      running = null; listen();
    })(); return running;
  }
  const touch = () => { d.t = Date.now(); keep(); clearTimeout(timer); timer = setTimeout(sync, 700); };
  keep(); if (base) { setTimeout(sync, 50); addEventListener('online', sync); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); }
  return {
    get: () => d, level, coins, COST, state: () => state, onChange: f => { listen = f; }, code: () => code.replace(/(.{4})(?=.)/g, '$1-'), online: !!base, sync,
    set: p => { Object.assign(d, p); touch(); },
    buy: i => { const n = d.u[i]; if (n >= 5 || coins() < COST[n]) return false; d.u = d.u.map((v, j) => j === i ? v + 1 : v); touch(); return true; },
    reset: () => { d.u = [0, 0, 0, 0, 0]; touch(); },
    award: (id, r) => { if (d.last === id) return null; const a = level(), c = coins(); d.last = id; d.xp += r.xp; d.games++; d.wins += r.win ? 1 : 0; d.kills += r.kills; touch(); return { from: a, to: level(), xp: r.xp, coins: coins() - c }; },
    load: async c => { c = c.toUpperCase().replace(/[^A-Z2-9]/g, ''); if (c.length !== 16) return 'Der Code hat 16 Zeichen.'; let o; try { o = await get(c); } catch (e) { return 'Keine Verbindung. Versuch es gleich noch einmal.'; } if (!o) return 'Unter diesem Code ist nichts gespeichert.'; code = c; d = o; keep(); state = 'ok'; listen(); return ''; }
  };
})();
