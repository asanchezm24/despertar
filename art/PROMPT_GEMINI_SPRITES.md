# Sprites de combate con Gemini

Gemini dibuja y `npm run sprites` lo convierte. El script detecta el tamaño del píxel, limpia la paleta, quita el fondo blanco, separa los fotogramas, alinea los pies y genera las tiras animadas.

## Cómo trabajar

1. **Lámina:** pide a Gemini la lámina de cada personaje con el bloque de estilo, el de formato y la descripción de la tabla. Copia todo en inglés.
2. **Personajes difíciles:** si Gemini cambia al personaje entre poses, genera antes una sola imagen en guardia. Cuando te guste, pídele la lámina con esa imagen adjunta: «Use the attached character as the exact reference».
3. **Guardar:** guarda la imagen en `art/raw/combate/<id>.png`. Ejemplo: `art/raw/combate/goblin.png`. Esa carpeta no se sube al repo; hay copia en `D:\Backups\despertar\art-src`.
4. **Avisarme:** dime qué ID has subido. Lo doy de alta en `art/combate.json`, lo convierto, reviso el resultado en el escenario y despliego.

Si Gemini solo da una imagen suelta, también sirve: entra en el juego sin animación propia, con el movimiento de avance y temblor de ahora.

---

**Lo aprendido en la tanda 1 (15/12/2026):**
- Gemini (Nano Banana) devuelve un JPEG de 2720 × 1530 con píxeles de unos 3,4 px. En `art/combate.json` va `"pitch": 3.4` y `"gap": 2`.
- No siempre respeta la orientación pedida. Se mira la lámina y se pone `faces` según hacia dónde mire de verdad: el juego lo voltea.
- Si dos poses se tocan, el script corta por la columna más vacía. Los trozos sueltos del arma vecina se borran solos.

**Tanda 2 (15/12/2026):** hechos todos los enemigos, jefes, invocaciones y cazadores con lanza, arco y puños. Variantes por recoloreado en `art/combate.json` (`"recipe": {"hue", "sat", "minSat", "light"}` o `"shadow"`). Si un personaje tiene zonas blancas propias (yeti, alma), se pone `"holeMin": 100000` para que no se vuelvan transparentes.

## Bloque de estilo (siempre)

```
Polished 16-bit pixel art sprite for a dark fantasy mobile RPG inspired by Solo Leveling. Crisp hard-edged pixels, every art pixel is a clean square block of the same size (about 8×8 image pixels), no anti-aliasing, no blur, no gradients, no dithering noise. One-pixel dark outline tinted with the color of each material. Cel-shaded planes with 3–4 values per material and a few bright highlights on metal, eyes and rim edges. Serious, mature proportions (head about one sixth of the body height), dynamic but readable silhouette. Light from the upper left. Pure flat white background (#FFFFFF), no floor, no cast shadow, no scenery, no text, no labels, no frame, no visual effects.
```

## Bloque de formato de lámina (para animaciones)

```
Character sprite sheet on a pure white background, the same character repeated in 3 horizontal rows, all frames at exactly the same scale and pixel size, feet resting on the same baseline in each row, frames evenly spaced with wide white gaps between them (at least the width of a hand) and a wide white gap between rows. Nothing may touch or overlap between frames.
Row 1 — idle guard, 4 frames: subtle breathing, the supporting foot stays in place.
Row 2 — melee attack, 6 frames: anticipation (compact wind-up), start, impact (fully extended), follow-through, two recovery frames back to guard.
Row 3 — hit reaction, 3 frames: recoil with shoulders and head pushed back, then return to guard.
No slash trails, sparks or particles: only the character and its weapon.
```

Para los lanzadores (magos, chamanes, arqueros) cambia la fila 2 por: `Row 2 — casting/shooting attack, 6 frames: gather energy, raise, release, follow-through, two recovery frames`.

**Orientación:** aliados y cazadores, `facing right, three-quarter side view`. Enemigos, `facing left, three-quarter side view`.

**Tamaño:** dentro de la lámina, cada fotograma debe medir lo mismo:

| Tipo | Frase para el prompt |
|---|---|
| Criatura pequeña | `small creature, about 60 art pixels tall` |
| Humanoide | `human-sized, about 110 art pixels tall` |
| Jefe grande | `large boss, about 160 art pixels tall` |

---

## Tanda 1 (para validar el sistema)

