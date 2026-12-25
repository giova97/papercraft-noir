// Dibujos procedurales para la escena del garaje (caso real: reconstrucción respetuosa).
// Sin personas reconocibles, sin cuerpos, sin logos ni marcas. Los carros son genéricos.
import { rng } from './paper.js';
import { addDrawers } from './cutouts.js';

function sedanPath(g, W, H) {
  // perfil de sedán genérico mirando a la izquierda (maletero a la derecha)
  const s = (x, y) => [W * x, H * y];
  g.beginPath();
  g.moveTo(...s(0.02, 0.62));
  g.bezierCurveTo(...s(0.02, 0.5), ...s(0.05, 0.46), ...s(0.12, 0.44));
  g.lineTo(...s(0.27, 0.4));
  g.bezierCurveTo(...s(0.33, 0.24), ...s(0.38, 0.12), ...s(0.47, 0.1));
  g.lineTo(...s(0.66, 0.1));
  g.bezierCurveTo(...s(0.73, 0.11), ...s(0.78, 0.26), ...s(0.82, 0.36));
  g.lineTo(...s(0.95, 0.4));
  g.bezierCurveTo(...s(0.99, 0.42), ...s(0.99, 0.5), ...s(0.985, 0.66));
  g.lineTo(...s(0.97, 0.76));
  g.lineTo(...s(0.03, 0.76));
  g.closePath();
}

function wheel(g, cx, cy, r) {
  g.fillStyle = '#0d0e0c'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.fillStyle = '#6d7068'; g.beginPath(); g.arc(cx, cy, r * 0.58, 0, 7); g.fill();
  g.fillStyle = '#3a3c37'; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * r * 0.32, cy + Math.sin(a) * r * 0.32, r * 0.1, r * 0.17, a, 0, 7); g.fill(); }
  g.fillStyle = '#9a9c94'; g.beginPath(); g.arc(cx, cy, r * 0.12, 0, 7); g.fill();
}

