// Guardado local: UNA sola instantánea atómica con la run y el meta-progreso.
// - Una única escritura (setItem) → la run y el meta nunca quedan en revisiones distintas.
// - Cada escritura sube `rev`. Una pestaña solo puede escribir si parte de la última
//   revisión que leyó; si otra pestaña escribió antes, se lanza StaleSaveError y la UI
//   recarga el estado bueno en lugar de pisarlo.
// Si cambia la estructura, se sube SAVE_VERSION y se añade una migración en `read()`.

import type { Meta, RunState } from './types';

export const SAVE_KEY = 'despertar:save';
const LEGACY_PREFIX = 'despertar:';
export const SAVE_VERSION = 2;

export interface Snapshot {
  v: number;
  rev: number;
  savedAt: string;
  run: RunState | null;
  meta: Meta | null;
}

export class StaleSaveError extends Error {
  constructor() {
    super('El guardado ha cambiado en otra pestaña');
    this.name = 'StaleSaveError';
  }
}

/** Revisión que esta pestaña leyó por última vez (o escribió). */
let knownRev = 0;

export function currentRev(): number {
  return knownRev;
}

function parse(raw: string | null): Snapshot | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Snapshot;
    if (s.v !== SAVE_VERSION) {
      console.warn(`Guardado con versión ${s.v}, se esperaba ${SAVE_VERSION}`);
      return null;
    }
    return s;
  } catch (err) {
    console.error('No se pudo leer el guardado', err);
    return null;
  }
}

/** Migra el formato v1 (dos claves separadas) a la instantánea única. */
function migrateV1(): Snapshot | null {
  const unwrap = <T>(key: string): T | null => {
    try {
      const raw = localStorage.getItem(LEGACY_PREFIX + key);
      if (!raw) return null;
      const env = JSON.parse(raw) as { v: number; data: T };
      return env.v === 1 ? env.data : null;
    } catch {
      return null;
    }
  };
  const meta = unwrap<Meta>('meta');
  const run = unwrap<RunState>('run');
  if (!meta && !run) return null;
  const snap: Snapshot = { v: SAVE_VERSION, rev: 1, savedAt: new Date().toISOString(), run, meta };
  localStorage.setItem(SAVE_KEY, JSON.stringify(snap));
  localStorage.removeItem(LEGACY_PREFIX + 'meta');
  localStorage.removeItem(LEGACY_PREFIX + 'run');
  return snap;
}

/** Lee la instantánea y la marca como la revisión conocida por esta pestaña. */
export function read(): Snapshot {
  const snap = parse(localStorage.getItem(SAVE_KEY)) ?? migrateV1();
  knownRev = snap?.rev ?? 0;
  return snap ?? { v: SAVE_VERSION, rev: 0, savedAt: '', run: null, meta: null };
}

/** Revisión guardada ahora mismo (sin cambiar la conocida). */
export function storedRev(): number {
  return parse(localStorage.getItem(SAVE_KEY))?.rev ?? 0;
}

/** Escribe run + meta de una vez. Lanza StaleSaveError si otra pestaña escribió antes. */
export function write(run: RunState | null, meta: Meta): number {
  if (storedRev() !== knownRev) throw new StaleSaveError();
  const snap: Snapshot = { v: SAVE_VERSION, rev: knownRev + 1, savedAt: new Date().toISOString(), run, meta };
  localStorage.setItem(SAVE_KEY, JSON.stringify(snap)); // si falla (cuota), knownRev no cambia
  knownRev = snap.rev;
  return knownRev;
}

/** Pide al navegador que no borre los datos (Safari los purga tras días sin uso si no). */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

/** Código de copia de seguridad (texto) con la partida y el progreso permanente. */
export function exportCode(): string {
  const json = JSON.stringify(read());
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return `DSP2:${btoa(bin)}`;
}

/** Lee un código de copia de seguridad. Lanza un error si no es válido. */
export function parseCode(code: string): Snapshot {
  const raw = code.trim().replace(/^DSP2:/, '');
  const bin = atob(raw);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const snap = JSON.parse(new TextDecoder().decode(bytes)) as Snapshot;
  if (!snap || typeof snap !== 'object' || !snap.meta || typeof snap.meta !== 'object') throw new Error('Código no válido');
  return snap;
}
