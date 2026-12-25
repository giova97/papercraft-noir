import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { buildScene } from './scene.js';
import { NoirShader } from './post.js';
import './style.css';

const $ = (s) => document.querySelector(s);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);

// ---------- Renderer ----------
const app = $('#app');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('capture') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050608);
scene.fog = new THREE.FogExp2(0x07090d, 0.018);

const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 80);

// ---------- Luces ----------
// Ambiente nocturno muy bajo
scene.add(new THREE.HemisphereLight(0x52627e, 0x120c08, 0.55));

// Luz clave frontal suave: hace que cada capa proyecte su sombra sobre la de detrás
const key = new THREE.SpotLight(0xc9d2e6, 70, 40, 0.62, 0.95, 1.2);
key.position.set(5.5, 6.5, 11);
key.target.position.set(-0.5, -0.5, -2);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.radius = 7;
key.shadow.blurSamples = 16;
key.shadow.bias = -0.0006;
key.shadow.camera.near = 4; key.shadow.camera.far = 30;
scene.add(key, key.target);

// Luna a través de la ventana: dibuja la persiana en el suelo
const moon = new THREE.DirectionalLight(0x9db4ff, 16);
moon.position.set(15.4, 20.6, -20.2);
moon.target.position.set(0.2, -3, 0.6);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.radius = 2.5;
moon.shadow.bias = -0.0008;
Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 45 });
scene.add(moon, moon.target);

