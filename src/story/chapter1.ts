// Capítulo 1 · El Portal Rojo del Poblenou (prólogo, capítulos 1-3 e interludio de la Biblia).
// Diálogos escritos para el juego a partir de los resúmenes; los hechos son los de la historia.
import type { Chapter } from './types';

const hound = (level: number, mul = 1) => ({ def: 'lobo_colmillo', name: 'Sabueso mutado', level, rank: 'D' as const, mul, element: null });
const reaper = (level: number, mul = 1) => ({ def: 'hormiga', name: 'Segador de Caverna', level, rank: 'D' as const, mul, element: null });

export const CHAPTER_1: Chapter = {
  id: 'cap1',
  n: 1,
  title: 'El Portal Rojo del Poblenou',
  desc: 'Un martes de lluvia, un portal de rango D y cuatrocientos euros. ¿Qué puede salir mal?',
  start: 'lluvia',
  nodes: {
    // ===== 1 · Un portal más =====
    lluvia: {
      t: 'talk', bg: 'h_calle', next: 'grupo',
      lines: [
        { text: 'Barcelona. Martes de diciembre, 19:30. Llueve como si alguien se hubiera dejado un grifo abierto en el Poblenou.' },
        { text: 'Hace dos horas y media estabas cerrando la jornada delante del portátil. Ahora estás delante de una nave industrial con una daga de la Asociación en el cinturón.' },
        { who: 'adri', text: 'Cuatrocientos euros por una tarde. Cuatrocientos. Peores clientes he tenido.' },
        { text: 'El portal gira dentro de la nave, azul y tranquilo. Rango D. Un trámite.' },
      ],
    },
    grupo: {
      t: 'talk', next: 'entrada',
      lines: [
        { who: 'marc', text: 'A ver, escuchadme. Soy Marc, llevo la incursión. Yo delante, la sanadora detrás y nadie se hace el héroe. ¿Estamos?' },
        { who: 'nuria', text: 'Nuria. Curo. Mañana tengo examen a las ocho, así que si podéis sangrar poco, os lo agradezco.' },
        { who: 'clara', text: 'Clara. Arco.' },
        { text: 'Clara no dice nada más. Parece que ya ha gastado el cupo del día.' },
        { who: 'adri', text: 'Adri. Asesino, rango E. De día arreglo webs. De noche, por lo visto, tampoco duermo.' },
        { who: 'pol', text: '¿Webs? ¿Nos han mandado a un teclados?' },
        { who: 'adri', text: 'Y a ti te han mandado sin planchar. Estamos todos haciendo un esfuerzo.' },
        { text: 'El de la chaqueta raída suelta una carcajada. Se llama Pol y pega puñetazos para vivir.' },
        { who: 'laurent', text: '¿Hemos terminado con las presentaciones? Laurent Moreau. Croix d’Argent. Procurad no estorbar.' },
        { who: 'adri', text: 'Encantador. ¿Viene así de fábrica o es un extra?' },
      ],
    },
    entrada: {
      t: 'talk', bg: 'h_cueva', next: 'pelea1',
      lines: [
        { text: 'Dentro, el aire sabe a metal. Una galería de roca baja en pendiente, iluminada por cristales incrustados en las paredes.' },
        { who: 'adri', text: '¿Los cristales de un portal D no son azules?' },
        { who: 'marc', text: 'Son azules.' },
        { who: 'adri', text: 'Estos tienen vetas violetas.' },
        { who: 'marc', text: 'Pues serán bonitos. Atentos, que vienen.' },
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
        { who: 'pol', text: '¿Ya está? He sudado más subiendo del metro.' },
        { text: 'Entonces las vetas violetas laten. Una vez. Dos. Y la luz de la galería cambia de color.' },
        { text: 'A vuestra espalda, la salida se tiñe de rojo.' },
        { who: 'marc', text: 'Portal rojo. ¡Es un portal rojo! ¡En formación, ya!' },
        { who: 'nuria', text: 'No se abre. Marc, la salida no se abre.' },
        { text: 'De la oscuridad salen gruñidos. Los sabuesos tienen demasiados dientes y la piel abierta en grietas violetas.' },
        { who: 'marc', text: '¡Laurent, cierra la izquierda!' },
        { who: 'laurent', text: 'La izquierda no me interesa.' },
        { text: 'Laurent da un paso atrás. Solo uno. Y el flanco queda abierto justo delante de ti.' },
      ],
    },
    pelea2: {
      t: 'fight', title: 'El flanco abierto', next: 'caida', hesitate: 0.35, cut: 3,
      tip: 'Son más fuertes que tú y Adri aún no tiene callo: a veces se queda pensando y pierde el turno. Aguanta como puedas.',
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
        { who: 'sis', text: '[ERROR EN TIEMPO DE EJECUCIÓN]' },
        { who: 'sis', text: '[RECIPIENTE COMPATIBLE LOCALIZADO]' },
        { who: 'sis', text: '[INSTALANDO… 12 %… 57 %… 100 %]' },
        { who: 'adri', text: '¿Me estoy muriendo y me sale una consola?' },
      ],
    },

    // ===== 3 · Error en tiempo de ejecución =====
    sistema: {
      t: 'talk',
      enter: { level: 2, stats: { fue: 11, agi: 16, vit: 10, int: 14, per: 15 }, learn: ['h_sobrecarga'], sync: 1.4, heal: 0.7 }, next: 'pelea3',
      lines: [
        { who: 'sis', text: '[BIENVENIDO, USUARIO. NIVEL 2]' },
        { who: 'sis', text: '[HABILIDAD DESBLOQUEADA: SOBRECARGA NEURONAL]' },
        { text: 'El mundo se frena. Ves caer una gota de agua. Ves tensarse los músculos del sabueso antes de que salte.' },
        { text: 'Y por primera vez en toda la noche, no hay ocho opciones. Hay una.' },
        { who: 'adri', text: 'Vale. Esto sí lo sé leer.' },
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
        { text: 'El sabueso cae. Al fondo, Marc remata al último a golpe de escudo. Nadie ha visto bien lo que has hecho. Casi nadie.' },
        { who: 'nuria', text: 'Quieto. Que te estés quieto. Tenías el costado abierto… ¿Cómo que «tenías»?' },
        { who: 'adri', text: 'Buenos genes. Mi madre hace mucho pollo al horno.' },
        { who: 'nuria', text: 'Ya. Pues dale las gracias a tu madre y no te muevas.' },
        { who: 'marc', text: 'Salida sellada. Y el reloj va loco: por cada minuto de fuera, aquí pasan veinticuatro. Nadie va a venir a tiempo.' },
        { text: 'Mientras Nuria trabaja, la consola sigue ahí. Letras violetas y ámbar que solo ves tú.' },
        { who: 'sis', text: '[USUARIO ESTÁNDAR. PERMISOS: RESTRINGIDOS]' },
        { who: 'sis', text: '[SINCRONIZACIÓN DE RECIPIENTE: 1,4 %]' },
        { who: 'adri', text: '«Recipiente». Qué palabra más tranquilizadora.' },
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
        { who: 'clara', text: 'Segadores. Tres.' },
        { text: 'Te hormiguean los dedos. Una chispa salta de tu mano a la daga, y de la daga al agua. El Segador más cercano da un respingo.' },
        { who: 'sis', text: '[AFINIDAD BIOELÉCTRICA: ACTIVA]' },
        { who: 'adri', text: 'El agua conduce. ¡Que nadie toque el agua! Bueno, que nadie se acerque a la mía.' },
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
        { who: 'clara', text: '…Gracias.' },
        { who: 'adri', text: '¡Dos palabras más y hacemos una conversación!' },
        { who: 'sis', text: '[ACCIÓN INEFICIENTE. SINCRONIZACIÓN: −0,3 %]' },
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
        { text: 'El último Segador se queda rígido, echando humo. Pol le revienta la cabeza de un derechazo y luego se mira el puño.' },
        { who: 'pol', text: 'Oye, teclados. ¿Qué le has hecho al agua?' },
        { who: 'adri', text: 'He mirado qué estaba enchufado.' },
        { who: 'laurent', text: 'Curioso. Hace un rato tu firma de maná era la de un rang E. Ahora no para de cambiar.' },
        { who: 'adri', text: 'Es la humedad. A mí también se me encrespa.' },
        { text: 'Laurent no se ríe. Se aparta, pero ya no te quita los ojos de encima.' },
        { who: 'sis', text: '[NIVEL 3]' },
      ],
    },
    mision: {
      t: 'talk',
      lines: [
        { who: 'sis', text: '[MISIÓN: ABSORBE LA ESENCIA DE LA SONDA ALOJADA EN EL NÚCLEO DEL PORTAL]' },
        { who: 'sis', text: '[SI OTRO DESTRUYE EL NÚCLEO, EL USUARIO MORIRÁ]' },
        { who: 'sis', text: '[NOTA DEL ADMINISTRADOR: LOS TESTIGOS SON PRESCINDIBLES]' },
        { text: 'Lo lees dos veces. Los testigos. Marc. Nuria. Clara. Pol. Hasta el francés.' },
        { who: 'adri', text: 'Nadie se queda atrás. ¿Me oyes, administrador? Nadie.' },
        { who: 'sis', text: '[COMENTARIO REGISTRADO]' },
        { who: 'marc', text: 'Descansamos un momento y vamos a por el jefe. Chaval, tienes mala cara. ¿Algo que decir?' },
      ],
      choices: [
        { label: 'Avisar al grupo', hint: 'El núcleo es raro: que nadie lo toque sin pensar', fx: { sync: -0.2, trust: { marc: 1, nuria: 1 }, flag: 'aviso' }, to: 'avisar' },
        { label: 'Callártelo', hint: '«Nada, cansancio». Laurent toma nota', fx: { sync: 0.3, trust: { laurent: -1 }, flag: 'sospecha' }, to: 'callar' },
      ],
    },
    avisar: {
      t: 'talk', next: 'descanso',
      lines: [
        { who: 'adri', text: 'El núcleo de este sitio no es normal. No sé explicarlo, pero dejadme acercarme a mí primero.' },
        { who: 'marc', text: 'Un rango E que pide ir primero. O eres idiota o sabes algo.' },
        { who: 'adri', text: 'Se puede ser las dos cosas.' },
        { who: 'marc', text: '…Vale. Entramos cerrados, con los escudos arriba. Y tú no te separes.' },
      ],
    },
    callar: {
      t: 'talk', next: 'descanso',
      lines: [
        { who: 'adri', text: 'Nada. Cansancio. Llevo desde las ocho sentado y ahora esto.' },
        { who: 'marc', text: 'Pues respira. Te quiero entero ahí dentro.' },
        { text: 'Marc se lo traga. Laurent, apoyado en la pared, sonríe un poco. Él no.' },
      ],
    },

    // ===== 7 · Latencia =====
    descanso: {
      t: 'rest', bg: 'h_roja', enter: { heal: 1 }, next: 'puerta', nextLabel: 'Ir a por el jefe',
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
        { who: 'pol', text: 'Yo estaba en un gremio, ¿sabes? De los medianos. Me ponían delante para que los monstruos se cansaran conmigo.' },
        { who: 'pol', text: 'Un día el jefe dejó tirado a un sanador. Le partí la nariz. Al jefe, no al sanador.' },
        { who: 'adri', text: 'Menos mal que lo aclaras.' },
        { who: 'pol', text: 'Y ahora no me contrata ni Dios en media Cataluña. Así que aquí estoy, con un francés y un teclados.' },
        { who: 'pol', text: 'Tú antes no te movías así. Al principio dabas pena, con cariño. ¿Qué te ha pasado?' },
      ],
      choices: [
        { label: 'Insinuar la verdad', hint: '«Me ha pasado algo raro y todavía no sé qué es»', fx: { sync: -0.3, trust: { pol: 2 }, flag: 'pol' }, to: 'pol_verdad' },
        { label: 'Tirar de humor', hint: '«Tres cafés y miedo a morir»', fx: { trust: { pol: 1 } }, to: 'pol_humor' },
      ],
    },
    pol_verdad: {
      t: 'talk', next: 'descanso_b',
      lines: [
        { who: 'adri', text: 'Me ha pasado algo raro. Cuando sepa explicarlo sin parecer un loco, serás el primero.' },
        { who: 'pol', text: '…Vale.' },
        { who: 'adri', text: '¿Vale y ya está?' },
        { who: 'pol', text: 'Has ido a por esos bichos cuando podías haberte escondido. Lo demás, cuando quieras. Pero salimos los dos de aquí.' },
        { who: 'adri', text: 'Los dos. Y las birras las pagas tú.' },
      ],
    },
    pol_humor: {
      t: 'talk', next: 'descanso_b',
      lines: [
        { who: 'adri', text: 'Tres cafés y miedo a morir. Es una combinación infravalorada.' },
        { who: 'pol', text: 'Ja. Vale, no me lo cuentes. Pero mientes fatal, teclados.' },
        { who: 'pol', text: 'Salimos los dos de aquí y me invitas a una birra. Trato hecho.' },
      ],
    },
    nuria2: {
      t: 'talk', next: 'descanso_b',
      lines: [
        { who: 'nuria', text: 'Estudio enfermería por las mañanas. La magia cierra heridas, pero no te dice qué hay debajo.' },
        { who: 'nuria', text: 'Y debajo de la tuya no había nada, Adri. Ni cicatriz. Eso no lo he hecho yo.' },
        { who: 'adri', text: '¿Vas a decírselo a alguien?' },
        { who: 'nuria', text: 'Mañana tengo examen. No me da la vida para informes.' },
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
        { who: 'adri', text: 'A ver qué eres. «help».' },
        { who: 'sis', text: '> help\n[COMANDO NO DISPONIBLE PARA SU PERFIL]' },
        { who: 'adri', text: '«sudo».' },
        { who: 'sis', text: '> sudo\n[ACCESO DENEGADO. EL INCIDENTE SERÁ REGISTRADO]' },
        { who: 'adri', text: 'Ese mensaje lo conozco. Una más: «ping».' },
        { who: 'sis', text: '> ping administrador\n[RESPUESTA EN 412 MS]' },
        { text: 'Cuatrocientos doce milisegundos. Lo pruebas tres veces. Siempre igual.' },
        { who: 'adri', text: 'Tienes latencia. Estás lejos, y todo lo que ves de mí lo ves tarde.' },
        { text: 'Casi medio segundo en el que nadie te vigila. No es mucho. Para alguien rápido, es una puerta.' },
      ],
    },
    descanso_b: {
      t: 'rest', bg: 'h_roja', next: 'puerta', nextLabel: 'Ir a por el jefe',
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
        { who: 'marc', text: '¡Centinela de Hierro! ¡Cerrad filas!' },
        { if: (s) => !!s.flags.aviso, who: 'marc', text: '¡Escudos arriba, como hemos dicho! ¡Y dejad que el chaval se acerque!' },
        { text: 'Tu daga rebota. La de la Asociación, la barata: se ha doblado como un tenedor.' },
        { who: 'sis', text: '[HABILIDAD DESBLOQUEADA: LECTURA DE FLUJO]' },
        { text: 'Y entonces lo ves. Bajo el metal corren líneas de luz, de nodo a nodo, como el cableado de un edificio viejo.' },
        { who: 'adri', text: '¡Pol! Eso no es un monstruo. Es un aparato. ¡Y lo voy a desenchufar!' },
      ],
    },
    jefe: {
      t: 'fight', title: 'Centinela de Hierro', next: 'desenchufado',
      tip: 'Golpea sus nodos con «Lectura de Flujo» hasta romperle la guardia. Cuando cargue «Pulso de fundición», rómpesela o defiéndete.',
      allies: () => ['marc', 'pol'],
      enemies: () => [{ def: 'jefe_caballero', name: 'Centinela de Hierro', level: 8, rank: 'D', mul: 1.2, boss: true, story: true, element: null, kit: 'centinela' }],
      shield: (s) => (s.flags.aviso ? 0.25 : 0),
    },
    desenchufado: {
      t: 'talk', enter: { heal: 0.6, breakWeapon: true }, next: 'cristal',
      lines: [
        { text: 'Hundes lo que queda de la daga en el último nodo. La hoja se funde. Las líneas de luz se apagan una a una, como un barrio entero quedándose sin corriente.' },
        { who: 'adri', text: '¡Ahora, Pol!' },
        { text: 'Pol ya está en el aire. El puñetazo hunde el casco del Centinela hasta los hombros.' },
        { who: 'pol', text: '¡Y a dormir!' },
      ],
    },

    // ===== 9 · El cristal =====
    cristal: {
      t: 'talk',
      lines: [
        { text: 'El pecho de la armadura se abre. El cristal violeta flota en medio de la sala, latiendo al mismo ritmo que tu pulso.' },
        { who: 'laurent', text: 'Ese núcleo es de Croix d’Argent. Apártate, rang E.' },
        { text: 'Laurent desenvaina. No apunta al Centinela. Si parte el cristal, tú caes con él.' },
        { if: (s) => !!s.flags.sospecha, who: 'laurent', text: 'Antes has mentido. No sé en qué, pero lo averiguaré cuando esté roto.' },
        { if: (s) => !!s.flags.aviso, who: 'marc', text: '¡Moreau! ¡Hemos dicho que el chaval primero!' },
        { text: 'Es más fuerte que tú. Es más rápido que tú. Pero tú ves por dónde va a pasar la hoja.' },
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
        { text: 'Tocas el filo con la palma y la corriente sube por el acero. A Laurent se le abre la mano un instante. Le basta con eso para fallar.' },
        { text: 'Cierras los dedos alrededor del cristal.' },
        { who: 'sis', text: '[ESENCIA DE LA SONDA ABSORBIDA]' },
        { who: 'sis', text: '[NIVEL 5. HABILIDAD DESBLOQUEADA: CONDUCCIÓN FORZADA]' },
        { who: 'laurent', text: '…Has desviado mi espada.' },
        { who: 'adri', text: 'Se te resbalaría. Con esta humedad.' },
      ],
    },
    discrepancia: {
      t: 'talk', next: 'fuera',
      lines: [
        { who: 'sis', text: '[NOTA DEL ADMINISTRADOR: DISCREPANCIA DETECTADA]' },
        { who: 'sis', text: '[TESTIGOS PREVISTOS CON VIDA: 0. TESTIGOS CON VIDA: 5]' },
        { who: 'adri', text: 'Apúntatelo bien, que lo vas a ver más veces.' },
      ],
    },

    // ===== 10 · Fuera =====
    fuera: {
      t: 'talk', bg: 'h_calle', next: 'fin',
      lines: [
        { text: 'El portal os escupe a la lluvia del Poblenou. Nunca te había gustado tanto mojarte.' },
        { who: 'nuria', text: 'Estamos todos. Estamos todos. ¿Alguien sabe qué hora es? Que tengo examen.' },
        { if: (s) => !!s.flags.clara, who: 'clara', text: 'Adri. Te debo una.' },
        { who: 'laurent', text: 'Un rang E que cambia de firma y para mi espada con la mano. Nos veremos muy pronto.' },
        { who: 'pol', text: 'Qué ganas de partirle la nariz. ¿Tengo un problema con las narices?' },
        { who: 'adri', text: 'Un poco sí.' },
        { text: 'Unos faros barren la calle. Dos furgonetas negras cortan la salida. Baja una mujer con gabardina, coleta tirante y cara de llevar tres días sin dormir.' },
        { who: 'elena', text: 'División de Vigilancia. Inspectora Morales. Que nadie se mueva.' },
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
