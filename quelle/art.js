// ---------- Zeichnen ----------
const COL = [['#ff5b4d', '#c4313a', '#ff9c86'], ['#2f86ff', '#1b52bd', '#86bdff'], ['#ffc42b', '#d78a10', '#ffe58c'], ['#2fbd77', '#178050', '#8ae6b0'], ['#ef5fb8', '#ab3385', '#ffacdc'], ['#31c9d6', '#168594', '#9cf0f2']];
const KINDS = ['Frosch', 'Hase', 'Eule', 'Nashorn', 'Schnecke', 'Igel'];
const SKIN = [
  { sky: ['#ff9576', '#ffd796'], sun: '#fff3c9', far: ['#f7866f', '#d2586c', '#8f3b63'], g: '#1f6a61', deep: '#0f3b40', edge: '#a4e88f', st: ['#2d8172', '#174f50'], air: '#fff0d0' },
  { sky: ['#4fc0d9', '#dcf8ee'], sun: '#ffffff', far: ['#9adbe4', '#66b4d1', '#3a80ad'], g: '#d8eff7', deep: '#6da3c6', edge: '#ffffff', st: ['#bcdff0', '#94c4de'], air: '#ffffff' },
  { sky: ['#1a1246', '#74338a'], sun: '#ffe9a8', far: ['#54297d', '#3d1f66', '#2a154e'], g: '#c93f6d', deep: '#5e1c50', edge: '#ffd166', st: ['#e2696f', '#962c62'], air: '#ffe3a1', night: 1 },
  { sky: ['#2fa9bd', '#ffe6b5'], sun: '#fff8dc', far: ['#f0b07a', '#d8804f', '#ae5639'], g: '#93402d', deep: '#4d1c1f', edge: '#ffb65c', st: ['#b25a37', '#702c27'], air: '#fff1d2' }
];
const TAU = Math.PI * 2;
function disc(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function rr(c, x, y, w, h, r, f) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }

