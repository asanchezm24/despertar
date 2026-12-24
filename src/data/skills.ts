import type { StatusId } from '../core/types';

export interface StatusApply {
  id: StatusId;
  chance: number;
  turns: number;
  /** Potencia relativa al poder del lanzador (dots, escudos…). */
  power?: number;
}

export interface SkillDef {
  id: string;
  name: string;
  desc: string;
  /** generic | <afinidad> | <clase> | awakening */
  pool: string;
  cost: number;
  cooldown?: number;
  target: 'enemy' | 'all' | 'self' | 'allies' | 'random';
  /** Multiplicador de daño (0 = no hace daño). */
  power: number;
  scale: 'atk' | 'mag' | 'mix';
  hits?: number;
  tags: string[];
  apply?: StatusApply[];
  self?: StatusApply[];
  /** Curación como multiplicador de mag. */
  heal?: number;
  /** Escudo como multiplicador de mag/def. */
  shield?: number;
  summon?: string;
  /** Gancho especial del motor. */
  special?: string;
  minLevel?: number;
  /** No sale en las elecciones aleatorias (se obtiene por clase/despertar). */
  exclusive?: boolean;
  /** Cuenta como uso de esta afinidad (dominio). */
  affinity?: string;
}

type Opt = Partial<Omit<SkillDef, 'id' | 'name' | 'desc' | 'pool'>>;

const list: SkillDef[] = [];
function sk(pool: string, id: string, name: string, desc: string, o: Opt): void {
  list.push({
    id, name, desc, pool,
    cost: o.cost ?? 0,
    target: o.target ?? 'enemy',
    power: o.power ?? 0,
    scale: o.scale ?? 'atk',
    tags: o.tags ?? [],
    ...o,
  });
}

// ===== Genéricas (antes de tener clase) =====
sk('generic', 'atacar', 'Ataque', 'Golpe básico.', { power: 1, tags: ['fisico'], exclusive: true });
sk('generic', 'golpe_fuerte', 'Golpe fuerte', 'Un golpe con todo tu peso.', { cost: 4, power: 1.6, tags: ['fisico'] });
sk('generic', 'patada_baja', 'Patada baja', 'Puede aturdir.', { cost: 5, power: 1.1, tags: ['fisico', 'aturdir'], apply: [{ id: 'aturdido', chance: 0.3, turns: 1 }] });
sk('generic', 'concentracion', 'Concentración', 'Te fortaleces 3 turnos.', { cost: 6, target: 'self', tags: ['buff'], self: [{ id: 'fortalecido', chance: 1, turns: 3 }] });
sk('generic', 'guardia', 'Guardia alta', 'Te proteges con un escudo.', { cost: 5, target: 'self', shield: 1.2, scale: 'mix', tags: ['escudo'] });
sk('generic', 'respirar', 'Respiración de maná', 'Recuperas vida.', { cost: 6, target: 'self', heal: 1.2, scale: 'mag', tags: ['curacion'] });
sk('generic', 'lanzar_piedra', 'Lanzar escombros', 'Daño a distancia.', { cost: 3, power: 1.2, tags: ['fisico', 'distancia'] });
sk('generic', 'grito', 'Grito de guerra', 'Debilita a todos los enemigos.', { cost: 8, target: 'all', tags: ['debuff'], apply: [{ id: 'debil', chance: 0.8, turns: 2 }] });

// ===== Modo historia (solo las aprende Adri) =====
sk('story', 'h_sobrecarga', 'Sobrecarga Neuronal', 'El Sistema acelera tus nervios: más daño y 2 de Impulso.', { cost: 7, cooldown: 3, target: 'self', tags: ['buff'], self: [{ id: 'fortalecido', chance: 1, turns: 3 }], special: 'sobrecarga', exclusive: true });
sk('story', 'h_bioelectrica', 'Afinidad Bioeléctrica', 'Tu propia corriente baja por la daga. En un enemigo mojado, salta a los demás.', { cost: 5, power: 1.4, scale: 'mix', tags: ['rayo', 'fisico'], affinity: 'rayo', apply: [{ id: 'electrizado', chance: 0.5, turns: 2, power: 0.2 }], exclusive: true });
sk('story', 'h_lectura', 'Lectura de Flujo', 'Ves por dónde circula el maná y golpeas el nodo: baja 3 de guardia y marca.', { cost: 6, cooldown: 2, power: 0.8, scale: 'mix', tags: ['fisico', 'romper'], special: 'nodos', apply: [{ id: 'marca', chance: 1, turns: 3 }], exclusive: true });
sk('story', 'h_conduccion', 'Conducción Forzada', 'Usas al enemigo como cable: atraviesa el metal, puede paralizar y debilita la guardia.', { cost: 10, cooldown: 2, power: 2, scale: 'mag', tags: ['rayo', 'magico'], affinity: 'rayo', special: 'cortocircuito', apply: [{ id: 'paralizado', chance: 0.5, turns: 2 }], exclusive: true });
sk('story', 'h_paso', 'Paso de Relámpago', 'Lanzas la daga y apareces donde cae. Golpe casi siempre crítico y quedas difícil de seguir.', { cost: 8, cooldown: 3, power: 1.9, scale: 'mix', tags: ['rayo', 'fisico', 'critico'], affinity: 'rayo', self: [{ id: 'sigilo', chance: 1, turns: 1 }], exclusive: true });

