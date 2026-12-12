# DESPERTAR — Documento de diseño (v3)

> Nombre provisional. Roguelike de elecciones múltiples para móvil (iPhone), fan game de uso personal (no comercial) inspirado en Solo Leveling. Mundo propio con personajes inventados, con apariciones aleatorias de personajes de la serie.

---

## 0. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Plataforma | PWA (web instalable desde Safari, offline). Empaquetable a App Store más adelante con Capacitor. |
| Stack | Vite + TypeScript, sin motor de juego. Contenido en ficheros de datos (JSON/TS). Guardado en `localStorage`/IndexedDB. |
| Estilo visual | "Ventana del sistema": UI oscura, neón azul, paneles, iconos y texto. |
| Combate | Por turnos (habilidad / objeto / defender / huir). |
| Muerte | Permadeath + meta-progreso. |
| Fin de run | Jefe final: el **Gran Portal** se abre el día 35 (antes 30; ampliado a petición del usuario). ~20–30 min por run. |
| Clase | **No hay clase al empezar.** Se elige en un evento de cambio de clase **al llegar al nivel 10** según tus elecciones. Posible **fusión de clases** (muy rara). |
| Tiempo | **Coste variable por acción** (0, 1 o más días). Portales especiales y mazmorras largas **congelan el día** hasta terminarlas. |
| Modo Torre | Desbloqueable tras **10 runs terminadas**: torre de 100 pisos al acabar una run ganada; el piso alcanzado da ventajas a la siguiente run. |
| Afinidad mágica | **Elegida por el jugador** al crear el personaje. Se pueden despertar afinidades nuevas durante la run. |
| Monarca / Fragmento | Despertar **ligado a la afinidad** (p. ej. Monarca del Fuego), no a la clase. No es una clase oculta. |
| Clases ocultas | Por cadena de eventos/elecciones dentro de la run (p. ej. Monarca de las Sombras). |
| Compañeros | IA propia, pueden morir y traicionar según lealtad. |
| Personajes de la serie | Aparecen en eventos aleatorios con probabilidad. |
| Ilustraciones | Carpeta `assets/personajes/` que llena el usuario; si falta una imagen, retrato placeholder. Web protegida (p. ej. Cloudflare Access) al usar material oficial. |
| Extras | Mercaderes (pueden estafar), herreros, misiones diarias del sistema, compañeros/gremio, sonido (+ háptica en iOS 18+ si funciona). |

---

## 1. Tres capas que no hay que confundir

| Capa | Qué es | Cómo se obtiene |
|---|---|---|
| **Clase** | Qué tipo de cazador eres (Guerrero, Mago…) | Evento de cambio de clase según tus elecciones. Fusión rara si optas a varias. |
| **Afinidad** | Elemento(s) mágico(s) (Fuego, Rayo…) | Una inicial elegida por ti + nuevas que despiertan en la run. Combinan sinergias. |
| **Monarca / Fragmento** | Despertar supremo de una afinidad (Monarca del Fuego / Fragmento de Luz del Fuego) | Tiradas al empezar y a mitad de run (§4). |
| **Clase oculta** | Clase secreta única (Monarca de las Sombras…) | Cadena de eventos/combinaciones dentro de la run. |

---

## 2. Creación de personaje

1. **Nombre** + **retrato**.
2. **Afinidad inicial** (elección libre): Fuego · Agua · Rayo · Tierra · Viento · Hielo · Luz · Sombra.
   - *Tirada 1 de Monarca/Fragmento* (ver §4): si toca, el sistema muestra un *"ERROR: afinidad anómala detectada"*.
3. **Test de despertar**: 8–10 preguntas aleatorias de un banco de ~30. Determina:
   - **Stats iniciales** (reparto según respuestas).
   - **Rango inicial**: E 45 % · D 30 % · C 15 % · B 7 % · A 2,5 % · S 0,5 %.
   - **Inclinación oculta**: puntos invisibles hacia ciertos caminos de clase (facilitan desbloquearlas después).
4. Empiezas **sin clase** ("Cazador despertado"), nivel 1.

---

## 3. Stats, clases y fusiones

**Stats base**: FUE · AGI · INT · VIT · PER
**Derivados**: Vida (VIT), Maná (INT), Crítico (AGI/PER), Evasión (AGI), Suerte de botín y eventos raros (PER).

### Clases base (6)

