import * as THREE from 'three';
import { CASES } from './cases.js';
import { drawScreen } from './screens.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = t => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

// ================= renderer, scene, camera =================
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const VOID = new THREE.Color(0x0b1236), HORIZON = new THREE.Color(0x111a2a);
scene.background = VOID.clone();
scene.fog = new THREE.Fog(VOID.clone(), 16, 170);
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 1200);
const SUN = new THREE.Vector3(-1, 0.32, -1).normalize(); // contre-jour: behind the figure as seen from the end of the scroll

// ================= sky (shader, no horizon line: below the horizon it matches the fog) =================
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uReveal: { value: 0 }, uTime: { value: 0 }, uSun: { value: SUN }, uHorizon: { value: HORIZON }, uVoid: { value: VOID } },
  vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `
    varying vec3 vDir; uniform float uReveal, uTime; uniform vec3 uSun, uHorizon, uVoid;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    void main(){
      float h = vDir.y;
      vec3 zen = vec3(.006,.009,.016);
      vec3 col = mix(uHorizon, zen, smoothstep(0., .55, h));
      float s = max(dot(vDir, uSun), 0.);
      col += vec3(.22,.38,.85) * pow(s, 6.) * .55 * smoothstep(-.1, .25, h + .1);
      col += vec3(.45,.65,1.) * pow(s, 60.) * .5;
      vec2 q = vDir.xz / (h + .35) * 1.6 + vec2(uTime * .006, 0.);
      float cl = noise(q) * .6 + noise(q * 2.3) * .4;
      col += vec3(.05,.07,.12) * smoothstep(.45, .9, cl) * smoothstep(0., .3, h) * (1. - smoothstep(.3, .8, h));
      gl_FragColor = vec4(mix(uVoid, col, uReveal), 1.);
    }`
}));
scene.add(sky);

// ================= ground plain + stone mountains =================
const ground = new THREE.Mesh(new THREE.CircleGeometry(700, 72), new THREE.MeshStandardMaterial({ color: 0x0c1016, roughness: 1, metalness: 0 }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

function mountain(r, h, seed, segs = 160){
  const g = new THREE.ConeGeometry(r, h, segs, 40, true), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x), k = (v.y + h / 2) / h; // k: 0 base .. 1 peak
    const n = Math.sin(a * 3 + seed) * .5 + Math.sin(a * 7.3 + seed * 2) * .28 + Math.sin(a * 17 + seed * 3 + v.y * .2) * .14 + Math.sin(a * 41 + v.y * .7) * .06;
    const s = 1 + n * .32 * (1 - k * .5);
    v.x *= s; v.z *= s; v.y += Math.sin(a * 5 + seed) * h * .05 * k;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: .92, metalness: .05, flatShading: true }));
  m.position.y = h / 2 - 3;
  return m;
}
const peak = mountain(95, 95, 1.3); peak.position.set(-150, 44.5, -175); scene.add(peak);
const peak2 = mountain(60, 64, 4.1, 120); peak2.position.set(-60, 29, -230); scene.add(peak2);
const peak3 = mountain(70, 52, 7.7, 120); peak3.position.set(-250, 23, -90); scene.add(peak3);

// ================= lights =================
const hemi = new THREE.HemisphereLight(0x6f8fd0, 0x07080b, .12); scene.add(hemi);
const rim = new THREE.DirectionalLight(0x7aa6ff, 3.2); rim.position.copy(SUN).multiplyScalar(30); scene.add(rim);
const fillLight = new THREE.DirectionalLight(0xc9d6ee, .25); fillLight.position.set(8, 6, 7); scene.add(fillLight);
const rim2 = new THREE.DirectionalLight(0x5f8cff, 0); rim2.position.set(5, 3, -7); scene.add(rim2);
const top = new THREE.PointLight(0x9fc0ff, 6, 9, 1.6); top.position.set(0, 4.2, 0); scene.add(top);

