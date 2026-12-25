// Utilidades de "papel": borde blanco de recorte, grano y fibras.
// Sirven igual para los recortes procedurales y para los PNG que vengan de fal.
import * as THREE from 'three';

// Ruido determinista para que la escena sea igual en cada carga.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(w));
  c.height = Math.max(2, Math.round(h));
  return c;
}

// Textura de fibra de papel (tileable) para el bumpMap compartido.
let fiberCache = null;
export function fiberTexture() {
  if (fiberCache) return fiberCache;
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const r = rng(7);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, S, S);
  const img = g.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 70;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  g.putImageData(img, 0, 0);
  // Fibras largas
  g.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = r() * S, y = r() * S, a = r() * Math.PI * 2, l = 6 + r() * 26;
    g.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)';
    g.lineWidth = 0.6 + r() * 1.1;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      g.beginPath();
      g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + Math.cos(a + 0.4) * l * 0.5, y + oy + Math.sin(a + 0.4) * l * 0.5, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  fiberCache = t;
  return t;
}

/**
 * Convierte cualquier imagen con alfa en un recorte de papel:
 *  1. añade un borde de "corte" de color papel alrededor de la silueta (dilatación),
 *  2. aplica grano y manchas suaves de papel,
 *  3. endurece el alfa para que el recorte tenga borde limpio.
 * src: canvas o imagen. edge: grosor del borde en píxeles.
 */
export function paperize(src, { edge = 8, paper = '#e9e1cf', grain = 0.12, seed = 3, pad = null } = {}) {
  const P = pad ?? Math.ceil(edge * 1.5);
  const w = src.width + P * 2, h = src.height + P * 2;
  const out = makeCanvas(w, h);
  const g = out.getContext('2d');
  const r = rng(seed);

  if (edge > 0) {
    // Silueta teñida del color del papel
    const sil = makeCanvas(w, h);
    const sg = sil.getContext('2d');
    sg.drawImage(src, P, P);
    sg.globalCompositeOperation = 'source-in';
    sg.fillStyle = paper;
    sg.fillRect(0, 0, w, h);
    // Dilatación por estampado en círculo, con radio un poco irregular (corte a tijera)
    const steps = 24;
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * Math.PI * 2;
      const rr = edge * (0.82 + r() * 0.3);
      g.drawImage(sil, Math.cos(a) * rr, Math.sin(a) * rr);
      g.drawImage(sil, Math.cos(a) * rr * 0.5, Math.sin(a) * rr * 0.5);
    }
  }
  g.drawImage(src, P, P);

  // Grano + manchas + alfa duro
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  // manchas de baja frecuencia: rejilla de valores interpolada
  const GS = 24, grid = [];
  for (let i = 0; i < (GS + 1) * (GS + 1); i++) grid.push(r() - 0.5);
  const lowf = (x, y) => {
    const gx = (x / w) * GS, gy = (y / h) * GS;
    const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const i = y0 * (GS + 1) + x0;
    const a = grid[i], b = grid[i + 1] ?? a, c = grid[i + GS + 1] ?? a, e = grid[i + GS + 2] ?? a;
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const al = d[i + 3];
      if (al < 8) { d[i + 3] = 0; continue; }
      const n = 1 + (r() - 0.5) * grain + lowf(x, y) * grain * 0.9;
      d[i] = Math.min(255, d[i] * n);
      d[i + 1] = Math.min(255, d[i + 1] * n);
      d[i + 2] = Math.min(255, d[i + 2] * n);
      d[i + 3] = al > 110 ? 255 : al * 0.6;
    }
  }
  g.putImageData(img, 0, 0);
  return { canvas: out, pad: P };
}

// Carga un PNG (por ejemplo de fal) y devuelve un canvas o null si no existe.
export function loadImage(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const im = new Image();
    im.onload = () => {
      const c = makeCanvas(im.naturalWidth, im.naturalHeight);
      c.getContext('2d').drawImage(im, 0, 0);
      resolve(c);
    };
    im.onerror = () => resolve(null);
    im.src = url;
  });
}

// Recorta la caja transparente sobrante de un PNG para que el tamaño en escena sea fiel.
export function trimAlpha(c) {
  const g = c.getContext('2d');
  const { data, width: w, height: h } = g.getImageData(0, 0, c.width, c.height);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return c;
  const o = makeCanvas(x1 - x0 + 1, y1 - y0 + 1);
  o.getContext('2d').drawImage(c, -x0, -y0);
  return o;
}
