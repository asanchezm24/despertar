// Capítulo 2 · La galería de sal.
// Diálogos adaptados al juego; los hechos importantes acaban igual se decida lo que se decida.
import type { EnemySpec } from '../core/combat';
import type { Chapter } from './types';

const stalker = (level: number, mul = 1, extra: Partial<EnemySpec> = {}): EnemySpec =>
  ({ def: 'asaltante', sprite: 'h_acechador', name: 'Acechador de Chispa', level, rank: 'D', mul, element: null, ...extra });
const tracker = (level: number, mul = 1): EnemySpec =>
  ({ def: 'hormiga', sprite: 'h_rastreador', name: 'Rastreador de Basalto', level, rank: 'C', mul, element: null });
const sovereign = (mul: number): EnemySpec =>
  ({ def: 'jefe_estatua', sprite: 'h_soberano', name: 'Soberano de la Sal', level: 11, rank: 'C', mul, boss: true, story: true, element: null, kit: 'soberano_sal' });

const EVE = [
  { label: 'Llamar a Pol', hint: 'Seguro que tampoco duerme', to: 'v_pol' },
  { label: 'Escribir a Jaume', hint: 'Por si las hojas aguantan la sal', to: 'v_jaume' },
  { label: 'Quedarte en el salón', hint: 'Dac se ha dormido encima de tu mochila', to: 'v_casa' },
  { label: 'Abrir la consola', hint: 'Sigue sin gustarle que preguntes', to: 'v_consola' },
];

