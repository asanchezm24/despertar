// Guardado local: UNA sola instantánea atómica con la run y el meta-progreso.
// - Una única escritura (setItem) → la run y el meta nunca quedan en revisiones distintas.
// - Cada escritura sube `rev`. Una pestaña solo puede escribir si parte de la última
//   revisión que leyó; si otra pestaña escribió antes, se lanza StaleSaveError y la UI
//   recarga el estado bueno en lugar de pisarlo.
// Si cambia la estructura, se sube SAVE_VERSION y se añade una migración en `read()`.

import type { Meta, RunState, StorySave } from './types';

export const SAVE_KEY = 'despertar:save';
const LEGACY_PREFIX = 'despertar:';
export const SAVE_VERSION = 2;

export interface Snapshot {
  v: number;
  rev: number;
  savedAt: string;
  run: RunState | null;
  meta: Meta | null;
  /** Modo historia: hueco propio, independiente de la run. */
  story?: StorySave | null;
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

/** Lee la instantánea SIN adoptar su revisión (para mostrar la hora o exportar). */
export function peek(): Snapshot {
  return parse(localStorage.getItem(SAVE_KEY)) ?? { v: SAVE_VERSION, rev: 0, savedAt: '', run: null, meta: null };
}

/** Revisión guardada ahora mismo (sin cambiar la conocida). */
export function storedRev(): number {
  return parse(localStorage.getItem(SAVE_KEY))?.rev ?? 0;
}

/**
 * Escribe la instantánea de una vez. Lanza StaleSaveError si otra pestaña escribió antes.
 * Lo que llega como `undefined` se queda como estaba guardado.
 */
export function write(run: RunState | null | undefined, meta: Meta | undefined, story?: StorySave | null): number {
  // localStorage es síncrono dentro de una pestaña: comprobar y escribir sin ceder el hilo.
  const prev = peek();
  if (prev.rev !== knownRev) throw new StaleSaveError();
  const snap: Snapshot = {
    v: SAVE_VERSION, rev: knownRev + 1, savedAt: new Date().toISOString(),
    run: run === undefined ? prev.run : run, meta: meta ?? prev.meta, story: story === undefined ? prev.story ?? null : story,
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(snap)); // si falla (cuota), knownRev no cambia
  knownRev = snap.rev;
  return knownRev;
}

/** Guarda la partida del modo historia sin tocar la run ni el progreso permanente. */
export function writeStory(run: RunState): number {
  const ends = { ...peek().story?.ends };
  if (run.story?.done) ends[run.story.chapter] = { player: run.player, story: run.story };
  return write(undefined, undefined, { run, ends });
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
export function exportCode(fallbackMeta: Meta): string {
  const snap = peek();
  // Sin progreso guardado todavía: se exporta el meta por defecto para que el código sea válido.
  const json = JSON.stringify({ ...snap, v: SAVE_VERSION, meta: snap.meta ?? fallbackMeta });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return `DSP2:${btoa(bin)}`;
}

/** Lee un código de copia de seguridad. Lanza un error si no es válido. */
export function parseCode(code: string): Snapshot {
  const raw = code.trim().replace(/^DSP2:/, '').replace(/\s+/g, '');
  const bin = atob(raw);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const snap = JSON.parse(new TextDecoder().decode(bytes)) as Snapshot;
  if (!snap || typeof snap !== 'object' || !snap.meta || typeof snap.meta !== 'object') throw new Error('Código no válido');
  if (snap.v !== SAVE_VERSION) throw new Error(`Código de una versión no compatible (v${snap.v})`);
  if (snap.run !== null && !validRun(snap.run)) throw new Error('La partida del código está incompleta');
  const tale = snap.story?.run;
  if (tale && (!validRun(tale) || !tale.story || typeof tale.story.node !== 'string')) throw new Error('La historia del código está incompleta');
  return snap;
}

/** Comprobación estructural mínima para no adoptar una partida que no se puede abrir. */
function validRun(r: unknown): r is RunState {
  const run = r as RunState;
  const p = run?.player as unknown as Record<string, unknown> | undefined;
  return !!run && typeof run === 'object'
    && typeof run.phase === 'string' && typeof run.day === 'number' && typeof run.seed === 'number'
    && Array.isArray(run.queue)
    && !!p && typeof p === 'object' && Array.isArray(p.skills) && typeof p.stats === 'object' && p.stats !== null
    && typeof p.hp === 'number' && Array.isArray(p.bag) && typeof p.equipment === 'object'
    && Array.isArray(run.companions) && typeof run.flags === 'object';
}
