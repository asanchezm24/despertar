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
- **Equilibrio actual** (bot sencillo, 160 runs): ~36 % de victorias, con todas las mejoras de progresión activas. La dificultad extra sale de la IA enemiga y del jefe final, no de recortar al jugador (lo pidió el usuario).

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

## Segunda ronda (feedback del usuario tras jugar)
Todo lo de esta sección lo pidió el usuario. Los números los he decidido yo:
- **Afinidades** (el fuego «no hacía daño»):
  - Los ataques de afinidad salen ahora de tu mejor atributo: un luchador de fuego con FUE alta también quema fuerte.
  - Cada afinidad principal tiene una pasiva innata:
    - fuego: +15 % de daño y quemaduras ×1,5;
    - agua: +20 % de curación y +10 % de daño contra mojados;
    - rayo: +10 % de crítico;
    - tierra: −12 % de daño recibido;
    - viento: +8 % de evasión y +10 % con golpes múltiples;
    - hielo: +25 % contra congelados;
    - luz: +20 % de curación y +8 % por estado del enemigo;
    - sombra: 8 % de robo de vida.
- **Tiempo**:
  - La run dura 35 días en vez de 30.
  - **Ímpetu**: desde el nivel 8 o con VIT 16, el primer entrenamiento del día no gasta el día y da un 40 % menos de EXP. Así cabe «entrenar y además hacer otra cosa» sin duplicar la progresión.
- **Ataques en área**:
  - Cada afinidad tiene uno desde el nivel 3. Son nuevos Tornado, Nova sagrada y Oleada sombría; el resto ya existía y se adelanta.
  - Sinergias en cadena:
    - Electrocución propaga la descarga a todos.
    - Tormenta de fuego es ahora un tornado que golpea y quema a todos.
    - Hielo quebrado lanza esquirlas.
    - Sobrecarga hace saltar un arco a otro enemigo.
    - Nuevas: Combustión (un enemigo quemado estalla al morir), Plaga, Luz reflejada y Oleaje.
- **Combate**:
  - El objetivo se elige tocando al enemigo (ya existía, pero ahora se marca «🎯 Objetivo» y se explica).
  - El botón ⓘ de cada ataque muestra el daño estimado contra el objetivo, el crítico, los estados con su probabilidad, el maná, la recarga y la maestría.
- **Maestría por uso**: a los 8, 20 y 40 usos el ataque gana:
  - +10 % de daño;
  - después, +12 % de probabilidad de estado y −1 de maná;
  - por último, +10 % de daño y +10 % de crítico.
- **Evolución**:
  - Un solo ataque por afinidad evoluciona al llegar a maestría 3: Bola de fuego → Llamarada infernal, Chorro → Hidrocañón, Descarga → Lanza del trueno, etc.
  - La evolución salpica, cura o golpea dos veces según la afinidad.
- **Umbrales de atributos** (stats totales, pensados para el final de la run):
  - Piel de acero (FUE 34 + VIT 38)
  - Brazo pesado (FUE 40)
  - Reflejos (AGI 36)
  - Doble paso (AGI 45)
  - Flujo de maná (INT 45)
  - Mente clara (INT 36 + PER 34)
  - Ojo crítico (PER 42)
  - Regeneración (VIT 48)

  Con umbrales de 20 el juego se volvía trivial (86 % de victorias).
- **Dominio**:
  - De afinidad: +10 % de daño a 30 puntos y +20 % a 60.
  - De armas: 20 bajas con un tipo de arma dan +8 % de daño y +3 % de crítico; 50 bajas, +16 % y +6 %.
- **Armas con efecto**: las armas no comunes pueden envenenar, quemar, hacer sangrar, etc. El nombre lo indica («Daga épica venenosa»). La afinidad del arma decide el efecto, y las dagas tienden al veneno.
- **Fusión**: el resultado puede heredar la afinidad (70 %), el efecto de arma (70 %), bonos especiales (40 % cada uno) y atributos (30 % cada uno) de los dos objetos.
- **Guardado**:
  - Ya se guardaba tras cada acción.
  - El menú tiene ahora «💾 Guardar ahora» con la hora del último guardado.
  - En Ajustes se puede copiar o cargar un código de seguridad para guardarlo fuera o pasarlo a otro dispositivo.
- **IA enemiga** (idea del usuario para no recortar al jugador):
  - Los enemigos eligen su intención según la situación: se curan cuando están heridos, se protegen, usan área si tienes aliados, rematan al más herido, rompen tus escudos y anulan tus mejoras.
  - Su inteligencia crece con el nivel: los de rango E son torpes.
  - Hay ataques enemigos nuevos (Grito de guerra, Rompeguardias, Disipar, Drenar vida, Tajo sangriento), repartidos por enemigos y jefes.
  - Por debajo del 50 % de vida, los jefes entran en fase 2: se limpian los estados, pegan un 15 % más y tienen un 30 % de probabilidad de actuar dos veces.
  - Jefe final más duro: [10, 2,35, 1,5, 1,1].
