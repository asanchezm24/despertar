# Prompt para Codex: tercera revisión de «Despertar»

Eres revisor de código y diseñador de juegos. Vas a revisar **Despertar**, un roguelike personal y no comercial, inspirado en *Solo Leveling*. Es una PWA para iPhone hecha con Vite + TypeScript estricto, sin framework. La ha programado otra IA (Claude) a partir de un diseño acordado con el usuario. Responde siempre en castellano.

## Dónde está todo
- **Repositorio local:** `/home/asanchez/workspace/ClaudeCode/despertar`, en la rama `main`.
- **GitHub:** https://github.com/asanchezm24/despertar
- **Juego publicado:** https://asanchezm24.github.io/despertar/. Se despliega en GitHub Pages con cada push a `main`.
- **Diseño y decisiones:**
  - `DISENO.md` es la fuente de verdad sobre lo que quiere el usuario.
  - `DECISIONES.md` recoge lo que Claude decidió por su cuenta y lo que se corrigió tras tus dos revisiones anteriores (sección «Revisión Codex 2»).
  - `PROPUESTA_V4.md` y `PROPUESTA_V5.md` explican qué se añadió y en qué juegos se inspiró cada cosa.
  - `REVISION_CODEX.md` es tu primera revisión.
- **Código:**
  - `src/core`, el motor:
    - `game.ts`: la clase `Game`, con los días, mazmorras, eventos, tiendas, herrero, Torre, despertares y viajes.
    - `combat.ts`: guardia, impulso, intenciones, fases de jefe, sombras y gemas.
    - `player.ts`, `loot.ts`, `meta.ts`, `save.ts`, `rng.ts` y `types.ts`.
    - `autoplay.ts`: el bot de simulación.
  - `src/data`: el contenido (habilidades, clases, afinidades, elementos, enemigos, temas de portal, objetos, gemas, eventos, sinergias, fusiones, bendiciones, pacto, estrés, desafío semanal, logros).
  - `src/ui`: la interfaz (`app.ts`, `screens/*`, `battle-stage.ts`, `feed.ts`, `components.ts`).
  - Tests: `test/sim.test.ts`, `test/smith.test.ts` y `scripts/balance.test.ts`.

## Comandos
- `npm test`
- `N=160 npm run balance`
- `npx tsc --noEmit`
- `npm run build`
- `npm run dev`

Node está en `~/.nvm/versions/node/v24.16.0/bin`.

## Qué ha cambiado desde tu última revisión
- **v5 (`bde70b7`):**
  - combate de alto fijo y feed nuevo;
  - equilibrio por rango;
  - misiones especiales del gremio (Jeju);
  - bendiciones dobles y relación con los personajes;
  - ejército de sombras con rangos y extracción «¡Levántate!»;
  - 7 clases ocultas;
  - Pacto de Castigo, desafío semanal y logros que desbloquean contenido;
  - estrés del cazador;
  - pantalla de fin de run con desglose de daño;
  - botón «Resolver» para combates fáciles.
- **Herrería (`231b9ab`):** 9 gemas de encantamiento elemental o de estado, fusión de equipo equipado y panel de fusiones de técnicas.
- **Pixel art y combate lateral (`4d00abc`, `effbd18`, `e72c70b`):** quedan fuera de esta revisión (ver «Fuera de alcance»). Sí entra si rompen algo del juego, como la selección de objetivo, el rendimiento en móvil o los guardados.

**Lo que preocupa al usuario.** Los primeros días cuestan, pero al subir de nivel el juego se vuelve demasiado fácil: un solo ataque mata y los jefes no suponen reto. Probablemente pasa lo mismo en la Torre: el bot llega al piso 136. El bot gana alrededor del 47 % de las runs.

## Qué tienes que hacer