export const CHAPTER_2: Chapter = {
  id: 'cap2',
  n: 2,
  title: 'La galería de sal',
  desc: 'Curro por la mañana, portales por la tarde y un gremio francés que no acepta un no.',
  start: 'medidor',
  after: 'cap1',
  preset: {
    level: 5, stats: { fue: 11, agi: 16, vit: 10, int: 14, per: 15 }, sync: 8.2, breakWeapon: true,
    learn: ['h_sobrecarga', 'h_bioelectrica', 'h_lectura', 'h_conduccion'],
  },
  crew: {
    pol: { rank: 'C', level: 8, role: 'Luchador · Rango C' },
    marc: { level: 9, role: 'Tanque · Rango C' },
  },
  recap: (s) => [
    s.flags.pin ? 'Te quedaste el pin de Croix d’Argent: Elena lo tiene en su carpeta.' : 'Dejaste marchar a los franceses sin más. Laurent recibió el mensaje.',
    s.flags.elena ? 'Elena sabe que ves cosas que los demás no ven.' : 'Elena sabe que te guardas algo, y ha decidido esperar.',
    s.flags.truco ? 'Has aprendido a colarte en los 412 milisegundos.' : 'No te has saltado ni una rutina. El Sistema está contento. Tú, no tanto.',
    'Pol lo sabe todo, y sigue aquí.',
  ],
  nodes: {
    // ===== 1 · 290 puntos =====
    medidor: {
      t: 'talk', bg: 'h_calle',
      lines: [
        { text: 'Poblenou, once de la noche. El portal se ha cerrado, la lluvia no.' },
        { who: 'elena', text: '¿Todos enteros? Bien. Vais pasando de uno en uno. {formal}, ¿verdad? Rango E, setenta y cuatro puntos en tu registro. Pon la mano aquí, por favor.' },
        { text: 'El medidor pita. Vuelve a pitar. Elena le da un golpecito con el nudillo, como si la culpa fuera del aparato.' },
        { who: 'elena', m: 2, text: 'Doscientos noventa.' },
        { who: 'adri', m: 1, text: '¿Eso es bueno? En mi curro doscientos noventa errores es un martes.' },
        { who: 'elena', text: 'Un doble despertar bajo estrés extremo. Raro, pero documentado. Lo que no está documentado es cómo aguanta alguien con doscientos noventa puntos delante de un jefe anómalo.' },
      ],
      choices: [
        { label: '«Pura suerte, inspectora»', hint: 'Humor y cara de no haber roto un plato', to: 'suerte' },
        { label: '«Vi por dónde le corría el maná»', hint: 'Darle una parte de la verdad', fx: { sync: -0.2, trust: { elena: 2 }, flag: 'elena' }, to: 'verdad_elena' },
      ],
    },
    suerte: {
      t: 'talk', next: 'consejo',
      lines: [
        { who: 'adri', m: 1, text: 'Pura suerte, inspectora. El bicho iba a electricidad, estábamos metidos en un charco y resulta que en el instituto aprobé Física.' },
        { who: 'elena', text: 'Ajá.' },
        { text: 'Lo escribe. Subraya algo. Preferirías no saber el qué.' },
      ],
    },
    verdad_elena: {
      t: 'talk', next: 'consejo',
      lines: [
        { who: 'adri', text: 'Se le veía el maná. Como cables. Le dije a Pol dónde pegar y ya está.' },
        { who: 'elena', text: '¿Y los demás también los veían?' },
        { who: 'adri', text: '…No.' },
        { who: 'elena', m: 1, text: 'Gracias por no insultarme con lo de la suerte. Eso no lo pongo en el informe. De momento.' },
      ],
    },
    consejo: {
      t: 'talk', next: 'birras',
      lines: [
        { text: 'Te da una tarjeta gris, sin logo. Solo un número. Al otro lado de la calle, un coche negro se lleva a Laurent.' },
        { who: 'elena', text: 'Pásate la semana que viene por la Delegación a formalizar el rango. Y un consejo gratis: si se te acerca alguien con acento francés y un contrato en la mano, no firmes. Y si insiste, llámame.' },
        { who: 'adri', m: 1, text: 'Tranquila. Mi jefe de oficina ya me explota bastante bien.' },
      ],
    },
    birras: {
      t: 'talk', bg: 'h_bar', next: 'casa',
      lines: [
        { text: 'Un bar cerca de Glòries. Dos jarras, una de bravas y un camarero que no pregunta por qué lleváis la ropa quemada.' },
        { who: 'pol', m: 1, text: 'A tu salud, teclados. Y a la de los cabrones de la Asociación, que han pagado el plus de portal rojo sin rechistar para que no hablemos con la prensa.' },
        { who: 'adri', m: 1, text: 'Casi mil euros por casi morir dos veces. A este paso me jubilo antes de los treinta. O me entierran, lo que pase primero.' },
        { who: 'pol', text: 'Oye, fuera bromas. El francés te miraba como si fueras un filete de wagyu.' },
        { who: 'adri', text: 'Ya. Y mis dagas se han derretido. Literalmente, Pol: tengo dos cucharas.' },
        { who: 'pol', m: 1, text: 'De eso me encargo yo. Conozco a un herrero jubilado en Sants. Hace armas que aguantan maná, si no le haces muchas preguntas y no le tocas la cafetera.' },
        { who: 'adri', m: 1, text: 'Me cae bien ya. Pero avísame con tiempo, que yo ficho a las ocho.' },
      ],
    },

    // ===== 2 · Casa =====
    casa: {
      t: 'talk', bg: 'h_casa', next: 'manana',
      lines: [
        { text: 'Casi la una. Abres la puerta despacio, para no despertar a nadie. Dac ladra tres veces y despierta a todo el mundo.' },
        { who: 'silvia', text: '¿{yo}? ¿Eres tú? Tienes la cena tapada en el microondas, hijo. Y dúchate, que hueles a cable quemado.' },
        { who: 'adri', m: 1, text: 'Es que hoy el portal tenía fallos de instalación, mamá.' },
        { text: 'Escondes la chaqueta en la mochila antes de que alguien cuente los zarpazos.' },
        { who: 'carla', text: '¿Has salido vivo o eres un holograma?' },
        { who: 'adri', m: 1, text: 'Holograma. El de verdad está en Cancún.' },
        { who: 'carla', text: 'Como papá vea esos vaqueros te da la charla de dejar los portales. Trae, que los bajo yo a la basura.' },
        { who: 'adri', m: 1, text: 'Eres la mejor. El finde invito a pizzas.' },
        { who: 'carla', text: 'Sin piña. Que te conozco.' },
        { text: 'En tu cuarto, Finn está sentado encima del escritorio. Mira fijamente un punto en el aire. El punto exacto donde flota la consola.' },
        { who: 'adri', text: '…No. Tú no puedes verla. ¿A que no?' },
        { text: 'Finn parpadea muy despacio y se da la vuelta. No es una respuesta tranquilizadora.' },
      ],
    },
    manana: {
      t: 'talk', bg: 'h_cuarto',
      lines: [
        { text: 'A las ocho estás fichando. A las dos de la tarde, en tu media hora de descanso, la consola se abre sola.' },
        { who: 'sis', text: '[RUTINA DIARIA DE CALIBRACIÓN]\n[5 KM · 100 REPETICIONES · 15 MIN DE CANALIZACIÓN]\n[TIEMPO RESTANTE: 29:58]' },
        { who: 'adri', m: 2, text: '¿En media hora? ¿Pero tú has visto mi convenio?' },
        { who: 'sis', text: '[EL USUARIO NO DISPONE DE CONVENIO]' },
        { text: 'Miras el tupper. Miras el cronómetro. El tupper pierde.' },
      ],
      choices: [
        { label: 'Hacer la rutina entera', hint: 'Más fuerte, y más suyo', fx: { points: 3, sync: 0.4 }, to: 'rutina' },
        { label: 'Buscarle el fallo', hint: '412 ms de retraso dan para mucho', fx: { points: 1, sync: -0.2, flag: 'truco' }, to: 'truco' },
      ],
    },
    rutina: {
      t: 'talk', next: 'reparto',
      lines: [
        { text: 'Cinco kilómetros alrededor de la manzana, con los zapatos de la oficina. Las flexiones, entre la impresora y la fotocopiadora.' },
        { who: 'sis', text: '[RUTINA COMPLETADA. +3 PUNTOS DE ATRIBUTO]\n[SINCRONIZACIÓN: {sync} %]' },
        { who: 'adri', text: 'A las 14:31 tengo una reunión. Si alguien pregunta por qué sudo, es la emoción por los presupuestos.' },
      ],
    },
    truco: {
      t: 'talk', next: 'reparto',
      lines: [
        { text: 'La consola tarda 412 milisegundos en saber lo que haces. Pruebas a canalizar a golpes cortos: tres décimas encendido, tres apagado. Para ella, no has parado nunca.' },
        { who: 'sis', text: '[CANALIZACIÓN CONTINUA REGISTRADA: 15 MIN]\n[RUTINA PARCIAL. +1 PUNTO DE ATRIBUTO]' },
        { who: 'adri', m: 1, text: 'He hecho un cuarto de hora en cuatro minutos. Y me ha dado tiempo a comer. Te quiero, latencia.' },
        { text: 'Y durante esas décimas, el maná ha sido tuyo. Solo tuyo. Lo guardas para cuando haga falta.' },
      ],
    },
    reparto: {
      t: 'stats', next: 'mensaje',
      text: 'La calibración ha dejado puntos por repartir. Vitalidad te mantiene en pie cuando pelees solo; Agilidad e Inteligencia hacen daño.',
    },
    mensaje: {
      t: 'talk', next: 'taller',
      lines: [
        { text: 'Cinco menos tres. Vibra el móvil.' },
        { who: 'pol', m: 2, text: '«Tío. Dos tíos trajeados preguntando por ti en mi gimnasio. Pin plateado en la solapa. Les he dicho que te fuiste a vivir a Murcia. No han colado.»' },
        { who: 'pol', text: '«Vente a Sants, que nos espera el viejo. Y no vengas en línea recta.»' },
        { who: 'adri', m: 1, text: '«Estoy vivo y ya he hecho los deberes. Si los ves, no les partas la nariz todavía, que primero necesito armas.»' },
      ],
    },

    // ===== 3 · Sants =====
    taller: {
      t: 'talk', bg: 'h_taller',
      enter: { equip: { base: 'daga', name: 'Dagas de tungsteno y cobre', level: 8, rarity: 'raro', bonus: { agi: 2, int: 3 }, effect: 'electrizado', tag: 'rayo' }, items: [['pocion_s', 2]] },
      next: 'callejon',
      lines: [
        { text: 'Una persiana gris en un callejón de Sants. Pol da tres golpes. Dentro huele a hierro, a café y a no querer visitas.' },
        { who: 'jaume', text: 'Llegas tarde, Pol. Y si el chaval que traes es otro rango E que quiere una espada de adorno para Instagram, os vais por donde habéis venido.' },
        { who: 'pol', m: 1, text: 'Es el del Poblenou, Jaume.' },
        { who: 'jaume', text: 'Enséñame lo que usabas.' },
        { text: 'Dejas las dos cucharas encima del banco. El viejo pasa el pulgar por el acero cristalizado y deja de gruñir.' },
        { who: 'jaume', text: 'Esto no lo ha doblado un golpe. Lo has fundido tú, desde dentro. Tienes suerte de que no te reventara la mano.' },
        { who: 'adri', m: 1, text: 'Bastante fina me la dejó. Pero ya se me ha curado.' },
        { who: 'jaume', text: 'Tungsteno y cobre, con polvo de cristal. Me las encargó un asesino de Valencia y las devolvió porque «zumbaban». Prueba.' },
        { text: 'Las coges. La veta de cobre se enciende de azul, y por primera vez el maná no te quema: corre.' },
        { who: 'adri', m: 1, text: 'Zumban. Zumban muchísimo. ¡Son perfectas! ¿Cuánto?' },
        { who: 'jaume', m: 1, text: 'Seiscientos el par. Y si me las vuelves a traer fundidas, te cobro el doble.' },
      ],
    },
    callejon: {
      t: 'talk', bg: 'h_callejon', enter: { heal: 1 }, next: 'pelea_sants',
      lines: [
        { who: 'pol', m: 1, text: 'Ahora sí que pareces un cazador, teclados. Guanteletes nuevos, cuchillos nuevos… Solo falta que alguien nos dé un motivo.' },
        { text: 'Al fondo del callejón se enciende un cigarro. Un hombre delgado, con guantes de cuero. Detrás, otro que ocupa el callejón entero.' },
        { who: 'flaco', text: 'Buenas noches, {formal}. El señor Laurent lamenta no haberse despedido como es debido. Nos ha pedido que te acompañemos a la oficina.' },
        { who: 'adri', text: 'Qué detallazo. Pero hoy ceno con la familia y mañana madrugo. Que me mande un correo.' },
        { who: 'flaco', text: 'No era una invitación opcional. El coche está en la esquina. Tu amigo puede irse a casa, si no hace tonterías.' },
        { who: 'pol', m: 1, text: 'Uy, qué pena. Con lo bien que se me dan a mí las tonterías.' },
        { who: 'armario', text: '…' },
        { who: 'pol', m: 1, text: '¡El grande es mío!' },
      ],
    },
    pelea_sants: {
      t: 'fight', title: 'Una invitación poco opcional', next: 'sants_fin',
      tip: 'Son cazadores: el delgado pega fuerte y rápido, el grande aguanta. «Conducción Forzada» atraviesa el metal y les baja la guardia.',
      allies: () => ['pol'],
      enemies: () => [
        { def: 'cazador', sprite: 'h_flaco', name: 'Hombre delgado', level: 7, rank: 'C', mul: 1.7, element: null },
        { def: 'luchador', sprite: 'h_armario', name: 'Grandullón', level: 7, rank: 'C', mul: 1.7, element: null },
      ],
    },
    sants_fin: {
      t: 'talk', enter: { heal: 0.8 },
      lines: [
        { text: 'El delgado mira sus cuchillos, en el suelo, y luego su mano, que no le hace caso. La corriente ha subido por el acero.' },
        { who: 'flaco', text: 'Laurent tenía razón. Tienes reflejos de rango C. Pero te falta técnica.' },
        { who: 'adri', m: 1, text: 'Falta de técnica, sí. Pero el calambrazo entra igual de bien.' },
        { text: 'La persiana sube de golpe. Jaume sale con una barra al rojo vivo y el delantal puesto.' },
        { who: 'jaume', m: 2, text: '¡A la puta calle, ratas de Lyon! ¡La policía está a tres minutos, y aquí hay cámaras hasta en las alcantarillas!' },
        { text: 'Al delgado se le ha caído el pin de plata. Está junto a tu zapatilla.' },
      ],
      choices: [
        { label: 'Quedarte el pin', hint: 'Una prueba de quién los ha mandado', fx: { trust: { elena: 1 }, flag: 'pin' }, to: 'sants_pin' },
        { label: 'Devolvérselo con un recado', hint: 'Que Laurent sepa que no te escondes', fx: { sync: 0.2, trust: { pol: 1 } }, to: 'sants_recado' },
      ],
    },
    sants_pin: {
      t: 'talk', next: 'sants_adios',
      lines: [
        { text: 'Lo pisas antes de que se agache. Lo recoges cuando ya se han metido en el coche.' },
        { who: 'pol', text: '¿Coleccionas?' },
        { who: 'adri', m: 1, text: 'Documento. Si no hay captura de pantalla, no ha pasado.' },
      ],
    },
    sants_recado: {
      t: 'talk', next: 'sants_adios',
      lines: [
        { who: 'adri', text: 'Se te cae esto. Dile a Laurent que gracias por el entrenamiento gratuito. Y que la próxima vez no voy a regular el voltaje.' },
        { text: 'El delgado se prende el pin sin decir nada. El grande cojea hasta el coche.' },
        { who: 'pol', m: 1, text: 'Eso ha quedado muy de peli. ¿Lo llevabas preparado?' },
        { who: 'adri', m: 1, text: 'Desde el metro.' },
      ],
    },
    sants_adios: {
      t: 'talk', next: 'delegacion',
      lines: [
        { who: 'jaume', text: 'Largos de aquí antes de que vuelvan con alguien más gordo. Y tú, chaval: las hojas aguantan, pero vas a necesitar algo más que dos cuchillos buenos. Búscate cobertura.' },
        { who: 'sis', text: '[AMENAZA HUMANA SUPERADA]\n[PROTOCOLO DE PROGRESIÓN: EN REVISIÓN]' },
        { who: 'adri', text: '«En revisión». Nunca en mi vida ha salido nada bueno de esa frase.' },
      ],
    },

    // ===== 4 · Delegación =====
    delegacion: {
      t: 'talk', bg: 'h_delegacion',
      lines: [
        { text: 'Delegación de la Asociación. Suelo brillante, aire acondicionado de más y una máquina de café que se traga las monedas.' },
        { who: 'pol', m: 1, text: 'Qué puntualidad, teclados. Creía que te habías quedado atascado arreglando un botón.' },
        { who: 'adri', m: 1, text: 'El botón ya funciona, gracias por preguntar. ¿Y tú qué haces aquí?' },
        { who: 'pol', text: 'Pedir cita. Me noto raro desde el Poblenou. Raro bien.' },
        { text: 'Pol pone la mano en el pedestal. El cristal tarda en decidirse. El técnico mira la cifra dos veces.' },
        { who: 'elena', m: 2, text: 'Seiscientos doce. Rango C.' },
        { who: 'pol', m: 1, text: '¡Toma ya! ¿Lo has oído? Ya no somos de la misma liga. A partir de hoy me llamas señor Pol.' },
        { who: 'adri', m: 1, text: 'Enhorabuena, campeón. Ahora solo te falta aprender a esquivar.' },
        { text: 'Tu turno. Respiras a golpes de tres décimas, y el cristal se queda donde tú quieres.' },
        { who: 'elena', text: 'Trescientos cuarenta y cinco. Rango D completamente normal… que anoche dejó en el suelo a dos rangos C en un callejón de Sants.' },
        { who: 'adri', text: 'Qué rápido corren los chismes en Barcelona.' },
        { who: 'elena', m: 1, text: 'Jaume tiene mi número desde hace diez años.' },
        { who: 'elena', text: 'Croix d’Argent ha comprado dos portales de rango B en Tarragona. Dos, de golpe. Y al mismo tiempo manda gente a buscarte a ti. ¿Me dejo algo?' },
      ],
      choices: [
        { label: 'Darle lo que tienes', hint: 'Quiénes eran y qué querían', fx: { sync: -0.2, trust: { elena: 2 }, flag: 'elena' }, to: 'elena_si' },
        { label: 'Prometerle que irás con cuidado', hint: 'No es mentira. Tampoco es una respuesta', fx: { sync: 0.1 }, to: 'elena_no' },
      ],
    },
    elena_si: {
      t: 'talk', next: 'metro',
      lines: [
        { if: (s) => !!s.flags.pin, text: 'Dejas el pin de plata encima de la mesa. Elena lo mira como quien encuentra la pieza que faltaba debajo del sofá.' },
        { who: 'adri', text: 'Laurent me vio hacer algo en el portal. No sé explicarlo todavía. Pero no quería contratarme: quería meterme en un coche.' },
        { who: 'elena', text: 'Gracias. De verdad. No entres solo en ningún portal hasta que yo te llame. Ni a mirar.' },
        { who: 'adri', m: 1, text: 'Prometido. Yo a mirar solo voy al Ikea.' },
      ],
    },
    elena_no: {
      t: 'talk', next: 'metro',
      lines: [
        { who: 'adri', text: 'Iré con cuidado, inspectora.' },
        { who: 'elena', text: 'Eso me lo dicen todos los que acaban en mis carpetas. No entres solo en ningún portal hasta que yo te llame.' },
        { if: (s) => !!s.flags.pin, text: 'Dejas el pin de plata en la mesa al levantarte. Elena no dice nada, pero lo guarda.' },
        { who: 'adri', m: 1, text: 'Anotado.' },
      ],
    },

    // ===== 5 · Protocolo de ajuste =====
    metro: {
      t: 'talk', bg: 'h_metro', enter: { heal: 1 }, next: 'metro1',
      lines: [
        { text: 'Universitat, línea 1. Las 18:41. Pol ha bajado por la otra escalera. Se abren las puertas del vagón, das un paso y el andén ya no es el andén.' },
        { text: 'No hay gente. No hay ruido. Los azulejos están partidos por vetas violetas.' },
        { who: 'sis', text: '[PROTOCOLO DE AJUSTE]\n[EL USUARIO PROGRESA POR DEBAJO DE LO PREVISTO]\n[OBJETIVO: 12 UNIDADES]' },
        { who: 'adri', m: 2, text: 'Doce. Ni un descanso después de la oficina, joder.' },
        { text: 'Salen del túnel de tres en tres. Delgados, color ceniza, demasiado largos. Hojas oxidadas soldadas a los antebrazos.' },
        { who: 'adri', m: 1, text: 'Vale, administrador. Vamos a ver quién depura a quién.' },
      ],
    },
    metro1: {
      t: 'fight', title: 'Doce unidades', next: 'metro_rail',
      tip: 'Rompe la guardia de uno en uno con «Lectura de Flujo» o «Conducción Forzada» y defiéndete si vas mal de vida.',
      allies: () => [],
      enemies: () => [stalker(5, 1), stalker(5, 1), stalker(5, 1)],
    },
    metro_rail: {
      t: 'talk', enter: { heal: 0.8 }, next: 'metro2',
      lines: [
        { text: 'Quedan nueve. Tú tienes la espalda contra una máquina de vending y la respiración de alguien que se apuntó al gimnasio y no fue.' },
        { text: 'Las vías siguen ahí. Y debajo del óxido, el tercer raíl todavía zumba.' },
        { who: 'adri', m: 1, text: 'A ver si habéis pagado el billete.' },
        { text: 'Bajas de un salto, clavas una daga en el raíl y sueltas la descarga. El túnel entero se enciende.' },
      ],
    },
    metro2: {
      t: 'fight', title: 'El tercer raíl', next: 'metro_adapta', status: 'mojado',
      tip: 'El túnel entero conduce: «Afinidad Bioeléctrica» salta de uno a otro.',
      allies: () => [],
      enemies: () => [stalker(5, 0.8), stalker(5, 0.8), stalker(5, 0.8), stalker(5, 0.8)],
    },
    metro_adapta: {
      t: 'talk', enter: { heal: 0.8, level: 6, learn: ['h_paso'] }, next: 'metro3',
      lines: [
        { text: 'Los que quedan se paran. A la vez. Sobre los ojos les baja un visor ámbar, y el raíl deja de hacerles efecto.' },
        { who: 'sis', text: '[UNIDADES RESTANTES: ADAPTADAS A DAÑO ELÉCTRICO]' },
        { who: 'adri', m: 2, text: '¡Venga ya! ¡Qué tramposo de mierda!' },
        { text: 'Lanzas una daga por pura rabia. Falla. Se clava en una columna, a doce metros. Y sigues sintiéndola, como si no la hubieras soltado.' },
        { text: 'Un cable con dos puntas. Tú eres una. Solo hay que tirar.' },
        { who: 'sis', text: '[HABILIDAD DESBLOQUEADA: PASO DE RELÁMPAGO]\n[SUSTITUYE A: PATADA BAJA]' },
      ],
    },
    metro3: {
      t: 'fight', title: 'Unidades adaptadas', next: 'metro_fin',
      tip: 'La electricidad casi no les hace nada. Usa «Paso de Relámpago» y «Puñalada»: el filo no entiende de adaptaciones.',
      allies: () => [],
      enemies: () => [stalker(7, 1.3, { element: 'rayo', name: 'Acechador adaptado' }), stalker(7, 1.3, { element: 'rayo', name: 'Acechador adaptado' })],
    },
    metro_fin: {
      t: 'talk', enter: { level: 7, sync: 5.2, heal: 1 }, next: 'cena',
      lines: [
        { text: 'El último se deshace en ceniza. Las vetas se apagan, vuelve el ruido, vuelve la gente. Una señora te pide que te apartes de la puerta.' },
        { who: 'sis', text: '[AJUSTE COMPLETADO. NIVEL 7]\n[SINCRONIZACIÓN: {sync} %]' },
        { text: 'El reloj del andén marca las 18:43. Dos minutos. Para ellos han sido dos minutos.' },
        { who: 'adri', text: 'Bien. Genial. Llego a cenar.' },
        { text: 'Lo dices en voz alta y te suena raro. Plano. Como si lo leyera otro.' },
      ],
    },

    // ===== 6 · La jarra =====
    cena: {
      t: 'talk', bg: 'h_casa', next: 'nave',
      lines: [
        { who: 'silvia', text: '¡A cenar, que se enfría!' },
        { text: 'Tortilla, ensalada, la tele puesta. Alargas la mano hacia la jarra, y la mano llega antes que tú. El agua acaba en la mesa, en el suelo y en el móvil de tu hermana.' },
        { who: 'carla', text: '¡Oye! ¿Qué te pasa hoy, que te han puesto a doble velocidad?' },
        { who: 'adri', m: 2, text: 'Perdón, perdón, se me ha ido la mano.' },
        { who: 'francisco', text: 'Hijo, llevas dos días muy callado. Si el trabajo y la Asociación te quitan el sueño, deja los portales una temporada. No nos hace falta ese dinero.' },
        { text: 'En la tele hablan de Corea: un gremio de Seúl, una isla, un mapa con flechas rojas. Tu padre baja el volumen para mirarte a ti.' },
        { text: 'Y algo se afloja. El ruido de la consola se aleja. La tortilla vuelve a saber a tortilla.' },
        { who: 'sis', text: '[INTERFERENCIA EMOCIONAL. SINCRONIZACIÓN: −2,6 %]' },
        { who: 'adri', m: 1, text: 'Ja.' },
        { who: 'carla', text: '¿Y ahora de qué te ríes? Te juro que estás rarísimo.' },
        { who: 'adri', m: 1, text: 'De nada, enana. Que la tortilla de mamá cura hasta los virus.' },
        { who: 'silvia', text: 'Pues repite, que estás en los huesos.' },
      ],
    },

    // ===== 7 · El pato mareado =====
    nave: {
      t: 'talk', bg: 'h_garaje', enter: { sync: -2.6 }, next: 'nave_puntos',
      lines: [
        { text: 'Zona Franca, una nave vacía. Lanzas la daga, tiras del cable y apareces al otro lado. El problema es parar. Paras contra una pila de neumáticos.' },
        { who: 'adri', m: 2, text: 'Joder… En las películas esto quedaba mucho más épico.' },
        { who: 'pol', m: 1, text: '¡Hostia, pero qué espectáculo más lamentable!' },
        { who: 'adri', text: '¿Me has puesto un GPS en la mochila?' },
        { who: 'pol', text: 'He seguido el ruido de alguien rompiendo muebles. Oye, ¿te acabas de teletransportar?' },
        { who: 'adri', m: 1, text: 'Es un desplazamiento eléctrico. Y lo de los neumáticos era una prueba de frenado.' },
        { who: 'pol', m: 1, text: 'Y yo soy rango S. Te mueves a una velocidad acojonante, pero tienes el equilibrio de un pato mareado.' },
        { who: 'adri', text: 'Lo sé. La cabeza va más rápido que los pies.' },
        { who: 'pol', text: 'Pues venga, media hora de guardia básica. Yo no sé programar, pero en callejones llevo desde los dieciséis.' },
      ],
    },
    nave_puntos: {
      t: 'stats', next: 'garaje',
      text: 'Pol te corrige la guardia a collejas. Aprovecha para repartir lo que has ganado en el metro.',
    },
    garaje: {
      t: 'talk', bg: 'h_garaje', next: 'garaje2',
      lines: [
        { text: 'Un garaje del puerto, siete y media. Sin placas y sin venir juntos, ha dicho Elena. Tú llegas con los codos pelados.' },
        { who: 'elena', text: 'Puntuales. ¿Otro encontronazo con los franceses?' },
        { who: 'pol', m: 1, text: 'No. Se ha peleado con una pila de neumáticos y han empatado.' },
        { who: 'elena', m: 2, text: 'Un doble despertar pasa en uno de cada diez mil cazadores. Dos, en el mismo portal y la misma noche, es estadísticamente imposible.' },
        { text: 'Pol deja de sonreír. Se mira las manos.' },
        { who: 'elena', text: 'He archivado lo tuyo como un error de calibración, Pol. Eso nos compra unas semanas. Y no lo he hecho por caridad.' },
        { who: 'elena', text: 'Ha salido un portal de rango C en Tarragona, a dos kilómetros de los que compraron los franceses. Lectura normal… con picos violetas.' },
        { who: 'adri', text: 'Como el del Poblenou.' },
        { who: 'elena', text: 'Necesito a alguien que ya haya visto esa cosa de cerca. Sábado, seis de la mañana. Paga oficial y plus por no hablar.' },
        { who: 'pol', m: 1, text: 'Y la oportunidad de joderles el chiringuito a los franceses. ¿Dónde hay que firmar?' },
      ],
    },
    garaje2: {
      t: 'talk',
      lines: [
        { text: 'Elena se va por la rampa. Pol no se mueve.' },
        { who: 'pol', text: 'Oye, teclados. El maná de un cazador no sube por hacer pesas. Eso lo sabe todo el mundo. ¿Qué coño nos pasó en el Poblenou?' },
      ],
      choices: [
        { label: 'Contarle lo que sospechas', hint: 'Que lo suyo puede ser culpa tuya', fx: { sync: -0.3, trust: { pol: 2 }, flag: 'polsabe' }, to: 'pol_si' },
        { label: 'Pedirle tiempo hasta Tarragona', hint: 'Quieres estar seguro antes de asustarlo', fx: { trust: { pol: 1 } }, to: 'pol_espera' },
      ],
    },
    pol_si: {
      t: 'talk', next: 'vispera',
      lines: [
        { who: 'adri', text: 'Lo que había en ese cristal no era de este mundo. Cuando lo toqué, tú estabas a tres metros. Creo que te salpicó.' },
        { who: 'pol', text: '¿Me salpicó… el qué?' },
        { who: 'adri', text: 'No lo sé. Por eso quiero ir el sábado. Y por eso, si te pica algo, si notas algo raro, me lo dices a mí el primero.' },
        { who: 'pol', text: '…Vale. Gracias por no hacerte el listo.' },
        { who: 'pol', m: 1, text: 'Mañana, más guardia básica. Como te estampes delante de un jefe de rango C, no pienso salvarte el culo.' },
      ],
    },
    pol_espera: {
      t: 'talk', next: 'vispera',
      lines: [
        { who: 'adri', text: 'No tengo todas las respuestas. Pero lo que haya en Tarragona me va a dar la primera. Dame hasta el sábado.' },
        { who: 'pol', text: 'Hasta el sábado. Después me lo cuentas aunque te tenga que colgar de un pie.' },
        { who: 'adri', m: 1, text: 'Es justo.' },
        { who: 'pol', m: 1, text: 'Y mañana, más guardia básica. Como te estampes delante de un jefe de rango C, no pienso salvarte el culo.' },
      ],
    },

    // ===== 8 · La víspera =====
    vispera: {
      t: 'rest', bg: 'h_casa', enter: { heal: 1, items: [['pocion_s', 1]] }, party: ['carla', 'silvia', 'francisco'], next: 'poligono', nextLabel: 'Poner el despertador a las 4:30',
      text: 'Viernes por la noche. Les has dicho que el sábado tienes «una formación». Nadie se lo ha creído, pero hay croquetas.',
      topics: EVE,
    },
    vispera_b: {
      t: 'rest', bg: 'h_casa', party: ['carla', 'silvia', 'francisco'], next: 'poligono', nextLabel: 'Poner el despertador a las 4:30',
      text: 'La casa se va quedando en silencio. Mañana, Tarragona.',
      topics: EVE,
    },
    v_pol: {
      t: 'talk', next: 'vispera_b',
      lines: [
        { who: 'pol', text: '¿Tú tampoco duermes?' },
        { who: 'adri', m: 1, text: 'Estoy repasando la guardia mentalmente. Mentalmente soy buenísimo.' },
        { who: 'pol', text: 'Llevo tres años en esto y nadie me había llamado la noche antes. Es… raro.' },
        { who: 'adri', m: 1, text: '¿Raro bien o raro de colgar?' },
        { who: 'pol', m: 1, text: 'Raro bien, capullo. Cuelga y duerme.' },
      ],
    },
    v_jaume: {
      t: 'talk', next: 'vispera_b',
      lines: [
        { who: 'jaume', text: '«La sal se come el cobre. Seca las hojas en cuanto salgas. Y no canalices más de un minuto seguido.»' },
        { who: 'adri', m: 1, text: '«¿Eso es que te preocupas por mí?»' },
        { who: 'jaume', text: '«Me preocupo por las dagas.»' },
        { text: 'Tarda un minuto. El móvil vuelve a vibrar.' },
        { who: 'jaume', m: 1, text: '«Vuelve entero, chaval.»' },
      ],
    },
    v_casa: {
      t: 'talk', next: 'vispera_b',
      lines: [
        { who: 'carla', text: 'Una formación. Un sábado. A las cuatro y media de la mañana.' },
        { who: 'adri', m: 1, text: 'Es muy intensiva.' },
        { who: 'carla', text: 'No le voy a decir nada a mamá. Pero si te pasa algo te mato.' },
        { who: 'francisco', text: 'Llévate el abrigo bueno, que en Tarragona sopla.' },
        { text: 'No has dicho Tarragona en ningún momento. Tu padre pasa la página del periódico y no añade nada más.' },
      ],
    },
    v_consola: {
      t: 'talk', next: 'vispera_b',
      lines: [
        { who: 'adri', text: '¿Qué hay en Tarragona?' },
        { who: 'sis', text: '[CONSULTA FUERA DEL ÁMBITO DEL USUARIO]' },
        { who: 'adri', text: '¿Y qué le ha pasado a Pol?' },
        { text: 'La respuesta tarda. No 412 milisegundos: tarda tres segundos enteros.' },
        { who: 'sis', text: '[CONSULTA FUERA DEL ÁMBITO DEL USUARIO]' },
        { who: 'adri', text: 'Eso no ha sido latencia. Eso ha sido pensárselo.' },
      ],
    },

    // ===== 9 · Tarragona =====
    poligono: {
      t: 'talk', bg: 'h_poligono', enter: { heal: 1 }, next: 'galeria',
      lines: [
        { text: 'Polígono petroquímico de Tarragona, seis de la mañana. Chimeneas, viento y un termo de café que pasa de mano en mano.' },
        { who: 'marc', m: 1, text: 'Vaya, vaya, el dúo dinámico.' },
        { who: 'adri', m: 1, text: '¡Marc! Qué alegría verte. ¿Y ese escudo? ¿Se ha estirado la Asociación?' },
        { who: 'marc', text: 'Prestado. Si le hago un arañazo me lo descuentan. Y tú, Pol, que ya eres C, dicen. Ya iba siendo hora de que sirvieras para algo más que romper guanteletes.' },
        { who: 'pol', m: 1, text: 'Cuando quieras te enseño quién aguanta más, abuelo.' },
        { who: 'elena', text: 'Dejad las bromas para la vuelta. Sonia, maga de rango C. David, sanador. Llevan cuatro años conmigo y saben tener la boca cerrada.' },
        { who: 'sonia', m: 1, text: 'Fuego y contención. Si os digo que os agachéis, os agacháis.' },
        { who: 'david', m: 1, text: 'Y yo os coso si no os agacháis a tiempo.' },
        { who: 'elena', m: 2, text: 'Los franceses tienen su portal a dos kilómetros. Limpiad el nuestro, tomad nota de todo lo raro y salid. No quiero héroes, quiero información.' },
      ],
    },
    galeria: {
      t: 'talk', bg: 'h_sal',
      lines: [
        { text: 'Dentro, todo es blanco. Columnas de sal, suelo de sal, un techo que se pierde. Cada paso cruje como si pisaras cristal.' },
        { who: 'pol', text: 'Qué raro… ¿No notáis el aire como picante? Me pican las manos, como cuando te duermes encima del brazo.' },
        { who: 'sonia', text: 'Es salitre y maná de rango C. A mí no me pica nada.' },
        { who: 'marc', text: 'A mí tampoco.' },
        { text: 'Miras a Pol con Lectura de Flujo. Su maná es naranja, como siempre. Y enredado en él, fino como un pelo, hay un hilo violeta.' },
      ],
      choices: [
        { label: 'Decírselo ahora', hint: 'En voz baja, solo a él', fx: { sync: -0.2, trust: { pol: 1 }, flag: 'hilo' }, to: 'hilo_si' },
        { label: 'Esperar a salir', hint: 'Aquí dentro necesita la cabeza fría', fx: { sync: 0.1 }, to: 'hilo_no' },
      ],
    },
    hilo_si: {
      t: 'talk', next: 'rastreadores',
      lines: [
        { who: 'adri', text: 'Pol. Tienes algo en el maná. Un hilo, violeta. No sé si es malo.' },
        { who: 'pol', m: 2, text: '¿Y me lo dices aquí? ¿Dentro de un portal?' },
        { who: 'adri', text: 'Me dijiste que te lo dijera el primero.' },
        { who: 'pol', text: '…Ya. Vale. Vigílamelo tú, que yo no lo veo. Y si me pongo raro, me das una colleja.' },
      ],
    },
    hilo_no: {
      t: 'talk', next: 'rastreadores',
      lines: [
        { who: 'pol', text: '¿Qué miras? ¿Tengo algo en la cara?' },
        { who: 'adri', m: 1, text: 'La cara. Ya no tiene arreglo.' },
        { who: 'pol', m: 1, text: 'Capullo.' },
        { text: 'Se ríe. Tú también, pero sigues mirando el hilo.' },
      ],
    },
    rastreadores: {
      t: 'talk', next: 'pelea_rastreadores',
      lines: [
        { text: 'Una columna se mueve. No era una columna.' },
        { who: 'sonia', m: 2, text: '¡Contacto! ¡Pegados al techo!' },
        { who: 'marc', m: 2, text: '¡Formación! ¡Sonia, caliéntalos! ¡Pol, izquierda! ¡{yo}, busca huecos!' },
      ],
    },
    pelea_rastreadores: {
      t: 'fight', title: 'Rastreadores de Basalto', next: 'cola',
      tip: 'Mucha armadura y muy poca prisa. Rómpeles la guardia con «Conducción Forzada» y deja que Pol y Sonia rematen.',
      allies: () => ['marc', 'pol', 'sonia'],
      enemies: () => [tracker(8, 1.6), tracker(8, 1.6), tracker(8, 1.6)],
    },
    cola: {
      t: 'talk', enter: { heal: 0.7 }, next: 'baliza',
      lines: [
        { text: 'Rematas al último, te giras hacia Pol para chulear y la cola del bicho, que aún no se ha enterado de que está muerto, te dobla por la mitad.' },
        { who: 'pol', m: 2, text: '¡Te dije que bajaras el culo al girar, cazurro!' },
        { who: 'sis', text: '[DAÑO ESTRUCTURAL. ¿CEDER ASISTENCIA MOTORA AL SISTEMA?]' },
        { who: 'adri', m: 2, text: 'No. Me levanto… yo solo.' },
        { who: 'sis', text: '[ASISTENCIA RECHAZADA. SINCRONIZACIÓN: −0,6 %]' },
        { who: 'david', text: 'Quieto. Dos costillas fisuradas y ningún agujero. En treinta segundos estás como nuevo.' },
        { who: 'adri', m: 1, text: 'Gracias, David. Me he comido la cola entera como un novato.' },
        { who: 'pol', m: 1, text: 'Es que eres un novato. Pero ya no te caes de boca, así que vas mejorando.' },
        { who: 'sonia', text: 'Chicos. Dejad la charla. Tenéis que ver esto.' },
      ],
    },
    baliza: {
      t: 'talk', enter: { sync: -0.6, heal: 1 }, next: 'pelea_laurent',
      lines: [
        { text: 'Un cilindro metálico clavado en la pared. Zumba. Lleva una cruz de plata grabada a láser.' },
        { who: 'marc', m: 2, text: '¿Qué coño hace una baliza francesa en un portal de la Asociación? Por nuestra puerta no ha entrado nadie.' },
        { who: 'adri', text: 'No han entrado por nuestra puerta. Los dos portales se están tocando. Los están cosiendo.' },
        { text: 'La pared se abre como una cremallera. Al otro lado, humo, dos hombres heridos y un abrigo negro que ya conoces.' },
        { who: 'laurent', m: 1, text: 'Vaya. Qué oportuno, {formal}. Justo nos faltaba un voluntario para abrir la cerradura.' },
        { who: 'adri', m: 1, text: 'Qué pena, Laurent. Yo soy más de apagar el servidor a lo bruto.' },
        { text: 'Y clavas la daga en la baliza.' },
        { who: 'laurent', m: 2, text: '¡Detente, idiota! ¡Eso era el estabilizador!' },
        { who: 'marc', m: 2, text: '¡Cuidado! ¡Ese cabrón es un rango B!' },
      ],
    },

    // ===== 10 · Una línea recta =====
    pelea_laurent: {
      t: 'fight', title: 'Una línea recta', next: 'garganta', cut: 3,
      tip: 'Es rango B y juega en otra liga. No se trata de ganar: aguanta. Defiéndete cuando se prepare.',
      allies: () => [],
      enemies: () => [{ def: 'cazador', sprite: 'h_laurent', name: 'Laurent', level: 14, rank: 'B', mul: 3, element: null }],
    },
    garganta: {
      t: 'talk',
      lines: [
        { text: 'Paso de Relámpago. Doce metros en un parpadeo. Laurent ni siquiera levanta la guardia: se aparta un palmo y te deja pasar, directo a su rodilla.' },
        { who: 'laurent', text: 'Una línea recta. Qué desperdicio de velocidad.' },
        { text: 'Cuando recuperas el aire tienes la espalda contra la sal y la punta de su espada en la garganta. Pol está en el suelo. Marc no llega.' },
        { who: 'laurent', m: 1, text: 'Un maná que no sale en ningún manual. Podrías darme problemas… dentro de cinco años. Hoy peleas como un chaval de oficina al que le han regalado un cuchillo caro.' },
        { who: 'sis', text: '[PROBABILIDAD DE SUPERVIVENCIA: 3 %]\n[¿CEDER CONTROL? S/N]' },
        { text: 'Sería fácil. Una letra. Notas cómo esperan tus manos, que ya no son del todo tuyas.' },
      ],
      choices: [
        { label: 'N', hint: 'Son tus manos', fx: { flag: 'no' }, to: 'control_no' },
        { label: 'Dudar', hint: 'Tres por ciento es muy poco', to: 'control_duda' },
      ],
    },
    control_no: {
      t: 'talk', next: 'soberano_llega',
      lines: [
        { who: 'adri', m: 2, text: 'No.' },
        { who: 'laurent', text: '¿No, qué?' },
        { who: 'adri', m: 1, text: 'No hablaba contigo. Qué bien, por cierto: me encanta aprender de los profesionales… cabrón.' },
      ],
    },
    control_duda: {
      t: 'talk', next: 'soberano_llega',
      lines: [
        { text: 'Medio segundo. Un dedo se te mueve solo. La daga gira hacia el cuello de Laurent con una precisión que no es tuya… y sigue girando, hacia Pol, que está justo detrás.' },
        { who: 'adri', m: 2, text: '¡NO! ¡Con esos no!' },
        { text: 'Lo empujas todo hacia fuera, como quien cierra una puerta con el hombro. La mano vuelve a ser tuya. Tiembla, pero es tuya.' },
        { who: 'laurent', text: '¿Con quién estás hablando?' },
      ],
    },
    soberano_llega: {
      t: 'talk', enter: { sync: -0.8 }, next: 'tregua',
      lines: [
        { who: 'sis', text: '[CONTROL DENEGADO. SINCRONIZACIÓN: −0,8 %]' },
        { text: 'El suelo tiembla. Laurent mira por encima de tu hombro y, por primera vez desde que lo conoces, se le borra la cara de estar por encima de todo.' },
        { who: 'laurent', m: 2, text: 'Putain de merde… Nos ha seguido hasta la fisura.' },
        { text: 'Cuatro metros. Cuatro brazos. Placas de sal y obsidiana, y una corona rota de cristal violeta. Detrás de él, la grieta se cierra. Y la salida, también.' },
      ],
    },
    tregua: {
      t: 'talk', enter: { heal: 1 }, next: 'soberano1',
      lines: [
        { who: 'pol', text: '¿Estás entero, teclados? Porque eso de ahí tiene pinta de desayunar rangos C.' },
        { who: 'laurent', text: 'Escuchadme, españoles. No se abrirá nada mientras esa cosa respire. Vosotros no duráis ni treinta segundos contra ella, y yo no puedo matarla solo.' },
        { who: 'pol', m: 2, text: '¿Y ahora quieres ser nuestro amiguito, después de casi degollar a mi colega?' },
        { who: 'laurent', text: 'No quiero ser vuestro amigo. Quiero salir vivo de este agujero.' },
        { who: 'marc', text: 'Tú decides, chaval. ¿Tragamos orgullo o morimos aquí?' },
        { who: 'adri', text: 'Tregua hasta que caiga el bicho. Tú pones el filo y yo te abro el cortocircuito. Pero si vuelves a dejar vendido a uno de los míos, el próximo rayo es para ti.' },
        { who: 'laurent', m: 1, text: 'Trato hecho, rang D. No te quedes atrás.' },
      ],
    },

    // ===== 11 · Soberano de la Sal =====
    soberano1: {
      t: 'fight', title: 'Soberano de la Sal', next: 'revelacion', cut: 4,
      tip: 'Su coraza de estática se come la mitad del daño. Bájale la guardia con «Lectura de Flujo» y «Conducción Forzada» para apagarla.',
      allies: () => ['marc', 'laurent', 'sonia'],
      enemies: () => [sovereign(1.5)],
    },
    revelacion: {
      t: 'talk', enter: { heal: 0.9 }, next: 'lanza',
      lines: [
        { who: 'marc', m: 2, text: '¡Joder! ¡Me ha dormido los dos brazos!' },
        { who: 'laurent', text: 'Esa coraza devora el maná. Si no la apagas entera, mi espada solo le hace cosquillas.' },
        { text: 'Os cubrís detrás de la misma columna. Dos segundos de respiro, espalda contra espalda con el tío que te acaba de poner una espada en el cuello.' },
        { who: 'adri', text: 'Oye, gabacho. Ya que igual la palmamos: ¿qué coño estáis buscando? Porque esto no va de piedras de esencia.' },
        { who: 'laurent', text: 'No lo sé todo. Hace cuatro meses empezaron a salir brechas violetas en Francia, en Alemania, aquí. Alguien muy por encima de los gremios paga fortunas por los núcleos.' },
        { who: 'adri', text: '¿Para qué?' },
        { who: 'laurent', text: 'Dicen que sirven para romper el límite de un despertado. Quién lo dice no es asunto tuyo.' },
        { text: 'Miras a Pol. Seiscientos doce puntos. Un hilo violeta.' },
      ],
    },
    lanza: {
      t: 'talk', next: 'caida_techo',
      lines: [
        { text: 'La corona del Soberano se enciende. No os apunta a vosotros: apunta a David, que está de rodillas cosiendo a Marc.' },
        { who: 'pol', m: 2, text: '¡Ni se te ocurra tocar al médico, lagarto de mierda!' },
        { who: 'adri', m: 2, text: '¡Pol, no! ¡Te va a partir los brazos!' },
        { text: 'Pol cruza los guanteletes delante de la lanza de luz. Tendría que atravesarlo. No lo atraviesa. Durante un segundo, sus puños arden en violeta.' },
        { text: 'Luego cae de rodillas, con los brazos humeando. David está vivo.' },
        { who: 'adri', m: 2, text: '¡Laurent! ¡Cuando se le apague el pecho tendrás menos de dos segundos! ¡Si fallas, nos morimos todos!' },
        { who: 'laurent', text: 'Apágala. Yo no fallo.' },
      ],
    },
    caida_techo: {
      t: 'talk', enter: { heal: 1 }, next: 'soberano2',
      lines: [
        { text: 'Una línea recta, dijo. Pues nada de líneas rectas.' },
        { text: 'Lanzas la daga hacia arriba. Al techo. Tiras del cable, apareces cabeza abajo entre las estalactitas de sal y te dejas caer sobre la corona.' },
        { if: (s) => !!s.flags.truco, text: 'Tres décimas encendido, tres apagado. Entre pulso y pulso, ni el Sistema ni el Soberano saben dónde estás.' },
        { who: 'adri', m: 2, text: '¡Sonia, ciégalo! ¡Marc, que mire hacia ti!' },
      ],
    },
    soberano2: {
      t: 'fight', title: 'Apagar la corona', next: 'corona',
      tip: 'Sigue teniendo coraza. Apágala con «Lectura de Flujo» y «Conducción Forzada», y suelta el Impulso mientras esté rota. Si reúne luz, defiéndete.',
      allies: () => ['marc', 'laurent'],
      enemies: () => [sovereign(1.05)],
    },
    corona: {
      t: 'talk', enter: { level: 8, sync: 0.7, heal: 0.8 }, next: 'despues',
      lines: [
        { text: 'Las dos dagas hasta la empuñadura, en la grieta de la corona. Sueltas todo. La luz del pecho parpadea, tiembla y se apaga.' },
        { who: 'adri', m: 2, text: '¡AHORA!' },
        { text: 'Un hilo de plata cruza la sala. No oyes el corte. Solo ves cómo el Soberano se separa en dos mitades y se deshace en sal.' },
        { who: 'laurent', text: 'He dicho que yo no fallo.' },
        { who: 'sis', text: '[NIVEL 8. SINCRONIZACIÓN: {sync} %]' },
      ],
    },
    despues: {
      t: 'talk', next: 'fuera',
      lines: [
        { who: 'adri', text: 'Eh, campeón. ¿Sigues teniendo manos o te tengo que cortar el filete?' },
        { who: 'pol', text: 'Ese chispazo no ha salido de los guanteletes. Ha salido de dentro. Y me ha quemado como el infierno. ¿Qué mierda tengo en el cuerpo?' },
        { who: 'adri', text: 'Primero salimos de aquí. Luego te cuento todo lo que sé. Te lo prometo.' },
        { who: 'laurent', text: 'Buena caída desde el techo. Has aprendido rápido lo de las líneas rectas.' },
        { who: 'adri', m: 1, text: 'Tú casi me partes las costillas para enseñármelo. Ah, un detalle: tu portal se ha hundido. Vas a tener que salir por el nuestro.' },
        { who: 'laurent', text: 'Qué inconveniente.' },
      ],
    },

    // ===== 12 · Fuera =====
    fuera: {
      t: 'talk', bg: 'h_poligono', next: 'playa',
      lines: [
        { text: 'Luz de día. Viento. Elena espera con dos furgonetas y la carpeta de siempre.' },
        { who: 'adri', m: 1, text: 'Inspectora. Traemos visita. Y me parece que va a necesitar una carpeta mucho más gorda.' },
        { who: 'elena', text: 'Señor Laurent. Qué curioso, verlo salir de un portal de la Asociación. ¿Se ha perdido buscando el baño?' },
        { who: 'laurent', m: 1, text: 'Un lamentable accidente dimensional, inspectora.' },
        { who: 'marc', m: 2, text: '¿Y esto? ¿También es un accidente? Lleva el logo de tu gremio grabado a láser.' },
        { text: 'Marc deja caer la baliza rota a los pies de Elena.' },
        { if: (s) => !!s.flags.pin, who: 'elena', m: 1, text: 'Un pin en Sants y una baliza en Tarragona. Mire, ya casi tengo la colección.' },
        { who: 'elena', m: 2, text: 'Quedan ustedes retenidos.' },
        { who: 'laurent', text: 'Cuarenta y ocho horas, {formal}. Es lo que tardarán mis abogados. Aprovéchalas… y aprende a cubrirte el costado izquierdo. La próxima vez no habrá un monstruo que te salve.' },
        { who: 'adri', text: 'Qué majo eres dando consejos. El café de comisaría está malísimo, por cierto.' },
        { who: 'elena', text: 'Tiene razón en una cosa: el lunes estará en la calle. Pero la baliza se queda conmigo. Iros a casa. Y {yo}… gracias.' },
      ],
    },
    playa: {
      t: 'talk', bg: 'h_playa',
      lines: [
        { text: 'Playa de la Nova Icària, media tarde. Frío y sol. Pol lleva los brazos vendados hasta el codo y no ha hecho un chiste en todo el viaje.' },
        { who: 'pol', text: 'Me dijiste que me lo contarías. Y no me vengas con lo del doble despertar.' },
        { if: (s) => !!s.flags.polsabe, who: 'pol', text: 'Lo de que «me salpicó algo». Entero, esta vez.' },
        { text: 'La consola parpadea en la esquina. No le gusta lo que estás a punto de hacer.' },
        { who: 'sis', text: '[ADVERTENCIA: INFORMACIÓN RESTRINGIDA]' },
      ],
      choices: [
        { label: 'Empezar por el principio', hint: 'El cristal, la consola, todo', to: 'verdad' },
        { label: 'Empezar pidiéndole perdón', hint: 'Lo suyo es culpa tuya', fx: { trust: { pol: 1 }, flag: 'perdon' }, to: 'verdad' },
      ],
    },
    verdad: {
      t: 'talk', enter: { sync: -0.6 }, next: 'plan',
      lines: [
        { if: (s) => !!s.flags.perdon, who: 'adri', text: 'Antes de nada: perdóname. Lo que tienes en los brazos es por mí.' },
        { who: 'adri', text: 'No me interrumpas hasta que acabe, porque vas a pensar que me he vuelto loco.' },
        { text: 'Se lo cuentas. El cristal, las letras que solo ves tú, los niveles, el andén vacío, la mano que se movió sola. Las olas van y vienen. Pol no te interrumpe ni una vez.' },
        { who: 'pol', text: 'Joder… O sea, que tienes un virus en la cabeza que te sube de nivel. Y que quiere usarte de muñeco.' },
        { who: 'adri', text: 'Básicamente. Y en el Poblenou, cuando absorbí aquello, tú estabas al lado. Hoy he visto un hilo igual dentro de tu maná.' },
        { who: 'pol', m: 2, text: '¿Me has… contagiado?' },
        { who: 'adri', text: 'No tienes consola ni nadie que te hable. Es como una esquirla. Los cazadores no suben de rango, Pol, nadie lo hace. Tú sí. Y si no aprendes a controlarlo, te quema.' },
        { who: 'sis', text: '[PROTOCOLO DE SECRETO VULNERADO. SINCRONIZACIÓN: −0,6 %]' },
        { who: 'pol', text: 'Eres un capullo integral por haberte callado tantos días.' },
        { who: 'pol', text: 'Y el único tío que me ha dicho la verdad a la cara desde que desperté.' },
      ],
    },
    plan: {
      t: 'talk', next: 'fin',
      lines: [
        { who: 'adri', text: '¿No estás acojonado?' },
        { who: 'pol', m: 1, text: 'Estoy cagado vivo. Por eso vamos a hacer un plan. Tres cosas.' },
        { who: 'pol', text: 'Una: alguien paga fortunas por esos cristales, así que habrá más. Los buscamos nosotros antes. Dos: ni una palabra a nadie, ni a la inspectora, hasta que sepamos qué es esto.' },
        { who: 'adri', text: 'Hecho. ¿Y la tercera?' },
        { who: 'pol', m: 1, text: 'La tercera es que el francés te ha dado una paliza de vergüenza. A partir del lunes, a las cinco y un minuto, entrenamos de verdad.' },
        { who: 'adri', m: 1, text: '¿Y tú qué ganas haciendo de entrenador personal?' },
        { who: 'pol', m: 1, text: 'Verle la cara a Laurent cuando le devuelvas la patada. Y asegurarme de que sigues vivo para pagar las birras.' },
        { who: 'adri', m: 1, text: 'Hoy invitas tú a unas bravas. Yo tengo que comprar pizzas sin piña o me echan de casa.' },
        { text: 'En la tele del chiringuito hablan de la isla de Jeju. Cuarta incursión, los mejores cazadores de Corea, un país entero mirando. Nadie en la playa le hace mucho caso.' },
        { text: 'Tú tampoco. Estás mirando la esquina de tu ojo, donde el cursor lleva un rato parpadeando sin escribir nada.' },
      ],
    },
    fin: {
      t: 'end',
      text: ['A 412 milisegundos de distancia, algo ha terminado de leer el informe.', 'Y ha dejado de fijarse solo en {yo}.'],
    },
  },
};
