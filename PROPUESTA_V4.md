# Propuesta v4: más reto, más estrategia y más historia

14/12/2026 · Borrador para decidir con el usuario. Nada de esto está implementado todavía.
Se basa en el feedback del usuario tras jugar una run completa (rayo → fusión con sombra → Monarca) y en una revisión de otros roguelikes.

En pausa: #19 (más habilidades por clase) y #29 (retratos oficiales).

---

## 0. Diagnóstico: por qué el juego se vuelve fácil

| Problema | Causa en el código |
|---|---|
| A media run todo muere de un golpe | **Los enemigos siguen tu nivel, no el rango del portal.** `enemyLevel()` = tu nivel + 2 por rango de diferencia. Un portal E o uno B dan casi lo mismo. Y la vida enemiga crece en línea recta con el nivel (`26,5 + 12·L`). |
| | **Los bonus de daño se multiplican entre sí.** Pasiva de afinidad ×1,15, dominio ×1,2, maestría ×1,21, clase ×1,2, armas ×1,16, perks ×1,1, evolución, despertar… Juntos superan ×3, mientras el enemigo solo sube de nivel. |
| Las mejoras no tienen lógica | La maestría por uso es igual para todos los ataques (+10 % de daño, −1 de maná, +10 % de crítico). Un Grito de guerra, que debilita al enemigo, «mejora» haciendo más daño. |
| Lista de ataques larga | El tope de 6 existe (`MAX_SKILLS`), pero las habilidades de clase, despertar y eventos lo saltan (`grantSkill`). |
| **Bug: Monarca + Monarca de las Sombras** | La clase oculta `sombras` no comprueba si ya despertaste como Monarca o Fragmento. Se pueden tener las dos cosas. |
| La clase importa poco | Cada clase tiene una sola pasiva pequeña (+15 % de vida, +10 % de crítico…) y no se combina con la afinidad. |
| Combate plano | Los enemigos no tienen afinidad ni debilidades y no hay orden de turnos. Los jefes solo tienen una fase 2 de números (+15 % y a veces actúan dos veces). |
| Los personajes no vuelven | Los eventos de personajes son sueltos (`charactersMet` solo evita repetirlos). No hay cadenas. |
| Faltan materiales de rango bajo | Los portales altos dan materiales de su rango, y mejorar equipo viejo pide los de rango bajo. |

---

## 1. Dificultad y curva

**Objetivo acordado:**
- El rango marca la dificultad. Un portal E siendo C es un paseo; un portal B siendo C, un peligro.
- Los primeros días son duros.
- Las buenas decisiones pueden hacer que vaya más fácil de lo previsto, pero **siempre puedes morir**.

1. **Nivel enemigo por rango del portal** (bandas fijas, no tu nivel):

   | Rango del portal | E | D | C | B | A | S |
   |---|---|---|---|---|---|---|
   | Nivel enemigo | 1–8 | 7–16 | 14–24 | 21–32 | 28–40 | 36–50 |

   Dentro de la banda, el nivel avanza con el **día** de la run (la amenaza del mundo crece) y no con tu nivel.
2. **Bonus aditivos con techo.** Todos los «+X % de daño» se suman en una sola bolsa (por ejemplo, 15 + 20 + 10 = +45 %), con un techo de +100 % (ajustable). Lo multiplicativo queda solo para lo que exige jugar bien: débil a la afinidad, ruptura, crítico.
3. **Defensa y resistencias enemigas que escalan.** Los enemigos de rango alto tienen resistencia a algunos elementos (ver §2). Un solo ataque no vale para todo.
4. **Afijos de élite** (como en Diablo o Darkest Dungeon): Blindado, Veloz, Vampírico, Explosivo al morir, Regenerador, Inmune a control, Invocador… Uno o dos por élite y más a mayor rango.
5. **Suelo mínimo:** el jefe de cada portal nunca baja de tu nivel −2, aunque el portal sea de rango inferior. Así siempre queda algo de tensión al final.
6. **Grados de Amenaza** (como el Ascenso de Slay the Spire o el Pacto del Castigo de Hades). Al ganar una run se desbloquea el grado 1, luego el 2… hasta el 10. Cada grado añade una regla: más élites, pociones más caras, jefes con una fase más, menos curación al descansar… Esto da reto a largo plazo sin tocar la run base.
7. **Bot más listo** para medir el equilibrio. Hoy elige la primera opción. Hará falta que elija el mejor ataque y aproveche las debilidades, para que el % de victorias se parezca al de una persona.

