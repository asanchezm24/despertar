# Prompt para Codex — segunda revisión de «Despertar»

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

## Contexto de esta segunda revisión
Ya hiciste una primera revisión (`REVISION_CODEX.md`, 29 hallazgos). Claude corrigió casi todos; lo que queda pendiente está en `DECISIONES.md` («Cambios tras la revisión de Codex»). Después, el usuario jugó y pidió una segunda ronda de cambios, descritos en `DECISIONES.md` → «Segunda ronda». Resumen:
- Afinidades equilibradas: los ataques de afinidad escalan con el mejor atributo y cada afinidad principal tiene una pasiva innata (`src/data/progression.ts`).
- 35 días y «Ímpetu»: un entrenamiento al día sin gastar el día desde el nivel 8 o con VIT 16 (`Game.hasImpetus`/`applyImpetus`).
- Un ataque en área por afinidad desde el nivel 3, y sinergias en cadena nuevas o mejoradas (`src/data/synergies.ts`).
- En combate: objetivo visible y ficha de ataque con el botón ⓘ y daño estimado (`skillPreview`).
- Maestría por uso (8/20/40), evolución de un ataque por afinidad, umbrales de atributos, dominio de afinidad y de armas.
- Armas con efecto al golpear y fusión con herencia de rasgos.
- Guardado manual y código de seguridad para exportar e importar (`save.ts`: `exportCode`/`parseCode`).
- IA enemiga situacional, ataques enemigos nuevos y fase 2 de los jefes (`planIntent`, `enemyAction`, `bossPhase`).
- Ilustraciones SVG de enemigos por arquetipo (`src/ui/enemy-art.ts`) y enemigos humanos propios para los eventos.

## Qué tienes que hacer
1. **Comprobar las correcciones de la primera revisión**: confirma, punto por punto, que cada hallazgo de `REVISION_CODEX.md` marcado como corregido lo está de verdad, y señala los que no.
2. **Bugs de lo nuevo**: busca sobre todo:
   - maestría o evolución que se pierda o se duplique: la evolución sustituye la habilidad en `p.skills` y copia los usos;
   - Ímpetu que no se reponga cada día o que se pueda usar dos veces;
   - efectos de arma que salten con ataques mágicos;
   - sinergias que se disparen sobre enemigos muertos o que se encadenen sin fin;
   - `planIntent` con listas vacías;
   - la fase 2 del jefe repetida;
   - el código de seguridad que no se pueda importar o que deje el estado a medias;
   - guardados antiguos (`skillUses`/`weaponKills` ausentes, `maxDays` 30).
3. **Equilibrio**: ejecuta `N=160 npm run balance`. El objetivo es que el jugador se sienta más fuerte (afinidades, progresión) y que el reto se mantenga gracias a la IA y al jefe final: el bot gana ~36 %. Valora:
   - si alguna afinidad, perk o sinergia está muy por encima de las demás (puedes escribir un script temporal fuera de `src/` que fuerce la afinidad del bot);
   - si las muertes tempranas (días 1–3) son demasiadas;
   - si el jefe final es una pared en vez de un reto.
4. **UI/PWA en iPhone**:
   - la ficha ⓘ y el botón de ataque no deben pisarse al tocar;
   - legibilidad de las ilustraciones;
   - los botones de 44 px;
   - el guardado manual y el código de seguridad en Safari (portapapeles);
   - la actualización desde el menú.
5. **Calidad**: código duplicado entre `skillPreview` y `computeHit`, entre `skillCost` (combat) y `skillCostFor` (game), tipos y textos en castellano.

## Cómo entregar el resultado
**No cambies el código.** Escribe `REVISION_CODEX_2.md` en la raíz del repo con:
- **«Correcciones de la primera revisión»**: tabla con nº de hallazgo, estado (corregido / parcial / no corregido) y nota.
- **Hallazgos nuevos**, numerados por gravedad (crítico / importante / menor), con archivo:línea, qué pasa, cómo reproducirlo y la corrección propuesta.
- **«Equilibrio»**: los números de la simulación y tus propuestas concretas, con valores.
- **«Recomendaciones extra»**: máximo 10, priorizadas.
- **«Dudas para el usuario»**.

El usuario aprobará qué puntos se corrigen y Claude hará las correcciones.
