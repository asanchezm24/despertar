# Decisiones tomadas por Claude (pendientes de revisar)

Todo lo que no estaba definido en la conversación lo decidí yo. Aquí está para que puedas cambiarlo.
El diseño acordado contigo está en `DISENO.md`.

## Técnicas
- **Vite + TypeScript sin framework.** Un helper `h()` crea el DOM. La lógica está en `src/core` y los datos en `src/data`; la UI (`src/ui`) solo dibuja el estado.
- **Estado serializable** en `localStorage` (`despertar:run`, `despertar:meta`). Se guarda tras cada acción. Si se cierra la app, se continúa en el mismo punto.
- **RNG con semilla** (mulberry32): la semilla avanza y se guarda, así que recargar no permite repetir tiradas.
- **Cola de escenas**: los mensajes, eventos, subidas de nivel, botín, etc. se encolan y la UI muestra siempre la primera.
- **Sonido sintetizado** (WebAudio), sin ficheros de audio. **Vibración**: `navigator.vibrate` en Android; en iOS 18+, el truco del `<input switch>` (vibración leve, puede no funcionar en todas las versiones).
- **Retratos**: el jugador tiene 16 siluetas SVG generadas. Los personajes de la serie cargan `public/assets/personajes/<id>.webp|png|jpg` y, si no existe, muestran sus iniciales. Las imágenes oficiales **no están en el repo** (las añades tú; ver `public/assets/personajes/LEEME.md`).
- **Bot de simulación** (`src/core/autoplay.ts`) que juega con la misma API que la UI. `npm test` comprueba que no se atasca; `npm run balance` saca estadísticas de equilibrio.

## De diseño (números y reglas)
- **Stats**: FUE, AGI, INT, VIT, PER. Base 6 + respuestas del test + 0–2 al azar. 4 puntos por nivel, repartidos según la clase (sin clase, a partes iguales), +2 si has despertado, +1 extra con mega despertar o clase no base.
- **Rango inicial** al azar ponderado: E 45 %, D 30 %, C 15 %, B 7 %, A 2,5 %, S 0,5 %. Respuestas de "maná" y el legado de la Torre lo suben.
- **Exámenes de rango** (opción del día) a partir de nivel D 7, C 14, B 21, A 28, S 36. Combate contra un examinador.
- **Clase al nivel 10**: te ofrece las 2–3 clases base hacia las que más te inclinas (por test y acciones). Fusión ≈ 1,5 % base (más si dos inclinaciones están igualadas); Avatar (legendaria) a 1/8 de eso.
- **Clases ocultas**: Nigromante (altar de los muertos → umbral) y Monarca de las Sombras (templo en la parte oculta de una mazmorra doble). Son cadenas de eventos raras.
- **Monarca/Fragmento**:
  - Al empezar: ½ de la probabilidad por victorias con esa afinidad + ½ del bonus de racha + legado.
  - A mitad de run: al llegar a 60 de dominio de una afinidad. Probabilidad = victorias (0 → 25 %, tabla) + racha (1 % por victoria seguida, máx. 10 %) + resonancia (máx. 5 %).
  - Mega despertar: con resonancia ≥ 120, 4–10 % al derrotar jefes.
  - Facción: Monarca vs. Fragmento según tu alineación (decisiones egoístas/oscuras vs. heroicas); 15–85 %.
- **Tiempo**: casa/entreno/portal normal = 1 día; eventos de ciudad 0–1; portales largos y especiales congelan el día hasta salir (coste al salir). Día 30 = solo el Gran Portal.
- **Misiones diarias**: si fallas, vas a la "zona de castigo" (combate NO letal: si pierdes, quedas malherido y con −2 VIT 3 días) o sufres una penalización temporal.
- **Compañeros**: máx. 2. Cobran un sueldo diario y la lealtad sube o baja según les pagues y repartas el botín. Con lealtad baja pueden traicionarte tras un jefe.
- **Mercader**: aparece algunos días; ~32 % de ofertas falsas (rareza inferior o malditas). Con PER alta lo detectas a veces.
- **Herrero**: mejoras +1…+10. Hasta +5 nunca falla; después 80 → 25 %. Desde +8, si falla, puede bajar. 10 % de días es un estafador y 20 % está inspirado (+10 %).
- **Combate**: daño × 60/(60+DEF), crítico ×1,75, ±10 %. A partir del turno 20 los enemigos entran en furia (+8 % de ataque por turno) para que no haya combates eternos.
- **Enemigos**: su nivel depende de tu nivel y de la diferencia de rango del portal (+2 niveles por rango por encima).
- **Torre**: se desbloquea tras 10 runs **terminadas** (ganadas o perdidas) y se ofrece al ganar una run. Hay guardián cada 10 pisos y santuario para retirarse; a partir del 100 sigue sin fin. El legado (solo para la siguiente run) es acumulativo cada 10 pisos: 10 objeto raro · 20 +1 hueco de consumible · 30 +5 % de rareza · 40 elegir reliquia · 50 mejor rango inicial · 60 +1 clase ofrecida · 70 +1 % de fusión · 80 +3 % de despertar · 90 segunda afinidad · 100 objeto mítico y tirada extra de despertar.
- **Equilibrio actual** (bot sencillo, 160 runs, tras las correcciones de Codex): ~31 % de victorias. El usuario pidió dos veces «algo más difícil, sin pasarse»: 45 % → 38 % → 31 %.