addDrawers({
  daylight(g, W, H) {
    const r = rng(81);
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#cfd6c2'); grd.addColorStop(0.6, '#e9ead8'); grd.addColorStop(1, '#b9b9a2');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // edificio de apartamentos genérico al fondo
    g.fillStyle = '#9a9a86'; g.fillRect(W * 0.52, H * 0.28, W * 0.4, H * 0.4);
    g.fillStyle = '#87877a';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) g.fillRect(W * (0.54 + x * 0.042), H * (0.31 + y * 0.07), W * 0.024, H * 0.04);
    g.fillStyle = '#a8a893'; g.beginPath(); g.moveTo(W * 0.5, H * 0.29); g.lineTo(W * 0.72, H * 0.2); g.lineTo(W * 0.94, H * 0.29); g.fill();
    // árboles
    for (let k = 0; k < 14; k++) {
      const x = r() * W, y = H * (0.5 + r() * 0.1), rad = W * (0.03 + r() * 0.04);
      g.fillStyle = `rgba(${70 + r() * 20},${82 + r() * 20},${62},0.95)`;
      for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + (r() - 0.5) * rad, y + (r() - 0.5) * rad * 0.6, rad * (0.5 + r() * 0.4), 0, 7); g.fill(); }
      g.fillRect(x - rad * 0.08, y, rad * 0.16, H * 0.2);
    }
    // calle y bordillo
    g.fillStyle = '#8c8b7c'; g.fillRect(0, H * 0.7, W, H * 0.3);
    g.fillStyle = '#d3d1bd'; g.fillRect(0, H * 0.7, W, H * 0.012);
  },

  garagewall(g, W, H) {
    const r = rng(91);
    g.fillStyle = '#4b4d44'; g.fillRect(0, 0, W, H);
    // bloques de hormigón
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 3;
    for (let y = H * 0.2; y < H * 0.9; y += H * 0.05) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); const off = (Math.round(y / (H * 0.05)) % 2) * W * 0.025; for (let x = off; x < W; x += W * 0.05) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + H * 0.05); g.stroke(); } }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,240' : '0,0,0'},${r() * 0.06})`; g.fillRect(r() * W, r() * H, 3, 3); }
    // churretones de humedad
    for (let i = 0; i < 18; i++) { const x = r() * W; const grd = g.createLinearGradient(0, H * 0.2, 0, H * (0.4 + r() * 0.4)); grd.addColorStop(0, 'rgba(20,22,15,0.35)'); grd.addColorStop(1, 'rgba(20,22,15,0)'); g.fillStyle = grd; g.fillRect(x, H * 0.2, W * (0.004 + r() * 0.01), H * 0.6); }
    // techo con viga y tuberías
    g.fillStyle = '#2b2c26'; g.fillRect(0, 0, W, H * 0.2);
    g.fillStyle = '#3a3b33'; g.fillRect(0, H * 0.17, W, H * 0.035);
    g.fillStyle = '#5a5b50'; g.fillRect(0, H * 0.06, W, H * 0.018); g.fillRect(0, H * 0.1, W, H * 0.012);
    // franja pintada a media altura
    g.fillStyle = '#8f8452'; g.fillRect(0, H * 0.56, W, H * 0.02);
    // números de plaza sobre la pared
    g.textAlign = 'center';
    // franjas de peligro en el zócalo
    for (let x = 0; x < W; x += W * 0.02) { g.fillStyle = Math.round(x / (W * 0.02)) % 2 ? '#1c1d18' : '#9d8f45'; g.beginPath(); g.moveTo(x, H * 0.92); g.lineTo(x + W * 0.02, H * 0.92); g.lineTo(x + W * 0.01, H); g.lineTo(x - W * 0.01, H); g.fill(); }
    // abertura de salida (transparente): deja entrar la luz del día
    const ox = W * 0.62, oy = H * 0.2, ow = W * 0.3, oh = H * 0.72;
    g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(ox, oy, ow, oh); g.restore();
    // barrera de salida
    g.fillStyle = '#2b2c26'; g.fillRect(ox + ow * 0.08, oy + oh * 0.55, W * 0.012, oh * 0.45);
    g.fillStyle = '#d9d4bc'; g.fillRect(ox + ow * 0.08, oy + oh * 0.55, ow * 0.62, H * 0.016);
    g.fillStyle = '#a23a2e'; for (let k = 0; k < 6; k++) g.fillRect(ox + ow * (0.12 + k * 0.1), oy + oh * 0.55, ow * 0.045, H * 0.016);
    // letrero de salida (genérico)
    g.fillStyle = '#20231d'; g.fillRect(ox + ow * 0.3, oy - H * 0.075, ow * 0.4, H * 0.06);
    g.fillStyle = '#cfd59a'; g.font = `bold ${H * 0.04}px "Oswald", Arial, sans-serif`; g.fillText('EXIT', ox + ow * 0.5, oy - H * 0.03);
  },

  garagefloor(g, W, H) {
    const r = rng(101);
    g.fillStyle = '#3f4038'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,235' : '0,0,0'},${r() * 0.07})`; g.fillRect(r() * W, r() * H, 2 + r() * 3, 2 + r() * 3); }
    // juntas de dilatación
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3;
    for (let x = 0; x < W; x += W / 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    // líneas de plaza
    g.fillStyle = 'rgba(214,210,186,0.7)';
    for (const x of [0.06, 0.22, 0.38, 0.54]) g.fillRect(W * x, H * 0.02, W * 0.006, H * 0.55);
    // manchas de aceite y marcas de rueda
    for (let i = 0; i < 10; i++) { const x = r() * W, y = H * (0.1 + r() * 0.8), rad = W * (0.01 + r() * 0.03); const s = g.createRadialGradient(x, y, 0, x, y, rad); s.addColorStop(0, 'rgba(10,10,6,0.45)'); s.addColorStop(1, 'rgba(10,10,6,0)'); g.fillStyle = s; g.beginPath(); g.ellipse(x, y, rad * 1.6, rad, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(15,15,10,0.18)'; g.lineWidth = W * 0.008;
    for (let k = 0; k < 4; k++) { g.beginPath(); const y = H * (0.6 + k * 0.08); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y - H * 0.1, W * 0.6, y + H * 0.05, W, y - H * 0.08); g.stroke(); }
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, 'rgba(0,0,0,0.45)'); s.addColorStop(0.5, 'rgba(0,0,0,0.05)'); s.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = s; g.fillRect(0, 0, W, H);
  },

  pillar(g, W, H) {
    g.fillStyle = '#5a5c52'; g.fillRect(W * 0.06, 0, W * 0.88, H);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(W * 0.7, 0, W * 0.24, H);
    for (let y = H * 0.82; y < H; y += H * 0.03) { g.fillStyle = Math.round(y / (H * 0.03)) % 2 ? '#1c1d18' : '#a8994c'; g.fillRect(W * 0.06, y, W * 0.88, H * 0.03); }
    g.fillStyle = '#d6d2b8'; g.font = `bold ${W * 0.4}px "Oswald", Arial, sans-serif`; g.textAlign = 'center'; g.fillText('B', W * 0.42, H * 0.4);
  },

  sedan(g, W, H, tone) {
    const white = tone !== 'dark';
    sedanPath(g, W, H);
    g.fillStyle = white ? '#e3e1d6' : '#23251f'; g.fill();
    // sombreado inferior
    g.save(); sedanPath(g, W, H); g.clip();
    const sh = g.createLinearGradient(0, H * 0.4, 0, H * 0.78); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, white ? 'rgba(40,40,30,0.35)' : 'rgba(0,0,0,0.45)');
    g.fillStyle = sh; g.fillRect(0, 0, W, H);
    g.fillStyle = white ? 'rgba(255,255,250,0.5)' : 'rgba(255,255,240,0.08)'; g.fillRect(0, H * 0.43, W, H * 0.012);
    g.restore();
    // ventanas
    g.fillStyle = white ? '#1d201b' : '#121310';
    g.beginPath(); g.moveTo(W * 0.31, H * 0.38); g.bezierCurveTo(W * 0.36, H * 0.24, W * 0.4, H * 0.15, W * 0.47, H * 0.14); g.lineTo(W * 0.55, H * 0.14); g.lineTo(W * 0.55, H * 0.38); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(W * 0.575, H * 0.14); g.lineTo(W * 0.65, H * 0.14); g.bezierCurveTo(W * 0.7, H * 0.15, W * 0.74, H * 0.27, W * 0.77, H * 0.36); g.lineTo(W * 0.575, H * 0.38); g.closePath(); g.fill();
    g.fillStyle = 'rgba(200,210,190,0.12)'; g.beginPath(); g.moveTo(W * 0.42, H * 0.17); g.lineTo(W * 0.47, H * 0.17); g.lineTo(W * 0.4, H * 0.36); g.lineTo(W * 0.35, H * 0.36); g.fill();
    // líneas de puertas y manillas
    g.strokeStyle = white ? 'rgba(60,60,50,0.55)' : 'rgba(0,0,0,0.6)'; g.lineWidth = Math.max(2, W * 0.003);
    g.beginPath(); g.moveTo(W * 0.56, H * 0.14); g.lineTo(W * 0.565, H * 0.72); g.moveTo(W * 0.3, H * 0.4); g.lineTo(W * 0.31, H * 0.72); g.moveTo(W * 0.79, H * 0.38); g.lineTo(W * 0.78, H * 0.72); g.stroke();
    // línea del maletero (cerrado)
    g.beginPath(); g.moveTo(W * 0.83, H * 0.37); g.lineTo(W * 0.965, H * 0.41); g.stroke();
    g.fillStyle = white ? '#8c8a7e' : '#4a4b42'; g.fillRect(W * 0.43, H * 0.46, W * 0.04, H * 0.018); g.fillRect(W * 0.66, H * 0.46, W * 0.04, H * 0.018);
    // faros (sin logos)
    g.fillStyle = '#7a2a22'; g.beginPath(); g.moveTo(W * 0.955, H * 0.43); g.lineTo(W * 0.985, H * 0.45); g.lineTo(W * 0.985, H * 0.52); g.lineTo(W * 0.95, H * 0.5); g.fill();
    g.fillStyle = '#c9c7a8'; g.beginPath(); g.moveTo(W * 0.02, H * 0.52); g.lineTo(W * 0.07, H * 0.47); g.lineTo(W * 0.1, H * 0.5); g.lineTo(W * 0.03, H * 0.56); g.fill();
    // espejo
    g.fillStyle = white ? '#d8d6ca' : '#1b1c17'; g.beginPath(); g.ellipse(W * 0.3, H * 0.37, W * 0.02, H * 0.03, 0, 0, 7); g.fill();
    wheel(g, W * 0.19, H * 0.74, H * 0.15);
    wheel(g, W * 0.8, H * 0.74, H * 0.15);
  },

  patrol(g, W, H) {
    // SUV de patrulla genérica, vista lateral, sin escudos ni rótulos
    const s = (x, y) => [W * x, H * y];
    g.beginPath();
    g.moveTo(...s(0.02, 0.7)); g.lineTo(...s(0.03, 0.5)); g.bezierCurveTo(...s(0.04, 0.44), ...s(0.08, 0.42), ...s(0.16, 0.41));
    g.lineTo(...s(0.26, 0.4)); g.lineTo(...s(0.34, 0.2)); g.lineTo(...s(0.92, 0.19)); g.lineTo(...s(0.97, 0.24)); g.lineTo(...s(0.98, 0.72)); g.lineTo(...s(0.03, 0.78)); g.closePath();
    g.fillStyle = '#1b1d1a'; g.fill();
    // puertas blancas
    g.fillStyle = '#d9d7cb'; g.fillRect(...s(0.33, 0.42), W * 0.42, H * 0.3);
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = Math.max(2, W * 0.003);
    g.beginPath(); g.moveTo(...s(0.54, 0.22)); g.lineTo(...s(0.54, 0.74)); g.moveTo(...s(0.76, 0.22)); g.lineTo(...s(0.76, 0.74)); g.stroke();
    // ventanas
    g.fillStyle = '#0e100d';
    g.beginPath(); g.moveTo(...s(0.36, 0.23)); g.lineTo(...s(0.53, 0.23)); g.lineTo(...s(0.53, 0.38)); g.lineTo(...s(0.3, 0.39)); g.fill();
    g.fillRect(...s(0.555, 0.23), W * 0.195, H * 0.15); g.fillRect(...s(0.77, 0.23), W * 0.17, H * 0.15);
    // barra de luces
    g.fillStyle = '#121310'; g.fillRect(...s(0.45, 0.13), W * 0.3, H * 0.06);
    g.fillStyle = '#b8352c'; g.fillRect(...s(0.46, 0.14), W * 0.13, H * 0.04);
    g.fillStyle = '#3a56b0'; g.fillRect(...s(0.61, 0.14), W * 0.13, H * 0.04);
    // empujador delantero y ruedas
    g.fillStyle = '#0c0d0b'; g.fillRect(...s(0.0, 0.48), W * 0.035, H * 0.26);
    wheel(g, W * 0.18, H * 0.76, H * 0.15);
    wheel(g, W * 0.82, H * 0.76, H * 0.15);
  },

  officer(g, W, H) {
    // agente anónimo de espaldas, silueta
    const s = (x, y) => [W * x, H * y];
    g.fillStyle = '#151612';
    g.beginPath(); g.ellipse(...s(0.5, 0.1), W * 0.15, H * 0.06, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(...s(0.5, 0.055), W * 0.18, H * 0.02, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(...s(0.4, 0.05)); g.bezierCurveTo(...s(0.4, 0.0), ...s(0.6, 0.0), ...s(0.6, 0.05)); g.fill();
    g.beginPath();
    g.moveTo(...s(0.42, 0.16)); g.bezierCurveTo(...s(0.2, 0.18), ...s(0.14, 0.24), ...s(0.14, 0.32));
    g.lineTo(...s(0.12, 0.55)); g.lineTo(...s(0.2, 0.56)); g.lineTo(...s(0.24, 0.4));
    g.lineTo(...s(0.25, 0.58)); g.lineTo(...s(0.28, 0.98)); g.lineTo(...s(0.46, 0.98)); g.lineTo(...s(0.5, 0.64));
    g.lineTo(...s(0.54, 0.98)); g.lineTo(...s(0.72, 0.98)); g.lineTo(...s(0.75, 0.58));
    g.lineTo(...s(0.76, 0.4)); g.lineTo(...s(0.8, 0.56)); g.lineTo(...s(0.88, 0.55)); g.lineTo(...s(0.86, 0.32));
    g.bezierCurveTo(...s(0.86, 0.24), ...s(0.8, 0.18), ...s(0.58, 0.16)); g.closePath(); g.fill();
    // cinturón de servicio
    g.fillStyle = '#2b2c26'; g.fillRect(...s(0.24, 0.52), W * 0.52, H * 0.035);
    g.fillStyle = '#3a3b33'; g.fillRect(...s(0.27, 0.5), W * 0.07, H * 0.07); g.fillRect(...s(0.66, 0.5), W * 0.07, H * 0.07);
  },

  tube(g, W, H) {
    g.fillStyle = '#1a1b17'; g.fillRect(W * 0.18, 0, W * 0.012, H * 0.62); g.fillRect(W * 0.81, 0, W * 0.012, H * 0.62);
    g.fillStyle = '#3d3f37'; g.fillRect(W * 0.04, H * 0.6, W * 0.92, H * 0.22);
    g.fillStyle = '#eef6e8'; g.fillRect(W * 0.06, H * 0.82, W * 0.88, H * 0.12);
  },

  policetape(g, W, H, which) {
    g.fillStyle = '#d9b632'; g.fillRect(0, H * 0.12, W, H * 0.76);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, H * 0.78, W, H * 0.1);
    g.fillStyle = '#111111'; g.font = `bold ${H * 0.44}px "Arial Narrow", Arial, sans-serif`; g.textBaseline = 'middle';
    const txt = 'POLICE LINE   DO NOT CROSS   ';
    const tw = g.measureText(txt).width;
    for (let x = which === 'b' ? -tw * 0.4 : 0; x < W; x += tw) g.fillText(txt, x, H * 0.52);
    const r = rng(which === 'b' ? 111 : 112);
    for (let i = 0; i < 9; i++) { const x = r() * W; const grd = g.createLinearGradient(x - 20, 0, x + 20, 0); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(0.5, 'rgba(0,0,0,0.22)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(x - 20, H * 0.12, 40, H * 0.76); }
  },
});
