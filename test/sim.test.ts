import { beforeAll, describe, expect, it } from 'vitest';

// localStorage mínimo para Node
beforeAll(() => {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
});

import { simulateRun } from '../src/core/autoplay';
import { defaultMeta } from '../src/core/meta';
import { Rng } from '../src/core/rng';
import { EVENTS } from '../src/data/events';
import { SKILLS } from '../src/data/skills';
import { CLASSES } from '../src/data/classes';
import { AWAKENINGS } from '../src/data/affinities';
import { SUMMONS } from '../src/data/enemies';

describe('datos', () => {
  it('ids de eventos únicos', () => {
    const ids = EVENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('las clases y despertares solo referencian habilidades existentes', () => {
    for (const c of Object.values(CLASSES)) for (const s of c.grants) expect(SKILLS[s], `${c.id} → ${s}`).toBeDefined();
    for (const a of AWAKENINGS) for (const s of a.skills) expect(SKILLS[s], `${a.title} → ${s}`).toBeDefined();
  });
  it('las invocaciones existen', () => {
    for (const s of Object.values(SKILLS)) if (s.summon) expect(SUMMONS[s.summon], s.id).toBeDefined();
  });
});

describe('rng', () => {
  it('es determinista con la misma semilla', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
});

describe('simulación de runs', () => {
  it('juega 60 runs completas sin errores ni bloqueos', () => {
    const meta = defaultMeta();
    const results = [];
    for (let i = 0; i < 60; i++) {
      const r = simulateRun(meta, 1000 + i);
      results.push(r);
      expect(r.result, `seed ${1000 + i} atascada`).not.toBe('stuck');
    }
    const wins = results.filter((r) => r.result === 'win').length;
    const avgDay = results.reduce((s, r) => s + r.day, 0) / results.length;
    const avgLvl = results.reduce((s, r) => s + r.level, 0) / results.length;
    const classes = results.filter((r) => r.classId).length;
    console.log(
      `[sim] victorias ${wins}/${results.length} · día medio ${avgDay.toFixed(1)} · nivel medio ${avgLvl.toFixed(1)} · con clase ${classes} · ` +
        `despertados ${results.filter((r) => r.awakened).length} · sinergias medias ${(results.reduce((s, r) => s + r.synergies, 0) / results.length).toFixed(1)} · ` +
        `meta: runs ${meta.runsFinished}, torre ${meta.towerUnlocked ? `desbloqueada (récord ${meta.towerRecord})` : 'bloqueada'}`,
    );
  }, 120_000);
});