// ===== Afinidades =====
sk('fuego', 'f_bola', 'Bola de fuego', 'Quema al objetivo.', { cost: 6, power: 1.5, scale: 'mag', tags: ['fuego', 'magico'], affinity: 'fuego', apply: [{ id: 'quemadura', chance: 0.7, turns: 3, power: 0.3 }] });
sk('fuego', 'f_muro', 'Muro de llamas', 'Quema a todos los enemigos.', { cost: 12, target: 'all', power: 0.9, scale: 'mag', tags: ['fuego', 'magico', 'area'], affinity: 'fuego', apply: [{ id: 'quemadura', chance: 0.5, turns: 2, power: 0.25 }], minLevel: 3 });
sk('fuego', 'f_puno', 'Puño ígneo', 'Golpe físico envuelto en fuego.', { cost: 5, power: 1.4, scale: 'mix', tags: ['fuego', 'fisico'], affinity: 'fuego', apply: [{ id: 'quemadura', chance: 0.4, turns: 2, power: 0.2 }] });
sk('agua', 'a_chorro', 'Chorro de agua', 'Moja al objetivo.', { cost: 5, power: 1.45, scale: 'mag', tags: ['agua', 'magico'], affinity: 'agua', apply: [{ id: 'mojado', chance: 1, turns: 3 }] });
sk('agua', 'a_ola', 'Ola', 'Moja a todos los enemigos.', { cost: 10, target: 'all', power: 0.8, scale: 'mag', tags: ['agua', 'magico', 'area'], affinity: 'agua', apply: [{ id: 'mojado', chance: 1, turns: 3 }], minLevel: 3 });
sk('agua', 'a_manantial', 'Manantial', 'Curación continua a tu grupo.', { cost: 9, target: 'allies', tags: ['agua', 'curacion'], affinity: 'agua', self: [{ id: 'regeneracion', chance: 1, turns: 3, power: 0.35 }] });
sk('rayo', 'r_chispa', 'Descarga', 'Rápida y electrizante.', { cost: 5, power: 1.4, scale: 'mag', tags: ['rayo', 'magico'], affinity: 'rayo', apply: [{ id: 'electrizado', chance: 0.6, turns: 2, power: 0.2 }] });
sk('rayo', 'r_cadena', 'Rayo en cadena', 'Salta entre enemigos distintos (hasta 3).', { cost: 11, target: 'random', hits: 3, power: 0.8, scale: 'mag', tags: ['rayo', 'magico', 'multigolpe'], affinity: 'rayo', minLevel: 3 });
sk('rayo', 'r_paso', 'Paso relámpago', 'Ataque veloz con alto crítico.', { cost: 6, power: 1.3, scale: 'atk', tags: ['rayo', 'fisico', 'critico'], affinity: 'rayo' });
sk('tierra', 't_roca', 'Lanza de roca', 'Puede enraizar.', { cost: 6, power: 1.4, scale: 'mix', tags: ['tierra', 'fisico'], affinity: 'tierra', apply: [{ id: 'enraizado', chance: 0.5, turns: 2 }] });
sk('tierra', 't_piel', 'Piel de piedra', 'Escudo grande.', { cost: 8, target: 'self', shield: 2, scale: 'mix', tags: ['tierra', 'escudo'], affinity: 'tierra' });
sk('tierra', 't_terremoto', 'Terremoto', 'Daño a todos; puede aturdir.', { cost: 13, target: 'all', power: 1, scale: 'mix', tags: ['tierra', 'area', 'aturdir'], affinity: 'tierra', apply: [{ id: 'aturdido', chance: 0.25, turns: 1 }], minLevel: 3 });
sk('viento', 'v_cuchilla', 'Cuchilla de viento', 'Corte que hace sangrar.', { cost: 5, power: 1.3, scale: 'mix', tags: ['viento', 'fisico'], affinity: 'viento', apply: [{ id: 'sangrado', chance: 0.5, turns: 3, power: 0.2 }] });
sk('viento', 'v_torbellino', 'Torbellino', 'Varios golpes rápidos.', { cost: 9, hits: 3, power: 0.6, scale: 'mix', tags: ['viento', 'multigolpe'], affinity: 'viento', minLevel: 4 });
sk('viento', 'v_velo', 'Velo de aire', 'Entras en sigilo.', { cost: 6, target: 'self', tags: ['viento', 'sigilo'], affinity: 'viento', self: [{ id: 'sigilo', chance: 1, turns: 2 }] });
sk('hielo', 'h_lanza', 'Lanza de hielo', 'Puede congelar.', { cost: 6, power: 1.4, scale: 'mag', tags: ['hielo', 'magico'], affinity: 'hielo', apply: [{ id: 'congelado', chance: 0.45, turns: 2 }] });
sk('hielo', 'h_ventisca', 'Ventisca', 'Congela a varios enemigos.', { cost: 12, target: 'all', power: 0.8, scale: 'mag', tags: ['hielo', 'magico', 'area'], affinity: 'hielo', apply: [{ id: 'congelado', chance: 0.3, turns: 1 }], minLevel: 3 });
sk('hielo', 'h_armadura', 'Armadura de escarcha', 'Escudo helado.', { cost: 7, target: 'self', shield: 1.6, scale: 'mag', tags: ['hielo', 'escudo'], affinity: 'hielo' });
sk('luz', 'l_rayo', 'Rayo sagrado', 'Daño que puede cegar.', { cost: 6, power: 1.4, scale: 'mag', tags: ['luz', 'magico'], affinity: 'luz', apply: [{ id: 'cegado', chance: 0.4, turns: 2 }] });
sk('luz', 'l_bendicion', 'Bendición', 'Cura a todo tu grupo.', { cost: 10, target: 'allies', heal: 1.3, scale: 'mag', tags: ['luz', 'curacion'], affinity: 'luz' });
sk('luz', 'l_purificar', 'Purificación', 'Daño extra por cada estado del enemigo.', { cost: 8, power: 1, scale: 'mag', tags: ['luz', 'purificar'], affinity: 'luz', minLevel: 5 });
sk('sombra', 's_garra', 'Garra sombría', 'Debilita al objetivo.', { cost: 5, power: 1.4, scale: 'mix', tags: ['sombra'], affinity: 'sombra', apply: [{ id: 'debil', chance: 0.5, turns: 2 }] });
sk('sombra', 's_drenar', 'Drenaje', 'Robas vida.', { cost: 8, power: 1.2, scale: 'mag', tags: ['sombra', 'magico', 'drenar'], affinity: 'sombra', special: 'drain' });
sk('sombra', 's_manto', 'Manto de noche', 'Sigilo y evasión.', { cost: 6, target: 'self', tags: ['sombra', 'sigilo'], affinity: 'sombra', self: [{ id: 'sigilo', chance: 1, turns: 2 }] });

// Ataques en área que faltaban (uno por afinidad)
sk('viento', 'v_tornado', 'Tornado', 'Daño a todos los enemigos; puede hacerlos sangrar.', { cost: 11, target: 'all', power: 0.85, scale: 'mix', tags: ['viento', 'area'], affinity: 'viento', apply: [{ id: 'sangrado', chance: 0.35, turns: 2, power: 0.15 }], minLevel: 3 });
sk('luz', 'l_nova', 'Nova sagrada', 'Daño a todos los enemigos; puede cegarlos.', { cost: 11, target: 'all', power: 0.85, scale: 'mag', tags: ['luz', 'magico', 'area'], affinity: 'luz', apply: [{ id: 'cegado', chance: 0.3, turns: 1 }], minLevel: 3 });
sk('sombra', 's_oleada', 'Oleada sombría', 'Daño a todos los enemigos; puede debilitarlos.', { cost: 11, target: 'all', power: 0.85, scale: 'mix', tags: ['sombra', 'area'], affinity: 'sombra', apply: [{ id: 'debil', chance: 0.4, turns: 2 }], minLevel: 3 });

// Evoluciones (maestría 3 del ataque básico de cada afinidad)
sk('fuego', 'f_bola_ev', 'Llamarada infernal', 'Bola de fuego evolucionada: quema al objetivo y salpica a los demás.', { cost: 7, power: 1.9, scale: 'mag', tags: ['fuego', 'magico'], affinity: 'fuego', special: 'splash', apply: [{ id: 'quemadura', chance: 0.9, turns: 3, power: 0.4 }], exclusive: true });
sk('agua', 'a_chorro_ev', 'Hidrocañón', 'Chorro evolucionado: moja y empuja con fuerza; salpica a los demás.', { cost: 6, power: 1.7, scale: 'mag', tags: ['agua', 'magico'], affinity: 'agua', special: 'splash', apply: [{ id: 'mojado', chance: 1, turns: 3 }, { id: 'debil', chance: 0.3, turns: 2 }], exclusive: true });
sk('rayo', 'r_chispa_ev', 'Lanza del trueno', 'Descarga evolucionada: electriza y salta a otro enemigo.', { cost: 6, power: 1.8, scale: 'mag', tags: ['rayo', 'magico'], affinity: 'rayo', special: 'splash', apply: [{ id: 'electrizado', chance: 0.8, turns: 2, power: 0.25 }], exclusive: true });
sk('tierra', 't_roca_ev', 'Pilar de la montaña', 'Lanza de roca evolucionada: enraiza y puede aturdir.', { cost: 7, power: 1.8, scale: 'mix', tags: ['tierra', 'fisico'], affinity: 'tierra', apply: [{ id: 'enraizado', chance: 0.7, turns: 2 }, { id: 'aturdido', chance: 0.25, turns: 1 }], exclusive: true });
sk('viento', 'v_cuchilla_ev', 'Hoja del vacío', 'Cuchilla evolucionada: dos cortes que hacen sangrar.', { cost: 6, hits: 2, power: 0.95, scale: 'mix', tags: ['viento', 'fisico', 'multigolpe'], affinity: 'viento', apply: [{ id: 'sangrado', chance: 0.6, turns: 3, power: 0.22 }], exclusive: true });
sk('hielo', 'h_lanza_ev', 'Lanza glacial', 'Lanza de hielo evolucionada: congela con más facilidad y salpica escarcha.', { cost: 7, power: 1.8, scale: 'mag', tags: ['hielo', 'magico'], affinity: 'hielo', special: 'splash', apply: [{ id: 'congelado', chance: 0.6, turns: 2 }], exclusive: true });
sk('luz', 'l_rayo_ev', 'Juicio solar', 'Rayo sagrado evolucionado: ciega y te cura un poco.', { cost: 7, power: 1.8, scale: 'mag', tags: ['luz', 'magico'], affinity: 'luz', special: 'drain_light', apply: [{ id: 'cegado', chance: 0.55, turns: 2 }], exclusive: true });
sk('sombra', 's_garra_ev', 'Garra del abismo', 'Garra evolucionada: debilita y roba vida.', { cost: 6, power: 1.8, scale: 'mix', tags: ['sombra', 'drenar'], affinity: 'sombra', special: 'drain', apply: [{ id: 'debil', chance: 0.7, turns: 2 }], exclusive: true });

// Evoluciones de ataques de clase (no todos evolucionan: la mayoría no lo hace)
sk('asesino', 'a_punalada_ev', 'Colmillo de Kasaka', 'Puñalada evolucionada: veneno paralizante y crítico enorme.', { cost: 5, power: 1.9, tags: ['fisico', 'critico', 'veneno'], apply: [{ id: 'veneno', chance: 0.8, turns: 3, power: 0.3 }, { id: 'paralizado', chance: 0.25, turns: 1 }], exclusive: true });
sk('tirador', 't_disparo_ev', 'Disparo del francotirador', 'Disparo evolucionado: atraviesa la defensa.', { cost: 5, power: 1.9, tags: ['fisico', 'distancia', 'perforar'], special: 'pierce', exclusive: true });
sk('mago', 'm_misil_ev', 'Lanza arcana', 'Misil evolucionado: rompe guardias.', { cost: 5, power: 2, scale: 'mag', tags: ['magico', 'romper'], exclusive: true });
sk('guerrero', 'g_tajo_ev', 'Tajo del vencedor', 'Tajo evolucionado: rompe guardias y te fortalece.', { cost: 5, power: 2, tags: ['fisico', 'romper'], self: [{ id: 'fortalecido', chance: 0.5, turns: 2 }], exclusive: true });

