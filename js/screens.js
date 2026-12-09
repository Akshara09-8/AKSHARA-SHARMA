// Draws each case "screen" onto a 2D canvas: a dark glass panel, a small picture, the number, title and line.
const INK = '#e9eef7', DIM = 'rgba(205,220,245,.55)', BLUE = '#8fb8ff', DEEP = '#3f6fd6';

function rng(seed){ let s = (seed * 9301 + 49297) % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

export function drawScreen(cv, c, w, h){
  cv.width = w; cv.height = h;
  const x = cv.getContext('2d'), u = w / 640; // u = unit, layouts are designed at 640px wide
  // panel
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#101826'); g.addColorStop(1, '#070a10');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const glow = x.createRadialGradient(w*.78, h*.18, 0, w*.78, h*.18, w*.7);
  glow.addColorStop(0, 'rgba(90,140,255,.22)'); glow.addColorStop(1, 'rgba(90,140,255,0)');
  x.fillStyle = glow; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(160,190,255,.18)'; x.lineWidth = 2*u; x.strokeRect(u, u, w-2*u, h-2*u);

  // header
  x.fillStyle = DIM; x.font = `500 ${15*u}px Geist, sans-serif`; x.textBaseline = 'top';
  x.fillText(`${c.n} — ${c.kind.toUpperCase()}`, 28*u, 24*u);
  x.fillStyle = BLUE; x.beginPath(); x.arc(w - 34*u, 32*u, 5*u, 0, 7); x.fill();

  // picture area
  x.save(); x.translate(28*u, 64*u); ART[c.art]?.(x, 584*u, 190*u, u, rng(c.i + 3)); x.restore();

  // title + line
  x.fillStyle = INK; x.font = `600 ${44*u}px Geist, sans-serif`; x.textBaseline = 'alphabetic';
  fit(x, c.title, 584*u, 44*u, 'Geist', 600); x.fillText(c.title, 28*u, h - 66*u);
  x.fillStyle = 'rgba(214,226,248,.8)'; x.font = `italic ${27*u}px "Instrument Serif", serif`;
  x.fillText(c.line, 28*u, h - 30*u, 584*u);
  return cv;
}
function fit(x, t, max, size, fam, wt){ let s = size; while (x.measureText(t).width > max && s > 14){ s -= 2; x.font = `${wt} ${s}px ${fam}, sans-serif`; } }

const line = (x, a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
const dot = (x, a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };

const ART = {
  clips(x, w, h, u, r){ const cols = 14, rows = 5, cw = w/cols, ch = h/rows; // video clips, a few picked to label
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++){ const pick = r() < .07;
      x.fillStyle = pick ? BLUE : 'rgba(150,180,240,.12)'; rr(x, i*cw+2*u, j*ch+2*u, cw-6*u, ch-6*u, 3*u); x.fill(); } },
  graph(x, w, h, u, r){ const n = [[.5,.45,14],[.18,.2,8],[.82,.22,8],[.2,.8,8],[.8,.78,8],[.95,.5,6]];
    x.strokeStyle = 'rgba(143,184,255,.45)'; x.lineWidth = 2*u;
    n.slice(1).forEach(p => line(x, n[0][0]*w, n[0][1]*h, p[0]*w, p[1]*h));
    n.forEach((p, i) => { x.fillStyle = i === 0 ? BLUE : i === 5 ? 'rgba(150,170,210,.35)' : 'rgba(200,215,245,.75)'; dot(x, p[0]*w, p[1]*h, p[2]*u); }); },
  arcs(x, w, h, u){ x.strokeStyle = BLUE; x.lineWidth = 2*u; x.setLineDash([6*u, 6*u]);
    for (let i = 0; i < 4; i++){ x.beginPath(); x.moveTo(30*u, h-10*u); x.quadraticCurveTo(w/2, -20*u + i*30*u, w-30*u, h-10*u - i*28*u); x.stroke(); }
    x.setLineDash([]); x.fillStyle = INK; dot(x, 30*u, h-10*u, 7*u); },
  line(x, w, h, u){ x.strokeStyle = 'rgba(143,184,255,.5)'; x.lineWidth = 3*u; line(x, 0, h/2, w, h/2);
    [.1,.35,.6,.85].forEach((p, i) => { x.fillStyle = i === 3 ? BLUE : INK; dot(x, p*w, h/2, (i === 3 ? 10 : 6)*u); }); },
  grid(x, w, h, u){ for (let j = 0; j < 7; j++) for (let i = 0; i < 22; i++){ x.fillStyle = `rgba(160,190,250,${.15 + ((i*7+j*3)%9)/18})`; dot(x, i*w/21, j*h/6, 3*u); } },
  flow(x, w, h, u){ const bw = w/5; x.strokeStyle = 'rgba(143,184,255,.6)'; x.lineWidth = 2*u;
    for (let i = 0; i < 4; i++){ x.fillStyle = i === 2 ? 'rgba(143,184,255,.35)' : 'rgba(150,180,240,.12)'; rr(x, i*bw*1.33, h*.3, bw, h*.4, 8*u); x.fill(); x.stroke();
      if (i < 3) line(x, i*bw*1.33 + bw, h/2, (i+1)*bw*1.33, h/2); } },
  blocks(x, w, h, u, r){ for (let j = 0; j < 5; j++){ const bw = w*(.35 + r()*.55); x.fillStyle = j === 2 ? BLUE : 'rgba(150,180,240,.16)'; rr(x, 0, j*h/5, bw, h/5-10*u, 5*u); x.fill(); } },
  tags(x, w, h, u, r){ let px = 0, py = 6*u; x.font = `500 ${16*u}px Geist, sans-serif`;
    for (let i = 0; i < 16; i++){ const tw = (50 + r()*90)*u; if (px + tw > w){ px = 0; py += 44*u; } if (py > h - 30*u) break;
      x.strokeStyle = i % 5 === 0 ? BLUE : 'rgba(160,190,250,.35)'; x.lineWidth = 2*u; rr(x, px, py, tw, 32*u, 16*u); x.stroke(); px += tw + 10*u; } },
  scan(x, w, h, u){ x.fillStyle = 'rgba(150,180,240,.08)'; x.fillRect(0, 0, w, h);
    x.strokeStyle = BLUE; x.lineWidth = 2*u; x.strokeRect(w*.15, h*.2, w*.22, h*.55); x.strokeRect(w*.55, h*.3, w*.3, h*.45);
    x.fillStyle = 'rgba(143,184,255,.6)'; x.fillRect(0, h*.62, w, 2*u); },
  eye(x, w, h, u){ const cx = w/2, cy = h/2; x.strokeStyle = 'rgba(200,215,245,.7)'; x.lineWidth = 2*u;
    x.beginPath(); x.moveTo(cx - 170*u, cy); x.quadraticCurveTo(cx, cy - 120*u, cx + 170*u, cy); x.quadraticCurveTo(cx, cy + 120*u, cx - 170*u, cy); x.stroke();
    x.fillStyle = BLUE; dot(x, cx, cy, 42*u); x.fillStyle = '#070a10'; dot(x, cx, cy, 18*u); },
  pair(x, w, h, u){ x.fillStyle = 'rgba(143,184,255,.3)'; rr(x, 0, 0, h, h, 10*u); x.fill();
    x.fillStyle = 'rgba(200,215,245,.25)'; for (let i = 0; i < 5; i++){ rr(x, h + 30*u, 20*u + i*34*u, (w - h - 40*u)*(1 - i*.12), 14*u, 7*u); x.fill(); } },
  bars(x, w, h, u, r){ const n = 18; for (let i = 0; i < n; i++){ const bh = h*(.2 + r()*.8); x.fillStyle = i === 11 ? BLUE : 'rgba(150,180,240,.22)'; rr(x, i*w/n, h - bh, w/n - 8*u, bh, 3*u); x.fill(); } },
  wave(x, w, h, u){ for (let k = 0; k < 4; k++){ x.strokeStyle = k === 0 ? BLUE : `rgba(160,190,250,${.35 - k*.07})`; x.lineWidth = 2.5*u; x.beginPath();
      for (let i = 0; i <= 120; i++){ const t = i/120; x.lineTo(t*w, h/2 + Math.sin(t*12 + k) * h*.32 * Math.sin(t*3.14)); } x.stroke(); } },
  scatter(x, w, h, u, r){ for (let i = 0; i < 120; i++){ const c = i % 3, cx = [.25,.55,.8][c]*w, cy = [.6,.3,.65][c]*h;
      x.fillStyle = c === 1 ? BLUE : 'rgba(200,215,245,.45)'; dot(x, cx + (r()-.5)*w*.25, cy + (r()-.5)*h*.5, 4*u); } },
  window(x, w, h, u){ x.strokeStyle = 'rgba(160,190,250,.4)'; x.lineWidth = 2*u; rr(x, 0, 0, w, h, 10*u); x.stroke(); line(x, 0, 30*u, w, 30*u);
    x.fillStyle = BLUE; [16,34,52].forEach(a => dot(x, a*u, 15*u, 5*u)); x.fillStyle = 'rgba(150,180,240,.18)'; rr(x, 20*u, 50*u, w*.4, h - 70*u, 6*u); x.fill(); rr(x, w*.45, 50*u, w*.5, 50*u, 6*u); x.fill(); },
  code(x, w, h, u, r){ for (let j = 0; j < 7; j++){ let px = (j % 3) * 30*u; for (let k = 0; k < 3; k++){ const tw = (40 + r()*120)*u;
      x.fillStyle = k === 1 && j % 2 ? BLUE : 'rgba(200,215,245,.25)'; rr(x, px, j*27*u, tw, 14*u, 7*u); x.fill(); px += tw + 12*u; } } },
  faces(x, w, h, u){ for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++){ const cx = 30*u + i*w/9, cy = 30*u + j*h/3;
      x.fillStyle = (i + j) % 4 === 0 ? BLUE : 'rgba(200,215,245,.3)'; dot(x, cx, cy, 18*u); x.fillStyle = '#0b1220'; dot(x, cx - 6*u, cy - 3*u, 2.5*u); dot(x, cx + 6*u, cy - 3*u, 2.5*u); } },
  pose(x, w, h, u){ const p = { hd:[.5,.12], nk:[.5,.28], ls:[.4,.3], rs:[.6,.3], le:[.34,.55], re:[.68,.5], lh:[.32,.78], rh:[.76,.66], hp:[.5,.62], lk:[.44,.95], rk:[.57,.95] };
    x.strokeStyle = 'rgba(200,215,245,.7)'; x.lineWidth = 3*u; const L = (a, b) => line(x, p[a][0]*w, p[a][1]*h, p[b][0]*w, p[b][1]*h);
    [['nk','ls'],['nk','rs'],['ls','le'],['le','lh'],['rs','re'],['re','rh'],['nk','hp'],['hp','lk'],['hp','rk']].forEach(([a, b]) => L(a, b));
    x.fillStyle = BLUE; Object.values(p).forEach(([a, b]) => dot(x, a*w, b*h, 6*u)); },
};
