# Recortes (PNG)

Pon aquí los PNG con fondo transparente, uno por capa, con el nombre del id de la capa
(`detective.png`, `escritorio.png`…). Luego, en `public/scene.json`, rellena el campo `src`:

```json
{ "id": "detective", "src": "./assets/cutouts/detective.png", ... }
```

- Se respeta la **altura** de `size`; el ancho sale de la proporción del PNG
  (pon `"keepAspect": false` para forzar el ancho de `size`).
- El margen transparente sobrante se recorta solo.
- El borde blanco de papel, el grano y las sombras se añaden automáticamente.
- Si el PNG falta o no carga, la escena usa el dibujo procedural de esa capa.
