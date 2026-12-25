// Maniquí sin rostro, recortado en papel. Sirve para personas de casos reales sin inventar caras.
// Uso en una escena:  "procedural": "maniqui:pie.corbata"   (pose.detalle)
// Poses: pie, camina, abajo, manos, senala, sentado.
// Detalles fijos por personaje (se repiten en todos los vídeos): corbata, bufanda, sombrero, ninguno.
// Pensado para size ≈ [1.2, 2.35] (ancho/alto ≈ 0.5) y "onFloor": true (excepto sentado).
import { rng } from './paper.js';
import { addDrawers } from './cutouts.js';

// Coordenadas en "unidades de alto": x = desplazamiento desde el centro, y = 0 (arriba) a 1 (suelo).
const BASE = {
  head: [0, 0.085], neck: [0, 0.165],
  shL: [-0.085, 0.195], shR: [0.085, 0.195],
  hipL: [-0.05, 0.5], hipR: [0.05, 0.5],
};
const POSES = {
  pie: {
    elL: [-0.115, 0.33], wrL: [-0.125, 0.47], elR: [0.115, 0.33], wrR: [0.125, 0.47],
    knL: [-0.06, 0.72], anL: [-0.065, 0.95], knR: [0.06, 0.72], anR: [0.065, 0.95],
  },
  camina: {
    elL: [-0.1, 0.33], wrL: [-0.03, 0.46], elR: [0.13, 0.33], wrR: [0.2, 0.44],
    knL: [-0.14, 0.71], anL: [-0.26, 0.93], knR: [0.1, 0.72], anR: [0.16, 0.95], lean: 0.02,
  },
  abajo: {
    elL: [-0.1, 0.34], wrL: [-0.06, 0.48], elR: [0.1, 0.34], wrR: [0.06, 0.48],
    knL: [-0.06, 0.72], anL: [-0.065, 0.95], knR: [0.06, 0.72], anR: [0.065, 0.95], tilt: 0.45,
  },
  manos: {
    elL: [-0.1, 0.34], wrL: [-0.015, 0.49], elR: [0.1, 0.34], wrR: [0.015, 0.49],
    knL: [-0.06, 0.72], anL: [-0.065, 0.95], knR: [0.06, 0.72], anR: [0.065, 0.95],
  },
  senala: {
    elL: [-0.115, 0.33], wrL: [-0.125, 0.47], elR: [0.2, 0.2], wrR: [0.36, 0.17],
    knL: [-0.06, 0.72], anL: [-0.065, 0.95], knR: [0.07, 0.72], anR: [0.08, 0.95],
  },
  sentado: {
    // muslos hacia delante, espinillas abajo, manos en las rodillas
    elL: [-0.1, 0.34], wrL: [0.02, 0.52], elR: [0.1, 0.34], wrR: [0.2, 0.52],
    knL: [0.17, 0.52], anL: [0.17, 0.82], knR: [0.27, 0.52], anR: [0.27, 0.82], seat: true, dy: 0.15,
  },
};

const TONE = { body: '#b9b2a2', light: '#d8d1bf', dark: '#6f6a60', ink: '#0f0f12', joint: '#8f897b' };
const ACCENT = { corbata: '#a3242a', bufanda: '#a3242a', sombrero: '#1a1a1e' };

function limb(g, a, b, r0, r1, S, ox, oy) {
  const [ax, ay] = [ox + a[0] * S, oy + a[1] * S];
  const [bx, by] = [ox + b[0] * S, oy + b[1] * S];
  const ang = Math.atan2(by - ay, bx - ax) + Math.PI / 2;
  const nx = Math.cos(ang), ny = Math.sin(ang);
  g.beginPath();
  g.moveTo(ax + nx * r0 * S, ay + ny * r0 * S);
  g.lineTo(bx + nx * r1 * S, by + ny * r1 * S);
  g.arc(bx, by, r1 * S, ang, ang + Math.PI);
  g.lineTo(ax - nx * r0 * S, ay - ny * r0 * S);
  g.arc(ax, ay, r0 * S, ang + Math.PI, ang + 2 * Math.PI);
  g.closePath();
  g.fillStyle = TONE.body; g.fill();
  g.lineWidth = Math.max(2, S * 0.006); g.strokeStyle = TONE.ink; g.stroke();
  // reflejo suave del lado de la luz (arriba-izquierda)
  g.save(); g.clip();
  g.strokeStyle = TONE.light; g.lineWidth = r1 * S * 0.7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(ax - nx * r0 * S * 0.35, ay - ny * r0 * S * 0.35); g.lineTo(bx - nx * r1 * S * 0.35, by - ny * r1 * S * 0.35); g.stroke();
  g.restore();
}

