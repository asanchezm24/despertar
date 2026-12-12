// Personajes de la serie (fan game de uso personal). Sus retratos se leen de
// public/assets/personajes/<id>.webp|png|jpg si existen; si no, se dibuja un marcador.

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  color: string;
}

export const CHARACTERS: Record<string, CharacterDef> = {
  'sung-jin-woo': { id: 'sung-jin-woo', name: 'Sung Jin-Woo', title: 'El cazador más débil… o eso decían', color: '#7b5cff' },
  'cha-hae-in': { id: 'cha-hae-in', name: 'Cha Hae-In', title: 'Vicemaestra del gremio de Cazadores · Rango S', color: '#ff9ac1' },
  'go-gun-hee': { id: 'go-gun-hee', name: 'Go Gun-Hee', title: 'Presidente de la Asociación de Cazadores', color: '#d9c27a' },
  'baek-yoon-ho': { id: 'baek-yoon-ho', name: 'Baek Yoon-Ho', title: 'Maestro del gremio Tigre Blanco · Rango S', color: '#e8e8e8' },
  'choi-jong-in': { id: 'choi-jong-in', name: 'Choi Jong-In', title: 'Maestro del gremio de Cazadores · Rango S', color: '#ff6a3d' },
  'thomas-andre': { id: 'thomas-andre', name: 'Thomas Andre', title: 'El Goliat · Cazador de nivel nacional', color: '#c9a36b' },
  'liu-zhigang': { id: 'liu-zhigang', name: 'Liu Zhigang', title: 'Cazador de nivel nacional', color: '#7fe0ff' },
  'yoo-jin-ho': { id: 'yoo-jin-ho', name: 'Yoo Jin-Ho', title: 'Heredero del grupo Yoojin · Rango D', color: '#9fd8ff' },
  'hwang-dong-soo': { id: 'hwang-dong-soo', name: 'Hwang Dong-Soo', title: 'Cazador de rango S del gremio Scavenger', color: '#b04040' },
  'kang-tae-shik': { id: 'kang-tae-shik', name: 'Kang Tae-Shik', title: 'Inspector de la Asociación… con secretos', color: '#8a8a8a' },
  'woo-jin-chul': { id: 'woo-jin-chul', name: 'Woo Jin-Chul', title: 'Jefe del equipo de vigilancia de la Asociación', color: '#6a8cff' },
  'lee-joo-hee': { id: 'lee-joo-hee', name: 'Lee Joo-Hee', title: 'Sanadora de rango B', color: '#ffe3a3' },
};
