// ---------- Zeichnen ----------
const COL = [['#ff5b4d', '#c4313a', '#ff9c86'], ['#2f86ff', '#1b52bd', '#86bdff'], ['#ffc42b', '#d78a10', '#ffe58c'], ['#2fbd77', '#178050', '#8ae6b0'], ['#ef5fb8', '#ab3385', '#ffacdc'], ['#31c9d6', '#168594', '#9cf0f2']];
const KINDS = ['Frosch', 'Pinguin', 'Eule', 'Nashorn', 'Schnecke', 'Igel'];
const SKIN = [
  { sky: ['#ff9576', '#ffd796'], sun: '#fff3c9', far: ['#f7866f', '#d2586c', '#8f3b63'], g: '#1f6a61', deep: '#0f3b40', edge: '#a4e88f', st: ['#2d8172', '#174f50'], air: '#fff0d0' },
  { sky: ['#4fc0d9', '#dcf8ee'], sun: '#ffffff', far: ['#9adbe4', '#66b4d1', '#3a80ad'], g: '#d8eff7', deep: '#6da3c6', edge: '#ffffff', st: ['#bcdff0', '#94c4de'], air: '#ffffff' },
  { sky: ['#1a1246', '#74338a'], sun: '#ffe9a8', far: ['#54297d', '#3d1f66', '#2a154e'], g: '#c93f6d', deep: '#5e1c50', edge: '#ffd166', st: ['#e2696f', '#962c62'], air: '#ffe3a1', night: 1 },
  { sky: ['#2fa9bd', '#ffe6b5'], sun: '#fff8dc', far: ['#f0b07a', '#d8804f', '#ae5639'], g: '#93402d', deep: '#4d1c1f', edge: '#ffb65c', st: ['#b25a37', '#702c27'], air: '#fff1d2' },
  { sky: ['#153a63', '#74c9ac'], sun: '#f6ffdc', far: ['#3b8f90', '#276a7b', '#1b475f'], g: '#54428a', deep: '#211a42', edge: '#7df0bd', st: ['#6f5bab', '#3a2d68'], air: '#d9fff1', night: 1 },
  { sky: ['#3d1233', '#f56f3c'], sun: '#ffe390', far: ['#ab4040', '#752838', '#46192d'], g: '#514350', deep: '#1c141f', edge: '#ff9447', st: ['#6d5862', '#362a37'], air: '#ffbf98' }
];
const hash = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };
function mix(a, b, k) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join()})`; }
const TAU = Math.PI * 2;
function disc(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function rr(c, x, y, w, h, r, f) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }

// Ursprung = Bodenkontakt, Blick nach rechts, wird bei Bedarf gespiegelt
function drawTank(c, kind, col, deg, o = {}) {
  const [m, d, l] = o.dead ? ['#6b6166', '#443d44', '#8a7f83'] : col, flip = Math.cos(deg * Math.PI / 180) < -0.01 ? -1 : 1, a = deg * Math.PI / 180, look = o.t || 0;
  const grad = (y0, y1, a, b, q) => { const k = c.createLinearGradient(0, y0, 0, y1); k.addColorStop(0, a); k.addColorStop(.45, b); k.addColorStop(1, q); return k; }, u = o.u || [0, 0, 0, 0, 0];
  c.save(); c.rotate(o.tilt || 0);
  c.fillStyle = '#0003'; c.beginPath(); c.ellipse(0, 2, 32, 5, 0, 0, TAU); c.fill();
  // Rohr
  c.save(); c.translate(0, -21); c.rotate(-a - (o.tilt || 0)); const k = o.kick || 0;
  const B = 4.5 + u[2] * .35; rr(c, 5 - k, -B - 1.2, 27, B * 2 + 2.4, 4, '#2b1c30'); rr(c, 6 - k, -B, 24, B * 2, 3, grad(-B, B, l, m, d)); rr(c, 23 - k, -B - 2.8, 9, B * 2 + 5.6, 3.5, '#2b1c30'); rr(c, 24 - k, -B - 1.7, 7, B * 2 + 3.4, 3, grad(-B, B, l, m, d)); if (u[2] >= 3) for (const x of [11, 16]) rr(c, x - k, -B - .4, 2.4, B * 2 + .8, 1, '#ffe08a'); c.restore();
  c.scale(flip, 1);
  // Tierkopf hinten
  if (kind === 4) { disc(c, -11, -30, 13, d); disc(c, -11, -30, 10, l); disc(c, -10, -29, 7, d); disc(c, -9, -28, 4, l); }
  if (kind === 5) { c.fillStyle = d; for (let i = 0; i < 7; i++) { const t = Math.PI * (.98 + i * .1); c.beginPath(); c.moveTo(Math.cos(t - .16) * 12, -22 + Math.sin(t - .16) * 12); c.lineTo(Math.cos(t) * 23, -22 + Math.sin(t) * 23); c.lineTo(Math.cos(t + .16) * 12, -22 + Math.sin(t + .16) * 12); c.fill(); } }
  // Kuppel
  c.beginPath(); c.arc(0, -21, 14, Math.PI, 0); c.lineTo(16, -13); c.lineTo(-16, -13); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 2.6; c.strokeStyle = '#2b1c30'; c.stroke(); c.fillStyle = grad(-35, -12, l, m, d); c.fill();
  c.fillStyle = l; c.beginPath(); c.ellipse(-5, -29, 5, 2.4, -.5, 0, TAU); c.fill();
  // Augen und Merkmale
  const eye = (x, y, r) => { if (o.dead) { c.strokeStyle = '#2b2430'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - 2.6, y - 2.6); c.lineTo(x + 2.6, y + 2.6); c.moveTo(x + 2.6, y - 2.6); c.lineTo(x - 2.6, y + 2.6); c.stroke(); return; } disc(c, x, y, r, '#fff'); if ((look + (o.i || 0)) % 4 < .12) { rr(c, x - r, y - 1, r * 2, 2, 1, d); disc(c, x, y, r - .4, m); rr(c, x - r + .6, y - .8, r * 2 - 1.2, 1.6, 1, '#2b1c30'); } else disc(c, x + r * .3, y - Math.sin(a) * r * .3, r * .5, '#241a33'); };
  if (kind === 0) { disc(c, -4, -34, 6.4, m); disc(c, 8, -34, 6.4, m); eye(-4, -35, 4.4); eye(8, -35, 4.4); c.strokeStyle = d; c.lineWidth = 1.8; c.beginPath(); c.arc(4, -24, 6, .2, 2.4); c.stroke(); }
  else if (kind === 1) { c.fillStyle = '#f6fbff'; c.beginPath(); c.ellipse(4, -23, 10.5, 9, 0, 0, TAU); c.fill(); c.fillStyle = m; c.beginPath(); c.moveTo(-6, -33); c.quadraticCurveTo(3, -24, 14, -31); c.lineTo(6, -36); c.fill(); eye(0, -25, 3.6); eye(9, -25, 3.6); c.fillStyle = '#ff9d2e'; c.beginPath(); c.moveTo(1, -21.5); c.quadraticCurveTo(5, -24, 9, -21.5); c.lineTo(5, -16.5); c.fill(); }
  else if (kind === 2) { disc(c, -4, -26, 6.6, l); disc(c, 8, -26, 6.6, l); eye(-4, -26, 4.8); eye(8, -26, 4.8); c.fillStyle = '#ff9d2e'; c.beginPath(); c.moveTo(0, -23); c.lineTo(5, -23); c.lineTo(2.6, -17); c.fill(); c.strokeStyle = d; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, -33); c.lineTo(0, -31.5); c.moveTo(4, -31.5); c.lineTo(14, -33); c.stroke(); }
  else if (kind === 3) { eye(2, -27, 3.8); c.fillStyle = '#fff4dc'; c.beginPath(); c.moveTo(7, -30); c.quadraticCurveTo(14, -33, 15, -44); c.quadraticCurveTo(20, -32, 14, -24); c.fill(); disc(c, -8, -33, 3.6, d); }
  else if (kind === 4) { for (const x of [5, 12]) { c.strokeStyle = m; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 1, -28); c.lineTo(x + 1, -37); c.stroke(); eye(x + 1, -39, 3.8); } }
  else { eye(1, -26, 4.2); eye(10, -25, 3.6); disc(c, 15, -20, 2.4, '#2b1c30'); }
  if (o.hat) drawHat(c, o.hat, kind, look);
  // Wanne und Ketten
  c.fillStyle = d; c.beginPath(); c.moveTo(-22, -15); c.lineTo(21, -15); c.lineTo(25, -7); c.lineTo(-25, -7); c.fill();
  c.fillStyle = m; c.beginPath(); c.moveTo(-21, -16); c.lineTo(20, -16); c.lineTo(23, -11); c.lineTo(-23, -11); c.fill();
  c.lineWidth = 2; c.strokeStyle = '#2b1c30'; c.beginPath(); c.moveTo(-26, -8); c.lineTo(-22, -16.5); c.lineTo(21, -16.5); c.lineTo(26, -8); c.stroke(); rr(c, -20, -15.4, 39, 1.8, 1, l);
  if (u[0] >= 2) { c.fillStyle = '#d9e2e6'; for (const x of u[0] >= 4 ? [-19, -6, 7] : [-6]) { rr(c, x, -14.5, 12, 7, 2, '#8d9aa6'); rr(c, x + 1, -13.8, 10, 3, 1.5, '#d9e2e6'); } }
  rr(c, -27, -10.5, 54, 13, 6.5, '#17121d'); rr(c, -26, -10, 52, 12, 6, '#3a3044'); { const q = (o.roll || 0) % 6; c.fillStyle = '#17121d'; for (let x = -21 + (q + 6) % 6; x < 22; x += 6) { c.fillRect(x, -10, 2, 2); c.fillRect(x, .6, 2, 2); } } if (u[1] >= 3) { rr(c, -31, -17, 8, 4, 2, '#8d9aa6'); disc(c, -31, -15, 2, '#2b1c30'); } for (const x of [-19, -9.5, 0, 9.5, 19]) { disc(c, x, -4, 3.9, '#6d6076'); disc(c, x - .6, -4.8, 1.7, '#b9adbd'); }
  if (o.ice) { c.globalAlpha = .62; c.fillStyle = '#c6f4ff'; c.beginPath(); c.moveTo(-31, 3); c.lineTo(-27, -17); c.lineTo(-15, -13); c.lineTo(-6, -22); c.lineTo(6, -14); c.lineTo(17, -21); c.lineTo(28, -12); c.lineTo(31, 3); c.fill(); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-24, -10); c.lineTo(-19, -3); c.moveTo(8, -9); c.lineTo(13, -2); c.stroke(); }
  c.restore();
}

function drawHat(c, h, kind, t) {
  c.save(); c.translate([2, -2, 0, -3, -1, 0][kind], [-39, -33, -34, -34, -34, -33][kind]); c.rotate(-.1);
  const O = '#2b1c30';
  if (h === 1) { rr(c, -11, -5, 22, 7, 3.5, O); c.fillStyle = '#e8384a'; c.beginPath(); c.arc(0, -4, 9, Math.PI, 0); c.fill(); rr(c, -10, -5, 20, 5, 2.5, '#fff'); disc(c, 0, -14, 3.6, '#fff'); c.fillStyle = '#fff8'; c.fillRect(-5, -11, 2, 6); }
  if (h === 2) { c.fillStyle = '#f7a81b'; c.beginPath(); c.arc(0, -2, 10.5, Math.PI, 0); c.fill(); rr(c, -13, -3, 28, 4, 2, '#d9820c'); rr(c, -2, -13, 4, 11, 2, '#ffd98a'); }
  if (h === 3) { c.fillStyle = '#2f86ff'; c.beginPath(); c.arc(0, -1, 9, Math.PI, 0); c.fill(); c.fillStyle = '#ffd13f'; c.beginPath(); c.moveTo(0, -1); c.arc(0, -1, 9, -2, -1.1); c.fill(); rr(c, -1, -15, 2, 6, 1, O); const w = Math.cos(t * 14) * 12; c.fillStyle = '#e8384a'; c.beginPath(); c.ellipse(w / 2, -15, Math.abs(w / 2) + 1, 2, 0, 0, TAU); c.fill(); c.fillStyle = '#35b86b'; c.beginPath(); c.ellipse(-w / 2, -15, Math.abs(w / 2) + 1, 2, 0, 0, TAU); c.fill(); }
  if (h === 4) { rr(c, -13, -3, 26, 4, 2, O); rr(c, -8, -18, 16, 17, 2, '#3a2d4a'); rr(c, -8, -7, 16, 4, 0, '#e8384a'); rr(c, -6, -17, 2.5, 9, 1, '#7a6791'); }
  if (h === 5) { c.fillStyle = '#ffc42b'; c.strokeStyle = '#a86408'; c.lineWidth = 1.4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-12, -12); c.lineTo(-5, -6); c.lineTo(0, -15); c.lineTo(5, -6); c.lineTo(12, -12); c.lineTo(10, 0); c.closePath(); c.fill(); c.stroke(); disc(c, 0, -4, 2, '#e8384a'); disc(c, -6, -3, 1.5, '#2f86ff'); disc(c, 6, -3, 1.5, '#2f86ff'); }
  c.restore();
}

// Grüße für zwischendurch: Lachen, Staunen, Wut, Weinen, Lässig, Herz
const MOODS = ['Lachen', 'Staunen', 'Wut', 'Weinen', 'Lässig', 'Herz'];
function drawMood(c, i) { // Radius 16 um den Ursprung
  const O = '#2b1c30', f = ['#ffd13f', '#ffd13f', '#ff6a4d', '#7cc4ff', '#ffd13f', '#ffb3cd'][i], q = c.createRadialGradient(-5, -7, 2, 0, 0, 17); q.addColorStop(0, '#fff6cf'); q.addColorStop(.35, f); q.addColorStop(1, f);
  disc(c, 0, 0, 16, O); disc(c, 0, 0, 14.3, q); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = O; c.fillStyle = O; c.lineWidth = 2.4;
  const arc = (x, y, r, a, b) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  if (i === 0) { arc(-5.5, -2, 3, Math.PI, 0); arc(5.5, -2, 3, Math.PI, 0); c.beginPath(); c.arc(0, 2.5, 7.5, 0, Math.PI); c.closePath(); c.fill(); c.save(); c.clip(); disc(c, 0, 11, 5, '#ff6f7d'); c.restore(); }
  if (i === 1) { disc(c, -5.5, -3.5, 3.6, '#fff'); disc(c, 5.5, -3.5, 3.6, '#fff'); disc(c, -5.5, -3.5, 1.8, O); disc(c, 5.5, -3.5, 1.8, O); c.beginPath(); c.ellipse(0, 7, 3.4, 4.4, 0, 0, TAU); c.fill(); }
  if (i === 2) { c.beginPath(); c.moveTo(-10, -7); c.lineTo(-3, -3.5); c.moveTo(10, -7); c.lineTo(3, -3.5); c.stroke(); disc(c, -5.5, -.5, 2, O); disc(c, 5.5, -.5, 2, O); arc(0, 11, 5.5, Math.PI * 1.15, Math.PI * 1.85); }
  if (i === 3) { arc(-5.5, -4, 3, .2, Math.PI - .2); arc(5.5, -4, 3, .2, Math.PI - .2); arc(0, 11, 5, Math.PI * 1.15, Math.PI * 1.85); for (const x of [-7, 7]) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 4, 6, x, 7.500); c.quadraticCurveTo(x - 4, 6, x, 0); c.fill(); } }
  if (i === 4) { rr(c, -11.5, -7, 10, 7, 3, O); rr(c, 1.5, -7, 10, 7, 3, O); c.fillRect(-3, -6, 6, 2.2); c.fillStyle = '#fff9'; c.fillRect(-9.5, -5.5, 3, 2); c.fillRect(3.5, -5.5, 3, 2); arc(1, 3, 6, .25, Math.PI - .9); }
  if (i === 5) { c.fillStyle = '#e8384a'; c.beginPath(); c.moveTo(0, 9.5); c.bezierCurveTo(-16, -1, -8, -12, 0, -4); c.bezierCurveTo(8, -12, 16, -1, 0, 9.5); c.fill(); c.fillStyle = '#fff9'; c.beginPath(); c.ellipse(-4.5, -3.5, 2.4, 1.6, -.6, 0, TAU); c.fill(); }
}

function drawMine(c, t, on) { rr(c, -12, -6, 24, 7, 3, '#2b1c30'); c.fillStyle = '#5d4a78'; c.beginPath(); c.arc(0, -5, 8, Math.PI, 0); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.3; for (const x of [-3.5, 3.5]) { c.beginPath(); c.arc(x, -7.5, 1.8, .2, 2.9); c.stroke(); } disc(c, 0, -14, 2.4, on || Math.sin(t * 5) > .4 ? '#ff4a4a' : '#7a2a35'); }

// Bewuchs der Karten, verschwindet, wo der Boden aufgerissen wurde
function drawProp(c, map, i, t) {
  const v = hash(i + 3), s = .8 + v * .5; c.scale(v > .5 ? s : -s, s); const O = '#0002';
  if (map === 0) { if (v < .6) { rr(c, -3.5, -30, 7, 32, 2, '#7a3f35'); for (const [x, y, q, f] of [[0, -44, 19, '#c4406a'], [-11, -35, 12, '#ab3260'], [10, -34, 13, '#c4406a'], [-5, -50, 10, '#ea7391']]) disc(c, x, y, q, f); } else for (const x of [-7, 0, 8]) { c.fillStyle = '#3f9a67'; c.fillRect(x - 1, -14 - x % 3, 2, 14); disc(c, x, -16 - x % 3, 4, '#ffd9e4'); disc(c, x, -16 - x % 3, 1.7, '#ffb52e'); } }
  if (map === 1) { if (v < .7) { rr(c, -3, -10, 6, 12, 1, '#6a4a45'); for (let k = 0; k < 3; k++) { c.fillStyle = '#2d7d86'; c.beginPath(); c.moveTo(-19 + k * 4, -8 - k * 14); c.lineTo(0, -32 - k * 14); c.lineTo(19 - k * 4, -8 - k * 14); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-8 + k, -22 - k * 14); c.lineTo(0, -32 - k * 14); c.lineTo(8 - k, -22 - k * 14); c.lineTo(3, -19 - k * 14); c.lineTo(-2, -22 - k * 14); c.fill(); } } else for (const [x, h] of [[-8, 20], [1, 32], [9, 16]]) { c.fillStyle = '#6fd3ee'; c.beginPath(); c.moveTo(x - 6, 2); c.lineTo(x - 3, -h); c.lineTo(x + 5, 2); c.fill(); c.fillStyle = '#d6f8ff'; c.beginPath(); c.moveTo(x - 6, 2); c.lineTo(x - 3, -h); c.lineTo(x - 2, 2); c.fill(); } }
  if (map === 2) { rr(c, -2, -46, 4, 48, 1, '#3b1c4d'); if (v < .6) { const f = ['#ffd166', '#6ee7d8', '#ff8fb0'][i % 3 < 0 ? 0 : i % 3]; c.globalAlpha = .25; disc(c, 0, -52, 21 + Math.sin(t * 2 + i) * 2, f); c.globalAlpha = 1; rr(c, -8, -61, 16, 18, 7, f); rr(c, -5, -63, 10, 3, 1, '#3b1c4d'); rr(c, -5, -45, 10, 3, 1, '#3b1c4d'); } else { c.fillStyle = '#ffd166'; c.beginPath(); c.moveTo(1, -46); c.quadraticCurveTo(14, -48 + Math.sin(t * 4 + i) * 4, 25, -39); c.lineTo(1, -32); c.fill(); } }
  if (map === 3) { if (v < .65) { c.strokeStyle = '#3b8a55'; c.lineWidth = 10; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -44); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(0, -15); c.lineTo(-13, -17); c.lineTo(-13, -30); c.moveTo(0, -23); c.lineTo(12, -24); c.lineTo(12, -37); c.stroke(); c.strokeStyle = '#74c37d'; c.lineWidth = 2; c.beginPath(); c.moveTo(-2, -4); c.lineTo(-2, -42); c.stroke(); disc(c, 0, -49, 3.6, '#ff7fa0'); } else { c.fillStyle = '#c26a45'; c.beginPath(); c.moveTo(-18, 3); c.lineTo(-13, -14); c.lineTo(2, -20); c.lineTo(17, -8); c.lineTo(20, 3); c.fill(); c.fillStyle = '#e59a69'; c.beginPath(); c.moveTo(-13, -14); c.lineTo(2, -20); c.lineTo(5, -11); c.lineTo(-7, -7); c.fill(); } }
  if (map === 4) { const f = v < .5 ? ['#ff7fb2', '#ffc4dc'] : ['#53d6e8', '#c8fbff']; for (const [x, h, q] of v < .7 ? [[0, 34, 19], [14, 15, 9]] : [[-6, 16, 10], [7, 23, 12]]) { c.globalAlpha = .2; disc(c, x, -h, q * 1.6, f[0]); c.globalAlpha = 1; rr(c, x - 3.4, -h, 6.8, h + 3, 3, '#f1e8da'); c.fillStyle = f[0]; c.beginPath(); c.ellipse(x, -h, q, q * .8, 0, Math.PI, 0); c.fill(); disc(c, x - q * .4, -h - q * .32, q * .16, f[1]); disc(c, x + q * .25, -h - q * .48, q * .2, f[1]); } }
  if (map === 5) { c.fillStyle = '#2b2230'; c.beginPath(); c.moveTo(-18, 4); c.lineTo(-11, -22); c.lineTo(-5, -12); c.lineTo(3, -40 * s); c.lineTo(12, -10); c.lineTo(19, 4); c.fill(); c.strokeStyle = Math.sin(t * 2 + i) > 0 ? '#ff7a2e' : '#ff9d45'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, -26); c.lineTo(-1, -16); c.lineTo(5, -9); c.lineTo(2, 1); c.stroke(); }
}

function drawAir(c, w, h, map, cam, t) { // Schnee, Blüten, Funken
  for (let i = 0; i < 24; i++) {
    const a = hash(i), b = hash(i + 50), up = map === 4 || map === 5 || map === 2, sp = 12 + a * 26, y0 = (b * h * 1.2 + t * sp) % (h * 1.1), y = up ? h - y0 : y0, x = (((a * w * 1.6 + Math.sin(t * .6 + i) * 22 + t * (map === 3 ? 40 : 7) - cam.x * (.2 + b * .3)) % (w + 30)) + w + 30) % (w + 30) - 15;
    c.globalAlpha = .35 + a * .5; if (map === 0) { c.fillStyle = '#ffe1ea'; c.beginPath(); c.ellipse(x, y, 4, 2.2, t + i, 0, TAU); c.fill(); } else if (map === 3) disc(c, x, y, 1.2 + a, '#fff0cf'); else { c.globalAlpha *= .3 + .7 * Math.abs(Math.sin(t * 1.4 + i)) || 1; if (map === 1) c.globalAlpha = .5 + a * .5; disc(c, x, y, 1.2 + b * 2, ['', '#fff', '#ffe08a', '', '#a8ffdc', '#ffa14d'][map]); }
  }
  c.globalAlpha = 1;
}

// rare: 0 = Holzkiste, 1 = blaue Stahlkiste, 2 = goldene Kiste mit Strahlenzeichen
function drawCrate(c, t, kind, rare = 0) {
  const [O, A, B] = [['#8a4b22', '#d98b45', '#8a4b22'], ['#173f7a', '#4b9bff', '#2a66b8'], ['#8a5200', '#ffc42b', '#d98e0c']][rare];
  if (rare) c.scale(1.18, 1.18); rr(c, -13, -24, 26, 24, 4, O); rr(c, -11, -22, 22, 20, 3, A); c.fillStyle = B; if (!rare) c.fillRect(-11, -13.5, 22, 3);
  else { c.fillRect(-11, -22, 3.5, 20); c.fillRect(7.5, -22, 3.5, 20); c.fillStyle = '#ffffff66'; c.fillRect(-11, -22, 22, 2); }
  if (rare === 2) { disc(c, 0, -12, 8.4, '#2b1c30'); c.save(); c.translate(0, -12); drawTrefoil(c, 7, '#ffd13f'); c.restore(); return; }
  if (kind < 0) { rr(c, -7, -19, 14, 14, 3, '#fff'); c.fillStyle = '#e8384a'; c.fillRect(-1.8, -17, 3.6, 10); c.fillRect(-5, -13.8, 10, 3.6); }
  else { c.fillStyle = rare ? '#fff' : '#ffe27a'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.4 : 8, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * r, -12 + Math.sin(a) * r); } c.fill(); }
}
function drawRays(c, t, rare, calm) { // Schein hinter seltenen Kisten
  const f = rare > 1 ? '#ffd13f' : '#6fb4ff', q = c.createRadialGradient(0, -14, 4, 0, -14, 62); q.addColorStop(0, f + 'c0'); q.addColorStop(1, f + '00'); disc(c, 0, -14, 62, q);
  c.save(); c.translate(0, -14); c.rotate(calm ? 0 : t * .5); c.fillStyle = f + '66'; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, -52); c.lineTo(7, -52); c.fill(); } c.restore();
}
function drawTrefoil(c, r, f) { // Strahlenzeichen um den Ursprung
  c.fillStyle = f; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + Math.PI / 3 + i * TAU / 3; c.beginPath(); c.arc(0, 0, r, a - Math.PI / 6, a + Math.PI / 6); c.arc(0, 0, r * .32, a + Math.PI / 6, a - Math.PI / 6, true); c.closePath(); c.fill(); } disc(c, 0, 0, r * .2, f);
}
function drawBomb(c, nuke) { // Spitze zeigt nach rechts
  const O = '#2b1c30', f = nuke ? '#ffc42b' : '#6b7d8c'; c.fillStyle = O; c.beginPath(); c.moveTo(-7, 0); c.lineTo(-15, -7.5); c.lineTo(-11, 0); c.lineTo(-15, 7.5); c.closePath(); c.fill(); c.lineWidth = 3; c.strokeStyle = O; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = f; c.beginPath(); c.ellipse(0, 0, 10.5, 6, 0, 0, TAU); c.stroke(); c.fill(); if (nuke) { disc(c, 0, 0, 4.6, O); drawTrefoil(c, 4, f); } else { c.fillStyle = '#e8384a'; c.fillRect(2.5, -5.6, 2.6, 11.2); } c.fillStyle = '#fff9'; c.beginPath(); c.ellipse(-2, -3.6, 5, 1.1, 0, 0, TAU); c.fill();
}
function drawPlane(c, t) { // fliegt nach rechts
  const O = '#2b1c30'; c.scale(1.5, 1.5); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = O;
  const shape = (f, p) => { c.beginPath(); p(); c.closePath(); c.stroke(); c.fillStyle = f; c.fill(); };
  shape('#c9462f', () => { c.moveTo(-40, -4); c.lineTo(-52, -22); c.lineTo(-40, -22); c.lineTo(-26, -6); });
  shape('#f0503f', () => { c.moveTo(-46, -3); c.quadraticCurveTo(-10, -18, 28, -11); c.quadraticCurveTo(42, -6, 40, 2); c.quadraticCurveTo(20, 13, -12, 8); });
  shape('#8ee6f5', () => { c.moveTo(6, -13); c.quadraticCurveTo(14, -24, 26, -11); });
  shape('#ffc42b', () => { c.moveTo(-10, 2); c.lineTo(16, 2); c.lineTo(2, 15); c.lineTo(-20, 15); });
  c.fillStyle = '#fff'; c.fillRect(-32, -7, 5, 11); disc(c, 41, -2, 4, O); c.globalAlpha *= .6; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(45, -2, 2.4, 17 * Math.abs(Math.sin(t * 31)) + 4, 0, 0, TAU); c.fill();
}
let shroomCv = null;
function drawShroom(c, x, y, t, l) { // Atompilz: eigene Ebene, damit er als Ganzes verblasst
  const W = 620, H = 620, Q = 1.5; if (!shroomCv) { shroomCv = document.createElement('canvas'); shroomCv.width = W * Q; shroomCv.height = H * Q; }
  const k = shroomCv.getContext('2d'), u = Math.min(1, t / 1.5), up = 1 - (1 - u) * (1 - u) * (1 - u), cool = Math.min(1, Math.max(0, (t - .9) / 2)), cy = -60 - 255 * up - t * 6, cr = 62 + 92 * up + t * 4;
  k.setTransform(Q, 0, 0, Q, 0, 0); k.clearRect(0, 0, W, H); k.translate(W / 2, H - 60);
  const tone = (a, b) => mix(a, b, cool), dark = tone('#a5382a', '#4a3645'), mid = tone('#ff7a2e', '#8d6a68'), lite = tone('#ffd45e', '#d9b59a'), hot = tone('#fff6cf', '#ffb35c');
  const cap = []; for (let i = 0; i < 11; i++) { const a = Math.PI + i / 10 * Math.PI, w = Math.sin(t * 1.7 + i * 2) * 4; cap.push([Math.cos(a) * cr * .82, cy + Math.sin(a) * cr * .5 + w, cr * (.32 + hash(i + 4) * .1)]); } for (let i = 0; i < 5; i++) cap.push([(i - 2) * cr * .36, cy - cr * .12, cr * .42]);
  const skirt = []; for (let i = 0; i < 9; i++) skirt.push([(i - 4) / 4 * cr * .92, cy + cr * .2 + Math.sin(i * 2.4 + t * 2) * 4, cr * .2]);
  const stem = [], n = 12; for (let i = 0; i <= n; i++) { const q = i / n, yy = q * (cy + cr * .1); stem.push([Math.sin(q * 7 - t * 2.2) * 6, yy, 30 + 34 * (1 - q) * (1 - q) + 16 * q * q + hash(i) * 7]); }
  const foot = []; for (let i = 0; i < 15; i++) { const d = (i - 7) / 7, q = 1 - Math.abs(d); foot.push([d * (60 + 125 * up), 10 - q * 16 - hash(i + 9) * 9 + Math.sin(t * 2 + i) * 2, 15 + 24 * q + hash(i) * 9]); }
  const layer = (L, f, g, dx, dy, sc) => { k.fillStyle = f; for (const [a, b, r] of L) { k.beginPath(); k.arc(a + dx, b + dy, Math.max(1, r * sc + g), 0, TAU); k.fill(); } };
  const band = (L, f, dx, sc) => { k.fillStyle = f; k.beginPath(); L.forEach(([a, b, r], i) => k.lineTo(a + dx - r * sc, b)); for (let i = L.length - 1; i >= 0; i--) k.lineTo(L[i][0] + dx + L[i][2] * sc, L[i][1]); k.closePath(); k.fill(); }; // glatter Streifen entlang des Stiels
  layer(foot, dark, 6, 0, 0, 1); layer(foot, mid, 0, 0, 0, 1); layer(foot, lite, 0, -3, -7, .62);
  layer(stem, dark, 6, 0, 0, 1); layer(stem, mid, 0, 0, 0, 1); band(stem, lite, -5, .62); band(stem.slice(2), hot, -7, .24);
  layer(skirt, dark, 6, 0, 0, 1); layer(skirt, mid, 0, 0, 0, 1);
  k.strokeStyle = lite; k.lineWidth = 9; k.globalAlpha = .55 * (1 - cool * .5); k.beginPath(); k.ellipse(0, cy * .52, 78 * up + 20, 15 * up + 4, 0, 0, TAU); k.stroke(); k.globalAlpha = 1; // Ring um den Stiel
  layer(cap, dark, 7, 0, 0, 1); layer(cap, mid, 0, 0, 0, 1); layer(cap, lite, 0, -7, -9, .68);
  layer([[-cr * .42, cy - cr * .34, cr * .26], [-cr * .14, cy - cr * .44, cr * .24], [-cr * .66, cy - cr * .12, cr * .15], [cr * .3, cy - cr * .36, cr * .13]], hot, 0, 0, 0, 1);
  k.strokeStyle = mid; k.lineWidth = 5; k.lineCap = 'round'; for (const [a, b, q] of [[.34, -.02, .2], [-.24, .04, .17], [.66, -.1, .13], [.06, -.2, .15]]) { k.beginPath(); k.arc(cr * a, cy + cr * b, cr * q, .5, 2.5); k.stroke(); } // Wolkenfalten
  c.globalAlpha = Math.min(1, t * 9) * Math.min(1, (l - t) / 1.1); const g = c.createRadialGradient(x, y + cy, 20, x, y + cy, 420); g.addColorStop(0, '#ffb35c' + (cool < .5 ? '90' : '48')); g.addColorStop(1, '#ffb35c00'); disc(c, x, y + cy, 420, g); c.drawImage(shroomCv, x - W / 2, y - H + 60, W, H);
}
function drawAlarm(c, W, H, left, dur, calm, top) { // Warnung auf dem ganzen Bildschirm, solange die Nuke fliegt
  const t = dur - left, a = Math.min(1, t * 6) * Math.min(1, left * 3), p = calm ? .6 : .5 + .5 * Math.sin(t * 8), s = Math.min(W, H) * .15, pop = calm ? 1 : 1 + .5 * Math.max(0, 1 - t * 5) + p * .05, y = top + s * 1.05;
  c.save(); c.globalAlpha = a; const q = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .62); q.addColorStop(0, '#e8202000'); q.addColorStop(1, `rgba(232,32,32,${.3 + p * .3})`); c.fillStyle = q; c.fillRect(0, 0, W, H);
  c.translate(W / 2, y); c.save(); c.scale(pop, pop); disc(c, 0, 0, s + 6, '#2b1c30'); disc(c, 0, 0, s, '#ffd13f'); disc(c, 0, 0, s * .88, '#2b1c30'); disc(c, 0, 0, s * .84, '#ffd13f'); drawTrefoil(c, s * .74, '#2b1c30'); c.restore(); c.restore();
}

const wav = (x, s, i) => Math.sin(x * .004 * s + i * 2.1) * 60 + Math.sin(x * .0093 * s + i) * 26 + Math.sin(x * .021 * s) * 9;
function drawSky(c, w, h, map, cam, t) {
  const K = SKIN[map], g = c.createLinearGradient(0, 0, 0, h * .8); g.addColorStop(0, K.sky[0]); g.addColorStop(1, K.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const z = Math.max(.45, Math.min(cam.z, 1)), sx = w * .74 - cam.x * .02, sy = h * .2 + 26;
  if (K.night) { for (let i = 0; i < 46; i++) disc(c, (i * 137.5 - cam.x * .03 + 4000) % w, (i * 71.3) % (h * .55), i % 5 ? 1 : 1.9, i % 3 ? '#cfb6ff' : '#fff'); }
  { const q = c.createRadialGradient(sx, sy, 30, sx, sy, 190); q.addColorStop(0, K.sun + 'b0'); q.addColorStop(.35, K.sun + '40'); q.addColorStop(1, K.sun + '00'); c.fillStyle = q; c.fillRect(sx - 190, sy - 190, 380, 380); } if (!K.night) { c.save(); c.translate(sx, sy); c.rotate(t * .03); c.fillStyle = K.sun; c.globalAlpha = .09; for (let i = 0; i < 9; i++) { c.rotate(TAU / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(w + h, -(w + h) * .09); c.lineTo(w + h, (w + h) * .09); c.fill(); } c.restore(); } disc(c, sx, sy, 42, K.sun); if (K.night) disc(c, sx + 15, sy - 9, 36, K.sky[0]);
  for (let i = 0; i < 4; i++) { // Wolken
    const W = w + 260, x = ((i * 330 + t * (5 + i * 2) - cam.x * (.05 + i * .02)) % W + W) % W - 130, y = h * (.1 + i * .085) + 20, s = .7 + (i % 3) * .25; c.globalAlpha = K.night ? .2 : .82; { const q = c.createLinearGradient(0, y - 34 * s, 0, y + 22 * s); q.addColorStop(0, K.air); q.addColorStop(1, mix(K.air, K.sky[0], K.night ? .7 : .45)); c.fillStyle = q; }
    c.beginPath(); c.arc(x, y, 20 * s, 0, TAU); c.arc(x + 26 * s, y - 11 * s, 25 * s, 0, TAU); c.arc(x + 56 * s, y, 19 * s, 0, TAU); c.roundRect(x - 18 * s, y, 92 * s, 19 * s, 10 * s); c.fill(); c.globalAlpha = 1;
  }
  for (let i = 0; i < 3; i++) {
    const p = .12 + i * .13, base = h * (.5 + i * .1) - (cam.y - 700) * p * z * .5, s = (1 + (map === 3 ? .8 : 0)) / z, fg = c.createLinearGradient(0, base - 90, 0, base + 190); fg.addColorStop(0, K.far[i]); fg.addColorStop(1, mix(K.far[i], K.sky[1], .42 - i * .1)); c.fillStyle = fg; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w + 12; x += 12) { const u = x * s * .8 + cam.x * p + i * 900; let y = wav(u, 1 - i * .12, i) * (.65 + map % 2 * .2); if (map === 3) y = Math.round(y / 34) * 34 * .8 + y * .2; if (map === 1) y = -Math.abs(y) * 1.1 + 24; c.lineTo(x, base + y * .75); }
    c.lineTo(w, h); c.fill(); c.strokeStyle = K.sun; c.globalAlpha = .22 - i * .05; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
    if (i === 1) { // Wahrzeichen der Karte
      const n = 5; for (let j = -1; j < n; j++) { const gap = 260 * z + 40, x = ((j * gap - cam.x * p / s * 1.2) % (gap * n) + gap * n) % (gap * n) - 50, u = x * s * .8 + cam.x * p + 900; let y = base + wav(u, .88, 1) * (.65 + map % 2 * .2) * .75 + 6;
        if (map === 3 || map === 1 || map === 5) y = base + 20; c.fillStyle = K.far[2]; c.strokeStyle = K.far[2];
        if (map === 0) { c.fillRect(x - 2, y - 34, 4, 36); disc(c, x, y - 42, 15 + j % 2 * 3, K.far[2]); disc(c, x + 10, y - 32, 10, K.far[2]); }
        if (map === 1) { c.beginPath(); c.moveTo(x - 26, y + 10); c.lineTo(x - 4, y - 74 - j * 6); c.lineTo(x + 8, y - 48); c.lineTo(x + 30, y + 10); c.fill(); c.fillStyle = K.far[0]; c.beginPath(); c.moveTo(x - 4, y - 74 - j * 6); c.lineTo(x + 8, y - 48); c.lineTo(x - 2, y - 38); c.lineTo(x - 12, y - 46); c.fill(); }
        if (map === 2 && j % 2 === 0) { c.lineWidth = 3; c.beginPath(); c.arc(x, y - 58, 40, 0, TAU); c.stroke(); c.beginPath(); for (let q = 0; q < 8; q++) { const b = q * TAU / 8 + t * .12; c.moveTo(x, y - 58); c.lineTo(x + Math.cos(b) * 40, y - 58 + Math.sin(b) * 40); } c.moveTo(x, y - 58); c.lineTo(x - 18, y + 4); c.moveTo(x, y - 58); c.lineTo(x + 18, y + 4); c.stroke(); for (let q = 0; q < 8; q++) { const b = q * TAU / 8 + t * .12; disc(c, x + Math.cos(b) * 40, y - 58 + Math.sin(b) * 40, 5, q % 2 ? '#ffd166' : '#ff6f91'); } }
        else if (map === 2) { c.beginPath(); c.moveTo(x - 30, y - 20); c.lineTo(x, y - 48); c.lineTo(x + 30, y - 20); c.lineTo(x + 24, y + 8); c.lineTo(x - 24, y + 8); c.fill(); c.fillStyle = '#ffd166'; c.fillRect(x - 5, y - 14, 10, 16); }
        if (map === 4) { rr(c, x - 6, y - 58 - j * 5, 12, 66 + j * 5, 5, K.far[2]); c.fillStyle = K.far[2]; c.beginPath(); c.ellipse(x, y - 56 - j * 5, 34, 27, 0, Math.PI, 0); c.fill(); c.globalAlpha = .8; for (const [a, b] of [[-17, -8], [2, -17], [17, -6]]) disc(c, x + a, y - 56 - j * 5 + b, 3.4, '#8effd2'); c.globalAlpha = 1; }
        if (map === 5) { c.beginPath(); c.moveTo(x - 74, y + 30); c.lineTo(x - 15, y - 66 - j * 8); c.lineTo(x + 15, y - 66 - j * 8); c.lineTo(x + 74, y + 30); c.fill(); c.strokeStyle = '#ff8b3d'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 12, y - 66 - j * 8); c.lineTo(x + 12, y - 66 - j * 8); c.moveTo(x, y - 64 - j * 8); c.lineTo(x + 5, y - 40); c.lineTo(x - 3, y - 20); c.stroke(); c.globalAlpha = .3; for (let q = 0; q < 4; q++) disc(c, x + q * 7 + Math.sin(t * .5 + q) * 5, y - 84 - j * 8 - q * 17, 11 + q * 5, '#2a1526'); c.globalAlpha = 1; }
        if (map === 3) { c.beginPath(); c.moveTo(x - 22, y + 20); c.lineTo(x - 13, y - 50 - j * 9); c.lineTo(x + 17, y - 50 - j * 9); c.lineTo(x + 24, y + 20); c.fill(); }
      }
    }
  }
}
// Körnige Bodenstruktur, einmal je Karte vorgezeichnet
const TEX = [];
function texture(c, map) {
  if (TEX[map]) return TEX[map]; const K = SKIN[map], q = document.createElement('canvas'); q.width = q.height = 192; const k = q.getContext('2d');
  const at = (x, y, f) => { for (const a of [-192, 0, 192]) for (const b of [-192, 0, 192]) { k.save(); k.translate(x + a, y + b); f(); k.restore(); } };
  for (let i = 0; i < 150; i++) { const v = hash(i * 3), light = hash(i + 700) > .5; k.globalAlpha = .07 + v * .13; k.fillStyle = light ? '#ffffff' : '#000000'; at(hash(i) * 192, hash(i + 300) * 192, () => { k.rotate(v * 3); k.beginPath(); k.ellipse(0, 0, 1 + v * 3.6, 1 + v * 1.8, 0, 0, TAU); k.fill(); }); }
  for (let i = 0; i < 7; i++) at(hash(i + 40) * 192, hash(i + 90) * 192, () => { k.rotate(hash(i) * 6); k.globalAlpha = .5; k.fillStyle = K.deep; k.beginPath(); k.moveTo(-9, 3); k.lineTo(-4, -6); k.lineTo(6, -5); k.lineTo(9, 3); k.lineTo(1, 7); k.fill(); k.globalAlpha = .45; k.fillStyle = K.st[0]; k.beginPath(); k.moveTo(-6, 1); k.lineTo(-3, -5); k.lineTo(5, -4); k.lineTo(2, 0); k.fill(); });
  return TEX[map] = c.createPattern(q, 'repeat');
}
function drawKeg(c, t, on) {
  c.fillStyle = '#0003'; c.beginPath(); c.ellipse(0, 1, 16, 3.5, 0, 0, TAU); c.fill(); if (on && Math.sin(t * 40) > 0) c.globalAlpha = .75;
  const q = c.createLinearGradient(-11, 0, 11, 0); q.addColorStop(0, '#ff7b5e'); q.addColorStop(.35, '#e63b2f'); q.addColorStop(1, '#8f1d24'); rr(c, -13, -30, 26, 31, 5, '#2b1c30'); rr(c, -11.5, -28.5, 23, 28, 4, q); c.fillStyle = '#2b1c30'; c.fillRect(-12, -23, 24, 2.4); c.fillRect(-12, -7, 24, 2.4);
  c.fillStyle = '#ffd13f'; c.beginPath(); c.moveTo(0, -20.5); c.quadraticCurveTo(7, -14, 4, -10); c.quadraticCurveTo(0, -7, -4, -10); c.quadraticCurveTo(-6, -14, -2, -15); c.fill(); c.globalAlpha = 1;
}
// in Weltkoordinaten
function drawGround(c, S, map, x0, x1, bottom, t) {
  const K = SKIN[map], st = 3, a = Math.max(0, Math.floor(x0 / st) * st), b = Math.min(S.W, x1 + st), T = S.top, B = S.base;
  if (b <= a) return; const line = f => { for (let x = a; x <= b; x += st) c.lineTo(x, f(x)); c.lineTo(b, f(Math.floor(b))); };
  const g = c.createLinearGradient(0, 450, 0, 990); g.addColorStop(0, K.g); g.addColorStop(1, K.deep);
  const fallL = i => T[0] + i * i * .1 + Math.sin(i * .16) * 5, fallR = i => T[S.W] + i * i * .1 + Math.sin(i * .19) * 5, L = a === 0, Q = b >= S.W;
  c.save(); c.beginPath(); c.moveTo(L ? -84 : a, bottom); if (L) for (let i = 84; i > 0; i -= 6) c.lineTo(-i, fallL(i)); line(x => T[x]); if (Q) for (let i = 6; i <= 84; i += 6) c.lineTo(S.W + i, fallR(i)); c.lineTo(Q ? S.W + 84 : b, bottom); c.closePath(); c.fillStyle = g; c.fill(); c.clip();
  for (let i = 0; i < 3; i++) { const o = 46 + i * 84, h = 20 + i * 8; c.fillStyle = K.st[i % 2]; c.globalAlpha = .75; c.beginPath(); const e = (x, d) => { const n = E.clamp(x, 0, S.W); return B[Math.floor(n)] + o + d + Math.sin(x * .02 + i) * 9 + Math.abs(x - n) * .8; }; if (L) c.lineTo(-84, e(-84, 0)); line(x => e(x, 0)); if (Q) { c.lineTo(S.W + 84, e(S.W + 84, 0)); c.lineTo(S.W + 84, e(S.W + 84, h)); } for (let x = Math.floor(b); x >= a; x -= st) c.lineTo(x, e(x, h) + Math.sin(x * .05) * 5); if (L) c.lineTo(-84, e(-84, h)); c.fill(); }
  c.fillStyle = K.st[0]; for (let i = Math.floor(a / 74); i < b / 74; i++) { const x = i * 74 + (i * 37 % 31), y = (B[Math.min(S.W, x)] || 700) + 96 + (i * 53 % 130); c.beginPath(); c.ellipse(x, y, 9 + i % 4 * 2, 6, .4, 0, TAU); c.fill(); }
  c.globalAlpha = 1; c.fillStyle = texture(c, map); c.fillRect(a - 90, 200, b - a + 180, bottom - 200); for (const [on, x0, x1] of [[L, -84, 0], [Q, S.W + 84, S.W]]) if (on) { const q = c.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, '#140810aa'); q.addColorStop(1, '#14081000'); c.fillStyle = q; c.fillRect(Math.min(x0, x1), 200, 84, bottom - 200); }
  // verbrannte Kraterwände, dann weiches Licht von oben
  c.beginPath(); { let on = false; for (let x = a; x <= b; x += st) { if (Math.abs(T[x] - B[x]) >= 3) { if (on) c.lineTo(x, T[x]); else c.moveTo(x, T[x]); on = true; } else on = false; } } c.lineJoin = 'round'; for (const [w, q] of [[62, .1], [36, .14], [18, .2]]) { c.lineWidth = w; c.strokeStyle = `rgba(20,8,16,${q})`; c.stroke(); }
  c.beginPath(); line(x => T[x] + 14); for (const [w, q] of [[46, .05], [24, .07]]) { c.lineWidth = w; c.strokeStyle = `rgba(255,255,255,${q})`; c.stroke(); }
  c.restore();
  // Schattenkante, dann Bewuchs nur auf unberührtem Boden, frische Erde in Kratern
  const same = x => Math.abs(T[x] - B[x]) < 3; c.lineJoin = 'round'; c.lineCap = 'butt';
  c.lineWidth = 7; c.strokeStyle = mix(K.g, '#ffffff', .2); c.beginPath(); if (L) { c.moveTo(0, T[0] + 3); for (let i = 6; i <= 78; i += 6) c.lineTo(-i, fallL(i) + 3); } if (Q) { c.moveTo(S.W, T[S.W] + 3); for (let i = 6; i <= 78; i += 6) c.lineTo(S.W + i, fallR(i) + 3); } c.stroke();
  c.beginPath(); line(x => T[x] + 10); c.lineWidth = 8; c.strokeStyle = '#0000002b'; c.stroke();
  for (const [want, w, col, o] of [[false, 7, mix(K.g, '#ffffff', .22), 3], [true, 10, K.edge, 3], [true, 3, mix(K.edge, '#ffffff', .5), -.5]]) {
    c.beginPath(); let on = false; for (let x = a; x <= b; x += st) { if (same(x) === want) { if (on) c.lineTo(x, T[x] + o); else c.moveTo(x, T[x] + o); on = true; } else { if (on) c.lineTo(x, T[x] + o); on = false; } } c.lineWidth = w; c.strokeStyle = col; c.stroke();
  }
  c.fillStyle = K.edge; c.beginPath(); for (let i = Math.floor(a / 13); i < b / 13; i++) { const x = i * 13 + Math.floor(hash(i) * 9); if (x < a || x > b || !same(x)) continue; const q = map === 1 ? 10 * hash(i + 9) : 5 + hash(i + 9) * 7; if (map === 1) { c.rect(x - 2, T[x] + 5, 4, q); } else { const k = Math.sin(t * 2 + x * .03) * 2; c.moveTo(x - 3, T[x] + 1); c.lineTo(x + k, T[x] - q); c.lineTo(x + 3, T[x] + 1); } } c.fill();
}
function drawProps(c, S, map, x0, x1, t) {
  const free = S.spots || (S.spots = S.tanks.map(T => T.x));
  for (let i = Math.max(0, Math.floor(x0 / 88) - 1); i <= Math.min(S.W, x1) / 88 + 1; i++) { const x = Math.floor(i * 88 + 20 + hash(i * 7 + map) * 50); if (x < 15 || x > S.W - 15 || hash(i * 3 + 1) < .22 || free.some(f => Math.abs(f - x) < 46) || Math.abs(S.top[x] - S.base[x]) > 5) continue; c.save(); c.translate(x, S.top[x] + 3); drawProp(c, map, i, t); c.restore(); }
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
  I('<path d="M21 4a7 7 0 0 0-7 9L4 23l5 5 10-10a7 7 0 0 0 9-7l-5 3-4-1-1-4Z" fill="#1c9a5b"/>'),
  I('<path d="M2 26Q6 26 8 18Q11 26 13 26M30 26Q26 26 24 18Q21 26 19 26" fill="none" stroke="#b5652c" stroke-width="3.6" stroke-linecap="round"/><path d="M2 29h28" stroke="#5e2f14" stroke-width="3" stroke-linecap="round"/>' + ball(16, 11, 6)),
  I('<path d="M5 24Q30 26 26 12Q23 3 10 8" fill="none" stroke="#2f86ff" stroke-width="3.4" stroke-linecap="round"/><path d="M13 2L6 9l9 4Z" fill="#2f86ff"/>' + ball(6, 24, 4.6)),
  I('<path d="M16 3v26M4.7 9.5l22.6 13M27.3 9.5l-22.6 13" stroke="#3aa8d8" stroke-width="3.4" stroke-linecap="round"/><circle cx="16" cy="16" r="6" fill="#d6f8ff" stroke="#3aa8d8" stroke-width="2.4"/>'),
  I('<circle cx="16" cy="16" r="12.5" fill="#8ee6f588" stroke="#1f9fb8" stroke-width="2.6"/><path d="M9 13Q11 8 16 7.500" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="10" y="18" width="12" height="5" rx="2" fill="#f0503f"/><path d="M16 18l5-5" stroke="#b02f2b" stroke-width="2.6"/>'),
  I('<path d="M16 21L5 9M16 21L11 4M16 21L21 4M16 21L27 9" stroke="#7a6791" stroke-width="2.4" stroke-linecap="round"/><path d="M4 28Q4 17 16 17Q28 17 28 28Z" fill="#ef5fb8"/><path d="M9 23h14" stroke="#fff" stroke-width="2" stroke-dasharray="3 2"/>'),
  I('<rect x="3" y="21" width="26" height="7" rx="3.5" fill="#2b1c30"/><path d="M7 22a9 9 0 0 1 18 0Z" fill="#5d4a78"/><path d="M11 18q1.500 1.500 3 0M18 18q1.500 1.500 3 0" stroke="#fff" stroke-width="1.6" fill="none"/><circle cx="16" cy="10" r="2.6" fill="#ff4a4a"/>'),
  I('<path d="M6 5v11a10 10 0 0 0 20 0V5h-7v11a3 3 0 0 1-6 0V5Z" fill="#e8384a"/><path d="M6 5h7v5H6zM19 5h7v5h-7z" fill="#fff"/>'),
  I('<path d="M6 27Q3 9 16 5Q29 9 26 27Z" fill="#f0a21c"/><path d="M6 19h20M7 12h18" stroke="#a86408" stroke-width="2.4"/><circle cx="16" cy="22" r="3.4" fill="#5e2f14"/><ellipse cx="26" cy="6" rx="3.600" ry="2.600" fill="#2b1c30"/>'),
  I('<path d="M18 2L7 17h7l-3 13L25 12h-8Z" fill="#ffc42b" stroke="#a86408" stroke-width="1.8" stroke-linejoin="round"/>'),
  I('<path d="M4 11h19l-5-6M28 21H9l5 6" fill="none" stroke="#7b46e0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  I('<circle cx="16" cy="16" r="12.500" fill="#a9a2b8"/><circle cx="11" cy="12" r="3.400" fill="#857d96"/><circle cx="20" cy="19" r="4.400" fill="#857d96"/><circle cx="20" cy="9" r="2" fill="#857d96"/>'),
  I('<path d="M12 0h8l2 26H10Z" fill="#ffd13f"/><path d="M14.500 0h3l1 26h-5Z" fill="#fff"/><ellipse cx="16" cy="27" rx="12" ry="3.600" fill="#ff7a2e"/>'),
  I('<circle cx="16" cy="16" r="10.500" fill="#fff8" stroke="#2b1c30" stroke-width="2.800"/><path d="M16 1v9M16 22v9M1 16h9M22 16h9" stroke="#2b1c30" stroke-width="2.800" stroke-linecap="round"/><circle cx="16" cy="16" r="2.800" fill="#e8384a"/>'),
  I('<path d="M2 9Q14 3 26 7Q31 9 29 12Q20 16 7 13Z" fill="#f0503f"/><path d="M3 9L1 3h4l5 4Z" fill="#b02f2b"/><path d="M13 11h9l-6 6h-6Z" fill="#ffc42b"/>' + ball(8, 25, 3.6) + ball(17, 27, 3.6) + ball(25, 22, 3.6)),
  I('<circle cx="16" cy="16" r="14.500" fill="#2b1c30"/><circle cx="16" cy="16" r="12.600" fill="#ffd13f"/>' + '<path d="M21.5 6.5A11 11 0 0 1 27.0 16.0L19.5 16.0A3.5 3.5 0 0 0 17.8 13.0ZM21.5 25.5A11 11 0 0 1 10.5 25.5L14.2 19.0A3.5 3.5 0 0 0 17.8 19.0ZM5.0 16.0A11 11 0 0 1 10.5 6.5L14.2 13.0A3.5 3.5 0 0 0 12.5 16.0Z" fill="#2b1c30"/><circle cx="16" cy="16" r="2.2" fill="#2b1c30"/>')
];
