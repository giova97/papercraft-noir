#!/usr/bin/env node
/**
 * Renderiza una escena fotograma a fotograma (sin tirones) y la monta en MP4.
 *
 *   npm run render -- bigoni-e01
 *   npm run render -- bigoni-e01 --frames 0-60     (solo un tramo, para pruebas)
 *   npm run render -- bigoni-e01 --force           (rehace todo; por defecto se reanuda saltando los PNG que ya existen)
 *
 * Salida en renders/<archivo>/: PNG con textos, PNG limpios y, si hay ffmpeg,
 * <archivo>.mp4 (con textos) y <archivo>_LIMPIO.mp4 (sin textos, para el montaje).
 * Chrome: usa CHROME_PATH o la ruta típica de Windows/macOS/Linux.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const sceneId = args.find((a) => !a.startsWith('--')) || 'bigoni-e01';
const force = args.includes('--force');
const rangeArg = args.includes('--frames') ? args[args.indexOf('--frames') + 1] : null;

const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);
const chrome = chromeCandidates.find((p) => fs.existsSync(p));
if (!chrome) { console.error('No encuentro Chrome. Define CHROME_PATH con la ruta a chrome.exe.'); process.exit(1); }

const server = await createServer({ root, logLevel: 'error', server: { port: 5199, strictPort: false } });
await server.listen();
const url = server.resolvedUrls.local[0];

const gpuArgs = process.platform === 'linux' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'];
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', ...gpuArgs] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('Error en la página:', e.message));
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
await page.goto(`${url}render.html?scene=${sceneId}&capture`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.__studioReady === true', { timeout: 180000 });
const info = await page.evaluate(() => window.__studio.info);
await page.setViewport({ width: info.width, height: info.height, deviceScaleFactor: 1 });

const outDir = path.join(root, 'renders', info.file);
const dirs = { text: path.join(outDir, 'textos'), clean: path.join(outDir, 'limpio') };
for (const d of Object.values(dirs)) fs.mkdirSync(d, { recursive: true });

let [from, to] = [0, info.frames - 1];
if (rangeArg) { const [a, b] = rangeArg.split('-').map(Number); from = a; to = Math.min(b, to); }
const clip = { x: 0, y: 0, width: info.width, height: info.height };
const t0 = Date.now();
// Reanudable: se salta el fotograma si ya existen sus dos PNG (usa --force para rehacerlos).
// Cada PNG se escribe en un .tmp y se renombra al terminar, así un corte no deja archivos a medias.
const exists = (f) => { try { return fs.statSync(f).size > 0; } catch { return false; } };
const shoot = async (dir, name) => {
  const tmp = path.join(dir, name + '.tmp');
  await page.screenshot({ path: tmp, type: 'png', clip });
  fs.renameSync(tmp, path.join(dir, name));
};
for (const d of Object.values(dirs)) for (const f of fs.readdirSync(d)) if (f.endsWith('.tmp')) fs.rmSync(path.join(d, f));
let skipped = 0, rendered = 0;
for (let i = from; i <= to; i++) {
  const name = String(i).padStart(5, '0') + '.png';
  const total = to - from + 1;
  if (!force && exists(path.join(dirs.text, name)) && exists(path.join(dirs.clean, name))) {
    skipped++;
    process.stdout.write(`\rFotograma ${i - from + 1}/${total} · ya existe (saltados ${skipped})   `);
    continue;
  }
  await page.evaluate((i) => window.__studio.frame(i, true), i);
  await shoot(dirs.text, name);
  await page.evaluate(() => window.__studio.setText(false));
  await shoot(dirs.clean, name);
  rendered++;
  const done = i - from + 1;
  const eta = ((Date.now() - t0) / rendered) * (total - done) / 1000;
  process.stdout.write(`\rFotograma ${done}/${total} · faltan ~${Math.round(eta)} s   `);
}
console.log(`\nRenderizados ${rendered}, saltados ${skipped} (ya estaban en disco).`);
await browser.close();
await server.close();

const ff = spawnSync('ffmpeg', ['-version']);
if (ff.status !== 0) {
  console.log(`Sin ffmpeg: tienes las secuencias PNG en ${outDir} (Filmora y DaVinci las importan como secuencia).`);
  process.exit(0);
}
for (const [kind, dir] of Object.entries(dirs)) {
  const out = path.join(outDir, `${info.file}${kind === 'clean' ? '_LIMPIO' : ''}.mp4`);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(info.fps), '-start_number', String(from), '-i', path.join(dir, '%05d.png'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (r.status === 0) console.log('Listo:', out);
}
