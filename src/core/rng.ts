// Generador aleatorio con semilla (mulberry32).
// Cada run guarda su semilla y su estado: así una partida guardada continúa con la misma
// secuencia de azar, y se puede reproducir una run para depurar.

export class Rng {
  private state: number;

  constructor(seed: number = Rng.newSeed()) {
    this.state = seed >>> 0;
  }

  static newSeed(): number {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0];
  }

  /** Estado actual, para guardarlo y restaurarlo. */
  get seed(): number {
    return this.state;
  }

  /** Número en [0, 1). */
  next(): number {
    let t = (this.state = (this.state + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Entero en [min, max] (ambos incluidos). */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** true con probabilidad p (0–1). */
  chance(p: number): boolean {
    return this.next() < p;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('pick() sobre lista vacía');
    return items[Math.floor(this.next() * items.length)];
  }

  /** Elige según pesos. Los pesos ≤ 0 nunca salen. */
  weighted<T>(items: readonly { value: T; weight: number }[]): T {
    const total = items.reduce((s, i) => s + Math.max(0, i.weight), 0);
    if (total <= 0) throw new Error('weighted() sin pesos positivos');
    let r = this.next() * total;
    for (const i of items) {
      r -= Math.max(0, i.weight);
      if (r < 0) return i.value;
    }
    return items[items.length - 1].value;
  }

  /** Copia barajada (Fisher–Yates). */
  shuffle<T>(items: readonly T[]): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** n elementos distintos al azar. */
  sample<T>(items: readonly T[], n: number): T[] {
    return this.shuffle(items).slice(0, n);
  }
}
