export type DrugEntry = { name: string; cid: number; className: string; formula: string; molecularWeight: number; target: string; mechanism: string; category: string; source: string };

export const DRUGS: DrugEntry[] = [
  { name: 'Aspirin', cid: 2244, className: 'Salicylate / NSAID', formula: 'C₉H₈O₄', molecularWeight: 180.16, target: 'Cyclooxygenase enzymes (COX-1 and COX-2)', mechanism: 'Acetylates cyclooxygenase enzymes, reducing prostanoid synthesis. Platelet effects are a distinct consequence of this mechanism.', category: 'Analgesic and antiplatelet pharmacology example', source: 'https://pubchem.ncbi.nlm.nih.gov/compound/2244' },
  { name: 'Ibuprofen', cid: 3672, className: 'Propionic-acid NSAID', formula: 'C₁₃H₁₈O₂', molecularWeight: 206.28, target: 'Cyclooxygenase enzymes', mechanism: 'Reversibly inhibits COX activity and lowers prostaglandin synthesis in the simplified mechanism overview.', category: 'Inflammation and prostanoid signaling example', source: 'https://pubchem.ncbi.nlm.nih.gov/compound/3672' },
  { name: 'Metformin', cid: 4091, className: 'Biguanide', formula: 'C₄H₁₁N₅', molecularWeight: 129.16, target: 'Multiple metabolic pathways; no single simple target', mechanism: 'Lowers hepatic glucose production and changes peripheral glucose handling. Proposed molecular mechanisms are multiple and remain an active research topic.', category: 'Glucose metabolism example', source: 'https://pubchem.ncbi.nlm.nih.gov/compound/4091' },
  { name: 'Atorvastatin', cid: 60823, className: 'Statin', formula: 'C₃₃H₃₅FN₂O₅', molecularWeight: 558.64, target: 'HMG-CoA reductase', mechanism: 'Competitively inhibits HMG-CoA reductase, a rate-limiting enzyme in cholesterol biosynthesis.', category: 'Cholesterol biosynthesis example', source: 'https://pubchem.ncbi.nlm.nih.gov/compound/60823' },
  { name: 'Salbutamol (albuterol)', cid: 2083, className: 'Short-acting β₂-adrenergic agonist', formula: 'C₁₃H₂₁NO₃', molecularWeight: 239.31, target: 'β₂-adrenergic receptor', mechanism: 'Agonism of β₂-adrenergic receptors can relax airway smooth muscle; this is a teaching summary, not treatment guidance.', category: 'Receptor signaling example', source: 'https://pubchem.ncbi.nlm.nih.gov/compound/2083' },
];

export function oneCompartmentConcentration(input: { doseMg: number; volumeL: number; halfLifeHours: number; timeHours: number }): number {
  const { doseMg, volumeL, halfLifeHours, timeHours } = input;
  if (![doseMg, volumeL, halfLifeHours, timeHours].every(Number.isFinite) || doseMg <= 0 || volumeL <= 0 || halfLifeHours <= 0 || timeHours < 0) throw new Error('Dose, volume, and half-life must be positive; time must be zero or greater.');
  return doseMg / volumeL * Math.exp(-Math.LN2 * timeHours / halfLifeHours);
}

export function receptorOccupancyPercent(concentration: number, ec50: number): number {
  if (!Number.isFinite(concentration) || !Number.isFinite(ec50) || concentration < 0 || ec50 <= 0) throw new Error('Concentration must be zero or greater and EC50 must be positive.');
  return 100 * concentration / (concentration + ec50);
}

