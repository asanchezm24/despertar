# Despertar

Roguelike de elecciones múltiples, por turnos, inspirado en *Solo Leveling*. Es un proyecto fan sin ánimo de lucro.
Es una PWA instalable en iPhone (Safari → Compartir → Añadir a pantalla de inicio) y funciona sin conexión.

## Desarrollo
```bash
npm install
npm run dev        # http://localhost:5173 (también desde el móvil en la misma red)
npm test           # tests + simulación rápida
npm run balance    # estadísticas de equilibrado (N=80 npm run balance)
npm run build      # build de producción en dist/
```

## Despliegue (GitHub Pages)
1. Crea un repositorio en GitHub (p. ej. `despertar`) y sube la rama `main`.
2. En *Settings → Pages*, en *Source*, elige **GitHub Actions**.
3. Cada push a `main` ejecuta `.github/workflows/deploy.yml` (tests + build con la ruta base correcta) y publica en `https://<usuario>.github.io/<repo>/`.

## Documentación
- `DISENO.md`: diseño acordado.
- `DECISIONES.md`: decisiones tomadas durante el desarrollo, pendientes de revisar.
- `public/assets/personajes/LEEME.md`: cómo añadir las ilustraciones de los personajes.

## Estructura
- `src/core`: motor (estado, combate, guardado, RNG, meta, bot de simulación).
- `src/data`: contenido (afinidades, clases, habilidades, enemigos, objetos, eventos, sinergias, personajes, test).
- `src/ui`: pantallas y componentes.
