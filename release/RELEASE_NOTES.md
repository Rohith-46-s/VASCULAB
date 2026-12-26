# VASCULAB v0.2.0 Release Notes — Windows Desktop Runtime Fix

## Windows Desktop Fix
- Fixed the installed app failing to start with `Cannot find module 'next'` by including the standalone Next.js runtime dependencies in `resources/app-server/node_modules`.
- The Windows release workflow verifies the packaged Next.js runtime before uploading the installer.

# VASCULAB Release Notes — BioLab Completion & Windows Desktop Edition

**Release date:** 2026-12-26

## Highlights

### 1. Pharmacology Lab (Complete)
- Populated **41 verified PubChem reference compounds** across 10 pharmacological categories (`lib/pharmacology-catalog.json`).
- Upgraded PK simulator supporting single IV bolus, oral Bateman first-order absorption, and repeated exposure superposition with `k`, `CL`, `Cmax`, `Tmax`, trapezoidal `AUC`, accumulation index `R`, and `Css,avg`.
- Upgraded PD simulator with equilibrium Langmuir occupancy, Hill dose-response curves, reversible competitive antagonism shift (`EC50,app`), and conceptual therapeutic index.
- Added **10 guided experiments**, **10-question mastery quiz** with explanations, CSV/JSON exports, and local IndexedDB run history.

### 2. Molecular Biology Lab (Complete)
- Strict IUPAC DNA/RNA validation with exact invalid character indices.
- Complement, reverse complement, transcription, reverse transcription, nucleotide counts, GC%, and **multi-record FASTA import/export**.
- **6-frame translation** (`+1, +2, +3, -1, -2, -3`), `AUG → Stop` ORF detection, amino-acid composition chart, codon usage counts, and toggleable 64-codon table.
- Mutation analyzer (substitution, insertion, deletion) tracking codon & amino-acid changes and frame-`+1` classification.
- **Primer-matching PCR simulator** (matches forward primer + reverse complement of reverse primer) and **multi-sample agarose gel simulator**.
- **Multi-gene synthetic expression comparator** with optional total-sum normalization, fold change, $\log_2(\text{FC})$ diverging bar plot, and CSV export.
- Added **10 guided experiments** and **10-question mastery quiz** with explanations.

### 3. Anatomy Lab (Preserved)
- All **19 bundled CC BY 4.0 3D anatomy models** (23.73 MB total), manifest validation, viewer, and offline loading preserved unchanged.

### 4. Windows Desktop Packaging (Electron + NSIS)
- Added Electron main/preload shell (`electron/main.cjs`, `electron/preload.cjs`) launching the embedded Next.js `standalone` server on a random loopback port with zero Node.js/Python requirement for end users.
- Added `scripts/prepare-desktop.mjs`, `electron-builder.yml`, generated `electron/icon.ico`, and `.github/workflows/windows-release.yml` (`windows-latest`) to produce `VASCULAB-Setup-x64.exe` and `SHA256SUMS.txt`.
- Installer builds from this Linux sandbox are not fabricated; trigger the GitHub Actions workflow or run `npm run dist:win` on Windows to generate the `.exe`.

## Documentation Added
- `docs/PHARMACOLOGY_LAB.md`
- `docs/MOLECULAR_BIOLOGY_LAB.md`
- `docs/WINDOWS_INSTALLATION.md`
- `docs/USER_GUIDE.md`
- `release/RELEASE_NOTES.md`

## Known Limitations
- Installer is **unsigned** unless a maintainer supplies a code-signing certificate in CI secrets (Windows SmartScreen warning expected on first run).
- Qualitative clinical summaries are educational; unverified quantitative clinical PK values remain explicitly marked unavailable.
- Synthetic PCR, gel, and expression fixtures are strictly conceptual teaching data.
- NVIDIA NIM remains the sole optional AI provider (BYOK); no developer API keys are bundled.
