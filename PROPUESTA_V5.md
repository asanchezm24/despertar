# Propuesta v5 · Despertar

Basada en la prueba de la v4 del usuario (15/12/2026) y en una revisión de los referentes actuales del género: Slay the Spire 2, Monster Train 2, Balatro, Hades, Darkest Dungeon, Into the Breach, Clair Obscur: Expedition 33 y Solo Leveling: ARISE.

---

## 1. Lo que has visto en la v4 y cómo lo arreglo

### 1.1 Pantalla de combate en el móvil (el feed)

**Problema:** el registro crece, la pantalla hace scroll y deja de verse tu personaje.

**Propuesta:** la pantalla de combate pasa a ser de **alto fijo** (ocupa exactamente la pantalla, sin scroll de página):

| Zona | Alto | Contenido |
|---|---|---|
| Enemigos | fijo | Cartas de enemigo (más compactas si hay 4–5) |
| Tu grupo | fijo | Tú + compañeros + sombras en una fila |
| Feed | **lo que sobre** | Scroll **interno**, siempre pegado al último turno |
| Acciones | fijo | Habilidades, objetos, defender, impulso |

### 1.2 Feed más claro y más bonito

**Problema:** no se entiende quién hace qué (si ha atacado tu grupo, si has aturdido…).

**Propuesta:**

- **Turnos agrupados en tarjetas**: «Turno 4» con dos bloques, *Tu bando* y *Enemigos*.
- **Cada línea con actor → acción → objetivo** y el retrato o icono pequeño del actor: «🗡️ Tú · Rayo negro → Gólem: **142** ¡CRÍTICO! ¡EFICAZ!».
- **Chips de color** en vez de texto plano: daño en rojo, curación en verde, escudo en azul. Los estados («⚡ Paralizado», «💫 Aturdido») van con su nombre, no solo el icono.
- **Números flotantes** encima de la carta del personaje o enemigo afectado, durante un momento. Ves el resultado sin mirar el feed.
- Resumen de la ronda arriba del todo: «Has hecho 310 · Te han hecho 85 · Gólem aturdido».
- Botón para alternar **feed resumido / detallado** (el resumido solo deja las líneas importantes).

### 1.3 Demasiado fuerte al final (oneshots en rango S siendo A)

**Causa probable:** los bonus aditivos tienen techo (+100 %), pero hay multiplicadores que siguen fuera de ese techo y se encadenan:

- crítico;
- debilidad ×1,5;
- roto ×1,5;
- ejecutar ×2;
- la evolución de la habilidad;
- el despertar ×1,1 en todos los stats.

Además, la vida de los enemigos crece de forma lineal con el nivel, y tus stats crecen más rápido (puntos extra por nivel con el despertar).

**Propuesta:**

1. **Vida de los enemigos con curva más pronunciada** a partir del rango B (crece más que lineal con el nivel). Los rangos S y A pasan a ser otra liga, no «un poco más».
2. **Aguante de jefes y élites**: ningún golpe puede quitar más de un **35 %** de la vida de un jefe (un **60 %** a una élite). Con todo a favor (debilidad, roto, crítico) sigues haciendo mucho, pero el combate dura al menos 3 turnos.
3. **Fases de jefe** al 66 % y al 33 %: cambia de patrón, invoca y se vuelve inmune un turno. Eso obliga a cambiar de táctica a mitad de combate.
4. **Presión de maná** (del manhwa): entrar en un portal de **más rango que tú** reduce tus stats un 10 % por rango de diferencia mientras estés dentro. Hacer un S siendo A sigue siendo posible, pero ya no es gratis.
5. El **jefe rival, Itarim y los súbditos** escalan con **tu** nivel (nivel + 4) y llevan siempre kit de jefe con fases. Así nunca caen de un golpe.
6. Pantalla de **fin de combate con desglose**: daño por habilidad y multiplicadores aplicados. Sirve para ver qué está roto.

### 1.4 Jeju como misión especial del gremio

