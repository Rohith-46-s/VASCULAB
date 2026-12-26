import rawCatalog from '@/lib/pharmacology-catalog.json';

export const DRUG_CATEGORIES = [
  'Analgesics and antipyretics',
  'Antibiotics',
  'Cardiovascular medicines',
  'Respiratory medicines',
  'Gastrointestinal medicines',
  'Endocrine medicines',
  'Neurological medicines',
  'Anti-inflammatory medicines',
  'Antihistamines',
  'Antiviral medicines',
] as const;

export type DrugCategory = (typeof DRUG_CATEGORIES)[number];

export type CatalogDrug = {
  id: string;
  name: string;
  altName: string | null;
  cid: number;
  pubchemTitle: string;
  category: string;
  className: string;
  formula: string;
  molecularWeight: number;
  smiles: string | null;
  target: string;
  receptorOrEnzyme: string;
  mechanism: string;
  pkSummary: string;
  pdSummary: string;
  referenceHalfLifeHours: number | null;
  referenceBioavailabilityPct: number | null;
  referenceVdL: number | null;
  limitations: string;
  source: string;
  verifiedAt: string;
  licenseNote: string;
};

export const PHARMACOLOGY_CATALOG = rawCatalog as {
  schemaVersion: number;
  source: string;
  retrievedAt: string;
  count: number;
  note: string;
  drugs: CatalogDrug[];
};

export const CATALOG_DRUGS: readonly CatalogDrug[] = PHARMACOLOGY_CATALOG.drugs;

