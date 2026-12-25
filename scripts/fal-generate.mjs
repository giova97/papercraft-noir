#!/usr/bin/env node
/**
 * Genera recortes PNG con fal y los conecta a la escena.
 *
 *   node scripts/fal-generate.mjs                  -> simulación: muestra qué haría, no gasta créditos
 *   FAL_KEY=xxx node scripts/fal-generate.mjs --run               -> genera todas las capas de prompts.json
 *   FAL_KEY=xxx node scripts/fal-generate.mjs --run detective silla  -> solo esas capas
 *
 * Pasos por capa: imagen (modelo "image") -> quitar fondo (modelo "removeBackground")
 * -> guarda public/assets/cutouts/<id>.png -> pone "src" en public/scene.json.
 * La escena añade sola el borde de papel, el grano y las sombras.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(await fs.readFile(path.join(root, 'scripts/prompts.json'), 'utf8'));
const manifestPath = path.join(root, 'public/scene.json');
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));

const args = process.argv.slice(2);
const run = args.includes('--run');
const only = args.filter((a) => !a.startsWith('--'));
const ids = Object.keys(cfg.layers).filter((id) => !only.length || only.includes(id));

const unknown = ids.filter((id) => !manifest.layers.some((l) => l.id === id));
if (unknown.length) { console.error('Estas capas no existen en scene.json:', unknown.join(', ')); process.exit(1); }

if (!run) {
  console.log('Simulación (no se llama a fal). Añade --run y FAL_KEY para generar de verdad.\n');
  for (const id of ids) {
    const L = cfg.layers[id];
    console.log(`• ${id}  ${L.size.width}x${L.size.height}\n  ${cfg.models.image}: "${L.prompt}, ${cfg.style}"\n  ${cfg.models.removeBackground} -> public/assets/cutouts/${id}.png\n`);
  }
  process.exit(0);
}

if (!process.env.FAL_KEY) { console.error('Falta la variable FAL_KEY.'); process.exit(1); }
let fal;
try { ({ fal } = await import('@fal-ai/client')); }
catch { console.error('Instala el cliente: npm i @fal-ai/client'); process.exit(1); }
fal.config({ credentials: process.env.FAL_KEY });

const outDir = path.join(root, 'public/assets/cutouts');
await fs.mkdir(outDir, { recursive: true });

for (const id of ids) {
  const L = cfg.layers[id];
  process.stdout.write(`→ ${id}: generando… `);
  const img = await fal.subscribe(cfg.models.image, {
    input: { prompt: `${L.prompt}, ${cfg.style}`, image_size: L.size, num_images: 1 },
  });
  const imageUrl = img.data?.images?.[0]?.url;
  if (!imageUrl) throw new Error(`Sin imagen para ${id}`);

  process.stdout.write('quitando fondo… ');
  const cut = await fal.subscribe(cfg.models.removeBackground, { input: { image_url: imageUrl } });
  const pngUrl = cut.data?.image?.url;
  if (!pngUrl) throw new Error(`Sin recorte para ${id}`);

  const buf = Buffer.from(await (await fetch(pngUrl)).arrayBuffer());
  const file = path.join(outDir, `${id}.png`);
  await fs.writeFile(file, buf);

  const layer = manifest.layers.find((l) => l.id === id);
  layer.src = `./assets/cutouts/${id}.png`;
  console.log(`listo (${(buf.length / 1024).toFixed(0)} KB)`);
}

await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('\nscene.json actualizado. Ejecuta "npm run dev" para verlo.');
