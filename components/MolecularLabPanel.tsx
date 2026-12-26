'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  MOLECULAR_DEMO_TEMPLATE,
  MOLECULAR_EXPERIMENTS,
  MOLECULAR_QUIZ,
  PCR_PRIMER_PRESETS,
  STANDARD_CODON_TABLE,
  SYNTHETIC_EXPRESSION_PANEL,
  aminoAcidComposition,
  analyzeExpressionMatrix,
  analyzeMutation,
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
  type ExpressionGeneInput,
  type GelSampleInput,
  type MutationKind,
  type ReadingFrame,
  type SeqKind,
} from '@/lib/molecular';
import type { TutorContext } from '@/lib/tutor-context';

type LabContext = NonNullable<TutorContext['laboratory']>;
type MolTab = 'sequence' | 'frames' | 'mutation' | 'pcr-gel' | 'expression' | 'experiments' | 'quiz';

const fmt = (value: number | null | undefined, digits = 4) =>
  value !== null && value !== undefined && Number.isFinite(value) ? value.toPrecision(digits) : 'Unavailable';

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const DEFAULT_GEL_SAMPLES: GelSampleInput[] = [
  { id: 's1', name: 'Sample A', bandsBp: [150, 480] },
  { id: 's2', name: 'Sample B', bandsBp: [300, 950] },
  { id: 's3', name: 'Sample C', bandsBp: [600, 1200] },
];