## 2. Combate con estrategia

### 2.1 Afinidades con identidad propia
Cada afinidad cambia cómo se juega, no solo cuánto daño hace:

| Afinidad | Identidad | Fuerte en | Floja en |
|---|---|---|---|
| ⚡ Rayo | Rapidísimo: actúa antes y a veces dos veces; **paraliza** | Velocidad, golpes en cadena | Daño por golpe bajo |
| 🔥 Fuego | Daño explosivo y quemaduras que se acumulan | Daño bruto y continuo | Defensa nula, se quema a sí mismo con lo fuerte |
| 💧 Agua | Control y sostén: moja, ralentiza y cura | Combinaciones (mojado + rayo/hielo) | Daño directo |
| 🪨 Tierra | Lento pero tanque: escudos, aturdir, golpes pesados | Aguante y romper guardias | Actúa el último y falla más |
| 🌪 Viento | Multigolpe, evasión, empuja turnos enemigos | Muchos golpes pequeños, quitar escudos | Poca vida |
| ❄ Hielo | Congelación acumulativa (3 cargas = bloque de hielo) | Control de jefes | Arranque lento |
| ✨ Luz | Cura, purga estados, ciega | Combates largos y apoyo; doble daño a no-muertos y demonios | Daño bruto bajo |
| 🌑 Sombra | Robo de vida, debilitar, sigilo | Duelos 1 contra 1 | Grupos grandes |

### 2.2 Debilidades y ventajas
- Los enemigos tienen afinidad. Hay una **tabla de 8 elementos** (agua > fuego > hielo > viento > tierra > rayo > agua; luz ⇄ sombra).
  - Débil: ×1,5.
  - Resiste: ×0,6.
- **Guardia y Ruptura** (inspirado en el Break de Octopath Traveler):
  - Élites y jefes tienen una barra de guardia que se baja golpeándoles con su debilidad.
  - Al romperla quedan **aturdidos un turno y reciben +50 % de daño**.
  - Las debilidades se descubren al golpear (quedan en el Códice para siguientes runs).

### 2.3 Turnos y lectura del combate
- **Barra de orden de turnos** visible, por AGI. El rayo y el viento se adelantan, la tierra se retrasa.
- **Intenciones claras** (como Slay the Spire o Into the Breach): ataques que se cargan durante 1–2 turnos («⚠ Carga un Rugido devastador: 2 turnos»). Se pueden interrumpir rompiendo su guardia o con aturdimiento.

### 2.4 Jefes con mecánicas
Cada jefe tiene 1–2 mecánicas propias además de su fase 2:
- Invoca esbirros a mitad de combate. Disyuntiva: matar esbirros o ir a por el jefe (como en Monster Train).
- Inmune mientras viva su escolta.
- Refleja la magia durante un turno.
- Absorbe un elemento y se cura con él.
- Ataque definitivo cargado que hay que interrumpir.
- Enfurece si muere su pareja (jefes dobles).

### 2.5 Cazadores como enemigos
- Enemigos humanos con **clase y afinidad** que usan las mismas habilidades que tú.
- Base para los rivales (§5), los cazadores malvados de las mazmorras (§6) y las cacerías de facción.

## 3. Habilidades: máximo 6, fusiones y mejoras con lógica