## Contenido
- 8 afinidades, 6 clases base, 8 híbridas, 1 legendaria y 2 ocultas; ~130 habilidades; ~36 sinergias ocultas; 18 enemigos, 9 jefes y el jefe final; 12 personajes de la serie con eventos propios.
- Textos y nombres en castellano; los nombres propios de la serie se mantienen (Sung Jin-Woo, Cha Hae-In…).

## Cambios tras la revisión de Codex (`REVISION_CODEX.md`)
Corregido:
- **Guardado** (#1, #3): una sola instantánea atómica con número de revisión. Una pestaña desactualizada ya no pisa el progreso, sino que recarga el estado bueno. Si el guardado falla, la acción se deshace. Se migra el formato antiguo.
- **Torre** (#2, #11, #13): morir en la Torre (también contra el Eco) no registra otra run. Hay guardián y santuario en los pisos 25 y 75, herrero y mercader en los santuarios, y el título «Conquistador de la Torre» en el piso 100.
- **Salas** (#4): las salas y los pisos se cierran una sola vez, cuando ya no queda nada pendiente.
- **Huida** (#5, #23): regla única de huida, sin escapar de jefes, del portal rojo, del Gran Portal ni de la Torre. La bomba de humo no se gasta si no sirve.
- **Despertar** (#6, #7): el despertar en mitad del combate actualiza al combatiente. El legado de los pisos 80 y 100 cuenta en la tirada inicial y solo se consume al pulsar «Comenzar».
- **Niveles y clase** (#8, #9): las subidas de nivel esperan a la elección de clase. Cada entrenamiento tiene su propio ID y su efecto se aplica antes del EXP.
- **Estados** (#10): el aturdimiento y la congelación cuentan en el turno del afectado. Un enemigo que muere por un estado solo dispara su muerte una vez.
- **Castigo y abandono** (#15, #26): la zona de castigo ya no mata. Abandonar una run cuenta como derrota; en la Torre, como retirada.
- **PWA** (#16, #17): la actualización se ofrece en el menú y ya no corta la partida. El audio reintenta arrancar con cada toque.
- **Móvil** (#18): botones de 44 px como mínimo, HUD por debajo del recorte, controles de combate siempre visibles y zoom permitido.
- **Fusión, mercader y tónico** (#20, #21, #22): la fusión tiene un tope total del 3 % (la clase legendaria entra en él). El mercader ya no revela sus engaños, y sus existencias y su presencia se generan y guardan al empezar el día. El tónico dura hasta el siguiente entrenamiento.
- **Textos y código** (#24, #25, #27, #28): descripciones que no cuadraban, portales normales de 5 a 7 salas, eventos sin salida, IDs desconocidos, código muerto y tipos `any`, concordancia de los afijos, daño real de las trampas y textos provisionales.
- **Mega despertar**: ahora es más raro (resonancia ≥ 140 y entre un 2,5 y un 6 % por intento).

Pendiente (ampliaciones de contenido o decisiones del usuario):
- **#19**: ~15 habilidades por clase (ahora 8) y 3–4 por despertar (ahora 2).
- **#12**: cazadores de la facción rival y eventos que cambian según tu facción.
- **#14**: viajes de 2 o más días y encargos de gremio con plazo. La tienda y el herrero siguen permitiendo varias operaciones por visita.
- **#29**: si se añaden ilustraciones oficiales, la versión pública de GitHub Pages debería seguir con marcadores y usar un despliegue privado para los retratos.
