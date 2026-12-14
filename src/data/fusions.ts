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
];

export const FUSION_BY_ID: Record<string, FusionDef> = Object.fromEntries(FUSIONS.map((f) => [f.id, f]));