| ID | Tipo | Descripción para el prompt |
|---|---|---|
| `cazador_espada` | humanoide, derecha | `Young male hunter, messy spiky black hair falling over the eyes, cold blue eyes, open navy-blue hooded jacket with pale-blue rim highlights over a black t-shirt, dark grey slim cargo trousers with a thigh strap, black boots. Holds a straight one-handed steel sword.` (el mismo cazador de la imagen de Codex) |
| `cazador_daga` | humanoide, derecha | Igual, `holds a short steel dagger in a reverse grip` |
| `cazador_baculo` | humanoide, derecha | Igual, `holds a long dark wooden staff topped with a glowing violet crystal`; la fila 2 es de lanzamiento |
| `goblin` | pequeño, izquierda | `Hunched green goblin, long forearms, big pointed ears cut against the silhouette, yellow eyes, ragged leather loincloth, swinging a crude spiked wooden club with weight.` |
| `lobo_colmillo` | pequeño (cuadrúpedo, más largo que alto), izquierda | `Steel-fanged lycan: lean grey wolf with a deep chest, long snout, almost horizontal back, bristled dark mane, oversized pale steel fangs, glowing yellow eyes, clear front and hind legs; attack row is a lunging bite.` |
| `elfo_hielo` | humanoide, izquierda | `Ice elf warrior: pale bluish skin, long white-blue hair, pointed ears, cold expressionless face, white fur-trimmed light armor in ice-blue and silver, holding a long thin ice-crystal spear.` |
| `jefe_caballero` | jefe, izquierda | `Blood-red knight commander: full crimson plate armor with layered pauldrons, closed angular helmet with a glowing pale slit and a red plume, tattered dark-red cape, huge longsword held in both hands; the attack wind-up raises the sword high before a crimson downward slash.` (el caballero de la imagen de Codex) |
| `jefe_hormiga` | jefe, izquierda | `Ant king: tall humanoid insect with black-violet chitin plates, narrow armored thorax, long arms ending in scythe-like claws, prominent mandibles, compound red eyes, folded translucent wings, antennae; insect-like hunched attack stance, clearly not a human in armor.` |
| `gran_portal` | jefe, izquierda | `Lord of the Great Gate: an original towering demon made of cracked obsidian stone with glowing violet fissures, a broken portal ring fused to its back, heavy asymmetric shoulders, long clawed arms dripping violet energy, horned crown of floating rock shards.` |

Sombras: **Igris** (`sombra_caballero_rojo`) y **Beru** (`sombra_hormiga`) salen solas del caballero y del rey hormiga, recoloreados en violeta oscuro. No hace falta pedirlas.

## Resto de enemigos (después de validar la tanda 1)

Hay que pedirlos todos, salvo estos, que salen recoloreando otro sprite:
- `lobo_infernal`, `bestia_colmillo` y `jefe_lobo`, del lobo.
- `sombra_*`, de su enemigo original.
- `hormiga_alada`, de la hormiga.

**Criaturas**

| ID | Descripción |
|---|---|
| `arana` | araña gigante de cueva |
| `jefe_arana` | reina araña con abdomen marcado |
| `slime` | limo ácido verde |
| `rata_gigante` | rata gigante |
| `hormiga` | hormiga soldado |
| `insecto_plaga` | insecto de la plaga |
| `salamandra` | salamandra de lava |
| `grifo` | grifo joven |
| `wyvern` | guiverno |
| `ave_trueno` | ave del trueno |

**Humanoides**

| ID | Descripción |
|---|---|
| `esqueleto` | soldado esqueleto con escudo |
| `orco` | orco guerrero con hacha |
| `chaman_orco` | chamán orco con bastón de hueso |
| `naga` | naga con lanza |
| `mago_oscuro` | hechicero encapuchado |
| `caballero_maldito` | caballero negro oxidado |
| `demonio` | demonio menor |
| `elfo_oscuro` | elfo oscuro con dagas |
| `espectro_cripta` | espectro con faroles |
| `soldado_luz` | soldado de armadura blanca y oro |
| `espectro_demoniaco` | espectro demoníaco |
| `grotesco` | grotesco de hierro |
| `ninfa_agua` | ninfa del lago |
| `engendro_estelar` | engendro estelar |
| `maton` | matón callejero |
| `asaltante` | asaltante con capucha y daga |
| `sectario` | sectario con túnica roja |
| `cazador` | cazador rival con armadura ligera |
| `luchador` | luchador de puños |
| `guardia` | guardia con lanza |

**Grandes (enemigos que no son jefe)**

| ID | Descripción |
|---|---|
| `golem_piedra` | gólem de piedra |
| `yeti` | yeti |
| `gigante_hielo` | gigante de escarcha |

**Jefes**

| ID | Descripción |
|---|---|
| `jefe_goblin` | rey goblin |
| `jefe_orco` | señor de la guerra orco |
| `jefe_naga` | matriarca naga |
| `jefe_demonio` | barón demoníaco |
| `jefe_hielo` | reina de escarcha |
| `jefe_dragon` | dragón del cataclismo |
| `jefe_chaman` | gran chamán orco |
| `jefe_salamandra` | señora del volcán |
| `jefe_trueno` | señor del trueno |
| `jefe_estatua` | estatua de piedra gigante sentada, que sonríe |
| `jefe_heraldo` | heraldo alado de luz |
| `jefe_espectral` | rey de los espectros |
| `jefe_reina_plaga` | reina insecto de la plaga |
| `heraldo_itarim` | heraldo de Itarim |

**Invocaciones**

| ID | Descripción |
|---|---|
| `lobo` | lobo |
| `golem` | gólem |
| `espiritu` | espíritu |
| `enjambre` | enjambre |
| `elemental` | bestia elemental |
| `espectro` | espectro |
| `alma` | alma guía |
| `demonio_legion` | demonio de la legión |

Para los cazadores con otras armas, el mismo cazador con `lanza`, `hacha`, `arco`, `grimorio` o `cetro`, y `punos` con guantes.
