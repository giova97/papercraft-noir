// Estudio de render: reproduce una escena con tiempo determinista para exportarla
// fotograma a fotograma (scripts/render.mjs) o previsualizarla en tiempo real.
//   render.html?scene=bigoni-e01            -> previsualización en bucle
//   render.html?scene=bigoni-e01&capture    -> espera órdenes de scripts/render.mjs
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { buildScene } from './scene.js';
import { NoirShader } from './post.js';
import './cutouts-garage.js';
import './cutouts-maniqui.js';
import { makeCameraCurve } from './camera-curve.js';

const params = new URLSearchParams(location.search);
const sceneId = params.get('scene') || 'bigoni-e01';
const capture = params.has('capture');
const $ = (s) => document.querySelector(s);

const manifest = await fetch(`./scenes/${sceneId}.json`).then((r) => r.json());
const R = { width: 1920, height: 1080, fps: 30, duration: 8, fade: 0.6, fadeColor: '#0A0C08', ...manifest.render };

// ---------- Renderer de tamaño fijo ----------
const stage = $('#stage');
stage.style.width = R.width + 'px';
stage.style.height = R.height + 'px';
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(R.width, R.height, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
stage.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(R.fadeColor);
scene.fog = new THREE.FogExp2(0x0a0c08, 0.015);
const camera = new THREE.PerspectiveCamera(manifest.camera?.fov ?? 35, R.width / R.height, 0.1, 80);

// ---------- Luces globales ----------
const Lc = manifest.lights || {};
if (Lc.hemi) scene.add(new THREE.HemisphereLight(Lc.hemi.sky, Lc.hemi.ground, Lc.hemi.intensity));
function shadowed(light, radius, size = 2048) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.radius = radius ?? 4;
  light.shadow.bias = -0.0007;
  return light;
}
if (Lc.key) {
  const k = shadowed(new THREE.SpotLight(Lc.key.color, Lc.key.intensity, 40, 0.62, 0.95, 1.2), Lc.key.radius);
  k.position.set(...Lc.key.position); k.target.position.set(...Lc.key.target);
  k.shadow.camera.near = 4; k.shadow.camera.far = 30;
  scene.add(k, k.target);
}
if (Lc.sun) {
  const d = shadowed(new THREE.DirectionalLight(Lc.sun.color, Lc.sun.intensity), Lc.sun.radius);
  d.position.set(...Lc.sun.position); d.target.position.set(...Lc.sun.target);
  Object.assign(d.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  scene.add(d, d.target);
}

// ---------- Postproceso ----------
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(R.width, R.height, { type: THREE.HalfFloatType, samples: 4 }));
composer.setPixelRatio(1);
composer.setSize(R.width, R.height);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(R.width, R.height), 0.42, 0.5, 0.88));
composer.addPass(new OutputPass());
const noir = new ShaderPass(NoirShader);
noir.uniforms.uResolution.value.set(R.width, R.height);
noir.uniforms.uMono.value = manifest.grade === 'mentecero' ? 1 : 0;
noir.uniforms.uVignette.value = 1.12;
composer.addPass(noir);

// ---------- Escena ----------
const items = await buildScene(scene, manifest);

// ---------- Textos (los pone el motor, nunca la IA) ----------
const ov = manifest.overlay || {};
$('#plate').textContent = ov.plate || '';
$('#tag').textContent = ov.tag || '';
$('#tag').hidden = !ov.tag;
const words = [];
for (const line of ov.lines || []) {
  const el = document.createElement('span'); el.className = 'line';
  for (const w of line) {
    const sp = document.createElement('span');
    sp.className = 'w' + (w.hl ? ' hl' : '');
    sp.textContent = w.w;
    el.appendChild(sp); el.append(' ');
    words.push(sp);
  }
  $('#phrase').appendChild(el);
}
try { await document.fonts.ready; } catch { /* sin fuentes */ }

// ---------- Animación determinista ----------
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const keys = manifest.camera?.keys || [{ t: 0, pos: [0, 1, 12], look: [0, -1, -1] }];
const vA = new THREE.Vector3();

