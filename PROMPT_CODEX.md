# Prompt para Codex — revisión de «Despertar»

Eres revisor de código y de diseño de juego. Vas a revisar **Despertar**, un roguelike fan (personal, no comercial) inspirado en *Solo Leveling*. Es una PWA para iPhone hecha con Vite 8 + TypeScript (sin framework). La ha programado otra IA (Claude) a partir de un diseño acordado con el usuario.

## Dónde está todo
- Repositorio local: `/home/adri/workspace/ClaudeCode/despertar` (rama `main`, commits atómicos). En GitHub: https://github.com/asanchezm24/despertar
- Juego publicado (GitHub Pages, se despliega solo con cada push a `main`): https://asanchezm24.github.io/despertar/
- Diseño acordado con el usuario: `DISENO.md` (es la fuente de verdad sobre lo que el usuario quiere).
- Decisiones que Claude tomó por su cuenta: `DECISIONES.md`.
- Notas de memoria de Claude sobre el proyecto (contexto y preferencias del usuario):
  - `/home/adri/.claude/projects/-home-adri-workspace-ClaudeCode/memory/despertar-juego.md`
  - `/home/adri/.claude/projects/-home-adri-workspace-ClaudeCode/memory/despertar-autonomia.md`
  - Índice: `/home/adri/.claude/projects/-home-adri-workspace-ClaudeCode/memory/MEMORY.md` (solo las entradas «Despertar»).
- Código:
  - `src/core`: motor. Lo principal es `game.ts` (clase `Game`: días, mazmorras, eventos, tienda, herrero, Torre, despertares…). También `combat.ts`, `player.ts`, `loot.ts`, `meta.ts`, `save.ts`, `rng.ts`, `types.ts` y `autoplay.ts` (bot de simulación).
  - `src/data`: contenido (habilidades, clases, afinidades, enemigos, objetos, eventos, sinergias, personajes, test).
  - `src/ui`: `app.ts` (controlador), `screens/*`, `components.ts`, `audio.ts`, `haptics.ts`.
  - `test/sim.test.ts` y `scripts/balance.test.ts`.

## Entorno
Node está en `~/.local/node`. Antes de cada comando:
`export LD_LIBRARY_PATH=$HOME/.local/node/lib/sys PATH=$HOME/.local/node/bin:$PATH`
Comandos: `npm test`, `npm run balance` (o `N=80 npm run balance`), `npx tsc --noEmit`, `npm run build`, `npm run dev`.

## Qué tienes que hacer
1. **Cumplimiento del diseño**: compara `DISENO.md` con el código. Avisa de cualquier punto que no se cumpla. Presta especial atención a:
   - Sin clase al empezar; la clase se elige al **nivel 10** (nunca por días).
   - La fusión de clases es muy rara.
   - Las clases ocultas salen de cadenas de eventos.
   - La afinidad la elige el jugador y puede despertar otras durante la run.
   - Monarca/Fragmento depende de la **afinidad**, no de la clase. Su probabilidad sale de las victorias con esa afinidad, la racha de victorias seguidas (se pierde al perder) y la resonancia, más un mega despertar raro.
   - El coste de tiempo es variable y las mazmorras largas congelan el día.
   - La Torre se desbloquea tras 10 runs y deja un legado solo para la siguiente run.
   - Los personajes de la serie aparecen en eventos.
2. **Bugs**: estados imposibles, partidas que se atascan (cola de escenas, combate, `settle()`), datos que no se guardan bien o no se recuperan al recargar, eventos que hacen referencia a ids inexistentes, sinergias que no se pueden activar nunca, habilidades con `special` que el motor no implementa, errores al pasar de un día a otro o al salir y entrar en mazmorras y en la Torre.
3. **UI/PWA en iPhone**: safe areas, que todo se pueda pulsar con el pulgar, scroll, instalación, funcionamiento offline, actualización del service worker, audio que solo arranca tras un gesto, y las rutas con `BASE_PATH` para GitHub Pages.
4. **Equilibrio**: el usuario pidió que fuera «algo más difícil, pero no mucho»; ahora el bot gana ~38 % (antes ~45 %). Ejecuta `N=160 npm run balance` y valora la curva de dificultad, el jefe final, la frecuencia de despertares y fusiones y la progresión de la Torre.
5. **Calidad**: código muerto, duplicado o frágil, tipos `any`, y textos en castellano con erratas.

## Cómo entregar el resultado
**No cambies el código.** Escribe un informe `REVISION_CODEX.md` en la raíz del repo con:
- Una lista numerada de hallazgos ordenada por gravedad (crítico / importante / menor). Cada uno con: archivo:línea, qué pasa, cómo reproducirlo y la corrección que propones.
- Una sección aparte, **«Recomendaciones extra»**, con mejoras de jugabilidad o contenido para terminar el juego (máx. 10, priorizadas).
- Una sección **«Dudas para el usuario»** con las decisiones de `DECISIONES.md` que creas que el usuario debería confirmar.

El usuario aprobará qué puntos se corrigen y Claude hará las correcciones.