// ===== Fusiones de ataques (liberan un hueco; recetas en el Códice) =====
const fu = (id: string, name: string, desc: string, o: Opt) => sk('fusion', id, name, desc, { exclusive: true, ...o });
fu('fu_tornado_fuego', 'Tornado de fuego', 'Fuego y viento: arrasa a todos, quema y hace sangrar.', { cost: 12, target: 'all', power: 0.98, scale: 'mix', tags: ['fuego', 'viento', 'area'], affinity: 'fuego', apply: [{ id: 'quemadura', chance: 0.6, turns: 3, power: 0.3 }, { id: 'sangrado', chance: 0.4, turns: 2, power: 0.2 }] });
fu('fu_electrolisis', 'Electrólisis', 'Agua y rayo: moja, electriza y paraliza.', { cost: 9, power: 1.9, scale: 'mag', tags: ['agua', 'rayo', 'magico'], affinity: 'rayo', apply: [{ id: 'mojado', chance: 1, turns: 3 }, { id: 'paralizado', chance: 0.45, turns: 2 }] });
fu('fu_cuchillas_escarcha', 'Cuchillas de escarcha', 'Hielo y viento: tres cortes helados a enemigos al azar.', { cost: 10, target: 'random', hits: 3, power: 0.85, scale: 'mix', tags: ['hielo', 'viento', 'multigolpe'], affinity: 'hielo', apply: [{ id: 'escarcha', chance: 1, turns: 3 }] });
fu('fu_magma', 'Puño de magma', 'Tierra y fuego: quema y enraiza; rompe guardias.', { cost: 9, power: 2.1, scale: 'mix', tags: ['fuego', 'tierra', 'fisico', 'romper'], affinity: 'tierra', apply: [{ id: 'quemadura', chance: 0.7, turns: 3, power: 0.3 }, { id: 'enraizado', chance: 0.6, turns: 2 }] });
fu('fu_eclipse', 'Eclipse', 'Luz y sombra: ciega, debilita y roba vida.', { cost: 11, power: 2.1, scale: 'mix', tags: ['luz', 'sombra', 'magico'], affinity: 'sombra', special: 'drain', apply: [{ id: 'cegado', chance: 0.6, turns: 2 }, { id: 'debil', chance: 0.6, turns: 2 }] });
fu('fu_combo', 'Combo demoledor', 'Dos golpes brutales que pueden aturdir.', { cost: 7, hits: 2, power: 1.1, tags: ['fisico', 'multigolpe', 'aturdir'], apply: [{ id: 'aturdido', chance: 0.35, turns: 1 }] });
fu('fu_postura', 'Postura del maestro', 'Escudo enorme y te fortaleces.', { cost: 9, target: 'self', shield: 2.2, scale: 'mix', tags: ['escudo', 'buff'], self: [{ id: 'fortalecido', chance: 1, turns: 3 }] });
fu('fu_rugido', 'Rugido de guerra', 'Golpea a todos, los debilita y te fortalece.', { cost: 11, target: 'all', power: 0.9, tags: ['fisico', 'area', 'debuff'], apply: [{ id: 'debil', chance: 0.8, turns: 2 }], self: [{ id: 'fortalecido', chance: 1, turns: 2 }] });
fu('fu_tormenta_electrica', 'Tormenta eléctrica', 'Ola y cadena: todos mojados y paralizados.', { cost: 14, target: 'all', power: 1.2, scale: 'mag', tags: ['agua', 'rayo', 'magico', 'area'], affinity: 'rayo', apply: [{ id: 'mojado', chance: 1, turns: 2 }, { id: 'paralizado', chance: 0.3, turns: 1 }] });
fu('fu_vapor', 'Explosión de vapor', 'Solo con fuego y agua evolucionados: quema, moja y ciega a todos.', { cost: 15, target: 'all', power: 1.7, scale: 'mag', tags: ['fuego', 'agua', 'magico', 'area'], affinity: 'agua', apply: [{ id: 'quemadura', chance: 0.7, turns: 3, power: 0.35 }, { id: 'cegado', chance: 0.4, turns: 2 }] });
fu('fu_tempestad', 'Tempestad', 'Solo con rayo y viento evolucionados: cinco descargas cortantes.', { cost: 14, target: 'random', hits: 5, power: 0.75, scale: 'mix', tags: ['rayo', 'viento', 'multigolpe'], affinity: 'rayo', apply: [{ id: 'paralizado', chance: 0.15, turns: 1 }, { id: 'sangrado', chance: 0.25, turns: 2, power: 0.2 }] });
fu('fu_devorador', 'Devorador', 'Solo con la Garra del abismo: devora la vida del objetivo.', { cost: 12, power: 2.4, scale: 'mag', tags: ['sombra', 'drenar', 'magico'], affinity: 'sombra', special: 'drain', apply: [{ id: 'debil', chance: 1, turns: 3 }] });
fu('fu_glaciar', 'Glaciar', 'Solo con hielo y tierra evolucionados: sepulta en hielo.', { cost: 14, power: 2.5, scale: 'mix', tags: ['hielo', 'tierra', 'romper'], affinity: 'hielo', apply: [{ id: 'congelado', chance: 0.6, turns: 2 }, { id: 'enraizado', chance: 0.8, turns: 2 }] });
fu('fu_lluvia_sagrada', 'Lluvia sagrada', 'Luz y agua: cura mucho, purifica y regenera.', { cost: 13, target: 'allies', heal: 1.7, scale: 'mag', tags: ['luz', 'agua', 'curacion'], affinity: 'luz', special: 'cleanse', self: [{ id: 'regeneracion', chance: 1, turns: 3, power: 0.3 }] });
fu('fu_sentencia', 'Sentencia', 'Marca y corta: remata a los heridos.', { cost: 10, power: 1.8, tags: ['fisico', 'critico', 'sangrado'], special: 'execute', apply: [{ id: 'marca', chance: 1, turns: 3 }, { id: 'sangrado', chance: 1, turns: 3, power: 0.3 }] });
fu('fu_rafaga_marcada', 'Ráfaga marcada', 'Tres flechas que marcan a sus presas.', { cost: 9, target: 'random', hits: 3, power: 0.85, tags: ['fisico', 'distancia', 'multigolpe'], apply: [{ id: 'marca', chance: 0.7, turns: 3 }] });
fu('fu_alfa', 'Llamada del alfa', 'Dos lobos que atacan dos veces este turno.', { cost: 12, target: 'self', tags: ['invocacion'], summon: 'lobo2', special: 'command' });