- **Ilustraciones**:
  - Siluetas SVG originales de estilo oscuro (silueta negra, contorno luminoso, ojos brillantes), una por arquetipo y coherentes con el enemigo.
  - Los matones, asaltantes, sectarios y cazadores de los eventos son ahora enemigos humanos propios, que no salen en los portales.
  - No hay generador de imágenes, y copiar el arte del manhwa no es posible por copyright. Si el usuario aporta ilustraciones propias, se pueden poner en `public/assets/`.

## Revisión Codex 2 (13/12/2026)

- **Códigos de guardado**: se valida versión y estructura antes de cargar y se prueba a construir la partida; si falla, no se toca lo guardado. Leer la hora del último guardado o exportar ya no cambia la revisión de la pestaña.
- **Armas** (pregunta abierta): un ataque usa el arma si es el básico, de escala física o mixto con la etiqueta «físico» (Puño ígneo, Lanza de roca, Cuchilla de viento). Los de sombra mixtos sin «físico» no. El mismo criterio decide daño y crítico del dominio, efecto del arma y bajas que cuentan.
- Subir de dominio de arma ya no resincroniza la ficha a mitad de combate (no cura).
- **Jefes**: no actúan si un contraataque los mató; el contraataque solo se aplica si el atacante sigue vivo.
- **Combustión**: se resuelve al morir un enemigo quemado, sea por golpe, quemadura o daño en cadena. Hace un 30 % de su vida máxima a los demás, una vez por criatura.
- **Evoluciones**: la base y la evolucionada son la misma línea; la base no vuelve a ofrecerse.
- **Ímpetu**: el coste se recalcula al pintar el día y al elegir.
- **Ficha ⓘ**: usa el mismo cálculo que el golpe real (clase, despertar, sigilo, área, prisma) y muestra probabilidad de acertar y de estados al acertar.
- **Rayo en cadena** (pregunta abierta): golpea primero a enemigos distintos, 3 saltos máximo; solo repite si no quedan más.
- **Partidas viejas de 30 días** (pregunta abierta): se respetan tal cual.
- **Actualizar**: solo recarga la pestaña que lo pidió o una que esté en el menú; las demás aplican la versión al volver al menú.
- **Equilibrio**: Chorro de agua 1,30 → 1,45. Los días 1-3 siempre hay un portal normal de tu rango o inferior. La congelación ya era del 50 %. Balance 160 runs: 48 % de victorias.
- **Interfaz**: en combate solo maná y pestañas quedan fijos; los ataques tienen su propio scroll. Botón ⓘ de 44 px y enfocable. «Stats» → «Atributos». El nombre de un arma fusionada o reforjada refleja su efecto final.
- **Arte**: imágenes de Gemini (cuenta Èmfasi) a WebP 256 px con `scripts/import-art.mjs`; prefijos e_/i_/s_/h_ en `art/raw/`. Lo que falta usa SVG o emoji.

## Revisión Codex 3 (15/12/2026)

- **Fallos 1–11 corregidos:**
  - escenario lateral con cualquier número de enemigos (con 5 o más en el combate, los derrotados desaparecen);
  - «Resolver» solo usa pociones permitidas y devuelve el control con poca vida sin curación o si no avanza en 3 rondas;
  - Defender cuenta desde que lo eliges;
  - sombras sin duplicados (`addShadow`, limpieza al cargar);
  - la gema pasa entera al fusionar y manda al reforjar;
  - Amenaza antigua → Pacto al cargar;
  - importar no rebaja el récord semanal;
  - Inflación en toda la herrería;
  - logros también en la Torre;
  - Lobo solitario solo para permanentes;
  - el escudo absorbe antes de mirar el cambio de fase.
- **Portales:** el superior sigue saliendo al azar, un poco más a menudo (−1: 18, 0: 52, +1: 25, +2: 5). Un portal rojo tiene un 40 % de subir otro rango, hasta 2 por encima.
  - Por encima de tu rango: +20 % de EXP y oro por rango y un botín extra del jefe por rango.
  - Por debajo de tu rango, desde el día 12: ×0,8 de EXP y oro.
- **Jefes:**
  - Fase 2: llega una escolta que renueva un escudo del 6 % mientras viva.
  - Fase 3: golpe desesperado de 2 turnos; se cancela rompiéndole la guardia.
- **Salas C+ desde el día 15:** 1 de cada 4 trae un ritual de 2 rondas (22 % de vida a todo el grupo). Se corta matando al canalizador o rompiéndole la guardia.
- **Picos:** Eclipse pasa de ×2 a ×1,35 MAG; Tornado de fuego y Noche eterna, de 1,15 a 0,98.
- **Mariscal:** ya no ataca dos veces siempre. «👑 Orden» cuesta 1 de Impulso, da doble ataque esa ronda y luego hay 2 rondas de recuperación.
- **Torre:** la vida sube más despacio desde el piso 26 (1 + 25/90 + (piso−25)/115). Desde el piso 21, cada 10 pisos se anuncia una condición: furia, coraza, celeridad, guardia férrea o racionamiento.
- **Afinidades:** no se tocan hasta que el usuario las pruebe.
- **Balance 160 runs:** 51 victorias (32 %). Muertes en los días 1–8: 29 (antes 43). Récord de Torre del bot: piso 94.