// Ursprung = Bodenkontakt, Blick nach rechts, wird bei Bedarf gespiegelt
function drawTank(c, kind, col, deg, o = {}) {
  const [m, d, l] = o.dead ? ['#6b6166', '#443d44', '#8a7f83'] : col, flip = Math.cos(deg * Math.PI / 180) < -0.01 ? -1 : 1, a = deg * Math.PI / 180, look = o.t || 0;
  c.save(); c.rotate(o.tilt || 0);
  // Rohr
  c.save(); c.translate(0, -21); c.rotate(-a - (o.tilt || 0)); const k = o.kick || 0;
  rr(c, 6 - k, -4.5, 24, 9, 3, d); rr(c, 6 - k, -4.5, 24, 4, 2, m); rr(c, 24 - k, -6, 7, 12, 3, d); rr(c, 24 - k, -6, 7, 4, 2, l); c.restore();
  c.scale(flip, 1);
  // Tierkopf hinten
  if (kind === 1) for (const x of [-7, 3]) { c.save(); c.translate(x, -31); c.rotate(-.3 + x * .02 + Math.sin(look * 3 + x) * .05); c.fillStyle = m; c.beginPath(); c.ellipse(0, -9, 4.6, 12, 0, 0, TAU); c.fill(); c.fillStyle = l; c.beginPath(); c.ellipse(.6, -8, 2, 8, 0, 0, TAU); c.fill(); c.restore(); }
  if (kind === 2) { c.fillStyle = d; c.beginPath(); c.moveTo(-13, -26); c.lineTo(-13, -42); c.lineTo(-2, -34); c.lineTo(4, -34); c.lineTo(13, -42); c.lineTo(13, -26); c.fill(); }
  if (kind === 4) { disc(c, -11, -30, 13, d); disc(c, -11, -30, 10, l); disc(c, -10, -29, 7, d); disc(c, -9, -28, 4, l); }
  if (kind === 5) { c.fillStyle = d; for (let i = 0; i < 7; i++) { const t = Math.PI * (.98 + i * .1); c.beginPath(); c.moveTo(Math.cos(t - .16) * 12, -22 + Math.sin(t - .16) * 12); c.lineTo(Math.cos(t) * 23, -22 + Math.sin(t) * 23); c.lineTo(Math.cos(t + .16) * 12, -22 + Math.sin(t + .16) * 12); c.fill(); } }
  // Kuppel
  c.fillStyle = m; c.beginPath(); c.arc(0, -21, 14, Math.PI, 0); c.lineTo(16, -13); c.lineTo(-16, -13); c.fill();
  c.fillStyle = l; c.beginPath(); c.ellipse(-5, -29, 5, 2.4, -.5, 0, TAU); c.fill();
  // Augen und Merkmale
  const eye = (x, y, r) => { if (o.dead) { c.strokeStyle = '#2b2430'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - 2.6, y - 2.6); c.lineTo(x + 2.6, y + 2.6); c.moveTo(x + 2.6, y - 2.6); c.lineTo(x - 2.6, y + 2.6); c.stroke(); return; } disc(c, x, y, r, '#fff'); if ((look + (o.i || 0)) % 4 < .12) { rr(c, x - r, y - 1, r * 2, 2, 1, d); disc(c, x, y, r - .4, m); rr(c, x - r + .6, y - .8, r * 2 - 1.2, 1.6, 1, '#2b1c30'); } else disc(c, x + r * .3, y - Math.sin(a) * r * .3, r * .5, '#241a33'); };
  if (kind === 0) { disc(c, -4, -34, 6.4, m); disc(c, 8, -34, 6.4, m); eye(-4, -35, 4.4); eye(8, -35, 4.4); c.strokeStyle = d; c.lineWidth = 1.8; c.beginPath(); c.arc(4, -24, 6, .2, 2.4); c.stroke(); }
  else if (kind === 2) { disc(c, -4, -26, 6.6, l); disc(c, 8, -26, 6.6, l); eye(-4, -26, 4.8); eye(8, -26, 4.8); c.fillStyle = '#ff9d2e'; c.beginPath(); c.moveTo(0, -23); c.lineTo(5, -23); c.lineTo(2.6, -17); c.fill(); }
  else if (kind === 3) { eye(2, -27, 3.8); c.fillStyle = '#fff4dc'; c.beginPath(); c.moveTo(7, -30); c.quadraticCurveTo(14, -33, 15, -44); c.quadraticCurveTo(20, -32, 14, -24); c.fill(); disc(c, -8, -33, 3.6, d); }
  else if (kind === 4) { for (const x of [5, 12]) { c.strokeStyle = m; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 1, -28); c.lineTo(x + 1, -37); c.stroke(); eye(x + 1, -39, 3.8); } }
  else { eye(1, -26, 4.2); eye(10, -25, 3.6); disc(c, 15, -20, 2.4, '#2b1c30'); if (kind === 1) { rr(c, 11, -19, 3, 4, 1, '#fff'); } }
  // Wanne und Ketten
  c.fillStyle = d; c.beginPath(); c.moveTo(-22, -15); c.lineTo(21, -15); c.lineTo(25, -7); c.lineTo(-25, -7); c.fill();
  c.fillStyle = m; c.beginPath(); c.moveTo(-21, -16); c.lineTo(20, -16); c.lineTo(23, -11); c.lineTo(-23, -11); c.fill();
  rr(c, -26, -10, 52, 12, 6, '#2b2333'); for (const x of [-19, -9.5, 0, 9.5, 19]) { disc(c, x, -4, 3.9, '#6d6076'); disc(c, x - .6, -4.8, 1.7, '#b9adbd'); }
  c.restore();
}