export function filterCatalogDrugs(query: string, category: string = 'all'): CatalogDrug[] {
  const needle = query.trim().toLowerCase();
  return CATALOG_DRUGS.filter((drug) => {
    if (category !== 'all' && drug.category !== category) return false;
    if (!needle) return true;
    return [
      drug.name,
      drug.altName ?? '',
      drug.className,
      drug.category,
      drug.formula,
      drug.target,
      drug.receptorOrEnzyme,
      drug.mechanism,
      String(drug.cid),
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });
}

// ============================================================================
// Pharmacokinetic (PK) Engine — Strictly Illustrative Educational Equations
// ============================================================================

export type PkMode = 'iv-single' | 'oral-first-order' | 'repeated';

export type PkParams = {
  mode: PkMode;
  doseMg: number;
  volumeL: number;
  halfLifeHours: number;
  /** First-order absorption rate constant (1/h) for oral mode */
  kaPerHour: number;
  /** Fraction absorbed (0–1) for oral and repeated oral modes */
  bioavailability: number;
  /** Dosing interval (h) for repeated exposure mode */
  intervalHours: number;
  /** Number of illustrative administrations for repeated mode */
  doseCount: number;
  /** Total simulation horizon (h) */
  horizonHours: number;
};

export const DEFAULT_PK_PARAMS: PkParams = {
  mode: 'iv-single',
  doseMg: 100,
  volumeL: 20,
  halfLifeHours: 6,
  kaPerHour: 1.2,
  bioavailability: 0.85,
  intervalHours: 8,
  doseCount: 6,
  horizonHours: 48,
};

export function eliminationRateConstant(halfLifeHours: number): number {
  if (!Number.isFinite(halfLifeHours) || halfLifeHours <= 0) {
    throw new Error('Half-life must be a positive number.');
  }
  return Math.LN2 / halfLifeHours;
}

export function clearanceLPerHour(volumeL: number, halfLifeHours: number): number {
  if (!Number.isFinite(volumeL) || volumeL <= 0) {
    throw new Error('Volume of distribution must be a positive number.');
  }
  return eliminationRateConstant(halfLifeHours) * volumeL;
}

export function accumulationIndex(halfLifeHours: number, intervalHours: number): number {
  if (!Number.isFinite(intervalHours) || intervalHours <= 0) {
    throw new Error('Administration interval must be positive.');
  }
  const k = eliminationRateConstant(halfLifeHours);
  return 1 / (1 - Math.exp(-k * intervalHours));
}

export function ivBolusConcentration(
  doseMg: number,
  volumeL: number,
  halfLifeHours: number,
  timeHours: number
): number {
  if (doseMg <= 0 || volumeL <= 0 || halfLifeHours <= 0 || timeHours < 0) {
    throw new Error('Dose, volume, and half-life must be positive; time must be zero or greater.');
  }
  const k = Math.LN2 / halfLifeHours;
  return (doseMg / volumeL) * Math.exp(-k * timeHours);
}

/**
 * One-compartment first-order absorption Bateman equation with exact analytical
 * limit when ka === k: C(t) = (F * D * k / Vd) * t * exp(-k * t).
 */
export function oralOneCompartmentConcentration(
  doseMg: number,
  volumeL: number,
  halfLifeHours: number,
  kaPerHour: number,
  bioavailability: number,
  timeHours: number
): number {
  if (
    doseMg <= 0 ||
    volumeL <= 0 ||
    halfLifeHours <= 0 ||
    kaPerHour <= 0 ||
    bioavailability <= 0 ||
    bioavailability > 1 ||
    timeHours < 0
  ) {
    throw new Error('Check PK inputs: dose, volume, half-life, and ka must be positive; bioavailability 0–1; time >= 0.');
  }
  const k = Math.LN2 / halfLifeHours;
  if (Math.abs(kaPerHour - k) < 1e-6) {
    return ((bioavailability * doseMg * k) / volumeL) * timeHours * Math.exp(-k * timeHours);
  }
  return (
    ((bioavailability * doseMg * kaPerHour) / (volumeL * (kaPerHour - k))) *
    (Math.exp(-k * timeHours) - Math.exp(-kaPerHour * timeHours))
  );
}

export type PkSimulationResult = {
  points: { time: number; concentration: number }[];
  kPerHour: number;
  clearanceLPerHour: number;
  cMaxMgL: number;
  tMaxHours: number;
  aucMgHL: number;
  accumulationRatio: number | null;
  steadyStateAvgMgL: number | null;
  simulated: true;
};

export function runPkSimulation(params: PkParams, steps = 120): PkSimulationResult {
  const {
    mode,
    doseMg,
    volumeL,
    halfLifeHours,
    kaPerHour,
    bioavailability,
    intervalHours,
    doseCount,
    horizonHours,
  } = params;
  if (horizonHours <= 0 || steps < 10) {
    throw new Error('Horizon must be positive.');
  }
  const k = eliminationRateConstant(halfLifeHours);
  const cl = clearanceLPerHour(volumeL, halfLifeHours);

  const evalAt = (t: number): number => {
    if (mode === 'iv-single') {
      return ivBolusConcentration(doseMg, volumeL, halfLifeHours, t);
    }
    if (mode === 'oral-first-order') {
      return oralOneCompartmentConcentration(doseMg, volumeL, halfLifeHours, kaPerHour, bioavailability, t);
    }
    // Repeated IV bolus superposition
    let sum = 0;
    for (let i = 0; i < doseCount; i++) {
      const start = i * intervalHours;
      if (t >= start) {
        sum += ivBolusConcentration(doseMg * bioavailability, volumeL, halfLifeHours, t - start);
      }
    }
    return sum;
  };

  const points: { time: number; concentration: number }[] = [];
  let cMaxMgL = -1;
  let tMaxHours = 0;
  for (let i = 0; i <= steps; i++) {
    const time = (horizonHours * i) / steps;
    const concentration = evalAt(time);
    points.push({ time, concentration });
    if (concentration > cMaxMgL) {
      cMaxMgL = concentration;
      tMaxHours = time;
    }
  }

  // Trapezoidal AUC over the simulated horizon
  let aucMgHL = 0;
  for (let i = 1; i < points.length; i++) {
    const dt = points[i].time - points[i - 1].time;
    aucMgHL += 0.5 * (points[i].concentration + points[i - 1].concentration) * dt;
  }

  const isRepeated = mode === 'repeated';
  return {
    points,
    kPerHour: k,
    clearanceLPerHour: cl,
    cMaxMgL: Math.max(0, cMaxMgL),
    tMaxHours,
    aucMgHL,
    accumulationRatio: isRepeated ? accumulationIndex(halfLifeHours, intervalHours) : null,
    steadyStateAvgMgL: isRepeated ? (bioavailability * doseMg) / (cl * intervalHours) : null,
    simulated: true,
  };
}

// ============================================================================
// Pharmacodynamic (PD) Engine — Equilibrium Occupancy & Hill Dose-Response
// ============================================================================

export type PdParams = {
  concentration: number;
  kd: number;
  ec50: number;
  emax: number;
  hillSlope: number;
  antagonistConcentration: number;
  antagonistKi: number;
  td50: number;
};

export const DEFAULT_PD_PARAMS: PdParams = {
  concentration: 4,
  kd: 4,
  ec50: 4,
  emax: 100,
  hillSlope: 1,
  antagonistConcentration: 0,
  antagonistKi: 2,
  td50: 40,
};

export function equilibriumOccupancyPct(concentration: number, kd: number): number {
  if (!Number.isFinite(concentration) || !Number.isFinite(kd) || concentration < 0 || kd <= 0) {
    throw new Error('Concentration must be >= 0 and Kd must be positive.');
  }
  return (100 * concentration) / (concentration + kd);
}

export function apparentEc50WithCompetitiveAntagonist(
  ec50: number,
  antagonistConcentration: number,
  ki: number
): number {
  if (ec50 <= 0 || antagonistConcentration < 0 || ki <= 0) {
    throw new Error('EC50 and Ki must be positive; antagonist concentration must be >= 0.');
  }
  return ec50 * (1 + antagonistConcentration / ki);
}

export function hillEffect(
  concentration: number,
  ec50: number,
  emax = 100,
  hillSlope = 1
): number {
  if (concentration < 0 || ec50 <= 0 || emax <= 0 || hillSlope <= 0) {
    throw new Error('Check Hill equation inputs: EC50, Emax, and Hill slope must be positive.');
  }
  if (concentration === 0) return 0;
  const cn = Math.pow(concentration, hillSlope);
  const en = Math.pow(ec50, hillSlope);
  return (emax * cn) / (cn + en);
}

export function therapeuticIndexConceptual(td50: number, ed50: number): number {
  if (!Number.isFinite(td50) || !Number.isFinite(ed50) || td50 <= 0 || ed50 <= 0) {
    throw new Error('Conceptual TD50 and ED50 must be positive numbers.');
  }
  return td50 / ed50;
}

export function buildDoseResponseCurves(params: PdParams) {
  const { ec50, emax, hillSlope, antagonistConcentration, antagonistKi } = params;
  const ec50App = apparentEc50WithCompetitiveAntagonist(ec50, antagonistConcentration, antagonistKi);
  const minExp = Math.log10(Math.max(0.01, ec50 / 100));
  const maxExp = Math.log10(Math.max(1, ec50App * 100));
  const steps = 60;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const exp = minExp + ((maxExp - minExp) * i) / steps;
    const conc = Math.pow(10, exp);
    return {
      logConc: exp,
      conc,
      alone: hillEffect(conc, ec50, emax, hillSlope),
      withAntagonist: hillEffect(conc, ec50App, emax, hillSlope),
    };
  });
  return { points, ec50Apparent: ec50App };
}