const DNA_COMPLEMENT: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C', R: 'Y', Y: 'R', S: 'S', W: 'W', K: 'M', M: 'K', B: 'V', V: 'B', D: 'H', H: 'D', N: 'N' };
const RNA_COMPLEMENT: Record<string, string> = { A: 'U', U: 'A', C: 'G', G: 'C', R: 'Y', Y: 'R', S: 'S', W: 'W', K: 'M', M: 'K', B: 'V', V: 'B', D: 'H', H: 'D', N: 'N' };
export function normalizeSequence(sequence: string, kind: 'DNA' | 'RNA' = 'DNA'): string {
  const normalized = sequence.toUpperCase().replace(/\s+/g, '').replace(/[0-9]/g, '');
  const allowed = kind === 'DNA' ? /^[ACGTRYSWKMBDHVN]*$/ : /^[ACGURYSWKMBDHVN]*$/;
  if (!allowed.test(normalized)) throw new Error(`Sequence contains unsupported ${kind} symbols. Use IUPAC nucleotide letters and whitespace only.`);
  return normalized;
}
export function complementSequence(sequence: string, reverse = false, kind: 'DNA' | 'RNA' = 'DNA'): string {
  const value = normalizeSequence(sequence, kind), map = kind === 'DNA' ? DNA_COMPLEMENT : RNA_COMPLEMENT;
  const complemented = [...value].map((base) => map[base]).join('');
  return reverse ? [...complemented].reverse().join('') : complemented;
}
export function transcribeDna(sequence: string): string { return normalizeSequence(sequence, 'DNA').replaceAll('T', 'U'); }
const CODONS: Record<string, string> = {
  UUU:'F',UUC:'F',UUA:'L',UUG:'L',UCU:'S',UCC:'S',UCA:'S',UCG:'S',UAU:'Y',UAC:'Y',UAA:'*',UAG:'*',UGU:'C',UGC:'C',UGA:'*',UGG:'W',
  CUU:'L',CUC:'L',CUA:'L',CUG:'L',CCU:'P',CCC:'P',CCA:'P',CCG:'P',CAU:'H',CAC:'H',CAA:'Q',CAG:'Q',CGU:'R',CGC:'R',CGA:'R',CGG:'R',
  AUU:'I',AUC:'I',AUA:'I',AUG:'M',ACU:'T',ACC:'T',ACA:'T',ACG:'T',AAU:'N',AAC:'N',AAA:'K',AAG:'K',AGU:'S',AGC:'S',AGA:'R',AGG:'R',
  GUU:'V',GUC:'V',GUA:'V',GUG:'V',GCU:'A',GCC:'A',GCA:'A',GCG:'A',GAU:'D',GAC:'D',GAA:'E',GAG:'E',GGU:'G',GGC:'G',GGA:'G',GGG:'G',
};
export function translateRna(sequence: string): string {
  const rna = normalizeSequence(sequence, 'RNA'); if (/[^ACGU]/.test(rna)) throw new Error('Codon translation requires unambiguous A, C, G, and U bases.');
  const amino: string[] = []; for (let i = 0; i + 2 < rna.length; i += 3) { const residue = CODONS[rna.slice(i, i + 3)]; amino.push(residue); if (residue === '*') break; } return amino.join('');
}
export function sequenceStats(sequence: string, kind: 'DNA' | 'RNA' = 'DNA') { const value = normalizeSequence(sequence, kind), unambiguous = [...value].filter((base) => 'ACGTU'.includes(base)); const gc = unambiguous.filter((base) => base === 'G' || base === 'C').length; return { length: value.length, gcPercent: unambiguous.length ? gc / unambiguous.length * 100 : null, ambiguousBases: value.length - unambiguous.length }; }