const camCurve = makeCameraCurve(keys);

function cameraAt(t) {
  const c = camCurve(t);
  camera.position.fromArray(c.pos);
  const look = vA.fromArray(c.look);
  const sw = manifest.camera?.sway ?? 0;
  camera.position.x += Math.sin(t * 0.9) * sw; camera.position.y += Math.sin(t * 1.3 + 1) * sw * 0.6;
  camera.lookAt(look);
  camera.rotation.z += Math.sin(t * 0.37) * 0.003;
}

function lightsAt(t) {
  for (const L of items.lights.list) {
    if (L.type === 'police-red' || L.type === 'police-blue') {
      // estrobo: doble destello alternando rojo/azul cada 0,35 s
      const cyc = ((t / 0.7) + (L.phase || 0)) % 1;
      const on = (cyc < 0.12 || (cyc > 0.2 && cyc < 0.32)) ? 1 : 0.04;
      L.light.intensity = L.base * on;
      if (L.glow) L.glow.material.color.setScalar(on > 0.5 ? 1 : 0.15).multiply(new THREE.Color(L.light.color));
    } else if (L.type === 'tube') {
      // fluorescente con parpadeos ocasionales
      const slot = Math.floor(t * 14 + (L.phase || 0) * 100);
      const bad = hash(slot) > 0.93 ? 0.25 + hash(slot + 3) * 0.4 : 1;
      L.light.intensity = L.base * bad * (0.97 + 0.03 * Math.sin(t * 100));
    } else if (L.type === 'lamp') {
      L.light.intensity = L.base * (0.97 + 0.03 * Math.sin(t * 3.3));
    }
  }
  for (const s of items.swings) s.pivot.rotation.z = Math.sin(t * s.speed * 2) * s.amp;
}

function overlayAt(t, showText) {
  $('#text').style.visibility = showText ? 'visible' : 'hidden';
  const start = ov.start ?? 1, gap = ov.wordGap ?? 0.3;
  words.forEach((w, i) => {
    const k = Math.min(1, Math.max(0, (t - start - i * gap) / 0.28));
    w.style.opacity = String(k);
    w.style.transform = `translateY(${(1 - ease(k)) * 22}px)`;
  });
  const fadeIn = Math.min(1, t / R.fade), fadeOut = Math.min(1, (R.duration - t) / R.fade);
  $('#fade').style.opacity = String(1 - Math.max(0, Math.min(fadeIn, fadeOut)));
  const head = Math.min(1, Math.max(0, (t - 0.4) / 0.6));
  $('#plate').style.opacity = String(head); $('#tag').style.opacity = String(head);
}

let lastT = 0;
function renderAt(t, showText = true) {
  const dt = Math.max(1 / R.fps, t - lastT); lastT = t;
  items.time.value = t;
  cameraAt(t);
  lightsAt(t);
  noir.uniforms.uTime.value = t;
  composer.render(dt);
  overlayAt(t, showText);
}

// ---------- Modos ----------
if (capture) {
  window.__studio = {
    info: { ...R, file: manifest.file || sceneId, frames: Math.round(R.duration * R.fps) },
    async frame(i, showText) {
      renderAt(i / R.fps, showText);
      await new Promise((r) => requestAnimationFrame(() => r()));
      return true;
    },
    setText(show) { $('#text').style.visibility = show ? 'visible' : 'hidden'; },
  };
  window.__studioReady = true;
} else {
  const fit = () => { const s = Math.min(innerWidth / R.width, innerHeight / R.height); stage.style.transform = `scale(${s})`; };
  addEventListener('resize', fit); fit();
  const t0 = performance.now();
  const loop = () => {
    const t = ((performance.now() - t0) / 1000) % R.duration;
    renderAt(t, !params.has('clean'));
    $('#hud').textContent = `${sceneId} · ${t.toFixed(2)} s`;
    requestAnimationFrame(loop);
  };
  loop();
}