// ============================================================================
// 10 Curated Pharmacology Experiments & 10 Quiz Questions
// ============================================================================

export type PharmacologyExperiment = {
  id: string;
  title: string;
  objective: string;
  concept: string;
  kind: 'pk' | 'pd';
  pkPreset?: Partial<PkParams>;
  pdPreset?: Partial<PdParams>;
  explanation: string;
  assumptions: string;
  questions: string[];
};

export const PHARMACOLOGY_EXPERIMENTS: readonly PharmacologyExperiment[] = [
  {
    id: 'half-life-elimination',
    title: '1. Half-life and first-order elimination',
    objective: 'Observe how constant-fraction elimination halves concentration every t½.',
    concept: 'C(t) = C₀ × exp(−k × t), where k = ln(2) / t½.',
    kind: 'pk',
    pkPreset: { mode: 'iv-single', doseMg: 100, volumeL: 20, halfLifeHours: 6, horizonHours: 36 },
    explanation: 'After 1 half-life, 50% remains; after 2, 25%; after 5, ~3.1% remains regardless of starting concentration.',
    assumptions: 'Single-compartment, linear first-order elimination, instantaneous mixing.',
    questions: ['What fraction remains after 4 half-lives?', 'Does doubling C₀ change the half-life in a first-order model?'],
  },
  {
    id: 'repeated-accumulation',
    title: '2. Accumulation with repeated exposure',
    objective: 'Watch concentration rise toward a steady-state plateau over ~4–5 half-lives.',
    concept: 'Accumulation index R = 1 / (1 − exp(−k × τ)).',
    kind: 'pk',
    pkPreset: { mode: 'repeated', doseMg: 100, volumeL: 20, halfLifeHours: 12, intervalHours: 8, doseCount: 8, bioavailability: 1, horizonHours: 72 },
    explanation: 'When interval τ is shorter than t½, each new exposure adds on top of residual drug until elimination balances input.',
    assumptions: 'Linear superposition, identical intervals, constant clearance.',
    questions: ['What happens to R if τ equals t½?', 'How many half-lives are needed to approach ~94% of steady state?'],
  },
  {
    id: 'volume-of-distribution',
    title: '3. Volume of distribution and concentration',
    objective: 'Compare how changing apparent Vd alters initial peak concentration C₀ = Dose / Vd.',
    concept: 'Apparent volume relates total amount in the body to measured plasma concentration.',
    kind: 'pk',
    pkPreset: { mode: 'iv-single', doseMg: 100, volumeL: 50, halfLifeHours: 6, horizonHours: 30 },
    explanation: 'Increasing Vd lowers plasma C₀ proportionally even when the administered amount is unchanged.',
    assumptions: 'Single uniform compartment; no tissue binding kinetics modeled explicitly.',
    questions: ['If Vd doubles while Dose stays fixed, what happens to C₀?', 'Why can apparent Vd exceed total body water?'],
  },
  {
    id: 'clearance-elimination',
    title: '4. Clearance and elimination rate',
    objective: 'Connect clearance CL = k × Vd to overall AUC exposure.',
    concept: 'AUC = F × Dose / CL in linear first-order systems.',
    kind: 'pk',
    pkPreset: { mode: 'iv-single', doseMg: 120, volumeL: 15, halfLifeHours: 4, horizonHours: 32 },
    explanation: 'Higher clearance removes drug from a larger virtual volume per hour, shortening t½ (for fixed Vd) and lowering AUC.',
    assumptions: 'Constant hepatic/renal clearance; no saturation.',
    questions: ['If Vd is fixed and t½ doubles, what happens to clearance?', 'Why does CL depend on both k and Vd?'],
  },
  {
    id: 'bioavailability-oral',
    title: '5. Absorption and oral bioavailability',
    objective: 'Contrast oral Bateman absorption curves (F, kₐ) with instant IV decay.',
    concept: 'C(t) = [F·D·kₐ / (Vd·(kₐ−k))] · (e⁻ᵏᵗ − e⁻ᵏᵃᵗ).',
    kind: 'pk',
    pkPreset: { mode: 'oral-first-order', doseMg: 100, volumeL: 20, halfLifeHours: 6, kaPerHour: 1.0, bioavailability: 0.65, horizonHours: 36 },
    explanation: 'Oral absorption delays Tₘₐₓ and lowers peak exposure proportionally to bioavailability F (e.g., first-pass metabolism).',
    assumptions: 'First-order absorption, no lag time, single compartment.',
    questions: ['How does lowering F affect AUC vs Tₘₐₓ?', 'What happens to the peak when kₐ becomes slower?'],
  },
  {
    id: 'receptor-occupancy',
    title: '6. Equilibrium receptor occupancy',
    objective: 'Explore the hyperbolic saturation curve Occupancy = [C] / ([C] + Kd).',
    concept: 'At [C] = Kd, exactly 50% of receptors are occupied at equilibrium.',
    kind: 'pd',
    pdPreset: { concentration: 4, kd: 4, ec50: 4, emax: 100, hillSlope: 1, antagonistConcentration: 0 },
    explanation: 'Occupancy rises steeply at low concentrations and approaches 100% asymptotically because receptor sites are finite.',
    assumptions: 'Simple 1:1 reversible equilibrium; no receptor reserve or spare receptors.',
    questions: ['What occupancy occurs when [C] = 9 × Kd?', 'Why does occupancy not automatically equal clinical effect?'],
  },
  {
    id: 'agonist-vs-antagonist',
    title: '7. Agonist efficacy (Eₘₐₓ) concept',
    objective: 'Compare full vs partial maximal response by adjusting Eₘₐₓ.',
    concept: 'Partial agonists produce submaximal Eₘₐₓ even at full receptor saturation.',
    kind: 'pd',
    pdPreset: { concentration: 10, kd: 2, ec50: 2, emax: 60, hillSlope: 1, antagonistConcentration: 0 },
    explanation: 'Intrinsic activity (efficacy) determines the ceiling Eₘₐₓ; affinity (Kd) governs how tightly the ligand binds.',
    assumptions: 'Conceptual Hill/Langmuir model; not tissue-calibrated.',
    questions: ['Can a partial agonist match a full agonist simply by raising concentration?', 'How does EC₅₀ differ from Eₘₐₓ?'],
  },
  {
    id: 'competitive-binding',
    title: '8. Competitive antagonism shift',
    objective: 'Observe how adding a reversible competitive antagonist shifts EC₅₀ rightward.',
    concept: 'EC₅₀,app = EC₅₀ × (1 + [I] / Kᵢ) (Cheng–Prusoff / Gaddum relationship).',
    kind: 'pd',
    pdPreset: { concentration: 8, kd: 2, ec50: 2, emax: 100, hillSlope: 1, antagonistConcentration: 4, antagonistKi: 2 },
    explanation: 'A reversible competitive antagonist raises the apparent EC₅₀ without lowering Eₘₐₓ, so high agonist concentration can surmount it.',
    assumptions: 'Equilibrium reversible competition at a single orthosteric site.',
    questions: ['When [I] = Kᵢ, by what factor does EC₅₀ increase?', 'How would a non-competitive antagonist differ on this plot?'],
  },
  {
    id: 'dose-response-hill',
    title: '9. Hill slope and dose-response steepness',
    objective: 'See how Hill coefficient (n) controls curve steepness around EC₅₀.',
    concept: 'E = Eₘₐₓ × Cⁿ / (Cⁿ + EC₅₀ⁿ).',
    kind: 'pd',
    pdPreset: { concentration: 4, kd: 4, ec50: 4, emax: 100, hillSlope: 2.2, antagonistConcentration: 0 },
    explanation: 'Values of n > 1 yield steeper switch-like responses (cooperative-like behavior); n = 1 corresponds to a classic rectangular hyperbola.',
    assumptions: 'Empirical descriptive model; Hill slope > 1 does not prove molecular cooperativity.',
    questions: ['At C = EC₅₀, does changing n alter the fractional effect E/Eₘₐₓ?', 'Why do steep curves require tighter concentration control conceptually?'],
  },
  {
    id: 'therapeutic-index',
    title: '10. Conceptual therapeutic index',
    objective: 'Interpret TI = TD₅₀ / ED₅₀ as a population-level conceptual margin.',
    concept: 'Larger TI ratios reflect wider conceptual separation between desired and adverse curves.',
    kind: 'pd',
    pdPreset: { concentration: 4, kd: 4, ec50: 4, emax: 100, hillSlope: 1.5, antagonistConcentration: 0, td50: 80 },
    explanation: 'Comparing TD₅₀ and ED₅₀ illustrates why some drug classes require careful monitoring. Real safety depends on full toxicity curves, not one ratio.',
    assumptions: 'Strictly conceptual classroom illustration; never used for patient dosing.',
    questions: ['Is a narrow TI drug (e.g., TI = 2) safer or riskier than TI = 50 conceptually?', 'What does a single TD₅₀/ED₅₀ ratio hide about curve overlap?'],
  },
];

