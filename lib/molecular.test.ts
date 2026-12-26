import { describe, expect, it } from 'vitest';
import {
  AMINO_ACID_NAMES,
  MOLECULAR_DEMO_TEMPLATE,
  MOLECULAR_EXPERIMENTS,
  MOLECULAR_QUIZ,
  PCR_PRIMER_PRESETS,
  STANDARD_CODON_TABLE,
  SYNTHETIC_EXPRESSION_PANEL,
  aminoAcidComposition,
  analyzeExpressionMatrix,
  analyzeMutation,
  codonBreakdown,
  codonUsageCounts,
  complementSeq,
  formatFasta,
  nucleotideCounts,
  parseFasta,
  reverseComplementSeq,
  reverseTranscribeRna,
  simulateMultiSampleGel,
  simulatePrimerPcr,
  transcribeDnaToRna,
  translateAllSixFrames,
  translateFrame,
  validateAndNormalizeSeq,
} from './molecular';

describe('Molecular Biology reference tables', () => {
  it('contains all 64 standard RNA codons including 3 stops', () => {
    expect(Object.keys(STANDARD_CODON_TABLE)).toHaveLength(64);
    const stops = Object.entries(STANDARD_CODON_TABLE).filter(([, aa]) => aa === '*');
    expect(stops.map(([codon]) => codon).sort()).toEqual(['UAA', 'UAG', 'UGA']);
    expect(Object.keys(AMINO_ACID_NAMES)).toHaveLength(21);
  });

  it('includes 10 curated experiments and 10 explained quiz questions', () => {
    expect(MOLECULAR_EXPERIMENTS).toHaveLength(10);
    expect(MOLECULAR_QUIZ).toHaveLength(10);
    for (const q of MOLECULAR_QUIZ) {
      expect(q.options.length).toBeGreaterThanOrEqual(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.explanation.length).toBeGreaterThan(15);
    }
  });
});

describe('Sequence validation and conversions', () => {
  it('flags invalid characters with exact indices without silently stripping them', () => {
    const res = validateAndNormalizeSeq('ATGX1Z', 'DNA');
    expect(res.ok).toBe(false);
    expect(res.invalid).toEqual([
      { char: 'X', index: 3 },
      { char: '1', index: 4 },
      { char: 'Z', index: 5 },
    ]);
    expect(res.error).toContain('Invalid DNA symbol');
  });

  it('computes complement, reverse complement, transcription, and reverse transcription', () => {
    expect(complementSeq('ATGC')).toBe('TACG');
    expect(reverseComplementSeq('ATGC')).toBe('GCAT');
    expect(reverseComplementSeq(reverseComplementSeq('ATGCGTAC'))).toBe('ATGCGTAC');
    expect(transcribeDnaToRna('ATGCT')).toBe('AUGCU');
    expect(reverseTranscribeRna('AUGCU')).toBe('ATGCT');
  });

  it('counts nucleotides and GC% accurately', () => {
    const counts = nucleotideCounts('AACCGGTTN', 'DNA');
    expect(counts.length).toBe(9);
    expect(counts.A).toBe(2);
    expect(counts.C).toBe(2);
    expect(counts.G).toBe(2);
    expect(counts.T).toBe(2);
    expect(counts.other).toBe(1);
    expect(counts.gcPercent).toBeCloseTo(50, 5);
  });
});

describe('6-frame translation, codon usage, and amino-acid composition', () => {
  it('translates all six reading frames cleanly', () => {
    const frames = translateAllSixFrames('ATGAAAGCCGGTTACACCTAA', 'DNA');
    expect(frames.map((f) => f.frame)).toEqual([1, 2, 3, -1, -2, -3]);
    expect(frames[0].fullTranslation).toBe('MKAGYT*');
    expect(frames[0].firstStopTranslation).toBe('MKAGYT*');
    expect(frames[0].startStopOrfs[0].protein).toBe('MKAGYT');
  });

  it('computes codon breakdown, usage counts, and amino-acid composition', () => {
    const rna = transcribeDnaToRna('ATGAAAGCCGGTTACACCTAA');
    const breakdown = codonBreakdown(rna);
    expect(breakdown).toHaveLength(7);
    expect(breakdown[0].isStart).toBe(true);
    expect(breakdown[6].isStop).toBe(true);

    const usage = codonUsageCounts(rna);
    expect(usage.reduce((sum, u) => sum + u.count, 0)).toBe(7);

    const comp = aminoAcidComposition(translateFrame(rna, 'RNA', 1).fullTranslation);
    expect(comp.reduce((sum, c) => sum + c.count, 0)).toBe(6);
  });
});

describe('Multi-record FASTA import and export', () => {
  it('round-trips multiple FASTA records and reports bad records', () => {
    const raw = formatFasta([
      { id: 'seq1', description: 'Synthetic alpha', sequence: 'ATGCGTACG' },
      { id: 'seq2', description: 'Synthetic beta', sequence: 'GGCCAATT' },
    ]);
    const parsed = parseFasta(raw, 'DNA');
    expect(parsed.errors).toEqual([]);
    expect(parsed.records).toHaveLength(2);
    expect(parsed.records[0].id).toBe('seq1');
    expect(parsed.records[1].sequence).toBe('GGCCAATT');

    const bad = parseFasta('>ok\nATGC\n>bad\nAT123', 'DNA');
    expect(bad.records).toHaveLength(1);
    expect(bad.errors).toHaveLength(1);
    expect(bad.errors[0]).toContain('bad:');
  });
});

