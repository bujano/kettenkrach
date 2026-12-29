// ---------- Spiel-Engine ----------
// Läuft auf jedem Handy identisch: nur + - * / sqrt und eigener Zufall,
// kein Math.sin/cos/random. Online werden deshalb nur die Züge übertragen.
const E = (() => {
  const PI = 3.141592653589793, FLOOR = 985, R = 18, G = 0.12, V = 0.13;
  function sin(x) {
    x = x % (2 * PI); if (x > PI) x -= 2 * PI; if (x < -PI) x += 2 * PI;
    if (x > PI / 2) x = PI - x; if (x < -PI / 2) x = -PI - x;
    const q = x * x;
    return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156))))));
  }
  const cos = x => sin(x + PI / 2), rad = d => d * PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function rnd(S) {
    S.r = (S.r + 0x6D2B79F5) | 0; let t = S.r;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // n = Startvorrat, -1 = unbegrenzt
  const WEAPONS = [
    { k: 'ball', name: 'Wummskugel', txt: 'Der Klassiker. Geht nie aus.', n: -1, r: 44, d: 30 },
    { k: 'tri', name: 'Drillinge', txt: 'Drei Kugeln im Fächer.', n: 2, r: 34, d: 19 },
    { k: 'hop', name: 'Hüpfknaller', txt: 'Springt weiter und knallt bei jedem Aufprall.', n: 2, r: 36, d: 17 },
    { k: 'split', name: 'Konfettibombe', txt: 'Zerplatzt am höchsten Punkt in fünf Stücke.', n: 2, r: 32, d: 16 },
    { k: 'roll', name: 'Kullerfass', txt: 'Rollt den Hang hinunter bis zum Gegner.', n: 2, r: 52, d: 36 },
    { k: 'dig', name: 'Maulwurf', txt: 'Gräbt sich durch Berge hindurch.', n: 2, r: 56, d: 36 },
    { k: 'fire', name: 'Glutsuppe', txt: 'Brennt weiter und fließt bergab.', n: 1, r: 22, d: 8 },
    { k: 'home', name: 'Spürnase', txt: 'Sucht sich im Fallen den nächsten Gegner.', n: 1, r: 40, d: 30 },
    { k: 'beam', name: 'Lichtlanze', txt: 'Schnurgerader Strahl, kein Wind, dünne Wände egal.', n: 1, r: 12, d: 34 },
    { k: 'rain', name: 'Sternenhagel', txt: 'Markiert ein Ziel, dann fällt der Himmel drauf.', n: 1, r: 36, d: 15 },
    { k: 'big', name: 'Dicke Berta', txt: 'Riesiger Krater. Abstand halten!', n: 1, r: 108, d: 52 },
    { k: 'dirt', name: 'Erdhaufen', txt: 'Schüttet einen Hügel als Deckung auf.', n: 1, r: 74, d: 6 },
    { k: 'tele', name: 'Hopptor', txt: 'Du landest dort, wo die Kugel einschlägt.', n: 1, r: 0, d: 0 },
    { k: 'heal', name: 'Flickzeug', txt: 'Repariert 35 Punkte statt zu schießen.', n: 1, r: 0, d: 0 }
  ];
  const MAPS = [
    { name: 'Rhabarberhügel', amp: [95, 45, 14], f: [2.2, 5, 13] },
    { name: 'Gletscherkante', amp: [70, 85, 22], f: [1.4, 4, 9] },
    { name: 'Nachtjahrmarkt', amp: [120, 30, 8], f: [3, 6, 15] },
    { name: 'Kupferschlucht', amp: [150, 70, 18], f: [1.6, 3.6, 11] }
  ];
  function create(g) {
    const n = g.seats.length, W = 1100 + n * 150;
    const S = { r: g.seed | 0, W, top: new Float64Array(W + 1), tanks: [], act: 0, turn: 0, round: 1, wind: 0, shots: [], fires: [], queue: [], crate: null, phase: 'aim', t: 0, quiet: 0, win: null, ev: [], teams: !!g.tm };
    const m = MAPS[g.map] || MAPS[0], ph = [rnd(S) * 6, rnd(S) * 6, rnd(S) * 6], k = 0.85 + rnd(S) * .3;
    for (let x = 0; x <= W; x++) {
      let y = 660;
      for (let i = 0; i < 3; i++) y += m.amp[i] * sin(ph[i] + x / 1700 * m.f[i] * 2 * PI * k);
      S.top[x] = clamp(y, 380, 930);
    }
    const slot = []; for (let i = 0; i < n; i++) slot.push(i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)), t = slot[i]; slot[i] = slot[j]; slot[j] = t; }
    for (let i = 0; i < n; i++) {
      const x = Math.round(110 + (W - 220) * (n > 1 ? slot[i] / (n - 1) : .5) + (rnd(S) - .5) * 60), h = S.top[x];
      for (let c = x - 60; c <= x + 60; c++) if (c >= 0 && c <= W) {
        const d = Math.abs(c - x), w = d < 28 ? 1 : (60 - d) / 32; S.top[c] = S.top[c] * (1 - w) + h * w;
      }
      S.tanks.push({ i, team: g.tm ? i % 2 : i, x, y: h, vy: 0, hp: 100, ang: x < W / 2 ? 55 : 125, pow: 60, alive: true, dmg: 0, kills: 0, out: 0, am: WEAPONS.map(w => w.n) });
    }
    S.base = Float64Array.from(S.top); newWind(S); return S;
  }
  const newWind = S => { S.wind = Math.round((rnd(S) * 2 - 1) * 20); };
  const gy = (S, x) => S.top[clamp(Math.round(x), 0, S.W)];
  const enc = a => a ? [a.w, a.a, a.p, a.x].map(Math.round).join() : '-';
  function dec(S, s) {
    if (typeof s !== 'string' || s === '-') return null;
    const v = s.split(',').map(Number); if (v.length !== 4 || v.some(n => !Number.isInteger(n))) return null;
    const T = S.tanks[S.act]; let w = clamp(v[0], 0, WEAPONS.length - 1); if (!T.am[w]) w = 0;
    return { w, a: clamp(v[1], -45, 225), p: clamp(v[2], 5, 100), x: clamp(clamp(v[3], Math.round(T.x) - 130, Math.round(T.x) + 130), 20, S.W - 20) };
  }
  const muzzle = (T, a) => ({ x: T.x + cos(rad(a)) * 30, y: T.y - 21 - sin(rad(a)) * 30 });
  function act(S, s) {
    if (S.phase !== 'aim') return;
    const a = dec(S, s), T = S.tanks[S.act]; S.phase = 'run'; S.t = 0; S.quiet = 0; S.last = null;
    if (!a) { S.ev.push({ e: 'skip', x: T.x, y: T.y }); return; }
    const from = T.x; T.x = a.x; T.y = gy(S, a.x); T.ang = a.a; T.pow = a.p; S.last = a;
    const C = S.crate;
    if (C && C.x > Math.min(from, T.x) - 24 && C.x < Math.max(from, T.x) + 24 && Math.abs(C.y - gy(S, C.x)) < 5) grab(S, T);
    const w = WEAPONS[a.w]; if (T.am[a.w] > 0) T.am[a.w]--;
    const m = muzzle(T, a.a), sp = a.p * V;
    const sh = d => S.shots.push({ k: w.k, w: a.w, x: m.x, y: m.y, vx: cos(rad(a.a + d)) * sp, vy: -sin(rad(a.a + d)) * sp, o: S.act, age: 0, n: 3, st: 0 });
    if (w.k === 'heal') { T.hp = Math.min(100, T.hp + 35); S.ev.push({ e: 'heal', x: T.x, y: T.y }); return; }
    S.ev.push({ e: 'shot', x: m.x, y: m.y, a: a.a, k: w.k });
    if (w.k === 'beam') return beam(S, T, a.a, m, w);
    if (w.k === 'tri') { sh(-5); sh(0); sh(5); } else sh(0);
  }
  function beam(S, T, a, m, w) {
    const dx = cos(rad(a)) * 4, dy = -sin(rad(a)) * 4; let x = m.x, y = m.y, dig = 0; const hit = [];
    for (let i = 0; i < 420; i++) {
      x += dx; y += dy; if (x < 0 || x > S.W || y > FLOOR || y < -900) break;
      if (y > gy(S, x)) { dig++; if (dig > 45) break; }
      for (const o of S.tanks) if (o.alive && o !== T && !hit.includes(o) && near(o, x, y, 21)) { hit.push(o); }
    }
    S.ev.push({ e: 'beam', x: m.x, y: m.y, x2: x, y2: y });
    for (const o of hit) hurt(S, o, w.d, S.act);
    if (y > gy(S, x) - 6 && x > 0 && x < S.W) boom(S, x, y, 26, 8, S.act);
  }
  const near = (T, x, y, r) => { const a = T.x - x, b = T.y - 13 - y; return a * a + b * b < r * r; };
  function hurt(S, T, d, o) {
    if (!T.alive) return; if (S.round > 8) d *= 2; d = Math.min(T.hp, Math.max(1, Math.round(d)));
    T.hp -= d; const O = S.tanks[o]; if (O && O.team !== T.team) O.dmg += d;
    S.ev.push({ e: 'hurt', i: T.i, x: T.x, y: T.y, d });
    if (T.hp <= 0) { T.alive = false; T.out = S.turn + 1; if (O && O.team !== T.team) O.kills++; S.queue.push({ at: S.t + 35, x: T.x, y: T.y - 10, k: 'death', o }); }
  }
  function grab(S, T) {
    const C = S.crate; if (!C) return; S.crate = null;
    if (C.k < 0) { T.hp = Math.min(100, T.hp + 25); } else T.am[C.k]++;
    S.ev.push({ e: 'grab', x: C.x, y: C.y, k: C.k, i: T.i });
  }
  function crater(S, x, y, r) {
    for (let c = Math.max(0, Math.ceil(x - r)); c <= Math.min(S.W, x + r); c++) {
      const h = Math.sqrt(r * r - (c - x) * (c - x)), t = Math.max(S.top[c], y - h); if (y + h > t) S.top[c] = Math.min(FLOOR, S.top[c] + y + h - t);
    }
  }
  function boom(S, x, y, r, d, o) {
    crater(S, x, y, r); S.ev.push({ e: 'boom', x, y, r });
    for (const T of S.tanks) if (T.alive) {
      const a = T.x - x, b = T.y - 13 - y, l = Math.sqrt(a * a + b * b);
      if (l < r + 15) hurt(S, T, d * (1 - .65 * Math.max(0, l - 20) / (r + 1)), o);
    }
    const C = S.crate, O = S.tanks[o];
    if (C && O && O.alive && (C.x - x) * (C.x - x) + (C.y - 10 - y) * (C.y - 10 - y) < (r + 16) * (r + 16)) grab(S, O);
  }
  function land(S, s) { // Aufprall; true = Geschoss ist weg
    const w = WEAPONS[s.w];
    if (s.k === 'dirt') {
      for (let c = Math.max(0, Math.ceil(s.x - w.r)); c <= Math.min(S.W, s.x + w.r); c++) S.top[c] = Math.max(200, S.top[c] - Math.sqrt(w.r * w.r - (c - s.x) * (c - s.x)) * .95);
      S.ev.push({ e: 'dirt', x: s.x, y: s.y, r: w.r });
      for (const T of S.tanks) if (T.alive && Math.abs(T.x - s.x) < w.r) hurt(S, T, w.d, s.o);
    } else if (s.k === 'tele') {
      const T = S.tanks[s.o]; S.ev.push({ e: 'tele', x: T.x, y: T.y, x2: s.x, y2: s.y });
      T.x = clamp(Math.round(s.x), 20, S.W - 20); T.y = Math.min(s.y, gy(S, T.x)); T.vy = 0;
    } else if (s.k === 'rain') {
      S.ev.push({ e: 'mark', x: s.x, y: s.y });
      for (let i = 0; i < 8; i++) S.queue.push({ at: S.t + 30 + i * 11, x: s.x - 160 + (rnd(S) - .5) * 210, y: s.y - 850, k: 'star', o: s.o, w: s.w });
    } else if (s.k === 'fire') {
      boom(S, s.x, s.y, w.r, w.d, s.o);
      for (let i = 0; i < 16; i++) S.fires.push({ x: s.x, y: s.y - 12, vx: (rnd(S) - .5) * 6, vy: -1 - rnd(S) * 3.5, l: 130 + Math.floor(rnd(S) * 60), o: s.o });
    } else boom(S, s.x, s.y, w.r, w.d, s.o);
    return true;
  }
  function move(S, s) { // ein Schritt eines Geschosses; true = fertig
    const w = WEAPONS[s.w]; s.age++;
    if (s.age > 900) return land(S, s);
    if (s.st === 'roll') {
      const sl = (gy(S, s.x + 4) - gy(S, s.x - 4)) / 8; s.vx = clamp((s.vx + sl * .3) * .985, -7, 7);
      const y0 = gy(S, s.x), nx = s.x + s.vx, y1 = gy(S, nx);
      if (nx < 0 || nx > S.W) return true;
      if (y1 < y0 - 14) { s.vx *= -.4; } else if (y1 > y0 + 16) { s.st = 0; s.vy = 0; s.x = nx; s.y = y0 - 8; return false; } else { s.x = nx; s.y = y1 - 8; }
      s.n2 = Math.abs(s.vx) < .25 ? (s.n2 || 0) + 1 : 0;
      for (const T of S.tanks) if (T.alive && (T.i !== s.o || s.age > 60) && near(T, s.x, s.y, 27)) return land(S, s);
      return s.n2 > 25 || s.age > 520 ? land(S, s) : false;
    }
    if (s.st === 'dig') {
      s.x += s.vx; s.y += s.vy; s.n2++;
      if (s.x < 0 || s.x > S.W) return true;
      if (s.n2 % 4 === 0) S.ev.push({ e: 'dust', x: s.x, y: gy(S, s.x) });
      for (const T of S.tanks) if (T.alive && near(T, s.x, s.y, 24)) return land(S, s);
      return s.y < gy(S, s.x) || s.n2 > 95 || s.y > FLOOR ? land(S, s) : false;
    }
    s.vx += s.k === 'home' ? 0 : S.wind * .0011; s.vy += G;
    if (s.k === 'split' && s.vy > 0) {
      S.ev.push({ e: 'pop', x: s.x, y: s.y });
      for (let i = -2; i <= 2; i++) S.shots.push({ k: 'bit', w: s.w, x: s.x, y: s.y, vx: s.vx + i * .85, vy: -1.2 + Math.abs(i) * .3, o: s.o, age: 20, n: 0, st: 0 });
      return true;
    }
    if (s.k === 'home' && s.vy > 0) {
      let b = null, bd = 1e9; const me = S.tanks[s.o];
      for (const T of S.tanks) if (T.alive && T.team !== me.team) { const d = Math.abs(T.x - s.x) + Math.abs(T.y - s.y) * .4; if (d < bd) { bd = d; b = T; } }
      if (b && bd < 560) { const a = b.x - s.x, c = b.y - 13 - s.y, l = Math.sqrt(a * a + c * c) + 1; s.vx += a / l * .34; s.vy += c / l * .34 - G * .6; const v = Math.sqrt(s.vx * s.vx + s.vy * s.vy); if (v > 9) { s.vx *= 9 / v; s.vy *= 9 / v; } }
    }
    for (let i = 0; i < 4; i++) {
      const px = s.x, py = s.y; s.x += s.vx / 4; s.y += s.vy / 4;
      if (s.x < -400 || s.x > S.W + 400 || s.y > FLOOR + 60) return true;
      for (const T of S.tanks) if (T.alive && (T.i !== s.o || s.age > 14) && near(T, s.x, s.y, R + 3)) return land(S, s);
      if (s.x < 0 || s.x > S.W) continue;
      if (s.y >= gy(S, s.x)) {
        if (s.k === 'roll') { s.st = 'roll'; s.y = gy(S, s.x) - 8; s.vx *= .6; return false; }
        if (s.k === 'dig') { s.st = 'dig'; s.n2 = 0; const l = Math.sqrt(s.vx * s.vx + s.vy * s.vy) + .01; s.vx *= 5 / l; s.vy = s.vy * 5 / l * .55; return false; }
        if (s.k === 'hop' && s.n > 0) {
          s.n--; const sl = (gy(S, px + 6) - gy(S, px - 6)) / 12, l = Math.sqrt(sl * sl + 1), nx = sl / l, ny = -1 / l, d = s.vx * nx + s.vy * ny;
          s.vx = (s.vx - 2 * d * nx) * .72; s.vy = (s.vy - 2 * d * ny) * .72; if (s.vy > -3) s.vy = -3; s.x = px; s.y = py - 3;
          boom(S, px, py, w.r * .8, w.d, s.o); return false;
        }
        return land(S, s);
      }
    }
    return false;
  }
  function step(S) {
    if (S.phase !== 'run') return;
    S.t++;
    const old = S.shots; S.shots = []; for (const s of old) if (!move(S, s)) S.shots.push(s);
    for (const q of S.queue) if (q.at === S.t) {
      if (q.k === 'death') { boom(S, q.x, q.y, 48, 14, q.o); S.ev.push({ e: 'dead', x: q.x, y: q.y }); }
      else S.shots.push({ k: 'star', w: q.w, x: q.x, y: q.y, vx: 2.2, vy: 8, o: q.o, age: 20, n: 0, st: 0 });
    }
    S.queue = S.queue.filter(q => q.at > S.t);
    for (const f of S.fires) {
      f.l--; const t = gy(S, f.x);
      if (f.y < t - 2) { f.vy += G; f.x += f.vx; f.y = Math.min(f.y + f.vy, gy(S, f.x)); }
      else { f.x += clamp((gy(S, f.x + 5) - gy(S, f.x - 5)) / 10 * 1.6, -1.8, 1.8); f.y = gy(S, f.x); }
    }
    S.fires = S.fires.filter(f => f.l > 0 && f.x > 0 && f.x < S.W);
    if (S.fires.length && S.t % 14 === 0) for (const T of S.tanks) if (T.alive) { const f = S.fires.find(f => near(T, f.x, f.y - 4, 26)); if (f) hurt(S, T, 4, f.o); }
    let fall = false;
    for (const T of S.tanks) {
      const t = gy(S, T.x);
      if (T.y < t - .5) { T.vy += .28; T.y += T.vy; fall = true; if (T.y >= t) { T.y = t; if (T.vy > 7) hurt(S, T, (T.vy - 6) * 3, S.act); T.vy = 0; } } else { T.y = t; T.vy = 0; }
    }
    const C = S.crate; if (C) { const t = gy(S, C.x); if (C.y < t) { C.y = Math.min(t, C.y + 3.2); fall = true; } else C.y = t; }
    if (S.shots.length || S.fires.length || S.queue.length || fall) S.quiet = 0; else if (++S.quiet > 32) next(S);
    if (S.t > 2400) { S.shots = []; S.fires = []; S.queue = []; }
  }
  function next(S) {
    const live = S.tanks.filter(T => T.alive), teams = [...new Set(live.map(T => T.team))];
    S.turn++; S.last = null;
    if (teams.length < 2 || S.turn >= 150) {
      S.phase = 'over'; if (teams.length < 2) S.win = teams.length ? teams[0] : -1;
      else { const h = {}; for (const T of live) h[T.team] = (h[T.team] || 0) + T.hp; S.win = teams.sort((a, b) => h[b] - h[a])[0]; }
      return;
    }
    do { S.act++; if (S.act >= S.tanks.length) { S.act = 0; S.round++; } } while (!S.tanks[S.act].alive);
    newWind(S);
    if (!S.crate && S.turn > 1 && rnd(S) < .4) S.crate = { x: Math.round(60 + rnd(S) * (S.W - 120)), y: -60, k: rnd(S) < .3 ? -1 : 1 + Math.floor(rnd(S) * (WEAPONS.length - 1)) };
    if (S.crate) S.crate.y = gy(S, S.crate.x); // landet sofort; die Anzeige lässt sie einschweben
    S.phase = 'aim'; S.t = 0;
  }
  function finish(S) { let i = 0; while (S.phase === 'run' && i++ < 6000) step(S); S.ev = []; }
  // Computergegner: probiert Flugbahnen durch und verwackelt je nach Stärke
  function think(S, skill) {
    const T = S.tanks[S.act], foes = S.tanks.filter(o => o.alive && o.team !== T.team), wob = [9, 4, 1][skill];
    if (T.hp < 45 && T.am[13] && Math.random() < .6) return enc({ w: 13, a: T.ang, p: 60, x: T.x });
    const F = foes.sort((a, b) => (Math.abs(a.x - T.x) + a.hp * 3) - (Math.abs(b.x - T.x) + b.hp * 3))[Math.random() < .75 ? 0 : Math.floor(Math.random() * foes.length)];
    if (!F) return '-';
    let best = null, bs = 1e9;
    for (let a = 16; a <= 164; a += 4) for (let p = 26; p <= 100; p += 3) {
      const m = muzzle(T, a); let x = m.x, y = m.y, vx = cos(rad(a)) * p * V, vy = -sin(rad(a)) * p * V, i = 0;
      while (i++ < 400) { vx += S.wind * .0011; vy += G; x += vx; y += vy; if (x < 0 || x > S.W || y > gy(S, x) || near(F, x, y, 21)) break; }
      const d = Math.abs(F.x - x) + Math.abs(F.y - 13 - y), own = Math.abs(T.x - x); if (d + (own < 90 ? 400 : 0) < bs) { bs = d + (own < 90 ? 400 : 0); best = { a, p }; }
    }
    const pool = [0, 0, 1, 2, 5, 7, 6, 9].filter(w => T.am[w]); if (bs < 50 && Math.abs(F.x - T.x) > 190 && T.am[10]) pool.push(10, 10); if (F.y > T.y && T.am[4]) pool.push(4);
    const w = pool[Math.floor(Math.random() * pool.length)], j = () => (Math.random() + Math.random() - 1) * wob;
    return enc({ w, a: best.a + j(), p: clamp(best.p + j(), 5, 100), x: T.x });
  }
  return { create, act, step, finish, think, enc, muzzle, gy, sin, cos, rad, clamp, WEAPONS, MAPS, G, V, FLOOR };
})();
if (typeof module !== 'undefined') module.exports = E;
