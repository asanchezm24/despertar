// Fusiones de ataques: dos ataques que se entienden se funden en uno y liberan un hueco.
// Algunas solo funcionan con la versión evolucionada de un ataque.
// Las recetas descubiertas se guardan entre runs (Códice): con receta conocida se puede
// fusionar sin esperar a dominar los dos ataques.

export interface FusionDef {
  id: string;
  a: string;
  b: string;
  result: string;
  /** Pista en el Códice antes de descubrirla. */
  hint: string;
}

export const FUSIONS: FusionDef[] = [
  { id: 'r_tornado_fuego', a: 'f_bola', b: 'v_cuchilla', result: 'fu_tornado_fuego', hint: 'El viento aviva las llamas.' },
  { id: 'r_electrolisis', a: 'a_chorro', b: 'r_chispa', result: 'fu_electrolisis', hint: 'El agua conduce la electricidad.' },
  { id: 'r_cuchillas_escarcha', a: 'h_lanza', b: 'v_torbellino', result: 'fu_cuchillas_escarcha', hint: 'Un torbellino de hielo.' },
  { id: 'r_magma', a: 't_roca', b: 'f_puno', result: 'fu_magma', hint: 'La roca fundida.' },
  { id: 'r_eclipse', a: 'l_rayo', b: 's_garra', result: 'fu_eclipse', hint: 'Luz y sombra en el mismo golpe.' },
  { id: 'r_combo', a: 'golpe_fuerte', b: 'patada_baja', result: 'fu_combo', hint: 'Puños y piernas a la vez.' },
  { id: 'r_postura', a: 'guardia', b: 'concentracion', result: 'fu_postura', hint: 'Mente y defensa en calma.' },
  { id: 'r_rugido', a: 'grito', b: 'golpe_fuerte', result: 'fu_rugido', hint: 'Un grito que golpea.' },
  { id: 'r_tormenta_electrica', a: 'a_ola', b: 'r_cadena', result: 'fu_tormenta_electrica', hint: 'Una ola que conduce el rayo.' },
  { id: 'r_vapor', a: 'f_bola_ev', b: 'a_chorro_ev', result: 'fu_vapor', hint: 'Fuego y agua, en su forma más alta.' },
  { id: 'r_tempestad', a: 'r_chispa_ev', b: 'v_cuchilla_ev', result: 'fu_tempestad', hint: 'Rayo y viento, ya evolucionados.' },
  { id: 'r_devorador', a: 's_garra_ev', b: 's_drenar', result: 'fu_devorador', hint: 'Una garra del abismo que bebe.' },
  { id: 'r_glaciar', a: 'h_lanza_ev', b: 't_roca_ev', result: 'fu_glaciar', hint: 'Hielo y montaña, evolucionados.' },
  { id: 'r_lluvia_sagrada', a: 'l_bendicion', b: 'a_manantial', result: 'fu_lluvia_sagrada', hint: 'El agua bendecida.' },
  { id: 'r_sentencia', a: 'a_marca', b: 'a_corte', result: 'fu_sentencia', hint: 'Marcar antes de cortar.' },
  { id: 'r_rafaga_marcada', a: 't_marca', b: 't_doble', result: 'fu_rafaga_marcada', hint: 'Disparar y marcar a la vez.' },
  { id: 'r_alfa', a: 'i_lobo', b: 'i_orden', result: 'fu_alfa', hint: 'El lobo que manda.' },
  { id: 'r_singularidad', a: 'm_misil', b: 'm_tormenta', result: 'fu_singularidad', hint: 'Muchos misiles, un solo hechizo.' },
  { id: 'r_tajo_titan', a: 'g_tajo_ev', b: 'g_aplastar', result: 'fu_tajo_titan', hint: 'Un tajo evolucionado que aplasta.' },
  { id: 'r_supernova', a: 'l_rayo_ev', b: 'f_bola_ev', result: 'fu_supernova', hint: 'Sol y llama, evolucionados.' },
  { id: 'r_veneno_sombra', a: 'a_veneno', b: 's_oleada', result: 'fu_veneno_sombra', hint: 'Un veneno que se extiende en la oscuridad.' },
  // v5 · misma afinidad
  { id: 'r_tormenta_encadenada', a: 'r_chispa', b: 'r_cadena', result: 'fu_tormenta_encadenada', hint: 'Dos rayos que se buscan.' },
  { id: 'r_infierno', a: 'f_bola', b: 'f_muro', result: 'fu_infierno', hint: 'Una llama que se convierte en muro.' },
  { id: 'r_maremoto', a: 'a_chorro', b: 'a_ola', result: 'fu_maremoto', hint: 'Del chorro a la ola, de la ola al mar.' },
  { id: 'r_cataclismo', a: 't_roca', b: 't_terremoto', result: 'fu_cataclismo', hint: 'La roca que hace temblar la tierra.' },
  { id: 'r_ciclon', a: 'v_cuchilla', b: 'v_tornado', result: 'fu_ciclon', hint: 'Cuchillas dentro del tornado.' },
  { id: 'r_cero', a: 'h_lanza', b: 'h_ventisca', result: 'fu_cero_absoluto', hint: 'La lanza que trae la ventisca.' },
  { id: 'r_amanecer', a: 'l_rayo', b: 'l_nova', result: 'fu_amanecer', hint: 'Un rayo que se vuelve sol.' },
  { id: 'r_noche', a: 's_garra', b: 's_manto', result: 'fu_noche_eterna', hint: 'La garra escondida en la noche.' },
  // v5 · afinidades distintas
  { id: 'r_plasma', a: 'r_chispa', b: 'f_bola', result: 'fu_plasma', hint: 'Algo que arde y chispea.' },
  { id: 'r_coraza', a: 't_piel', b: 'f_muro', result: 'fu_coraza_volcanica', hint: 'Una piel de piedra que arde.' },
  { id: 'r_marea_helada', a: 'a_ola', b: 'h_ventisca', result: 'fu_marea_helada', hint: 'Una ola en pleno invierno.' },
  { id: 'r_relampago', a: 'r_paso', b: 'v_velo', result: 'fu_relampago_fantasma', hint: 'Moverse como el rayo sin ser visto.' },
  { id: 'r_santuario', a: 'l_bendicion', b: 't_piel', result: 'fu_santuario_piedra', hint: 'Una bendición dura como la roca.' },
  { id: 'r_niebla', a: 's_manto', b: 'v_velo', result: 'fu_niebla_sombria', hint: 'La noche que se lleva el viento.' },
  { id: 'r_hielo_sagrado', a: 'l_rayo', b: 'h_lanza', result: 'fu_hielo_sagrado', hint: 'Un frío que brilla.' },
  { id: 'r_cienaga', a: 'a_chorro', b: 't_roca', result: 'fu_lodo', hint: 'Agua y tierra: barro.' },
  // v5 · clase + afinidad
  { id: 'r_paso_asesino', a: 'a_punalada', b: 's_garra', result: 'fu_paso_asesino', hint: 'Una puñalada que sale de la sombra.' },
  { id: 'r_flecha_trueno', a: 't_disparo', b: 'r_chispa', result: 'fu_flecha_trueno', hint: 'Una flecha cargada de tormenta.' },
  { id: 'r_tajo_igneo', a: 'g_tajo', b: 'f_puno', result: 'fu_tajo_igneo', hint: 'Una espada que arde.' },
  { id: 'r_misil_glacial', a: 'm_misil', b: 'h_lanza', result: 'fu_misil_glacial', hint: 'Misiles que congelan.' },
  { id: 'r_gracia', a: 's_curar', b: 'l_bendicion', result: 'fu_gracia', hint: 'La curación bendecida.' },
  { id: 'r_lobo_viento', a: 'i_lobo', b: 'v_cuchilla', result: 'fu_lobo_viento', hint: 'Un lobo que corre con el viento.' },
  { id: 'r_bastion', a: 'g_escudo', b: 't_piel', result: 'fu_bastion', hint: 'Un muro de escudo de piedra.' },
  { id: 'r_hoja_toxica', a: 'a_veneno', b: 'a_chorro', result: 'fu_hoja_toxica', hint: 'Un veneno que se disuelve en el agua.' },
];

/** Palabra evocadora de cada afinidad / clase para las pistas («resuena con algo que…»). */
export const RESONANCE_WORD: Record<string, string> = {
  fuego: 'algo que arde', agua: 'algo que fluye', rayo: 'algo que chispea', tierra: 'algo firme como la roca', viento: 'algo que corta el aire',
  hielo: 'algo que hiela', luz: 'algo que brilla', sombra: 'algo oscuro', fisico: 'un arma', invocacion: 'una criatura', curacion: 'un poder que sana',
  escudo: 'una defensa', veneno: 'algo que envenena', magico: 'la magia pura', distancia: 'algo lejano',
};

export const FUSION_BY_ID: Record<string, FusionDef> = Object.fromEntries(FUSIONS.map((f) => [f.id, f]));
