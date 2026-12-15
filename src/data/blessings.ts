// Bendiciones de los personajes (como los dioses de Hades): cuando la relación con un
// personaje es buena, te habla y te ofrece una de sus bendiciones. Con dos personajes de
// confianza puede aparecer una bendición doble, muy potente (una por run).

export interface BlessingDef {
  id: string;
  name: string;
  desc: string;
  /** Personaje (o personajes, en las dobles). */
  from: string[];
  duo?: boolean;
}

/** Dos bendiciones a elegir por personaje. */
export const BLESSINGS: BlessingDef[] = [
  { id: 'b_jinwoo_sombra', from: ['sung-jin-woo'], name: 'Sombra protectora', desc: 'Una vez por combate, una sombra recibe el golpe que te mataría (te quedas a 1 de vida).' },
  { id: 'b_jinwoo_rey', from: ['sung-jin-woo'], name: 'Mirada del rey', desc: 'Tus sombras e invocaciones hacen +20 % de daño.' },
  { id: 'b_cha_danza', from: ['cha-hae-in'], name: 'Danza de la espada', desc: 'Tus ataques físicos hacen +12 % de daño.' },
  { id: 'b_cha_aroma', from: ['cha-hae-in'], name: 'Paso ligero', desc: '+8 % de evasión.' },
  { id: 'b_gunhee_presidente', from: ['go-gun-hee'], name: 'Favor del presidente', desc: '+15 % de oro en los combates.' },
  { id: 'b_gunhee_fragmento', from: ['go-gun-hee'], name: 'Luz del fragmento', desc: 'Curas un 20 % más.' },
  { id: 'b_baek_bestia', from: ['baek-yoon-ho'], name: 'Bestia plateada', desc: '+10 % de vida máxima.' },
  { id: 'b_baek_garras', from: ['baek-yoon-ho'], name: 'Garras de tigre', desc: '+8 % de crítico.' },
  { id: 'b_choi_llamas', from: ['choi-jong-in'], name: 'Llamas del maestro', desc: 'Tus ataques mágicos hacen +12 % de daño.' },
  { id: 'b_choi_mana', from: ['choi-jong-in'], name: 'Pozo de maná', desc: '+15 % de maná máximo.' },
  { id: 'b_thomas_goliat', from: ['thomas-andre'], name: 'Piel de Goliat', desc: 'Recibes un 10 % menos de daño.' },
  { id: 'b_thomas_puno', from: ['thomas-andre'], name: 'Puño del Scavenger', desc: 'Tus golpes rompen la guardia el doble.' },
  { id: 'b_liu_viento', from: ['liu-zhigang'], name: 'Espada del viento', desc: 'Empiezas cada combate con 1 de Impulso.' },
  { id: 'b_liu_corte', from: ['liu-zhigang'], name: 'Corte celeste', desc: 'Tus críticos hacen +20 % de daño.' },
  { id: 'b_yoo_riqueza', from: ['yoo-jin-ho'], name: 'Fortuna de los Yoo', desc: 'La tienda y el herrero te cobran un 15 % menos.' },
  { id: 'b_yoo_lealtad', from: ['yoo-jin-ho'], name: 'Lealtad inquebrantable', desc: 'Tus compañeros hacen +20 % de daño.' },
  // Dobles
  { id: 'd_monarca_espada', from: ['sung-jin-woo', 'cha-hae-in'], duo: true, name: 'Espada y sombra', desc: 'Cada vez que haces un crítico, una sombra ataca al mismo enemigo.' },
  { id: 'd_gremio_cazadores', from: ['cha-hae-in', 'choi-jong-in'], duo: true, name: 'Gremio de los Cazadores', desc: '+15 % de daño y +10 % de vida máxima.' },
  { id: 'd_asociacion', from: ['go-gun-hee', 'woo-jin-chul'], duo: true, name: 'Respaldo de la Asociación', desc: 'Empiezas cada combate con un escudo del 25 % de tu vida.' },
  { id: 'd_rangos_s', from: ['thomas-andre', 'liu-zhigang'], duo: true, name: 'Liga de rangos S', desc: 'Contra jefes haces +25 % de daño.' },
  { id: 'd_bestias', from: ['baek-yoon-ho', 'thomas-andre'], duo: true, name: 'Instinto salvaje', desc: 'Al bajar del 30 % de vida, te curas un 25 % (una vez por combate).' },
  { id: 'd_ahjin', from: ['sung-jin-woo', 'yoo-jin-ho'], duo: true, name: 'Gremio Ahjin', desc: 'Tus sombras y compañeros hacen +25 % de daño y tú +10 %.' },
];

export const BLESSING_BY_ID: Record<string, BlessingDef> = Object.fromEntries(BLESSINGS.map((b) => [b.id, b]));

/** Relación necesaria para que un personaje te hable (y para las dobles, con los dos). */
export const BOND_BLESS = 30;
export const BOND_DUO = 50;
