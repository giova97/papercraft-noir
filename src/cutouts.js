// Recortes procedurales (dibujados con Canvas 2D). Son el "placeholder" de cada capa:
// cuando exista un PNG generado (fal u otro), la escena lo usa en su lugar.
// Todo es ficticio: no representa personas ni casos reales.
import { makeCanvas, rng } from './paper.js';

const C = {
  ink: '#111115', coal: '#1d1d23', slate: '#2a2f3a', steel: '#3b4250', teal: '#24434b',
  paper: '#e9e1cf', paperDim: '#cfc6b2', red: '#a3242a', yellow: '#e0b12c',
  wood: '#3e2b20', woodLight: '#5a4030', green: '#2d5a3d', brass: '#a8874a', cork: '#8a6a45',
};

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// Borde de papel rasgado para rectángulos
function tornRect(g, x, y, w, h, amp, r) {
  g.beginPath();
  const step = Math.max(6, w / 60);
  g.moveTo(x, y);
  for (let i = 0; i <= w; i += step) g.lineTo(x + i, y + (r() - 0.5) * amp);
  for (let i = 0; i <= h; i += step) g.lineTo(x + w + (r() - 0.5) * amp, y + i);
  for (let i = w; i >= 0; i -= step) g.lineTo(x + i, y + h + (r() - 0.5) * amp);
  for (let i = h; i >= 0; i -= step) g.lineTo(x + (r() - 0.5) * amp, y + i);
  g.closePath();
}

