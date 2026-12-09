// Draws each case "screen" onto a 2D canvas: a vivid full-bleed gradient, a glowing orb, a small white picture,
// then the number, title and line. Layouts are designed at 640px wide and scaled.
const PAIRS = [
  ['#0b2fd6', '#38bdf8'], ['#ff5a1f', '#ffc04d'], ['#057a6b', '#5ef0c8'], ['#b0124f', '#ff8fb8'],
  ['#13207a', '#7aa2ff'], ['#9a3412', '#fdba74'], ['#3f6212', '#d9f99d'], ['#0e7490', '#a5f3fc'],
  ['#5b21b6', '#f0abfc'], ['#1f2937', '#94a3b8'], ['#a16207', '#fde047'], ['#be123c', '#fb923c'],
];
function rng(seed){ let s = (seed * 9301 + 49297) % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

export function drawScreen(cv, c, w, h){
  cv.width = w; cv.height = h;
  const x = cv.getContext('2d'), u = w / 640, r = rng(c.i + 3), [a, b] = PAIRS[(c.i * 5) % PAIRS.length];
  // full-bleed gradient
  const g = x.createLinearGradient(0, h, w, 0); g.addColorStop(0, a); g.addColorStop(1, b);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // glowing orb (the "imagery")
  const ox = w * (.55 + r() * .35), oy = h * (.15 + r() * .35), orad = w * (.28 + r() * .14);
  const o = x.createRadialGradient(ox - orad * .3, oy - orad * .3, orad * .05, ox, oy, orad);
  o.addColorStop(0, 'rgba(255,255,255,.75)'); o.addColorStop(.3, b); o.addColorStop(.75, a); o.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = o; x.beginPath(); x.arc(ox, oy, orad, 0, 7); x.fill();
  // fine lines for texture
  x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1 * u;
  for (let i = 0; i < 18; i++){ x.beginPath(); x.arc(ox, oy, orad * (1.1 + i * .12), 0, 7); x.stroke(); }
  // dark wash at the bottom so the title reads
  const d = x.createLinearGradient(0, h * .35, 0, h); d.addColorStop(0, 'rgba(5,8,20,0)'); d.addColorStop(1, 'rgba(5,8,20,.78)');
  x.fillStyle = d; x.fillRect(0, 0, w, h);

  // header
  x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `500 ${15*u}px Geist, sans-serif`; x.textBaseline = 'top';
  x.fillText(`${c.n} — ${c.kind.toUpperCase()}`, 28*u, 24*u);
  x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.5*u; x.beginPath(); x.roundRect(w - 120*u, 18*u, 92*u, 28*u, 14*u); x.stroke();
  x.font = `500 ${13*u}px Geist, sans-serif`; x.fillText('View case', w - 108*u, 25*u);

  // picture
  x.save(); x.translate(28*u, 70*u); ART[c.art]?.(x, 360*u, 150*u, u, rng(c.i + 7)); x.restore();

  // title + line
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; fit(x, c.title, 584*u, 50*u);
  x.fillText(c.title, 28*u, h - 64*u);
  x.fillStyle = 'rgba(255,255,255,.82)'; x.font = `italic ${27*u}px "Instrument Serif", serif`;
  x.fillText(c.line, 28*u, h - 28*u, 584*u);
  return cv;
}
function fit(x, t, max, size){ let s = size; x.font = `600 ${s}px Geist, sans-serif`; while (x.measureText(t).width > max && s > 14){ s -= 2; x.font = `600 ${s}px Geist, sans-serif`; } }

const W1 = 'rgba(255,255,255,.9)', W2 = 'rgba(255,255,255,.35)', W3 = 'rgba(255,255,255,.16)';
const line = (x, a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
const dot = (x, a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };

const ART = {
  clips(x, w, h, u, r){ const cols = 10, rows = 4, cw = w/cols, ch = h/rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++){ x.fillStyle = r() < .08 ? W1 : W3; rr(x, i*cw, j*ch, cw-6*u, ch-6*u, 4*u); x.fill(); } },
  graph(x, w, h, u){ const n = [[.5,.5,12],[.15,.18,7],[.85,.2,7],[.18,.85,7],[.82,.82,7],[1,.5,5]];
    x.strokeStyle = W2; x.lineWidth = 2*u; n.slice(1).forEach(p => line(x, n[0][0]*w, n[0][1]*h, p[0]*w, p[1]*h));
    n.forEach((p, i) => { x.fillStyle = i === 5 ? W2 : W1; dot(x, p[0]*w, p[1]*h, p[2]*u); }); },
  arcs(x, w, h, u){ x.strokeStyle = W1; x.lineWidth = 2*u; x.setLineDash([6*u, 6*u]);
    for (let i = 0; i < 3; i++){ x.beginPath(); x.moveTo(0, h); x.quadraticCurveTo(w/2, -10*u + i*30*u, w, h - i*30*u); x.stroke(); } x.setLineDash([]); },
  line(x, w, h, u){ x.strokeStyle = W2; x.lineWidth = 3*u; line(x, 0, h/2, w, h/2); x.fillStyle = W1; [.1,.4,.7,.95].forEach(p => dot(x, p*w, h/2, 6*u)); },
  grid(x, w, h, u){ x.fillStyle = W2; for (let j = 0; j < 5; j++) for (let i = 0; i < 14; i++) dot(x, i*w/13, j*h/4, 2.5*u); },
  flow(x, w, h, u){ const bw = w/5.2; x.strokeStyle = W1; x.lineWidth = 2*u;
    for (let i = 0; i < 4; i++){ rr(x, i*bw*1.4, h*.3, bw, h*.4, 8*u); x.stroke(); if (i < 3) line(x, i*bw*1.4 + bw, h/2, (i+1)*bw*1.4, h/2); } },
  blocks(x, w, h, u, r){ for (let j = 0; j < 4; j++){ x.fillStyle = j === 1 ? W1 : W3; rr(x, 0, j*h/4, w*(.35 + r()*.6), h/4 - 10*u, 6*u); x.fill(); } },
  tags(x, w, h, u, r){ let px = 0, py = 0; x.strokeStyle = W1; x.lineWidth = 1.5*u;
    for (let i = 0; i < 12; i++){ const tw = (50 + r()*80)*u; if (px + tw > w){ px = 0; py += 40*u; } if (py > h - 28*u) break; rr(x, px, py, tw, 28*u, 14*u); x.stroke(); px += tw + 8*u; } },
  scan(x, w, h, u){ x.strokeStyle = W1; x.lineWidth = 2*u; x.strokeRect(w*.05, h*.1, w*.3, h*.8); x.strokeRect(w*.5, h*.25, w*.4, h*.6); x.fillStyle = W1; x.fillRect(0, h*.6, w, 2*u); },
  eye(x, w, h, u){ const cx = w*.35, cy = h/2; x.strokeStyle = W1; x.lineWidth = 2*u; x.beginPath(); x.moveTo(cx - 120*u, cy);
    x.quadraticCurveTo(cx, cy - 90*u, cx + 120*u, cy); x.quadraticCurveTo(cx, cy + 90*u, cx - 120*u, cy); x.stroke(); x.fillStyle = W1; dot(x, cx, cy, 28*u); },
  pair(x, w, h, u){ x.fillStyle = W2; rr(x, 0, 0, h, h, 10*u); x.fill(); x.fillStyle = W3; for (let i = 0; i < 4; i++){ rr(x, h + 20*u, 14*u + i*32*u, (w - h - 20*u)*(1 - i*.15), 14*u, 7*u); x.fill(); } },
  bars(x, w, h, u, r){ const n = 14; for (let i = 0; i < n; i++){ const bh = h*(.2 + r()*.8); x.fillStyle = i === 9 ? W1 : W2; rr(x, i*w/n, h - bh, w/n - 6*u, bh, 3*u); x.fill(); } },
  wave(x, w, h, u){ for (let k = 0; k < 3; k++){ x.strokeStyle = k ? W2 : W1; x.lineWidth = 2.5*u; x.beginPath();
    for (let i = 0; i <= 100; i++){ const t = i/100; x.lineTo(t*w, h/2 + Math.sin(t*11 + k) * h*.35 * Math.sin(t*3.14)); } x.stroke(); } },
  scatter(x, w, h, u, r){ for (let i = 0; i < 90; i++){ const c = i % 3; x.fillStyle = c === 1 ? W1 : W2; dot(x, [.2,.5,.8][c]*w + (r()-.5)*w*.25, [.6,.3,.65][c]*h + (r()-.5)*h*.5, 3.5*u); } },
  window(x, w, h, u){ x.strokeStyle = W1; x.lineWidth = 2*u; rr(x, 0, 0, w, h, 10*u); x.stroke(); line(x, 0, 28*u, w, 28*u);
    x.fillStyle = W1; [16,32,48].forEach(a => dot(x, a*u, 14*u, 4*u)); x.fillStyle = W3; rr(x, 16*u, 44*u, w*.4, h - 60*u, 6*u); x.fill(); },
  code(x, w, h, u, r){ for (let j = 0; j < 5; j++){ let px = (j % 3) * 24*u; for (let k = 0; k < 3; k++){ const tw = (30 + r()*90)*u;
    x.fillStyle = k === 1 && j % 2 ? W1 : W2; rr(x, px, j*30*u, tw, 14*u, 7*u); x.fill(); px += tw + 10*u; } } },
  faces(x, w, h, u){ for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++){ x.fillStyle = (i + j) % 4 === 0 ? W1 : W2; dot(x, 20*u + i*w/7, 22*u + j*h/3, 16*u); } },
  pose(x, w, h, u){ const p = { hd:[.3,.08], nk:[.3,.25], ls:[.2,.28], rs:[.4,.28], le:[.14,.55], re:[.48,.48], lh:[.12,.8], rh:[.56,.66], hp:[.3,.62], lk:[.24,.98], rk:[.37,.98] };
    x.strokeStyle = W1; x.lineWidth = 3*u; const L = (a, b) => line(x, p[a][0]*w, p[a][1]*h, p[b][0]*w, p[b][1]*h);
    [['nk','ls'],['nk','rs'],['ls','le'],['le','lh'],['rs','re'],['re','rh'],['nk','hp'],['hp','lk'],['hp','rk']].forEach(([a, b]) => L(a, b));
    x.fillStyle = W1; Object.values(p).forEach(([a, b]) => dot(x, a*w, b*h, 5*u)); },
};