function drawCrate(c, t, kind) {
  rr(c, -13, -24, 26, 24, 4, '#8a4b22'); rr(c, -11, -22, 22, 20, 3, '#d98b45'); c.fillStyle = '#8a4b22'; c.fillRect(-11, -13.5, 22, 3);
  if (kind < 0) { rr(c, -7, -19, 14, 14, 3, '#fff'); c.fillStyle = '#e8384a'; c.fillRect(-1.8, -17, 3.6, 10); c.fillRect(-5, -13.8, 10, 3.6); }
  else { c.fillStyle = '#ffe27a'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.4 : 8, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * r, -12 + Math.sin(a) * r); } c.fill(); }
}

const wav = (x, s, i) => Math.sin(x * .004 * s + i * 2.1) * 60 + Math.sin(x * .0093 * s + i) * 26 + Math.sin(x * .021 * s) * 9;
function drawSky(c, w, h, map, cam, t) {
  const K = SKIN[map], g = c.createLinearGradient(0, 0, 0, h * .8); g.addColorStop(0, K.sky[0]); g.addColorStop(1, K.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const z = Math.max(.45, Math.min(cam.z, 1)), sx = w * .74 - cam.x * .02, sy = h * .2 + 26;
  if (K.night) { for (let i = 0; i < 46; i++) disc(c, (i * 137.5 - cam.x * .03 + 4000) % w, (i * 71.3) % (h * .55), i % 5 ? 1 : 1.9, i % 3 ? '#cfb6ff' : '#fff'); }
  c.globalAlpha = .28; disc(c, sx, sy, 62, K.sun); c.globalAlpha = 1; disc(c, sx, sy, 42, K.sun); if (K.night) disc(c, sx + 15, sy - 9, 36, K.sky[0]);
  for (let i = 0; i < 4; i++) { // Wolken
    const W = w + 260, x = ((i * 330 + t * (5 + i * 2) - cam.x * (.05 + i * .02)) % W + W) % W - 130, y = h * (.1 + i * .085) + 20, s = .7 + (i % 3) * .25; c.globalAlpha = K.night ? .16 : .72; c.fillStyle = K.air;
    c.beginPath(); c.arc(x, y, 20 * s, 0, TAU); c.arc(x + 26 * s, y - 11 * s, 25 * s, 0, TAU); c.arc(x + 56 * s, y, 19 * s, 0, TAU); c.roundRect(x - 18 * s, y, 92 * s, 19 * s, 10 * s); c.fill(); c.globalAlpha = 1;
  }
  for (let i = 0; i < 3; i++) {
    const p = .12 + i * .13, base = h * (.5 + i * .1) - (cam.y - 700) * p * z * .5, s = (1 + (map === 3 ? .8 : 0)) / z; c.fillStyle = K.far[i]; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w + 12; x += 12) { const u = x * s * .8 + cam.x * p + i * 900; let y = wav(u, 1 - i * .12, i) * (.65 + map % 2 * .2); if (map === 3) y = Math.round(y / 34) * 34 * .8 + y * .2; if (map === 1) y = -Math.abs(y) * 1.1 + 24; c.lineTo(x, base + y * .75); }
    c.lineTo(w, h); c.fill();
    if (i === 1) { // Wahrzeichen der Karte
      const n = 5; for (let j = -1; j < n; j++) { const gap = 260 * z + 40, x = ((j * gap - cam.x * p / s * 1.2) % (gap * n) + gap * n) % (gap * n) - 50, u = x * s * .8 + cam.x * p + 900; let y = base + wav(u, .88, 1) * (.65 + map % 2 * .2) * .75 + 6;
        if (map === 3 || map === 1) y = base + 20; c.fillStyle = K.far[2]; c.strokeStyle = K.far[2];
        if (map === 0) { c.fillRect(x - 2, y - 34, 4, 36); disc(c, x, y - 42, 15 + j % 2 * 3, K.far[2]); disc(c, x + 10, y - 32, 10, K.far[2]); }
        if (map === 1) { c.beginPath(); c.moveTo(x - 26, y + 10); c.lineTo(x - 4, y - 74 - j * 6); c.lineTo(x + 8, y - 48); c.lineTo(x + 30, y + 10); c.fill(); c.fillStyle = K.far[0]; c.beginPath(); c.moveTo(x - 4, y - 74 - j * 6); c.lineTo(x + 8, y - 48); c.lineTo(x - 2, y - 38); c.lineTo(x - 12, y - 46); c.fill(); }
        if (map === 2 && j % 2 === 0) { c.lineWidth = 3; c.beginPath(); c.arc(x, y - 58, 40, 0, TAU); c.stroke(); c.beginPath(); for (let q = 0; q < 8; q++) { const b = q * TAU / 8 + t * .12; c.moveTo(x, y - 58); c.lineTo(x + Math.cos(b) * 40, y - 58 + Math.sin(b) * 40); } c.moveTo(x, y - 58); c.lineTo(x - 18, y + 4); c.moveTo(x, y - 58); c.lineTo(x + 18, y + 4); c.stroke(); for (let q = 0; q < 8; q++) { const b = q * TAU / 8 + t * .12; disc(c, x + Math.cos(b) * 40, y - 58 + Math.sin(b) * 40, 5, q % 2 ? '#ffd166' : '#ff6f91'); } }
        else if (map === 2) { c.beginPath(); c.moveTo(x - 30, y - 20); c.lineTo(x, y - 48); c.lineTo(x + 30, y - 20); c.lineTo(x + 24, y + 8); c.lineTo(x - 24, y + 8); c.fill(); c.fillStyle = '#ffd166'; c.fillRect(x - 5, y - 14, 10, 16); }
        if (map === 3) { c.beginPath(); c.moveTo(x - 22, y + 20); c.lineTo(x - 13, y - 50 - j * 9); c.lineTo(x + 17, y - 50 - j * 9); c.lineTo(x + 24, y + 20); c.fill(); }
      }
    }
  }
}
// in Weltkoordinaten
function drawGround(c, S, map, x0, x1, bottom) {
  const K = SKIN[map], st = 3, a = Math.max(0, Math.floor(x0 / st) * st), b = Math.min(S.W, x1 + st), T = S.top, B = S.base;
  if (b <= a) return; const line = f => { for (let x = a; x <= b; x += st) c.lineTo(x, f(x)); c.lineTo(b, f(Math.floor(b))); };
  const g = c.createLinearGradient(0, 450, 0, 990); g.addColorStop(0, K.g); g.addColorStop(1, K.deep);
  c.save(); c.beginPath(); c.moveTo(a, bottom); line(x => T[x]); c.lineTo(b, bottom); c.closePath(); c.fillStyle = g; c.fill(); c.clip();
  for (let i = 0; i < 3; i++) { const o = 46 + i * 84, h = 20 + i * 8; c.fillStyle = K.st[i % 2]; c.globalAlpha = .75; c.beginPath(); line(x => B[x] + o + Math.sin(x * .02 + i) * 9); for (let x = Math.floor(b); x >= a; x -= st) c.lineTo(x, B[x] + o + h + Math.sin(x * .02 + i) * 9 + Math.sin(x * .05) * 5); c.fill(); }
  c.fillStyle = K.st[0]; for (let i = Math.floor(a / 74); i < b / 74; i++) { const x = i * 74 + (i * 37 % 31), y = (B[Math.min(S.W, x)] || 700) + 96 + (i * 53 % 130); c.beginPath(); c.ellipse(x, y, 9 + i % 4 * 2, 6, .4, 0, TAU); c.fill(); }
  c.globalAlpha = 1; c.fillStyle = '#0003'; c.fillRect(a, 985, b - a, bottom - 985); c.restore();
  c.lineJoin = 'round'; c.beginPath(); line(x => T[x] + 3); c.lineWidth = 9; c.strokeStyle = K.edge; c.stroke();
  c.beginPath(); line(x => T[x] + 9); c.lineWidth = 4; c.strokeStyle = '#0002'; c.stroke();
}

