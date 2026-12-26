export type SeqKind = 'DNA' | 'RNA';
export type ReadingFrame = 1 | 2 | 3 | -1 | -2 | -3;
export type MutationKind = 'substitution' | 'insertion' | 'deletion';

export const STANDARD_CODON_TABLE: Readonly<Record<string, string>> = {
  UUU: 'F', UUC: 'F', UUA: 'L', UUG: 'L',
  UCU: 'S', UCC: 'S', UCA: 'S', UCG: 'S',
  UAU: 'Y', UAC: 'Y', UAA: '*', UAG: '*',
  UGU: 'C', UGC: 'C', UGA: '*', UGG: 'W',
  CUU: 'L', CUC: 'L', CUA: 'L', CUG: 'L',
  CCU: 'P', CCC: 'P', CCA: 'P', CCG: 'P',
  CAU: 'H', CAC: 'H', CAA: 'Q', CAG: 'Q',
  CGU: 'R', CGC: 'R', CGA: 'R', CGG: 'R',
  AUU: 'I', AUC: 'I', AUA: 'I', AUG: 'M',
  ACU: 'T', ACC: 'T', ACA: 'T', ACG: 'T',
  AAU: 'N', AAC: 'N', AAA: 'K', AAG: 'K',
  AGU: 'S', AGC: 'S', AGA: 'R', AGG: 'R',
  GUU: 'V', GUC: 'V', GUA: 'V', GUG: 'V',
  GCU: 'A', GCC: 'A', GCA: 'A', GCG: 'A',
  GAU: 'D', GAC: 'D', GAA: 'E', GAG: 'E',
  GGU: 'G', GGC: 'G', GGA: 'G', GGG: 'G',
};

export const AMINO_ACID_NAMES: Readonly<Record<string, { code3: string; name: string }>> = {
  A: { code3: 'Ala', name: 'Alanine' },
  R: { code3: 'Arg', name: 'Arginine' },
  N: { code3: 'Asn', name: 'Asparagine' },
  D: { code3: 'Asp', name: 'Aspartate' },
  C: { code3: 'Cys', name: 'Cysteine' },
  Q: { code3: 'Gln', name: 'Glutamine' },
  E: { code3: 'Glu', name: 'Glutamate' },
  G: { code3: 'Gly', name: 'Glycine' },
  H: { code3: 'His', name: 'Histidine' },
  I: { code3: 'Ile', name: 'Isoleucine' },
  L: { code3: 'Leu', name: 'Leucine' },
  K: { code3: 'Lys', name: 'Lysine' },
  M: { code3: 'Met', name: 'Methionine (Start)' },
  F: { code3: 'Phe', name: 'Phenylalanine' },
  P: { code3: 'Pro', name: 'Proline' },
  S: { code3: 'Ser', name: 'Serine' },
  T: { code3: 'Thr', name: 'Threonine' },
  W: { code3: 'Trp', name: 'Tryptophan' },
  Y: { code3: 'Tyr', name: 'Tyrosine' },
  V: { code3: 'Val', name: 'Valine' },
  '*': { code3: 'Ter', name: 'Stop codon' },
};

const DNA_COMP: Record<string, string> = {
  A: 'T', T: 'A', C: 'G', G: 'C',
  R: 'Y', Y: 'R', S: 'S', W: 'W', K: 'M', M: 'K',
  B: 'V', V: 'B', D: 'H', H: 'D', N: 'N',
};

const RNA_COMP: Record<string, string> = {
  A: 'U', U: 'A', C: 'G', G: 'C',
  R: 'Y', Y: 'R', S: 'S', W: 'W', K: 'M', M: 'K',
  B: 'V', V: 'B', D: 'H', H: 'D', N: 'N',
};

export type InvalidCharReport = { char: string; index: number };

export type ValidationResult = {
  ok: boolean;
  sequence: string;
  invalid: InvalidCharReport[];
  error: string | null;
};

/**
 * Strips whitespace only and validates strictly against IUPAC nucleotide letters.
 * Never silently removes or substitutes invalid characters.
 */
export function validateAndNormalizeSeq(raw: string, kind: SeqKind): ValidationResult {
  const stripped = raw.replace(/\s+/g, '').toUpperCase();
  const allowed = kind === 'DNA' ? DNA_COMP : RNA_COMP;
  const invalid: InvalidCharReport[] = [];
  for (let i = 0; i < stripped.length; i++) {
    const ch = stripped[i];
    if (!(ch in allowed)) {
      invalid.push({ char: ch, index: i });
    }
  }
  if (invalid.length > 0) {
    const preview = invalid
      .slice(0, 5)
      .map((item) => `"${item.char}" at ${item.index}`)
      .join(', ');
    const more = invalid.length > 5 ? ` (+${invalid.length - 5} more)` : '';
    return {
      ok: false,
      sequence: stripped,
      invalid,
      error: `Invalid ${kind} symbol(s): ${preview}${more}. Only IUPAC ${kind === 'DNA' ? 'A/C/G/T' : 'A/C/G/U'} and ambiguity letters are accepted.`,
    };
  }
  return { ok: true, sequence: stripped, invalid: [], error: null };
}