export type QuizQuestion = {
  id: string;
  topic: string;
  question: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
};

export const PHARMACOLOGY_QUIZ: readonly QuizQuestion[] = [
  {
    id: 'pk-1',
    topic: 'Half-life',
    question: 'In a first-order one-compartment model, if C₀ = 80 mg/L and t½ = 4 h, what is the concentration after 12 h?',
    options: ['40 mg/L', '20 mg/L', '10 mg/L', '5 mg/L'],
    correctIndex: 2,
    explanation: '12 h equals 3 half-lives (80 → 40 → 20 → 10 mg/L).',
  },
  {
    id: 'pk-2',
    topic: 'Steady state',
    question: 'With repeated first-order administration at a constant interval, approximately how many half-lives reach ~94% of steady state?',
    options: ['1 half-life', '2 half-lives', '4 half-lives', '10 half-lives'],
    correctIndex: 2,
    explanation: '1 − (1/2)⁴ = 1 − 0.0625 = 93.75% of steady state after 4 half-lives.',
  },
  {
    id: 'pk-3',
    topic: 'Clearance',
    question: 'Which equation correctly links clearance (CL), elimination rate constant (k), and volume of distribution (Vd)?',
    options: ['CL = Vd / k', 'CL = k × Vd', 'CL = k + Vd', 'CL = ln(2) / Vd'],
    correctIndex: 1,
    explanation: 'Clearance equals the volume cleared of drug per unit time: CL = k × Vd.',
  },
  {
    id: 'pk-4',
    topic: 'Bioavailability',
    question: 'Why does oral propranolol or lidocaine have much lower systemic exposure than IV administration?',
    options: ['Renal reabsorption', 'First-pass hepatic metabolism', 'Zero-order absorption', 'High plasma albumin'],
    correctIndex: 1,
    explanation: 'Drug absorbed from the gut travels via the portal vein through the liver before reaching systemic circulation.',
  },
  {
    id: 'pd-1',
    topic: 'Receptor occupancy',
    question: 'Using Occupancy = [C] / ([C] + Kd), what percent of receptors are occupied when [C] = Kd?',
    options: ['25%', '50%', '75%', '100%'],
    correctIndex: 1,
    explanation: 'Kd / (Kd + Kd) = 0.5, or 50% equilibrium occupancy.',
  },
  {
    id: 'pd-2',
    topic: 'Antagonism',
    question: 'A reversible competitive antagonist is added at concentration [I] = 3 × Kᵢ. How does apparent EC₅₀ change?',
    options: ['Unchanged', 'Doubles (2×)', 'Quadruples (4×)', 'Drops to 25%'],
    correctIndex: 2,
    explanation: 'EC₅₀,app = EC₅₀ × (1 + [I]/Kᵢ) = EC₅₀ × (1 + 3) = 4 × EC₅₀.',
  },
  {
    id: 'pd-3',
    topic: 'Mechanism of action',
    question: 'How does aspirin’s inhibition of COX-1 differ fundamentally from ibuprofen’s?',
    options: ['Aspirin irreversibly acetylates COX-1', 'Ibuprofen binds covalently', 'Aspirin activates COX-1', 'They are identical'],
    correctIndex: 0,
    explanation: 'Aspirin covalently acetylates serine in the COX active site; ibuprofen is a reversible competitive inhibitor.',
  },
  {
    id: 'pd-4',
    topic: 'PK/PD decoupling',
    question: 'Why does omeprazole’s acid suppression persist far longer than its short plasma half-life?',
    options: ['Extremely high Vd', 'Irreversible covalent inhibition of H⁺/K⁺-ATPase', 'Zero renal clearance', 'No protein binding'],
    correctIndex: 1,
    explanation: 'New proton pumps must be synthesized to restore acid secretion even after plasma drug clears.',
  },
  {
    id: 'pd-5',
    topic: 'Blood-brain barrier',
    question: 'Why is loperamide normally devoid of central opioid effects despite potent μ-opioid agonism?',
    options: ['It cannot bind OPRM1', 'It is exported from the CNS by P-glycoprotein efflux', 'It is destroyed in plasma', 'It only works in acidic pH'],
    correctIndex: 1,
    explanation: 'P-glycoprotein actively pumps loperamide back out across the blood-brain barrier.',
  },
  {
    id: 'pd-6',
    topic: 'Therapeutic index',
    question: 'What does a conceptual therapeutic index (TI = TD₅₀ / ED₅₀) represent?',
    options: ['Individual patient dose', 'Ratio of median toxic to median effective exposure', 'Oral bioavailability fraction', 'Exact renal clearance'],
    correctIndex: 1,
    explanation: 'TI is a simplified population-level margin ratio and never determines an individual patient’s dose.',
  },
];