describe('Mutation analyzer', () => {
  it('classifies silent, missense, nonsense, stop-loss, frameshift, and in-frame indel', () => {
    const base = 'ATGAAAGCCGGTTACACCTAA';
    expect(analyzeMutation(base, 'substitution', 5, 'G').classification).toBe('silent');
    expect(analyzeMutation(base, 'substitution', 3, 'G').classification).toBe('missense');
    expect(analyzeMutation(base, 'substitution', 3, 'T').classification).toBe('nonsense');
    expect(analyzeMutation('TAAATG', 'substitution', 0, 'C').classification).toBe('stop-loss');
    expect(analyzeMutation(base, 'insertion', 4, 'C').classification).toBe('frameshift');
    expect(analyzeMutation(base, 'deletion', 3).classification).toBe('frameshift');
    expect(analyzeMutation('ATGAAACCC', 'substitution', 3, 'A').classification).toBe('no-change');
  });

  it('tracks affected codon before and after substitution', () => {
    const res = analyzeMutation('ATGAAAGCC', 'substitution', 3, 'G');
    expect(res.affectedCodonIndex).toBe(1);
    expect(res.codonBefore).toBe('AAA');
    expect(res.codonAfter).toBe('GAA');
    expect(res.aaBefore).toBe('K');
    expect(res.aaAfter).toBe('E');
  });
});

describe('Primer-matching PCR, multi-sample gel, and expression matrix', () => {
  it('matches both preset primer pairs on the synthetic template', () => {
    for (const preset of PCR_PRIMER_PRESETS) {
      const res = simulatePrimerPcr(preset);
      expect(res.matched).toBe(true);
      expect(res.ampliconLength).toBeGreaterThan(preset.forwardPrimer.length + preset.reversePrimer.length);
      expect(res.curve).toHaveLength(preset.cycles + 1);
      expect(res.curve[preset.cycles].relativeCopies).toBeCloseTo(
        Math.pow(1 + preset.efficiency, preset.cycles),
        5
      );
    }
  });

  it('reports clear failure when primers do not match', () => {
    const noFwd = simulatePrimerPcr({
      template: MOLECULAR_DEMO_TEMPLATE,
      forwardPrimer: 'CCCCCCCCCC',
      reversePrimer: 'AACGTA',
      cycles: 10,
      efficiency: 0.9,
    });
    expect(noFwd.matched).toBe(false);
    expect(noFwd.error).toContain('Forward primer');

    const noRev = simulatePrimerPcr({
      template: MOLECULAR_DEMO_TEMPLATE,
      forwardPrimer: 'ATGCGTACGT',
      reversePrimer: 'GGGGGGGGGG',
      cycles: 10,
      efficiency: 0.9,
    });
    expect(noRev.matched).toBe(false);
    expect(noRev.error).toContain('Reverse primer');
  });

  it('simulates multi-sample gel migration monotonically (smaller migrates farther)', () => {
    const gel = simulateMultiSampleGel({
      ladderBp: [100, 250, 500, 1000, 1500],
      samples: [
        { id: 's1', name: 'Sample A', bandsBp: [150, 600] },
        { id: 's2', name: 'Sample B', bandsBp: [300, 1200] },
      ],
    });
    expect(gel.samples).toHaveLength(2);
    expect(gel.ladder[0].bp).toBe(1500);
    expect(gel.ladder[0].distanceMm).toBeLessThan(gel.ladder[4].distanceMm);
    expect(gel.samples[0].bands[0].distanceMm).toBeLessThan(gel.samples[0].bands[1].distanceMm);
  });

  it('computes fold-change, log2FC, and normalization on synthetic expression data', () => {
    const raw = analyzeExpressionMatrix(SYNTHETIC_EXPRESSION_PANEL, { normalizeToTotal: false });
    expect(raw.synthetic).toBe(true);
    expect(raw.rows.find((r) => r.gene.includes('SYN_GENE_A'))?.direction).toBe('increased');
    expect(raw.rows.find((r) => r.gene.includes('SYN_GENE_B'))?.direction).toBe('decreased');
    expect(raw.rows.find((r) => r.gene.includes('SYN_GENE_C'))?.direction).toBe('unchanged');

    const norm = analyzeExpressionMatrix(SYNTHETIC_EXPRESSION_PANEL, { normalizeToTotal: true });
    const sumCtrl = norm.rows.reduce((s, r) => s + r.controlMean, 0);
    const sumComp = norm.rows.reduce((s, r) => s + r.comparisonMean, 0);
    expect(sumCtrl).toBeCloseTo(100, 5);
    expect(sumComp).toBeCloseTo(100, 5);
  });
});
