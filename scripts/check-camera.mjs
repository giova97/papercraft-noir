#!/usr/bin/env node
/**
 * Verifica objetivamente el movimiento de cámara de una escena, fotograma a fotograma.
 *
 *   npm run check:camera -- bigoni-e01
 *   npm run check:camera -- bigoni-e01 --circle 2 5     (tramo de giro planeado, p.ej. órbita)
 *
 * Usa la misma curva que render.js (camera-curve.js) y el mismo "sway", sin abrir Chrome.
 * Límites: giro de la mirada 10 °/s (30 °/s dentro de --circle o de camera.circle en el JSON),
 * cambio brusco de giro en un fotograma y cambio brusco de velocidad (en distancias/s).
 * Código de salida 1 si algo pasa el límite.
 *
 * Idea y umbrales adaptados de nocodehack/film-director (Apache 2.0), scripts/check_camera.py.
 * Reescrito en JS; ver NOTICE-film-director.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeCameraCurve } from '../src/camera-curve.js';

const LIMITS = { turn: 10, turnCircle: 30, jolt: 2, push: 0.05 };
const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = (a) => Math.hypot(...a);
const unit = (a) => { const n = norm(a) || 1; return a.map((v) => v / n); };
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function sampleCamera(cam, { fps, duration }) {
  const curve = makeCameraCurve(cam.keys);
  const sw = cam.sway ?? 0, n = Math.round(duration * fps) + 1, out = [];
  for (let i = 0; i < n; i++) {
    const t = i / fps, c = curve(t), pos = [...c.pos];
    pos[0] += Math.sin(t * 0.9) * sw; pos[1] += Math.sin(t * 1.3 + 1) * sw * 0.6; // igual que render.js
    out.push({ t, pos, look: c.look });
  }
  return out;
}

export function checkCamera(frames, fps, circle = [1, 0]) {
  const fwd = frames.map((f) => unit(sub(f.look, f.pos)));
  const dist = frames.map((f) => norm(sub(f.look, f.pos)));
  const vel = [], turn = [];
  for (let i = 1; i < frames.length; i++) {
    vel.push(sub(frames[i].pos, frames[i - 1].pos).map((v) => v * fps));
    turn.push((Math.atan2(norm(cross(fwd[i - 1], fwd[i])), dot(fwd[i - 1], fwd[i])) * 180 / Math.PI) * fps);
  }
  const rows = [];
  let bad = 0;
  for (let i = 0; i < turn.length; i++) {
    const t = frames[i + 1].t, inCircle = t >= circle[0] && t <= circle[1];
    const limTurn = inCircle ? LIMITS.turnCircle : LIMITS.turn;
    // cambio de dirección entre dos fotogramas seguidos (segunda diferencia de la mirada), en °/s
    const joltV = i >= 1 ? norm(sub(sub(fwd[i + 1], fwd[i]), sub(fwd[i], fwd[i - 1]))) * 57.3 * fps : 0;
    const push = i >= 1 ? norm(sub(vel[i], vel[i - 1])) / dist[i + 1] : 0;
    for (const [name, x, lim, unitName] of [
      ['velocidad de giro', turn[i], limTurn, '°/s'],
      ['giro brusco', joltV, LIMITS.jolt, '°/s en un fotograma'],
      ['empujón', push, LIMITS.push, 'distancias/s en un fotograma'],
    ]) {
      if (x > lim) bad++;
      rows.push({ ratio: x / lim, t, name, x, lim, unitName });
    }
  }
  const top = [];
  for (const r of rows.sort((a, b) => b.ratio - a.ratio)) {
    if (top.every((o) => Math.abs(o.t - r.t) >= 0.5)) top.push(r);
    if (top.length === 3) break;
  }
  return { bad, top };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const id = args.find((a) => !a.startsWith('--') && !/^[\d.]+$/.test(a));
  if (!id) { console.error('Uso: npm run check:camera -- <escena> [--circle INICIO FIN]'); process.exit(2); }
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const scene = JSON.parse(fs.readFileSync(path.join(root, 'public/scenes', `${id}.json`), 'utf8'));
  const R = { fps: 30, duration: 8, ...scene.render };
  let circle = scene.camera?.circle || [1, 0];
  if (args.includes('--circle')) { const i = args.indexOf('--circle'); circle = [+args[i + 1], +args[i + 2]]; }
  const { bad, top } = checkCamera(sampleCamera(scene.camera, R), R.fps, circle);
  top.forEach((r, i) => console.log(`${i + 1}. ${r.t.toFixed(2).padStart(6)} s  ${r.name}: ${r.x.toFixed(2)} ${r.unitName} (límite ${r.lim})`));
  console.log(bad ? `FALLO: ${bad} comprobaciones pasan el límite` : 'OK');
  process.exit(bad ? 1 : 0);
}