### 1. Fallos
Busca bugs reales, sobre todo en lo nuevo de la v5 y la herrería:
- **Gemas:** encantar, pulir y quitar; la fusión de objetos equipados (que no se pierdan ni se dupliquen); las gemas en los combates (protecciones, multiplicador por nivel, botín).
- **Sombras:** extracción, rango y subida con victorias; que no se dupliquen ni se pierdan al guardar o cargar.
- **Bendiciones dobles y relaciones:** una sola por partida; que el medidor de confianza no se salga de rango.
- **Pacto y desafío semanal:** que los modificadores se apliquen de verdad y que el récord no se pueda falsear al cargar.
- **Estrés:** rasgos que se acumulan o no se quitan al descansar.
- **Clases ocultas y logros:** requisitos que nunca se cumplen o que se cumplen sin querer.
- **«Resolver»:** que no pueda quedarse en bucle ni saltarse recompensas o castigos.
- **Guardados antiguos sin los campos nuevos** (`look`, gemas, sombras, `pixelArt`, pacto): que carguen sin romperse.

Para cada fallo da archivo:línea, qué pasa, cómo reproducirlo (idealmente con un script temporal fuera de `src/`) y la corrección propuesta. Verifica cada hallazgo y no incluyas casos rebuscados o improbables: solo fallos que un jugador pueda encontrarse.

### 2. Equilibrio con datos
- **Simulación:** ejecuta `N=160 npm run balance` y saca las victorias, el día de las muertes y el nivel y rango al final.
- **Dónde se rompe la curva:** mide con scripts temporales en qué punto el jugador pasa a matar de un golpe. Cruza el daño medio de un ataque con la vida de los enemigos y jefes de cada rango, por días.
- **Qué está por encima:** compara afinidades, clases, gemas, sinergias, fusiones y sombras, y señala lo que destaca demasiado. Puedes forzar la build del bot en un script temporal.
- **Jefes y Torre:** valora si el jefe final y la Torre escalan, y si las fases y la IA enemiga dan reto real o solo más vida.

### 3. Investigación de juegos del mismo estilo
Investiga en internet cómo equilibran estos juegos su progresión y su dificultad, y saca recomendaciones aplicables a Despertar:
- **Roguelikes y roguelites por turnos o de construcción de mazo:** Slay the Spire, Monster Train, Darkest Dungeon, Hades (calor y Pacto de Castigo), Into the Breach, Balatro.
- **RPG por turnos con progresión de personaje:** Clair Obscur: Expedition 33, Persona (calendario y días), Golden Sun, Octopath Traveler (romper la guardia), Solo Leveling: ARISE.

Fíjate sobre todo en:
- cómo evitan que el jugador quede «roto» a mitad de partida: escalado de enemigos, rendimientos decrecientes, rarezas y límites de multiplicadores;
- cómo diseñan los jefes para que sean un reto sin ser una pared;
- cómo funcionan sus niveles de dificultad tras ganar (Ascensión, Calor, Pacto);
- cómo dosifican la economía: oro, objetos y curación.

Cita las fuentes con enlace. Separa lo que está documentado de lo que es tu interpretación.

### 4. Mejoras y propuestas
- **Mejoras de lo que ya hay:** calidad de código, rendimiento en iPhone, accesibilidad, claridad de la interfaz y textos.
- **Propuestas nuevas:** de 5 a 10 cosas para implementar o mejorar, sacadas de la investigación y de lo que hayas visto jugando o simulando. Para cada una indica:
  - qué problema resuelve;
  - en qué juego se inspira;
  - cómo encajaría en el código actual, con los archivos que tocaría;
  - el esfuerzo (bajo, medio o alto);
  - números concretos cuando sea de equilibrio.

## Fuera de alcance
El arte queda aparcado por decisión del usuario: no revises el estilo de los sprites, los fondos ni las ilustraciones, ni propongas cambios de arte.

## Cómo entregar el resultado
**No cambies el código del juego.** Puedes crear scripts temporales para medir, pero bórralos al acabar. Escribe `REVISION_CODEX_3.md` en la raíz del repo con estas secciones:
1. **Resumen:** 3 a 5 líneas con lo más importante.
2. **Fallos:** numerados por gravedad (crítico, importante o menor), con archivo:línea, qué pasa, cómo reproducirlo y la corrección.
3. **Equilibrio:** los números de la simulación y de tus mediciones, y propuestas concretas con valores (de X a Y).
4. **Lo que hacen otros juegos:** las recomendaciones de la investigación, con sus fuentes.
5. **Propuestas:** priorizadas, con el formato del punto 4.
6. **Dudas para el usuario.**

El usuario elegirá qué puntos se aplican y Claude hará los cambios.
