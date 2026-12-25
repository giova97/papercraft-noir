// Construye la escena a partir de public/scene.json.
import * as THREE from 'three';
import { paperize, fiberTexture, loadImage, trimAlpha } from './paper.js';
import { drawProcedural } from './cutouts.js';

const PPU = 190;        // píxeles de textura por metro de escena
const MAX_TEX = 2048;

// Inyecta el "aleteo" de papel en el vertex shader (y en los materiales de sombra,
// para que las sombras se muevan igual que el papel).
function addFlutter(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uAmp = uniforms.uAmp;
    shader.uniforms.uSpeed = uniforms.uSpeed;
    shader.uniforms.uPhase = uniforms.uPhase;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aFlex;
        uniform float uTime, uAmp, uSpeed, uPhase;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = uTime * uSpeed + uPhase;
        transformed.z += aFlex * uAmp * ( sin(position.x * 1.7 + ph) + 0.45 * sin(position.x * 4.1 - ph * 1.6 + position.y * 2.0) );
        transformed.y += aFlex * uAmp * 0.25 * sin(position.x * 2.3 + ph * 1.2);`);
  };
  material.customProgramCacheKey = () => 'flutter';
}

function flexAttribute(geo, type) {
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  const f = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    if (type === 'tape') f[i] = Math.sin(u * Math.PI);                 // fija por los dos extremos
    else if (type === 'hang') f[i] = Math.pow(1 - v, 1.6);              // fija arriba
    else if (type === 'coat') f[i] = Math.pow(Math.max(0, 0.55 - v) / 0.55, 2); // bajo de la gabardina
    else f[i] = 1;
  }
  geo.setAttribute('aFlex', new THREE.BufferAttribute(f, 1));
}

async function layerCanvas(L) {
  const [w, h] = L.size;
  let src = null;
  if (L.src) {
    src = await loadImage(L.src);
    if (src) src = trimAlpha(src);
  }
  const fromFile = !!src;
  if (!src) {
    const scale = Math.min(PPU, MAX_TEX / Math.max(w, h));
    src = drawProcedural(L.procedural || 'blank', w * scale, h * scale);
  }
  const edge = L.edge ?? 8;
  // Para los PNG externos escalamos el borde según la resolución de la imagen
  const edgePx = fromFile ? Math.round(edge * (src.width / (w * PPU))) : edge;
  const { canvas, pad } = paperize(src, { edge: edgePx, grain: L.grain ?? 0.13, seed: L.id.length * 13 + 5, pad: edge === 0 ? 0 : null });
  return { canvas, pad, inner: [src.width, src.height], fromFile };
}

export async function buildScene(scene, manifest, onProgress) {
  const fiber = fiberTexture();
  const floorY = manifest.floorY ?? -3;
  const time = { value: 0 };
  const items = { layers: [], flutter: [], swings: [], lights: { list: [] }, smoke: null, byId: {} };

  let done = 0;
  const total = manifest.layers.length;
  for (const L of manifest.layers) {
    const { canvas, pad, inner } = await layerCanvas(L);
    done++; onProgress?.(done / total, L.id);
    // deja respirar al hilo principal para que la barra de carga avance
    await new Promise((r) => setTimeout(r, 0));

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;

    let [w, h] = L.size;
    // Si viene de PNG y solo importa la altura, se respeta su proporción
    if (L.src && L.keepAspect !== false) w = h * (inner[0] / inner[1]);
    const W = w * (canvas.width / inner[0]);
    const H = h * (canvas.height / inner[1]);

    const flut = L.flutter;
    const seg = flut ? [48, 12] : [1, 1];
    const geo = new THREE.PlaneGeometry(W, H, seg[0], seg[1]);

    const bump = fiber.clone();
    bump.repeat.set(W / 1.4, H / 1.4);
    bump.needsUpdate = true;

    const mat = new THREE.MeshStandardMaterial({
      map: tex, alphaTest: 0.5, side: THREE.DoubleSide,
      roughness: 0.93, metalness: 0, bumpMap: bump, bumpScale: 0.6,
    });
    if (L.glow) { mat.emissive = new THREE.Color(0xffffff); mat.emissiveMap = tex; mat.emissiveIntensity = L.glow; }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = L.id;
    mesh.castShadow = L.cast ?? true;
    mesh.receiveShadow = L.receive ?? true;
    // material de profundidad con recorte alfa: la sombra tiene la forma exacta del papel
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    mesh.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: tex, alphaTest: 0.5 });

    if (flut) {
      flexAttribute(geo, flut.type);
      const u = { uTime: time, uAmp: { value: flut.amp ?? 0.1 }, uSpeed: { value: flut.speed ?? 1 }, uPhase: { value: Math.random() * 6 } };
      for (const m of [mat, mesh.customDepthMaterial, mesh.customDistanceMaterial]) addFlutter(m, u);
      items.flutter.push(u);
    }

    const [x, y, z] = L.position;
    const rot = (L.rotation || [0, 0, 0]).map(THREE.MathUtils.degToRad);
    let obj = mesh;

    if (L.kind === 'floor') {
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, floorY, z);
      mesh.castShadow = false;
    } else if (L.swing) {
      // pivote en la parte superior para que oscile como un péndulo
      const pivot = new THREE.Group();
      pivot.position.set(x, y + H / 2, z);
      mesh.position.set(0, -H / 2, 0);
      pivot.add(mesh);
      items.swings.push({ pivot, amp: THREE.MathUtils.degToRad(L.swing.amp), speed: L.swing.speed, phase: 0 });
      obj = pivot;
    } else {
      // el borde de papel añade un poco de altura; lo compensamos para apoyar en el suelo
      const yy = L.onFloor ? floorY + H / 2 - (pad / canvas.height) * H * 0.6 : y;
      mesh.position.set(x, yy, z);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
    }
    if (L.kind === 'frame') items.frame = mesh;
    scene.add(obj);
    items.layers.push(mesh);
    items.byId[L.id] = mesh;

    // luces asociadas a capas
    for (const LL of [].concat(L.light || [])) addLayerLight(LL, L, mesh, obj, H, scene, items);
    if (L.smoke) {
      // L.smoke = [u, v, dz]: posición de la brasa en coordenadas relativas del recorte (0..1, v hacia abajo)
      const base = new THREE.Vector3(mesh.position.x + (L.smoke[0] - 0.5) * w, mesh.position.y + (0.5 - L.smoke[1]) * h, z + (L.smoke[2] ?? 0.08));
      items.smoke = makeSmoke(scene, base, time);
    }
  }

  items.time = time;
  return items;
}

// Luces ligadas a una capa. offset = posición relativa al centro de la capa (para "bulb", al pivote).
function addLayerLight(LL, L, mesh, obj, H, scene, items) {
  const o = LL.offset || [0, 0, 0.2];
  const glowMesh = (color, r = 0.09) => new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color }));
  if (LL.type === 'lamp') {
    const p = new THREE.PointLight(0xffb066, 9, 6.5, 1.6);
    p.position.set(mesh.position.x + o[0], mesh.position.y + o[1], mesh.position.z + o[2]);
    scene.add(p);
    items.lights.lamp = p;
    items.lights.list.push({ type: 'lamp', light: p, base: 9 });
  } else if (LL.type === 'bulb') {
    const p = new THREE.PointLight(0xffd59a, 26, 15, 1.5);
    p.castShadow = true;
    p.shadow.mapSize.set(1024, 1024);
    p.shadow.radius = 6;
    p.shadow.bias = -0.002;
    p.shadow.camera.near = 0.3;
    p.position.set(o[0], -H + 0.12, o[2] + 0.12);
    obj.add(p);
    const glow = glowMesh(0xfff1c8);
    glow.position.copy(p.position).add(new THREE.Vector3(0, 0.02, -0.08));
    obj.add(glow);
    items.lights.bulb = p;
    items.bulbGlow = glow;
  } else {
    // tube (fluorescente), police-red, police-blue o point genérica
    const presets = {
      tube: { color: 0xd8f0e0, intensity: 14, distance: 11, decay: 1.4 },
      'police-red': { color: 0xff2a2a, intensity: 40, distance: 14, decay: 1.3 },
      'police-blue': { color: 0x2a5cff, intensity: 46, distance: 14, decay: 1.3 },
      point: { color: 0xffffff, intensity: 10, distance: 10, decay: 1.5 },
    };
    const pr = { ...(presets[LL.type] || presets.point), ...(LL.color ? { color: Number(LL.color) } : {}), ...(LL.intensity ? { intensity: LL.intensity } : {}) };
    const p = new THREE.PointLight(pr.color, pr.intensity, pr.distance, pr.decay);
    if (LL.castShadow) { p.castShadow = true; p.shadow.mapSize.set(1024, 1024); p.shadow.radius = 5; p.shadow.bias = -0.002; p.shadow.camera.near = 0.3; }
    if (obj !== mesh) { p.position.set(o[0], -H / 2 + o[1], o[2]); obj.add(p); }
    else { p.position.set(mesh.position.x + o[0], mesh.position.y + o[1], mesh.position.z + o[2]); scene.add(p); }
    let glow = null;
    if (LL.glow !== false) {
      glow = glowMesh(pr.color, LL.glowSize ?? 0.07);
      glow.position.copy(p.position).add(new THREE.Vector3(0, 0, 0.02));
      (obj !== mesh ? obj : scene).add(glow);
    }
    items.lights.list.push({ type: LL.type, light: p, base: pr.intensity, glow, phase: LL.phase ?? 0 });
  }
}

// Humo de cigarro: sprites que suben y se curvan
function makeSmoke(scene, base, time) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(210,210,215,0.55)'); grd.addColorStop(1, 'rgba(210,210,215,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const N = 26, parts = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
    m.userData.t0 = (i / N) * 6;
    scene.add(m); parts.push(m);
  }
  const ember = new THREE.PointLight(0xff6a20, 0.6, 1.2, 2);
  ember.position.copy(base); scene.add(ember);
  return {
    update(t) {
      for (const p of parts) {
        const k = ((t + p.userData.t0) % 6) / 6;
        p.position.set(base.x + Math.sin(k * 7 + p.userData.t0) * 0.18 * k + k * 0.3, base.y + k * 2.4, base.z + Math.cos(k * 5) * 0.05);
        const s = 0.1 + k * 0.6; p.scale.set(s, s, s);
        p.material.opacity = Math.sin(k * Math.PI) * 0.18;
      }
      ember.intensity = 0.4 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.1)) * (0.7 + 0.3 * Math.sin(t * 13));
    },
  };
}
