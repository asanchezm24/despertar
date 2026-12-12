import type { BaseClassId, Stats } from '../core/types';

export interface TestAnswer {
  text: string;
  stats?: Partial<Stats>;
  incl?: Partial<Record<BaseClassId, number>>;
  /** Afinidad de maná: desplaza la tirada de rango. */
  mana?: number;
  /** + despiadado / − protector (alineación de la run). */
  align?: number;
  /** Pista para cadenas ocultas. */
  flag?: string;
}

export interface TestQuestion {
  id: string;
  text: string;
  answers: TestAnswer[];
}

const Q = (id: string, text: string, answers: TestAnswer[]): TestQuestion => ({ id, text, answers });

export const TEST_QUESTIONS: TestQuestion[] = [
  Q('q_portal', 'Un portal se abre en mitad de la calle. ¿Qué haces?', [
    { text: 'Me pongo delante de la gente para protegerla.', stats: { vit: 2, fue: 1 }, incl: { guerrero: 3, sanador: 1 }, align: -2 },
    { text: 'Observo desde lejos cómo se comporta.', stats: { per: 2, agi: 1 }, incl: { tirador: 3 } },
    { text: 'Entro antes de que llegue la Asociación.', stats: { agi: 2, fue: 1 }, incl: { asesino: 2 }, mana: 1, align: 1 },
    { text: 'Ayudo a los heridos a alejarse.', stats: { int: 1, vit: 1 }, incl: { sanador: 3 }, align: -2 },
  ]),
  Q('q_arma', '¿Qué arma eliges sin pensarlo?', [
    { text: 'Una espada pesada y un escudo.', stats: { fue: 2, vit: 1 }, incl: { guerrero: 3 } },
    { text: 'Dos dagas.', stats: { agi: 3 }, incl: { asesino: 3 } },
    { text: 'Un arco largo.', stats: { per: 2, agi: 1 }, incl: { tirador: 3 } },
    { text: 'Ninguna: mi mente es el arma.', stats: { int: 3 }, incl: { mago: 2, invocador: 1 }, mana: 1 },
  ]),
  Q('q_grupo', 'En un grupo de cazadores, tú eres…', [
    { text: 'El que va delante y recibe los golpes.', stats: { vit: 3 }, incl: { guerrero: 3 } },
    { text: 'El que nadie ve hasta que es tarde.', stats: { agi: 2, per: 1 }, incl: { asesino: 3 } },
    { text: 'El que mantiene a todos con vida.', stats: { int: 2, vit: 1 }, incl: { sanador: 3 }, align: -1 },
    { text: 'El que trae refuerzos que nadie esperaba.', stats: { int: 1, per: 2 }, incl: { invocador: 3 } },
  ]),
  Q('q_traicion', 'Tu compañero te traiciona en una mazmorra y queda herido. ¿Qué haces?', [
    { text: 'Le dejo atrás. Que se las apañe.', stats: { agi: 1, per: 1 }, incl: { asesino: 2 }, align: 3 },
    { text: 'Le curo. Todos merecemos otra oportunidad.', stats: { int: 1, vit: 1 }, incl: { sanador: 2 }, align: -3 },
    { text: 'Le saco de aquí y luego hablamos.', stats: { fue: 1, vit: 1 }, incl: { guerrero: 2 }, align: -1 },
    { text: 'Me quedo con su botín como compensación.', stats: { per: 2 }, incl: { tirador: 1, invocador: 1 }, align: 2 },
  ]),
  Q('q_poder', 'Si pudieras tener un solo poder…', [
    { text: 'Una fuerza imparable.', stats: { fue: 3 }, incl: { guerrero: 2 } },
    { text: 'Velocidad que rompe el sonido.', stats: { agi: 3 }, incl: { asesino: 2, tirador: 1 } },
    { text: 'Dominar los elementos.', stats: { int: 3 }, incl: { mago: 3 }, mana: 1 },
    { text: 'Un ejército que me obedezca.', stats: { int: 1, per: 2 }, incl: { invocador: 3 }, mana: 1, flag: 'ejercito' },
  ]),
  Q('q_miedo', '¿Qué es lo que más miedo te da?', [
    { text: 'No poder proteger a los míos.', stats: { vit: 2 }, incl: { guerrero: 1, sanador: 2 }, align: -1 },
    { text: 'Ser débil para siempre.', stats: { fue: 1, agi: 1 }, incl: { asesino: 1, guerrero: 1 }, mana: 1, flag: 'debil' },
    { text: 'Lo que no puedo ver.', stats: { per: 3 }, incl: { tirador: 2 } },
    { text: 'La muerte.', stats: { int: 2 }, incl: { invocador: 2 }, flag: 'muerte' },
  ]),
  Q('q_entreno', 'Tu entrenamiento ideal es…', [
    { text: 'Pesas hasta caer rendido.', stats: { fue: 2, vit: 1 }, incl: { guerrero: 2 } },
    { text: 'Correr kilómetros cada mañana.', stats: { agi: 2, vit: 1 }, incl: { asesino: 1, tirador: 1 } },
    { text: 'Meditar y estudiar textos antiguos.', stats: { int: 3 }, incl: { mago: 2, sanador: 1 }, mana: 1 },
    { text: 'Cazar en el bosque.', stats: { per: 2, agi: 1 }, incl: { tirador: 2, invocador: 1 } },
  ]),
  Q('q_jefe', 'Te encuentras con un jefe mucho más fuerte que tú.', [
    { text: 'Lucho hasta el final.', stats: { fue: 1, vit: 2 }, incl: { guerrero: 2 }, mana: 1 },
    { text: 'Busco su punto débil.', stats: { per: 2, int: 1 }, incl: { tirador: 2, mago: 1 } },
    { text: 'Huyo y vuelvo más fuerte.', stats: { agi: 2 }, incl: { asesino: 2 }, flag: 'debil' },
    { text: 'Protejo la retirada del grupo.', stats: { vit: 2 }, incl: { sanador: 1, guerrero: 1 }, align: -2 },
  ]),
  Q('q_noche', 'Es de noche y estás solo. ¿Cómo te sientes?', [
    { text: 'En mi elemento.', stats: { agi: 1, per: 1 }, incl: { asesino: 2 }, mana: 1, flag: 'sombra' },
    { text: 'Alerta.', stats: { per: 2 }, incl: { tirador: 2 } },
    { text: 'Tranquilo: nunca estoy solo del todo.', stats: { int: 1, per: 1 }, incl: { invocador: 2 }, flag: 'sombra' },
    { text: 'Prefiero el día.', stats: { vit: 1, int: 1 }, incl: { sanador: 2 }, align: -1 },
  ]),
  Q('q_oferta', 'Un gremio poderoso te ofrece mucho dinero por unirte.', [
    { text: 'Acepto: el dinero es poder.', stats: { per: 1 }, incl: { tirador: 1 }, align: 1 },
    { text: 'Rechazo: voy por mi cuenta.', stats: { agi: 1, fue: 1 }, incl: { asesino: 2 }, mana: 1 },
    { text: 'Acepto si puedo proteger a gente.', stats: { vit: 2 }, incl: { guerrero: 1, sanador: 1 }, align: -1 },
    { text: 'Negocio: quiero ser yo quien dirija.', stats: { int: 2 }, incl: { invocador: 2 }, align: 1 },
  ]),
  Q('q_herida', 'Un desconocido está gravemente herido en la entrada de un portal.', [
    { text: 'Le curo con todo lo que tengo.', stats: { int: 2 }, incl: { sanador: 3 }, align: -2 },
    { text: 'Le llevo a cuestas fuera.', stats: { fue: 2 }, incl: { guerrero: 2 }, align: -2 },
    { text: 'Reviso si lleva algo de valor.', stats: { per: 2 }, incl: { asesino: 1, tirador: 1 }, align: 3 },
    { text: 'Aviso a la Asociación y sigo.', stats: { agi: 1, int: 1 }, incl: { mago: 1 } },
  ]),
  Q('q_elemento', '¿Qué te calma más?', [
    { text: 'El crepitar del fuego.', stats: { int: 1, fue: 1 }, incl: { mago: 2 }, mana: 1 },
    { text: 'El silencio absoluto.', stats: { agi: 1, per: 1 }, incl: { asesino: 2 } },
    { text: 'El canto de los animales.', stats: { per: 2 }, incl: { invocador: 2 } },
    { text: 'El sonido de la lluvia.', stats: { vit: 1, int: 1 }, incl: { sanador: 2 } },
  ]),
  Q('q_victoria', 'Ganar es…', [
    { text: 'Que todos vuelvan a casa.', stats: { vit: 2 }, incl: { sanador: 2, guerrero: 1 }, align: -2 },
    { text: 'Que el enemigo no se levante.', stats: { fue: 1, agi: 1 }, incl: { asesino: 2 }, align: 2 },
    { text: 'Hacerlo sin un rasguño.', stats: { agi: 1, per: 1 }, incl: { tirador: 2 } },
    { text: 'Que mis aliados hagan el trabajo.', stats: { int: 2 }, incl: { invocador: 2 } },
  ]),
  Q('q_libro', 'Encuentras un libro prohibido que habla de los muertos.', [
    { text: 'Lo leo entero esa misma noche.', stats: { int: 2 }, incl: { invocador: 2, mago: 1 }, mana: 1, flag: 'muerte' },
    { text: 'Lo quemo.', stats: { fue: 1, vit: 1 }, incl: { guerrero: 1, sanador: 1 }, align: -1 },
    { text: 'Lo vendo al mejor postor.', stats: { per: 2 }, incl: { tirador: 1 }, align: 1 },
    { text: 'Lo guardo para cuando sea más fuerte.', stats: { int: 1, per: 1 }, incl: { mago: 1, asesino: 1 } },
  ]),
  Q('q_rival', 'Un cazador de rango superior se ríe de ti.', [
    { text: 'Le reto a un duelo.', stats: { fue: 2 }, incl: { guerrero: 2 }, mana: 1 },
    { text: 'Sonrío. Algún día me lo cobraré.', stats: { agi: 1, per: 1 }, incl: { asesino: 2 }, align: 1, flag: 'debil' },
    { text: 'Le ignoro.', stats: { int: 2 }, incl: { mago: 1, sanador: 1 } },
    { text: 'Estudio cómo lucha.', stats: { per: 2 }, incl: { tirador: 2 } },
  ]),
  Q('q_mascota', 'Si tuvieras una criatura a tu lado, sería…', [
    { text: 'Un lobo leal.', stats: { per: 1, fue: 1 }, incl: { invocador: 2, guerrero: 1 } },
    { text: 'Un cuervo que lo ve todo.', stats: { per: 2 }, incl: { tirador: 1, invocador: 1 } },
    { text: 'Una serpiente venenosa.', stats: { agi: 2 }, incl: { asesino: 2 }, align: 1 },
    { text: 'Un espíritu de luz.', stats: { int: 2 }, incl: { sanador: 2 } },
  ]),
  Q('q_sacrificio', '¿Sacrificarías a uno para salvar a cien?', [
    { text: 'Sí, sin dudar.', stats: { int: 1, per: 1 }, incl: { invocador: 1, mago: 1 }, align: 2 },
    { text: 'Me sacrificaría yo.', stats: { vit: 2 }, incl: { guerrero: 2 }, align: -2 },
    { text: 'Buscaría otra forma.', stats: { int: 2 }, incl: { sanador: 2 }, align: -1 },
    { text: 'Depende de quién sea ese uno.', stats: { per: 1, agi: 1 }, incl: { asesino: 1, tirador: 1 }, align: 1 },
  ]),
  Q('q_mazmorra', 'Llegas a una bifurcación en la mazmorra.', [
    { text: 'Escucho atentamente antes de decidir.', stats: { per: 2 }, incl: { tirador: 2 } },
    { text: 'Tiro por la que da más miedo.', stats: { fue: 1, vit: 1 }, incl: { guerrero: 1 }, mana: 1 },
    { text: 'Mando a mi invocación por delante.', stats: { int: 1, per: 1 }, incl: { invocador: 2 } },
    { text: 'Uso un hechizo de detección.', stats: { int: 2 }, incl: { mago: 2 } },
  ]),
  Q('q_cansancio', 'Llevas tres días sin dormir y aparece otro portal.', [
    { text: 'Voy igualmente.', stats: { vit: 2 }, incl: { guerrero: 1, asesino: 1 }, mana: 1 },
    { text: 'Descanso: un cazador cansado es un cazador muerto.', stats: { int: 1, per: 1 }, incl: { sanador: 1, tirador: 1 } },
    { text: 'Envío a otros en mi lugar.', stats: { int: 2 }, incl: { invocador: 2 }, align: 1 },
    { text: 'Me tomo algo y entro el primero.', stats: { agi: 2 }, incl: { asesino: 2 } },
  ]),
  Q('q_sistema', 'Una voz en tu cabeza te ofrece poder a cambio de obedecer.', [
    { text: 'Acepto.', stats: { fue: 1, agi: 1, int: 1 }, mana: 2, flag: 'sistema' },
    { text: 'Pregunto qué pide a cambio.', stats: { int: 2, per: 1 }, mana: 1 },
    { text: 'Me niego. Mi poder es mío.', stats: { vit: 2, fue: 1 }, incl: { guerrero: 1 } },
    { text: 'Acepto, pero planeo traicionarla.', stats: { agi: 2, per: 1 }, incl: { asesino: 1 }, align: 2, flag: 'sistema' },
  ]),
  Q('q_tesoro', 'En el cofre del jefe hay dos objetos. Solo puedes coger uno.', [
    { text: 'Una armadura indestructible.', stats: { vit: 2 }, incl: { guerrero: 2 } },
    { text: 'Una daga que nunca falla.', stats: { agi: 2 }, incl: { asesino: 2 } },
    { text: 'Un báculo que amplifica el maná.', stats: { int: 2 }, incl: { mago: 2 }, mana: 1 },
    { text: 'Un amuleto que cura a tu grupo.', stats: { int: 1, vit: 1 }, incl: { sanador: 2 } },
  ]),
  Q('q_infancia', 'De pequeño, tu juego favorito era…', [
    { text: 'Pelearme con mis amigos.', stats: { fue: 2 }, incl: { guerrero: 2 } },
    { text: 'El escondite.', stats: { agi: 2 }, incl: { asesino: 2 } },
    { text: 'Los videojuegos de estrategia.', stats: { int: 2 }, incl: { invocador: 1, mago: 1 } },
    { text: 'Tirar piedras a latas.', stats: { per: 2 }, incl: { tirador: 2 } },
  ]),
  Q('q_familia', 'Tu familia está en peligro y no tienes poder para salvarla.', [
    { text: 'Haré lo que sea para conseguir ese poder.', stats: { fue: 1, int: 1 }, mana: 2, align: 1, flag: 'debil' },
    { text: 'Pido ayuda a quien sea.', stats: { per: 1, vit: 1 }, incl: { sanador: 1 }, align: -1 },
    { text: 'Me interpongo aunque muera.', stats: { vit: 2 }, incl: { guerrero: 2 }, align: -2 },
    { text: 'Busco una salida que nadie haya visto.', stats: { per: 1, int: 1 }, incl: { tirador: 1, mago: 1 } },
  ]),
  Q('q_rango', '¿Qué rango crees que mereces?', [
    { text: 'El más bajo. Empezaré desde cero.', stats: { vit: 1, fue: 1 }, flag: 'debil' },
    { text: 'Uno normal. Soy realista.', stats: { per: 1, int: 1 } },
    { text: 'El más alto. Nací para esto.', stats: { fue: 1, agi: 1 }, mana: 1 },
    { text: 'El rango no importa, importa lo que haces.', stats: { int: 1, vit: 1 }, align: -1 },
  ]),
  Q('q_estrategia', 'En combate prefieres…', [
    { text: 'Atacar sin parar.', stats: { fue: 2, agi: 1 }, incl: { guerrero: 1, asesino: 1 } },
    { text: 'Controlar al enemigo.', stats: { int: 2 }, incl: { mago: 2 } },
    { text: 'Aguantar y desgastar.', stats: { vit: 2 }, incl: { guerrero: 1, sanador: 1 } },
    { text: 'Atacar desde lejos.', stats: { per: 1, agi: 1 }, incl: { tirador: 2 } },
  ]),
  Q('q_cadaver', 'Tras la batalla, el campo está lleno de monstruos caídos.', [
    { text: 'Recojo materiales para vender.', stats: { per: 2 }, incl: { tirador: 1 }, align: 0 },
    { text: 'Siento que podrían volver a levantarse… por mí.', stats: { int: 2 }, incl: { invocador: 2 }, mana: 1, flag: 'muerte' },
    { text: 'Ayudo a los heridos.', stats: { int: 1, vit: 1 }, incl: { sanador: 2 }, align: -1 },
    { text: 'Busco al siguiente enemigo.', stats: { fue: 1, agi: 1 }, incl: { asesino: 1, guerrero: 1 } },
  ]),
  Q('q_orgullo', '¿De qué estás más orgulloso?', [
    { text: 'De no rendirme nunca.', stats: { vit: 2 }, mana: 1 },
    { text: 'De mi inteligencia.', stats: { int: 2 }, incl: { mago: 1 } },
    { text: 'De mis reflejos.', stats: { agi: 2 }, incl: { asesino: 1, tirador: 1 } },
    { text: 'De la gente que me sigue.', stats: { per: 1, int: 1 }, incl: { invocador: 1, sanador: 1 } },
  ]),
  Q('q_secreto', 'Descubres que puedes subir de nivel, cuando nadie más puede.', [
    { text: 'Lo guardo en secreto.', stats: { agi: 1, per: 1 }, incl: { asesino: 2 }, flag: 'sistema' },
    { text: 'Se lo cuento a la Asociación.', stats: { vit: 1, int: 1 }, incl: { sanador: 1 }, align: -1 },
    { text: 'Entreno día y noche.', stats: { fue: 2 }, mana: 1, flag: 'sistema' },
    { text: 'Busco a otros como yo.', stats: { per: 2 }, incl: { invocador: 1 } },
  ]),
];

export const TEST_LENGTH = 9;
