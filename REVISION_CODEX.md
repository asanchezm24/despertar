# Revisión de Despertar

12 de diciembre de 2026 · `main` · `2c98977` · Diseño v3

La partida funciona y el balance reproduce el 38,1 % de victorias. Hay tres correcciones que conviene priorizar: evitar que una pestaña sobrescriba el guardado de otra, impedir que una derrota en el Eco de la Torre vuelva a liquidar la run y hacer que el guardado de la run y el metaprogreso sea atómico.

## Hallazgos

### Crítico

1. **Una pestaña desactualizada sobrescribe el progreso de otra.** [src/ui/app.ts:33](src/ui/app.ts#L33), [src/core/game.ts:76](src/core/game.ts#L76), [src/core/save.ts:32](src/core/save.ts#L32)  
   **Qué pasa.** Cada pestaña carga su copia de la run y del metaprogreso una vez y luego escribe ambas copias completas. La última acción gana incluso si parte de un estado anterior. Una pestaña antigua también puede volver a guardar una run ya terminada.  
   **Reproducción.** Confirmado en el sitio publicado con dos pestañas del mismo perfil. Continúa la misma run en ambas. Entrena en A y descansa en B sin recargar. El guardado cambia de la escena «ENTRENAMIENTO» a «DESCANSO» y descarta la acción de A.  
   **Corrección.** Versionar cada guardado con ID de run y revisión, y rechazar la escritura de un estado obsoleto. Sincronizar la interfaz mediante eventos de almacenamiento. Hacer indivisible la comprobación y escritura mediante una transacción o imponer una única sesión escritora.

### Importantes

2. **Morir contra el Eco de la Torre registra otra run, corta la racha y pierde el legado.** [src/data/events.ts:907](src/data/events.ts#L907), [src/core/combat.ts:988](src/core/combat.ts#L988), [src/core/game.ts:1558](src/core/game.ts#L1558)  
   **Qué pasa.** El Eco se abre como combate de evento, permite huir y en derrota cae en `endRun('lose')`. Ese camino suma una derrota a la victoria ya registrada y omite `leaveTower('death')`. El piso queda registrado como superado antes de elegir si se pelea.  
   **Reproducción.** En el motor, entra en la Torre tras cerrar la décima run con victoria, sitúate en el piso 30, elige el evento Eco en el 31 y pierde. Resultado confirmado: 11 runs terminadas, dos entradas para ese personaje, racha 0, récord 31 y legado 0.  
   **Corrección.** Enrutar cualquier combate iniciado en la Torre por su ciclo de victoria, huida o muerte, conservando las recompensas específicas del evento. Cerrar el piso tras resolverlo y hacer idempotente la liquidación de la run por ID.

3. **Un fallo de guardado deja la run y el metaprogreso en revisiones distintas.** [src/core/game.ts:76](src/core/game.ts#L76), [src/ui/app.ts:50](src/ui/app.ts#L50), [src/core/save.ts:32](src/core/save.ts#L32)  
   **Qué pasa.** Se escribe o elimina la run antes de escribir los datos meta. Si falla la segunda operación, la primera persiste y la memoria conserva las mutaciones. El aviso asegura que se guardó el estado anterior.  
   **Reproducción.** Confirmado en Chromium local. Fuerza `QuotaExceededError` solo al escribir `despertar:meta` durante una acción de prueba. El oro nuevo queda guardado y la racha nueva solo queda en memoria. Si la acción terminaba la run, el orden permite eliminarla sin registrar el cierre.  
   **Corrección.** Guardar una instantánea conjunta con revisión (migrando las dos claves existentes) o usar una transacción de IndexedDB. Publicar el estado en memoria tras confirmar el guardado y conservar el estado anterior para reintentar si falla.

4. **El portal inestable se cierra con su último evento sin resolver.** [src/core/game.ts:1064](src/core/game.ts#L1064), [src/core/game.ts:1098](src/core/game.ts#L1098), [src/core/game.ts:1194](src/core/game.ts#L1194)  
   **Qué pasa.** Entrar en una sala de evento llama a `afterRoom()` en el mismo paso. Si se alcanza el límite, se borra la mazmorra. El evento sigue en cabeza de la cola y puede abrir un combate en fase de ciudad. En las salas de evento ordinarias se tiran los siguientes caminos al encolar y de nuevo al resolver, sin mostrar la primera tirada.  
   **Reproducción.** En la sala de cierre, elige Evento → Bestia dormida → Atacar por sorpresa. En una prueba dirigida ya no había mazmorra al abrir el evento y el combate guardó `returnPhase: 'day'`.  
   **Corrección.** Marcar la sala como pendiente hasta consumir el evento y sus continuaciones. Hacer que la resolución de sala cierre o genere caminos exactamente una vez, con pruebas al recargar en cada paso.

5. **Se puede huir de ciertos combates del portal rojo y del Gran Portal.** [src/core/game.ts:1037](src/core/game.ts#L1037), [src/core/game.ts:1055](src/core/game.ts#L1055), [src/data/events.ts:54](src/data/events.ts#L54), [src/core/combat.ts:982](src/core/combat.ts#L982)  
   **Qué pasa.** Los grupos normales consultan el tipo de portal, pero el mímico recibe `canFlee: true` y los combates letales de evento permiten huir por defecto. Huir da la sala por pasada y permite seguir hacia el jefe.  
   **Reproducción.** Entra en uno de esos portales, abre un cofre con mímico y usa Huir o una bomba de humo. Confirmé `canFlee: true` y la vuelta a la mazmorra en ambos tipos.  
   **Corrección.** Resolver el permiso centralmente con el contexto del portal y del combate, incluyendo objetos, y usar ese mismo resultado al dibujar las acciones.

6. **Despertar durante el combate cura una copia de la vida.** [src/core/game.ts:513](src/core/game.ts#L513), [src/core/combat.ts:92](src/core/combat.ts#L92), [src/core/combat.ts:598](src/core/combat.ts#L598), [src/core/combat.ts:941](src/core/combat.ts#L941)  
   **Qué pasa.** `awaken()` cura la ficha, mientras el turno y la derrota usan la vida del combatiente. El ataque, la magia y las pasivas de inicio también se tomaron al crear el combate. Al terminar, la vida real del combatiente sobrescribe la de la ficha.  
   **Reproducción.** Con poca vida y 58 de dominio, alcanza 60 lanzando una habilidad de afinidad y fuerza el éxito de la tirada. En la prueba, la ficha quedó con 156 de vida y el combatiente con 10. El enemigo puede matarte en ese turno.  
   **Corrección.** Aplicar y sincronizar la curación y los atributos de despertar en el combatiente en el mismo punto del turno. Definir qué pasivas de inicio actúan desde el siguiente combate.

7. **El legado de piso 80 pierde el +3 % en la tirada inicial.** [src/core/game.ts:237](src/core/game.ts#L237), [src/core/game.ts:260](src/core/game.ts#L260), [src/core/meta.ts:76](src/core/meta.ts#L76)  
   **Qué pasa.** La creación pone `meta.legacyFloor` a cero antes de calcular la probabilidad inicial. El bono de dominio sí usa la copia de la run. El piso 100 hace dos tiradas, pero ambas pueden tener probabilidad cero por el mismo error.  
   **Reproducción.** Crea 2.000 personajes con legado 80, afinidad sin victorias y racha cero. Resultado confirmado: 0 despertares iniciales, cuando el legado promete 3 %.  
   **Corrección.** Calcular las tiradas desde la instantánea del legado y consumir el legado al confirmar «Comenzar», junto al primer guardado. Así cerrar en la pantalla de resultado tiene una semántica definida.

8. **El nivel 10 se detecta correctamente, pero las elecciones pueden llegar después de subir más niveles.** [src/core/game.ts:344](src/core/game.ts#L344), [src/core/game.ts:354](src/core/game.ts#L354), [src/core/game.ts:850](src/core/game.ts#L850)  
   **Qué pasa.** Un premio con EXP para varios niveles calcula todo antes de resolver la clase del nivel 10 y antes de que el jugador elija la habilidad de cada nivel. Las ofertas posteriores y sus atributos se calculan con la clase anterior, y los candidatos pueden repetirse. Entrenar para llegar a 10 calcula además la elegibilidad antes de aplicar la inclinación y el atributo del propio entrenamiento.  
   **Reproducción.** Con nivel 9 y 0 EXP, concede `expToNext(9) + expToNext(10)`. La cola contiene nivel 10, cambio de clase y nivel 11 con habilidades ya tiradas del conjunto genérico y de afinidad. Para el segundo caso, alcanza el umbral de inclinación con el entrenamiento que también sube a 10.  
   **Corrección.** Completar los efectos de la acción antes de evaluar requisitos y resolver las subidas en secuencia, conservando el EXP pendiente hasta elegir clase o habilidad.


9. **Entrenamientos distintos comparten ID y aplican la primera variante registrada.** [src/core/game.ts:733](src/core/game.ts#L733), [src/core/game.ts:850](src/core/game.ts#L850), [src/core/game.ts:1636](src/core/game.ts#L1636)  
   **Qué pasa.** Sigilo, primeros auxilios y cuidado de bestias están detrás de otra acción con el mismo atributo. El selector usa `find()` por atributo y la elección elimina del menú todas las opciones con ese ID. Se pierden caminos de clase, aunque el jugador vea sus nombres.  
   **Reproducción.** Una creación de prueba con semilla de motor 18, Fuego y respuestas vacías ofrece «Primeros auxilios» y «Entrenar resistencia», ambas con `train_vit`. Pulsar cualquiera ejecuta resistencia. En otra semilla, «Practicar sigilo» muestra el texto y concede la inclinación de entrenar agilidad.  
   **Corrección.** Dar a cada entrenamiento un ID propio y llevarlo en la opción del día. Mantener el atributo como dato del entrenamiento.

10. **El cierre de ronda borra controles antes de tiempo y puede contar dos veces una baja.** [src/data/enemies.ts:34](src/data/enemies.ts#L34), [src/core/combat.ts:305](src/core/combat.ts#L305), [src/core/combat.ts:869](src/core/combat.ts#L869), [src/core/combat.ts:885](src/core/combat.ts#L885)  
    **Qué pasa.** Se aplican después de la acción del jugador y se descuentan en el cierre de esa misma ronda. Afecta, entre otros, a Embestida, Aplastar y Aliento helado, así como a la Garra de sombra del jefe final. Además, el recorrido de estados periódicos sigue sobre la lista original aunque uno mate al enemigo y vacíe sus estados. El siguiente vuelve a disparar el efecto de muerte.  
    **Reproducción.** Fuerza que Embestida acierte y aplique su estado. Confirmé que el personaje empieza su turno siguiente sin aturdimiento. Como Pastor de Almas, termina una ronda con un enemigo de 1 PV que tenga sangrado y veneno simultáneos y otro enemigo vivo. La baja curó dos veces al personaje en la prueba (24 PV en vez de 12).  
    **Corrección.** Contar el control según los turnos de acción del afectado. Especificar por separado cuándo hacen daño los estados periódicos, parar sus efectos cuando el objetivo muere y ejecutar una sola vez la transición de vivo a muerto.

11. **Faltan los guardianes de los pisos 25 y 75 y los servicios de santuario.** [DISENO.md:212](DISENO.md#L212), [src/core/game.ts:1501](src/core/game.ts#L1501), [src/core/game.ts:1543](src/core/game.ts#L1543), [src/ui/screens/dungeon.ts:64](src/ui/screens/dungeon.ts#L64)  
    **Qué pasa.** Solo se genera un camino de jefe en múltiplos de 10. Los guardianes de 25 y 75 tienen ID y definición, pero esa selección es inalcanzable en sus pisos. 50 y 100 sí se eligen. En los descansos hay curación y retirada. Los mercaderes solo aparecen en eventos de otros pisos y el herrero carece de acceso desde la Torre.  
    **Reproducción.** Inspecciona las opciones al superar 24, 49, 74 y 99. La prueba devuelve opciones ordinarias en 25 y 75, y jefe en 50 y 100. En el santuario del piso 10 solo aparecen los caminos siguientes y la retirada.  
    **Corrección.** Compartir un calendario de pisos especiales entre motor y UI, con descanso según lo acordado, e incluir los dos servicios en los santuarios.

12. **Faltan las consecuencias de facción y la selección se inclina también por la run actual.** [DISENO.md:123](DISENO.md#L123), [src/core/game.ts:507](src/core/game.ts#L507), [src/core/game.ts:791](src/core/game.ts#L791), [src/data/events.ts:479](src/data/events.ts#L479)  
    **Qué pasa.** Monarca/Fragmento sí depende de la afinidad. La facción usa la alineación acumulada más la mitad de la alineación actual, incluidas las respuestas del test en el despertar inicial. El mazo carece de cazadores de la facción rival y de ponderaciones de cameos por facción. La reacción de Woo Jin-Chul depende de la alineación actual.  
    **Reproducción.** Con el mismo meta, compara `factionRoll()` con dos alineaciones de run distintas. Revisa los eventos disponibles de la misma run alternando su facción. Actualmente ninguno filtra por ese campo.  
    **Corrección.** Usar la alineación de victorias como base pactada o aprobar la contribución actual. Incorporar encuentros rivales y condiciones de facción allí donde deban cambiar la oferta o el diálogo.

13. **Parte del legado y de los desbloqueos permanentes está sin implementar.** [DISENO.md:223](DISENO.md#L223), [DISENO.md:240](DISENO.md#L240), [src/core/meta.ts:47](src/core/meta.ts#L47), [src/core/game.ts:431](src/core/game.ts#L431), [src/ui/screens/creation.ts:32](src/ui/screens/creation.ts#L32)  
    **Qué pasa.** El piso 60 aumenta el límite de 3 a 4, pero si hay tres clases elegibles o menos aparece exactamente lo mismo. La reliquia y la segunda afinidad se pueden omitir en creación sin aviso. El piso 100 carece del título permanente. Los 16 retratos y las 28 preguntas están disponibles desde el principio. El peso de rareza y la tirada de rango usan multiplicadores propios en lugar de una magnitud explicada al jugador.  
    **Reproducción.** Compara los pisos 59 y 60 al subir a nivel 10 con solo dos clases elegibles. Inicia con legado 90 y avanza sin elegir reliquia ni segunda afinidad. Consulta la creación y el historial antes y después del piso 100.  
    **Corrección.** Definir qué clase extra se ofrece cuando el conjunto elegible es pequeño y explicitar si los beneficios de creación son opcionales. Registrar los títulos y desbloqueos pactados e indicar qué modifica cada bonificación.

14. **El bucle de ciudad se aparta de las opciones y costes pactados.** [DISENO.md:131](DISENO.md#L131), [src/core/game.ts:724](src/core/game.ts#L724), [src/core/game.ts:876](src/core/game.ts#L876), [src/ui/screens/hub.ts:60](src/ui/screens/hub.ts#L60), [src/ui/screens/shops.ts:18](src/ui/screens/shops.ts#L18)  
    **Qué pasa.** Siempre se ofrecen casa y dos entrenamientos, además de portales, eventos y gremio. En los datos actuales falta la categoría de viajes de dos días o más y el castigo no consume días extra. La lesión grave es la vía de dos días. Tienda y herrero se pueden cerrar y volver a abrir el mismo día, incluso con «visitado». «Luna roja» anuncia un día en su descripción, pero su tarjeta muestra 0, y entrar sí consume un día.  
    **Reproducción.** Haz una compra o mejora, cierra y vuelve a entrar sin avanzar el día. Revisa la tarjeta de Luna roja y compara retirarte con entrar. En la prueba de portal largo el día se mantuvo fijo dentro y avanzó exactamente uno al salir.  
    **Corrección.** Decidir si el menú amplio sustituye al mazo de 2–3 acciones y qué permite cada visita. Aplicar esa regla en el motor y mostrar el coste condicionado del evento y los viajes previstos.

15. **La zona de castigo puede matar y el gremio carece de encargos con plazo.** [DISENO.md:143](DISENO.md#L143), [DECISIONES.md:27](DECISIONES.md#L27), [src/core/game.ts:944](src/core/game.ts#L944), [src/core/combat.ts:988](src/core/combat.ts#L988), [src/data/events.ts:134](src/data/events.ts#L134)  
    **Qué pasa.** El texto anuncia zona de castigo aunque la tirada termine en una reducción temporal de atributo. Si hay combate y pierdes, la run termina, en contra de lo documentado en `DECISIONES.md`. El encargo de gremio inicia un combate inmediato y deja una bandera si huyes.  
    **Reproducción.** Deja vencer una misión, prueba ambas ramas y pierde en la de combate. Confirmé `phase: 'ended'` y resultado de derrota. Después visita el gremio y acepta el encargo para ver que carece de un plazo consultable.  
    **Corrección.** Separar los mensajes de las dos ramas y decidir si la zona es letal. Dar a los encargos estado, plazo y resolución propios si se conserva ese requisito.

16. **La actualización automática devuelve al menú durante la partida.** [vite.config.ts:17](vite.config.ts#L17), [src/pwa.ts:6](src/pwa.ts#L6), [src/ui/app.ts:29](src/ui/app.ts#L29), [src/ui/screens/creation.ts:30](src/ui/screens/creation.ts#L30)  
    **Qué pasa.** Workbox activa y recarga cuando detecta una nueva versión. La partida guardada se conserva, pero la vista vuelve al título y se pierde el borrador en memoria de creación o la selección actual.  
    **Reproducción.** En el build local servido bajo `/despertar/`, abre el inventario, sirve una revisión distinta de `sw.js` y solicita `registration.update()`. Confirmé recarga al título con el guardado persistido idéntico.  
    **Corrección.** Ofrecer la actualización y aplicarla desde el menú o después de guardar y cerrar la escena. Conservar el borrador si se permite actualizar desde creación. [Guía de actualización de Vite PWA](https://vite-pwa-org.netlify.app/guide/auto-update)

17. **El desbloqueo de audio solo recibe un intento al empezar el toque.** [src/ui/app.ts:33](src/ui/app.ts#L33), [src/ui/audio.ts:11](src/ui/audio.ts#L11)  
    **Qué pasa.** Se consume el único listener en `pointerdown`. Para entrada táctil la activación del usuario corresponde al final del toque. Si el primer intento deja Web Audio suspendido, la aplicación no vuelve a pedir `resume()` tras otros gestos ni al regresar de una interrupción. En Chromium el audio sí quedó en estado `running` después del primer toque.  
    **Reproducción.** En Safari iPhone, abre en frío, toca para saltar el texto y luego «Nueva partida». Comprueba `AudioContext.state`; repite tras bloquear y desbloquear. Es un riesgo de compatibilidad por código, pendiente de verificar en el dispositivo.  
    **Corrección.** Intentar desbloquear desde `pointerup` táctil o el `click` del botón, y permitir reintentos de `resume()` en gestos posteriores mientras el contexto siga suspendido. [MDN, activación del usuario](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/User_activation)

18. **Algunos controles quedan pequeños y el HUD se pega dentro del área superior reservada.** [index.html:5](index.html#L5), [src/style.css:444](src/style.css#L444), [src/style.css:482](src/style.css#L482), [src/style.css:811](src/style.css#L811), [src/ui/screens/combat.ts:114](src/ui/screens/combat.ts#L114)  
    **Qué pasa.** Los botones principales tienen 52 px de alto como mínimo. Los botones pequeños de tienda midieron 35,4 px y las pestañas de combate carecen del mismo mínimo. El HUD usa el valor negativo del margen superior al quedarse fijo. En combate, los botones quedan después de enemigos, registro y aliados, lo que desplaza los controles bajo el pliegue con grupos largos. Además, el viewport pide limitar el zoom.  
    **Reproducción.** Abre una tienda y un combate con tres enemigos a 320 × 568. Desplaza la ciudad con el HUD fijo en un iPhone con recorte superior y comprueba su primera fila. El recorte físico queda pendiente.  
    **Corrección.** Dar a los controles frecuentes un área táctil de al menos 44 × 44, anclar el HUD por debajo de `--safe-top` y conservar Defender, Huir y las pestañas al alcance al desplazarse. Permitir zoom. [WebKit, áreas seguras de iPhone](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)


19. **La progresión de habilidades y el cambio de clase cubren solo parte del diseño.** [DISENO.md:70](DISENO.md#L70), [src/core/game.ts:376](src/core/game.ts#L376), [src/core/game.ts:431](src/core/game.ts#L431), [src/data/skills.ts:91](src/data/skills.ts#L91), [src/data/affinities.ts:46](src/data/affinities.ts#L46)  
    **Qué pasa.** Cada clase base tiene 8 habilidades de su conjunto propio frente a las ~15 previstas. Cada despertar da 2 exclusivas frente a 3–4. El motor puede ofrecer menos de 3 habilidades al subir y da la clase más cercana sin penalización si ninguna cumple. El Códice sí tiene 37 sinergias, con efectos por golpe, lanzamiento e inicio. Faltan condiciones que combinen dos clases base como tales.  
    **Reproducción.** Cuenta `skillsInPool()` por clase y las listas `AWAKENINGS[].skills`. Al subir de nivel con el conjunto de candidatos casi agotado, aparecen menos de tres ofertas. Fuerza inclinaciones inferiores a 5 y comprueba que la clase de reserva concede la curación y beneficios normales.  
    **Corrección.** Completar los conjuntos y definir una alternativa válida si el jugador agota candidatos. Aplicar o retirar explícitamente del diseño la penalización de la clase de reserva. Incorporar sinergias cruzadas por habilidades o linajes de clase que puedan coexistir.

20. **La fusión es rara en la muestra, pero la fórmula supera el intervalo de diseño.** [DISENO.md:75](DISENO.md#L75), [src/core/game.ts:438](src/core/game.ts#L438)  
    **Qué pasa.** PER, número de clases y resonancia se suman sin tope y Avatar tiene una tirada adicional. El legado suma otro punto porcentual.  
    **Reproducción.** Con seis clases elegibles, PER 35, resonancia 30 y sin legado, la rama normal tiene 6,05 % antes de considerar Avatar. Una prueba de 10.000 ofertas en ese estado dio 6,52 % de fusiones totales. En las 160 runs reales del bot se ofrecieron 4 en 112 casos con al menos dos clases elegibles.  
    **Corrección.** Fijar si 1–3 % es un tope o el intervalo típico. Si es un tope, usar un presupuesto total y repartirlo entre híbrida y Avatar. Etiquetar Avatar como fusión de tres caminos en la escena si esa es su regla.

21. **El mercader revela sus propios engaños y puede cambiar de disponibilidad durante el día.** [src/ui/screens/hub.ts:61](src/ui/screens/hub.ts#L61), [src/ui/screens/shops.ts:28](src/ui/screens/shops.ts#L28), [src/ui/screens/shops.ts:79](src/ui/screens/shops.ts#L79), [src/core/game.ts:1419](src/core/game.ts#L1419)  
    **Qué pasa.** La ficha visible usa rareza y atributos reales del equipo aunque el pie muestre la categoría que afirma el mercader. La presencia usa la semilla mutable que guarda cada acción. El aviso por PER depende del índice, que cambia al comprar otra oferta. Abrir la tienda o el mercader también consume RNG y genera stock al dibujar, antes de guardar.  
    **Reproducción.** Compara los dos textos de una oferta falsa de equipo con PER baja. Haz una acción de 0 días que consuma azar y vuelve al menú de ciudad. Para el stock, abre la tienda, recarga sin comprar y compara la siguiente tirada de evento con la de una sesión que abrió la tienda y siguió jugando.  
    **Corrección.** Generar y guardar presencia y ofertas en una acción del motor, mantener un ID estable por oferta y mostrar solo lo que el jugador puede conocer antes de pagar.

### Menores

22. **El tónico caduca aunque siga pendiente el próximo entrenamiento.** [src/core/game.ts:646](src/core/game.ts#L646), [src/core/game.ts:689](src/core/game.ts#L689), [src/core/game.ts:850](src/core/game.ts#L850)  
    **Reproducción y efecto.** Usa un tónico, pasa un día en casa y luego entrena. Confirmé que el efecto ya se eliminó en el paso de día.  
    **Corrección.** Representar el tónico como carga que consume el entrenamiento, con texto explícito si se prefiere que expire a medianoche.

23. **La mochila llena o el contexto incorrecto permiten compras y usos sin el efecto esperado.** [src/core/game.ts:568](src/core/game.ts#L568), [src/core/game.ts:1427](src/core/game.ts#L1427), [src/data/events.ts:813](src/data/events.ts#L813), [src/core/combat.ts:531](src/core/combat.ts#L531)  
    **Reproducción y efecto.** Con todos los huecos ocupados y sin una pila de éteres, compra un éter al mercader de mazmorra. Se cobra y el inventario lo revende; el evento anuncia la compra igualmente. Contra un jefe, usa una bomba de humo disponible en Objetos. Se gasta junto con la acción sin poder huir.  
    **Corrección.** Reutilizar la comprobación de capacidad de la tienda antes de cobrar y la regla de huida antes de gastar. Deshabilitar esas opciones con el motivo visible.

24. **Varias descripciones de combate prometen efectos distintos a los aplicados.** [src/data/synergies.ts:203](src/data/synergies.ts#L203), [src/data/synergies.ts:257](src/data/synergies.ts#L257), [src/data/classes.ts:74](src/data/classes.ts#L74), [src/core/combat.ts:289](src/core/combat.ts#L289), [src/core/combat.ts:688](src/core/combat.ts#L688)  
    **Reproducción y efecto.** Con un enemigo aturdido, Golpe de gracia comprueba la etiqueta `critico`, de modo que puede activarse sin un crítico real y omitir críticos de habilidades sin esa etiqueta. Encadena escudo con contraataque. Escudo de espinas concede Fortalecido, aunque el Códice promete devolver entero el siguiente golpe. El Paladín cura un 3 % base al recibir daño, frente al 5 % anunciado. Corona solar aplica escudo al grupo y su descripción promete además quemar al atacante. Al recibir un golpe, ese escudo carece de un efecto de quemadura propio. [Corona solar](src/data/skills.ts#L184)  
    **Corrección.** Pasar el resultado del golpe al evaluador de sinergias y probar efectos contra textos. Usar una única fuente para los porcentajes que se muestran.

25. **El intervalo de salas normales y el umbral inicial del herrero difieren del diseño.** [DISENO.md:156](DISENO.md#L156), [DISENO.md:178](DISENO.md#L178), [src/core/game.ts:965](src/core/game.ts#L965), [src/core/game.ts:1258](src/core/game.ts#L1258)  
    **Reproducción y efecto.** Un portal normal puede generar 4 salas y nunca 7–8. El herrero ordinario puede fallar de +2 a +3 (95 %) y de +3 a +4 (90 %), aunque el diseño sitúa el primer fallo en +5.  
    **Corrección.** Alinear las tablas con las reglas pactadas o acordar los rangos y probabilidades actuales antes de cambiar la dificultad.

26. **Abandonar una partida activa conserva la racha.** [src/ui/screens/title.ts:18](src/ui/screens/title.ts#L18), [src/ui/app.ts:93](src/ui/app.ts#L93), [src/core/game.ts:1452](src/core/game.ts#L1452)  
    **Reproducción y efecto.** Desde una partida activa con racha positiva, vuelve al menú y confirma «Nueva partida». Se elimina la run y la racha sigue intacta. También se puede abandonar una ascensión ya ganada sin convertir los pisos superados en legado.  
    **Corrección.** Definir el abandono antes del Gran Portal y el abandono en la Torre como cierres distintos. Si el primero cuenta como derrota, aplicar las mismas reglas de racha y de historial, con el efecto visible en la confirmación.

27. **La validación de datos deja fallos silenciosos y lógica duplicada.** [src/core/game.ts:1184](src/core/game.ts#L1184), [src/core/game.ts:1609](src/core/game.ts#L1609), [src/core/combat.ts:50](src/core/combat.ts#L50), [src/core/autoplay.ts:60](src/core/autoplay.ts#L60), [scripts/balance.test.ts:2](scripts/balance.test.ts#L2)  
    **Reproducción y efecto.** Busca usos de `randomCharacter`, `levelForRank` y `save.has`: solo aparecen sus definiciones. `game.ts` repite las rarezas de `data/items.ts`. Un ID de evento desconocido se ignora al encolar y un enemigo desconocido se convierte en uno aleatorio. El bot fuerza `any` sobre una importación estática y puede saltarse una escena sin elecciones habilitadas; la interfaz se queda en ella. El informe de balance también usa `any` y no falla al detectar bloqueos.  
    **Corrección.** Usar índices de datos e IDs verificables, retirar exportaciones sin consumidores y reutilizar `RARITY_INFO`. Tipar el bot y el informe con `EventDef` y `SimResult`. Comprobar el catálogo al cargar y considerar un fallo de simulación cualquier escena sin salida válida.

28. **Hay textos cortados, discordancias y cifras engañosas en mensajes.** [src/data/events.ts:335](src/data/events.ts#L335), [src/data/events.ts:609](src/data/events.ts#L609), [src/core/game.ts:314](src/core/game.ts#L314), [src/core/loot.ts:69](src/core/loot.ts#L69), [src/ui/screens/scene.ts:191](src/ui/screens/scene.ts#L191)  
    **Reproducción y efecto.** Las tarjetas del anciano y de Jin-Woo empiezan por «¿?.». El generador puede combinar sustantivo femenino con «gastado», «reforzado» o «(maldito)». Con 1 PV, una trampa anuncia todo el daño teórico aunque deja la vida en 1. Un mega despertar en rango S anuncia una subida que el motor omite.  
    **Corrección.** Sustituir signos provisionales por descripciones y dar concordancia a los afijos. Mostrar el daño real y el cambio de rango solo si se aplica. Unificar «stats», «atributos» y la terminología del equipo.

29. **La protección de los retratos oficiales quedaría pendiente antes de publicarlos.** [DISENO.md:25](DISENO.md#L25), [public/assets/personajes/LEEME.md:1](public/assets/personajes/LEEME.md#L1), [.github/workflows/deploy.yml:28](.github/workflows/deploy.yml#L28), [vite.config.ts:37](vite.config.ts#L37)  
    **Reproducción y efecto.** El flujo de Pages publica `dist` en la URL pública. Si se incorporara al build un retrato del usuario, quedaría bajo esa misma URL. En la revisión el directorio versionado solo contiene las instrucciones y el juego usa iniciales.  
    **Corrección.** Si se van a usar ilustraciones oficiales, mantenerlas en un destino protegido o montar la variante con retratos en un despliegue privado que cumpla el requisito acordado. Mantener el marcador en la versión pública.


## Cumplimiento del diseño

| Regla acordada | Resultado |
| --- | --- |
| Empezar sin clase y elegirla al llegar a nivel 10 | Cumple el disparador. Se crea a nivel 1 con `classId: null` y la escena normal se encola al alcanzar 10. En la prueba seguía sin clase el día 12 a nivel 1. Los problemas de orden y de elegibilidad están en los hallazgos 8, 9 y 19. [Creación](src/core/game.ts#L174) · [Subida de nivel](src/core/game.ts#L354) |
| Fusiones muy raras | Hay ocho híbridas de dos clases y una legendaria. Se ofrecieron cuatro fusiones en las 160 runs. El intervalo depende de la configuración del personaje (hallazgo 20). [Fusiones](src/data/classes.ts#L161) |
| Clases ocultas mediante cadenas | Cumple. Nigromante requiere Altar de huesos → Umbral desde nivel 12 → aceptación. Monarca de las Sombras requiere templo en la mazmorra doble → desafío desde nivel 18 y tres misiones diarias cumplidas → aceptación. Igris aparece en esa resolución. Beru existe como sombra extraíble del jefe hormiga. [Cadenas](src/data/events.ts#L822) · [Sombras](src/data/enemies.ts#L128) |
| Elegir afinidad inicial y despertar otras | Cumple. La creación ofrece las ocho afinidades. Durante la run las conceden, entre otras vías, la runa, el portal elemental, la meditación y los eventos. [Selección](src/ui/screens/creation.ts#L77) · [Afinidades nuevas](src/core/game.ts#L465) |
| Monarca/Fragmento ligado a afinidad, victorias, racha y resonancia | Cumple el núcleo. Victoria suma a la afinidad principal y a la racha. Derrota pone la racha a cero. La tirada al dominar se hace una vez por cada afinidad con 60 de dominio y combina su tabla de victorias, racha y resonancia. El mega despertar comprueba resonancia desde 120, da poder sobre la afinidad principal y asciende un rango salvo en S. La tirada inicial ocurre al terminar el test, dentro de creación. Los desajustes de legado, pasivas, facción y contenido están en los hallazgos 6, 7, 12 y 19. [Dominio y mega despertar](src/core/game.ts#L479) · [Tabla](src/core/meta.ts#L34) · [Victoria y derrota](src/core/game.ts#L1452) |
| Tiempo variable, mazmorras largas con día congelado y Gran Portal el día 30 | Cumple la mecánica central. El coste de portal se aplaza hasta consumir la cola, cerrar el combate y regresar a la fase de día. Verifiqué la ruta de un portal largo. El Gran Portal sustituye las demás acciones de día 30 y los servicios siguen disponibles para prepararse. Véanse los hallazgos 4, 5, 14 y 25. [Tiempo pendiente](src/core/game.ts#L130) · [Día 30](src/core/game.ts#L724) |
| Torre tras 10 runs terminadas y legado para la siguiente | Cumple la regla central. Cuenta victorias y derrotas, ofrece la Torre en la décima si esa run se gana, continúa sin días y permite pisos posteriores al 100. El legado se copia a una run y se consume del meta para las siguientes. Véanse los hallazgos 2, 7, 11 y 13. [Desbloqueo](src/core/game.ts#L1478) · [Legado](src/core/game.ts#L219) · [Cierre de Torre](src/core/game.ts#L1590) |
| Personajes de la serie en eventos | Cumple la presencia aleatoria. Hay 12 personajes en el catálogo, todos referenciados por eventos, con rareza y restricciones de día o rango según personaje. Algunas escenas adaptan los ejemplos del diseño, como Cha en ciudad desde C y Thomas desde B. Falta el componente de facción y la protección es relevante si se añaden ilustraciones (hallazgos 12 y 29). [Personajes](src/data/characters.ts#L11) · [Eventos](src/data/events.ts#L479) |
| Combate, inventario, compañeros, castigo y reevaluación | Hay cuatro acciones de combate, intención enemiga, estados, equipo con dos accesorios, consumibles por tipos, herrero, IA de compañeros, lealtad, traición y exámenes de rango. Go Gun-Hee también ofrece un examen directo. Las excepciones de combate, gestión del gremio, castigo y herrero están en los hallazgos. [Combate](src/core/combat.ts#L476) · [Equipo](src/core/game.ts#L615) · [Gremio y examen directo](src/data/events.ts#L102) |

## Bugs, datos y guardado

- `npm test` pasó los 5 tests, incluidas 60 runs con 0 bloqueos. `npx tsc --noEmit` y `BASE_PATH=/despertar/ npm run build` terminaron correctamente. El build generó 19 entradas de precaché y el service worker.
- Las pruebas dirigidas del motor se ejecutaron fuera del repositorio con semillas fijas y estados controlados. La recarga por serialización en medio de un combate conservó el estado, el RNG y el resultado de la siguiente acción. La prueba de navegador verificó la misma run al recargar sin conexión. Las excepciones confirmadas fueron la sobrescritura entre pestañas, la escritura parcial y las transiciones descritas en los hallazgos.
- Cotejé los IDs estáticos de eventos y de sus combates, retratos, intenciones enemigas, concesiones de habilidades y referencias de invocación. En ese conjunto todos resuelven. Los valores actuales de `special` tienen rama en el motor. Los guardianes de los pisos 25 y 75 son un problema de selección, con IDs válidos. La inspección de las 37 sinergias detectó descripciones o condiciones incorrectas, ejemplificadas en el hallazgo 24. No se cubrieron exhaustivamente todas las combinaciones y secuencias posibles de combate.

## UI y PWA en iPhone

- **Publicación y rutas.** La página, el manifiesto y `sw.js` devolvieron HTTP 200 en GitHub Pages. El manifiesto de producción tiene `start_url` y `scope` en `/despertar/`, con iconos instalables y modo `standalone`. El worker controló la URL publicada. Los retratos construyen su ruta a partir de `BASE_URL` y tienen marcador. El build usa también `BASE_PATH` en el workflow. [Sitio publicado](https://asanchezm24.github.io/despertar/) · [Workflow](.github/workflows/deploy.yml#L28)
- **Sin conexión y actualización.** En Chromium con perfil aislado abrí la publicación, creé una partida, corté la red y recargué. La navegación se sirvió desde el worker y «Continuar» reabrió la partida guardada. En un build local con el mismo prefijo probé la sustitución del worker (hallazgo 16). Los retratos añadidos como WebP o JPG se cachean cuando se solicitan por primera vez con conexión. Las fuentes WOFF2 están en la precaché.
- **Tamaño y desplazamiento.** Probé creación, ciudad, tienda e inventario con emulación táctil de iPhone SE a 320 × 568. No hubo desbordamiento horizontal en creación y ciudad. El inventario desplazó el último objeto por encima de la barra fija en la prueba. Quedan los problemas de alcance y tamaño del hallazgo 18.
- **Instalación, sonido y háptica.** En la emulación se mostró la indicación de instalación, el contexto de audio no existió antes del primer toque y quedó activo después. La instalación real desde Safari, los recortes físicos, la suspensión de iOS, VoiceOver y la háptica quedan sin verificar en un iPhone físico. Apple indica la opción «Abrir como app web» durante la instalación. [Guía de Apple](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26)

## Equilibrio

Ejecuté `N=160 npm run balance` con semillas 5000–5159 y el meta compartido desde cero. Para ubicar causas y separar los tipos de despertar repetí las mismas semillas instrumentando el motor fuera del repo. Como comparación, ejecuté el mismo comando en una copia temporal de `ea1031f`, el commit anterior al ajuste de dificultad.

| Indicador | Resultado |
| --- | --- |
| Victorias actuales | **61/160 (38,1 %)** · 0 bloqueos |
| Victorias antes del ajuste | **78/160 (48,8 %)** · 17 más con la misma muestra, una bajada de 10,6 puntos porcentuales |
| Llegada al día 30 | 125/160 (78,1 %) |
| Combate del jefe final | 120 comienzan, 61 ganan (50,8 %) y 59 pierden. Otras 5 runs acaban el día 30 antes de empezar ese combate |
| Muertes antes del día 30 | 35. Seis son el día 1, todas en portales normales o dobles |
| Cambio de clase y fusión | 146 escenas, entre los días 6 y 24. Cuatro fusiones ofrecidas de 112 casos con al menos dos clases elegibles (3,6 %), o 2,5 % de las runs. Cero Avatar. Tres Nigromantes y cero Monarcas de las Sombras como clase final |
| Despertar de afinidad | 56/160 (35,0 %). Siete iniciales, 19 por dominio, 30 mega |
| Torre | 57 ascensos. Piso mínimo 19, mediana 48 y récord 86. Dos pisos 80 o superiores, ninguno en 100 |
| Ritmo de simulación | 846 pasos medios con las ascensiones incluidas. El número agrega escenas, acciones y turnos del bot y no mide minutos de juego humano |

- **Curva y jefe.** El 38,1 % confirma la cifra actual. Frente al commit previo, la caída es de unos 11 puntos en esta secuencia con meta compartido. El jefe por sí solo concentra 59 de las 99 derrotas y sus dos enemigos, nivel mínimo 30 y daño en área forman el salto principal. Hay margen para presentar mejor la preparación del día 30. Repetiría la medición después de arreglar la duración de estados y los fallos de progresión antes de ajustar otra vez cifras de daño. [Generación del jefe](src/core/game.ts#L1045) · [Habilidades del jefe](src/data/enemies.ts#L98)
- **Rareza.** La fusión sigue siendo infrecuente en esta muestra. El 35 % de despertares encaja con «uno cada tres runs», pero el mega fue más de la mitad de los despertares (30/56) y el 18,8 % de todas las runs. El 4–10 % es por comprobación repetible, no por run, y la cifra incluye despertares en la ascensión. Si «mega raro» describe su frecuencia acumulada, ajustaría sus oportunidades por run después de separar ambas fases en las métricas. [Tirada mega](src/core/game.ts#L499)
- **Torre.** Los pisos medios se alcanzan con frecuencia en el bot y los tramos 90–100 quedan sin observar. El bot siempre entra cuando recibe la oferta y en la práctica no se retira: solo considera hacerlo en el santuario con menos del 30 % de vida inmediatamente después de que el santuario lo cure al máximo. Por eso los datos miden ascensos hasta morir. Corrigiendo los guardianes y simulando retiradas voluntarias se podrá valorar si el tramo final y el legado incentivan seguir subiendo. [Política del bot](src/core/autoplay.ts#L149) · [Santuario](src/core/game.ts#L1578)
- **Alcance de la muestra.** Las victorias, compras, equipo, rutas y despertares dependen de la política del bot. Elige la primera habilidad o clase ofrecida salvo fusión, compra una poción cuando se cumple su umbral y acumula el metaprogreso entre runs. Las 160 runs de una secuencia no equivalen a 160 perfiles nuevos ni a 160 personas.

## Calidad del código y los textos

El compilador tiene `strict`, `noUnusedLocals` y `noUnusedParameters` en `src`. Las verificaciones mejorables están en el hallazgo 27. `Game` concentra reglas y persistencia, y varias pantallas mutan componentes del estado directamente. Los fallos de transición, elección de entrenamiento y merma del guardado justifican mover esas invariantes al motor antes de reorganizar módulos de forma general. Los ejemplos de localización y de discrepancias entre textos y efectos están en los hallazgos 24 y 28. [Controlador](src/ui/app.ts#L50) · [Configuración de TypeScript](tsconfig.json#L1)

## Recomendaciones extra

1. **Introducir el peligro del primer portal.** Mostrar diferencia de rango, riesgo de bloqueo y una salida de bajo coste en los días iniciales. Medir si disminuyen las muertes del día 1 sin reducir la dificultad del jefe final.
2. **Dar al día 30 una preparación propia.** Una pantalla breve con vida, maná, pociones, nivel y consejos deducibles de encuentros anteriores permite al jugador decidir cómo gastar sus últimos recursos.
3. **Dar pistas progresivas para las clases ocultas.** Mostrar en el Códice la pista ya descubierta y el siguiente requisito conocido, sin revelar el desenlace.
4. **Hacer valer el compromiso con una afinidad.** Añadir un reto de dominio reconocible y una decisión con consecuencias al despertar Monarca o Fragmento.
5. **Convertir los santuarios en decisiones de riesgo.** Mostrar el siguiente tramo de legado, permitir reponer recursos y hacer visible el coste de seguir. Dar a los guardianes de hito patrones propios y una recompensa identificable.
6. **Guiar el descubrimiento de sinergias.** Incorporar uno o dos portales tempranos que enseñen relaciones como mojado y rayo a través de la intención enemiga, el registro y las pistas del Códice.
7. **Medir una run humana en móvil.** Probar varias partidas nuevas y una ascensión con pantalla pequeña. Registrar duración hasta el Gran Portal, turnos por jefe, veces que hay que desplazar para actuar y puntos donde se abandona. El objetivo acordado de 20–30 minutos queda pendiente de esa prueba.

## Dudas para el usuario

1. **Dificultad.** ¿Se toma el 38 % del bot como referencia provisional o se prefiere confirmar el ajuste jugando en iPhone? La comparación exacta con el commit previo pasa de 48,8 % a 38,1 %. [DECISIONES.md:34](DECISIONES.md#L34)
2. **Despertar.** ¿La tirada inicial debe ser imposible sin victorias, racha o legado? ¿El mega debería ser raro por run o vale con que lo sea cada tirada? ¿La facción incluye las decisiones de la run en curso o solo el historial de victorias? [DECISIONES.md:21](DECISIONES.md#L21) · [DISENO.md:109](DISENO.md#L109)
3. **Clases.** ¿El 1–3 % es un intervalo orientativo o un límite para las ofertas de fusión? ¿Avatar entra en ese porcentaje? ¿Se conserva la penalización si no se cumple ningún requisito y la meta de ~15 habilidades por clase? [DECISIONES.md:19](DECISIONES.md#L19) · [DISENO.md:70](DISENO.md#L70)
4. **Ciudad y gremio.** ¿Se conserva la oferta amplia actual o se recuperan 2–3 acciones del mazo? ¿Tienda y herrero permiten varias operaciones en una sola visita? ¿Se añaden viajes y encargos con plazo? [DECISIONES.md:26](DECISIONES.md#L26) · [DISENO.md:131](DISENO.md#L131)
5. **Castigo y abandono.** ¿El castigo de misión fallida puede matar o aplica la regla no letal descrita? ¿Reiniciar voluntariamente corta la racha y cuenta para las 10 runs? [DECISIONES.md:27](DECISIONES.md#L27) · [DISENO.md:208](DISENO.md#L208)
6. **Torre y herrero.** ¿Los guardianes de 25 y 75 dan descanso adicional? ¿Se mantienen mercader y herrero en los descansos, el título de piso 100 y la mejora sin fallo antes de +5? [DECISIONES.md:30](DECISIONES.md#L30) · [DISENO.md:212](DISENO.md#L212)
7. **Retratos y actualización.** Si se incorporan ilustraciones del usuario, ¿se mantiene Pages con marcadores en público y un despliegue protegido para los retratos oficiales? ¿Se prefiere actualizar al volver al menú o mediante aviso? [DECISIONES.md:11](DECISIONES.md#L11) · [DISENO.md:25](DISENO.md#L25)

