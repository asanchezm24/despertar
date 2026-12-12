// Guardado local con versión de esquema.
// - "meta": progreso que persiste entre runs (Códice, victorias, racha, Torre…).
// - "run": la partida en curso (se borra al morir o terminar).
// Si cambia la estructura, se sube SAVE_VERSION y se añade una migración.

const PREFIX = 'despertar:';
export const SAVE_VERSION = 1;

interface Envelope<T> {
  v: number;
  savedAt: string;
  data: T;
}

export function load<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const env = JSON.parse(raw) as Envelope<T>;
    if (env.v !== SAVE_VERSION) {
      // Sin migraciones todavía: un guardado de otra versión se ignora.
      console.warn(`Guardado "${key}" con versión ${env.v}, se esperaba ${SAVE_VERSION}`);
      return null;
    }
    return env.data;
  } catch (err) {
    console.error(`No se pudo leer el guardado "${key}"`, err);
    return null;
  }
}

export function save<T>(key: string, data: T): void {
  const env: Envelope<T> = { v: SAVE_VERSION, savedAt: new Date().toISOString(), data };
  localStorage.setItem(PREFIX + key, JSON.stringify(env));
}

export function remove(key: string): void {
  localStorage.removeItem(PREFIX + key);
}

export function has(key: string): boolean {
  return localStorage.getItem(PREFIX + key) !== null;
}

/** Pide al navegador que no borre los datos (Safari los purga tras días sin uso si no). */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