// ---------- Lluvia (detrás de la ventana) ----------
function makeRain() {
  const N = 700;
  const pos = new Float32Array(N * 6);
  const speed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = Math.random() * 12 - 3, y = Math.random() * 9 - 3, z = -5 - Math.random() * 2.6;
    pos.set([x, y, z, x - 0.05, y - 0.35, z], i * 6);
    speed[i] = 9 + Math.random() * 5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0x9fb8d0, transparent: true, opacity: 0.32, depthWrite: false });
  const lines = new THREE.LineSegments(geo, mat);
  scene.add(lines);
  return {
    lines,
    update(dt) {
      const p = geo.attributes.position.array;
      for (let i = 0; i < N; i++) {
        const d = speed[i] * dt, o = i * 6;
        p[o + 1] -= d; p[o + 4] -= d; p[o] -= d * 0.14; p[o + 3] -= d * 0.14;
        if (p[o + 1] < -3.2) { const x = Math.random() * 12 - 3, y = 6; p[o] = x; p[o + 1] = y; p[o + 3] = x - 0.05; p[o + 4] = y - 0.35; }
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------- Postproceso ----------
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.5, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const noir = new ShaderPass(NoirShader);
composer.addPass(noir);

// ---------- Cámara: planos y parallax ----------
const SHOTS = {
  general:   { pos: [0, 1.5, 12.8], look: [0, -1.25, -1.0], label: 'Plano general' },
  pistas:    { pos: [-0.6, -1.35, 8.2], look: [0.3, -2.7, -0.4], label: 'Las pistas' },
  tablon:    { pos: [-2.4, 1.0, 7.6], look: [-4.3, 0.9, -4.3], label: 'El tablón' },
  detective: { pos: [-1.2, 0.3, 8.4], look: [-4.6, -0.4, 1.0], label: 'El detective' },
  ventana:   { pos: [2.2, -0.2, 8.0], look: [2.8, 0.6, -4.6], label: 'La ventana' },
};
const TOUR = ['general', 'pistas', 'detective', 'tablon', 'ventana'];
const cam = {
  pos: new THREE.Vector3(...SHOTS.general.pos), look: new THREE.Vector3(...SHOTS.general.look),
  from: null, to: SHOTS.general, t: 1, dur: 3.2,
  pointer: new THREE.Vector2(), smooth: new THREE.Vector2(),
  tour: !reduceMotion, tourIdx: 0, tourClock: 0,
};
camera.position.copy(cam.pos);

function goShot(name, { fromTour = false } = {}) {
  const s = SHOTS[name]; if (!s) return;
  cam.from = { pos: cam.pos.clone(), look: cam.look.clone() };
  cam.to = s; cam.t = 0; cam.dur = reduceMotion ? 0.01 : 3.4;
  if (!fromTour) setTour(false);
  document.querySelectorAll('[data-shot]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shot === name)));
  $('#shot-name').textContent = s.label;
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

addEventListener('pointermove', (e) => {
  cam.pointer.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
});
addEventListener('pointerleave', () => cam.pointer.set(0, 0));

// ---------- Estado de efectos ----------
const fx = { rain: true, grain: true, swing: !reduceMotion, letterbox: false };
let flash = 0, nextBolt = 4 + Math.random() * 5, boltSeq = [];

function bolt() {
  // doble destello irregular
  boltSeq = [{ t: 0, v: 1 }, { t: 0.07, v: 0.15 }, { t: 0.16, v: 0.85 }, { t: 0.3, v: 0.05 }, { t: 0.42, v: 0.45 }, { t: 0.9, v: 0 }];
  boltSeq.start = clock.elapsedTime;
}
function boltValue(t) {
  if (!boltSeq.length) return 0;
  const k = t - boltSeq.start;
  for (let i = 0; i < boltSeq.length - 1; i++) {
    const a = boltSeq[i], b = boltSeq[i + 1];
    if (k >= a.t && k < b.t) return a.v + (b.v - a.v) * ((k - a.t) / (b.t - a.t));
  }
  return 0;
}

// ---------- Interfaz ----------
function setTour(on) {
  cam.tour = on; cam.tourClock = 0;
  $('#tour').setAttribute('aria-pressed', String(on));
}
document.querySelectorAll('[data-shot]').forEach((b) => b.addEventListener('click', () => goShot(b.dataset.shot)));
$('#tour').addEventListener('click', () => { setTour(!cam.tour); if (cam.tour) { cam.tourIdx = (cam.tourIdx + 1) % TOUR.length; goShot(TOUR[cam.tourIdx], { fromTour: true }); } });
document.querySelectorAll('[data-fx]').forEach((b) => {
  b.setAttribute('aria-pressed', String(fx[b.dataset.fx]));
  b.addEventListener('click', () => { fx[b.dataset.fx] = !fx[b.dataset.fx]; b.setAttribute('aria-pressed', String(fx[b.dataset.fx])); if (b.dataset.fx === 'rain' && fx.rain) bolt(); });
});
$('#bolt').addEventListener('click', bolt);
addEventListener('keydown', (e) => {
  const i = Number(e.key) - 1;
  if (i >= 0 && i < TOUR.length) goShot(TOUR[i]);
  if (e.key === ' ') { e.preventDefault(); $('#tour').click(); }
  if (e.key.toLowerCase() === 'r') bolt();
});

// Grabar clip: solo fuera del visor incrustado (allí las descargas están bloqueadas)
const embedded = (() => { try { return window.self !== window.top; } catch { return true; } })();
const recBtn = $('#rec');
if (embedded || !('MediaRecorder' in window)) recBtn.hidden = true;
recBtn.addEventListener('click', () => {
  const stream = renderer.domElement.captureStream(30);
  const type = ['video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12e6 });
  const chunks = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.onstop = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
    a.download = `papercraft-noir-${Date.now()}.webm`; a.click();
    recBtn.textContent = 'Grabar 10 s'; recBtn.disabled = false;
  };
  rec.start(); recBtn.textContent = 'Grabando…'; recBtn.disabled = true;
  setTimeout(() => rec.stop(), 10000);
});

// ---------- Tamaño ----------
let items = null;
function resize() {
  const w = app.clientWidth, h = app.clientHeight;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloom.setSize(w, h);
  camera.aspect = w / h;
  // en pantallas estrechas abrimos el plano para que quepa la escena
  camera.fov = w / h < 1 ? 52 : w / h < 1.4 ? 42 : 35;
  camera.updateProjectionMatrix();
  noir.uniforms.uResolution.value.set(w, h);
  if (items?.frame) items.frame.scale.x = Math.max(1, (w / h) / (16 / 9));
}
addEventListener('resize', resize);

// ---------- Bucle ----------
// reloj propio (THREE.Clock está obsoleto)
const clock = {
  elapsedTime: 0, last: 0,
  start() { this.last = performance.now(); this.elapsedTime = 0; },
  getDelta() { const n = performance.now(); const d = (n - this.last) / 1000; this.last = n; this.elapsedTime += d; return d; },
};
let rain = null;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  items.time.value = t;

  // cámara
  if (cam.tour) {
    cam.tourClock += dt;
    if (cam.tourClock > 9) { cam.tourClock = 0; cam.tourIdx = (cam.tourIdx + 1) % TOUR.length; goShot(TOUR[cam.tourIdx], { fromTour: true }); }
  }
  if (cam.t < 1) {
    cam.t = Math.min(1, cam.t + dt / cam.dur);
    const k = ease(cam.t);
    cam.pos.lerpVectors(cam.from.pos, new THREE.Vector3(...cam.to.pos), k);
    cam.look.lerpVectors(cam.from.look, new THREE.Vector3(...cam.to.look), k);
  }
  const damp = 1 - Math.exp(-dt * 2.2);
  cam.smooth.lerp(cam.pointer, damp);
  // "respiración" de dolly lenta
  const breathe = reduceMotion ? 0 : Math.sin(t * 0.21) * 0.45;
  const dir = new THREE.Vector3().subVectors(cam.look, cam.pos).normalize();
  camera.position.copy(cam.pos)
    .addScaledVector(dir, breathe)
    .add(new THREE.Vector3(cam.smooth.x * 0.95, cam.smooth.y * 0.5, 0));
  camera.lookAt(cam.look.x + cam.smooth.x * 0.12, cam.look.y + cam.smooth.y * 0.08, cam.look.z);
  camera.rotation.z += Math.sin(t * 0.37) * 0.004;

  // bombilla: péndulo + parpadeo
  for (const s of items.swings) s.pivot.rotation.z = fx.swing ? Math.sin(t * s.speed * 2) * s.amp + Math.sin(t * 1.7) * s.amp * 0.12 : 0;
  if (items.lights.bulb) {
    const fl = Math.sin(t * 31) * Math.sin(t * 7.3) > 0.93 ? 0.35 : 1;
    items.lights.bulb.intensity = 26 * fl * (0.96 + 0.04 * Math.sin(t * 50));
    items.bulbGlow.material.color.setScalar(fl > 0.5 ? 1 : 0.5);
  }
  if (items.lights.lamp) items.lights.lamp.intensity = 9 * (0.97 + 0.03 * Math.sin(t * 3.3));

  // lluvia y rayos
  rain.lines.visible = fx.rain;
  if (fx.rain) {
    rain.update(dt);
    nextBolt -= dt;
    if (nextBolt < 0 && !reduceMotion) { bolt(); nextBolt = 8 + Math.random() * 10; }
  }
  flash = boltValue(t);
  moon.intensity = 16 + flash * 45;
  const sky = items.byId['cielo'];
  if (sky) sky.material.emissiveIntensity = 0.55 + flash * 1.6;

  items.smoke?.update(t);

  noir.uniforms.uTime.value = t;
  noir.uniforms.uGrain.value = fx.grain ? 0.085 : 0;
  noir.uniforms.uAberration.value = fx.grain ? 0.0005 : 0;
  noir.uniforms.uFlash.value = flash * 0.12;
  const lbTarget = fx.letterbox ? 0.11 : 0;
  noir.uniforms.uLetterbox.value += (lbTarget - noir.uniforms.uLetterbox.value) * damp * 2;

  if (params.has('moononly')) { scene.traverse((o) => { if (o.isLight && o !== moon) o.visible = false; }); }
  if (params.has('nopost')) renderer.render(scene, camera); else composer.render(dt);
  requestAnimationFrame(frame);
}

// ---------- Arranque ----------
async function start() {
  const bar = $('#load-bar'), label = $('#load-label');
  try {
    await Promise.race([document.fonts.load('40px "Special Elite"'), new Promise((r) => setTimeout(r, 2500))]);
  } catch { /* sin fuente, seguimos */ }
  const manifest = await fetch('./scene.json').then((r) => r.json());
  $('#title').textContent = manifest.title;
  $('#subtitle').textContent = manifest.subtitle;
  items = await buildScene(scene, manifest, (p, id) => {
    bar.style.transform = `scaleX(${p})`;
    label.textContent = `Recortando: ${id}`;
  });
  for (const id of (params.get('hide') || '').split(',')) if (items.byId[id]) items.byId[id].visible = false;
  rain = makeRain();
  resize();
  $('#loader').classList.add('done');
  document.body.classList.add('ready');
  goShot('general', { fromTour: true });
  cam.t = 1;
  if (cam.tour) setTour(true);
  if (params.has('shot')) goShot(params.get('shot'));
  if (params.has('bolt')) setTimeout(bolt, Number(params.get('bolt')) || 0);
  clock.start();
  frame();
}
start().catch((err) => {
  console.error(err);
  $('#load-label').textContent = 'No se pudo cargar la escena: ' + err.message;
});