- Jeju sale del menú de viajes y pasa a ser un **encargo especial** del gremio. Aparece de forma aleatoria si tienes **reputación ≥ 30** y rango B o más.
- Más **misiones especiales** del mismo tipo (reputación alta, una sola vez por partida):

| Misión | Requisito | Qué es |
|---|---|---|
| **Incursión de Jeju** | Rep 30, rango B | Viaje de 3 días; reina hormiga y Beru como posible sombra |
| **Puerta roja de la escuela** | Rep 15 | Rescatar a estudiantes atrapados; portal rojo con historia |
| **Cacería de Kamish** | Rep 50, rango S | Dragón legendario; jefe con fases; recompensa única |
| **Escolta de Go Gun-Hee** | Rep 25 | Proteger a un aliado en combate (si cae, fallas) |
| **Investigación de Itarim** | Rep 35, polvo estelar ≥ 1 | Cadena de 3 portales con el origen del polvo estelar |
| **Torneo de gremios** | Rep 20 | 3 duelos seguidos contra cazadores de clase y afinidad distintas |

Europa, China y EE. UU. se quedan como están.

### 1.5 El gremio y el examen no gastan día

- **Visitar el gremio: 0 días.** Aceptar encargos, reclutar o invitar a cenar no gastan tiempo. Solo **lo que es trabajo** (encargo de caza inmediato, misión especial) gasta 1 día, y se avisa en el botón: «(1 día)».
- **Examen de rango: 0 días**, pero con un límite: si suspendes, no puedes repetir hasta pasados 3 días. Así no se convierte en gratis.
- En general, todo botón dirá cuánto tiempo gasta.

### 1.6 Mensajes desordenados

- **Causa:** al elegir clase, el «CONSEJO DEL SISTEMA» se añade a la cola **después** de la pantalla de elección. Por eso sale cuando ya has elegido.
- **Arreglo:** el consejo pasa a formar parte de la propia pantalla de elección: cada clase muestra «★ Recomendada» si cubre lo que le falta a tu afinidad.
- Repasaré los otros mensajes que se encolan (subida de nivel, despertar, sinergias…) para que el orden sea siempre causa → consecuencia.

### 1.7 Pistas de fusión (sin ser descaradas)

- En la info de un ataque: «🧪 Esta técnica **resuena** con algo que arde» (en vez de «con Bola de fuego»).
- Cuando lleves equipados dos ataques que se pueden fusionar, los dos muestran un **brillo suave** en el botón.
- El viejo mercader del gremio vende **fragmentos de receta** («Un tomo habla del choque entre el frío y el fuego…»).
- En el Códice, cada receta desconocida tiene una pista más clara cuanto más hayas usado los ataques implicados.

### 1.8 Más fusiones

Ampliar de 21 a **~45 recetas**, en tres familias:

| Familia | Ejemplo | Idea |
|---|---|---|
| **Misma afinidad** | Descarga + Cadena de rayos → *Tormenta encadenada* | Profundizar un estilo |
| **Afinidades distintas** | Lanza de hielo + Bola de fuego → *Vapor* | Combinaciones elementales (dos elementos a la vez: golpea la mejor debilidad) |
| **Clase + afinidad** | Puñalada + Sombra → *Paso del asesino* | Premiar la sinergia entre clase y afinidad |

Además, una **regla genérica**: dos ataques de la **misma afinidad con maestría 3** siempre se pueden fusionar en un «Arte de [afinidad]» más fuerte, aunque no haya receta. Es la vía segura para liberar huecos.

---

## 2. Mejoras nuevas inspiradas en otros juegos

### 2.1 Combate

