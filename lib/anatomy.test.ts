import { describe, expect, it } from 'vitest';
import { ANATOMY_ENTRIES } from './anatomy';

describe('curated anatomy learning index', () => {
  it('contains a compact initial set with educational source references', () => {
    expect(ANATOMY_ENTRIES.length).toBeGreaterThanOrEqual(18);
    expect(new Set(ANATOMY_ENTRIES.map((entry) => entry.id)).size).toBe(ANATOMY_ENTRIES.length);
    expect(ANATOMY_ENTRIES.every((entry) => entry.name && entry.function && entry.location && entry.relationships && entry.source.startsWith('https://'))).toBe(true);
  });
  it('does not claim that learning text identifies a user model', () => {
    expect(ANATOMY_ENTRIES.find((entry) => entry.id === 'heart')?.facts.some((fact) => /label/i.test(fact))).toBe(false);
  });
});