| Clase | Rol | Requisitos orientativos para desbloquearla |
|---|---|---|
| Guerrero | Tanque / cuerpo a cuerpo | FUE/VIT altas, entrenar con armas, aguantar golpes |
| Asesino | Críticos / sangrado | AGI alta, eventos de sigilo, golpes críticos |
| Mago | Hechizos de afinidad | INT alta, estudiar, usar mucho la afinidad |
| Sanador | Curación / soporte | Salvar/curar a gente, decisiones protectoras |
| Tirador | Distancia / marcas | AGI/PER, cazar, eventos de puntería |
| Invocador | Criaturas aliadas | INT/PER, vínculos con criaturas, sacrificios |

### Evento de cambio de clase
- Se lanza **al alcanzar el nivel 10** (solo por nivel, nunca por día): según tu suerte y tus elecciones puede llegar el día 4 o el día 15, y eso cambia cada run.
- Se ofrecen **las clases desbloqueadas** según stats + elecciones + inclinación del test (mínimo 1, normalmente 2–3).
- Si no cumples ninguna: se ofrece la más cercana con penalización.

### Fusión de clases (muy rara)
- Si en el cambio de clase **optas a 2 o más clases**, hay una **probabilidad muy pequeña** (≈1–3 %, sube con PER y con cuántas clases cumples) de que el sistema ofrezca una **clase híbrida** en lugar de elegir una.
- Clases híbridas = ocultas nuevas, distintas de las clases ocultas por eventos. Borrador:

| Fusión | Clase híbrida |
|---|---|
| Asesino + Invocador | Señor de los Espectros |
| Guerrero + Sanador | Paladín del Juramento |
| Mago + Tirador | Arquero Arcano |
| Guerrero + Asesino | Danzarín de Hojas |
| Sanador + Invocador | Pastor de Almas |
| Mago + Guerrero | Caballero Rúnico |
| (3 clases) | Clases legendarias, rarísimas |

Cada clase: ~15 habilidades en su pool. Al subir de nivel: **elige 1 de 3**. Antes del cambio de clase solo hay habilidades genéricas + de afinidad.

### Clases ocultas por eventos
- 1–2 en la versión inicial (p. ej. Monarca de las Sombras), vía **misión del sistema** con cadena de eventos y combinaciones concretas dentro de la run. Pueden sustituir a la clase actual.

---

## 4. Afinidades, Monarcas y Fragmentos de Luz

### Afinidades
- Afinidad inicial elegida. Durante la run puedes **despertar nuevas afinidades** (eventos, objetos, portales de un elemento, uso continuado).
- Cada combinación abre sinergias nuevas. Ejemplos:
  - Agua + Rayo → **Electrocución** (daño en cadena a enemigos mojados).
  - Fuego + Viento → **Tormenta de fuego**.
  - Hielo + Tierra → **Prisión de escarcha** (aturdimiento largo).
  - Luz + Sombra → **Eclipse** (rara, inestable).

### Despertar de Monarca / Fragmento de Luz
Es el despertar supremo **de una afinidad**: pasiva única, 3–4 habilidades exclusivas de dominio, crecimiento aumentado. El rango inicial no cambia ("rango bajo, techo alto"), salvo en el mega despertar.

**Cuándo se tira:**
1. **Al empezar**: al elegir la afinidad inicial (probabilidad pequeña).
2. **A mitad de run**: al **dominar** una afinidad (umbral de uso / evento de dominio). Puede ser la inicial o una despertada después.

**De qué depende la probabilidad:**

| Factor | Efecto | Persistencia |
|---|---|---|
| **Victorias con esa afinidad** (como afinidad principal) | Base: 1 → 3 %, 3 → 8 %, 5 → 15 %, 8+ → 25 % (tope) | Permanente |
| **Racha de victorias consecutivas** (cualquier afinidad) | +1 % por victoria seguida (tope +10 %) | **Se pierde al perder una run** |
| **Resonancia de la run** | Contador oculto que sube con decisiones muy exitosas y eventos muy buenos | Solo esa run |

**Mega despertar:** si la Resonancia de la run supera un umbral, hay una probabilidad baja de un **mega despertar** espontáneo: despiertas como Monarca/Fragmento de golpe (aunque no tengas victorias con esa afinidad) y **subes 1 rango** de inmediato, con escena especial del sistema.

**Facción (Monarca vs Fragmento):** la inclina la **alineación** acumulada en runs ganadas (*despiadado* ↔ *protector*), sin decidirla al 100 %.

**Consecuencias:** si eres Monarca, los Fragmentos de Luz te cazan en eventos (y viceversa). Diálogos y eventos de facción.

**Borrador de nombres (provisional):** Monarca de las Llamas Blancas / Fragmento del Sol Naciente (Fuego) · Monarca de la Escarcha Eterna / Fragmento del Glaciar Puro (Hielo) · Monarca de la Tormenta / Fragmento del Trueno Celeste (Rayo) · etc.