export default function MolecularLabPanel({
  onExplain,
  onContextChange,
  onSaveRun,
  onNotice,
}: {
  onExplain: (prompt: string, context: LabContext) => void;
  onContextChange: (context: LabContext) => void;
  onSaveRun: (title: string, inputs: Record<string, unknown>, outputs: Record<string, unknown>) => Promise<void>;
  onNotice: (message: string) => void;
}) {
  const [tab, setTab] = useState<MolTab>('sequence');
  const [seqKind, setSeqKind] = useState<SeqKind>('DNA');
  const [sequence, setSequence] = useState('ATGAAAGCCGGTTACACCTAA');
  const [recordName, setRecordName] = useState('SYN_SEQ_1');
  const [includeSequenceContext, setIncludeSequenceContext] = useState(false);

  const [fastaText, setFastaText] = useState('');
  const [fastaNotice, setFastaNotice] = useState('');
  const [parsedFastaRecords, setParsedFastaRecords] = useState<{ id: string; description: string; sequence: string }[]>([]);

  const [selectedFrame, setSelectedFrame] = useState<ReadingFrame>(1);
  const [showCodonTable, setShowCodonTable] = useState(false);

  const [mutationKind, setMutationKind] = useState<MutationKind>('substitution');
  const [mutationPos, setMutationPos] = useState(3);
  const [mutationBase, setMutationBase] = useState('G');

  const [pcrTemplate, setPcrTemplate] = useState(MOLECULAR_DEMO_TEMPLATE);
  const [forwardPrimer, setForwardPrimer] = useState<string>(PCR_PRIMER_PRESETS[0].forwardPrimer);
  const [reversePrimer, setReversePrimer] = useState<string>(PCR_PRIMER_PRESETS[0].reversePrimer);
  const [cycles, setCycles] = useState<number>(PCR_PRIMER_PRESETS[0].cycles);
  const [efficiency, setEfficiency] = useState<number>(PCR_PRIMER_PRESETS[0].efficiency);

  const [ladderText, setLadderText] = useState('100, 250, 500, 750, 1000, 1500');
  const [gelSamples, setGelSamples] = useState<GelSampleInput[]>(DEFAULT_GEL_SAMPLES);

  const [normalizeExpr, setNormalizeExpr] = useState(false);
  const [exprGenes, setExprGenes] = useState<ExpressionGeneInput[]>(() =>
    SYNTHETIC_EXPRESSION_PANEL.map((g) => ({ gene: g.gene, control: [...g.control], comparison: [...g.comparison] }))
  );

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const seqAnalysis = useMemo(() => {
    try {
      const counts = nucleotideCounts(sequence, seqKind);
      const complement = complementSeq(sequence, seqKind);
      const reverseComplement = reverseComplementSeq(sequence, seqKind);
      const rna = seqKind === 'DNA' ? transcribeDnaToRna(sequence) : sequence.replace(/\s+/g, '').toUpperCase();
      const dna = seqKind === 'RNA' ? reverseTranscribeRna(sequence) : sequence.replace(/\s+/g, '').toUpperCase();
      const frames = translateAllSixFrames(dna, 'DNA');
      const activeFrame = frames.find((f) => f.frame === selectedFrame) ?? frames[0];
      const aaComp = aminoAcidComposition(activeFrame.fullTranslation);
      const codonUsage = /[^ACGU]/.test(rna) ? [] : codonUsageCounts(rna);
      return { counts, complement, reverseComplement, rna, dna, frames, activeFrame, aaComp, codonUsage, error: '' };
    } catch (err) {
      return {
        counts: null,
        complement: '',
        reverseComplement: '',
        rna: '',
        dna: '',
        frames: [],
        activeFrame: null,
        aaComp: [],
        codonUsage: [],
        error: err instanceof Error ? err.message : 'Invalid nucleotide sequence.',
      };
    }
  }, [sequence, seqKind, selectedFrame]);

  const mutationResult = useMemo(() => {
    try {
      const dnaInput = seqAnalysis.dna || (seqKind === 'DNA' ? sequence : '');
      if (!dnaInput.trim()) return { data: null, error: 'Enter a DNA sequence first.' };
      return { data: analyzeMutation(dnaInput, mutationKind, mutationPos, mutationBase), error: '' };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Invalid mutation inputs.' };
    }
  }, [seqAnalysis.dna, seqKind, sequence, mutationKind, mutationPos, mutationBase]);

  const pcrResult = useMemo(() => {
    try {
      return {
        data: simulatePrimerPcr({ template: pcrTemplate, forwardPrimer, reversePrimer, cycles, efficiency }),
        error: '',
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Invalid PCR inputs.' };
    }
  }, [pcrTemplate, forwardPrimer, reversePrimer, cycles, efficiency]);

  const gelResult = useMemo(() => {
    try {
      const ladderBp = ladderText
        .split(/[,\s]+/)
        .map((token) => Number(token))
        .filter((n) => Number.isFinite(n) && n > 0);
      return { data: simulateMultiSampleGel({ ladderBp, samples: gelSamples }), error: '' };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Invalid gel fragment sizes.' };
    }
  }, [ladderText, gelSamples]);

  const exprResult = useMemo(
    () => analyzeExpressionMatrix(exprGenes, { normalizeToTotal: normalizeExpr }),
    [exprGenes, normalizeExpr]
  );

  const learningContext = useMemo<LabContext>(() => {
    const cleanLen = seqAnalysis.counts?.length ?? 0;
    const seqFact =
      includeSequenceContext && cleanLen <= 200 && seqAnalysis.dna
        ? `User-included sequence (${cleanLen} nt): ${seqAnalysis.dna}`
        : `Sequence length ${cleanLen} nt (raw sequence excluded from tutor context).`;
    return {
      workspace: 'molecular',
      selected: 'Molecular Biology Lab',
      facts: [
        seqFact,
        `Active reading frame: ${selectedFrame > 0 ? `+${selectedFrame}` : selectedFrame}.`,
        'PCR template, agarose gel fragments, and gene expression panel are synthetic educational fixtures.',
        'Standard genetic-code analysis is conceptual only and does not determine clinical variant interpretation.',
      ],
      results: [
        seqAnalysis.counts ? `GC%: ${seqAnalysis.counts.gcPercent === null ? 'Unavailable' : `${fmt(seqAnalysis.counts.gcPercent)}%`}.` : 'Sequence invalid.',
        mutationResult.data ? `Mutation class: ${mutationResult.data.classification} (${mutationResult.data.codonBefore ?? '—'}→${mutationResult.data.codonAfter ?? '—'}).` : 'No mutation output.',
        pcrResult.data?.matched ? `PCR amplicon: ${pcrResult.data.ampliconLength} bp after ${cycles} cycles.` : 'PCR primers not matched.',
      ],
      synthetic: true,
    };
  }, [seqAnalysis.counts, seqAnalysis.dna, includeSequenceContext, selectedFrame, mutationResult.data, pcrResult.data, cycles]);

  useEffect(() => {
    onContextChange(learningContext);
  }, [learningContext, onContextChange]);

  const quizScore = MOLECULAR_QUIZ.reduce((s, q) => s + (quizAnswers[q.id] === q.correctIndex ? 1 : 0), 0);

  function handleImportFasta() {
    const parsed = parseFasta(fastaText, seqKind);
    setParsedFastaRecords(parsed.records);
    if (parsed.records.length > 0) {
      setRecordName(parsed.records[0].id);
      setSequence(parsed.records[0].sequence);
      setFastaNotice(`Loaded ${parsed.records.length} record(s).${parsed.errors.length ? ` Warnings: ${parsed.errors.join(' | ')}` : ''}`);
    } else {
      setFastaNotice(parsed.errors.join(' | '));
    }
  }

  function handleFastaFile(file: File | undefined) {
    if (!file) return;
    file.text().then((content) => {
      setFastaText(content);
      const parsed = parseFasta(content, seqKind);
      setParsedFastaRecords(parsed.records);
      if (parsed.records.length > 0) {
        setRecordName(parsed.records[0].id);
        setSequence(parsed.records[0].sequence);
        onNotice(`Imported ${parsed.records.length} FASTA record(s) from ${file.name}.`);
      }
      if (parsed.errors.length > 0) setFastaNotice(parsed.errors.join(' | '));
      else setFastaNotice(`Imported ${parsed.records.length} valid record(s).`);
    }).catch(() => setFastaNotice('Could not read the selected FASTA file.'));
  }

  function exportFastaFile() {
    if (!seqAnalysis.counts || seqAnalysis.error) return;
    const fasta = formatFasta([
      {
        id: recordName.trim() || 'SYN_SEQ_1',
        description: `${seqKind} ${seqAnalysis.counts.length}nt GC=${seqAnalysis.counts.gcPercent?.toFixed(1) ?? 'NA'}%`,
        sequence: sequence.replace(/\s+/g, '').toUpperCase(),
      },
    ]);
    downloadBlob(fasta, `${recordName.trim() || 'vasculab-sequence'}.fasta`, 'text/plain;charset=utf-8');
  }

  function exportExpressionCsv() {
    const rows = [
      'gene,control_mean,comparison_mean,fold_change,log2_fold_change,direction,normalized',
      ...exprResult.rows.map(
        (r) =>
          `"${r.gene}",${r.controlMean.toFixed(4)},${r.comparisonMean.toFixed(4)},${r.foldChange?.toFixed(4) ?? ''},${r.log2FoldChange?.toFixed(4) ?? ''},${r.direction},${exprResult.normalized}`
      ),
    ];
    downloadBlob(rows.join('\n'), 'vasculab-synthetic-expression.csv', 'text/csv;charset=utf-8');
  }

  function loadExperiment(id: string) {
    const exp = MOLECULAR_EXPERIMENTS.find((e) => e.id === id);
    if (!exp) return;
    if (exp.dna) {
      setSeqKind('DNA');
      setSequence(exp.dna);
    }
    if (exp.mutation) {
      setMutationKind(exp.mutation.kind);
      setMutationPos(exp.mutation.position);
      setMutationBase(exp.mutation.base);
    }
    if (exp.focus === 'sequence') setTab('sequence');
    else if (exp.focus === 'translation') setTab('frames');
    else if (exp.focus === 'mutation') setTab('mutation');
    else if (exp.focus === 'pcr' || exp.focus === 'gel') setTab('pcr-gel');
    else if (exp.focus === 'expression') setTab('expression');
    onNotice(`Loaded experiment: ${exp.title}`);
  }

  function updateGelSampleBands(id: string, text: string) {
    const bandsBp = text
      .split(/[,\s]+/)
      .map((t) => Number(t))
      .filter((n) => Number.isFinite(n) && n > 0);
    setGelSamples((prev) => prev.map((s) => (s.id === id ? { ...s, bandsBp } : s)));
  }

  return (
    <div className="biolab-panel-stack">
      <div className="biolab-subtabs" role="tablist" aria-label="Molecular Biology Lab sections">
        {([
          ['sequence', 'Sequence & FASTA'],
          ['frames', '6-Frame Translation'],
          ['mutation', 'Mutation Explorer'],
          ['pcr-gel', 'PCR & Gel'],
          ['expression', 'Gene Expression'],
          ['experiments', '10 Experiments'],
          ['quiz', `Quiz (${quizScore}/${MOLECULAR_QUIZ.length})`],
        ] as [MolTab, string][]).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={`biolab-subtab ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'sequence' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">DNA / RNA sequence workspace &amp; FASTA tools</div>
              <div className="sub tiny">Strict IUPAC validation reports exact error positions without modifying your input. Starter data is synthetic.</div>
            </div>
            <div className="labactions compact-row">
              <button className={`button compact ${seqKind === 'DNA' ? '' : 'secondary'}`} onClick={() => { setSeqKind('DNA'); setSequence(seqAnalysis.dna || 'ATGAAAGCCGGTTACACCTAA'); }}>DNA</button>
              <button className={`button compact ${seqKind === 'RNA' ? '' : 'secondary'}`} onClick={() => { setSeqKind('RNA'); setSequence(seqAnalysis.rna || 'AUGAAAGCCGGUUACACCUAA'); }}>RNA</button>
              <button className="button secondary compact" disabled={!!seqAnalysis.error} onClick={exportFastaFile}>Export FASTA</button>
            </div>
          </div>

          <div className="scenario-grid two-wide">
            <label className="expfield">
              Record identifier
              <input className="input" value={recordName} onChange={(e) => setRecordName(e.target.value)} />
            </label>
            <label className="expfield">
              {seqKind} sequence (up to 3,000 nt)
              <textarea
                className="input sequence-input"
                rows={2}
                value={sequence}
                onChange={(e) => setSequence(e.target.value.slice(0, 3000))}
                placeholder={`Enter ${seqKind} bases…`}
              />
            </label>
          </div>

          <label className="license-check">
            <input type="checkbox" checked={includeSequenceContext} onChange={(e) => setIncludeSequenceContext(e.target.checked)} />
            Include sequence in NVIDIA NIM tutor context when ≤ 200 nt and non-identifying
          </label>

          {seqAnalysis.error ? (
            <div className="validation bad">{seqAnalysis.error}</div>
          ) : seqAnalysis.counts ? (
            <>
              <div className="stats biolab-stats-4">
                <div className="stat"><span>Length</span><b>{seqAnalysis.counts.length} nt</b></div>
                <div className="stat"><span>GC Content</span><b>{seqAnalysis.counts.gcPercent === null ? '—' : `${fmt(seqAnalysis.counts.gcPercent)}%`}</b></div>
                <div className="stat"><span>Base Counts</span><b>A:{seqAnalysis.counts.A} C:{seqAnalysis.counts.C} G:{seqAnalysis.counts.G} {seqKind === 'DNA' ? `T:${seqAnalysis.counts.T}` : `U:${seqAnalysis.counts.U}`}</b></div>
                <div className="stat"><span>Ambiguous (IUPAC)</span><b>{seqAnalysis.counts.other}</b></div>
              </div>

              <div className="sequence-grid">
                <div><span>Complement (3′→5′ pairing)</span><code>{seqAnalysis.complement || '—'}</code></div>
                <div><span>Reverse complement (5′→3′)</span><code>{seqAnalysis.reverseComplement || '—'}</code></div>
                <div><span>{seqKind === 'DNA' ? 'Transcribed mRNA (T→U)' : 'Reverse-transcribed cDNA (U→T)'}</span><code>{(seqKind === 'DNA' ? seqAnalysis.rna : seqAnalysis.dna) || '—'}</code></div>
                <div><span>Frame +1 peptide preview</span><code>{seqAnalysis.activeFrame?.firstStopTranslation || '—'}</code></div>
              </div>
            </>
          ) : null}

          <div className="biolab-fasta-box">
            <div className="cardhead">
              <div>
                <div className="cardtitle">Multi-record FASTA import</div>
                <div className="sub tiny">Paste one or more FASTA entries starting with <code>&gt;header</code>, or upload a local <code>.fasta</code> / <code>.fa</code> file.</div>
              </div>
              <label className="button secondary compact upload-btn">
                Choose FASTA file
                <input type="file" className="sr-only" accept=".fa,.fasta,.fna,.txt" onChange={(e) => { handleFastaFile(e.target.files?.[0]); e.currentTarget.value = ''; }} />
              </label>
            </div>
            <textarea
              className="input sequence-input"
              rows={3}
              value={fastaText}
              onChange={(e) => setFastaText(e.target.value)}
              placeholder={'>SYN_ALPHA demo sequence\nATGAAAGCCGGTTACACCTAA\n>SYN_BETA demo sequence\nATGCGTACGTTAGCTAAC'}
            />
            <div className="labactions compact-row">
              <button className="button secondary compact" onClick={handleImportFasta}>Parse FASTA</button>
              {parsedFastaRecords.map((rec) => (
                <button
                  key={rec.id}
                  className="button secondary compact"
                  onClick={() => { setRecordName(rec.id); setSequence(rec.sequence); }}
                >
                  Load {rec.id} ({rec.sequence.length} nt)
                </button>
              ))}
            </div>
            {fastaNotice && <p className="sub tiny">{fastaNotice}</p>}
          </div>

          <div className="labactions">
            <button
              className="button"
              disabled={!!seqAnalysis.error}
              onClick={() =>
                void onSaveRun(
                  `Sequence analysis · ${recordName}`,
                  { recordName, seqKind, length: seqAnalysis.counts?.length ?? 0 },
                  { gcPercent: seqAnalysis.counts?.gcPercent, counts: seqAnalysis.counts, complement: seqAnalysis.complement.slice(0, 200), reverseComplement: seqAnalysis.reverseComplement.slice(0, 200), synthetic: true }
                )
              }
            >
              Save sequence run locally
            </button>
            <button
              className="button secondary"
              onClick={() =>
                onExplain(
                  `Explain this ${seqKind} sequence analysis conceptually (length ${seqAnalysis.counts?.length ?? 0} nt, GC ${seqAnalysis.counts?.gcPercent === null || seqAnalysis.counts?.gcPercent === undefined ? 'unavailable' : `${fmt(seqAnalysis.counts.gcPercent)}%`}, frame +1 preview). Note that PCR, gel, and expression fixtures are synthetic.`,
                  learningContext
                )
              }
            >
              Explain with NVIDIA NIM tutor
            </button>
          </div>
        </section>
      )}

      {tab === 'frames' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">6-frame translation, amino-acid composition &amp; codon table</div>
              <div className="sub tiny">Inspect all three forward (+1/+2/+3) and three reverse-complement (−1/−2/−3) reading frames under the standard genetic code.</div>
            </div>
            <button className="button secondary compact" onClick={() => setShowCodonTable((v) => !v)}>
              {showCodonTable ? 'Hide 64-codon table' : 'Show 64-codon table'}
            </button>
          </div>

          {seqAnalysis.error || !seqAnalysis.frames.length ? (
            <div className="validation bad">{seqAnalysis.error || 'Enter an unambiguous DNA or RNA sequence in the Sequence tab.'}</div>
          ) : (
            <>
              <div className="frame-grid">
                {seqAnalysis.frames.map((frame) => {
                  const label = frame.frame > 0 ? `+${frame.frame}` : String(frame.frame);
                  return (
                    <button
                      key={frame.frame}
                      className={`frame-card ${selectedFrame === frame.frame ? 'selected' : ''}`}
                      onClick={() => setSelectedFrame(frame.frame)}
                    >
                      <div className="frame-card-top">
                        <strong>Frame {label}</strong>
                        <span>{frame.strand}</span>
                      </div>
                      <code>{frame.fullTranslation || '—'}</code>
                      <small>{frame.codons.length} codons · {frame.startStopOrfs.length} AUG→Stop ORF(s)</small>
                    </button>
                  );
                })}
              </div>

              {seqAnalysis.activeFrame && (
                <div className="biolab-split-2">
                  <div>
                    <h4>Amino-acid composition (Frame {selectedFrame > 0 ? `+${selectedFrame}` : selectedFrame})</h4>
                    {seqAnalysis.aaComp.length === 0 ? (
                      <div className="emptylist">No sense amino acids in this frame.</div>
                    ) : (
                      <div className="aa-bar-list">
                        {seqAnalysis.aaComp.map((item) => (
                          <div className="aa-bar-row" key={item.aa}>
                            <span><b>{item.aa}</b> {item.code3}</span>
                            <div className="aa-bar-track"><i style={{ width: `${Math.min(100, item.pct)}%` }} /></div>
                            <small>{item.count} ({item.pct.toFixed(0)}%)</small>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4>Codon usage (sense mRNA)</h4>
                    <div className="codon-chip-grid">
                      {seqAnalysis.codonUsage.slice(0, 18).map((c) => (
                        <div className="codon-chip" key={c.codon}>
                          <code>{c.codon}</code>
                          <span>{c.aa}</span>
                          <small>×{c.count}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {showCodonTable && (
            <div className="codon-ref-table">
              <h4>Standard 64-codon genetic code (RNA triplets)</h4>
              <div className="codon-ref-grid">
                {Object.entries(STANDARD_CODON_TABLE).map(([codon, aa]) => (
                  <div className={`codon-ref-cell ${aa === '*' ? 'stop' : codon === 'AUG' ? 'start' : ''}`} key={codon}>
                    <code>{codon}</code>
                    <b>{aa}</b>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {tab === 'mutation' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">Mutation simulator &amp; codon impact diff</div>
              <div className="sub tiny">Compare substitutions, insertions, and deletions in reading frame +1. No clinical pathogenicity or disease outcome is inferred.</div>
            </div>
          </div>

          <div className="scenario-grid">
            <label className="expfield">
              Mutation type
              <select className="input" value={mutationKind} onChange={(e) => setMutationKind(e.target.value as MutationKind)}>
                <option value="substitution">Substitution</option>
                <option value="insertion">Insertion</option>
                <option value="deletion">Deletion</option>
              </select>
            </label>
            <label className="expfield">
              0-based nucleotide position
              <input className="input" type="number" min="0" value={mutationPos} onChange={(e) => setMutationPos(Math.round(Number(e.target.value)))} />
            </label>
            {mutationKind !== 'deletion' && (
              <label className="expfield">
                Base
                <select className="input" value={mutationBase} onChange={(e) => setMutationBase(e.target.value)}>
                  {['A', 'C', 'G', 'T'].map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
            )}
          </div>

          {mutationResult.error ? (
            <div className="validation bad">{mutationResult.error}</div>
          ) : mutationResult.data ? (
            <>
              <div className="stats biolab-stats-4">
                <div className="stat"><span>Classification</span><b>{mutationResult.data.classification}</b></div>
                <div className="stat"><span>Affected codon #</span><b>{mutationResult.data.affectedCodonIndex !== null ? mutationResult.data.affectedCodonIndex + 1 : '—'}</b></div>
                <div className="stat"><span>Codon change</span><b>{mutationResult.data.codonBefore ?? '—'} → {mutationResult.data.codonAfter ?? '—'}</b></div>
                <div className="stat"><span>Amino acid change</span><b>{mutationResult.data.aaBefore ?? '—'} → {mutationResult.data.aaAfter ?? '—'}</b></div>
              </div>
              <div className="sequence-grid">
                <div><span>Original DNA</span><code>{mutationResult.data.original}</code></div>
                <div><span>Mutated DNA</span><code>{mutationResult.data.mutated}</code></div>
                <div><span>Original Frame +1</span><code>{mutationResult.data.originalProtein || '—'}</code></div>
                <div><span>Mutated Frame +1</span><code>{mutationResult.data.mutatedProtein || '—'}</code></div>
              </div>
              <div className="response">{mutationResult.data.explanation}</div>
            </>
          ) : null}

          <p className="disclaimer">Educational frame-+1 comparison only. Real variant interpretation requires reference transcripts, splicing context, population genetics, and clinical guidelines.</p>
        </section>
      )}

      {tab === 'pcr-gel' && (
        <div className="biolab-panel-stack">
          <section className="card">
            <div className="cardhead">
              <div>
                <div className="cardtitle">Primer-matching PCR simulator</div>
                <div className="sub tiny">Locates the forward primer on the sense strand and the reverse complement of the reverse primer downstream to compute the amplicon.</div>
              </div>
              <div className="labactions compact-row">
                {PCR_PRIMER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    className="button secondary compact"
                    onClick={() => {
                      setPcrTemplate(preset.template);
                      setForwardPrimer(preset.forwardPrimer);
                      setReversePrimer(preset.reversePrimer);
                      setCycles(preset.cycles);
                      setEfficiency(preset.efficiency);
                    }}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <label className="expfield">
              Synthetic DNA template (5′→3′ sense strand)
              <textarea className="input sequence-input" rows={2} value={pcrTemplate} onChange={(e) => setPcrTemplate(e.target.value)} />
            </label>

            <div className="scenario-grid">
              <label className="expfield">
                Forward primer (5′→3′)
                <input className="input sequence-input" value={forwardPrimer} onChange={(e) => setForwardPrimer(e.target.value)} />
              </label>
              <label className="expfield">
                Reverse primer (5′→3′)
                <input className="input sequence-input" value={reversePrimer} onChange={(e) => setReversePrimer(e.target.value)} />
              </label>
              <label className="expfield">
                Cycles ({cycles})
                <input type="range" min="1" max="40" value={cycles} onChange={(e) => setCycles(Number(e.target.value))} />
              </label>
              <label className="expfield">
                Efficiency ({efficiency.toFixed(2)})
                <input type="range" min="0.1" max="1" step="0.02" value={efficiency} onChange={(e) => setEfficiency(Number(e.target.value))} />
              </label>
            </div>

            {pcrResult.error ? (
              <div className="validation bad">{pcrResult.error}</div>
            ) : pcrResult.data && !pcrResult.data.matched ? (
              <div className="validation bad">{pcrResult.data.error}</div>
            ) : pcrResult.data ? (
              <>
                <div className="stats biolab-stats-4">
                  <div className="stat"><span>Amplicon size</span><b>{pcrResult.data.ampliconLength} bp</b></div>
                  <div className="stat"><span>Coordinates</span><b>{pcrResult.data.forwardStart}–{pcrResult.data.reverseEnd}</b></div>
                  <div className="stat"><span>Amplicon GC%</span><b>{pcrResult.data.ampliconGcPercent === null ? '—' : `${fmt(pcrResult.data.ampliconGcPercent)}%`}</b></div>
                  <div className="stat"><span>Est. Tm (Wallace rule)</span><b>F:{pcrResult.data.forwardTmWallaceC}°C · R:{pcrResult.data.reverseTmWallaceC}°C</b></div>
                </div>
                <div className="sequence-grid">
                  <div><span>Matched amplicon</span><code>{pcrResult.data.amplicon}</code></div>
                  <div><span>Reverse primer target (RC on sense strand)</span><code>{pcrResult.data.reversePrimerRc}</code></div>
                </div>
                <PcrCurveSvg points={pcrResult.data.curve} />
              </>
            ) : null}
            <p className="disclaimer">Simplified deterministic model N = (1 + E)<sup>cycles</sup> and Wallace Tm teaching rule (2(A+T)+4(G+C)). Real PCR depends on salt, polymerase, secondary structures, reagent depletion, and thermal cycling.</p>
          </section>

          <section className="card">
            <div className="cardhead">
              <div>
                <div className="cardtitle">Multi-sample agarose gel simulator</div>
                <div className="sub tiny">Synthetic logarithmic migration relative to a molecular size ladder.</div>
              </div>
            </div>

            <div className="scenario-grid two-wide">
              <label className="expfield">
                Ladder sizes (bp, comma-separated)
                <input className="input" value={ladderText} onChange={(e) => setLadderText(e.target.value)} />
              </label>
              <div className="gel-sample-inputs">
                {gelSamples.map((sample) => (
                  <label className="expfield" key={sample.id}>
                    {sample.name} (bp)
                    <input
                      className="input"
                      defaultValue={sample.bandsBp.join(', ')}
                      onBlur={(e) => updateGelSampleBands(sample.id, e.target.value)}
                    />
                  </label>
                ))}
              </div>
            </div>

            {gelResult.error ? (
              <div className="validation bad">{gelResult.error}</div>
            ) : gelResult.data ? (
              <>
                <MultiGelSvg result={gelResult.data} />
                <p className="disclaimer">{gelResult.data.note}</p>
              </>
            ) : null}
          </section>
        </div>
      )}

      {tab === 'expression' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">Multi-gene synthetic expression comparator</div>
              <div className="sub tiny">Compare replicate group means, fold change, and log₂ fold change across synthetic gene records.</div>
            </div>
            <div className="labactions compact-row">
              <label className="inline-check">
                <input type="checkbox" checked={normalizeExpr} onChange={(e) => setNormalizeExpr(e.target.checked)} />
                Total-sum normalize (to 100%)
              </label>
              <button className="button secondary compact" onClick={exportExpressionCsv}>Export CSV</button>
              <button className="button secondary compact" onClick={() => setExprGenes(SYNTHETIC_EXPRESSION_PANEL.map((g) => ({ gene: g.gene, control: [...g.control], comparison: [...g.comparison] })))}>Reset</button>
            </div>
          </div>

          <div className="label-table-scroll">
            <table className="segmentation-table">
              <thead>
                <tr>
                  <th>Synthetic Gene</th>
                  <th className="numeric">Control Mean</th>
                  <th className="numeric">Comparison Mean</th>
                  <th className="numeric">Fold Change</th>
                  <th className="numeric">log₂(FC)</th>
                  <th>Direction</th>
                </tr>
              </thead>
              <tbody>
                {exprResult.rows.map((row) => (
                  <tr key={row.gene}>
                    <td><b>{row.gene}</b></td>
                    <td className="numeric">{row.controlMean.toFixed(2)}</td>
                    <td className="numeric">{row.comparisonMean.toFixed(2)}</td>
                    <td className="numeric">{row.foldChange !== null ? `${row.foldChange.toFixed(2)}×` : '—'}</td>
                    <td className="numeric">{row.log2FoldChange !== null ? `${row.log2FoldChange >= 0 ? '+' : ''}${row.log2FoldChange.toFixed(2)}` : '—'}</td>
                    <td>
                      <span className={`status-pill ${row.direction === 'increased' ? 'ok' : row.direction === 'decreased' ? 'warn' : 'neutral'}`}>
                        {row.direction}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="expr-bars">
            {exprResult.rows.map((row) => {
              const lfc = row.log2FoldChange ?? 0;
              const width = Math.min(50, Math.abs(lfc) * 18);
              return (
                <div className="expr-bar-row" key={row.gene}>
                  <span>{row.gene}</span>
                  <div className="expr-bar-axis">
                    <div
                      className={`expr-bar-fill ${lfc >= 0 ? 'up' : 'down'}`}
                      style={lfc >= 0 ? { left: '50%', width: `${width}%` } : { right: '50%', width: `${width}%` }}
                    />
                  </div>
                  <small>{lfc >= 0 ? '+' : ''}{lfc.toFixed(2)}</small>
                </div>
              );
            })}
          </div>

          <p className="disclaimer">Synthetic teaching dataset only (arbitrary counts). Direction flags use an illustrative |log₂(FC)| ≥ 0.5 threshold without statistical hypothesis testing.</p>
        </section>
      )}

      {tab === 'experiments' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">10 curated molecular biology experiments</div>
              <div className="sub tiny">Each experiment loads a synthetic sequence or opens the matching simulator module.</div>
            </div>
          </div>
          <div className="biolab-exp-grid">
            {MOLECULAR_EXPERIMENTS.map((exp) => (
              <article className="biolab-exp-card" key={exp.id}>
                <div className="biolab-exp-card-top">
                  <span className="status-pill neutral">{exp.focus}</span>
                </div>
                <h4>{exp.title}</h4>
                <p>{exp.objective}</p>
                <p className="tiny-muted">{exp.explanation}</p>
                <ul className="biolab-q-list">
                  {exp.questions.map((q) => <li key={q}>{q}</li>)}
                </ul>
                <button className="button secondary compact" onClick={() => loadExperiment(exp.id)}>
                  Open experiment
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === 'quiz' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">Molecular biology mastery quiz</div>
              <div className="sub tiny">10 explained questions covering structure, replication, transcription, translation, mutations, PCR, gel electrophoresis, and expression.</div>
            </div>
            <div className="labactions compact-row">
              <span className="tag ok-pill">Score: {quizScore}/{MOLECULAR_QUIZ.length}</span>
              <button className="button secondary compact" onClick={() => setQuizAnswers({})}>Reset quiz</button>
            </div>
          </div>

          <div className="biolab-quiz-list">
            {MOLECULAR_QUIZ.map((q, idx) => {
              const chosen = quizAnswers[q.id];
              const isAnswered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;
              return (
                <article className="biolab-quiz-card" key={q.id}>
                  <div className="biolab-quiz-head">
                    <span className="status-pill neutral">{q.topic}</span>
                    {isAnswered && (
                      <span className={`status-pill ${isCorrect ? 'ok' : 'bad'}`}>
                        {isCorrect ? 'Correct' : 'Review'}
                      </span>
                    )}
                  </div>
                  <h4>{idx + 1}. {q.question}</h4>
                  <div className="biolab-quiz-options">
                    {q.options.map((opt, optIdx) => {
                      const cls = !isAnswered
                        ? ''
                        : optIdx === q.correctIndex
                          ? 'correct'
                          : optIdx === chosen
                            ? 'wrong'
                            : '';
                      return (
                        <button
                          key={opt}
                          className={`biolab-quiz-opt ${cls}`}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && <p className="biolab-quiz-exp">{q.explanation}</p>}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function PcrCurveSvg({ points }: { points: { cycle: number; relativeCopies: number }[] }) {
  if (!points.length) return null;
  const max = Math.max(...points.map((p) => p.relativeCopies), 1);
  const path = points
    .map((p, i) => {
      const x = 44 + (i / Math.max(1, points.length - 1)) * 540;
      const y = 140 - (p.relativeCopies / max) * 116;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <div className="biolab-chart">
      <svg viewBox="0 0 600 165" role="img" aria-label="Ideal exponential PCR amplification curve">
        <line x1="44" y1="24" x2="44" y2="140" stroke="#c9d2cd" />
        <line x1="44" y1="140" x2="584" y2="140" stroke="#c9d2cd" />
        <path d={path} fill="none" stroke="#0f6f58" strokeWidth="2.5" />
        <text x="44" y="156" fontSize="10" fill="#56635d">Cycle 0</text>
        <text x="538" y="156" fontSize="10" fill="#56635d">Cycle {points.length - 1}</text>
        <text x="8" y="30" fontSize="10" fill="#56635d">{max >= 1e5 ? max.toExponential(1) : max.toFixed(0)}×</text>
      </svg>
    </div>
  );
}

function MultiGelSvg({ result }: { result: ReturnType<typeof simulateMultiSampleGel> }) {
  const lanes = result.samples.length + 1;
  const width = Math.max(460, 90 + lanes * 105);
  const laneX = (idx: number) => 70 + idx * 105;
  const yPos = (distanceMm: number) => 46 + (distanceMm / result.gelLengthMm) * 190;

  return (
    <div className="biolab-chart">
      <svg className="gel-view" viewBox={`0 0 ${width} 265`} role="img" aria-label="Multi-sample simulated agarose gel">
        <rect x="20" y="28" width={width - 40} height="222" rx="8" fill="#131e1b" stroke="#2c3d38" />
        <text x={laneX(0) + 26} y="18" fontSize="11" fill="#394741" textAnchor="middle" fontWeight="600">Ladder</text>
        {result.ladder.map((b, i) => (
          <g key={`lad-${i}`}>
            <rect x={laneX(0)} y={yPos(b.distanceMm) - 2} width="52" height="4" rx="1" fill="#c9d6d1" />
            <text x={laneX(0) - 8} y={yPos(b.distanceMm) + 3} fontSize="9.5" fill="#9fb0aa" textAnchor="end">{b.bp}</text>
          </g>
        ))}
        {result.samples.map((sample, sIdx) => (
          <g key={sample.id}>
            <text x={laneX(sIdx + 1) + 26} y="18" fontSize="11" fill="#394741" textAnchor="middle" fontWeight="600">{sample.name}</text>
            {sample.bands.map((band, bIdx) => (
              <g key={`${sample.id}-${bIdx}`}>
                <rect x={laneX(sIdx + 1)} y={yPos(band.distanceMm) - 3} width="52" height="6" rx="1.5" fill="#5ce1b8" />
                <text x={laneX(sIdx + 1) + 56} y={yPos(band.distanceMm) + 3} fontSize="9" fill="#9fb0aa">{band.bp}</text>
              </g>
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