// ================= ripples beneath the rings =================
const ripples = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `
    varying vec2 vUv; uniform float uTime, uOpacity;
    void main(){
      vec2 p = (vUv - .5) * 34.; float d = length(p);
      float w = fract(d * .26 - uTime * .16);
      float ring = smoothstep(0., .05, w) * smoothstep(.3, .05, w);
      float fade = smoothstep(16., 3., d) * smoothstep(.5, 2., d);
      float core = exp(-d * d * .08) * .35;
      vec3 c = vec3(.28,.48,1.) * (ring * fade * .55 + core);
      gl_FragColor = vec4(c * uOpacity, 1.);
    }`
}));
ripples.rotation.x = -Math.PI / 2; ripples.position.y = .01;
scene.add(ripples);

// navy glow on the floor (the hero background), fades as the world appears
const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(60, 96), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false,
  uniforms: { uOpacity: { value: 1 } },
  vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `
    varying vec2 vP; uniform float uOpacity;
    void main(){ float d = length(vP);
      vec3 inner = vec3(.12,.16,.40), mid = vec3(.10,.14,.36), edge = vec3(.043,.07,.21);
      vec3 c = mix(inner, mid, smoothstep(0., 9., d)); c = mix(c, edge, smoothstep(9., 30., d));
      gl_FragColor = vec4(c, uOpacity * (1. - smoothstep(40., 60., d))); }`
}));
floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = .005; scene.add(floorGlow);

// a low glass stage under the figure with a thin glowing edge
const stage = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.05, .06, 96), new THREE.MeshBasicMaterial({ color: 0x3550b8, transparent: true, opacity: .08, depthWrite: false }));
stage.position.y = .03; scene.add(stage);
const stageEdge = new THREE.Mesh(new THREE.TorusGeometry(3.03, .012, 8, 160), new THREE.MeshBasicMaterial({ color: 0x9cc0ff, toneMapped: false }));
stageEdge.rotation.x = Math.PI / 2; stageEdge.position.y = .065; scene.add(stageEdge);
const stageInner = new THREE.Mesh(new THREE.TorusGeometry(1.5, .006, 6, 120), new THREE.MeshBasicMaterial({ color: 0x6f94ff, transparent: true, opacity: .5, toneMapped: false }));
stageInner.rotation.x = Math.PI / 2; stageInner.position.y = .065; scene.add(stageInner);

// soft contact shadow under the figure
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c); })();
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
blob.rotation.x = -Math.PI / 2; blob.position.y = .02; scene.add(blob);

// ================= drifting dust =================
const dust = (() => {
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++){ const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 30;
    pos[i*3] = Math.cos(a) * r; pos[i*3+1] = Math.random() * 12; pos[i*3+2] = Math.sin(a) * r; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xa9c4ff, size: .045, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
})();
scene.add(dust);

// ================= the figure (built from simple shapes, animated in code) =================
const fig = new THREE.Group(); scene.add(fig);
const skin = new THREE.MeshStandardMaterial({ color: 0x4a5366, roughness: .45, metalness: .2 });
const cloth = new THREE.MeshStandardMaterial({ color: 0x2c3342, roughness: .7, metalness: .1 });
const cap = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 20), m);
const add = (parent, mesh, x, y, z, rz = 0, rx = 0) => { mesh.position.set(x, y, z); mesh.rotation.z = rz; mesh.rotation.x = rx; parent.add(mesh); return mesh; };
[-1, 1].forEach(s => { add(fig, cap(.078, .5, cloth), s * .1, .46, 0, s * .03);       // legs
  add(fig, cap(.07, .08, cloth), s * .1, .06, .04, 0, Math.PI / 2); });              // feet
add(fig, cap(.16, .12, cloth), 0, .95, 0, Math.PI / 2).scale.set(1, 1, .8);          // hips
const chest = new THREE.Group(); chest.position.y = 1.05; fig.add(chest);
{ const prof = [[.0,-.12],[.13,-.12],[.15,-.05],[.135,.05],[.15,.16],[.19,.3],[.2,.36],[.16,.42],[.06,.45],[0,.45]].map(([x, y]) => new THREE.Vector2(x, y));
  add(chest, new THREE.Mesh(new THREE.LatheGeometry(prof, 40), cloth), 0, 0, 0).scale.set(1.08, 1, .7); }       // torso