export type MutationKind = 'substitution' | 'insertion' | 'deletion';
export function mutateSequence(sequence: string, kind: MutationKind, position: number, base = 'A'): string {
  const value = normalizeSequence(sequence, 'DNA'); if (!Number.isInteger(position) || position < 0 || position > value.length || (kind !== 'insertion' && position >= value.length)) throw new Error('Mutation position is outside the sequence.');
  if (!/^[ACGT]$/i.test(base)) throw new Error('Mutation base must be A, C, G, or T.');
  if (kind === 'insertion') return value.slice(0, position) + base.toUpperCase() + value.slice(position);
  if (kind === 'deletion') return value.slice(0, position) + value.slice(position + 1);
  return value.slice(0, position) + base.toUpperCase() + value.slice(position + 1);
}
export function classifySequenceChange(original: string, modified: string, kind: MutationKind): 'silent' | 'missense' | 'nonsense' | 'stop-loss' | 'frameshift' | 'in-frame indel' | 'unavailable' {
  const before = normalizeSequence(original, 'DNA'), after = normalizeSequence(modified, 'DNA');
  try {
    if (kind === 'insertion' || kind === 'deletion') return Math.abs(after.length - before.length) % 3 === 0 ? 'in-frame indel' : 'frameshift';
    const originalProtein = translateRna(transcribeDna(before)), changedProtein = translateRna(transcribeDna(after));
    if (originalProtein === changedProtein) return 'silent';
    if (originalProtein.includes('*') && !changedProtein.includes('*')) return 'stop-loss';
    if (!originalProtein.includes('*') && changedProtein.includes('*')) return 'nonsense';
    return 'missense';
  } catch { return 'unavailable'; }
}

export const SYNTHETIC_TEMPLATE = 'ATGCGTACGTTAGCTAACGATCGTACCTGACT';
export const PCR_EXAMPLES = [
  { id: 'short-fragment', name: 'Synthetic fragment A · 18 bases', sequence: SYNTHETIC_TEMPLATE, start: 3, end: 21 },
  { id: 'long-fragment', name: 'Synthetic fragment B · 24 bases', sequence: SYNTHETIC_TEMPLATE, start: 0, end: 24 },
] as const;
export function simulatePcr(input: { template: string; start: number; end: number; cycles: number; efficiency: number }) {
  const template = normalizeSequence(input.template, 'DNA');
  if (!Number.isInteger(input.start) || !Number.isInteger(input.end) || input.start < 0 || input.end > template.length || input.end <= input.start) throw new Error('PCR example must select a non-empty region within the synthetic template.');
  if (!Number.isInteger(input.cycles) || input.cycles < 1 || input.cycles > 40 || !Number.isFinite(input.efficiency) || input.efficiency <= 0 || input.efficiency > 1) throw new Error('Choose 1–40 simulated cycles and an efficiency from 0–1.');
  const product = template.slice(input.start, input.end), curve = Array.from({ length: input.cycles + 1 }, (_, cycle) => ({ cycle, relativeCopies: Math.pow(1 + input.efficiency, cycle) }));
  return { product, productLength: product.length, curve, simulated: true as const };
}

export function simulateGel(fragmentsBp: number[], ladderBp: number[], gelLengthMm = 70) {
  if (!fragmentsBp.length || !ladderBp.length || !Number.isFinite(gelLengthMm) || gelLengthMm <= 0 || [...fragmentsBp, ...ladderBp].some((size) => !Number.isFinite(size) || size <= 0)) throw new Error('Gel fragment sizes, ladder sizes, and gel length must be positive.');
  const largest = Math.max(...fragmentsBp, ...ladderBp), smallest = Math.min(...fragmentsBp, ...ladderBp);
  const rangeLog = Math.log(largest / smallest);
  const migration = (bp: number) => rangeLog === 0 ? gelLengthMm / 2 : gelLengthMm * Math.log(largest / bp) / rangeLog;
  return { fragments: fragmentsBp.map((bp) => ({ bp, distanceMm: migration(bp) })), ladder: ladderBp.map((bp) => ({ bp, distanceMm: migration(bp) })), simulated: true as const, note: 'Illustrative log-size separation only; real migration depends on gel chemistry, voltage, buffer, fragment shape, and other conditions.' };
}

export const SYNTHETIC_EXPRESSION = { title: 'Synthetic example · stress response', control: [4, 5, 4, 6, 5], comparison: [9, 12, 10, 11, 13], units: 'arbitrary units' } as const;