// ----- v5: misma afinidad -----
fu('fu_tormenta_encadenada', 'Tormenta encadenada', 'Rayo puro: salta entre todos los enemigos y paraliza.', { cost: 12, target: 'all', power: 1.2, scale: 'mag', tags: ['rayo', 'area', 'magico'], affinity: 'rayo', apply: [{ id: 'electrizado', chance: 1, turns: 3, power: 0.4 }, { id: 'paralizado', chance: 0.3, turns: 1 }] });
fu('fu_infierno', 'Infierno', 'Fuego puro: un mar de llamas que no se apaga.', { cost: 13, target: 'all', power: 1.25, scale: 'mag', tags: ['fuego', 'area', 'magico'], affinity: 'fuego', apply: [{ id: 'quemadura', chance: 1, turns: 4, power: 0.35 }] });
fu('fu_maremoto', 'Maremoto', 'Agua pura: arrasa, moja y debilita.', { cost: 12, target: 'all', power: 1.15, scale: 'mag', tags: ['agua', 'area', 'magico'], affinity: 'agua', apply: [{ id: 'mojado', chance: 1, turns: 3 }, { id: 'debil', chance: 0.5, turns: 2 }] });
fu('fu_cataclismo', 'Cataclismo', 'Tierra pura: la tierra se abre; aturde y rompe guardias.', { cost: 13, target: 'all', power: 1.25, scale: 'mix', tags: ['tierra', 'area', 'romper', 'aturdir'], affinity: 'tierra', apply: [{ id: 'aturdido', chance: 0.35, turns: 1 }] });
fu('fu_ciclon', 'Ciclón', 'Viento puro: seis cortes al azar que hacen sangrar.', { cost: 11, target: 'random', hits: 6, power: 0.7, scale: 'mix', tags: ['viento', 'multigolpe'], affinity: 'viento', apply: [{ id: 'sangrado', chance: 0.5, turns: 2, power: 0.2 }] });
fu('fu_cero_absoluto', 'Cero absoluto', 'Hielo puro: congela a todos.', { cost: 13, target: 'all', power: 1.1, scale: 'mag', tags: ['hielo', 'area', 'magico'], affinity: 'hielo', apply: [{ id: 'escarcha', chance: 1, turns: 3 }, { id: 'congelado', chance: 0.35, turns: 1 }] });
fu('fu_amanecer', 'Amanecer', 'Luz pura: golpea a todos y cura a tu grupo.', { cost: 13, target: 'all', power: 1.1, scale: 'mag', tags: ['luz', 'area', 'magico'], affinity: 'luz', apply: [{ id: 'cegado', chance: 0.5, turns: 2 }], self: [{ id: 'regeneracion', chance: 1, turns: 3, power: 0.3 }] });
fu('fu_noche_eterna', 'Noche eterna', 'Sombra pura: todos se debilitan y tú te ocultas.', { cost: 12, target: 'all', power: 0.98, scale: 'mix', tags: ['sombra', 'area', 'debuff'], affinity: 'sombra', apply: [{ id: 'debil', chance: 1, turns: 3 }], self: [{ id: 'sigilo', chance: 1, turns: 1 }] });
// ----- v5: afinidades distintas -----
fu('fu_plasma', 'Plasma', 'Rayo y fuego: quema y electriza a la vez.', { cost: 10, power: 2.1, scale: 'mag', tags: ['rayo', 'fuego', 'magico'], affinity: 'rayo', apply: [{ id: 'quemadura', chance: 0.7, turns: 3, power: 0.3 }, { id: 'electrizado', chance: 0.7, turns: 3, power: 0.3 }] });
fu('fu_coraza_volcanica', 'Coraza volcánica', 'Tierra y fuego: escudo enorme que quema a quien te golpea.', { cost: 10, target: 'self', shield: 2.6, scale: 'mix', tags: ['tierra', 'fuego', 'escudo'], affinity: 'tierra', self: [{ id: 'fortalecido', chance: 1, turns: 2 }] });
fu('fu_marea_helada', 'Marea helada', 'Agua y hielo: moja y congela a todos.', { cost: 12, target: 'all', power: 1.05, scale: 'mag', tags: ['agua', 'hielo', 'area'], affinity: 'hielo', apply: [{ id: 'mojado', chance: 1, turns: 2 }, { id: 'congelado', chance: 0.4, turns: 1 }] });
fu('fu_relampago_fantasma', 'Relámpago fantasma', 'Rayo y viento: golpe veloz desde el sigilo, crítico casi seguro.', { cost: 9, power: 1.9, tags: ['rayo', 'viento', 'fisico', 'critico'], affinity: 'rayo', self: [{ id: 'sigilo', chance: 1, turns: 1 }] });
fu('fu_santuario_piedra', 'Santuario de piedra', 'Luz y tierra: escudo para todo el grupo.', { cost: 12, target: 'allies', shield: 1.6, scale: 'mag', tags: ['luz', 'tierra', 'escudo'], affinity: 'luz' });
fu('fu_niebla_sombria', 'Niebla sombría', 'Sombra y viento: el grupo desaparece en la niebla.', { cost: 10, target: 'allies', tags: ['sombra', 'viento', 'sigilo', 'buff'], affinity: 'sombra', self: [{ id: 'sigilo', chance: 1, turns: 2 }, { id: 'fortalecido', chance: 1, turns: 2 }] });
fu('fu_hielo_sagrado', 'Hielo sagrado', 'Luz y hielo: una lanza que ciega y congela.', { cost: 10, power: 2, scale: 'mag', tags: ['luz', 'hielo', 'magico'], affinity: 'luz', apply: [{ id: 'cegado', chance: 0.5, turns: 2 }, { id: 'escarcha', chance: 1, turns: 3 }] });
fu('fu_lodo', 'Ciénaga', 'Agua y tierra: enraiza y debilita a todos.', { cost: 11, target: 'all', power: 0.95, scale: 'mag', tags: ['agua', 'tierra', 'area', 'debuff'], affinity: 'agua', apply: [{ id: 'enraizado', chance: 0.7, turns: 2 }, { id: 'debil', chance: 0.6, turns: 2 }] });
// ----- v5: clase + afinidad -----
fu('fu_paso_asesino', 'Paso del asesino', 'Puñalada y sombra: apareces tras el enemigo; crítico y sangrado.', { cost: 8, power: 2.1, tags: ['fisico', 'sombra', 'critico'], affinity: 'sombra', apply: [{ id: 'sangrado', chance: 0.8, turns: 3, power: 0.3 }] });
fu('fu_flecha_trueno', 'Flecha del trueno', 'Disparo y rayo: atraviesa la defensa y paraliza.', { cost: 8, power: 1.9, tags: ['fisico', 'distancia', 'rayo', 'perforar'], affinity: 'rayo', special: 'pierce', apply: [{ id: 'paralizado', chance: 0.35, turns: 1 }] });
fu('fu_tajo_igneo', 'Tajo ígneo', 'Tajo y fuego: un corte que rompe guardias y quema.', { cost: 8, power: 2, tags: ['fisico', 'fuego', 'romper'], affinity: 'fuego', apply: [{ id: 'quemadura', chance: 0.8, turns: 3, power: 0.3 }] });
fu('fu_misil_glacial', 'Misil glacial', 'Misil y hielo: tres misiles que congelan.', { cost: 9, target: 'random', hits: 3, power: 0.85, scale: 'mag', tags: ['magico', 'hielo', 'multigolpe'], affinity: 'hielo', apply: [{ id: 'escarcha', chance: 1, turns: 3 }] });
fu('fu_gracia', 'Gracia divina', 'Curación y bendición: curas mucho y fortaleces al grupo.', { cost: 12, target: 'allies', heal: 1.8, scale: 'mag', tags: ['curacion', 'luz', 'buff'], affinity: 'luz', self: [{ id: 'fortalecido', chance: 1, turns: 2 }] });
fu('fu_lobo_viento', 'Lobo del vendaval', 'Lobo y viento: un lobo veloz que ataca dos veces.', { cost: 10, target: 'self', tags: ['invocacion', 'viento'], affinity: 'viento', summon: 'lobo2', special: 'command' });
fu('fu_bastion', 'Bastión', 'Muro de escudo y piedra: escudo inmenso y provocas.', { cost: 10, target: 'self', shield: 3, scale: 'mix', tags: ['tierra', 'escudo', 'provocar'], affinity: 'tierra', self: [{ id: 'provocar', chance: 1, turns: 2 }] });
fu('fu_hoja_toxica', 'Hoja tóxica', 'Veneno y agua: un veneno que se extiende a todos.', { cost: 10, target: 'all', power: 0.9, tags: ['veneno', 'agua', 'area'], affinity: 'agua', apply: [{ id: 'veneno', chance: 1, turns: 3, power: 0.35 }] });
// ----- v5: técnicas de las armas forjadas (solo con el arma equipada) -----
for (const [aff, name, st] of [['fuego', 'Filo ardiente', 'quemadura'], ['agua', 'Filo de marea', 'mojado'], ['rayo', 'Filo del trueno', 'paralizado'], ['tierra', 'Filo sísmico', 'enraizado'], ['viento', 'Filo del vendaval', 'sangrado'], ['hielo', 'Filo gélido', 'escarcha'], ['luz', 'Filo radiante', 'cegado'], ['sombra', 'Filo sombrío', 'debil']] as const) {
  sk('arma', `wf_${aff}`, name, `Técnica del arma forjada: golpe de ${aff} que rompe guardias.`, { cost: 7, power: 1.9, scale: 'mix', tags: [aff, 'fisico', 'romper'], affinity: aff, apply: [{ id: st, chance: 0.6, turns: 2, power: 0.3 }], exclusive: true });
}
// ----- v5: «Arte» genérico: dos ataques de la misma afinidad con maestría 3 -----
for (const [aff, name] of [['fuego', 'Arte del fuego'], ['agua', 'Arte del agua'], ['rayo', 'Arte del rayo'], ['tierra', 'Arte de la tierra'], ['viento', 'Arte del viento'], ['hielo', 'Arte del hielo'], ['luz', 'Arte de la luz'], ['sombra', 'Arte de la sombra']] as const) {
  fu(`fu_arte_${aff}`, name, `Dos técnicas dominadas de ${aff} hechas una: golpe enorme que rompe guardias.`, { cost: 11, power: 2.5, scale: 'mix', tags: [aff, 'romper'], affinity: aff });
}
fu('fu_singularidad', 'Singularidad', 'Seis proyectiles arcanos al azar.', { cost: 13, target: 'random', hits: 6, power: 0.6, scale: 'mag', tags: ['magico', 'multigolpe'] });
fu('fu_tajo_titan', 'Tajo del titán', 'Solo con el Tajo evolucionado: aturde y destroza la guardia.', { cost: 11, power: 2.6, tags: ['fisico', 'romper', 'aturdir'], apply: [{ id: 'aturdido', chance: 0.5, turns: 1 }] });
fu('fu_supernova', 'Supernova', 'Solo con luz y fuego evolucionados: ciega y quema a todos.', { cost: 16, target: 'all', power: 1.9, scale: 'mag', tags: ['luz', 'fuego', 'magico', 'area'], affinity: 'luz', apply: [{ id: 'quemadura', chance: 0.7, turns: 3, power: 0.3 }, { id: 'cegado', chance: 0.5, turns: 2 }] });
fu('fu_veneno_sombra', 'Toxina de sombra', 'Sombra y veneno: el veneno se extiende a todos.', { cost: 11, power: 1.4, scale: 'mix', tags: ['sombra', 'veneno'], affinity: 'sombra', special: 'spread', apply: [{ id: 'veneno', chance: 1, turns: 4, power: 0.3 }, { id: 'debil', chance: 0.5, turns: 2 }] });