const shoulders = new THREE.Group(); shoulders.position.y = .38; chest.add(shoulders);
[-1, 1].forEach(s => { const arm = new THREE.Group(); arm.position.set(s * .24, 0, 0); arm.rotation.z = s * .1; shoulders.add(arm);
  add(arm, cap(.058, .26, cloth), 0, -.17, 0); const fore = new THREE.Group(); fore.position.y = -.33; fore.rotation.x = -.08; arm.add(fore);
  add(fore, cap(.05, .24, skin), 0, -.15, 0); add(fore, new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12), skin), 0, -.32, .01); });
add(shoulders, new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, .1, 16), skin), 0, .06, 0);
const head = new THREE.Group(); head.position.y = .17; shoulders.add(head);
add(head, new THREE.Mesh(new THREE.SphereGeometry(.105, 32, 24), skin), 0, .08, 0).scale.set(.92, 1.12, 1);
add(head, new THREE.Mesh(new THREE.SphereGeometry(.112, 32, 16, 0, Math.PI * 2, 0, Math.PI * .55), cloth), 0, .1, -.012).scale.set(.98, 1.1, 1.06); // hair
const tail = add(head, cap(.05, .16, cloth), 0, .02, -.1, 0, .25); // ponytail

// ================= the rings of screens =================
// two tightly packed rings, stacked like a stadium; each ring's screens nearly touch
const TILT = THREE.MathUtils.degToRad(60);
const COUNTS = [14, 15];
CASES.forEach((c, i) => { c.ring = i < 14 ? 0 : 1; });
const RINGS = [];
{ let R = 5, y = .45;
  COUNTS.forEach((n, ri) => { const step = Math.PI * 2 / n, w = step * R * .95, h = w / 1.6;
    RINGS.push({ R, y, n, step, w, h, dir: ri % 2 ? -1 : 1 }); R += h * Math.sin(TILT) + .14; y += h * Math.cos(TILT) + .06; }); }
const LAST = RINGS[RINGS.length - 1];
const panels = [], rings = [];
const maxAniso = renderer.capabilities.getMaxAnisotropy();

function panelGeo(R, w, h){
  const g = new THREE.BufferGeometry(), segs = 20, pos = [], uv = [], idx = [], arc = w / R;
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= segs; i++){
    const u = i / segs, v = j, a = (u - .5) * arc, r = R + v * h * Math.sin(TILT);
    pos.push(r * Math.sin(a), v * h * Math.cos(TILT), -r * Math.cos(a)); uv.push(u, v);
  }
  for (let i = 0; i < segs; i++){ const a = i, b = i + 1, c = i + segs + 1, d = i + segs + 2; idx.push(a, b, d, a, d, c); }
  g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

function buildRings(){
  RINGS.forEach((cfg, ri) => {
    const items = CASES.filter(c => c.ring === ri), { step, w, h } = cfg;
    const group = new THREE.Group(); group.position.y = cfg.y; group.rotation.y = ri * .7; scene.add(group);
    const ring = { ...cfg, group, h, midY: cfg.y + h * Math.cos(TILT) / 2, cruise: cfg.dir * (reduce ? .02 : .055), boost: reduce ? 0 : cfg.dir * (2.2 - ri * .3), free: 0, panels: [] };
    const geo = panelGeo(cfg.R, w, h);
    items.forEach((c, k) => {
      const cv = drawScreen(document.createElement('canvas'), c, 640, 400);
      c.thumb = cv;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
      const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, opacity: 0, fog: false, toneMapped: false });
      const pivot = new THREE.Group(); pivot.rotation.y = -k * step; group.add(pivot);
      const mesh = new THREE.Mesh(geo, mat); pivot.add(mesh);
      mesh.userData = { c, ring, delay: reduce ? 0 : .35 + ri * .3 + k * .06, dim: 1 };
      panels.push(mesh); ring.panels.push(mesh);
    });
    rings.push(ring);
  });
}

// ================= layout: fit the whole outer ring in frame (phones included) =================
let W = 1, H = 1, topH = 30;
function resize(){
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.fov = W < H ? 52 : 40; camera.updateProjectionMatrix();
  const outer = LAST.R + LAST.h * Math.sin(TILT) + (W < H ? .5 : .35);
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  topH = outer / (t * Math.min(camera.aspect, 1)) + LAST.y + LAST.h * Math.cos(TILT);
}
addEventListener('resize', resize); resize();