function assertValid(raw: string, kind: SeqKind): string {
  const result = validateAndNormalizeSeq(raw, kind);
  if (!result.ok) throw new Error(result.error ?? `Invalid ${kind} sequence.`);
  return result.sequence;
}

export function complementSeq(raw: string, kind: SeqKind = 'DNA'): string {
  const seq = assertValid(raw, kind);
  const map = kind === 'DNA' ? DNA_COMP : RNA_COMP;
  return [...seq].map((ch) => map[ch]).join('');
}

export function reverseComplementSeq(raw: string, kind: SeqKind = 'DNA'): string {
  return [...complementSeq(raw, kind)].reverse().join('');
}

export function transcribeDnaToRna(rawDna: string): string {
  return assertValid(rawDna, 'DNA').replaceAll('T', 'U');
}

export function reverseTranscribeRna(rawRna: string): string {
  return assertValid(rawRna, 'RNA').replaceAll('U', 'T');
}

export type NucleotideCounts = {
  length: number;
  A: number;
  C: number;
  G: number;
  T: number;
  U: number;
  other: number;
  gcPercent: number | null;
};

export function nucleotideCounts(raw: string, kind: SeqKind): NucleotideCounts {
  const seq = assertValid(raw, kind);
  const counts: NucleotideCounts = { length: seq.length, A: 0, C: 0, G: 0, T: 0, U: 0, other: 0, gcPercent: null };
  for (const ch of seq) {
    if (ch === 'A') counts.A++;
    else if (ch === 'C') counts.C++;
    else if (ch === 'G') counts.G++;
    else if (ch === 'T') counts.T++;
    else if (ch === 'U') counts.U++;
    else counts.other++;
  }
  const unambiguous = counts.A + counts.C + counts.G + counts.T + counts.U;
  counts.gcPercent = unambiguous > 0 ? ((counts.G + counts.C) / unambiguous) * 100 : null;
  return counts;
}

export type CodonEntry = {
  index: number;
  startNt: number;
  codon: string;
  aa: string;
  name: string;
  isStart: boolean;
  isStop: boolean;
};

export function codonBreakdown(rawRna: string): CodonEntry[] {
  const rna = assertValid(rawRna, 'RNA');
  if (/[^ACGU]/.test(rna)) {
    throw new Error('Codon breakdown requires unambiguous A, C, G, and U nucleotides.');
  }
  const entries: CodonEntry[] = [];
  for (let i = 0; i + 2 < rna.length; i += 3) {
    const codon = rna.slice(i, i + 3);
    const aa = STANDARD_CODON_TABLE[codon];
    entries.push({
      index: i / 3,
      startNt: i,
      codon,
      aa,
      name: AMINO_ACID_NAMES[aa]?.name ?? aa,
      isStart: codon === 'AUG',
      isStop: aa === '*',
    });
  }
  return entries;
}

export type FrameTranslation = {
  frame: ReadingFrame;
  strand: 'forward' | 'reverse';
  offset: 0 | 1 | 2;
  codingRna: string;
  fullTranslation: string;
  firstStopTranslation: string;
  codons: CodonEntry[];
  startStopOrfs: { startCodonIndex: number; endCodonIndex: number; aaLength: number; protein: string }[];
};

export function translateFrame(raw: string, kind: SeqKind, frame: ReadingFrame): FrameTranslation {
  const seq = assertValid(raw, kind);
  const strand: 'forward' | 'reverse' = frame > 0 ? 'forward' : 'reverse';
  const offset = (Math.abs(frame) - 1) as 0 | 1 | 2;
  const oriented = strand === 'forward' ? seq : reverseComplementSeq(seq, kind);
  const rna = kind === 'DNA' ? oriented.replaceAll('T', 'U') : oriented;
  const codingRna = rna.slice(offset);
  const codons = codonBreakdown(codingRna);
  const fullTranslation = codons.map((c) => c.aa).join('');
  const stopIdx = fullTranslation.indexOf('*');
  const firstStopTranslation = stopIdx >= 0 ? fullTranslation.slice(0, stopIdx + 1) : fullTranslation;

  // Identify AUG -> Stop ORFs inside this frame
  const startStopOrfs: FrameTranslation['startStopOrfs'] = [];
  for (let i = 0; i < codons.length; i++) {
    if (codons[i].isStart) {
      let end = -1;
      for (let j = i + 1; j < codons.length; j++) {
        if (codons[j].isStop) {
          end = j;
          break;
        }
      }
      if (end > i) {
        startStopOrfs.push({
          startCodonIndex: i,
          endCodonIndex: end,
          aaLength: end - i,
          protein: codons.slice(i, end).map((c) => c.aa).join(''),
        });
      }
    }
  }

  return { frame, strand, offset, codingRna, fullTranslation, firstStopTranslation, codons, startStopOrfs };
}