---

## 5. Bucle de la run (35 días)

El sistema ofrece **2–3 opciones** de un mazo ponderado. **Elegir no siempre gasta un día**: cada acción tiene su propio **coste de tiempo**, y el día solo avanza cuando lo indica la acción.

| Acción | Coste de tiempo | Efecto |
|---|---|---|
| Tienda | 0 (1 visita por día) | Comprar/vender consumibles |
| Herrero | 0 (1 visita por día) | Mejorar/reforjar/fusionar (§8) |
| Mercader ambulante | 0 | Ofertas raras; **puede estafarte** (objeto falso, maldito o peor de lo prometido; PER alta ayuda a detectarlo) |
| Evento breve | 0 | Encuentro en la calle, mensaje del sistema, personaje de la serie… |
| Entrenar | 1 día | +EXP, +stat; pequeño riesgo de lesión. El tipo de entrenamiento suma a caminos de clase |
| Quedarse en casa | 1 día | Recupera vida/maná; sin EXP; evento doméstico ocasional |
| Gremio | 1 día | Misiones con plazo, reclutar compañeros |
| Portal normal | 1 día | Mazmorra corta (§6) |
| **Portal especial / mazmorra larga** | **1 día (congelado)** | El día no avanza hasta terminarla, sea cual sea su duración → mucho progreso en "un solo día" si sobrevives |
| Lesión grave, castigo del sistema | 2–3 días | Pierdes días (mala suerte o malas decisiones) |
| Evento de viaje / misión lejana | 2+ días | Recompensa alta a cambio de tiempo |

- Con esto, dos runs nunca llegan igual de fuertes al mismo día: depende de tu suerte (portales largos, eventos de 0 días) y de cómo gestionas el tiempo.
- **Opciones ocultas** si cumples condiciones (p. ej. *PER ≥ 15: notas algo extraño…*).
- **Misiones diarias del sistema**: cumplir = recompensa; ignorar = **penalización** (zona de castigo, pérdida de stat temporal…).
- **Nivel 10**: evento de cambio de clase (llegue el día que llegue). **Día 35**: **Gran Portal** → jefe final.

---

## 6. Portales / mazmorras

- **Rango del portal** aleatorio, ponderado por tu rango (puede tocar uno por encima). Puedes **retirarte** antes de entrar.
- **Estructura**: 5–8 salas; en cada una eliges entre 2–3 caminos: Combate · Cofre · Evento · Trampa · Descanso · Sala secreta → **Jefe**.
- **Botín por rareza**: Común · Raro · Épico · Legendario · Mítico (crece con rango del portal y PER).
- **Portales especiales**: *Rojo* (sin salida hasta el jefe), *Doble* (mazmorra oculta), *Inestable* (se cierra tras X salas), *Elemental* (puede despertar afinidad nueva).

---

## 7. Combate por turnos

- Acciones: **Habilidad** · **Objeto** · **Defender** · **Huir**.
- Intención del enemigo visible a medias.
- Estados: sangrado, quemadura, congelación, mojado, electrizado, veneno, aturdimiento, escudo, marca…
- **Compañeros**: IA propia, **lealtad** (baja → huyen con botín o traicionan), muerte permanente en la run.

### Sinergias ocultas
- Habilidades y afinidades con **etiquetas ocultas**. ~30+ combinaciones con efectos extra (clase × clase, afinidad × afinidad, clase × afinidad).
- Primera vez: aviso del sistema + entrada en el **Códice** (persistente).

---

## 8. Inventario, equipo y herrero

- **Equipo**: arma · armadura · 2 accesorios. Atributos aleatorios por rareza.
- **Consumibles** con huecos limitados. **Materiales** de portal para el herrero.
- **Herrero**: **Mejorar** +1…+10 (fallo desde +5, puede bajar desde +8) · **Reforjar** · **Fusionar**. Algunos herreros son estafadores o tienen especialidades.

---

## 9. Progresión de rango

- **Examen de reevaluación** al alcanzar ciertos niveles (portal especial o prueba del gremio) → rango +1.
- El mega despertar también sube 1 rango.

---

## 10. Personajes de la serie

- Aparecen en **eventos aleatorios** con probabilidad (ponderada por rango, día y facción). Ejemplos:
  - **Cha Hae-In** en un portal de rango alto → puede ayudarte o unirse temporalmente.
  - **Go Gun-Hee** (Asociación) → oferta de misión o prueba de rango.
  - **Baek Yoon-Ho**, **Choi Jong-In** → reclutamiento de gremio (Tigre Blanco, Cazadores).
  - **Thomas Andre**, **Liu Zhigang** → eventos de rango S, rivalidad o ayuda.
  - **Yoo Jin-Ho** → compañero leal con dinero (financia mejoras).
  - **Sung Jin-Woo** → aparición rarísima (bendición, prueba o cameo).
  - **Igris, Beru…** → solo si persigues la clase oculta de las Sombras.