// ================= scroll-driven camera: from straight above his head, curving down to his side =================
const target = new THREE.Vector3(), camPos = new THREE.Vector3();
let prog = 0, progS = 0;
const track = $('#track');
function readScroll(){ const max = track.offsetHeight - innerHeight; prog = max > 0 ? clamp(scrollY / max, 0, 1) : 0; }
addEventListener('scroll', readScroll, { passive: true }); readScroll(); progS = prog;

function placeCamera(p){
  const s = ease(clamp(p / .92, 0, 1));
  const elev = THREE.MathUtils.degToRad(lerp(89.4, 7, s));
  const az = lerp(0, .78, s);
  const endR = W < H ? 3.0 : 2.75;
  const r = Math.exp(lerp(Math.log(topH), Math.log(endR), s));
  // at the end the figure sits to one side and the view opens onto the far rings and the mountain
  const side = smooth(.35, 1, s) * (W < H ? .35 : .8);
  target.set(Math.cos(az) * side, lerp(0, 1.55, smooth(0, 1, s)), -Math.sin(az) * side);
  camPos.set(Math.sin(az) * Math.cos(elev) * r, Math.sin(elev) * r, Math.cos(az) * Math.cos(elev) * r).add(target);
  camera.position.copy(camPos);
  camera.lookAt(target);
}

// ================= pointer: hover card, drag a ring, click to open =================
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let pointer = null, hovered = null, drag = null, speedK = 1, overlayOpen = false;
const tip = $('#tip');
function pick(x, y){ ndc.set(x / W * 2 - 1, -(y / H) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(panels, false).find(h => h.object.material.opacity > .5); return hit || null; }
function toScreen(v){ const p = v.clone().project(camera); return new THREE.Vector2((p.x + 1) / 2 * W, (1 - p.y) / 2 * H); }

canvas.addEventListener('pointermove', e => {
  pointer = { x: e.clientX, y: e.clientY };
  if (!drag) return;
  const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.lx = e.clientX; drag.ly = e.clientY;
  if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
  // how far (in pixels) the grabbed point moves on screen per radian of ring turn; project the drag onto that
  const pw = drag.ring.group.localToWorld(drag.local.clone()), eps = .02;
  const s0 = toScreen(pw), s1 = toScreen(pw.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, eps));
  const T = s1.sub(s0).divideScalar(eps), len2 = Math.max(T.lengthSq(), 900);
  const dTheta = (dx * T.x + dy * T.y) / len2;
  drag.ring.group.rotation.y += dTheta;
  const now = performance.now(), dt = Math.max((now - drag.lt) / 1000, 1e-3); drag.lt = now;
  drag.vel = lerp(drag.vel, dTheta / dt, .35);
});
canvas.addEventListener('pointerdown', e => {
  if (overlayOpen) return;
  const hit = pick(e.clientX, e.clientY); if (!hit) return;
  const ring = hit.object.userData.ring;
  drag = { ring, mesh: hit.object, local: ring.group.worldToLocal(hit.point.clone()), sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), vel: 0, moved: false };
  ring.free = 0; ring.boost = 0;
  canvas.setPointerCapture(e.pointerId);
});
function endDrag(e){
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.moved && e.type === 'pointerup') openCase(d.mesh.userData.c.i);
  else d.ring.free = clamp(d.vel, -6, 6) - d.ring.cruise * speedK;
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', () => { if (!drag) pointer = null; });

function updateHover(){
  let h = null;
  if (pointer && !overlayOpen && matchMedia('(hover: hover)').matches) { const hit = drag ? { object: drag.mesh } : pick(pointer.x, pointer.y); h = hit ? hit.object : null; }
  if (h !== hovered){
    hovered = h; canvas.style.cursor = h ? (drag ? 'grabbing' : 'pointer') : '';
    if (h){ const c = h.userData.c; tip.querySelector('.n').textContent = `${c.n} — ${c.kind}`; tip.querySelector('.t').textContent = c.title; tip.querySelector('.l').textContent = c.line; }
    tip.classList.toggle('on', !!h);
  }
  if (h && pointer){ const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = pointer.x + 18, y = pointer.y + 18; if (x + tw > W - 10) x = pointer.x - tw - 18; if (y + th > H - 10) y = pointer.y - th - 18;
    tip.style.transform = ''; tip.style.left = x + 'px'; tip.style.top = y + 'px'; }
}