1. **6 huecos de verdad**, como en Pokémon. Nada se salta el límite: lo nuevo de clase o despertar también pide sustituir algo, y el ataque básico no ocupa hueco.
2. **Mejoras distintas por ataque.**
   - Cada ataque tiene su propio camino de 3 mejoras (por usos), con sentido. Por ejemplo:
     - Grito de guerra: dura más → también baja la defensa → deja «aterrado» (pierde un turno) con un 25 %.
     - Descarga: salta a 1 enemigo más → paraliza → cadena de 3.
     - Golpe fuerte: aturde con un 20 % → rompe guardia doble → ignora la armadura.
   - En algunas mejoras se **elige 1 de 2**: una rama de daño o una de control. Así dos runs con el mismo ataque no son iguales.
3. **Fusión de ataques** (sustituye a la evolución por uso como gran momento; inspirado en los Duo Boons de Hades y las evoluciones de Vampire Survivors):
   - Si tienes dos ataques compatibles (por ejemplo, Descarga + Garra sombría), el sistema ofrece **fusionarlos** en uno nuevo: «Relámpago negro».
   - **Libera un hueco** y el ataque fusionado combina los dos efectos.
   - Las fusiones descubiertas se apuntan en el Códice. En otras runs puedes **buscarlas a propósito** («recetas»).
   - Primera tanda: unas 16 fusiones (una por pareja de afinidades más usada y algunas de clase + afinidad).
4. **Color por afinidad en el botón**: borde e icono del color del elemento (⚡ amarillo, 🔥 naranja, 🌑 violeta…). Las fusiones van con degradado de sus dos colores.

## 4. Clases con peso

1. Cada clase da **3 pasivas** que se desbloquean en los niveles 10, 20 y 30, y cambia el reparto de atributos de forma notable.
2. **Sinergias clase + afinidad** (ocultas, descubribles):
   - Asesino + Sombra: el sigilo se renueva al matar.
   - Guerrero + Tierra: la guardia propia aguanta un golpe más.
   - Mago + Fuego: las quemaduras explotan al acumular 5.
   - Sanador + Luz: la curación sobrante se convierte en escudo.
   - Tirador + Rayo: los disparos pueden actuar antes que el enemigo.
   - Invocador + Hielo: las invocaciones congelan al golpear.
   - Y así con el resto: unas 12 en la primera tanda.
3. **La clase compensa la afinidad.** Al elegir clase en el nivel 10, la ficha te dice qué te falta («tu afinidad flojea en daño por golpe») y qué clases lo cubren. La sinergia oculta no se revela: hay que descubrirla.
4. **Bug:** Monarca/Fragmento y Monarca de las Sombras pasan a ser **excluyentes**. Si ya despertaste, la cadena de las Sombras no se ofrece. Si eres Monarca de las Sombras, no tiras despertar de afinidad. Queda abierto qué hacer si llegan a coincidir (ver dudas).

## 5. #12 Facción rival: la Cacería

Solo si despiertas como Monarca o Fragmento, y **no en todas las runs**. Al despertar hay un % de que la facción contraria te detecte.

1. **Escalada en 3 tiempos:**
   - **Hordas**: oleadas enviadas por ellos en portales y en la ciudad.
   - **Súbditos**: subjefes con nombre, que vuelven si escapan.
   - **El rival**: el Monarca o Fragmento enemigo.
2. **El otro cazador** (sistema némesis, como en Shadow of Mordor):
   - Al empezar algunas runs se genera un **cazador con nombre, clase y afinidad** que aparece en eventos: te ayuda en un portal, compite por un botín, se cruza contigo en el gremio.
   - Recuerda lo que pasó: si le salvaste, si le robaste.
   - Más adelante puede **revelarse** como el Monarca o Fragmento rival. Si le trataste bien, quizá dude en el combate final.
3. **Personajes según facción.** Unos personajes de la serie te ayudan y otros te persiguen, según seas Monarca o Fragmento (hay que decidir quién va con quién).
4. **Sin despertar**: no hay cacería, pero la run cuesta algo más, sin bonus de despertar. Tiene que seguir siendo ganable.

## 6. #14 Viajes y encargos con plazo