// ===== Guerrero =====
sk('guerrero', 'g_tajo', 'Tajo', 'Corte potente.', { cost: 4, power: 1.6, tags: ['fisico'], exclusive: true });
sk('guerrero', 'g_escudo', 'Muro de escudo', 'Gran escudo y provocas.', { cost: 8, target: 'self', shield: 2.2, scale: 'atk', tags: ['escudo', 'provocar'], self: [{ id: 'provocar', chance: 1, turns: 2 }] });
sk('guerrero', 'g_contra', 'Postura de contraataque', 'Devuelves parte del daño.', { cost: 7, target: 'self', tags: ['contraataque', 'escudo'], shield: 1, scale: 'atk', special: 'counter' });
sk('guerrero', 'g_torbellino', 'Golpe giratorio', 'Golpea a todos.', { cost: 10, target: 'all', power: 1.1, tags: ['fisico', 'area'], minLevel: 12 });
sk('guerrero', 'g_aplastar', 'Aplastar', 'Puede aturdir.', { cost: 8, power: 1.8, tags: ['fisico', 'aturdir'], apply: [{ id: 'aturdido', chance: 0.4, turns: 1 }] });
sk('guerrero', 'g_furia', 'Furia', 'Te fortaleces mucho, pero bajas la guardia.', { cost: 6, target: 'self', tags: ['buff'], self: [{ id: 'fortalecido', chance: 1, turns: 4 }] });
sk('guerrero', 'g_ejecutar', 'Ejecutar', 'Daño enorme a enemigos heridos.', { cost: 12, power: 1.5, tags: ['fisico', 'critico'], special: 'execute', minLevel: 15 });
sk('guerrero', 'g_sangria', 'Hoja dentada', 'Hace sangrar.', { cost: 6, power: 1.3, tags: ['fisico', 'sangrado'], apply: [{ id: 'sangrado', chance: 0.8, turns: 3, power: 0.25 }] });

// ===== Asesino =====
sk('asesino', 'a_punalada', 'Puñalada', 'Alto crítico.', { cost: 4, power: 1.5, tags: ['fisico', 'critico'], exclusive: true });
sk('asesino', 'a_sigilo', 'Sigilo', 'Desapareces de la vista.', { cost: 5, target: 'self', tags: ['sigilo'], self: [{ id: 'sigilo', chance: 1, turns: 2 }] });
sk('asesino', 'a_veneno', 'Hoja envenenada', 'Envenena.', { cost: 6, power: 1.1, tags: ['fisico', 'veneno'], apply: [{ id: 'veneno', chance: 0.9, turns: 4, power: 0.25 }] });
sk('asesino', 'a_corte', 'Corte arterial', 'Sangrado fuerte.', { cost: 6, power: 1.2, tags: ['fisico', 'sangrado'], apply: [{ id: 'sangrado', chance: 1, turns: 3, power: 0.35 }] });
sk('asesino', 'a_rafaga', 'Ráfaga de cuchillas', 'Muchos golpes rápidos.', { cost: 10, hits: 4, power: 0.5, tags: ['fisico', 'multigolpe'], minLevel: 12 });
sk('asesino', 'a_asesinato', 'Asesinato', 'Enorme daño desde el sigilo.', { cost: 12, power: 2.4, tags: ['fisico', 'critico'], special: 'assassinate', minLevel: 15 });
sk('asesino', 'a_humo', 'Bomba de humo', 'Ciega a todos los enemigos.', { cost: 8, target: 'all', tags: ['debuff'], apply: [{ id: 'cegado', chance: 0.7, turns: 2 }] });
sk('asesino', 'a_marca', 'Marca de muerte', 'Marca al objetivo.', { cost: 5, power: 0.8, tags: ['marca'], apply: [{ id: 'marca', chance: 1, turns: 3 }] });

// ===== Mago =====
sk('mago', 'm_misil', 'Misil arcano', 'Daño mágico fiable.', { cost: 4, power: 1.6, scale: 'mag', tags: ['magico'], exclusive: true });
sk('mago', 'm_explosion', 'Explosión arcana', 'Daño a todos.', { cost: 12, target: 'all', power: 1.2, scale: 'mag', tags: ['magico', 'area'], minLevel: 12 });
sk('mago', 'm_barrera', 'Barrera mágica', 'Escudo mágico.', { cost: 8, target: 'self', shield: 2, scale: 'mag', tags: ['escudo'] });
sk('mago', 'm_meteoro', 'Meteoro', 'Daño enorme a un objetivo.', { cost: 16, power: 2.6, scale: 'mag', tags: ['magico', 'fuego', 'tierra'], minLevel: 16, cooldown: 2 });
sk('mago', 'm_ralentizar', 'Ralentizar', 'El objetivo queda enraizado y débil.', { cost: 6, power: 0.5, scale: 'mag', tags: ['debuff'], apply: [{ id: 'enraizado', chance: 1, turns: 2 }, { id: 'debil', chance: 0.6, turns: 2 }] });
sk('mago', 'm_canalizar', 'Canalizar', 'Recuperas maná.', { cost: 0, target: 'self', tags: ['buff'], special: 'mana', cooldown: 3 });
sk('mago', 'm_prisma', 'Prisma elemental', 'Golpea con todas tus afinidades.', { cost: 10, power: 1.3, scale: 'mag', tags: ['magico'], special: 'prism', minLevel: 14 });
sk('mago', 'm_tormenta', 'Tormenta arcana', 'Golpes mágicos aleatorios.', { cost: 12, target: 'random', hits: 4, power: 0.7, scale: 'mag', tags: ['magico', 'multigolpe'] });

// ===== Sanador =====
sk('sanador', 's_curar', 'Curar', 'Cura a tu grupo.', { cost: 6, target: 'allies', heal: 1.4, scale: 'mag', tags: ['curacion'], exclusive: true });
sk('sanador', 's_escudo', 'Égida', 'Escudo para todo tu grupo.', { cost: 9, target: 'allies', shield: 1.4, scale: 'mag', tags: ['escudo', 'luz'] });
sk('sanador', 's_purgar', 'Purgar', 'Limpia estados negativos y cura.', { cost: 7, target: 'allies', heal: 0.8, scale: 'mag', tags: ['purificar', 'curacion'], special: 'cleanse' });
sk('sanador', 's_castigo', 'Castigo divino', 'Daño sagrado.', { cost: 6, power: 1.5, scale: 'mag', tags: ['luz', 'magico'] });
sk('sanador', 's_renacer', 'Renacer', 'Regeneración fuerte.', { cost: 10, target: 'allies', tags: ['curacion'], self: [{ id: 'regeneracion', chance: 1, turns: 4, power: 0.5 }], minLevel: 12 });
sk('sanador', 's_juicio', 'Juicio', 'Más daño cuantos más estados tenga el enemigo.', { cost: 10, power: 1.2, scale: 'mag', tags: ['luz', 'purificar'], minLevel: 15 });
sk('sanador', 's_bendito', 'Arma bendita', 'Te fortaleces y te curas.', { cost: 7, target: 'self', heal: 0.6, scale: 'mag', tags: ['buff', 'curacion'], self: [{ id: 'fortalecido', chance: 1, turns: 3 }] });
sk('sanador', 's_luz_cegadora', 'Destello', 'Ciega a todos.', { cost: 8, target: 'all', power: 0.4, scale: 'mag', tags: ['luz'], apply: [{ id: 'cegado', chance: 0.6, turns: 2 }] });

