# Molecular Biology Lab

The VASCULAB Molecular Biology Lab provides local, deterministic tools for exploring nucleic-acid structure, translation, mutations, PCR primer matching, gel electrophoresis, and synthetic gene expression.

> **Educational disclaimer:** Starter sequences, PCR templates, gel ladders/samples, and gene expression counts are synthetic teaching fixtures. Outputs do not establish clinical variant interpretation, diagnostic assay design, or wet-lab protocols.

## Features

1. **DNA / RNA Sequence Workspace & Multi-Record FASTA I/O**
   - Strict IUPAC validation reporting exact invalid characters and 0-based indices (never silently stripping unexpected symbols).
   - Complement, reverse complement ($5' \to 3'$), DNA transcription ($T \to U$), RNA reverse transcription ($U \to T$), base counts, and GC%.
   - Multi-record FASTA paste/upload parser and `.fasta` export.

2. **6-Frame Translation, Amino-Acid Composition & 64-Codon Table**
   - Full forward ($+1, +2, +3$) and reverse-complement ($-1, -2, -3$) translation using the standard genetic code.
   - Highlights `AUG → Stop` open reading spans inside each frame.
   - Live amino-acid composition chart, codon usage counts, and toggleable 64-codon reference table.

3. **Mutation Explorer**
   - Substitution, insertion, and deletion at any valid 0-based nucleotide index.
   - Tracks affected codon index, codon before/after, amino acid before/after, and classifies changes in frame $+1$ (`silent`, `missense`, `nonsense`, `stop-loss`, `frameshift`, `in-frame indel`, `no-change`).

4. **Real Primer-Matching PCR Simulator**
   - Searches the template sense strand for the forward primer ($5' \to 3'$) and the reverse complement of the reverse primer downstream.
   - Reports amplicon coordinates, sequence, length, GC%, rough Wallace rule $T_m$ teaching estimates, and exponential curve $N = (1 + E)^{\text{cycles}}$.
   - Shows explicit errors when either primer fails to match.

5. **Multi-Sample Agarose Gel Simulator**
   - Editable molecular size ladder plus multiple labeled samples with logarithmic size-vs-distance migration visualization.

6. **Multi-Gene Synthetic Expression Comparator**
   - Compares replicate control vs. comparison counts across 5 synthetic gene entries.
   - Optional total-sum normalization (to 100%), fold change, $\log_2(\text{FC})$ diverging bar plot, direction flags ($|\log_2(\text{FC})| \ge 0.5$), and CSV export.

7. **10 Guided Experiments & 10-Question Mastery Quiz**
   - Covers complementarity, transcription, six-frame translation, silent/missense/nonsense/frameshift mutations, PCR, gel electrophoresis, and normalized expression.
   - Interactive quiz with immediate explanations and score tracking.

## Authoritative Learning Sources

- [NCBI Genetic Codes](https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi)
- [OpenStax Biology 2e](https://openstax.org/details/books/biology-2e)
- [NCBI Bookshelf — Molecular Biology](https://www.ncbi.nlm.nih.gov/books/)