// ================= case viewer =================
const caseEl = $('#case'), caseIn = caseEl.querySelector('.case-in'), shot = $('#caseShot');
let current = -1, lastFocus = null;
function words(el, text, base){ el.innerHTML = ''; text.split(' ').forEach((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w;
  s.style.transitionDelay = (base + i * .06) + 's'; el.append(s, ' '); }); }
function fill(i){
  const c = CASES[i]; current = i;
  drawScreen(shot, c, 1280, 800);
  const meta = $('#caseMeta'); meta.textContent = `${c.n} — ${c.kind}`; meta.className = 'meta fx'; meta.style.transitionDelay = '.15s';
  words($('#caseTitle'), c.title, .3);
  const line = $('#caseLine'); line.textContent = c.line; line.className = 'line fx'; line.style.transitionDelay = (.4 + c.title.split(' ').length * .06) + 's';
  const body = $('#caseBody'); body.innerHTML = '';
  c.body.forEach((t, k) => { const p = document.createElement('p'); p.className = 'fx'; p.textContent = t; p.style.transitionDelay = (.65 + k * .14) + 's'; body.append(p); });
  const tags = $('#caseTags'); tags.innerHTML = c.tags.map(t => `<li>${t}</li>`).join(''); tags.className = 'tags fx'; tags.style.transitionDelay = (.75 + c.body.length * .14) + 's';
  $('#caseCount').textContent = `${c.n} / ${String(CASES.length).padStart(2, '0')}`;
  caseIn.classList.remove('go'); void caseIn.offsetWidth; requestAnimationFrame(() => caseIn.classList.add('go'));
}
function show(el){ el.hidden = false; overlayOpen = true; tip.classList.remove('on'); hovered = null; document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => el.classList.add('on')); }
function hide(el){ el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 450); }
function openCase(i){ lastFocus = document.activeElement; if (!$('#all').hidden) hide($('#all')); fill(i); show(caseEl); $('#caseClose').focus({ preventScroll: true }); }
function closeAll(){ hide(caseEl); hide($('#all')); overlayOpen = false; document.body.style.overflow = ''; lastFocus?.focus?.({ preventScroll: true }); }
const step = d => fill((current + d + CASES.length) % CASES.length);
$('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
$('#caseClose').onclick = closeAll; $('#allClose').onclick = closeAll;
addEventListener('keydown', e => {
  if (e.key === 'Escape' && overlayOpen) closeAll();
  if (!caseEl.hidden && caseEl.classList.contains('on')){ if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }
});

// ================= all works grid =================
function openAll(){
  lastFocus = document.activeElement;
  const grid = $('#grid');
  if (!grid.children.length) grid.innerHTML = CASES.map((c, i) => `<li style="transition-delay:${Math.min(i * .03, .6)}s"><button type="button" data-i="${i}" aria-label="${c.n} ${c.title}: ${c.line}"><img alt="" src="${c.thumb.toDataURL('image/jpeg', .85)}"></button></li>`).join('');
  grid.onclick = e => { const b = e.target.closest('button'); if (b) openCase(+b.dataset.i); };
  show($('#all')); $('#allClose').focus({ preventScroll: true });
}
$('#allPill').onclick = openAll; $('#menuAll').onclick = () => { closeMenu(); openAll(); };

// ================= menu =================
const menuBtn = $('#menuBtn'), menu = $('#menu');
function closeMenu(){ menu.classList.remove('on'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.onclick = e => { e.stopPropagation(); const on = !menu.classList.contains('on'); menu.classList.toggle('on', on); menuBtn.setAttribute('aria-expanded', String(on)); };
menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
document.addEventListener('click', e => { if (!e.target.closest('#menu')) closeMenu(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

$('#yr').textContent = new Date().getFullYear();
$('#toTopLink').onclick = e => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); };

// ================= résumé: items glide in as they enter =================
const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); rio.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.rv').forEach(el => rio.observe(el));

// ================= main loop =================
const clock = new THREE.Clock();
let t0 = 0, glance = { yaw: 0, pitch: 0, ty: 0, tp: 0, next: 3 };
const hero = $('#hero'), hint = $('#hint'), heroLinks = $('#heroLinks'), allPill = $('#allPill'), resume = $('#resume');

function frame(){
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, since = t - t0;

  progS = lerp(progS, prog, reduce ? 1 : 1 - Math.pow(.001, dt));
  placeCamera(progS);

  // world reveal and hero fade
  const reveal = smooth(.08, .6, progS);
  sky.material.uniforms.uReveal.value = reveal; sky.material.uniforms.uTime.value = t;
  sky.position.copy(camera.position);
  scene.fog.color.copy(VOID).lerp(HORIZON, reveal); scene.background.copy(scene.fog.color);
  hemi.intensity = lerp(.12, .7, reveal); rim.intensity = lerp(1.2, 5, reveal); rim2.intensity = 2.2 * reveal; fillLight.intensity = lerp(.25, .9, reveal);
  top.intensity = lerp(2.5, 1.5, reveal);
  ripples.material.uniforms.uTime.value = t; ripples.material.uniforms.uOpacity.value = lerp(1, .35, reveal);
  dust.material.opacity = .55 * reveal; dust.rotation.y = t * .012; dust.position.y = Math.sin(t * .15) * .4;
  hero.style.opacity = String(1 - smooth(0, .12, progS)); hint.style.opacity = String(1 - smooth(0, .05, progS));
  heroLinks.style.opacity = hero.style.opacity;
  const resTop = resume.getBoundingClientRect().top;
  allPill.classList.toggle('off', resTop < innerHeight * .6);
  document.body.classList.toggle('solid-top', resTop < 90);
  floorGlow.material.uniforms.uOpacity.value = 1 - .8 * reveal;

  // figure: breathing and an occasional glance
  if (!reduce){
    const b = Math.sin(t * 1.35);
    chest.scale.set(1 + b * .012, 1 + b * .01, 1 + b * .018); shoulders.position.y = .38 + b * .006;
    glance.next -= dt;
    if (glance.next <= 0){ const look = Math.random() < .65; glance.ty = look ? (Math.random() - .5) * 1.3 : 0; glance.tp = look ? (Math.random() - .4) * .25 : 0; glance.next = 2.5 + Math.random() * 4; }
    glance.yaw = lerp(glance.yaw, glance.ty, 1 - Math.pow(.04, dt)); glance.pitch = lerp(glance.pitch, glance.tp, 1 - Math.pow(.04, dt));
    head.rotation.y = glance.yaw; head.rotation.x = glance.pitch; tail.rotation.x = .25 - glance.pitch * .5 + Math.sin(t * 1.35) * .02;
  }

  // rings: spin up, settle into a slow turn; hover slows them almost to a stop
  updateHover();
  speedK = lerp(speedK, hovered ? .04 : 1, 1 - Math.pow(.02, dt));
  for (const r of rings){
    r.boost *= Math.pow(.25, dt); r.free *= Math.pow(.3, dt);
    if (!drag || drag.ring !== r) r.group.rotation.y += (r.cruise * speedK + r.boost + r.free) * dt;
    for (const m of r.panels){
      const k = ease(clamp((since - m.userData.delay) / 1.1, 0, 1));
      m.material.opacity = k; m.position.y = (1 - k) * -.9;
      const want = hovered ? (m === hovered ? 1.15 : .32) : 1;
      m.userData.dim = lerp(m.userData.dim, want, 1 - Math.pow(.01, dt)); m.material.color.setScalar(m.userData.dim);
    }
  }

  if (resTop > 0) renderer.render(scene, camera); // the résumé covers the canvas once it reaches the top
  requestAnimationFrame(frame);
}

// fonts first (the screens are drawn with them), then build and start
Promise.all([document.fonts.load('600 40px Geist'), document.fonts.load('500 15px Geist'), document.fonts.load('italic 27px "Instrument Serif"')])
  .catch(() => {}).then(() => {
    buildRings(); placeCamera(progS);
    t0 = clock.getElapsedTime();
    document.body.classList.add('ready');
    requestAnimationFrame(frame);
  });