// ===== Tirador =====
sk('tirador', 't_disparo', 'Disparo certero', 'Disparo preciso.', { cost: 4, power: 1.5, tags: ['fisico', 'distancia'], exclusive: true });
sk('tirador', 't_marca', 'Marcar presa', 'Marca al objetivo.', { cost: 4, power: 0.7, tags: ['marca', 'distancia'], apply: [{ id: 'marca', chance: 1, turns: 4 }] });
sk('tirador', 't_lluvia', 'Lluvia de flechas', 'Daño a todos.', { cost: 10, target: 'all', power: 0.9, tags: ['fisico', 'area', 'distancia'], minLevel: 12 });
sk('tirador', 't_perforante', 'Flecha perforante', 'Ignora parte de la defensa.', { cost: 7, power: 1.6, tags: ['fisico', 'perforar', 'distancia'], special: 'pierce' });
sk('tirador', 't_trampa', 'Trampa', 'Enraiza al objetivo.', { cost: 6, power: 0.6, tags: ['trampa'], apply: [{ id: 'enraizado', chance: 1, turns: 2 }, { id: 'sangrado', chance: 0.5, turns: 2, power: 0.2 }] });
sk('tirador', 't_doble', 'Doble disparo', 'Dos flechas.', { cost: 6, hits: 2, power: 0.9, tags: ['fisico', 'multigolpe', 'distancia'] });
sk('tirador', 't_ojo', 'Ojo de halcón', 'Tu siguiente ataque es crítico.', { cost: 5, target: 'self', tags: ['critico'], self: [{ id: 'sigilo', chance: 1, turns: 1 }] });
sk('tirador', 't_tiro_final', 'Tiro final', 'Remata a enemigos heridos.', { cost: 12, power: 1.6, tags: ['fisico', 'critico', 'distancia'], special: 'execute', minLevel: 15 });

// ===== Invocador =====
sk('invocador', 'i_lobo', 'Invocar lobo', 'Un lobo lucha a tu lado.', { cost: 8, target: 'self', tags: ['invocacion'], summon: 'lobo', exclusive: true });
sk('invocador', 'i_golem', 'Invocar gólem', 'Un gólem que provoca y aguanta.', { cost: 12, target: 'self', tags: ['invocacion', 'tierra', 'provocar'], summon: 'golem', minLevel: 11 });
sk('invocador', 'i_espiritu', 'Espíritu sanador', 'Un espíritu que cura.', { cost: 10, target: 'self', tags: ['invocacion', 'curacion'], summon: 'espiritu' });
sk('invocador', 'i_sacrificio', 'Sacrificio', 'Sacrificas una invocación: gran daño.', { cost: 4, power: 2.2, scale: 'mag', tags: ['sacrificio', 'invocacion'], special: 'sacrifice' });
sk('invocador', 'i_orden', 'Orden de ataque', 'Tus invocaciones atacan dos veces.', { cost: 6, target: 'self', tags: ['invocacion'], special: 'command' });
sk('invocador', 'i_enjambre', 'Enjambre', 'Muchas criaturas menores.', { cost: 14, target: 'self', tags: ['invocacion', 'multigolpe'], summon: 'enjambre', minLevel: 14 });
sk('invocador', 'i_vinculo', 'Vínculo vital', 'Tus invocaciones te curan al golpear.', { cost: 7, target: 'self', tags: ['invocacion', 'curacion'], self: [{ id: 'regeneracion', chance: 1, turns: 3, power: 0.3 }] });
sk('invocador', 'i_bestia', 'Bestia elemental', 'Invoca una bestia de tu afinidad.', { cost: 14, target: 'self', tags: ['invocacion'], summon: 'elemental', minLevel: 16 });

// ===== Híbridas =====
sk('espectros', 'h_espectro', 'Invocar espectro', 'Espectro que ataca y hace sangrar.', { cost: 9, target: 'self', tags: ['invocacion', 'sombra', 'sangrado'], summon: 'espectro', exclusive: true });
sk('espectros', 'h_lamento', 'Lamento', 'Tus espectros aterran: todos débiles.', { cost: 10, target: 'all', power: 0.6, scale: 'mag', tags: ['sombra', 'debuff'], apply: [{ id: 'debil', chance: 1, turns: 2 }], exclusive: true });
sk('paladin', 'h_juramento', 'Juramento', 'Escudo para todos y provocas.', { cost: 10, target: 'allies', shield: 1.8, scale: 'mix', tags: ['escudo', 'luz', 'provocar'], self: [{ id: 'provocar', chance: 1, turns: 2 }], exclusive: true });
sk('paladin', 'h_martillo', 'Martillo sagrado', 'Golpe físico-sagrado que cura.', { cost: 9, power: 1.8, scale: 'mix', tags: ['luz', 'fisico', 'curacion'], heal: 0.5, exclusive: true });
sk('arcano', 'h_flecha_arcana', 'Flecha arcana', 'Disparo con tu afinidad.', { cost: 6, power: 1.7, scale: 'mix', tags: ['distancia', 'magico'], special: 'prism', exclusive: true });
sk('arcano', 'h_lluvia_arcana', 'Lluvia arcana', 'Flechas mágicas a todos.', { cost: 12, target: 'all', power: 1.1, scale: 'mix', tags: ['distancia', 'magico', 'area'], exclusive: true });
sk('danzarin', 'h_danza', 'Danza de hojas', 'Cinco cortes.', { cost: 10, hits: 5, power: 0.55, tags: ['fisico', 'multigolpe', 'sangrado'], apply: [{ id: 'sangrado', chance: 0.3, turns: 2, power: 0.15 }], exclusive: true });
sk('danzarin', 'h_remolino', 'Remolino de acero', 'Golpea a todos dos veces.', { cost: 14, target: 'all', hits: 2, power: 0.7, tags: ['fisico', 'area'], exclusive: true });
sk('pastor', 'h_almas', 'Llamada de almas', 'Invoca almas que curan y atacan.', { cost: 10, target: 'self', tags: ['invocacion', 'curacion'], summon: 'alma', exclusive: true });
sk('pastor', 'h_guia', 'Guía de almas', 'Cura mucho y purifica.', { cost: 12, target: 'allies', heal: 2, scale: 'mag', tags: ['curacion', 'purificar'], special: 'cleanse', exclusive: true });
sk('runico', 'h_runa', 'Runa de poder', 'Golpe con runa de tu afinidad.', { cost: 7, power: 1.8, scale: 'mix', tags: ['fisico', 'magico'], special: 'prism', exclusive: true });
sk('runico', 'h_armadura_runica', 'Armadura rúnica', 'Escudo y te fortaleces.', { cost: 10, target: 'self', shield: 2, scale: 'mix', tags: ['escudo', 'buff'], self: [{ id: 'fortalecido', chance: 1, turns: 3 }], exclusive: true });
sk('acechador', 'h_acecho', 'Disparo desde la sombra', 'Crítico enorme en sigilo.', { cost: 9, power: 2, tags: ['distancia', 'critico', 'sombra'], special: 'assassinate', exclusive: true });
sk('acechador', 'h_niebla', 'Niebla nocturna', 'Sigilo y ciega a todos.', { cost: 9, target: 'all', tags: ['sigilo', 'sombra'], apply: [{ id: 'cegado', chance: 0.6, turns: 2 }], self: [{ id: 'sigilo', chance: 1, turns: 2 }], exclusive: true });
sk('bestias', 'h_manada', 'Llamar a la manada', 'Dos lobos luchan contigo.', { cost: 12, target: 'self', tags: ['invocacion', 'fisico'], summon: 'lobo2', exclusive: true });
sk('bestias', 'h_rugido', 'Rugido salvaje', 'Tu grupo se fortalece.', { cost: 8, target: 'allies', tags: ['buff'], self: [{ id: 'fortalecido', chance: 1, turns: 3 }], exclusive: true });
sk('avatar', 'h_avatar', 'Código del sistema', 'Daño masivo de todas tus afinidades.', { cost: 15, target: 'all', power: 1.8, scale: 'mix', tags: ['magico', 'area'], special: 'prism', exclusive: true });