- Los secundarios genéricos (cazadores, mercaderes, rivales) son inventados.
- Retratos: `assets/personajes/<id>.webp` (los aporta el usuario). Si falta, placeholder.

---

## 11. Modo Torre (desbloqueable)

- **Desbloqueo**: tras **10 runs terminadas** (ganadas o perdidas).
- **Acceso**: al **ganar una run** (derrotar el Gran Portal), el sistema ofrece entrar en la **Torre** con ese mismo personaje, su equipo y sus habilidades. Sin días: solo pisos.
- **Estructura (100 pisos)**:
  - Cada piso: combate, evento o elección de camino, con dificultad creciente.
  - **Cada 10 pisos**: jefe + **piso de descanso** (mercader, herrero, curación).
  - **Pisos 25, 50 y 75**: guardianes especiales (pueden ser personajes de la serie o Monarcas/Fragmentos rivales).
  - **Piso 100**: jefe final de la Torre.
  - **Más allá del 100**: pisos infinitos, solo para batir tu récord.
- **Muerte o retirada**: la Torre termina (en los pisos de descanso puedes retirarte y quedarte con lo conseguido).

### Legado de la Torre (recompensa para la siguiente run)
Según el **piso máximo alcanzado en el último intento**, la **siguiente run** empieza con ventajas. Son acumulativas por tramo:

| Piso alcanzado | Ventaja en la siguiente run |
|---|---|
| 10 | Empiezas con 1 objeto **Raro** aleatorio |
| 20 | +1 hueco de consumibles |
| 30 | +5 % de rareza de botín en portales |
| 40 | Eliges **1 de 3 reliquias** iniciales |
| 50 | +1 a la tirada de rango inicial (más probabilidad de rango alto) |
| 60 | La misión de cambio de clase ofrece **1 clase extra** |
| 70 | +1 % de probabilidad de fusión de clases |
| 80 | +3 % de probabilidad de Monarca/Fragmento |
| 90 | Empiezas con **una segunda afinidad** a elegir |
| 100 | Objeto **Mítico** inicial + título permanente + tirada extra de Monarca/Fragmento |

- El legado es **solo para la siguiente run** (hay que volver a subir para mantenerlo). Lo permanente es el **récord** y los títulos/retratos que desbloquea.

---

## 12. Meta-progreso (persiste entre runs)

- **Códice**: sinergias, enemigos, objetos, personajes encontrados.
- **Victorias por afinidad** + **racha actual** → probabilidad de Monarca/Fragmento.
- **Alineación acumulada** → facción.
- **Desbloqueos**: retratos, preguntas del test, eventos, **modo Torre** (10 runs terminadas).
- **Récord de la Torre** y **legado** para la siguiente run.
- **Historial de runs**.

---

## 13. Fases de desarrollo

| Fase | Contenido | Resultado |
|---|---|---|
| **F0** | Proyecto Vite+TS, PWA (manifest, service worker, iconos), estilo base "sistema", deploy | Instalable en el iPhone |
| **F1** | Creación (nombre, afinidad, test → stats/rango/inclinación) + bucle de días con coste de tiempo variable (entrenar/casa/eventos de 0 días) + EXP/nivel + guardado | Primer jugable |
| **F2** | Portales con salas (normales + especiales/largas con día congelado), combate por turnos, enemigos, botín | Núcleo roguelike |
| **F3** | Inventario, equipo, tienda, herrero, mercader estafador | Economía |
| **F4** | Evento de cambio de clase (nivel 10), habilidades por clase, afinidades nuevas, sinergias, Códice | Variedad de runs |
| **F5** | Gremio y compañeros (IA, lealtad, traición), misiones diarias, personajes de la serie | Profundidad |
| **F6** | Meta-progreso, Monarca/Fragmento (tiradas, racha, resonancia, mega despertar), alineación, fusiones, clases ocultas, Gran Portal | Rejugabilidad |
| **F7** | Modo Torre (100 pisos + infinitos) y Legado de la Torre | Modo semi-infinito |
| **F8** | Contenido extra, equilibrado, sonido, háptica, pulido iOS | Versión 1.0 |

---

## 14. Pendiente de definir

- Nombre definitivo del juego.
- Idioma(s).
- Hosting (recomendado Cloudflare Pages + Cloudflare Access).
- Carpeta/repositorio definitivo.
