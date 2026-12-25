# Expediente 0214 · escena papercraft noir (three.js)

Diorama 3D de una habitación de hotel ficticia hecha con recortes de papel por capas:
sombras suaves entre capas, grano y fibra de papel, cámara con parallax y "dolly",
cinta policial que ondea, bombilla que oscila, lluvia con rayos y postproceso de cine negro.
Todo es inventado: no hay personas ni casos reales.

## Arrancar

```bash
npm install
npm run dev        # abre http://localhost:5173
npm run build      # genera dist/ (abrible desde cualquier servidor estático)
```

## Controles

| Tecla / botón | Qué hace |
|---|---|
| Ratón o dedo | Parallax de cámara |
| 1–5 | Planos: general, pistas, detective, tablón, ventana |
| Espacio / Recorrido | Recorrido automático por los planos (cada 9 s) |
| R / Rayo | Lanza un relámpago |
| Lluvia, Bombilla, Grano | Activan o quitan cada efecto |
| Cine 2.39 | Bandas negras de cine |
| Grabar 10 s | Graba un clip .webm del lienzo (solo en local, no en el visor incrustado) |

Parámetros de URL útiles para capturas: `?shot=pistas`, `?bolt=2000` (rayo a los 2 s),
`?hide=marco,cinta-a` (ocultar capas), `?nopost` (sin postproceso), `?capture`.

## Cómo está hecho

```
public/scene.json          manifiesto: una entrada por capa (posición, tamaño, borde, animación, luz)
public/assets/cutouts/     aquí van los PNG que sustituyen a los recortes procedurales
src/paper.js               "papelizador": borde de corte, grano, fibra y recorte de alfa
src/cutouts.js             dibujos procedurales (placeholder de cada capa)
src/scene.js               crea cada capa: material, sombra con forma exacta, aleteo, luces, humo
src/post.js                shader noir: gradación, viñeta, grano, aberración, destello, bandas
src/main.js                render, luces, lluvia, rayos, cámara, interfaz
scripts/fal-generate.mjs   genera recortes con fal y los conecta a scene.json
scripts/prompts.json       prompts de fal por capa
```

Claves visuales:
- Cada capa es un plano con `alphaTest` y `customDepthMaterial`/`customDistanceMaterial`, así
  la sombra tiene la silueta exacta del papel. Una luz clave frontal (spot con `shadow.radius`)
  hace que cada capa proyecte una sombra suave sobre la de detrás.
- La luna entra por la ventana (la persiana es parte del recorte de la pared) y dibuja las
  lamas en el suelo. Los rayos disparan la intensidad de la luna.
- El aleteo se hace en el vertex shader con un atributo `aFlex` (peso por vértice) y se aplica
  también a los materiales de sombra.
- Cualquier imagen (procedural o PNG) pasa por `paperize()`: borde de papel irregular,
  grano, manchas suaves y alfa endurecido.

## Meter imágenes generadas con fal

1. Saca una clave en fal.ai y expórtala: `export FAL_KEY=...` (en Windows PowerShell: `$env:FAL_KEY="..."`).
2. Instala el cliente: `npm i @fal-ai/client`.
3. Revisa los prompts en `scripts/prompts.json` (todo ficticio).
4. Simula primero, sin gastar: `npm run fal:generate`
5. Genera de verdad (todas o algunas capas):
   `npm run fal:generate -- --run` o `npm run fal:generate -- --run detective silla`

El script genera la imagen, le quita el fondo, guarda `public/assets/cutouts/<id>.png` y
rellena `src` en `scene.json`. También puedes poner a mano cualquier PNG transparente
(de fal, Flow, Photoshop…) y escribir su ruta en `src`.

Para añadir una capa nueva, copia una entrada en `scene.json` con otro `id`, ajusta
`position` (x, y, z; el suelo está en y = -3, `onFloor: true` la apoya sola) y `size`,
y pon su PNG en `src`.

## Verificar la cámara y mezclar el audio

- `npm run check:camera -- bigoni-e01` mide, fotograma a fotograma, la velocidad de giro de la
  cámara (límite 10 °/s; 30 °/s en un tramo con `--circle INICIO FIN` o `camera.circle: [ini, fin]`
  en el JSON), los giros bruscos y los empujones de velocidad. Código de salida 1 si algo pasa
  el límite. Usa la misma curva y el mismo `sway` que `render.js`, sin abrir Chrome.
- `npm run mix:audio -- voz.wav ambiente.wav salida.wav` baja el ambiente (lluvia, mar, música)
  justo cuando entra la voz y lo sube en los huecos, con un solo comando de FFmpeg
  (`sidechaincompress`). Ajustes por variables de entorno: `DUCK_THRESHOLD`, `DUCK_RATIO`,
  `DUCK_ATTACK_MS`, `DUCK_RELEASE_MS`.

Ambas ideas y sus umbrales vienen de [nocodehack/film-director](https://github.com/nocodehack/film-director)
(Apache 2.0); el código está reescrito en JS. Ver `NOTICE-film-director.md`.