1. **Parada con ritmo (Clair Obscur: Expedition 33):** en el ataque enemigo aparece un círculo; si tocas en el momento justo, **paras** (sin daño y contraataque). Si fallas, recibes el golpe normal. Se puede desactivar en ajustes (el bot no lo usa). Da el «¡lo he hecho yo!» que le falta a un combate por turnos.
2. **Intención detallada (Into the Breach / Slay the Spire):** el enemigo muestra el daño exacto que te hará y a quién («⚔ 48 a ti», «🔮 Maldición a Cha Hae-In»). Así puedes planificar en lugar de adivinar.
3. **Combate automático para peleas fáciles:** si el portal está muy por debajo de tu nivel, aparece un botón «⚡ Resolver» que simula el combate. Ahorra tiempo cuando ya eres fuerte y evita que la run se haga pesada.

### 2.2 Sombras (Solo Leveling: ARISE)

4. **Extracción de sombras como minijuego:** tras un jefe, «¡Levántate!» tiene 3 intentos con probabilidad según su rango y tu INT. Si lo consigues, la sombra entra en tu ejército.
5. **Rango de las sombras:** soldado → élite → caballero → general → mariscal (como Igris y Beru en la novela). Suben de rango con las victorias y desbloquean habilidades.

### 2.3 Construcción del personaje

6. **Forja de armas (ARISE / Monster Hunter):** con núcleos de jefe y esencias forjas armas que llevan **una habilidad propia**. El arma es otra pieza de la build, y las esencias de bajo rango tienen por fin un uso claro.
7. **Bendiciones dobles (Hades, *duo boons*):** si tienes buena relación con dos personajes de tu facción (p. ej. Cha Hae-In + Baek Yoonho), te ofrecen una bendición conjunta muy potente, una sola por partida.
8. **Relación con los personajes (Hades):** cada personaje tiene un medidor de confianza. Sube al ayudarle, invitarle o hacer sus misiones, y desbloquea escenas, ayuda en combate y su bendición.

### 2.4 Rejugabilidad

9. **Pacto de Castigo (Hades) en vez de Amenaza lineal:** eliges **qué** modificadores activar, cada uno con sus puntos (jefes con más vida, menos oro, élites dobles, sin pociones…). La suma da el «Grado de Amenaza». Más libertad que subir de uno en uno.
10. **Desafíos semanales con reglas fijas (Monster Train 2, *Dimensional Challenges*):** p. ej. «Solo afinidad fuego», «Sin compañeros», «Empiezas con polvo estelar». Igual para todos, con récord.
11. **Logros que desbloquean contenido:** p. ej. «Gana sin despertar» desbloquea una reliquia inicial nueva, y «Derrota a Itarim» desbloquea la afinidad Estelar.

### 2.5 Ritmo de la run

12. **Pantalla de fin de run más rica (Slay the Spire, Hades):** cronología de la partida, daño total por habilidad, jefe que más daño te hizo, tiempo jugado.
13. **Estrés del cazador (Darkest Dungeon):** encadenar portales difíciles sin descansar sube el estrés. Con estrés alto pueden salir rasgos negativos («Temerario»: no puede defender) o positivos («Resuelto»). Complementaría la fatiga y daría más peso a descansar en casa.

---

## 3. Orden propuesto

| Fase | Contenido |
|---|---|
| **A** | Pantalla de combate de alto fijo, feed nuevo y números flotantes (1.1, 1.2) |
| **B** | Equilibrio final: curva de vida, aguante de jefes, fases, presión de maná, jefes de historia escalados y desglose de daño (1.3) |
| **C** | Gremio y examen a 0 días, orden de los mensajes, tiempo en cada botón (1.5, 1.6) |
| **D** | Misiones especiales del gremio con Jeju (1.4) |
| **E** | Más fusiones y pistas (1.7, 1.8) |
| **F** | Extras elegidos del punto 2 |

## Dudas

1. ¿Quieres todo de golpe como en la v4, o primero A–C (lo que molesta al jugar) y luego el resto?
2. **Presión de maná**: ¿te gusta que hacer portales de más rango te debilite, o prefieres solo subir la vida de los enemigos?
3. **Aguante de jefes (máx. 35 % por golpe)**: ¿te parece bien o prefieres que se pueda hacer un oneshot con una build perfecta, aunque sea muy difícil?
4. **Parada con ritmo**: ¿la quieres (opcional, desactivable) o prefieres el combate por turnos puro?
5. Del punto 2, ¿cuáles te gustan? (2.1 a 2.13)

