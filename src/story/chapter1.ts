// Capítulo 1 · El Portal Rojo del Poblenou.
// Diálogos adaptados al juego; los hechos son los de la historia.
import type { Chapter } from './types';

const hound = (level: number, mul = 1) => ({ def: 'lobo_colmillo', sprite: 'h_sabueso', name: 'Sabueso mutado', level, rank: 'D' as const, mul, element: null });
const reaper = (level: number, mul = 1) => ({ def: 'hormiga', sprite: 'h_segador', name: 'Segador de Caverna', level, rank: 'D' as const, mul, element: null });

export const CHAPTER_1: Chapter = {
  id: 'cap1',
  n: 1,
  title: 'El Portal Rojo del Poblenou',
  desc: 'Un martes de lluvia, un portal de rango D y cuatrocientos euros. ¿Qué puede salir mal?',
  start: 'lluvia',
  recap: (s) => [
    s.flags.clara ? 'Cubriste a Clara: te debe una.' : 'Dejaste a Clara sola y no se le ha olvidado.',
    s.flags.aviso ? 'Avisaste al grupo: Marc confía en ti.' : 'Callaste lo del núcleo: Laurent sabe que ocultas algo.',
    s.flags.pol ? 'Pol sabe que te ha pasado algo raro, y no va a presionarte.' : 'Pol sabe que mientes fatal.',
  ],
  nodes: {
    // ===== 1 · Un portal más =====
    lluvia: {
      t: 'talk', bg: 'h_calle', next: 'grupo',
      lines: [
        { text: 'Barcelona. Martes de diciembre, 19:30. Llueve como si alguien se hubiera dejado un grifo abierto en el Poblenou.' },
        { text: 'Hace dos horas y media estabas cerrando la jornada delante del portátil. Ahora estás delante de una nave industrial, con dos dagas de la Asociación al cinturón que no cortarían un fuet.' },
        { who: 'adri', m: 1, text: 'Cuatrocientos euros por una tarde. He tenido clientes que pagan menos y muerden más.' },
        { text: 'El portal gira dentro de la nave, azul y tranquilo. Un funcionario con chubasquero mira el medidor con cara de querer irse a casa.' },
        { text: '«Ciento ochenta puntos. Rango D estándar. Líder de incursión, Marc Soler. Tienen cuatro horas antes de que pidamos refuerzos. Entren.»' },
      ],
    },
    grupo: {
      t: 'talk', next: 'entrada',
      lines: [
        { text: 'Una mano enorme te cae en el hombro y casi te cambia de baldosa.' },
        { who: 'marc', m: 1, text: '¡Hombre, el niño de los ordenadores! Pensaba que hoy te habías quedado peleando con una impresora.' },
        { who: 'adri', m: 1, text: 'Si fuera una impresora vendría con armadura completa, Marc. Eso sí da miedo, no cuatro trasgos con garrotes.' },
        { who: 'nuria', m: 1, text: 'Yo soy Nuria. Curo. Mañana tengo examen a las ocho, así que si podéis sangrar poquito, os lo agradezco.' },
        { who: 'adri', m: 1, text: '{yo}. Yo mañana tengo reunión a las nueve, así que si puedo sangrar mucho y pillarme la baja, avísame.' },
        { who: 'clara', text: 'Clara. Arco.' },
        { text: 'No dice nada más. Parece que ya ha gastado el cupo del día.' },
        { text: 'Un hombre rubio, de abrigo negro impecable, os mira como quien revisa un coche de segunda mano.' },
        { who: 'laurent', m: 1, text: '¿La Asociación española sigue metiendo rangos E en portales D? Qué valientes. O qué desesperados.' },
        { who: 'adri', text: 'Las dos cosas. ¿Usted viene con la incursión o a vender el abrigo?' },
        { who: 'marc', text: 'Se acabó la charla. Yo delante, Nuria y Clara en el centro, y aquí nadie se hace el héroe. ¿Estamos? Pues adentro.' },
      ],
    },
    entrada: {
      t: 'talk', bg: 'h_cueva', next: 'pelea1',
      lines: [
        { text: 'Dentro, el aire sabe a metal. Una galería de roca baja en pendiente, iluminada por cristales incrustados en las paredes.' },
        { who: 'adri', text: 'Oye, Marc… ¿Los cristales de un portal D no son azules?' },
        { who: 'marc', text: 'Son azules.' },
        { who: 'adri', m: 2, text: 'Estos tienen vetas violetas. Y laten.' },
        { who: 'marc', text: 'Pues serán bonitos. Ojos al frente, que vienen.' },
      ],
    },
    pelea1: {
      t: 'fight', title: 'Un trámite', next: 'rojo',
      tip: 'Elige objetivo y ataca. «Puñalada» tiene mucho crítico; «Patada baja» puede aturdir. Debajo de cada enemigo verás qué va a hacer.',
      allies: () => ['marc', 'clara'],
      enemies: () => [{ def: 'goblin', level: 2, rank: 'E', element: null }, { def: 'goblin', level: 2, rank: 'E', element: null }, { def: 'goblin', level: 2, rank: 'E', element: null }],
    },

    // ===== 2 · Se vuelve rojo =====
    rojo: {
      t: 'talk', bg: 'h_roja', enter: { heal: 0.9 }, next: 'pelea2',
      lines: [
        { text: 'El último trasgo cae. Un tipo de chaqueta granate, al que todavía no habías oído hablar, se sacude los guanteletes.' },
        { who: 'pol', m: 1, text: '¿Ya está? He sudado más subiendo las escaleras de Urquinaona.' },
        { text: 'Entonces las vetas violetas laten. Una vez. Dos. Y la luz de la galería cambia de color. A vuestra espalda, la salida se tiñe de rojo.' },
        { who: 'laurent', m: 2, text: 'Merde… Esto no es un D.' },
        { who: 'marc', m: 2, text: '¡Portal rojo! ¡Formación cerrada! ¡Nuria, detrás de mí! ¡{yo}, flanco izquierdo, y no te separes ni un metro!' },
        { who: 'nuria', m: 2, text: 'No se abre. ¡Marc, la salida no se abre!' },
        { text: 'De la oscuridad salen sabuesos con demasiados dientes y cables de luz violeta asomando por el lomo.' },
        { who: 'pol', m: 1, text: '¡Eh, teclados! ¿Vas a quedarte mirando cómo me llevo todo el mérito o piensas sacar los cuchillos?' },
        { who: 'adri', m: 1, text: 'Estaba dejando que te lucieras, campeón. Alguien tiene que hacer de saco si Marc se cansa.' },
        { who: 'pol', m: 1, text: '¡Qué cabrón! ¡Pol! Me llamo Pol, por si te mueres antes de que te invite a una birra.' },
        { who: 'adri', m: 1, text: '{yo}. Y si te mueres tú, me quedo tus guanteletes.' },
        { text: 'A tu izquierda, el francés da un paso atrás. Solo uno. Y el flanco queda abierto justo delante de ti.' },
        { who: 'laurent', m: 1, text: 'Tu es sur le chemin, rang E.' },
      ],
    },
    pelea2: {
      t: 'fight', title: 'El flanco abierto', next: 'caida', hesitate: 0.35, cut: 3,
      tip: 'Son más fuertes que tú y aún no tienes callo: a veces te quedarás pensando y perderás el turno. Aguanta como puedas.',
      allies: () => ['clara'],
      enemies: () => [hound(6, 3), hound(6, 3)],
    },
    caida: {
      t: 'talk', next: 'sistema',
      lines: [
        { text: 'Izquierda o derecha. Cubrir a Clara o atacar. Tres opciones, cinco, ocho. Las ves todas y no eliges ninguna.' },
        { text: 'El sabueso elige por ti.' },
        { text: 'El golpe te abre el costado y te lanza contra un cristal enorme. Se parte. Detrás no hay roca: hay una grieta negra, llena de filamentos que se mueven.' },
        { text: 'Tu sangre los toca.' },
        { who: 'sis', text: '[CONEXIÓN EXTERIOR DETECTADA]' },
        { who: 'sis', text: '[COMPATIBILIDAD NEURAL: 94,2 %]\n[INSTALANDO… 12 %… 57 %… 100 %]' },
        { who: 'adri', m: 2, text: 'No me jodas. ¿Me estoy muriendo y me sale una consola?' },
        { who: 'sis', text: '[SISTEMA VINCULADO. MISIÓN DE EMERGENCIA: SOBREVIVE]\n[¿EJECUTAR? S/N]' },
        { who: 'adri', m: 2, text: 'Ejecuta, joder.' },
      ],
    },

    // ===== 3 · Error en tiempo de ejecución =====
    sistema: {
      t: 'talk',
      enter: { level: 2, stats: { fue: 11, agi: 16, vit: 10, int: 14, per: 15 }, learn: ['h_sobrecarga'], sync: 1.4, heal: 0.7 }, next: 'pelea3',
      lines: [
        { who: 'sis', text: '[NIVEL 2]\n[HABILIDAD DESBLOQUEADA: SOBRECARGA NEURONAL]' },
        { text: 'El mundo se frena. Ves caer una gota de agua. Ves tensarse los músculos del sabueso antes de que salte.' },
        { text: 'Y por primera vez en toda la noche, no hay ocho opciones. Hay una.' },
        { who: 'adri', m: 1, text: 'Vale. Esto sí lo sé leer.' },
      ],
    },
    pelea3: {
      t: 'fight', title: 'Error en tiempo de ejecución', next: 'nuria',
      tip: 'Usa «Sobrecarga Neuronal»: pegas más fuerte y ganas Impulso. Después activa el Impulso (⚡) y suelta «Puñalada».',
      allies: () => [],
      enemies: () => [hound(5, 2.4)],
    },

    // ===== 4 · Privilegios de usuario =====
    nuria: {
      t: 'talk', enter: { heal: 1 }, next: 'puntos',
      lines: [
        { text: 'El sabueso cae. Al fondo, Marc remata al último a golpe de escudo. Cuando se hace el silencio, todos te están mirando a ti.' },
        { who: 'pol', text: 'Vale, teclados… Me parece a mí que la Asociación se ha equivocado un poquito con tu placa de rango E.' },
        { who: 'nuria', m: 2, text: 'No te muevas. Ese bicho te ha abierto el costado y… Espera. ¿Te has tomado una poción sin que te viera?' },
        { who: 'adri', m: 1, text: 'Qué va. El estrés de los lunes en la oficina, que me ha hecho inmune al dolor.' },
        { who: 'laurent', m: 1, text: 'Un doble despertar en mitad de un portal rojo. Qué oportuno. Laurent, del gremio Croix d’Argent, de Lyon. Si salimos vivos, pásate por nuestra sede: la Asociación paga una miseria por los talentos… peculiares.' },
        { who: 'adri', text: 'Qué detalle. Justo después de dejarme vendido delante de un perro mutante. ¿Incluís seguro dental o solo puñaladas por la espalda?' },
        { who: 'pol', m: 2, text: 'Vuelve a abrir el flanco para cubrirte el culo, gabacho, y el próximo gancho no va a ser para un monstruo.' },
        { who: 'marc', m: 2, text: '¡Basta los dos! Estamos sellados, y por cada minuto de fuera aquí pasan veinticuatro. Nadie va a venir a tiempo. O cae el jefe, o no salimos.' },
        { text: 'Mientras Nuria termina de vendarte, la consola sigue ahí. Letras violetas y ámbar que solo ves tú.' },
        { who: 'sis', text: '[USUARIO ESTÁNDAR. PERMISOS: RESTRINGIDOS]\n[SINCRONIZACIÓN DE RECIPIENTE: {sync} %]' },
        { who: 'adri', text: '«Recipiente». Genial. Alguien me ha instalado un troyano en la columna vertebral.' },
      ],
    },
    puntos: {
      t: 'stats', next: 'charca',
      text: 'El Sistema te da puntos cada vez que subes de nivel. Agilidad te hace rápido y certero; Vitalidad te mantiene en pie; Inteligencia alimenta tu electricidad.',
    },

    // ===== 5 · Segadores de Caverna =====
    charca: {
      t: 'talk', bg: 'h_agua', enter: { learn: ['h_bioelectrica'] },
      lines: [
        { text: 'La galería desemboca en una caverna inundada. El agua os llega por los tobillos. Al otro lado, algo afila sus guadañas contra la piedra.' },
        { who: 'pol', text: 'Dime que eso son estalactitas.' },
        { who: 'clara', m: 2, text: 'Segadores. Tres.' },
        { who: 'marc', m: 2, text: '¡Son casi de rango C! ¡Que no nos rodeen!' },
        { text: 'Te hormiguean los dedos. Una chispa salta de tu mano a la daga, y de la daga al agua. El Segador más cercano da un respingo.' },
        { who: 'sis', text: '[AFINIDAD BIOELÉCTRICA: ACTIVA]' },
        { who: 'adri', m: 1, text: '¡Pol! ¡Cuando se queden quietos, pártele la cabeza por la junta del cuello!' },
        { who: 'pol', m: 2, text: '¡¿Y cómo coño quieres que se queden quietos?!' },
        { who: 'adri', m: 1, text: '¡Con física básica! ¡Que nadie pise mi charco!' },
        { text: 'Uno de los Segadores se desvía. Va directo a por Clara, que está recargando.' },
      ],
      choices: [
        { label: 'Cubrir a Clara', hint: 'Los tres Segadores siguen en pie, pero ella pelea a tu lado', fx: { sync: -0.3, trust: { clara: 1 }, flag: 'clara' }, to: 'cubrir' },
        { label: 'Atacar primero', hint: 'Matas a uno antes de empezar. Clara se las apaña sola', fx: { sync: 0.4 }, to: 'atacar' },
      ],
    },
    cubrir: {
      t: 'talk', next: 'pelea5',
      lines: [
        { text: 'Llegas antes que la guadaña. Por poco. La hoja te arranca un trozo de manga en vez de la cabeza de Clara.' },
        { who: 'clara', m: 2, text: '…Gracias.' },
        { who: 'adri', m: 1, text: '¡Dos palabras más y hacemos una conversación!' },
        { who: 'sis', text: '[ACCIÓN INEFICIENTE. SINCRONIZACIÓN: −0,3 %]' },
        { who: 'adri', text: 'Pues acostúmbrate.' },
      ],
    },
    atacar: {
      t: 'talk', next: 'pelea5',
      lines: [
        { text: 'Vas a por el que te da la espalda. Limpio, rápido, frío. Cae sin entender qué ha pasado.' },
        { text: 'Detrás de ti, Clara rueda por el agua y esquiva la guadaña ella sola. Se levanta con un corte en la mejilla y te mira. No dice nada. Como siempre, pero distinto.' },
        { who: 'sis', text: '[ACCIÓN EFICIENTE. SINCRONIZACIÓN: +0,4 %]' },
      ],
    },
    pelea5: {
      t: 'fight', title: 'El agua conduce', next: 'remate', status: 'mojado',
      tip: 'Los Segadores están empapados: usa «Afinidad Bioeléctrica» y la descarga saltará a todos.',
      allies: (s) => (s.flags.clara ? ['pol', 'clara'] : ['pol']),
      enemies: (s) => (s.flags.clara ? [reaper(5, 2.2), reaper(5, 2.2), reaper(5, 2.2)] : [reaper(5, 2.2), reaper(5, 2.2)]),
    },

    // ===== 6 · La misión =====
    remate: {
      t: 'talk', enter: { level: 3, heal: 0.8 }, next: 'mision',
      lines: [
        { text: 'El último Segador se queda rígido, echando humo. Pol le revienta la cabeza de un derechazo, mira el cadáver y luego te mira a ti.' },
        { who: 'pol', m: 1, text: '¡Hostia puta! ¡Eso ha sido sucio, cabrón! ¡Me encanta!' },
        { who: 'adri', m: 1, text: 'He mirado qué estaba enchufado y lo he enchufado más.' },
        { who: 'laurent', text: 'Maná eléctrico, reflejos de rango C y lectura táctica. No eres un rang E. Y tu firma ni siquiera se estabiliza: está cambiando mientras peleas.' },
        { who: 'adri', text: '¿Algún problema, inspector? Porque acabo de salvarle el cuello a gente que tú decidiste ignorar.' },
        { who: 'laurent', m: 1, text: 'Al contrario. Mi gremio sabe cómo esconder… anomalías. Piénsalo.' },
        { who: 'sis', text: '[NIVEL 3]' },
      ],
    },
    mision: {
      t: 'talk',
      lines: [
        { who: 'sis', text: '[MISIÓN: ABSORBE LA ESENCIA DE LA SONDA ALOJADA EN EL NÚCLEO DEL PORTAL]' },
        { who: 'sis', text: '[SI OTRO DESTRUYE EL NÚCLEO, EL USUARIO MORIRÁ]' },
        { who: 'sis', text: '[LOS TESTIGOS PRESCINDIBLES NO REQUIEREN PRESERVACIÓN]' },
        { text: 'Lo lees dos veces. Los testigos. Marc. Nuria. Clara. Pol. Hasta el francés.' },
        { who: 'adri', m: 2, text: 'Ni de coña. Aquí no se queda atrás nadie. ¿Me oyes? Nadie.' },
        { who: 'sis', text: '[COMENTARIO REGISTRADO]' },
        { who: 'marc', text: 'Paramos un momento y vamos a por el jefe. Chaval, tienes mala cara. ¿Algo que decir?' },
      ],
      choices: [
        { label: 'Avisar al grupo', hint: 'El núcleo es raro: que nadie lo toque sin pensar', fx: { sync: -0.2, trust: { marc: 1, nuria: 1 }, flag: 'aviso' }, to: 'avisar' },
        { label: 'Callártelo', hint: '«Nada, cansancio». Laurent toma nota', fx: { sync: 0.3, trust: { laurent: -1 }, flag: 'sospecha' }, to: 'callar' },
      ],
    },
    avisar: {
      t: 'talk', next: 'descanso',
      lines: [
        { who: 'adri', text: 'El núcleo de este sitio no es normal. No sé explicarlo, pero dejad que me acerque yo primero.' },
        { who: 'marc', text: 'Un rango E que pide ir primero. O eres idiota o sabes algo.' },
        { who: 'adri', m: 1, text: 'Se puede ser las dos cosas. Pregunta en mi oficina.' },
        { who: 'marc', m: 1, text: '…Vale. Entramos cerrados y con los escudos arriba. Y tú no te separes de mí.' },
      ],
    },
    callar: {
      t: 'talk', next: 'descanso',
      lines: [
        { who: 'adri', m: 1, text: 'Nada, cansancio. Llevo desde las ocho sentado y ahora esto.' },
        { who: 'marc', text: 'Pues respira. Te quiero entero ahí dentro.' },
        { who: 'laurent', m: 1, text: 'Sí. Respira.' },
        { text: 'Marc se lo ha tragado. Laurent no.' },
      ],
    },

    // ===== 7 · Latencia =====
    descanso: {
      t: 'rest', bg: 'h_roja', enter: { heal: 1 }, party: ['pol', 'nuria', 'clara'], next: 'puerta', nextLabel: 'Ir a por el jefe',
      text: 'Un hueco seco entre las rocas. Marc hace guardia. Hay tiempo para poco, pero hay tiempo.',
      topics: [
        { label: 'Hablar con Pol', hint: 'Se ha sentado a tu lado sin pedir permiso', to: 'pol' },
        { label: 'Hablar con Nuria', hint: 'Cuenta vendas y repasa apuntes', to: 'nuria2' },
        { label: 'Hablar con Clara', hint: 'Revisa sus flechas', to: 'clara2' },
        { label: 'Probar la consola', hint: 'Si tiene línea de comandos, tiene fallos', to: 'consola' },
      ],
    },
    pol: {
      t: 'talk',
      lines: [
        { who: 'pol', text: 'Bebe, teclados. Estás más pálido que un vampiro en el metro.' },
        { who: 'adri', m: 1, text: 'Gracias. ¿Y tu brazo? Ese bicho casi te deja comiendo sopa con pajita.' },
        { who: 'pol', text: 'Un rasguño. Lo que me jode son los guanteletes: tres meses de incursiones en Tarragona me costaron.' },
        { who: 'pol', text: 'Hace un año estuve en un gremio mediano de aquí. Me prometieron equipo, entrenadores y futuro. ¿Sabes para qué me usaban? De escudo de carne.' },
        { who: 'pol', m: 2, text: 'Un día el jefe de incursión dejó tirado a un sanador para salvar el botín. Le partí la nariz. Al jefe, no al sanador.' },
        { who: 'adri', m: 1, text: 'Menos mal que lo aclaras.' },
        { who: 'pol', text: 'Y ahora no me contrata ni Dios. El gabacho ese es el mismo tipo de buitre, pero con mejor colonia.' },
        { who: 'pol', text: 'Oye. Tú al principio dabas pena, con cariño. ¿Qué te ha pasado?' },
      ],
      choices: [
        { label: 'Insinuar la verdad', hint: '«Me ha pasado algo raro y todavía no sé qué es»', fx: { sync: -0.3, trust: { pol: 2 }, flag: 'pol' }, to: 'pol_verdad' },
        { label: 'Tirar de humor', hint: '«Tres cafés y miedo a morir»', fx: { trust: { pol: 1 } }, to: 'pol_humor' },
      ],
    },
    pol_verdad: {
      t: 'talk', next: 'descanso_b',
      lines: [
        { who: 'adri', text: 'Cuando me estampé contra aquel cristal, algo cambió. No sé qué es. Cuando sepa explicarlo sin parecer un loco, serás el primero.' },
        { who: 'pol', text: '…Vale.' },
        { who: 'adri', text: '¿Vale y ya está?' },
        { who: 'pol', m: 1, text: 'Mientras no te conviertas en uno de ellos y me cubras cuando me lance a lo loco, por mí como si escupes rayos por las orejas.' },
        { who: 'adri', m: 1, text: 'Trato hecho. Aunque lo de lanzarte a lo loco podríamos ir reduciéndolo, que Nuria no da abasto.' },
        { who: 'pol', m: 1, text: 'Ni de coña. Y las birras las pagas tú.' },
      ],
    },
    pol_humor: {
      t: 'talk', next: 'descanso_b',
      lines: [
        { who: 'adri', m: 1, text: 'Tres cafés y miedo a morir. Es una combinación infravalorada.' },
        { who: 'pol', m: 1, text: 'Ja. Vale, no me lo cuentes. Pero mientes fatal, teclados.' },
        { who: 'pol', text: 'Hoy has salvado a la enfermera, así que te debo una. Salimos los dos de aquí y me invitas a una birra.' },
        { who: 'adri', m: 1, text: '¿Me la debes tú y la pago yo?' },
        { who: 'pol', m: 1, text: 'Exacto. Lo has pillado a la primera.' },
      ],
    },
    nuria2: {
      t: 'talk', next: 'descanso_b',
      lines: [
        { who: 'nuria', text: 'Estudio enfermería por las mañanas. La magia cierra heridas, pero no te dice qué hay debajo.' },
        { who: 'nuria', m: 2, text: 'Y debajo de la tuya no había nada, {yo}. Ni cicatriz. Eso no lo he hecho yo.' },
        { who: 'adri', text: '¿Vas a decírselo a alguien?' },
        { who: 'nuria', m: 1, text: 'Mañana tengo examen. No me da la vida para informes.' },
        { who: 'adri', m: 1, text: 'Si salimos de esta, te hago yo los esquemas. En colores.' },
      ],
    },
    clara2: {
      t: 'talk', next: 'descanso_b',
      lines: [
        { if: (s) => !!s.flags.clara, who: 'clara', text: 'Lo de antes. Nadie se había puesto delante. Nunca.' },
        { if: (s) => !!s.flags.clara, who: 'adri', text: 'Tú disparas mejor que yo. Me sale a cuenta.' },
        { if: (s) => !!s.flags.clara, text: 'Clara casi sonríe. Dura medio segundo, pero lo has visto.' },
        { if: (s) => !s.flags.clara, who: 'clara', text: 'Me quedan nueve flechas.' },
        { if: (s) => !s.flags.clara, who: 'adri', text: 'Oye, antes, en el agua…' },
        { if: (s) => !s.flags.clara, who: 'clara', text: 'Nueve flechas.' },
        { if: (s) => !s.flags.clara, text: 'La conversación ha terminado. Te la has ganado.' },
      ],
    },
    consola: {
      t: 'talk', next: 'descanso_b',
      lines: [
        { who: 'adri', text: 'A ver qué eres. «status --verbose».' },
        { who: 'sis', text: '> status --verbose\n[COMANDO NO DISPONIBLE PARA SU PERFIL]' },
        { who: 'adri', m: 1, text: '«sudo».' },
        { who: 'sis', text: '> sudo\n[ACCESO DENEGADO. EL INCIDENTE SERÁ REGISTRADO]' },
        { who: 'adri', m: 1, text: 'Ese mensaje me lo sé. Una más: «ping».' },
        { who: 'sis', text: '> ping administrador\n[RESPUESTA EN 412 MS]' },
        { text: 'Cuatrocientos doce milisegundos. Lo pruebas tres veces. Siempre igual.' },
        { who: 'adri', m: 1, text: 'Tienes latencia. Estás lejísimos, y todo lo que ves de mí lo ves tarde.' },
        { who: 'pol', text: '¿Se puede saber por qué le sonríes a la nada? Me estás dando casi tanto mal rollo como el francés.' },
        { who: 'adri', m: 1, text: 'Estaba comprobando si me funciona todavía la cabeza.' },
      ],
    },
    descanso_b: {
      t: 'rest', bg: 'h_roja', party: ['pol', 'nuria', 'clara'], next: 'puerta', nextLabel: 'Ir a por el jefe',
      text: 'Marc sigue de guardia. Cuando estés listo, se levanta el campamento.',
      topics: [
        { label: 'Hablar con Pol', hint: 'Se ha sentado a tu lado sin pedir permiso', to: 'pol' },
        { label: 'Hablar con Nuria', hint: 'Cuenta vendas y repasa apuntes', to: 'nuria2' },
        { label: 'Hablar con Clara', hint: 'Revisa sus flechas', to: 'clara2' },
        { label: 'Probar la consola', hint: 'Si tiene línea de comandos, tiene fallos', to: 'consola' },
      ],
    },

    // ===== 8 · Centinela de Hierro =====
    puerta: {
      t: 'talk', bg: 'h_forja', enter: { learn: ['h_lectura'] }, next: 'jefe',
      lines: [
        { text: 'La sala del jefe parece una fundición abandonada. En el centro, de rodillas, hay una armadura de cuatro metros. En el pecho le late un cristal violeta.' },
        { text: 'La armadura levanta la cabeza.' },
        { who: 'marc', m: 2, text: '¡Centinela de Hierro! ¡Nuria, Clara, pegadas a la pared! ¡Pol, derecha! ¡Laurent, flanquea!' },
        { if: (s) => !!s.flags.aviso, who: 'marc', m: 2, text: '¡Escudos arriba, como hemos dicho! ¡Y dejad que el chaval se acerque!' },
        { who: 'pol', m: 2, text: '¡Le he dado de lleno y ese cabrón se cura solo!' },
        { who: 'laurent', text: 'El cristal es su batería. Si lo rompo, el gólem caerá. Entretenlo, Tanque.' },
        { text: 'Si lo rompe, tú caes con él. Y entonces lo ves: bajo el metal corren líneas de luz, de nodo a nodo, como el cableado de un edificio viejo.' },
        { who: 'sis', text: '[HABILIDAD DESBLOQUEADA: LECTURA DE FLUJO]' },
        { who: 'adri', m: 2, text: '¡Marc, aguanta! ¡Pol, prepárate para reventarle el pecho cuando se apague!' },
        { who: 'pol', m: 2, text: '¡¿Y tú qué coño vas a hacer?!' },
        { who: 'adri', m: 1, text: '¡Desenchufarlo!' },
      ],
    },
    jefe: {
      t: 'fight', title: 'Centinela de Hierro', next: 'desenchufado',
      tip: 'Golpea sus nodos con «Lectura de Flujo» hasta romperle la guardia. Cuando cargue «Pulso de fundición», rómpesela o defiéndete.',
      allies: () => ['marc', 'pol'],
      enemies: () => [{ def: 'jefe_caballero', sprite: 'h_centinela', name: 'Centinela de Hierro', level: 8, rank: 'D', mul: 1.2, boss: true, story: true, element: null, kit: 'centinela' }],
      shield: (s) => (s.flags.aviso ? 0.25 : 0),
    },
    desenchufado: {
      t: 'talk', enter: { heal: 0.6, breakWeapon: true }, next: 'cristal',
      lines: [
        { text: 'Hundes una de las dagas en el último nodo y sueltas todo el maná que te queda. La hoja se funde. Las líneas de luz se apagan una a una, como un barrio entero quedándose sin corriente.' },
        { who: 'adri', m: 2, text: '¡POL, AHORA!' },
        { text: 'Pol ya está en el aire. El puñetazo hunde el pecho del Centinela hasta la espalda.' },
        { who: 'pol', m: 1, text: '¡Y a dormir!' },
      ],
    },

    // ===== 9 · El cristal =====
    cristal: {
      t: 'talk',
      lines: [
        { text: 'El pecho de la armadura se abre. El cristal violeta flota en medio de la sala, latiendo al mismo ritmo que tu pulso.' },
        { text: 'Una sombra negra te adelanta. Laurent ya ha desenvainado, y no apunta al Centinela.' },
        { who: 'adri', m: 2, text: '¡Quieto, gabacho!' },
        { if: (s) => !!s.flags.sospecha, who: 'laurent', text: 'Antes has mentido. No sé en qué, pero lo averiguaré cuando esté roto.' },
        { if: (s) => !!s.flags.aviso, who: 'marc', m: 2, text: '¡Laurent! ¡Hemos dicho que el chaval primero!' },
        { who: 'laurent', m: 2, text: '¡Si no rompemos el núcleo, el portal no se abrirá! ¡Apártate, rang E!' },
        { text: 'Es más fuerte que tú. Es más rápido que tú. Te queda una daga, y ves por dónde va a pasar su hoja.' },
      ],
      choices: [
        { label: 'Desviar su espada', hint: 'Solo lo justo para llegar al cristal', to: 'absorber' },
        { label: 'Aprovechar los 412 ms', hint: 'Moverte en el hueco en el que nadie te vigila', fx: { flag: 'latencia' }, to: 'absorber' },
      ],
    },
    absorber: {
      t: 'talk', enter: { level: 5, sync: 6.8, learn: ['h_conduccion'], heal: 1 }, next: 'discrepancia',
      lines: [
        { if: (s) => !!s.flags.latencia, text: 'Cuatrocientos doce milisegundos. Te mueves dentro de ese hueco, donde ni el Sistema ni Laurent te esperan.' },
        { text: 'Lanzas tu última daga. No a él: a su espada. La hoja se desvía un palmo, y un palmo basta.' },
        { text: 'Cierras los dedos alrededor del cristal.' },
        { who: 'sis', text: '[ESENCIA DE LA SONDA ABSORBIDA]\n[SINCRONIZACIÓN: {sync} %]' },
        { who: 'sis', text: '[NIVEL 5. HABILIDAD DESBLOQUEADA: CONDUCCIÓN FORZADA]' },
        { who: 'pol', m: 1, text: 'Tío… Te acabas de cargar un bicho de rango C con dos cuchillos del chino. Si vuelves a decirme que eres rango E, te meto una hostia yo mismo.' },
        { who: 'adri', m: 1, text: 'Me debes unas birras, Pol. Y unas dagas nuevas.' },
      ],
    },
    discrepancia: {
      t: 'talk', next: 'fuera',
      lines: [
        { who: 'sis', text: '[NOTA DEL ADMINISTRADOR: DISCREPANCIA DETECTADA]' },
        { who: 'sis', text: '[TESTIGOS PREVISTOS CON VIDA: 0. TESTIGOS CON VIDA: 5]' },
        { who: 'adri', m: 1, text: 'Apúntatelo bien, que lo vas a ver más veces.' },
        { who: 'laurent', text: 'Has absorbido un núcleo con las manos desnudas. Eso no es un doble despertar. Es algo que no existe en ningún registro.' },
        { who: 'adri', text: '¿Ah, sí? Pues qué pena que no lleves cámara, porque nadie te lo va a creer.' },
        { who: 'laurent', m: 1, text: 'No necesito que me crean en España. Solo que me escuchen en Lyon. Nos veremos muy pronto, rang E.' },
      ],
    },

    // ===== 10 · Fuera =====
    fuera: {
      t: 'talk', bg: 'h_calle', next: 'fin',
      lines: [
        { text: 'El portal os escupe a la lluvia del Poblenou. Nunca te había gustado tanto mojarte.' },
        { who: 'nuria', m: 1, text: 'Estamos todos. ¡Estamos todos! ¿Alguien sabe qué hora es? Que tengo examen.' },
        { if: (s) => !!s.flags.clara, who: 'clara', m: 1, text: '{yo}. Te debo una.' },
        { who: 'pol', text: 'Qué asco de tío, el francés. ¿De verdad crees que irá con el cuento a su gremio?' },
        { who: 'adri', m: 1, text: 'Seguro. Pero mañana a las nueve tengo reunión de equipo y todavía no he arreglado el error en producción. Los problemas, por orden.' },
        { text: 'Unos faros barren la calle. Dos furgonetas negras cortan la salida. Baja una mujer con gabardina, coleta tirante y cara de llevar tres días sin dormir.' },
        { who: 'elena', m: 2, text: 'Inspectora Morales, División de Vigilancia. Que nadie se mueva.' },
        { text: 'Mira a Marc. A Nuria. A Pol. Y cuando llega a ti, se detiene.' },
        { who: 'elena', text: 'Un portal rojo, seis entradas y seis salidas. Eso no pasa nunca. ¿Quién me lo explica?' },
      ],
    },
    fin: {
      t: 'end',
      text: ['Ha entrado un cazador de rango E.', 'Ha salido otra cosa, y alguien muy lejos ha tomado nota.'],
    },
  },
};
