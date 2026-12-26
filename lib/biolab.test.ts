import { describe, expect, it } from 'vitest';
import { classifySequenceChange, complementSequence, DRUGS, mutateSequence, normalizeSequence, oneCompartmentConcentration, receptorOccupancyPercent, sequenceStats, simulateGel, simulatePcr, transcribeDna, translateRna } from './biolab';

describe('BioLab pharmacology simulations', () => {
  it('keeps the curated drug set attached to source records', () => { expect(DRUGS.length).toBeGreaterThanOrEqual(5); expect(DRUGS.every((drug) => drug.cid > 0 && drug.source.includes('pubchem.ncbi.nlm.nih.gov'))).toBe(true); });
  it('calculates first-order concentration and receptor occupancy deterministically', () => {
    expect(oneCompartmentConcentration({ doseMg: 100, volumeL: 10, halfLifeHours: 4, timeHours: 4 })).toBeCloseTo(5);
    expect(receptorOccupancyPercent(5, 5)).toBe(50);
  });
  it('rejects invalid PK/PD values', () => { expect(() => oneCompartmentConcentration({ doseMg: 0, volumeL: 10, halfLifeHours: 4, timeHours: 0 })).toThrow(); expect(() => receptorOccupancyPercent(1, 0)).toThrow(); });
});

describe('sequence learning tools', () => {
  it('normalizes sequence whitespace and validates symbols', () => { expect(normalizeSequence('atg c\nN')).toBe('ATGCN'); expect(() => normalizeSequence('ATGX')).toThrow(); });
  it('generates complementary and reverse-complementary strands', () => { expect(complementSequence('ATGC')).toBe('TACG'); expect(complementSequence('ATGC', true)).toBe('GCAT'); });
  it('transcribes DNA and translates an RNA coding sequence', () => { expect(transcribeDna('ATG TTT TAA')).toBe('AUGUUUUAA'); expect(translateRna('AUGUUUUAA')).toBe('MF*'); });
  it('reports sequence length and GC percentage', () => { expect(sequenceStats('ATGCCN')).toEqual({ length: 6, gcPercent: 60, ambiguousBases: 1 }); });
  it('supports deterministic substitution, insertion, and deletion', () => { expect(mutateSequence('ATGC', 'substitution', 1, 'C')).toBe('ACGC'); expect(mutateSequence('ATGC', 'insertion', 2, 'A')).toBe('ATAGC'); expect(mutateSequence('ATGC', 'deletion', 2)).toBe('ATC'); });
  it('rejects invalid mutation positions and symbols', () => { expect(() => mutateSequence('ATGC', 'deletion', 4)).toThrow(); expect(() => mutateSequence('ATGC', 'substitution', 1, 'N')).toThrow(); });
  it('classifies changes only in the displayed frame and marks indel frame changes', () => { expect(classifySequenceChange('ATGAAA', 'ATGAAG', 'substitution')).toBe('silent'); expect(classifySequenceChange('ATGAAA', 'ATGCAA', 'substitution')).toBe('missense'); expect(classifySequenceChange('ATGAAA', 'ATGAAAA', 'insertion')).toBe('frameshift'); });
});

describe('synthetic lab experiments', () => {
  it('produces an expected synthetic PCR product and repeatable curve', () => { const result = simulatePcr({ template: 'ATGCCGTA', start: 2, end: 7, cycles: 3, efficiency: 1 }); expect(result.product).toBe('GCCGT'); expect(result.productLength).toBe(5); expect(result.curve.map((point) => point.relativeCopies)).toEqual([1, 2, 4, 8]); expect(result.simulated).toBe(true); });
  it('separates smaller synthetic gel fragments farther in the illustrative model', () => { const result = simulateGel([100, 500], [100, 250, 500]); expect(result.fragments[0].distanceMm).toBeGreaterThan(result.fragments[1].distanceMm); expect(result.simulated).toBe(true); });
  it('rejects invalid synthetic PCR and gel settings', () => { expect(() => simulatePcr({ template: 'ATGC', start: 3, end: 1, cycles: 10, efficiency: .9 })).toThrow(); expect(() => simulateGel([0], [100])).toThrow(); });
});