1. **Viajes de varios días** (EE. UU., China, Japón, Europa…):
   - Al aceptar, cambias de «ciudad» durante N días.
   - Allí sigues jugando días normales (entrenar, portales, eventos), pero con **contenido propio**:
     - enemigos y portales del lugar, con más dificultad y mejor botín;
     - personajes locales (Thomas Andre en EE. UU., Liu Zhigang en China…);
     - **eventos únicos del viaje**.
   - Al volver, la ciudad ha cambiado un poco (eventos de «mientras estabas fuera»).
2. **Encargos del gremio con plazo**, como «derrota 2 jefes de rango C antes del día 20» o «escolta a X en un portal».
   - Recompensa: oro, objeto, rango o lealtad del gremio.
   - **Fallo**: pierdes oro y reputación, y además −atributos temporales y −lealtad de los compañeros.
   - Visibles en el HUD con su cuenta atrás.

## 7. Historia y continuidad dentro de la run

1. **Cadenas de personajes.** Conocer a alguien desbloquea eventos posteriores. Por ejemplo, si ayudas a Jin-Woo en el día 5, puede aparecer en un portal doble más adelante o pedirte algo, según lo que elegiste.
2. **Flags de historia**: cada decisión importante deja una marca que otros eventos pueden leer (deudas, favores, enemistades).
3. **Eventos y objetos únicos.**
   - Algunos eventos dan **objetos únicos**: nombre propio, efecto que no sale en el botín normal y marco distinto. Por ejemplo, la «Daga de Kasaka» o el «Colgante de la Asociación».
   - Solo uno de cada por run.
4. **Más variedad en portales.**
   - Cazadores supervivientes que se unen solo para ese portal porque su equipo ha muerto.
   - Un cazador traidor que se revela a mitad de mazmorra.
   - Un gremio rival que compite por el jefe.
   - Mercader atrapado.
   - Portales que se rompen (como el doble).

## 8. Economía

1. **Vender o desmontar da materiales** del rango y la rareza del objeto, para poder mejorar equipo de rangos bajos.
2. Ahora sobra de todo: subir precios de forma escalonada por rango, menos oro por combate y más por jefes y encargos.
3. Pociones con límite por combate (2–3) para que la vida sea un recurso real.

## 9. Ideas extra de Claude (opcionales)

1. **Grados de Amenaza** (§1.6): rejugabilidad infinita sin trabajo de contenido.
2. **Desafío diario**: misma semilla para todos los días del calendario. Sirve para comparar tus runs.
3. **Ruptura + Impulso**: el maná sobrante del turno se acumula en «Impulso» (máx. 3) y se gasta para potenciar un ataque (más golpes, más estado). Añade decisión en cada turno.
4. **Fatiga del sistema**: cuantos más días seguidos sin descanso, más riesgo de lesión y menos EXP. Hace valiosa la casa.
5. **Mapa de mazmorra visible** (como el mapa de Slay the Spire): ver 2 salas por delante para planificar la ruta (élite y cofre frente a descanso).
6. **Recuerdos de runs anteriores**: el Eco de tu personaje anterior aparece como enemigo o aliado en una run posterior, con su equipo.

---

## Fases propuestas

| Fase | Contenido | Por qué en este orden |
|---|---|---|
| **A** | Bug Monarca/Sombras, enemigos por rango del portal, bonus aditivos con techo, 6 huecos reales, materiales al vender, bot más listo | Es la base: sin esto, todo lo demás se rompe de lo fuerte que eres |
| **B** | Afinidades de enemigos y debilidades, guardia y ruptura, orden de turnos, identidad de cada afinidad, color en los botones | La estrategia del combate |
| **C** | Mejoras por ataque con lógica (y ramas), fusión de ataques con recetas, pasivas de clase y sinergias clase + afinidad | La construcción del personaje |
| **D** | Jefes con mecánicas, afijos de élite, cazadores enemigos | Variedad de combate |
| **E** | #12 Cacería y rival némesis, personajes por facción | Historia de facción |
| **F** | #14 Viajes y encargos con plazo | Mundo más grande |
| **G** | Cadenas de personajes, objetos únicos, eventos en portales, más eventos | Continuidad y variedad |
| **H** | Grados de Amenaza y extras elegidos | Rejugabilidad |