---

## Respuestas y estado (v5 implementada)

**Respuestas del usuario:** todo de golpe; se aprueba la propuesta entera **excepto la parada con ritmo** (el juego es por turnos puro). Además: bendiciones normales (un personaje te habla), mejorar los aliados sin hacer el juego fácil, poder llegar antes al Monarca de las Sombras (o al menos tener un indicio) y nuevas clases ocultas basadas en los rango S, los monarcas, los fragmentos e Itarim.

| Punto | Estado |
|---|---|
| 1.1 Pantalla de combate de alto fijo | ✅ Enemigos, aliados, feed con scroll propio y controles; la página no se desplaza en móvil |
| 1.2 Feed nuevo | ✅ Bloques por turno y bando, chips (crítico, eficaz, resiste, cae), resumen por turno, modo Resumido o Detallado y números flotantes |
| 1.3 Equilibrio | ✅ Curva de vida desde el nivel 20, aguante de jefes por golpe, fases a 66 % y 33 %, presión de maná, jefes de historia ×1,5 y desglose de daño |
| 1.4 Jeju y misiones especiales | ✅ 6 encargos según la reputación (Jeju, escuela, Kamish, escolta, Itarim y torneo) |
| 1.5 Gremio y examen sin coste | ✅ Cuestan 0 días; si suspendes el examen, puedes repetirlo a los 3 días |
| 1.6 Orden de los mensajes | ✅ El consejo y la clase recomendada salen dentro del cambio de clase |
| 1.7 Pistas de fusión | ✅ «Resuena con…», brillo en el botón y tomos de técnicas en el gremio |
| 1.8 Más fusiones | ✅ 24 recetas nuevas (misma afinidad, cruzadas, clase + afinidad) y el «Arte» de cada afinidad |
| 2.1 Parada con ritmo | ❌ Descartada |
| 2.2 Intención exacta | ✅ Daño aproximado contra ti («⚔ ~N», o «a todos») |
| 2.3 Resolver combate | ✅ «⚡ Resolver» contra enemigos 3 o más niveles por debajo, sin jefes ni afijos |
| 2.4–2.5 Sombras | ✅ «¡Levántate!» tras vencer a jefes y élites, y 5 rangos de sombra con experiencia. La marca del jugador llega antes (puerta del templo, días 2–14) |
| 2.6 Forja | ✅ Núcleo + esencias → arma de tu afinidad con técnica propia |
| 2.7 Bendiciones | ✅ 16 normales (8 personajes) y 6 dobles (una por run) |
| 2.8 Relaciones | ✅ Se suben conociéndolos, en misiones y con ellos en el grupo; a 30 te bendicen y a 50 llega la doble |
| 2.9 Pacto de castigo | ✅ 10 modificadores con calor; ganar sube el calor permitido |
| 2.10 Semanal | ✅ 6 reglas, la misma semilla toda la semana y récord |
| 2.11 Logros | ✅ 10 logros; cada uno desbloquea una insignia de inicio |
| 2.12 Fin de run | ✅ Cronología, daño por habilidad, logros, bendiciones y pacto |
| 2.13 Estrés | ✅ Crisis (4 rasgos negativos) o virtudes (2), 6 días; se baja descansando en casa |
| Aliados | ✅ Caen «heridos graves» (3 días de baja) en vez de morir; el riesgo de morir sube con cada caída. Hospital, pociones para compañeros, posturas (equilibrado, agresivo, defensivo y apoyo) y subida de nivel con el jugador |
| Clases ocultas nuevas | ✅ Llamas Blancas (Baran), Frío Eterno, Colmillos (Rakan), Plaga (Querehsha), Fragmento de Luz, Estelar (Itarim) y Coloso (Thomas Andre): cada una con pista, misión oculta y sacrificio |

**Simulación del bot (120 runs):** gana un 27 % y ninguna se queda atascada.