function ball(g, p, r, S, ox, oy) {
  g.beginPath(); g.arc(ox + p[0] * S, oy + p[1] * S, r * S, 0, 7);
  g.fillStyle = TONE.joint; g.fill(); g.lineWidth = Math.max(2, S * 0.005); g.strokeStyle = TONE.ink; g.stroke();
}

addDrawers({
  maniqui(g, W, H, arg = 'pie') {
    const [poseName, accent = 'ninguno'] = arg.split('.');
    const P = { ...BASE, ...(POSES[poseName] || POSES.pie) };
    const S = H, ox = W / 2, oy = 0;
    const px = (p) => [ox + p[0] * S, oy + p[1] * S];
    const r = rng(311);
    if (P.dy) {
      // taburete simple bajo la figura sentada
      const [cx, cy] = [ox + 0.03 * S, (P.hipL[1] + P.dy + 0.045) * S];
      g.fillStyle = TONE.dark; g.strokeStyle = TONE.ink; g.lineWidth = 3;
      g.fillRect(cx - 0.11 * S, cy, 0.2 * S, 0.018 * S); g.strokeRect(cx - 0.11 * S, cy, 0.2 * S, 0.018 * S);
      g.fillRect(cx - 0.09 * S, cy, 0.012 * S, (1 - cy / S) * S); g.fillRect(cx + 0.06 * S, cy, 0.012 * S, (1 - cy / S) * S);
      g.save(); g.translate(0, P.dy * S);
    }

    // Cabeza con inclinación (mirando abajo) y cuello
    const tilt = P.tilt || 0;
    const head = [P.head[0] + (P.lean || 0), P.head[1] + tilt * 0.03];
    limb(g, P.neck, [head[0], head[1] + 0.03], 0.02, 0.018, S, ox, oy);

    // Piernas (detrás del torso)
    const legR0 = 0.034, legR1 = 0.022;
    limb(g, P.hipL, P.knL, legR0, legR1 * 1.1, S, ox, oy); limb(g, P.knL, P.anL, legR1 * 1.1, 0.016, S, ox, oy);
    limb(g, P.hipR, P.knR, legR0, legR1 * 1.1, S, ox, oy); limb(g, P.knR, P.anR, legR1 * 1.1, 0.016, S, ox, oy);
    // Pies: pequeños bloques
    for (const [an, dir] of [[P.anL, P.seat ? 1 : -1], [P.anR, 1]]) {
      const [fx, fy] = px(an);
      g.beginPath(); g.ellipse(fx + dir * 0.025 * S, fy + 0.008 * S, 0.04 * S, 0.014 * S, 0, 0, 7);
      g.fillStyle = TONE.dark; g.fill(); g.lineWidth = 2; g.strokeStyle = TONE.ink; g.stroke();
    }

    // Torso: trapecio redondeado (hombros anchos, cintura estrecha)
    const sh = [P.shL, P.shR].map(px), hp = [P.hipL, P.hipR].map(px);
    g.beginPath();
    g.moveTo(sh[0][0] - 0.01 * S, sh[0][1] - 0.012 * S);
    g.quadraticCurveTo(ox, sh[0][1] - 0.03 * S, sh[1][0] + 0.01 * S, sh[1][1] - 0.012 * S);
    g.bezierCurveTo(sh[1][0] + 0.02 * S, sh[1][1] + 0.12 * S, hp[1][0] + 0.03 * S, hp[1][1] - 0.1 * S, hp[1][0] + 0.02 * S, hp[1][1] + 0.025 * S);
    g.quadraticCurveTo(ox, hp[0][1] + 0.055 * S, hp[0][0] - 0.02 * S, hp[0][1] + 0.025 * S);
    g.bezierCurveTo(hp[0][0] - 0.03 * S, hp[0][1] - 0.1 * S, sh[0][0] - 0.02 * S, sh[0][1] + 0.12 * S, sh[0][0] - 0.01 * S, sh[0][1] - 0.012 * S);
    g.closePath();
    const grd = g.createLinearGradient(sh[0][0], 0, sh[1][0], 0);
    grd.addColorStop(0, TONE.light); grd.addColorStop(0.55, TONE.body); grd.addColorStop(1, TONE.dark);
    g.fillStyle = grd; g.fill(); g.lineWidth = Math.max(2, S * 0.006); g.strokeStyle = TONE.ink; g.stroke();

    // Detalle fijo del personaje
    if (accent === 'corbata') {
      const [nx, ny] = px(P.neck);
      g.fillStyle = ACCENT.corbata;
      g.beginPath(); g.moveTo(nx - 0.012 * S, ny + 0.012 * S); g.lineTo(nx + 0.012 * S, ny + 0.012 * S); g.lineTo(nx + 0.016 * S, ny + 0.2 * S); g.lineTo(nx, ny + 0.225 * S); g.lineTo(nx - 0.016 * S, ny + 0.2 * S); g.closePath(); g.fill();
    } else if (accent === 'bufanda') {
      const [nx, ny] = px(P.neck);
      g.fillStyle = ACCENT.bufanda;
      g.beginPath(); g.ellipse(nx, ny + 0.012 * S, 0.055 * S, 0.02 * S, 0, 0, 7); g.fill();
      g.fillRect(nx + 0.01 * S, ny + 0.012 * S, 0.026 * S, 0.12 * S);
    }

    // Brazos delante del torso
    for (const [s, e, w] of [[P.shL, P.elL, P.wrL], [P.shR, P.elR, P.wrR]]) {
      limb(g, s, e, 0.024, 0.02, S, ox, oy); limb(g, e, w, 0.02, 0.014, S, ox, oy);
      ball(g, s, 0.022, S, ox, oy); ball(g, e, 0.017, S, ox, oy);
      ball(g, w, 0.016, S, ox, oy);
    }
    ball(g, P.knL, 0.02, S, ox, oy); ball(g, P.knR, 0.02, S, ox, oy);

    // Cabeza ovalada sin rostro
    const [hx, hy] = px(head);
    g.save(); g.translate(hx, hy); g.rotate(tilt * 0.25);
    g.beginPath(); g.ellipse(0, 0, 0.05 * S, 0.062 * S, 0, 0, 7);
    const hg = g.createRadialGradient(-0.02 * S, -0.025 * S, 0.01 * S, 0, 0, 0.07 * S);
    hg.addColorStop(0, TONE.light); hg.addColorStop(1, TONE.body);
    g.fillStyle = hg; g.fill(); g.lineWidth = Math.max(2, S * 0.006); g.strokeStyle = TONE.ink; g.stroke();
    if (accent === 'sombrero') {
      g.fillStyle = ACCENT.sombrero;
      g.beginPath(); g.ellipse(0, -0.032 * S, 0.092 * S, 0.014 * S, 0, 0, 7); g.fill();
      g.fillRect(-0.052 * S, -0.1 * S, 0.104 * S, 0.07 * S);
      g.fillStyle = '#a3242a'; g.fillRect(-0.052 * S, -0.045 * S, 0.104 * S, 0.012 * S);
    }
    g.restore();

    if (P.dy) g.restore();

    // Grano de papel muy fino para que no se vea digital
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * W, r() * H, 2, 2); }
  },
});