Cada fase acaba con tests, simulación y despliegue.

## Dudas para el usuario

1. ¿El orden de las fases te parece bien o quieres adelantar algo (por ejemplo, la Cacería)?
2. **Fusión de ataques**: ¿sustituye a la evolución por uso o conviven (la evolución por uso pasaría a ser las mejoras con ramas)?
3. **Monarca y Sombras**: ¿excluyentes, o la clase de las Sombras sustituye al despertar de afinidad (pierdes Monarca del Rayo y ganas el ejército)?
4. **Personajes por facción**: ¿quién va con los Monarcas y quién con los Fragmentos? ¿O lo decido yo?
5. **Viajes**: ¿qué destinos quieres y cuántos días deberían durar (2–5)?
6. Extras de §9: ¿cuáles te gustan?

---

## Respuestas del usuario (14/12/2026)

1. Todo a la vez.
2. Depende del ataque: unos se fusionan, otros evolucionan por uso, otros nada; algunas fusiones piden la versión evolucionada.
3. La clase oculta (Sombras / Nigromante) es un **sacrificio**: pierdes el despertar (p. ej. Monarca del Rayo) y ganas la bendición de la clase.
4. Facciones y personajes los decido yo, siempre basados en el lore (manhwa, novela, Ragnarok). Itarim y el polvo estelar como enemigos o como poder con coste creciente.
5. Viajes a Europa, China, EE. UU., etc.; personajes inventados si hace falta. Los portales rojos se alargan con historia.
6. Todos los extras.
7. Extra: portales temáticos con enemigos que encajan y afinidades acordes, para poder evitar un portal que va contra ti.

## Implementado (v4)

- **Dificultad**: nivel de los enemigos por banda del rango del portal y avance de la run; portales a tu rango real (no por encima de tu nivel); bonus de daño aditivos con techo (+100 %); máximo 2 pociones por combate; furia desde el turno 25. Bot: ~31 % de victorias (antes 47 %).
- **Afinidades**: ciclo agua > fuego > hielo > viento > tierra > rayo > agua y luz ⇄ sombra (×1,5 / ×0,6). Identidad de cada afinidad (velocidad, daño, vida). Las debilidades descubiertas se apuntan en el Códice.
- **Guardia y ruptura**: golpear la debilidad o con crítico rompe la guardia (el enemigo pierde el turno y recibe ×1,5). **Impulso** (máx. 3) para potenciar un ataque. Orden de turnos por velocidad.
- **Portales temáticos** (13 + 5 locales de viaje) con enemigos y jefes propios y aviso si van contra tu afinidad. Mapa de 2 salas por delante.
- **Jefes con kit**: invocaciones por vida, escoltas, reflejo, absorción, definitiva cargada (se ve venir: defiende). **Afijos de élite** (9). **Cazadores enemigos** con clase y afinidad.
- **Maestría por ataque** con caminos propios y elección de rama A/B en la maestría 2. **21 fusiones** con recetas que se guardan entre runs. 6 huecos de habilidad.
- **Pasivas de clase** a niveles 20 y 30 y nuevas sinergias clase + afinidad.
- **Sacrificio** de la clase oculta. **Polvo estelar** (poder con coste que empeora) e **Itarim**.
- **La Cacería** (hordas → súbdito → elegido del señor rival) y **el otro cazador** (némesis que puede acabar siendo tu rival, aliado o enemigo).
- **Viajes** (EE. UU., China, Japón, Europa, Jeju) de varios días, con eventos propios y únicos. **Encargos con plazo** en el gremio (fallar penaliza oro, reputación, lealtad y stats).
- **Objetos únicos** (10), encuentros en portales (supervivientes, traidores, gremio rival, cazadores sin escrúpulos), portales rojos con historia, cadenas de Jin-Woo y Cha Hae-In, llamada de la facción.
- **Extras**: Grados de Amenaza, desafío diario, fatiga, ecos de runs anteriores, venta que da materiales.
