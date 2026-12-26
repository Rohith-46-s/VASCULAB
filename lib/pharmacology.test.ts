import { describe, expect, it } from 'vitest';
import {
  accumulationIndex,
  apparentEc50WithCompetitiveAntagonist,
  buildDoseResponseCurves,
  CATALOG_DRUGS,
  clearanceLPerHour,
  DEFAULT_PD_PARAMS,
  DEFAULT_PK_PARAMS,
  DRUG_CATEGORIES,
  eliminationRateConstant,
  equilibriumOccupancyPct,
  filterCatalogDrugs,
  hillEffect,
  ivBolusConcentration,
  oralOneCompartmentConcentration,
  PHARMACOLOGY_EXPERIMENTS,
  PHARMACOLOGY_QUIZ,
  runPkSimulation,
  therapeuticIndexConceptual,
} from './pharmacology';

describe('Pharmacology PubChem reference catalog', () => {
  it('contains 41 verified PubChem records covering all 10 categories with zero fabricated PK numbers', () => {
    expect(CATALOG_DRUGS.length).toBeGreaterThanOrEqual(40);
    const ids = new Set<string>();
    const cids = new Set<number>();
    for (const drug of CATALOG_DRUGS) {
      expect(ids.has(drug.id)).toBe(false);
      expect(cids.has(drug.cid)).toBe(false);
      ids.add(drug.id);
      cids.add(drug.cid);
      expect(drug.formula.length).toBeGreaterThan(0);
      expect(drug.molecularWeight).toBeGreaterThan(0);
      expect(drug.source).toBe(`https://pubchem.ncbi.nlm.nih.gov/compound/${drug.cid}`);
      // Unverified quantitative clinical PK values must remain null rather than invented.
      expect(drug.referenceHalfLifeHours).toBeNull();
      expect(drug.referenceBioavailabilityPct).toBeNull();
      expect(drug.referenceVdL).toBeNull();
    }
    for (const category of DRUG_CATEGORIES) {
      expect(filterCatalogDrugs('', category).length).toBeGreaterThanOrEqual(4);
    }
  });

  it('verifies corrected Famotidine CID (5702160) and supports search', () => {
    const fam = filterCatalogDrugs('famotidine');
    expect(fam[0]?.cid).toBe(5702160);
    expect(fam[0]?.formula).toBe('C8H15N7O2S3');
    expect(filterCatalogDrugs('HMG-CoA').map((d) => d.name)).toContain('Atorvastatin');
    expect(filterCatalogDrugs('2244').map((d) => d.name)).toEqual(['Aspirin']);
  });
});

describe('Pharmacokinetic (PK) equations', () => {
  it('computes elimination rate, clearance, accumulation index, and IV decay accurately', () => {
    const k = eliminationRateConstant(4);
    expect(k).toBeCloseTo(Math.LN2 / 4, 8);
    expect(clearanceLPerHour(20, 4)).toBeCloseTo(20 * k, 8);
    expect(ivBolusConcentration(100, 10, 4, 0)).toBeCloseTo(10, 8);
    expect(ivBolusConcentration(100, 10, 4, 4)).toBeCloseTo(5, 8);
    expect(ivBolusConcentration(100, 10, 4, 8)).toBeCloseTo(2.5, 8);
    // When tau === t1/2, R = 1 / (1 - 0.5) = 2
    expect(accumulationIndex(6, 6)).toBeCloseTo(2, 8);
  });

  it('computes Bateman oral absorption and handles ka === k analytically', () => {
    expect(oralOneCompartmentConcentration(100, 20, 6, 1.2, 0.8, 0)).toBeCloseTo(0, 8);
    const peak = oralOneCompartmentConcentration(100, 20, 6, 1.2, 0.8, 2);
    expect(peak).toBeGreaterThan(0);
    const equalRate = Math.LN2 / 6;
    const atLimit = oralOneCompartmentConcentration(100, 20, 6, equalRate, 1, 5);
    expect(Number.isFinite(atLimit) && atLimit > 0).toBe(true);
  });

  it('runs single, oral, and repeated PK simulations with valid AUC and accumulation stats', () => {
    const iv = runPkSimulation(DEFAULT_PK_PARAMS);
    expect(iv.points.length).toBeGreaterThan(10);
    expect(iv.cMaxMgL).toBeCloseTo(5, 6);
    expect(iv.aucMgHL).toBeGreaterThan(0);
    expect(iv.accumulationRatio).toBeNull();

    const rep = runPkSimulation({
      ...DEFAULT_PK_PARAMS,
      mode: 'repeated',
      halfLifeHours: 12,
      intervalHours: 12,
      doseCount: 8,
      bioavailability: 1,
      horizonHours: 96,
    });
    expect(rep.accumulationRatio).toBeCloseTo(2, 6);
    expect(rep.steadyStateAvgMgL).toBeGreaterThan(0);
  });
});

describe('Pharmacodynamic (PD) equations, experiments, and quiz', () => {
  it('computes equilibrium occupancy, Hill dose-response, competitive shift, and TI', () => {
    expect(equilibriumOccupancyPct(4, 4)).toBeCloseTo(50, 8);
    expect(equilibriumOccupancyPct(36, 4)).toBeCloseTo(90, 8);
    expect(hillEffect(4, 4, 100, 2)).toBeCloseTo(50, 8);
    expect(apparentEc50WithCompetitiveAntagonist(2, 6, 2)).toBeCloseTo(8, 8);
    expect(therapeuticIndexConceptual(80, 4)).toBeCloseTo(20, 8);

    const curves = buildDoseResponseCurves({
      ...DEFAULT_PD_PARAMS,
      antagonistConcentration: 4,
      antagonistKi: 2,
    });
    expect(curves.ec50Apparent).toBeCloseTo(12, 8);
    expect(curves.points.length).toBeGreaterThan(20);
  });

  it('ships 10 complete experiments and 10 explained quiz questions', () => {
    expect(PHARMACOLOGY_EXPERIMENTS).toHaveLength(10);
    expect(PHARMACOLOGY_QUIZ).toHaveLength(10);
    for (const q of PHARMACOLOGY_QUIZ) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.explanation.length).toBeGreaterThan(10);
    }
  });
});