const drawers = {
  sky(g, W, H) {
    const r = rng(11);
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#060a14'); grd.addColorStop(0.55, '#10202e'); grd.addColorStop(1, '#1d3440');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // luna con halo
    const mx = W * 0.62, my = H * 0.24, mr = H * 0.06;
    const halo = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 5);
    halo.addColorStop(0, 'rgba(200,215,240,0.35)'); halo.addColorStop(1, 'rgba(200,215,240,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    g.fillStyle = '#dfe4ea'; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(120,130,150,0.25)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(mx + (r() - 0.5) * mr, my + (r() - 0.5) * mr, mr * (0.1 + r() * 0.2), 0, 7); g.fill(); }
    // nubes de papel
    for (let k = 0; k < 7; k++) {
      const cx = r() * W, cy = H * (0.1 + r() * 0.3), cw = W * (0.08 + r() * 0.12);
      g.fillStyle = `rgba(40,58,75,${0.5 + r() * 0.3})`;
      g.beginPath();
      for (let j = 0; j < 5; j++) g.ellipse(cx + (j - 2) * cw * 0.25, cy + (r() - 0.5) * cw * 0.1, cw * 0.22, cw * 0.1, 0, 0, 7);
      g.fill();
    }
    // skyline en dos planos
    for (const [base, col, lit] of [[0.66, '#14202b', 0.12], [0.74, '#0b1118', 0.22]]) {
      let x = 0;
      while (x < W) {
        const bw = W * (0.025 + r() * 0.05), bh = H * (0.08 + r() * 0.22);
        const top = H * base - bh;
        g.fillStyle = col; g.fillRect(x, top, bw, H - top);
        if (r() > 0.7) { g.fillRect(x + bw * 0.4, top - bh * 0.15, bw * 0.08, bh * 0.15); }
        for (let wy = top + 8; wy < H * 0.95; wy += H * 0.022) for (let wx = x + 4; wx < x + bw - 6; wx += W * 0.008) {
          if (r() < lit) { g.fillStyle = r() > 0.3 ? '#e8b866' : '#9fc4d6'; g.globalAlpha = 0.55 + r() * 0.45; g.fillRect(wx, wy, W * 0.004, H * 0.009); g.globalAlpha = 1; }
        }
        x += bw + W * 0.003;
      }
    }
    // letrero de neón lejano (ficticio)
    g.save(); g.font = `bold ${H * 0.035}px "Special Elite", monospace`; g.fillStyle = '#d4555d'; g.shadowColor = '#ff5a64'; g.shadowBlur = H * 0.02;
    g.fillText('HOTEL MIRADOR', W * 0.555, H * 0.47); g.restore();
  },

  wall(g, W, H) {
    const r = rng(21);
    g.fillStyle = '#2b3138'; g.fillRect(0, 0, W, H);
    // papel pintado: rayas + motivo de rombos muy suave
    for (let x = 0; x < W; x += W / 70) { g.fillStyle = (Math.round(x / (W / 70)) % 2) ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)'; g.fillRect(x, 0, W / 140, H); }
    g.strokeStyle = 'rgba(200,190,160,0.05)'; g.lineWidth = 2;
    for (let y = 0; y < H; y += H / 28) for (let x = (Math.round(y / (H / 28)) % 2) * W / 56; x < W; x += W / 28) {
      g.beginPath(); g.moveTo(x, y - H / 80); g.lineTo(x + W / 120, y); g.lineTo(x, y + H / 80); g.lineTo(x - W / 120, y); g.closePath(); g.stroke();
    }
    // manchas de humedad
    for (let i = 0; i < 9; i++) { const gx = r() * W, gy = r() * H * 0.6; const rad = W * (0.03 + r() * 0.06); const s = g.createRadialGradient(gx, gy, 0, gx, gy, rad); s.addColorStop(0, 'rgba(10,10,8,0.18)'); s.addColorStop(1, 'rgba(10,10,8,0)'); g.fillStyle = s; g.fillRect(gx - rad, gy - rad, rad * 2, rad * 2); }
    // zócalo
    g.fillStyle = '#1a1c20'; g.fillRect(0, H * 0.88, W, H * 0.12);
    g.fillStyle = 'rgba(233,225,207,0.15)'; g.fillRect(0, H * 0.88, W, H * 0.006);
    // ventana (hueco transparente con persiana de lamas)
    const wx = W * 0.58, wy = H * 0.2, ww = W * 0.15, wh = H * 0.34;
    g.fillStyle = '#17191d'; g.fillRect(wx - W * 0.012, wy - H * 0.02, ww + W * 0.024, wh + H * 0.045);
    g.fillStyle = '#3a342c'; g.fillRect(wx - W * 0.018, wy + wh + H * 0.012, ww + W * 0.036, H * 0.018);
    g.save(); g.globalCompositeOperation = 'destination-out';
    g.fillRect(wx, wy, ww, wh);
    g.restore();
    // lamas de persiana (dejan huecos entre ellas)
    const n = 13, sh = wh / n;
    for (let i = 0; i < n; i++) {
      const y = wy + i * sh + sh * 0.12;
      g.fillStyle = '#bdb4a0'; g.fillRect(wx, y, ww, sh * 0.4);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(wx, y + sh * 0.32, ww, sh * 0.08);
    }
    // cordón de persiana y parteluz
    g.fillStyle = '#17191d'; g.fillRect(wx + ww / 2 - W * 0.002, wy, W * 0.004, wh);
    g.strokeStyle = '#cfc6b2'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx + ww * 0.9, wy); g.lineTo(wx + ww * 0.92, wy + wh * 1.08); g.stroke();
    // marco torcido (cuadro sin imagen reconocible)
    g.save(); g.translate(W * 0.37, H * 0.28); g.rotate(0.06);
    g.fillStyle = '#4a3a28'; g.fillRect(-W * 0.03, -H * 0.05, W * 0.06, H * 0.1);
    g.fillStyle = '#56606a'; g.fillRect(-W * 0.024, -H * 0.04, W * 0.048, H * 0.08);
    g.fillStyle = '#2c333b'; g.beginPath(); g.moveTo(-W * 0.024, H * 0.04); g.lineTo(-W * 0.005, 0); g.lineTo(W * 0.01, H * 0.02); g.lineTo(W * 0.024, H * 0.04); g.fill();
    g.restore();
    // puerta entreabierta a la derecha
    const dx = W * 0.83, dy = H * 0.3, dw = W * 0.09, dh = H * 0.58;
    g.fillStyle = '#0a0b0d'; g.fillRect(dx, dy, dw, dh);
    g.fillStyle = '#c49a52'; g.globalAlpha = 0.18; g.fillRect(dx + dw * 0.82, dy, dw * 0.18, dh); g.globalAlpha = 1;
    g.fillStyle = '#272a30'; g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx + dw * 0.8, dy + dh * 0.03); g.lineTo(dx + dw * 0.8, dy + dh * 0.98); g.lineTo(dx, dy + dh); g.fill();
    g.fillStyle = C.brass; g.beginPath(); g.arc(dx + dw * 0.7, dy + dh * 0.55, W * 0.003, 0, 7); g.fill();
    g.font = `${H * 0.022}px "Special Elite", monospace`; g.fillStyle = C.brass; g.fillText('214', dx + dw * 0.2, dy + dh * 0.12);
  },

  floor(g, W, H) {
    const r = rng(31);
    g.fillStyle = '#2a211b'; g.fillRect(0, 0, W, H);
    // tablones (el lado de la cámara es la parte de abajo del canvas)
    const planks = 34, pw = W / planks;
    for (let i = 0; i < planks; i++) {
      const shade = 0.75 + r() * 0.35;
      g.fillStyle = `rgb(${58 * shade},${43 * shade},${33 * shade})`;
      g.fillRect(i * pw, 0, pw - 2, H);
      g.strokeStyle = 'rgba(0,0,0,0.18)';
      for (let k = 0; k < 4; k++) { g.beginPath(); const x0 = i * pw + r() * pw; g.moveTo(x0, 0); g.bezierCurveTo(x0 + 4, H * 0.3, x0 - 4, H * 0.6, x0 + 2, H); g.stroke(); }
      let y = r() * H * 0.4;
      while (y < H) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(i * pw, y, pw, 2); y += H * (0.25 + r() * 0.4); }
    }
    // alfombra ajada
    g.save(); g.translate(W * 0.46, H * 0.55); g.rotate(-0.04);
    g.fillStyle = '#3d1f22'; g.fillRect(-W * 0.2, -H * 0.24, W * 0.4, H * 0.42);
    g.strokeStyle = 'rgba(210,180,140,0.25)'; g.lineWidth = 6; g.strokeRect(-W * 0.185, -H * 0.21, W * 0.37, H * 0.36);
    g.lineWidth = 2; g.strokeRect(-W * 0.17, -H * 0.18, W * 0.34, H * 0.3);
    g.restore();
    // silueta de tiza (genérica, estilizada)
    g.save(); g.translate(W * 0.47, H * 0.58); g.scale(W / 2600, H / 920);
    g.strokeStyle = 'rgba(240,236,226,0.85)'; g.lineWidth = 7; g.lineJoin = 'round'; g.setLineDash([26, 4, 12, 5]);
    g.beginPath();
    g.ellipse(-230, -40, 48, 40, 0.2, 0, Math.PI * 2);
    g.moveTo(-185, -20);
    g.bezierCurveTo(-150, -95, -80, -150, -40, -165); g.lineTo(-20, -150); g.bezierCurveTo(-60, -110, -120, -70, -140, -10);
    g.bezierCurveTo(-60, -20, 30, -30, 90, -40); g.bezierCurveTo(160, -100, 230, -120, 300, -110); g.lineTo(310, -90);
    g.bezierCurveTo(250, -80, 190, -60, 150, -10); g.bezierCurveTo(220, 10, 290, 40, 330, 60); g.lineTo(315, 82);
    g.bezierCurveTo(250, 60, 170, 40, 90, 40); g.bezierCurveTo(20, 50, -60, 60, -130, 40);
    g.bezierCurveTo(-120, 90, -70, 140, -30, 160); g.lineTo(-45, 178); g.bezierCurveTo(-110, 140, -165, 90, -185, 30); g.closePath();
    g.stroke(); g.restore();
    // papeles sueltos
    for (let i = 0; i < 7; i++) {
      g.save(); g.translate(W * (0.25 + r() * 0.5), H * (0.35 + r() * 0.5)); g.rotate((r() - 0.5) * 1.6);
      g.fillStyle = r() > 0.4 ? '#d9d0bb' : '#bfb5a0'; g.fillRect(-W * 0.012, -H * 0.03, W * 0.024, H * 0.06);
      g.fillStyle = 'rgba(30,30,35,0.5)'; for (let l = 0; l < 6; l++) g.fillRect(-W * 0.009, -H * 0.022 + l * H * 0.008, W * (0.01 + r() * 0.008), 2);
      g.restore();
    }
    // sombreado de profundidad (fondo más oscuro)
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, 'rgba(0,0,0,0.55)'); s.addColorStop(0.5, 'rgba(0,0,0,0.1)'); s.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = s; g.fillRect(0, 0, W, H);
  },

  clock(g, W, H) {
    const cx = W / 2, cy = H / 2, R = W * 0.42;
    g.fillStyle = '#3a2d22'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    g.fillStyle = '#dcd3bf'; g.beginPath(); g.arc(cx, cy, R * 0.85, 0, 7); g.fill();
    g.fillStyle = C.ink;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.save(); g.translate(cx + Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72); g.rotate(a); g.fillRect(-R * 0.06, -R * 0.02, R * 0.12, R * 0.04); g.restore(); }
    // parado a las 2:14
    const hand = (a, l, w) => { g.save(); g.translate(cx, cy); g.rotate(a); g.fillRect(-w / 2, -l, w, l); g.restore(); };
    hand(((2 + 14 / 60) / 12) * Math.PI * 2, R * 0.45, R * 0.08);
    hand((14 / 60) * Math.PI * 2, R * 0.66, R * 0.05);
    g.fillStyle = C.red; hand((41 / 60) * Math.PI * 2, R * 0.7, R * 0.02);
    g.fillStyle = C.ink; g.beginPath(); g.arc(cx, cy, R * 0.06, 0, 7); g.fill();
    // cristal roto
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = W * 0.006; g.beginPath();
    g.moveTo(cx + R * 0.3, cy - R * 0.5); g.lineTo(cx + R * 0.1, cy - R * 0.1); g.lineTo(cx + R * 0.45, cy + R * 0.2); g.moveTo(cx + R * 0.1, cy - R * 0.1); g.lineTo(cx - R * 0.2, cy - R * 0.25); g.stroke();
  },

  corkboard(g, W, H) {
    const r = rng(41);
    g.fillStyle = '#3b2a1c'; g.fillRect(0, 0, W, H);
    g.fillStyle = C.cork; g.fillRect(W * 0.035, H * 0.05, W * 0.93, H * 0.9);
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() > 0.5 ? 'rgba(60,40,20,0.35)' : 'rgba(200,170,120,0.25)'; g.fillRect(W * 0.04 + r() * W * 0.92, H * 0.06 + r() * H * 0.88, 2 + r() * 3, 2 + r() * 3); }
    const pins = [];
    const card = (x, y, w, h, rot, kind) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
      if (kind === 'photo') {
        g.fillStyle = '#e8e2d2'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
        g.fillStyle = '#3a3f47'; g.fillRect(-w * 0.42, -h * 0.42, w * 0.84, h * 0.66);
        // silueta anónima con interrogante
        g.fillStyle = '#16181c'; g.beginPath(); g.arc(0, -h * 0.17, w * 0.14, 0, 7); g.fill();
        g.beginPath(); g.ellipse(0, h * 0.2, w * 0.3, h * 0.2, 0, Math.PI, 0); g.fill();
        g.fillStyle = '#e8e2d2'; g.font = `bold ${h * 0.2}px "Special Elite", monospace`; g.textAlign = 'center'; g.fillText('?', 0, -h * 0.1);
        g.fillStyle = C.ink; g.font = `${h * 0.08}px "Special Elite", monospace`; g.fillText(['SOSPECHOSO A', 'TESTIGO', 'HUÉSPED 213'][Math.floor(r() * 3)], 0, h * 0.4);
      } else if (kind === 'news') {
        g.fillStyle = '#d8d0bc'; tornRect(g, -w / 2, -h / 2, w, h, 6, r); g.fill(); g.shadowColor = 'transparent';
        g.fillStyle = C.ink; g.font = `bold ${h * 0.11}px Georgia, serif`; g.textAlign = 'center';
        g.fillText('¿QUIÉN ESTUVO', 0, -h * 0.3); g.fillText('EN LA 214?', 0, -h * 0.17);
        g.fillStyle = 'rgba(20,20,25,0.55)'; for (let l = 0; l < 9; l++) g.fillRect(-w * 0.4, -h * 0.05 + l * h * 0.055, w * (0.5 + r() * 0.3), h * 0.022);
      } else if (kind === 'map') {
        g.fillStyle = '#c9c3a8'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
        g.strokeStyle = 'rgba(60,70,80,0.6)'; g.lineWidth = 3;
        for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(-w / 2, -h / 2 + r() * h); g.lineTo(w / 2, -h / 2 + r() * h); g.stroke(); g.beginPath(); g.moveTo(-w / 2 + r() * w, -h / 2); g.lineTo(-w / 2 + r() * w, h / 2); g.stroke(); }
        g.strokeStyle = C.red; g.lineWidth = 5; g.beginPath(); g.arc(w * 0.1, -h * 0.05, w * 0.1, 0, 7); g.stroke();
      } else {
        g.fillStyle = '#efe6c8'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
        g.fillStyle = C.ink; g.font = `${h * 0.13}px "Special Elite", monospace`; g.textAlign = 'center';
        g.fillText('02:14', 0, -h * 0.12); g.font = `${h * 0.09}px "Special Elite", monospace`; g.fillText('llamada sin', 0, h * 0.1); g.fillText('identificar', 0, h * 0.24);
      }
      g.restore();
      pins.push([x, y - h * 0.4]);
    };
    card(W * 0.2, H * 0.3, W * 0.17, H * 0.34, -0.08, 'photo');
    card(W * 0.5, H * 0.32, W * 0.24, H * 0.38, 0.03, 'news');
    card(W * 0.8, H * 0.3, W * 0.16, H * 0.32, 0.1, 'photo');
    card(W * 0.3, H * 0.72, W * 0.2, H * 0.3, 0.05, 'map');
    card(W * 0.66, H * 0.72, W * 0.17, H * 0.24, -0.06, 'note');
    card(W * 0.88, H * 0.74, W * 0.13, H * 0.26, -0.12, 'photo');
    // hilos rojos
    g.strokeStyle = C.red; g.lineWidth = Math.max(2, W * 0.004);
    const links = [[0, 1], [1, 2], [0, 3], [1, 4], [3, 4], [2, 5], [4, 5]];
    for (const [a, b] of links) { g.beginPath(); g.moveTo(...pins[a]); g.quadraticCurveTo((pins[a][0] + pins[b][0]) / 2, (pins[a][1] + pins[b][1]) / 2 + H * 0.04, ...pins[b]); g.stroke(); }
    for (const p of pins) { g.fillStyle = '#c23037'; g.beginPath(); g.arc(p[0], p[1], W * 0.012, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(p[0] - W * 0.004, p[1] - W * 0.004, W * 0.004, 0, 7); g.fill(); }
  },

  cabinet(g, W, H) {
    g.fillStyle = '#353c45'; rr(g, W * 0.05, H * 0.02, W * 0.9, H * 0.96, W * 0.03); g.fill();
    for (let i = 0; i < 4; i++) {
      const y = H * (0.05 + i * 0.235);
      g.fillStyle = '#2a3038'; rr(g, W * 0.1, y, W * 0.8, H * 0.21, W * 0.02); g.fill();
      g.fillStyle = C.brass; g.fillRect(W * 0.38, y + H * 0.05, W * 0.24, H * 0.02);
      g.fillStyle = '#d8d0bc'; g.fillRect(W * 0.42, y + H * 0.09, W * 0.16, H * 0.035);
    }
    // cajón abierto con carpeta
    g.fillStyle = '#1e2329'; g.fillRect(W * 0.08, H * 0.29, W * 0.84, H * 0.06);
    g.fillStyle = '#c9a86a'; g.save(); g.translate(W * 0.55, H * 0.27); g.rotate(-0.2); g.fillRect(-W * 0.22, -H * 0.06, W * 0.44, H * 0.08); g.fillRect(-W * 0.22, -H * 0.08, W * 0.14, H * 0.03); g.restore();
  },

  coatrack(g, W, H) {
    g.fillStyle = C.wood;
    g.fillRect(W * 0.47, H * 0.08, W * 0.06, H * 0.88);
    g.beginPath(); g.moveTo(W * 0.2, H); g.lineTo(W * 0.5, H * 0.9); g.lineTo(W * 0.8, H); g.lineTo(W * 0.74, H); g.lineTo(W * 0.5, H * 0.93); g.lineTo(W * 0.26, H); g.fill();
    g.beginPath(); g.arc(W * 0.5, H * 0.07, W * 0.05, 0, 7); g.fill();
    // abrigo colgado
    g.fillStyle = '#4b4136';
    g.beginPath(); g.moveTo(W * 0.42, H * 0.14); g.bezierCurveTo(W * 0.2, H * 0.2, W * 0.16, H * 0.45, W * 0.12, H * 0.68); g.lineTo(W * 0.5, H * 0.72); g.lineTo(W * 0.82, H * 0.66); g.bezierCurveTo(W * 0.8, H * 0.4, W * 0.76, H * 0.2, W * 0.58, H * 0.14); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = W * 0.012; g.beginPath(); g.moveTo(W * 0.5, H * 0.18); g.lineTo(W * 0.48, H * 0.7); g.stroke();
    g.fillStyle = '#332b23'; g.fillRect(W * 0.18, H * 0.42, W * 0.62, H * 0.03);
    // sombrero
    g.fillStyle = '#26221e'; g.beginPath(); g.ellipse(W * 0.5, H * 0.1, W * 0.36, H * 0.018, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(W * 0.3, H * 0.1); g.bezierCurveTo(W * 0.3, H * 0.03, W * 0.7, H * 0.03, W * 0.7, H * 0.1); g.fill();
    g.fillStyle = '#5a1e22'; g.fillRect(W * 0.31, H * 0.085, W * 0.38, H * 0.012);
  },

  desk(g, W, H) {
    // tablero y patas
    g.fillStyle = C.woodLight; g.fillRect(0, H * 0.38, W, H * 0.06);
    g.fillStyle = C.wood; g.fillRect(W * 0.02, H * 0.44, W * 0.3, H * 0.56); g.fillRect(W * 0.68, H * 0.44, W * 0.3, H * 0.56);
    g.fillStyle = '#2f2118'; g.fillRect(W * 0.32, H * 0.44, W * 0.36, H * 0.1);
    for (const x of [0.02, 0.68]) for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 3; g.strokeRect(W * (x + 0.02), H * (0.47 + i * 0.17), W * 0.26, H * 0.15); g.fillStyle = C.brass; g.fillRect(W * (x + 0.12), H * (0.53 + i * 0.17), W * 0.06, H * 0.015); }
    // lámpara de banquero
    const lx = W * 0.16;
    g.fillStyle = C.brass; g.fillRect(lx - W * 0.05, H * 0.35, W * 0.1, H * 0.03); g.fillRect(lx - W * 0.006, H * 0.2, W * 0.012, H * 0.16);
    g.fillStyle = C.green; g.beginPath(); g.moveTo(lx - W * 0.09, H * 0.25); g.quadraticCurveTo(lx, H * 0.12, lx + W * 0.09, H * 0.25); g.closePath(); g.fill();
    g.fillStyle = '#ffd890'; g.fillRect(lx - W * 0.08, H * 0.245, W * 0.16, H * 0.012);
    // máquina de escribir
    const tx = W * 0.52;
    g.fillStyle = '#1b1c20'; rr(g, tx - W * 0.13, H * 0.26, W * 0.26, H * 0.12, W * 0.02); g.fill();
    g.fillStyle = '#26272c'; g.fillRect(tx - W * 0.16, H * 0.2, W * 0.32, H * 0.045);
    g.fillStyle = '#efe6cf'; g.fillRect(tx - W * 0.08, H * 0.05, W * 0.16, H * 0.16);
    g.fillStyle = 'rgba(20,20,25,0.7)'; for (let l = 0; l < 5; l++) g.fillRect(tx - W * 0.065, H * (0.08 + l * 0.022), W * (0.06 + (l % 3) * 0.03), H * 0.008);
    g.fillStyle = '#d9d2c2'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(tx - W * 0.1 + k * W * 0.025, H * 0.35, W * 0.007, 0, 7); g.fill(); }
    // pila de expedientes y vaso
    g.fillStyle = '#c9a86a'; g.fillRect(W * 0.74, H * 0.31, W * 0.18, H * 0.025); g.fillStyle = '#b8955a'; g.fillRect(W * 0.75, H * 0.335, W * 0.17, H * 0.025); g.fillStyle = '#d3b679'; g.fillRect(W * 0.73, H * 0.355, W * 0.19, H * 0.025);
    g.fillStyle = 'rgba(200,220,230,0.55)'; g.fillRect(W * 0.94, H * 0.3, W * 0.04, H * 0.08); g.fillStyle = 'rgba(160,100,40,0.7)'; g.fillRect(W * 0.94, H * 0.34, W * 0.04, H * 0.04);
  },

  chair(g, W, H) {
    // silla de madera volcada hacia atrás
    g.save(); g.translate(W * 0.5, H * 0.55); g.rotate(-Math.PI / 2 + 0.12);
    const u = H * 0.9; // unidad (la silla mide ~1u de alto)
    g.fillStyle = '#4a3324';
    // respaldo: dos largueros + travesaños
    g.fillRect(-u * 0.32, -u * 0.55, u * 0.06, u * 1.05);
    g.fillRect(u * 0.0, -u * 0.55, u * 0.06, u * 0.55);
    g.fillRect(-u * 0.32, -u * 0.55, u * 0.38, u * 0.08);
    g.fillRect(-u * 0.32, -u * 0.32, u * 0.38, u * 0.05);
    g.fillRect(-u * 0.32, -u * 0.14, u * 0.38, u * 0.05);
    // asiento y patas
    g.fillStyle = '#5a3f2c'; g.fillRect(-u * 0.34, 0, u * 0.78, u * 0.07);
    g.fillStyle = '#4a3324';
    g.fillRect(u * 0.36, u * 0.07, u * 0.06, u * 0.45);
    g.fillRect(-u * 0.32, u * 0.07, u * 0.06, u * 0.45);
    g.fillRect(-u * 0.3, u * 0.32, u * 0.7, u * 0.035);
    g.restore();
  },

  marker(g, W, H, num) {
    g.fillStyle = C.yellow;
    g.beginPath(); g.moveTo(W * 0.1, H * 0.95); g.lineTo(W * 0.28, H * 0.1); g.lineTo(W * 0.72, H * 0.1); g.lineTo(W * 0.9, H * 0.95); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(W * 0.1, H * 0.86, W * 0.8, H * 0.09);
    g.fillStyle = C.ink; g.font = `bold ${H * 0.55}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, W * 0.5, H * 0.55);
  },

  detective(g, W, H) {
    // detective ficticio, de espaldas en tres cuartos, gabardina y sombrero
    const s = (x, y) => [W * x, H * y];
    g.fillStyle = '#18171a';
    g.beginPath();
    g.moveTo(...s(0.38, 0.2));
    g.bezierCurveTo(...s(0.22, 0.22), ...s(0.18, 0.3), ...s(0.17, 0.42));
    g.bezierCurveTo(...s(0.15, 0.56), ...s(0.12, 0.7), ...s(0.1, 0.84));
    g.lineTo(...s(0.3, 0.86)); g.lineTo(...s(0.32, 0.98)); g.lineTo(...s(0.43, 0.98)); g.lineTo(...s(0.45, 0.87));
    g.lineTo(...s(0.55, 0.87)); g.lineTo(...s(0.57, 0.98)); g.lineTo(...s(0.69, 0.98)); g.lineTo(...s(0.7, 0.86));
    g.lineTo(...s(0.9, 0.83));
    g.bezierCurveTo(...s(0.86, 0.68), ...s(0.84, 0.52), ...s(0.82, 0.4));
    g.bezierCurveTo(...s(0.8, 0.3), ...s(0.72, 0.22), ...s(0.6, 0.2));
    g.closePath(); g.fill();
    // cabeza, cuello levantado
    g.beginPath(); g.ellipse(...s(0.49, 0.15), W * 0.12, H * 0.055, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(...s(0.34, 0.22)); g.lineTo(...s(0.4, 0.13)); g.lineTo(...s(0.6, 0.13)); g.lineTo(...s(0.64, 0.22)); g.fill();
    // sombrero fedora
    g.fillStyle = '#0e0e10';
    g.beginPath(); g.ellipse(...s(0.5, 0.095), W * 0.27, H * 0.016, -0.06, 0, 7); g.fill();
    g.beginPath(); g.moveTo(...s(0.33, 0.1)); g.bezierCurveTo(...s(0.33, 0.02), ...s(0.67, 0.0), ...s(0.67, 0.095)); g.closePath(); g.fill();
    g.fillStyle = '#3a1416'; g.fillRect(...s(0.335, 0.075), W * 0.33, H * 0.012);
    // cinturón y pliegues
    g.strokeStyle = 'rgba(80,76,70,0.55)'; g.lineWidth = W * 0.012;
    g.beginPath(); g.moveTo(...s(0.16, 0.5)); g.lineTo(...s(0.84, 0.49)); g.stroke();
    g.lineWidth = W * 0.006; g.beginPath(); g.moveTo(...s(0.5, 0.22)); g.lineTo(...s(0.48, 0.86)); g.moveTo(...s(0.3, 0.55)); g.lineTo(...s(0.24, 0.84)); g.moveTo(...s(0.7, 0.55)); g.lineTo(...s(0.76, 0.83)); g.stroke();
    // mano con cigarro
    g.fillStyle = '#18171a'; g.beginPath(); g.ellipse(...s(0.86, 0.6), W * 0.045, H * 0.022, 0.3, 0, 7); g.fill();
    g.fillStyle = '#e6e0d2'; g.fillRect(...s(0.88, 0.594), W * 0.07, H * 0.007);
    g.fillStyle = '#ff7a2a'; g.beginPath(); g.arc(...s(0.955, 0.597), W * 0.014, 0, 7); g.fill();
  },

  bulb(g, W, H) {
    g.fillStyle = '#121214'; g.fillRect(W * 0.485, 0, W * 0.03, H * 0.72);
    g.fillStyle = '#2b2e33';
    g.beginPath(); g.moveTo(W * 0.42, H * 0.7); g.lineTo(W * 0.58, H * 0.7); g.lineTo(W * 0.98, H * 0.9); g.lineTo(W * 0.02, H * 0.9); g.closePath(); g.fill();
    g.fillStyle = '#3f444b'; g.fillRect(W * 0.02, H * 0.885, W * 0.96, H * 0.02);
    g.fillStyle = '#ffe2a8'; g.beginPath(); g.ellipse(W * 0.5, H * 0.93, W * 0.16, H * 0.045, 0, 0, 7); g.fill();
    g.fillStyle = '#fff6dc'; g.beginPath(); g.ellipse(W * 0.5, H * 0.925, W * 0.07, H * 0.02, 0, 0, 7); g.fill();
  },

  tape(g, W, H, which) {
    g.fillStyle = C.yellow; g.fillRect(0, H * 0.12, W, H * 0.76);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, H * 0.78, W, H * 0.1);
    g.fillStyle = C.ink; g.font = `bold ${H * 0.44}px "Arial Narrow", Arial, sans-serif`; g.textBaseline = 'middle';
    const txt = which === 'b' ? 'NO PASAR  ✕  ESCENA DEL CRIMEN  ✕  ' : 'ESCENA DEL CRIMEN  ✕  NO PASAR  ✕  ';
    const tw = g.measureText(txt).width;
    for (let x = which === 'b' ? -tw * 0.3 : 0; x < W; x += tw) g.fillText(txt, x, H * 0.52);
    // arrugas
    const r = rng(which === 'b' ? 61 : 62);
    for (let i = 0; i < 9; i++) { const x = r() * W; const grd = g.createLinearGradient(x - 20, 0, x + 20, 0); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(0.5, 'rgba(0,0,0,0.22)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(x - 20, H * 0.12, 40, H * 0.76); }
  },

  frame(g, W, H) {
    // marco de papel oscuro con hueco rasgado (efecto diorama / teatrillo)
    const r = rng(71);
    g.fillStyle = '#0d0c0e'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.03})`; g.fillRect(r() * W, r() * H, 2, 2); }
    g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    const x0 = W * 0.2, y0 = H * 0.2, x1 = W * 0.8, y1 = H * 0.8, step = W / 140;
    g.beginPath(); g.moveTo(x0, y0);
    let j = 0;
    const jit = () => { j += (r() - 0.5) * 6; j *= 0.85; return j + (r() - 0.5) * 5; };
    for (let x = x0; x <= x1; x += step) g.lineTo(x, y0 + jit());
    for (let y = y0; y <= y1; y += step) g.lineTo(x1 + jit(), y);
    for (let x = x1; x >= x0; x -= step) g.lineTo(x, y1 + jit());
    for (let y = y1; y >= y0; y -= step) g.lineTo(x0 + jit(), y);
    g.closePath(); g.fill(); g.restore();
  },
};

/** Permite registrar dibujos extra (por ejemplo, los de una escena concreta). */
export function addDrawers(extra) { Object.assign(drawers, extra); }

/** Dibuja la capa procedural `name` ("marker:3", "tape:a"...) en un canvas de W×H. */
export function drawProcedural(spec, W, H) {
  const [name, arg] = spec.split(':');
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const fn = drawers[name];
  if (!fn) { g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, W, H); return c; }
  fn(g, c.width, c.height, arg);
  return c;
}