// Waffensymbole, 32x32
const I = (s, x = '') => `<svg viewBox="0 0 32 32" aria-hidden="true" ${x}>${s}</svg>`, ball = (x, y, r, f = '#2b2333') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .28}" fill="#fff9"/>`;
const ICON = [
  I(ball(16, 17, 10)), I(ball(8, 21, 6) + ball(16, 11, 6) + ball(24, 21, 6)),
  I('<path d="M3 26Q7 6 13 24Q17 10 21 24Q24 16 26 20" fill="none" stroke="#1f8f86" stroke-width="2.5" stroke-dasharray="3 2.5"/>' + ball(26, 13, 5.5)),
  I('<path d="M16 4v6M5 9l5 4M27 9l-5 4" stroke="#ef5fb8" stroke-width="3" stroke-linecap="round"/>' + ball(16, 15, 5) + ball(6, 24, 4, '#2f86ff') + ball(16, 27, 4, '#e8384a') + ball(26, 24, 4, '#1c9a5b')),
  I('<rect x="5" y="7" width="22" height="18" rx="6" fill="#b5652c"/><path d="M10 7v18M22 7v18" stroke="#5e2f14" stroke-width="3"/><path d="M14 16h5" stroke="#ffd58a" stroke-width="3"/>'),
  I('<path d="M4 20Q4 9 15 9Q25 10 29 20Q18 27 4 20Z" fill="#4c3b57"/><circle cx="22" cy="15" r="1.8" fill="#fff"/><circle cx="29" cy="20" r="2.4" fill="#ff7d92"/><path d="M12 23l-2 5M18 23l1 5" stroke="#ff9fae" stroke-width="3.4" stroke-linecap="round"/>'),
  I('<path d="M16 3Q27 13 25 21Q23 29 16 29Q8 29 7 21Q7 15 12 11Q13 15 15 15Q18 10 16 3Z" fill="#ff5b2e"/><path d="M16 15Q22 21 20 25Q18 28 15 28Q11 26 12 22Q15 21 16 15Z" fill="#ffd23f"/>'),
  I('<path d="M4 23L21 6Q27 4 28 4Q28 6 26 11L9 28Z" fill="#e8384a"/><circle cx="20" cy="12" r="3.2" fill="#fff"/><circle cx="20.6" cy="11.6" r="1.5" fill="#241a33"/><path d="M4 23l-1 6 6-1" fill="#ffb02e"/>'),
  I('<path d="M3 27L29 5" stroke="#ff5fb0" stroke-width="7" stroke-linecap="round"/><path d="M3 27L29 5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'),
  I('<path d="M27 3L16 15M18 2L8 13M30 13L21 23" stroke="#f0a21c" stroke-width="3" stroke-linecap="round"/>' + ball(13, 18, 5, '#e2631e') + ball(6, 15, 3.6, '#e2631e') + ball(18, 26, 4, '#e2631e')),
  I(ball(15, 19, 12) + '<path d="M22 9l4-5" stroke="#8a4b22" stroke-width="3" stroke-linecap="round"/><circle cx="27" cy="4" r="3" fill="#ffb02e"/><path d="M10 21h10" stroke="#ff5b4d" stroke-width="3" stroke-linecap="round"/>'),
  I('<path d="M2 28Q7 9 16 8Q26 9 30 28Z" fill="#8a4b22"/><path d="M8 17Q12 9 16 8Q22 9 25 17Q16 13 8 17Z" fill="#3fae62"/><circle cx="12" cy="23" r="2" fill="#c98a56"/><circle cx="21" cy="21" r="1.6" fill="#c98a56"/>'),
  I('<ellipse cx="16" cy="16" rx="9" ry="13" fill="#7b46e0"/><ellipse cx="16" cy="16" rx="5.4" ry="9" fill="#c9a8ff"/><ellipse cx="16" cy="16" rx="2.2" ry="5" fill="#fff"/>'),
  I('<path d="M21 4a7 7 0 0 0-7 9L4 23l5 5 10-10a7 7 0 0 0 9-7l-5 3-4-1-1-4Z" fill="#1c9a5b"/>')
];
