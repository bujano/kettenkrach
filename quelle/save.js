// ---------- Spielstand: Level, Schrauben, Upgrades ----------
// Liegt immer auf dem Handy. Ist CLOUD gesetzt (Adresse einer Firebase Realtime Database),
// wird er zusätzlich online unter einem zufälligen, 16-stelligen Code gesichert.
const CLOUD = 'https://kettenkrach-default-rtdb.europe-west1.firebasedatabase.app';
const HATS = [{ name: 'Ohne', lv: 1 }, { name: 'Wollmütze', lv: 3 }, { name: 'Bauhelm', lv: 5 }, { name: 'Propeller', lv: 8 }, { name: 'Zylinder', lv: 11 }, { name: 'Krone', lv: 15 }];
// Tagesaufgaben: Fortschritt zählt über alle Runden eines Tages
const TASKS = [
  { i: 0, n: 120, t: n => `Richte ${n} Schaden an`, s: 35 }, { i: 0, n: 250, t: n => `Richte ${n} Schaden an`, s: 60 },
  { i: 1, n: 2, t: n => `Erledige ${n} Gegner`, s: 40 }, { i: 1, n: 4, t: n => `Erledige ${n} Gegner`, s: 65 },
  { i: 2, n: 1, t: () => 'Gewinne eine Runde', s: 40 }, { i: 3, n: 3, t: n => `Spiele ${n} Runden zu Ende`, s: 45 },
  { i: 4, n: 5, t: n => `Benutze ${n} verschiedene Waffen in einer Runde`, s: 40 }, { i: 5, n: 2, t: n => `Hol dir ${n} Kisten`, s: 45 }, { i: 6, n: 700, t: n => `Triff aus ${n} Metern Entfernung`, s: 50 }
];
// Admin-Modus: Hier steht nur die Prüfsumme des Codes, nie der Code selbst. Er ändert den echten Spielstand nicht.
const Admin = (() => {
  const SUM = 'dae1665734d713265280e0310b9cd57d75d4147aa8f5f08e338b1b840e169b42'; let ok = false, a = null, listen = () => {}; try { a = JSON.parse(localStorage.getItem('kk.adm')); } catch (e) {}
  const test = async c => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kettenkrach-admin:' + c)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') === SUM; } catch (e) { return false; } };
  const keep = () => { try { localStorage.setItem('kk.adm', JSON.stringify(a)); } catch (e) {} };
  if (a && typeof a.c === 'string') test(a.c).then(r => { ok = r; listen(); });
  return { known: () => ok, on: () => ok && !!a.on, onChange: f => { listen = f; }, set: v => { if (ok) { a.on = v; keep(); listen(); } },
    enter: async c => { c = c.toUpperCase().replace(/[^A-Z2-9]/g, ''); if (c.length !== 16 || !await test(c)) return false; ok = true; a = { c, on: true }; keep(); listen(); return true; } };
})();
const Save = (() => {
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', COST = [40, 70, 110, 160, 220], MAX = 30, base = window.KK_CLOUD || CLOUD;
  const newCode = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); return [...b].map(x => ABC[x % 32]).join(''); };
  const num = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v)) || 0));
  const today = () => { const n = new Date(); return n.getFullYear() * 10000 + n.getMonth() * 100 + 100 + n.getDate(); };
  const clean = o => { o = o && typeof o === 'object' ? o : {}; return { xp: num(o.xp, 0, 1e6), t: num(o.t, 0, 1e14), u: [0, 1, 2, 3, 4].map(i => num(o.u && o.u[i], 0, 5)), hat: num(o.hat, 0, 5), games: num(o.games, 0, 1e6), wins: num(o.wins, 0, 1e6), kills: num(o.kills, 0, 1e6), last: String(o.last || '').slice(0, 12), nm: String(o.nm || '').slice(0, 14), sp: num(o.sp, 0, 5), b: num(o.b, 0, 1e6), day: num(o.day, 0, 1e8), p: [0, 1, 2, 3, 4, 5, 6].map(i => num(o.p && o.p[i], 0, 1e6)), r: num(o.r, 0, 7) }; };
  let raw = null; try { raw = JSON.parse(localStorage.getItem('kk.save')); } catch (e) {}
  let d = clean(raw), code = raw && /^[A-Z2-9]{16}$/.test(raw.code) ? raw.code : newCode(), state = base ? 'wait' : 'local', timer = 0, listen = () => {}, running = null;
  const keep = () => { try { localStorage.setItem('kk.save', JSON.stringify({ ...d, code })); } catch (e) {} };
  const need = l => 100 + 50 * l; // Punkte von Level l zu l+1
  const level = (xp = d.xp) => { let l = 1; while (l < MAX && xp >= need(l)) { xp -= need(l); l++; } return { l, have: l >= MAX ? need(l) : xp, need: need(l) }; };
  const spent = () => d.u.reduce((s, n) => s + COST.slice(0, n).reduce((a, b) => a + b, 0), 0), coins = () => Math.max(0, Math.floor(d.xp / 3) + 25 * (level().l - 1) + d.b - spent());
  function tasks() { // drei je Tag, für alle Spieler dieselben, jede aus einer anderen Kategorie
    const t = today(); if (d.day !== t) { d.day = t; d.p = [0, 0, 0, 0, 0, 0, 0]; d.r = 0; }
    let x = t; const pick = []; while (pick.length < 3) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; const q = TASKS[(x >>> 8) % TASKS.length]; if (!pick.some(k => k.i === q.i)) pick.push(q); }
    return pick.map((q, k) => ({ text: q.t(q.n), n: q.n, have: Math.min(q.n, d.p[q.i]), done: !!(d.r & 1 << k), s: q.s, i: q.i, k }));
  }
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
    get: () => d, level, tasks, coins, COST, state: () => state, onChange: f => { listen = f; }, code: () => code.replace(/(.{4})(?=.)/g, '$1-'), online: !!base, sync,
    set: p => { Object.assign(d, p); touch(); },
    buy: i => { const n = d.u[i]; if (n >= 5 || coins() < COST[n]) return false; d.u = d.u.map((v, j) => j === i ? v + 1 : v); touch(); return true; },
    reset: () => { d.u = [0, 0, 0, 0, 0]; touch(); },
    award: (id, r) => { if (d.last === id) return null; const a = level(), c = coins(); d.last = id; d.xp += r.xp; d.games++; d.wins += r.win ? 1 : 0; d.kills += r.kills;
      tasks(); d.p = d.p.map((v, i) => i === 4 || i === 6 ? Math.max(v, r.p[i]) : v + r.p[i]); const won = tasks().filter(q => !q.done && q.have >= q.n); for (const q of won) { d.r |= 1 << q.k; d.b += q.s; }
      touch(); return { from: a, to: level(), xp: r.xp, coins: coins() - c, won: won.map(q => q.text) }; },
    load: async c => { c = c.toUpperCase().replace(/[^A-Z2-9]/g, ''); if (c.length !== 16) return 'Der Code hat 16 Zeichen.'; let o; try { o = await get(c); } catch (e) { return 'Keine Verbindung. Versuch es gleich noch einmal.'; } if (!o) return 'Unter diesem Code ist nichts gespeichert.'; code = c; d = o; keep(); state = 'ok'; listen(); return ''; }
  };
})();
