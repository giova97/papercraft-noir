#!/usr/bin/env node
/**
 * Mezcla voz + ambiente con ducking en UN solo comando de FFmpeg: el ambiente (lluvia, mar,
 * música) baja justo cuando entra la voz y vuelve en los huecos. Sale tan largo como el ambiente.
 *
 *   npm run mix:audio -- voz.wav ambiente.wav salida.wav
 *
 * Requiere ffmpeg y ffprobe en el PATH. Ajustes con variables de entorno:
 *   DUCK_THRESHOLD (0.015)  DUCK_RATIO (12)  DUCK_ATTACK_MS (60)  DUCK_RELEASE_MS (500)
 *
 * Cadena adaptada de nocodehack/film-director (Apache 2.0), scripts/mix.py; ver NOTICE-film-director.md.
 */
import { spawnSync } from 'node:child_process';

const [voice, bed, out] = process.argv.slice(2);
if (!voice || !bed || !out) { console.error('Uso: npm run mix:audio -- VOZ AMBIENTE SALIDA.wav'); process.exit(2); }
const env = (k, d) => process.env[k] ?? d;

const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', bed], { encoding: 'utf8' });
const dur = parseFloat(probe.stdout);
if (probe.status !== 0 || !(dur > 0)) { console.error('ffprobe no pudo leer la duración de', bed); process.exit(1); }

const filter = [
  '[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,apad,asplit[v0][key]',
  '[v0]adelay=150:all=1[voice]',
  '[1:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=150:all=1,apad[bed]',
  `[bed][key]sidechaincompress=threshold=${env('DUCK_THRESHOLD', 0.015)}:ratio=${env('DUCK_RATIO', 12)}:attack=${env('DUCK_ATTACK_MS', 60)}:release=${env('DUCK_RELEASE_MS', 500)}[ducked]`,
  '[voice][ducked]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.85:level=false,atrim=start=0.15,asetpts=PTS-STARTPTS',
].join(';');

const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', voice, '-i', bed, '-filter_complex', filter, '-t', String(dur), '-c:a', 'pcm_s16le', out], { stdio: 'inherit' });
process.exit(r.status ?? 1);
