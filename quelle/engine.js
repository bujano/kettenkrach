// ---------- Spiel-Engine ----------
// Läuft auf jedem Handy identisch: nur + - * / sqrt und eigener Zufall,
// kein Math.sin/cos/random. Online werden deshalb nur die Züge übertragen.
const E = (() => {
  const PI = 3.141592653589793, FLOOR = 985, R = 18, G = 0.12, V = 0.13, MOON = 0.62, BACK = 0.015;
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
    { k: 'heal', name: 'Flickzeug', txt: 'Repariert 35 Punkte statt zu schießen.', n: 1, r: 0, d: 0 },
    // lv = ab diesem Level im Startvorrat, Kisten können sie immer enthalten
    { k: 'wave', name: 'Bebenwelle', txt: 'Zwei Erdstöße rasen links und rechts am Boden entlang.', n: 1, r: 22, d: 10, lv: 2 },
    { k: 'boomer', name: 'Rückkehrer', txt: 'Dreht im Flug um und trifft hinter Bergen.', n: 2, r: 46, d: 34, lv: 3 },
    { k: 'frost', name: 'Frostkugel', txt: 'Getroffene Panzer können im nächsten Zug nicht fahren.', n: 1, r: 54, d: 24, lv: 4 },
    { k: 'shield', name: 'Blasenschild', txt: 'Fängt die nächsten 45 Schadenspunkte ab.', n: 1, r: 0, d: 0, lv: 5 },
    { k: 'nail', name: 'Nadelkissen', txt: 'Platzt beim Aufprall und schleudert zehn Nadeln hoch.', n: 1, r: 20, d: 10, lv: 6 },
    { k: 'mine', name: 'Schlummermine', txt: 'Bleibt liegen und schläft, bis jemand zu nah kommt.', n: 2, r: 54, d: 40, lv: 7 },
    { k: 'magnet', name: 'Zugmagnet', txt: 'Zieht alle Panzer in der Nähe heran, dann knallt es.', n: 1, r: 58, d: 34, lv: 8 },
    { k: 'hive', name: 'Bienenkorb', txt: 'Lässt sechs wütende Blechbienen frei.', n: 1, r: 18, d: 9, lv: 9 },
    { k: 'chain', name: 'Blitzkette', txt: 'Der Funke springt auf bis zu drei Panzer über.', n: 1, r: 26, d: 28, lv: 10 },
    { k: 'swap', name: 'Platztausch', txt: 'Tauscht dich mit dem Panzer am Einschlag.', n: 1, r: 0, d: 0, lv: 11 },
    { k: 'moon', name: 'Mondbrocken', txt: 'Schwebt gemächlich heran und schlägt gewaltig ein.', n: 1, r: 86, d: 46, lv: 12 },
    { k: 'sun', name: 'Sonnenbrenner', txt: 'Brennt von oben ein tiefes Loch in den Boden.', n: 1, r: 30, d: 48, lv: 14 },
    // Spezialwaffen: Startvorrat 0, es gibt sie nur aus seltenen Kisten
    { k: 'snipe', name: 'Sniper', txt: 'Blitzschnell, ohne Wind. Nur ein direkter Treffer zählt, der sitzt aber.', n: 0, r: 14, d: 75, rare: 1 },
    { k: 'air', name: 'Luftschlag', txt: 'Markiert ein Ziel, dann wirft ein Flieger sieben Bomben ab.', n: 0, r: 46, d: 22, rare: 1 },
    { k: 'nuke', name: 'Nuke', txt: 'Die stärkste Waffe im Spiel. Ganz weit weg bleiben!', n: 0, r: 180, d: 95, rare: 2 }
  ];
  // Wie oft eine Waffe in normalen Kisten liegt: je stärker, desto seltener. Seltene Kisten: Sniper, Luftschlag, Nuke
  const DROP = [0, 10, 10, 10, 8, 8, 7, 7, 8, 6, 3, 6, 6, 7, 8, 8, 8, 7, 8, 8, 5, 6, 6, 5, 4, 5], SPECIAL = [[26, 50], [27, 32], [28, 18]];
  const pick = (S, l) => { let n = 0; for (const q of l) n += q[1]; let v = rnd(S) * n; for (const q of l) if ((v -= q[1]) < 0) return q[0]; return l[0][0]; };
  function loot(S) { const v = rnd(S); return v < .2 ? -1 : v < .5 ? pick(S, SPECIAL) : pick(S, DROP.map((n, i) => [i, n])); }
  function chance(i) { for (const q of SPECIAL) if (q[0] === i) return .3 * q[1] / SPECIAL.reduce((a, b) => a + b[1], 0); return .5 * (DROP[i] || 0) / DROP.reduce((a, b) => a + b, 0); } // Anteil aller Kisten, nur für die Anzeige
  // Flugverhalten: v = Tempo, g = Schwerkraft, w = Wind
  const phys = k => k === 'moon' ? { v: MOON, g: MOON * MOON, w: 1 } : k === 'snipe' ? { v: 2, g: 3, w: 0 } : { v: 1, g: 1, w: k === 'home' || k === 'bee' ? 0 : 1 };
  // Upgrades, je Stufe 0 bis 5
  const UPS = [
    { k: 'hull', name: 'Panzerplatten', txt: '+4 Lebenspunkte je Stufe' }, { k: 'motor', name: 'Motor', txt: '+14 Fahrstrecke je Stufe' },
    { k: 'punch', name: 'Ladekammer', txt: '+3 % Schaden je Stufe' }, { k: 'ammo', name: 'Munitionskiste', txt: 'Je Stufe doppelte Munition für eine weitere Waffe' },
    { k: 'spring', name: 'Federung', txt: '-15 % Sturz- und Eigenschaden je Stufe' }
  ], EXTRA = [1, 5, 4, 2, 7];
  const MAPS = [
    { name: 'Rhabarberhügel', amp: [95, 45, 14], f: [2.2, 5, 13] },
    { name: 'Gletscherkante', amp: [70, 85, 22], f: [1.4, 4, 9] },
    { name: 'Nachtjahrmarkt', amp: [120, 30, 8], f: [3, 6, 15] },
    { name: 'Kupferschlucht', amp: [150, 70, 18], f: [1.6, 3.6, 11] },
    { name: 'Pilzmoor', amp: [80, 60, 10], f: [2.6, 4.2, 9] },
    { name: 'Vulkankrater', amp: [130, 60, 26], f: [2, 5.5, 14] }
  ];
  function create(g) {
    const n = g.seats.length, W = 1100 + n * 150;
    const S = { r: g.seed | 0, W, top: new Float64Array(W + 1), tanks: [], act: 0, turn: 0, round: 1, wind: 0, shots: [], fires: [], queue: [], mines: [], kegs: [], g: G, sky: '', crates: [], phase: 'aim', t: 0, quiet: 0, win: null, ev: [], teams: !!g.tm, tr: !!g.tr };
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
      const q = g.seats[i], u = q.u || [0, 0, 0, 0, 0], lv = q.lv || 1, mx = 100 + 4 * u[0];
      S.tanks.push({ i, team: g.tm ? i % 2 : i, x, y: h, vy: 0, hp: mx, mx, sh: 0, ice: 0, fuel: 100 + 14 * u[1], u, ang: x < W / 2 ? 55 : 125, pow: 60, alive: true, dmg: 0, kills: 0, st: { c: 0, w: [], far: 0 }, out: 0, am: WEAPONS.map((w, j) => g.tr || q.ad ? -1 : (w.lv || 1) > lv ? 0 : w.n < 0 ? -1 : w.n + (EXTRA.indexOf(j) >= 0 && EXTRA.indexOf(j) < u[3] ? w.n : 0)) });
    }
    for (let i = 0; i < 1 + n; i++) { const x = Math.round(50 + rnd(S) * (W - 100)); if (S.tanks.every(T => Math.abs(T.x - x) > 105) && S.kegs.every(k => Math.abs(k.x - x) > 60)) S.kegs.push({ x, y: S.top[x], vy: 0, on: 0 }); }
    S.base = Float64Array.from(S.top); newWind(S); return S;
  }
  const newWind = S => { S.wind = Math.round((rnd(S) * 2 - 1) * (S.sky === 'storm' ? 32 : 20)); };
  const gy = (S, x) => S.top[clamp(Math.round(x), 0, S.W)];
  const enc = a => a ? [a.w, a.a, a.p, a.x].map(Math.round).join() : '-';
  function dec(S, s) {
    if (typeof s !== 'string' || s === '-') return null;
    const v = s.split(',').map(Number); if (v.length !== 4 || v.some(n => !Number.isInteger(n))) return null;
    const T = S.tanks[S.act]; let w = clamp(v[0], 0, WEAPONS.length - 1); if (!T.am[w]) w = 0; const far = T.ice ? 0 : T.fuel + 20;
    return { w, a: clamp(v[1], -45, 225), p: clamp(v[2], 5, 100), x: clamp(clamp(v[3], Math.round(T.x) - far, Math.round(T.x) + far), 20, S.W - 20) };
  }
  const muzzle = (T, a) => ({ x: T.x + cos(rad(a)) * 30, y: T.y - 21 - sin(rad(a)) * 30 });
  function act(S, s) {
    if (S.phase !== 'aim') return;
    const a = dec(S, s), T = S.tanks[S.act]; S.phase = 'run'; S.t = 0; S.quiet = 0; S.last = null;
    if (!a) { S.ev.push({ e: 'skip', x: T.x, y: T.y }); return; }
    const from = T.x; let bump = null;
    for (const m of S.mines) if (m.x > Math.min(from, a.x) - 20 && m.x < Math.max(from, a.x) + 20 && Math.abs(m.x - from) > 20 && (!bump || Math.abs(m.x - from) < Math.abs(bump.x - from))) bump = m;
    if (bump) a.x = clamp(Math.round(bump.x), 20, S.W - 20); // die Mine stoppt die Fahrt
    T.x = a.x; T.y = gy(S, a.x); T.ice = 0; T.ang = a.a; T.pow = a.p; S.last = a;
    for (const C of S.crates.slice()) if (C.x > Math.min(from, T.x) - 24 && C.x < Math.max(from, T.x) + 24 && Math.abs(C.y - gy(S, C.x)) < 5) grab(S, T, C);
    const w = WEAPONS[a.w]; if (T.am[a.w] > 0) T.am[a.w]--; if (!T.st.w.includes(a.w)) T.st.w.push(a.w);
    const m = muzzle(T, a.a), sp = a.p * V * phys(w.k).v;
    const sh = d => S.shots.push({ k: w.k, w: a.w, x: m.x, y: m.y, vx: cos(rad(a.a + d)) * sp, vy: -sin(rad(a.a + d)) * sp, o: S.act, age: 0, n: 3, st: 0, ax: w.k === 'boomer' ? -cos(rad(a.a + d)) * sp * BACK : 0 });
    if (w.k === 'shield') { T.sh = Math.min(70, T.sh + 45); S.ev.push({ e: 'shield', x: T.x, y: T.y }); return; }
    if (w.k === 'heal') { T.hp = Math.min(T.mx, T.hp + 35); S.ev.push({ e: 'heal', x: T.x, y: T.y }); return; }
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
      for (const k of S.kegs) if (!k.on && (k.x - x) * (k.x - x) + (k.y - 14 - y) * (k.y - 14 - y) < 280) k.on = S.t + 6;
    }
    S.ev.push({ e: 'beam', x: m.x, y: m.y, x2: x, y2: y });
    for (const o of hit) hurt(S, o, w.d, S.act);
    if (y > gy(S, x) - 6 && x > 0 && x < S.W) boom(S, x, y, 26, 8, S.act);
  }
  const near = (T, x, y, r) => { const a = T.x - x, b = T.y - 13 - y; return a * a + b * b < r * r; };
  function hurt(S, T, d, o, fall) {
    if (!T.alive) return; const O = S.tanks[o]; if (S.round > 8) d *= 2;
    if (o === T.i || fall) d *= 1 - .15 * T.u[4]; if (O && o !== T.i && !fall) d *= 1 + .03 * O.u[2];
    d = Math.max(1, Math.round(d)); if (T.sh > 0) { const b = Math.min(T.sh, d); T.sh -= b; d -= b; S.ev.push({ e: 'block', x: T.x, y: T.y, d: b }); if (d < 1) return; }
    d = Math.min(T.hp, d); T.hp -= d; if (O && O.team !== T.team) { O.dmg += d; O.st.far = Math.max(O.st.far, Math.round(Math.abs(O.x - T.x))); }
    S.ev.push({ e: 'hurt', i: T.i, x: T.x, y: T.y, d });
    if (T.hp <= 0) { T.alive = false; T.out = S.turn + 1; if (O && O.team !== T.team) O.kills++; S.queue.push({ at: S.t + 35, x: T.x, y: T.y - 10, k: 'death', o }); }
  }
  function grab(S, T, C) {
    S.crates = S.crates.filter(q => q !== C); T.st.c++;
    if (C.k < 0) { T.hp = Math.min(T.mx, T.hp + 25); } else T.am[C.k]++;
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
      if (d && l < r + 15) hurt(S, T, d * (1 - .65 * Math.max(0, l - 20) / (r + 1)), o);
    }
    for (const m of S.mines) if (!m.on && (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y) < (r + 8) * (r + 8)) m.on = S.t + 8;
    for (const k of S.kegs) if (!k.on && (k.x - x) * (k.x - x) + (k.y - 14 - y) * (k.y - 14 - y) < (r + 13) * (r + 13)) { k.on = S.t + 9; k.o = o; }
    const O = S.tanks[o];
    for (const C of S.crates.slice()) if (O && O.alive && (C.x - x) * (C.x - x) + (C.y - 10 - y) * (C.y - 10 - y) < (r + 16) * (r + 16)) grab(S, O, C);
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
    } else if (s.k === 'wave') {
      boom(S, s.x, s.y, 26, 8, s.o); for (const v of [-5, 5]) S.shots.push({ k: 'wave', w: s.w, x: s.x, y: s.y, vx: v, vy: 0, o: s.o, age: 20, n: 0, st: 'wave', n2: 0 });
    } else if (s.k === 'frost') {
      boom(S, s.x, s.y, w.r * .7, w.d, s.o); S.ev.push({ e: 'frost', x: s.x, y: s.y, r: w.r });
      for (const T of S.tanks) if (T.alive && T.i !== s.o && near(T, s.x, s.y, w.r + 15)) T.ice = 1;
    } else if (s.k === 'nail') {
      boom(S, s.x, s.y, 30, 14, s.o); for (let i = 0; i < 10; i++) { const a = rad(22 + i * 15); S.shots.push({ k: 'pin', w: s.w, x: s.x, y: s.y - 16, vx: cos(a) * 5.6, vy: -sin(a) * 6.4, o: s.o, age: 6, n: 0, st: 0 }); }
    } else if (s.k === 'mine') {
      if (S.mines.length > 11) S.mines.shift(); S.mines.push({ x: Math.round(s.x), y: gy(S, s.x), o: s.o, on: 0 }); S.ev.push({ e: 'mine', x: s.x, y: s.y });
    } else if (s.k === 'magnet') {
      S.ev.push({ e: 'pull', x: s.x, y: s.y }); S.queue.push({ at: S.t + 34, x: s.x, y: s.y, k: 'bomb', o: s.o, w: s.w });
      for (const T of S.tanks) if (T.alive && Math.abs(T.x - s.x) < 270) { const d = s.x - T.x; T.x = clamp(Math.round(T.x + clamp(d, -95, 95)), 20, S.W - 20); T.y = Math.min(T.y, gy(S, T.x)); }
    } else if (s.k === 'chain') {
      boom(S, s.x, s.y, w.r, 6, s.o); const hit = []; let x = s.x, y = s.y, reach = 240;
      for (let i = 0; i < 3; i++) {
        let b = null, bd = reach; for (const T of S.tanks) if (T.alive && T.i !== s.o && !hit.includes(T)) { const d = Math.sqrt((T.x - x) * (T.x - x) + (T.y - y) * (T.y - y)); if (d < bd) { bd = d; b = T; } }
        if (!b) break; hit.push(b); S.ev.push({ e: 'zap', x, y, x2: b.x, y2: b.y - 14 }); x = b.x; y = b.y - 14; reach = 340; hurt(S, b, w.d - i * 8, s.o);
      }
    } else if (s.k === 'swap') {
      const O = S.tanks[s.o]; let b = null, bd = 240; for (const T of S.tanks) if (T.alive && T !== O && Math.abs(T.x - s.x) < bd) { bd = Math.abs(T.x - s.x); b = T; }
      if (b && O.alive) { S.ev.push({ e: 'tele', x: O.x, y: O.y, x2: b.x, y2: b.y }); const x = O.x, y = O.y; O.x = b.x; O.y = b.y; b.x = x; b.y = y; } else S.ev.push({ e: 'dust', x: s.x, y: s.y });
    } else if (s.k === 'sun') { S.ev.push({ e: 'mark', x: s.x, y: s.y }); S.queue.push({ at: S.t + 50, x: s.x, y: s.y, k: 'sun', o: s.o, w: s.w });
    } else if (s.k === 'snipe') {
      const T = S.tanks.find(T => T.alive && near(T, s.x, s.y, R + 4)); S.ev.push({ e: 'snipe', x: s.x, y: s.y, hit: !!T }); if (T) hurt(S, T, w.d, s.o); boom(S, s.x, s.y, w.r, 0, s.o);
    } else if (s.k === 'air') {
      const d = s.vx < 0 ? -1 : 1, y = s.y - 430; S.ev.push({ e: 'mark', x: s.x, y: s.y }, { e: 'plane', x: s.x, y, d });
      for (let i = 0; i < 7; i++) S.queue.push({ at: S.t + 50 + i * 9, x: s.x + (i - 3) * 54 * d, y: y + 16, k: 'air', o: s.o, w: s.w, d });
    } else if (s.k === 'nuke') {
      S.ev.push({ e: 'fuse', x: s.x, y: s.y }); S.queue.push({ at: S.t + 42, x: s.x, y: s.y, k: 'nuke', o: s.o, w: s.w }, { at: S.t + 235, k: 'wait' }); // wait: erst den Pilz zeigen, dann der nächste Zug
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
    if (s.st === 'wave') {
      const y0 = gy(S, s.x); s.x += s.vx; s.n2++; if (s.x < 0 || s.x > S.W) return true; s.y = gy(S, s.x);
      if (s.y < y0 - 40) return true; if (s.n2 % 9 === 0) boom(S, s.x, s.y, w.r, w.d, s.o); return s.n2 > 54;
    }
    if (s.st === 'dig') {
      s.x += s.vx; s.y += s.vy; s.n2++;
      if (s.x < 0 || s.x > S.W) return true;
      if (s.n2 % 4 === 0) S.ev.push({ e: 'dust', x: s.x, y: gy(S, s.x) });
      for (const T of S.tanks) if (T.alive && near(T, s.x, s.y, 24)) return land(S, s);
      return s.y < gy(S, s.x) || s.n2 > 95 || s.y > FLOOR ? land(S, s) : false;
    }
    const f = phys(s.k); s.vx += S.wind * .0011 * f.w + (s.ax || 0); s.vy += S.g * f.g;
    if (s.k === 'split' && s.vy > 0) {
      S.ev.push({ e: 'pop', x: s.x, y: s.y });
      for (let i = -2; i <= 2; i++) S.shots.push({ k: 'bit', w: s.w, x: s.x, y: s.y, vx: s.vx + i * .85, vy: -1.2 + Math.abs(i) * .3, o: s.o, age: 20, n: 0, st: 0 });
      return true;
    }
    if (s.k === 'hive' && s.vy > 0 && (s.vy > 5 || s.y > gy(S, s.x) - 240)) {
      S.ev.push({ e: 'pop', x: s.x, y: s.y }); for (let i = 0; i < 6; i++) S.shots.push({ k: 'bee', w: s.w, x: s.x, y: s.y, vx: s.vx * .4 + (i - 2.5) * 1.3, vy: -2.2 + i % 2, o: s.o, age: 20, n: 0, st: 0 });
      return true;
    }
    if ((s.k === 'home' && s.vy > 0) || (s.k === 'bee' && s.age > 32)) {
      let b = null, bd = 1e9; const me = S.tanks[s.o];
      for (const T of S.tanks) if (T.alive && T.team !== me.team) { const d = Math.abs(T.x - s.x) + Math.abs(T.y - s.y) * .4; if (d < bd) { bd = d; b = T; } }
      if (b && bd < 560) { const a = b.x - s.x, c = b.y - 13 - s.y, l = Math.sqrt(a * a + c * c) + 1; s.vx += a / l * .34; s.vy += c / l * .34 - S.g * .6; const v = Math.sqrt(s.vx * s.vx + s.vy * s.vy); const mv = s.k === 'bee' ? 6 : 9; if (v > mv) { s.vx *= mv / v; s.vy *= mv / v; } }
    }
    const nn = s.k === 'snipe' ? 8 : 4;
    for (let i = 0; i < nn; i++) {
      const px = s.x, py = s.y; s.x += s.vx / nn; s.y += s.vy / nn;
      if (s.x < -400 || s.x > S.W + 400 || s.y > FLOOR + 60) return true;
      for (const T of S.tanks) if (T.alive && (T.i !== s.o || s.age > 14) && near(T, s.x, s.y, R + 3)) return land(S, s);
      if (s.age > 5) for (const k of S.kegs) if ((k.x - s.x) * (k.x - s.x) + (k.y - 14 - s.y) * (k.y - 14 - s.y) < 260) return land(S, s);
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
      else if (q.k === 'bomb') boom(S, q.x, q.y, WEAPONS[q.w].r, WEAPONS[q.w].d, q.o);
      else if (q.k === 'sun') {
        const w = WEAPONS[q.w]; S.ev.push({ e: 'sun', x: q.x, y: gy(S, q.x) }); for (const k of S.kegs) if (!k.on && Math.abs(k.x - q.x) < w.r + 12) { k.on = S.t + 8; k.o = q.o; }
        for (let c = Math.max(0, Math.ceil(q.x - w.r)); c <= Math.min(S.W, q.x + w.r); c++) S.top[c] = Math.min(FLOOR, S.top[c] + 120 * Math.sqrt(1 - (c - q.x) * (c - q.x) / (w.r * w.r + 1)));
        for (const T of S.tanks) if (T.alive && Math.abs(T.x - q.x) < w.r + 14) hurt(S, T, w.d * (1 - .5 * Math.abs(T.x - q.x) / (w.r + 14)), q.o);
      }
      else if (q.k === 'nuke') { const w = WEAPONS[q.w]; boom(S, q.x, q.y, w.r, w.d, q.o); S.ev.push({ e: 'nuke', x: q.x, y: q.y }); }
      else if (q.k === 'air') S.shots.push({ k: 'shell', w: q.w, x: q.x, y: q.y, vx: q.d * 1.2, vy: 2, o: q.o, age: 20, n: 0, st: 0 });
      else if (q.k !== 'wait') S.shots.push({ k: 'star', w: q.w, x: q.x, y: q.y, vx: 2.2, vy: 8, o: q.o, age: 20, n: 0, st: 0 });
    }
    S.queue = S.queue.filter(q => q.at > S.t);
    for (const f of S.fires) {
      f.l--; const t = gy(S, f.x);
      if (f.y < t - 2) { f.vy += G; f.x += f.vx; f.y = Math.min(f.y + f.vy, gy(S, f.x)); }
      else { f.x += clamp((gy(S, f.x + 5) - gy(S, f.x - 5)) / 10 * 1.6, -1.8, 1.8); f.y = gy(S, f.x); }
    }
    let fall = false; for (const m of S.mines) m.y = gy(S, m.x);
    const pop = S.mines.filter(m => (m.on && S.t >= m.on) || S.tanks.some(T => T.alive && near(T, m.x, m.y - 6, 30)));
    if (pop.length) { S.mines = S.mines.filter(m => !pop.includes(m)); for (const m of pop) boom(S, m.x, m.y - 6, WEAPONS[19].r, WEAPONS[19].d, m.o); }
    for (const k of S.kegs) { // Knallfässer
      const t = gy(S, k.x); if (k.y < t - .5) { k.vy += .28; k.y = Math.min(t, k.y + k.vy); fall = true; } else { k.y = t; k.vy = 0; }
      if (!k.on && S.fires.some(f => Math.abs(f.x - k.x) < 16 && Math.abs(f.y - k.y) < 26)) { k.on = S.t + 20; k.o = S.act; }
    }
    const bang = S.kegs.filter(k => k.on && S.t >= k.on);
    if (bang.length) { S.kegs = S.kegs.filter(k => !bang.includes(k)); for (const k of bang) { S.ev.push({ e: 'keg', x: k.x, y: k.y }); boom(S, k.x, k.y - 12, 62, 26, k.o === undefined ? S.act : k.o); } }
    S.fires = S.fires.filter(f => f.l > 0 && f.x > 0 && f.x < S.W);
    if (S.fires.length && S.t % 14 === 0) for (const T of S.tanks) if (T.alive) { const f = S.fires.find(f => near(T, f.x, f.y - 4, 26)); if (f) hurt(S, T, 4, f.o); }
    for (const T of S.tanks) {
      const t = gy(S, T.x);
      if (T.y < t - .5) { T.vy += .28; T.y += T.vy; fall = true; if (T.y >= t) { T.y = t; if (T.vy > 7) hurt(S, T, (T.vy - 6) * 3, S.act, true); T.vy = 0; } } else { T.y = t; T.vy = 0; }
    }
    for (const C of S.crates) { const t = gy(S, C.x); if (C.y < t) { C.y = Math.min(t, C.y + 3.2); fall = true; } else C.y = t; }
    if (S.shots.length || S.fires.length || S.queue.length || fall || S.mines.some(m => m.on) || S.kegs.some(k => k.on)) S.quiet = 0; else if (++S.quiet > 32) next(S);
    if (S.t > 2400) { S.shots = []; S.fires = []; S.queue = []; }
  }
  function next(S) {
    for (const m of S.mines) m.on = 0; for (const k of S.kegs) k.on = 0; const before = S.round;
    if (S.tr) { // Übungsplatz: nur Panzer 0 schießt, getroffene Ziele kommen woanders wieder
      S.turn++; S.last = null; S.act = 0; S.crates = [];
      for (const T of S.tanks) { if (!T.alive && T.i) { T.x = Math.round(60 + rnd(S) * (S.W - 120)); T.y = gy(S, T.x); T.vy = 0; T.hp = T.mx; } if (!T.i) T.hp = T.mx; T.alive = true; T.ice = 0; }
      newWind(S); S.phase = 'aim'; S.t = 0; return;
    }
    const live = S.tanks.filter(T => T.alive), teams = [...new Set(live.map(T => T.team))];
    S.turn++; S.last = null;
    if (teams.length < 2 || S.turn >= 150) {
      S.phase = 'over'; if (teams.length < 2) S.win = teams.length ? teams[0] : -1;
      else { const h = {}; for (const T of live) h[T.team] = (h[T.team] || 0) + T.hp; S.win = teams.sort((a, b) => h[b] - h[a])[0]; }
      return;
    }
    do { S.act++; if (S.act >= S.tanks.length) { S.act = 0; S.round++; } } while (!S.tanks[S.act].alive);
    if (S.round !== before) { S.sky = S.round % 3 ? '' : rnd(S) < .5 ? 'storm' : 'light'; S.g = S.sky === 'light' ? G * .6 : G; S.skyTurn = S.turn; }
    newWind(S);
    if (S.crates.length < (S.tanks.length > 3 ? 3 : 2) && S.turn > 1 && rnd(S) < .6) { // Lootdrop
      const k = loot(S); let x = 0; for (let i = 0; i < 6; i++) { x = Math.round(60 + rnd(S) * (S.W - 120)); if (S.crates.every(C => Math.abs(C.x - x) > 70) && live.every(T => Math.abs(T.x - x) > 50)) break; }
      S.crates.push({ x, y: 0, k });
    }
    for (const C of S.crates) C.y = gy(S, C.x); // landet sofort; die Anzeige lässt sie einschweben
    S.phase = 'aim'; S.t = 0;
  }
  function finish(S) { let i = 0; while (S.phase === 'run' && i++ < 6000) step(S); S.ev = []; }
  // Computergegner: probiert Flugbahnen durch und verwackelt je nach Stärke
  function think(S, skill) {
    const T = S.tanks[S.act], foes = S.tanks.filter(o => o.alive && o.team !== T.team), wob = [9, 4, 1][skill];
    if (T.hp < 45 && T.am[13] && Math.random() < .6) return enc({ w: 13, a: T.ang, p: 60, x: T.x });
    const F = foes.sort((a, b) => (Math.abs(a.x - T.x) + a.hp * 3) - (Math.abs(b.x - T.x) + b.hp * 3))[Math.random() < .75 ? 0 : Math.floor(Math.random() * foes.length)];
    if (!F) return '-';
    const far = Math.abs(F.x - T.x), sp = T.am[28] && far > 300 ? 28 : T.am[26] ? 26 : T.am[27] && far > 260 ? 27 : 0, ph = phys(WEAPONS[sp].k);
    let best = null, bs = 1e9;
    for (let a = 16; a <= 164; a += 4) for (let p = 26; p <= 100; p += 3) {
      const m = muzzle(T, a); let x = m.x, y = m.y, vx = cos(rad(a)) * p * V * ph.v, vy = -sin(rad(a)) * p * V * ph.v, i = 0;
      while (i++ < 400) { vx += S.wind * .0011 * ph.w; vy += S.g * ph.g; x += vx; y += vy; if (x < 0 || x > S.W || y > gy(S, x) || near(F, x, y, sp === 26 ? 30 : 21)) break; }
      const d = Math.abs(F.x - x) + Math.abs(F.y - 13 - y), own = Math.abs(T.x - x); if (d + (own < 90 ? 400 : 0) < bs) { bs = d + (own < 90 ? 400 : 0); best = { a, p }; }
    }
    if (T.hp < 60 && !T.sh && T.am[17] && Math.random() < .5) return enc({ w: 17, a: T.ang, p: 60, x: T.x });
    if (sp && bs < (sp === 26 ? 40 : 90)) return enc({ w: sp, a: best.a + (Math.random() - .5) * wob * .6, p: clamp(best.p + (Math.random() - .5) * wob * .6, 5, 100), x: T.x });
    const pool = [0, 0, 1, 2, 5, 7, 6, 9, 14, 16, 18, 19, 20, 21, 22, 25].filter(w => T.am[w]); if (bs < 50 && Math.abs(F.x - T.x) > 190 && T.am[10]) pool.push(10, 10); if (F.y > T.y && T.am[4]) pool.push(4);
    const w = pool[Math.floor(Math.random() * pool.length)], j = () => (Math.random() + Math.random() - 1) * wob;
    return enc({ w, a: best.a + j(), p: clamp(best.p + j(), 5, 100), x: T.x });
  }
  return { create, act, step, finish, think, enc, phys, chance, loot, muzzle, gy, sin, cos, rad, clamp, WEAPONS, UPS, MAPS, G, V, MOON, BACK, FLOOR };
})();
if (typeof module !== 'undefined') module.exports = E;