export function translateAllSixFrames(raw: string, kind: SeqKind): FrameTranslation[] {
  const frames: ReadingFrame[] = [1, 2, 3, -1, -2, -3];
  return frames.map((frame) => translateFrame(raw, kind, frame));
}

export type AminoAcidCount = { aa: string; code3: string; name: string; count: number; pct: number };

export function aminoAcidComposition(protein: string): AminoAcidCount[] {
  const residues = [...protein].filter((ch) => ch !== '*');
  const total = residues.length;
  const map = new Map<string, number>();
  for (const ch of residues) {
    map.set(ch, (map.get(ch) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([aa, count]) => ({
      aa,
      code3: AMINO_ACID_NAMES[aa]?.code3 ?? aa,
      name: AMINO_ACID_NAMES[aa]?.name ?? aa,
      count,
      pct: total > 0 ? (count / total) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.aa.localeCompare(b.aa));
}

export function codonUsageCounts(rawRna: string): { codon: string; aa: string; count: number; pct: number }[] {
  const codons = codonBreakdown(rawRna);
  const total = codons.length;
  const map = new Map<string, number>();
  for (const entry of codons) {
    map.set(entry.codon, (map.get(entry.codon) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([codon, count]) => ({
      codon,
      aa: STANDARD_CODON_TABLE[codon] ?? '?',
      count,
      pct: total > 0 ? (count / total) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.codon.localeCompare(b.codon));
}

// ============================================================================
// Multi-Record FASTA Import / Export
// ============================================================================

export type FastaRecord = {
  id: string;
  description: string;
  sequence: string;
};

export function parseFasta(text: string, kind: SeqKind = 'DNA'): { records: FastaRecord[]; errors: string[] } {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const records: FastaRecord[] = [];
  const errors: string[] = [];

  let header: string | null = null;
  let chunks: string[] = [];

  const flush = () => {
    if (header === null && chunks.length === 0) return;
    const rawSeq = chunks.join('');
    const title = header ?? `Record_${records.length + 1}`;
    const spaceIdx = title.indexOf(' ');
    const id = (spaceIdx >= 0 ? title.slice(0, spaceIdx) : title).trim() || `Record_${records.length + 1}`;
    const description = spaceIdx >= 0 ? title.slice(spaceIdx + 1).trim() : '';
    const check = validateAndNormalizeSeq(rawSeq, kind);
    if (!check.ok) {
      errors.push(`${id}: ${check.error}`);
    } else if (check.sequence.length === 0) {
      errors.push(`${id}: sequence is empty.`);
    } else {
      records.push({ id, description, sequence: check.sequence });
    }
    header = null;
    chunks = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('>')) {
      flush();
      header = trimmed.slice(1).trim();
    } else {
      chunks.push(trimmed);
    }
  }
  flush();

  if (records.length === 0 && errors.length === 0) {
    errors.push('No FASTA records found. Paste a sequence or start each record with ">header".');
  }
  return { records, errors };
}

export function formatFasta(records: readonly FastaRecord[], lineWidth = 60): string {
  return records
    .map((rec) => {
      const header = rec.description ? `>${rec.id} ${rec.description}` : `>${rec.id}`;
      const lines: string[] = [];
      for (let i = 0; i < rec.sequence.length; i += lineWidth) {
        lines.push(rec.sequence.slice(i, i + lineWidth));
      }
      return [header, ...lines].join('\n');
    })
    .join('\n\n');
}

// ============================================================================
// Mutation Explorer (Substitution, Insertion, Deletion)
// ============================================================================

export type MutationAnalysis = {
  original: string;
  mutated: string;
  kind: MutationKind;
  position: number;
  base: string;
  originalProtein: string;
  mutatedProtein: string;
  affectedCodonIndex: number | null;
  codonBefore: string | null;
  codonAfter: string | null;
  aaBefore: string | null;
  aaAfter: string | null;
  classification: 'silent' | 'missense' | 'nonsense' | 'stop-loss' | 'frameshift' | 'in-frame indel' | 'no-change' | 'unavailable';
  explanation: string;
};

export function analyzeMutation(
  rawDna: string,
  kind: MutationKind,
  position: number,
  base: string = 'A'
): MutationAnalysis {
  const original = assertValid(rawDna, 'DNA');
  if (!Number.isInteger(position) || position < 0 || position > original.length || (kind !== 'insertion' && position >= original.length)) {
    throw new Error(`Mutation position must be an integer between 0 and ${kind === 'insertion' ? original.length : Math.max(0, original.length - 1)}.`);
  }
  const cleanBase = base.trim().toUpperCase();
  if (kind !== 'deletion' && !/^[ACGT]$/.test(cleanBase)) {
    throw new Error('Replacement or inserted base must be A, C, G, or T.');
  }

  const mutated =
    kind === 'insertion'
      ? original.slice(0, position) + cleanBase + original.slice(position)
      : kind === 'deletion'
        ? original.slice(0, position) + original.slice(position + 1)
        : original.slice(0, position) + cleanBase + original.slice(position + 1);

  if (/[^ACGT]/.test(original) || /[^ACGT]/.test(mutated)) {
    return {
      original,
      mutated,
      kind,
      position,
      base: cleanBase,
      originalProtein: '',
      mutatedProtein: '',
      affectedCodonIndex: null,
      codonBefore: null,
      codonAfter: null,
      aaBefore: null,
      aaAfter: null,
      classification: 'unavailable',
      explanation: 'Protein-level classification requires unambiguous A, C, G, and T nucleotides.',
    };
  }

  const beforeFrame = translateFrame(original, 'DNA', 1);
  const afterFrame = translateFrame(mutated, 'DNA', 1);
  const originalProtein = beforeFrame.fullTranslation;
  const mutatedProtein = afterFrame.fullTranslation;
  const codonIdx = Math.floor(position / 3);
  const codonBefore = beforeFrame.codons[codonIdx]?.codon ?? null;
  const codonAfter = afterFrame.codons[codonIdx]?.codon ?? null;
  const aaBefore = beforeFrame.codons[codonIdx]?.aa ?? null;
  const aaAfter = afterFrame.codons[codonIdx]?.aa ?? null;

  let classification: MutationAnalysis['classification'];
  let explanation: string;

  if (mutated === original) {
    classification = 'no-change';
    explanation = 'The substituted base matches the original nucleotide, leaving both DNA and translated sequence unchanged.';
  } else if (kind === 'insertion' || kind === 'deletion') {
    const diff = Math.abs(mutated.length - original.length);
    if (diff % 3 === 0) {
      classification = 'in-frame indel';
      explanation = 'The length change is a multiple of 3, preserving the downstream reading frame.';
    } else {
      classification = 'frameshift';
      explanation = `A single-base ${kind} shifts every downstream codon grouping in reading frame +1, altering amino acids downstream.`;
    }
  } else if (originalProtein === mutatedProtein) {
    classification = 'silent';
    explanation = `Codon ${codonBefore ?? '—'} → ${codonAfter ?? '—'} both encode ${aaBefore ? `${aaBefore} (${AMINO_ACID_NAMES[aaBefore]?.name ?? aaBefore})` : 'the same residue'} (genetic-code degeneracy).`;
  } else if (aaBefore === '*' && aaAfter !== '*') {
    classification = 'stop-loss';
    explanation = `A stop codon (${codonBefore}) became a sense codon (${codonAfter} → ${aaAfter}), allowing translation to continue further downstream.`;
  } else if (aaBefore !== '*' && aaAfter === '*') {
    classification = 'nonsense';
    explanation = `A sense codon (${codonBefore} → ${aaBefore}) changed to a stop codon (${codonAfter}), introducing a premature termination signal in frame +1.`;
  } else {
    classification = 'missense';
    explanation = `Codon ${codonBefore ?? '—'} → ${codonAfter ?? '—'} changes residue ${codonIdx + 1} from ${aaBefore ?? '—'} to ${aaAfter ?? '—'}. Functional impact cannot be inferred from sequence alone.`;
  }

  return {
    original,
    mutated,
    kind,
    position,
    base: cleanBase,
    originalProtein,
    mutatedProtein,
    affectedCodonIndex: codonIdx < Math.max(beforeFrame.codons.length, afterFrame.codons.length) ? codonIdx : null,
    codonBefore,
    codonAfter,
    aaBefore,
    aaAfter,
    classification,
    explanation,
  };
}

// ============================================================================
// Real Primer-Matching PCR Simulator (Conceptual Educational Model)
// ============================================================================

export const MOLECULAR_DEMO_TEMPLATE =
  'ATGCGTACGTACGTTAGCTAACGATCGTACCTGACTGACATGCAAGCTTGCTAGCATCGATCGATCGTACGTTAGCTAAC';

export const PCR_PRIMER_PRESETS = [
  {
    id: 'amplicon-52',
    name: 'Preset A · 52 bp synthetic amplicon',
    template: MOLECULAR_DEMO_TEMPLATE,
    forwardPrimer: 'GCGTACGTACG',
    reversePrimer: 'AACGTA',
    cycles: 25,
    efficiency: 0.92,
  },
  {
    id: 'amplicon-69',
    name: 'Preset B · 69 bp synthetic amplicon',
    template: MOLECULAR_DEMO_TEMPLATE,
    forwardPrimer: 'ATGCGTACGT',
    reversePrimer: 'CGTACGATCG',
    cycles: 28,
    efficiency: 0.9,
  },
] as const;

export type PrimerPcrResult = {
  matched: boolean;
  error: string | null;
  templateLength: number;
  forwardPrimer: string;
  reversePrimer: string;
  reversePrimerRc: string;
  forwardStart: number | null;
  reverseEnd: number | null;
  amplicon: string | null;
  ampliconLength: number;
  ampliconGcPercent: number | null;
  forwardTmWallaceC: number;
  reverseTmWallaceC: number;
  curve: { cycle: number; relativeCopies: number }[];
  simulated: true;
};

function wallaceTm(primer: string): number {
  let at = 0;
  let gc = 0;
  for (const ch of primer) {
    if (ch === 'A' || ch === 'T') at++;
    else if (ch === 'G' || ch === 'C') gc++;
  }
  return 2 * at + 4 * gc;
}

export function simulatePrimerPcr(input: {
  template: string;
  forwardPrimer: string;
  reversePrimer: string;
  cycles: number;
  efficiency: number;
}): PrimerPcrResult {
  const template = assertValid(input.template, 'DNA');
  const forwardPrimer = assertValid(input.forwardPrimer, 'DNA');
  const reversePrimer = assertValid(input.reversePrimer, 'DNA');

  if (!Number.isInteger(input.cycles) || input.cycles < 1 || input.cycles > 40) {
    throw new Error('Choose between 1 and 40 simulated cycles.');
  }
  if (!Number.isFinite(input.efficiency) || input.efficiency <= 0 || input.efficiency > 1) {
    throw new Error('Efficiency must be greater than 0 and at most 1.0.');
  }
  if (forwardPrimer.length < 4 || reversePrimer.length < 4) {
    throw new Error('Enter at least 4 bases for both forward and reverse primers.');
  }

  const reversePrimerRc = reverseComplementSeq(reversePrimer, 'DNA');
  const forwardStart = template.indexOf(forwardPrimer);
  const searchAfter = forwardStart >= 0 ? forwardStart + forwardPrimer.length : 0;
  const rcStart = forwardStart >= 0 ? template.indexOf(reversePrimerRc, searchAfter) : -1;

  const baseResult: Omit<PrimerPcrResult, 'matched' | 'error' | 'forwardStart' | 'reverseEnd' | 'amplicon' | 'ampliconLength' | 'ampliconGcPercent' | 'curve'> = {
    templateLength: template.length,
    forwardPrimer,
    reversePrimer,
    reversePrimerRc,
    forwardTmWallaceC: wallaceTm(forwardPrimer),
    reverseTmWallaceC: wallaceTm(reversePrimer),
    simulated: true,
  };

  if (forwardStart === -1) {
    return {
      ...baseResult,
      matched: false,
      error: `Forward primer (5′-${forwardPrimer}-3′) was not found on the template sense strand.`,
      forwardStart: null,
      reverseEnd: null,
      amplicon: null,
      ampliconLength: 0,
      ampliconGcPercent: null,
      curve: [],
    };
  }
  if (rcStart === -1) {
    return {
      ...baseResult,
      matched: false,
      error: `Reverse primer (5′-${reversePrimer}-3′; sense-strand target ${reversePrimerRc}) was not found downstream of the forward primer.`,
      forwardStart,
      reverseEnd: null,
      amplicon: null,
      ampliconLength: 0,
      ampliconGcPercent: null,
      curve: [],
    };
  }

  const reverseEnd = rcStart + reversePrimerRc.length;
  const amplicon = template.slice(forwardStart, reverseEnd);
  const ampStats = nucleotideCounts(amplicon, 'DNA');
  const curve = Array.from({ length: input.cycles + 1 }, (_, cycle) => ({
    cycle,
    relativeCopies: Math.pow(1 + input.efficiency, cycle),
  }));

  return {
    ...baseResult,
    matched: true,
    error: null,
    forwardStart,
    reverseEnd,
    amplicon,
    ampliconLength: amplicon.length,
    ampliconGcPercent: ampStats.gcPercent,
    curve,
  };
}

// ============================================================================
// Multi-Sample Agarose Gel Electrophoresis Simulator
// ============================================================================

export type GelSampleInput = {
  id: string;
  name: string;
  bandsBp: number[];
};

export type MultiSampleGelResult = {
  gelLengthMm: number;
  ladder: { bp: number; distanceMm: number }[];
  samples: { id: string; name: string; bands: { bp: number; distanceMm: number }[] }[];
  simulated: true;
  note: string;
};

export function simulateMultiSampleGel(input: {
  ladderBp: number[];
  samples: GelSampleInput[];
  gelLengthMm?: number;
}): MultiSampleGelResult {
  const gelLengthMm = input.gelLengthMm ?? 70;
  if (!input.ladderBp.length || !Number.isFinite(gelLengthMm) || gelLengthMm <= 0) {
    throw new Error('Provide a non-empty ladder and a positive gel length.');
  }
  const allSizes = [...input.ladderBp, ...input.samples.flatMap((s) => s.bandsBp)];
  if (!allSizes.length || allSizes.some((size) => !Number.isFinite(size) || size <= 0)) {
    throw new Error('All DNA fragment and ladder sizes must be positive numbers (bp).');
  }

  const largest = Math.max(...allSizes);
  const smallest = Math.min(...allSizes);
  const rangeLog = Math.log(largest / smallest);
  const migrate = (bp: number) =>
    rangeLog === 0 ? gelLengthMm / 2 : (gelLengthMm * Math.log(largest / bp)) / rangeLog;

  return {
    gelLengthMm,
    ladder: [...input.ladderBp]
      .sort((a, b) => b - a)
      .map((bp) => ({ bp, distanceMm: migrate(bp) })),
    samples: input.samples.map((sample) => ({
      id: sample.id,
      name: sample.name,
      bands: [...sample.bandsBp]
        .sort((a, b) => b - a)
        .map((bp) => ({ bp, distanceMm: migrate(bp) })),
    })),
    simulated: true,
    note: 'Illustrative logarithmic size separation (synthetic teaching model). Real electrophoresis depends on agarose percentage, voltage, buffer ionic strength, dye, and DNA conformation.',
  };
}

// ============================================================================
// Multi-Gene, Multi-Group Synthetic Expression Comparator
// ============================================================================

export type ExpressionGeneInput = {
  gene: string;
  control: number[];
  comparison: number[];
};

export const SYNTHETIC_EXPRESSION_PANEL: readonly ExpressionGeneInput[] = [
  { gene: 'SYN_GENE_A (stress)', control: [12, 14, 13], comparison: [48, 52, 46] },
  { gene: 'SYN_GENE_B (transport)', control: [35, 38, 36], comparison: [14, 16, 15] },
  { gene: 'SYN_GENE_C (housekeeping)', control: [50, 52, 49], comparison: [53, 51, 50] },
  { gene: 'SYN_GENE_D (repair)', control: [20, 18, 22], comparison: [41, 39, 44] },
  { gene: 'SYN_GENE_E (baseline)', control: [28, 30, 29], comparison: [31, 28, 30] },
];

export type ExpressionComparisonRow = {
  gene: string;
  controlMean: number;
  comparisonMean: number;
  foldChange: number | null;
  log2FoldChange: number | null;
  direction: 'increased' | 'decreased' | 'unchanged';
};

export function analyzeExpressionMatrix(
  genes: readonly ExpressionGeneInput[],
  options: { normalizeToTotal?: boolean; thresholdLog2?: number } = {}
): { rows: ExpressionComparisonRow[]; normalized: boolean; synthetic: true } {
  const normalizeToTotal = options.normalizeToTotal ?? false;
  const thresholdLog2 = options.thresholdLog2 ?? 0.5;

  const mean = (values: number[]) =>
    values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0;

  const controlTotal = normalizeToTotal
    ? genes.reduce((sum, g) => sum + mean(g.control), 0) || 1
    : 1;
  const comparisonTotal = normalizeToTotal
    ? genes.reduce((sum, g) => sum + mean(g.comparison), 0) || 1
    : 1;
  const scale = normalizeToTotal ? 100 : 1;

  const rows: ExpressionComparisonRow[] = genes.map((item) => {
    const rawC = mean(item.control);
    const rawT = mean(item.comparison);
    const controlMean = normalizeToTotal ? (rawC / controlTotal) * scale : rawC;
    const comparisonMean = normalizeToTotal ? (rawT / comparisonTotal) * scale : rawT;
    const foldChange = controlMean > 0 ? comparisonMean / controlMean : null;
    const log2FoldChange = foldChange !== null && foldChange > 0 ? Math.log2(foldChange) : null;
    const direction: ExpressionComparisonRow['direction'] =
      log2FoldChange === null
        ? 'unchanged'
        : log2FoldChange >= thresholdLog2
          ? 'increased'
          : log2FoldChange <= -thresholdLog2
            ? 'decreased'
            : 'unchanged';
    return { gene: item.gene, controlMean, comparisonMean, foldChange, log2FoldChange, direction };
  });

  return { rows, normalized: normalizeToTotal, synthetic: true };
}

// ============================================================================
// 10 Curated Molecular Biology Experiments & 10 Quiz Questions
// ============================================================================

export type MolecularExperiment = {
  id: string;
  title: string;
  objective: string;
  focus: 'sequence' | 'translation' | 'mutation' | 'pcr' | 'gel' | 'expression';
  dna?: string;
  mutation?: { kind: MutationKind; position: number; base: string };
  explanation: string;
  questions: string[];
};

export const MOLECULAR_EXPERIMENTS: readonly MolecularExperiment[] = [
  {
    id: 'exp-complement',
    title: '1. Complement and reverse complement',
    objective: 'Verify antiparallel Watson–Crick base pairing (A↔T, C↔G).',
    focus: 'sequence',
    dna: 'ATGCGTACGTTAGCTAACGATCGT',
    explanation: 'Because DNA strands run antiparallel (5′→3′ opposite 3′→5′), the opposite strand written 5′→3′ is always the reverse complement.',
    questions: ['Why is the reverse complement different from the simple complement?', 'What happens if you take the reverse complement twice?'],
  },
  {
    id: 'exp-transcription',
    title: '2. Transcription and RNA base swap',
    objective: 'Convert a DNA coding sequence into mRNA (T→U) and reverse-transcribe back.',
    focus: 'sequence',
    dna: 'ATGGCAACCTGGTACTTTTAG',
    explanation: 'mRNA matches the DNA coding (sense) strand except thymine (T) is replaced by uracil (U).',
    questions: ['Which strand acts as the physical template for RNA polymerase?', 'Does GC% change between DNA and transcribed mRNA?'],
  },
  {
    id: 'exp-six-frames',
    title: '3. Six-frame translation explorer',
    objective: 'Compare amino-acid sequences across +1, +2, +3, −1, −2, and −3 frames.',
    focus: 'translation',
    dna: 'ATGAAAGCCGGTTACACCTAA',
    explanation: 'A double-stranded sequence has six possible reading frames (three forward offsets and three reverse-complement offsets).',
    questions: ['Why do frames +1, +2, and +3 yield completely different peptides?', 'How do stop codons help spot real open reading frames?'],
  },
  {
    id: 'exp-degeneracy',
    title: '4. Silent mutation (code degeneracy)',
    objective: 'Modify the third (wobble) base of a codon without changing the amino acid.',
    focus: 'mutation',
    dna: 'ATGAAAGCCGGTTACACCTAA',
    mutation: { kind: 'substitution', position: 5, base: 'G' },
    explanation: 'AAA and AAG both encode Lysine (K), illustrating the redundancy/degeneracy of the standard genetic code.',
    questions: ['Which codon position is most tolerant to silent substitutions?', 'Are there any amino acids encoded by only one codon?'],
  },
  {
    id: 'exp-missense',
    title: '5. Missense substitution',
    objective: 'Replace a nucleotide so one codon specifies a different amino acid.',
    focus: 'mutation',
    dna: 'ATGAAAGCCGGTTACACCTAA',
    mutation: { kind: 'substitution', position: 3, base: 'G' },
    explanation: 'Changing AAA (Lys) to GAA (Glu) replaces a positively charged residue with a negatively charged one in frame +1.',
    questions: ['Does every missense change alter protein function?', 'Why must variants never be interpreted from sequence alone?'],
  },
  {
    id: 'exp-nonsense',
    title: '6. Nonsense premature stop',
    objective: 'Introduce an internal stop codon (UAA, UAG, or UGA) in frame +1.',
    focus: 'mutation',
    dna: 'ATGAAAGCCGGTTACACCTAA',
    mutation: { kind: 'substitution', position: 3, base: 'T' },
    explanation: 'AAA (Lys) converts to UAA (Stop), prematurely terminating the conceptual frame-+1 polypeptide.',
    questions: ['How many stop codons exist in the standard genetic code?', 'What distinguishes a nonsense mutation from a stop-loss mutation?'],
  },
  {
    id: 'exp-frameshift',
    title: '7. Frameshift insertion',
    objective: 'Insert a single nucleotide and watch every downstream codon shift.',
    focus: 'mutation',
    dna: 'ATGAAAGCCGGTTACACCTAA',
    mutation: { kind: 'insertion', position: 4, base: 'C' },
    explanation: 'Because codons are non-overlapping triplets, inserting 1 or 2 nucleotides disrupts the reading frame downstream.',
    questions: ['Compare a 1-base insertion with a 3-base insertion.', 'Which change leaves downstream codons aligned?'],
  },
  {
    id: 'exp-pcr',
    title: '8. Primer-matching PCR simulation',
    objective: 'Locate forward and reverse-complement primer binding sites and model amplification.',
    focus: 'pcr',
    explanation: 'Ideal PCR amplifies the exact span from the 5′ end of the forward primer to the 5′ end of the reverse primer on the opposite strand.',
    questions: ['Why must the reverse primer match as a reverse complement on the sense strand?', 'Why does real PCR plateau instead of growing forever?'],
  },
  {
    id: 'exp-gel',
    title: '9. Multi-sample agarose gel migration',
    objective: 'Compare synthetic DNA band sizes against a molecular ladder.',
    focus: 'gel',
    explanation: 'Shorter fragments travel faster through the agarose mesh, creating an approximately logarithmic distance-versus-size relationship.',
    questions: ['Which fragment travels farthest toward the anode (+): 150 bp or 1200 bp?', 'Why is a size ladder loaded on every gel run?'],
  },
  {
    id: 'exp-expression',
    title: '10. Normalized gene expression comparison',
    objective: 'Use total-sum normalization and log₂ fold change on synthetic panel counts.',
    focus: 'expression',
    explanation: 'Normalization removes global library-size scaling differences before comparing relative expression across groups.',
    questions: ['What fold change corresponds to log₂(FC) = +1 and −1?', 'Why do housekeeping genes stay near log₂(FC) = 0?'],
  },
];

export type MolecularQuizQuestion = {
  id: string;
  topic: string;
  question: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
};

export const MOLECULAR_QUIZ: readonly MolecularQuizQuestion[] = [
  {
    id: 'mol-1',
    topic: 'DNA structure',
    question: 'What is the reverse complement of 5′-ATGC-3′?',
    options: ['5′-TACG-3′', '5′-GCAT-3′', '5′-CGTA-3′', '5′-AUGC-3′'],
    correctIndex: 1,
    explanation: 'Complement of ATGC is TACG; reversing it to keep 5′→3′ orientation yields GCAT.',
  },
  {
    id: 'mol-2',
    topic: 'Replication',
    question: 'In which direction do DNA polymerases synthesize a new DNA strand?',
    options: ['3′ → 5′ only', '5′ → 3′ only', 'Random direction', 'Bidirectional on one strand'],
    correctIndex: 1,
    explanation: 'Nucleotides are always added to the free 3′-OH group, so synthesis proceeds 5′ → 3′.',
  },
  {
    id: 'mol-3',
    topic: 'Transcription',
    question: 'Which nucleotide replaces thymine (T) in RNA transcripts?',
    options: ['Adenine (A)', 'Cytosine (C)', 'Guanine (G)', 'Uracil (U)'],
    correctIndex: 3,
    explanation: 'RNA contains uracil (U) instead of thymine (T) and ribose instead of deoxyribose.',
  },
  {
    id: 'mol-4',
    topic: 'Translation',
    question: 'Which codon typically serves as the start codon and encodes methionine?',
    options: ['UAA', 'AUG', 'UGG', 'GGU'],
    correctIndex: 1,
    explanation: 'AUG initiates translation and encodes methionine (M) in the standard genetic code.',
  },
  {
    id: 'mol-5',
    topic: 'Genetic code',
    question: 'How many total codons are possible using 4 RNA bases in triplets (4³)?',
    options: ['16', '20', '64', '81'],
    correctIndex: 2,
    explanation: '4 × 4 × 4 = 64 codons: 61 specify amino acids and 3 (UAA, UAG, UGA) signal stop.',
  },
  {
    id: 'mol-6',
    topic: 'Mutations',
    question: 'A single-base substitution changes UAU (Tyr) to UAA (Stop). What type of mutation is this?',
    options: ['Silent', 'Missense', 'Nonsense', 'Frameshift'],
    correctIndex: 2,
    explanation: 'Converting a sense codon into a premature stop codon is classified as a nonsense mutation.',
  },
  {
    id: 'mol-7',
    topic: 'Indels',
    question: 'Which insertion preserves the downstream reading frame?',
    options: ['1 base', '2 bases', '3 bases', '4 bases'],
    correctIndex: 2,
    explanation: 'Any indel whose length is a multiple of 3 adds or removes whole codons without shifting the frame.',
  },
  {
    id: 'mol-8',
    topic: 'PCR',
    question: 'If ideal PCR efficiency is 100% (E = 1.0), how much does copy number increase after 10 cycles?',
    options: ['10×', '20×', '100×', '1,024×'],
    correctIndex: 3,
    explanation: '(1 + 1.0)¹⁰ = 2¹⁰ = 1,024× theoretical relative amplification.',
  },
  {
    id: 'mol-9',
    topic: 'Electrophoresis',
    question: 'In standard agarose gel electrophoresis, which linear dsDNA fragment migrates farthest?',
    options: ['2,000 bp', '1,000 bp', '500 bp', '150 bp'],
    correctIndex: 3,
    explanation: 'Smaller negatively charged DNA fragments experience less resistance and travel farthest toward the positive anode.',
  },
  {
    id: 'mol-10',
    topic: 'Gene expression',
    question: 'If a gene’s normalized mean rises from 10 to 40 units, what is its log₂(fold change)?',
    options: ['+0.5', '+1.0', '+2.0', '+4.0'],
    correctIndex: 2,
    explanation: 'Fold change is 40 / 10 = 4, and log₂(4) = +2.0.',
  },
];