// ===== Ocultas =====
sk('nigromante', 'n_levantar', 'Levantar muertos', 'Levanta a un soldado no-muerto.', { cost: 9, target: 'self', tags: ['invocacion', 'sombra'], summon: 'esqueleto', exclusive: true });
sk('nigromante', 'n_drenar', 'Toque mortal', 'Roba vida y debilita.', { cost: 7, power: 1.5, scale: 'mag', tags: ['sombra', 'drenar'], special: 'drain', apply: [{ id: 'debil', chance: 0.5, turns: 2 }], exclusive: true });
sk('nigromante', 'n_explosion', 'Explosión de cadáver', 'Sacrifica a un no-muerto: daño a todos.', { cost: 6, target: 'all', power: 1.6, scale: 'mag', tags: ['sacrificio', 'sombra', 'area'], special: 'sacrifice', exclusive: true });
sk('sombras', 'sm_extraccion', 'Extracción de sombras', '«Levántate». Extrae la sombra del enemigo más fuerte derrotado.', { cost: 10, target: 'self', tags: ['invocacion', 'sombra'], special: 'extract', exclusive: true });
sk('sombras', 'sm_dominio', 'Dominio del Monarca', 'Tus sombras se fortalecen y el enemigo tiembla.', { cost: 12, target: 'all', power: 1.2, scale: 'mix', tags: ['sombra', 'area', 'debuff'], apply: [{ id: 'debil', chance: 1, turns: 3 }], exclusive: true });
sk('sombras', 'sm_intercambio', 'Intercambio de sombras', 'Te mueves entre sombras: sigilo y crítico.', { cost: 8, target: 'self', tags: ['sombra', 'sigilo'], self: [{ id: 'sigilo', chance: 1, turns: 2 }, { id: 'fortalecido', chance: 1, turns: 2 }], exclusive: true });
// v5 · clases ocultas nuevas
sk('llamas_blancas', 'ob_llama_blanca', 'Llama blanca', 'El fuego de Baran: quema y paraliza.', { cost: 9, power: 2.1, scale: 'mag', tags: ['fuego', 'rayo', 'magico'], affinity: 'fuego', apply: [{ id: 'quemadura', chance: 0.9, turns: 3, power: 0.35 }, { id: 'paralizado', chance: 0.35, turns: 1 }], exclusive: true });
sk('llamas_blancas', 'ob_legion', 'Legión demoníaca', 'Llamas a dos demonios de tu legión.', { cost: 12, target: 'self', tags: ['invocacion', 'fuego'], summon: 'demonio_legion', exclusive: true });
sk('llamas_blancas', 'ob_juicio', 'Juicio del rey demonio', 'Rayos blancos sobre todos.', { cost: 16, target: 'all', power: 1.3, scale: 'mag', tags: ['rayo', 'fuego', 'area'], affinity: 'rayo', cooldown: 3, apply: [{ id: 'electrizado', chance: 1, turns: 3, power: 0.4 }], exclusive: true });
sk('frio_eterno', 'oi_invierno', 'Invierno eterno', 'Una ventisca que congela a todos.', { cost: 13, target: 'all', power: 1.1, scale: 'mag', tags: ['hielo', 'area', 'magico'], affinity: 'hielo', apply: [{ id: 'escarcha', chance: 1, turns: 3 }, { id: 'escarcha', chance: 1, turns: 3 }], exclusive: true });
sk('frio_eterno', 'oi_prision', 'Prisión de hielo', 'Encierra a un enemigo en hielo.', { cost: 9, power: 1.6, scale: 'mag', tags: ['hielo', 'magico', 'aturdir'], affinity: 'hielo', cooldown: 2, apply: [{ id: 'congelado', chance: 1, turns: 2 }], exclusive: true });
sk('frio_eterno', 'oi_espejo', 'Espejo helado', 'Escudo de hielo para el grupo.', { cost: 11, target: 'allies', shield: 1.5, scale: 'mag', tags: ['hielo', 'escudo'], affinity: 'hielo', exclusive: true });
sk('colmillos', 'oc_garras', 'Garras de Rakan', 'Cuatro zarpazos que hacen sangrar.', { cost: 8, hits: 4, power: 0.7, tags: ['fisico', 'multigolpe', 'critico', 'viento'], affinity: 'viento', apply: [{ id: 'sangrado', chance: 0.6, turns: 3, power: 0.25 }], exclusive: true });
sk('colmillos', 'oc_aullido', 'Aullido del rey', 'Te fortaleces y llamas a dos lobos.', { cost: 10, target: 'self', tags: ['invocacion', 'buff'], summon: 'lobo2', self: [{ id: 'fortalecido', chance: 1, turns: 3 }], exclusive: true });
sk('colmillos', 'oc_caceria', 'Instinto de caza', 'Un golpe veloz que remata a los heridos.', { cost: 7, power: 1.7, tags: ['fisico', 'critico'], special: 'execute', exclusive: true });
sk('plaga', 'op_plaga', 'Plaga', 'Un veneno que se extiende a todos.', { cost: 11, target: 'all', power: 0.8, scale: 'mag', tags: ['veneno', 'area'], apply: [{ id: 'veneno', chance: 1, turns: 4, power: 0.4 }], exclusive: true });
sk('plaga', 'op_enjambre', 'Enjambre real', 'Tres insectos de la reina luchan por ti.', { cost: 10, target: 'self', tags: ['invocacion', 'insecto'], summon: 'enjambre', exclusive: true });
sk('plaga', 'op_aguijon', 'Aguijón de la reina', 'Un aguijón que paraliza.', { cost: 7, power: 1.6, tags: ['fisico', 'veneno'], apply: [{ id: 'veneno', chance: 1, turns: 3, power: 0.35 }, { id: 'paralizado', chance: 0.3, turns: 1 }], exclusive: true });
sk('fragmento', 'of_lanza', 'Lanza del Gobernante', 'Luz que atraviesa la defensa.', { cost: 9, power: 2.2, scale: 'mag', tags: ['luz', 'magico', 'perforar', 'romper'], affinity: 'luz', special: 'pierce', exclusive: true });
sk('fragmento', 'of_resurreccion', 'Luz de la vida', 'Cura mucho a tu grupo y lo protege.', { cost: 14, target: 'allies', heal: 2, scale: 'mag', tags: ['luz', 'curacion', 'escudo'], affinity: 'luz', cooldown: 3, self: [{ id: 'regeneracion', chance: 1, turns: 3, power: 0.3 }], exclusive: true });
sk('fragmento', 'of_sello', 'Sello sagrado', 'Ciega y debilita a todos.', { cost: 12, target: 'all', power: 1, scale: 'mag', tags: ['luz', 'area', 'debuff'], affinity: 'luz', apply: [{ id: 'cegado', chance: 0.6, turns: 2 }, { id: 'debil', chance: 0.6, turns: 2 }], exclusive: true });
sk('estelar', 'oe_lluvia', 'Lluvia de estrellas', 'Ocho estrellas caen al azar.', { cost: 14, target: 'random', hits: 8, power: 0.6, scale: 'mix', tags: ['luz', 'multigolpe', 'magico'], affinity: 'luz', exclusive: true });
sk('estelar', 'oe_vacio', 'Polvo del vacío', 'Roba vida y debilita.', { cost: 10, power: 2, scale: 'mag', tags: ['sombra', 'drenar', 'magico'], affinity: 'sombra', special: 'drain', apply: [{ id: 'debil', chance: 0.8, turns: 2 }], exclusive: true });
sk('coloso', 'ok_puno', 'Puño del Goliat', 'Un puñetazo que aturde y rompe guardias.', { cost: 8, power: 2.2, tags: ['fisico', 'aturdir', 'romper'], apply: [{ id: 'aturdido', chance: 0.4, turns: 1 }], exclusive: true });
sk('coloso', 'ok_gigante', 'Cuerpo de gigante', 'Escudo enorme, provocas y te fortaleces.', { cost: 10, target: 'self', shield: 3, scale: 'atk', tags: ['escudo', 'provocar', 'buff'], self: [{ id: 'provocar', chance: 1, turns: 2 }, { id: 'fortalecido', chance: 1, turns: 2 }], exclusive: true });
sk('coloso', 'ok_terremoto', 'Pisotón del coloso', 'Golpea a todos y los enraiza.', { cost: 12, target: 'all', power: 1.1, tags: ['fisico', 'area', 'tierra'], apply: [{ id: 'enraizado', chance: 0.6, turns: 2 }], exclusive: true });

// ===== Despertares (Monarca / Fragmento) =====
const aw = (id: string, name: string, desc: string, o: Opt) => sk('awakening', id, name, desc, { exclusive: true, ...o });
aw('aw_fuego_m1', 'Llama blanca', 'Fuego que no se apaga.', { cost: 10, power: 2.2, scale: 'mag', tags: ['fuego', 'magico'], affinity: 'fuego', apply: [{ id: 'quemadura', chance: 1, turns: 5, power: 0.5 }] });
aw('aw_fuego_m2', 'Infierno del Monarca', 'Arrasa a todos los enemigos.', { cost: 18, target: 'all', power: 1.8, scale: 'mag', tags: ['fuego', 'area'], affinity: 'fuego', apply: [{ id: 'quemadura', chance: 1, turns: 3, power: 0.4 }] });
aw('aw_fuego_f1', 'Sol naciente', 'Daño y curación a tu grupo.', { cost: 12, power: 1.8, scale: 'mag', tags: ['fuego', 'luz', 'curacion'], affinity: 'fuego', heal: 0.8 });
aw('aw_fuego_f2', 'Corona solar', 'Escudo de fuego para todo el grupo.', { cost: 12, target: 'allies', shield: 2.2, scale: 'mag', tags: ['fuego', 'escudo', 'contraataque'], affinity: 'fuego' });
aw('aw_agua_m1', 'Abismo', 'Ahoga al objetivo.', { cost: 10, power: 2.2, scale: 'mag', tags: ['agua', 'magico'], affinity: 'agua', apply: [{ id: 'mojado', chance: 1, turns: 4 }, { id: 'debil', chance: 1, turns: 2 }] });
aw('aw_agua_m2', 'Maremoto', 'Inunda el campo.', { cost: 18, target: 'all', power: 1.8, scale: 'mag', tags: ['agua', 'area'], affinity: 'agua', apply: [{ id: 'mojado', chance: 1, turns: 4 }] });
aw('aw_agua_f1', 'Lluvia purificadora', 'Cura y limpia a todo el grupo.', { cost: 12, target: 'allies', heal: 2.2, scale: 'mag', tags: ['agua', 'curacion', 'purificar'], affinity: 'agua', special: 'cleanse' });
aw('aw_agua_f2', 'Prisión de agua', 'Atrapa al objetivo.', { cost: 10, power: 1.5, scale: 'mag', tags: ['agua'], affinity: 'agua', apply: [{ id: 'aturdido', chance: 0.8, turns: 2 }, { id: 'mojado', chance: 1, turns: 3 }] });
aw('aw_rayo_m1', 'Rayo negro', 'Crítico devastador.', { cost: 10, power: 2.4, scale: 'mix', tags: ['rayo', 'critico'], affinity: 'rayo', apply: [{ id: 'electrizado', chance: 1, turns: 3, power: 0.4 }] });
aw('aw_rayo_m2', 'Tormenta del fin', 'Rayos a todos.', { cost: 18, target: 'random', hits: 6, power: 0.9, scale: 'mag', tags: ['rayo', 'multigolpe'], affinity: 'rayo' });
aw('aw_rayo_f1', 'Juicio celeste', 'Aturde y electriza.', { cost: 12, power: 1.9, scale: 'mag', tags: ['rayo', 'aturdir'], affinity: 'rayo', apply: [{ id: 'aturdido', chance: 0.7, turns: 1 }] });
aw('aw_rayo_f2', 'Velocidad de la luz', 'Tu grupo se fortalece.', { cost: 10, target: 'allies', tags: ['rayo', 'buff'], affinity: 'rayo', self: [{ id: 'fortalecido', chance: 1, turns: 3 }] });
aw('aw_tierra_m1', 'Puño de hierro', 'Aplasta y aturde.', { cost: 10, power: 2.3, scale: 'atk', tags: ['tierra', 'fisico', 'aturdir'], affinity: 'tierra', apply: [{ id: 'aturdido', chance: 0.6, turns: 1 }] });
aw('aw_tierra_m2', 'Cuerpo inmortal', 'Escudo gigantesco y provocas.', { cost: 14, target: 'self', shield: 4, scale: 'mix', tags: ['tierra', 'escudo', 'provocar'], affinity: 'tierra', self: [{ id: 'provocar', chance: 1, turns: 2 }] });
aw('aw_tierra_f1', 'Cordillera', 'Daño a todos y enraíza.', { cost: 16, target: 'all', power: 1.6, scale: 'mix', tags: ['tierra', 'area'], affinity: 'tierra', apply: [{ id: 'enraizado', chance: 1, turns: 2 }] });
aw('aw_tierra_f2', 'Bastión', 'Escudo para todo tu grupo.', { cost: 14, target: 'allies', shield: 2.6, scale: 'mix', tags: ['tierra', 'escudo'], affinity: 'tierra' });
aw('aw_viento_m1', 'Filo del vacío', 'Corte que no se ve venir.', { cost: 10, power: 2.3, scale: 'atk', tags: ['viento', 'critico', 'sangrado'], affinity: 'viento', apply: [{ id: 'sangrado', chance: 1, turns: 3, power: 0.4 }] });
aw('aw_viento_m2', 'Huracán', 'Muchos golpes a todos.', { cost: 18, target: 'all', hits: 2, power: 1, scale: 'mix', tags: ['viento', 'area', 'multigolpe'], affinity: 'viento' });
aw('aw_viento_f1', 'Brisa celestial', 'Cura y da sigilo al grupo.', { cost: 12, target: 'allies', heal: 1.6, scale: 'mag', tags: ['viento', 'curacion', 'sigilo'], affinity: 'viento' });
aw('aw_viento_f2', 'Ciclón', 'Propaga estados a todos.', { cost: 12, target: 'all', power: 1.2, scale: 'mix', tags: ['viento', 'area'], affinity: 'viento', special: 'spread' });
aw('aw_hielo_m1', 'Cero absoluto', 'Congelación garantizada.', { cost: 12, power: 2, scale: 'mag', tags: ['hielo', 'magico'], affinity: 'hielo', apply: [{ id: 'congelado', chance: 1, turns: 2 }] });
aw('aw_hielo_m2', 'Invierno eterno', 'Congela a todos.', { cost: 18, target: 'all', power: 1.5, scale: 'mag', tags: ['hielo', 'area'], affinity: 'hielo', apply: [{ id: 'congelado', chance: 0.7, turns: 2 }] });
aw('aw_hielo_f1', 'Espejo de hielo', 'Escudo que devuelve daño.', { cost: 12, target: 'self', shield: 2.6, scale: 'mag', tags: ['hielo', 'escudo', 'contraataque'], affinity: 'hielo', special: 'counter' });
aw('aw_hielo_f2', 'Glaciar', 'Golpe que rompe congelados.', { cost: 12, power: 2.2, scale: 'mag', tags: ['hielo', 'fisico'], affinity: 'hielo' });
aw('aw_luz_m1', 'Resplandor', 'Ciega a todos.', { cost: 14, target: 'all', power: 1.5, scale: 'mag', tags: ['luz', 'area'], affinity: 'luz', apply: [{ id: 'cegado', chance: 1, turns: 2 }] });
aw('aw_luz_m2', 'Lanza del juicio', 'Daño sagrado enorme.', { cost: 14, power: 2.8, scale: 'mag', tags: ['luz', 'magico'], affinity: 'luz' });
aw('aw_luz_f1', 'Alba', 'Cura total del grupo.', { cost: 16, target: 'allies', heal: 3, scale: 'mag', tags: ['luz', 'curacion', 'purificar'], affinity: 'luz', special: 'cleanse' });
aw('aw_luz_f2', 'Santuario', 'Escudo sagrado para todos.', { cost: 14, target: 'allies', shield: 2.4, scale: 'mag', tags: ['luz', 'escudo'], affinity: 'luz' });
aw('aw_sombra_m1', 'Devorar', 'Roba mucha vida.', { cost: 12, power: 2.2, scale: 'mag', tags: ['sombra', 'drenar'], affinity: 'sombra', special: 'drain' });
aw('aw_sombra_m2', 'Noche eterna', 'Debilita y ciega a todos.', { cost: 16, target: 'all', power: 1.4, scale: 'mag', tags: ['sombra', 'area'], affinity: 'sombra', apply: [{ id: 'debil', chance: 1, turns: 3 }, { id: 'cegado', chance: 0.5, turns: 2 }] });
aw('aw_sombra_f1', 'Crepúsculo', 'Daño y sigilo.', { cost: 10, power: 2, scale: 'mix', tags: ['sombra', 'sigilo'], affinity: 'sombra', self: [{ id: 'sigilo', chance: 1, turns: 1 }] });
aw('aw_sombra_f2', 'Velo crepuscular', 'Escudo y regeneración al grupo.', { cost: 12, target: 'allies', shield: 1.6, scale: 'mag', tags: ['sombra', 'escudo', 'curacion'], affinity: 'sombra', self: [{ id: 'regeneracion', chance: 1, turns: 3, power: 0.3 }] });

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(list.map((s) => [s.id, s]));

export function skillsInPool(pool: string): SkillDef[] {
  return list.filter((s) => s.pool === pool);
}
