# VASCULAB

VASCULAB is an educational and research prototype for exploring biomedical imaging metadata and simplified hemodynamics. It is not a clinical diagnostic system and does not provide treatment recommendations or patient-specific CFD.

## Local development

1. Install Node.js 20 or later.
2. Run `npm ci` to install the exact dependency tree recorded in `package-lock.json` (or `npm install` when intentionally changing dependencies).
3. Keep your local `.env` file in the project root. The server route reads `NVIDIA_API_KEY`; `NVIDIA_BASE_URL` and `NVIDIA_MODEL` have the values specified in `.env.example` as defaults.
4. Run `npm run dev` and open `http://localhost:3000`.
5. Run `npm run lint`, `npm run typecheck`, and `npm test` before `npm run build`.

If no NVIDIA key is configured, the research assistant uses a deterministic local educational response. Do not put the NVIDIA key in a `NEXT_PUBLIC_` variable or browser code.

## Current MVP scope

- **BioLab:** dedicated Anatomy, Pharmacology, and Molecular Biology workspaces plus AI Learning Tutor navigation. **Anatomy Lab** ships with **19 curated, verified CC BY 4.0 3D anatomy GLB models** (23.73 MB total, lazy-loaded one model at a time) spanning Cardiovascular (6 models including a 14-part heart, isolated aorta, arterial branches, and central veins), Nervous (2), Respiratory (2), Urinary (3), Digestive (4), and Skeletal (2) systems — completely **offline-ready with no NVIDIA API key or file upload required**, plus optional personal GLB import/IndexedDB library. **Pharmacology Lab** includes **41 PubChem-verified reference compounds** across 10 categories, on-demand PubChem 3D conformers, full PK (single IV, oral Bateman first-order absorption, repeated exposure) and PD (occupancy, Hill curves, competitive antagonism, conceptual TI) simulators, 10 experiments, a 10-question quiz, and CSV/JSON exports. **Molecular Biology Lab** includes strict IUPAC DNA/RNA validation, complement/reverse complement/transcription/reverse transcription, **multi-record FASTA import/export**, **6-frame translation**, amino-acid composition, codon usage and 64-codon table, mutation explorer, **primer-matching PCR simulator**, **multi-sample agarose gel simulator**, **multi-gene synthetic expression comparator** with normalization, 10 experiments, and a 10-question quiz. All BioLab runs save locally to IndexedDB.
- **Windows Desktop Edition:** Electron wrapper (`electron/main.cjs`, `electron-builder.yml`) packaging the embedded Next.js `standalone` server into an NSIS installer (`VASCULAB-Setup-x64.exe`) with zero Node.js/Python requirement for end users. Built via `.github/workflows/windows-release.yml` (`windows-latest`) or locally on Windows with `npm run dist:win`.
- **Documentation:** [User Guide](docs/USER_GUIDE.md) · [Windows Installation](docs/WINDOWS_INSTALLATION.md) · [Pharmacology Lab](docs/PHARMACOLOGY_LAB.md) · [Molecular Biology Lab](docs/MOLECULAR_BIOLOGY_LAB.md) · [Anatomy Lab](docs/ANATOMY_LAB.md) · [Anatomy Assets](docs/ANATOMY_ASSETS.md) · [Release Notes](release/RELEASE_NOTES.md) · [BioLab Overview](docs/BIOLAB.md).

- Browser-side NIfTI `.nii` and `.nii.gz` parsing, with bounded streaming gzip decompression and a 3D volume memory limit.
- Axial, coronal, and sagittal slice views with navigation, window/level, pan/zoom, and adjustable segmentation overlay.
- Click-to-coordinate synchronization: clicking a voxel in a 2D view or a reconstructed surface point maps through the NIfTI affine, updates all three slice indices, and displays crosshairs plus a 3D marker. This follows image voxel coordinates; it is not clinical navigation or patient-direction reorientation.
- Mask validation for dimensions, spacing, coded qform/sform transforms, physical origin, orientation, and known spatial units. The app rejects overlay when alignment cannot be established.
- Browser-worker Marching Cubes reconstruction using VTK.js, optional conservative smoothing, interactive rotation/zoom, topology checks, mesh area/volume, and STL export.
- Multi-label anatomy explorer: select and reconstruct labels independently, render co-registered surfaces together in physical image coordinates, control each label’s color/visibility/opacity, and inspect/export each mesh separately. Label names are user entered; integer IDs are never assigned anatomy automatically.
- Worker-based label statistics: voxel counts, physical volume, 6- and 26-neighbor component counts and size lists. Mesh diagnostics compare pre/post-smoothing surface components. Analysis never edits the input mask; topology statistics are not medical quality scores.
- Interactive VASCULAB learning tutor with four explanation levels, chat follow-ups, hints, short knowledge checks, answer feedback, retry/cancel/copy controls, retrieved educational summaries with source references, and local fallback. It uses selected label and computed geometry/experiment context but never receives scan or mask files.
- A side-by-side Nemotron/Inkling evaluation action measures actual response latency and records response/error outcomes for four repeated prompts. It does not claim a general hallucination rate; manual quality review is required.
- Deterministic SI Poiseuille experiment workspace with baseline/modified scenarios, controlled sensitivity graph, comparison, and input validation.
- Browser IndexedDB experiment save, rename, duplicate, reopen, compare, delete, and delete-all controls.
- JSON, CSV, and PDF exports with stored calculation values, assumptions, mesh summary when attached, chart, and visible disclaimer.
- Secure server-side NVIDIA NIM assistant endpoint with a local fallback.
- Version 1 `.vasculab.json` project snapshots with image/mask file references, segmentation and mesh measurement metadata, report metadata, and experiment history. Imports are schema-validated and capped at 25 MB. Projects are saved in IndexedDB; image volumes are not embedded and must be selected again when opening on another browser/device.

Projects and experiments are stored locally; CT volumes are not copied into experiment records. Browser rendering and reconstruction still need verification on representative anonymized NIfTI files.

NIfTI masks do not carry a standard expected-label inventory, so VASCULAB reports labels observed in voxel data and cannot declare unobserved label IDs empty without an explicit external mapping.

Current image parsing accepts single 3D scalar volumes with UINT8, INT8, INT16, UINT16, INT32, UINT32, FLOAT32, and FLOAT64 samples. 4D data, unsupported datatypes (including complex/RGB and 64-bit integer samples), unknown physical units for paired overlays, and volumes beyond current browser limits are not supported for the corresponding workflow.

## Experiment model

The calculator uses `R = 8 μ L / (π r⁴)` and `Q = ΔP / R`. Radius and length are entered in millimeters and converted to SI; viscosity is entered in Pa·s and pressure difference in Pa. The model assumes steady laminar flow in a rigid cylinder. It is not CFD and does not predict patient physiology. Mesh area, closed volume, and bounding spans are geometric descriptors. The user must explicitly select any approximation for experiment length; radius remains user specified.

See [docs/MANUAL_TESTING.md](docs/MANUAL_TESTING.md) for paired NIfTI, synchronization, experiment, storage, and report checks, and [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) for a concise presentation flow. Automated checks pass locally after a clean lockfile install. End-to-end browser verification and runtime validation with a real paired scan remain unverified.

## Validation status

Milestone 7 automated checks: ESLint, TypeScript, all 68 Vitest tests, and the production build pass. Browser QA is blocked because the available browser session cannot connect to the local server. The developer reports a manual CTA11 paired scan workflow with Label 1 mapped to true lumen and Label 2 to false lumen; those user-provided mappings are not hardcoded, and this checkout/session has not independently rerun CTA11. Component-count differences for that case remain unverified until its files are tested. See [docs/MANUAL_TESTING.md](docs/MANUAL_TESTING.md) and [docs/LEARNING_TUTOR.md](docs/LEARNING_TUTOR.md).

The configured local key is present, and a credential-safe direct probe of the official NVIDIA endpoint returned HTTP 401. VASCULAB now explains this as a rejected server credential, keeps the local fallback, and supports only the requested Nemotron and Inkling IDs. Nemotron remains the default; neither model’s educational quality was evaluated because authentication failed. Replace the local key with an active NVIDIA credential, restart the server, and rerun the documented probe; never paste the key into chat or commit it.

The current production dependency audit reports 9 advisories (4 moderate, 4 high, 1 critical). npm's proposed fix path requires breaking major dependency upgrades; these were not applied without a dedicated compatibility migration and regression pass.

## Demo data and project files

The manual guide references [AortaSeg-60](https://zenodo.org/records/18147026), whose Zenodo record states CC0 and describes 60 CT/CTA scans with corresponding automated segmentations. The available archives are multi-gigabyte, so VASCULAB does not download or bundle them. Choose a single matching case locally, verify the record/readme and keep the data outside Git. This build has no anatomical mapping import; segmentation IDs remain `Label n`.

Use **Projects → Export and save project** to create a versioned JSON snapshot. It includes references and metadata, not CT or mask arrays. On another browser, import the JSON and select its referenced `.nii` files again. Imported experiment history is restored to the browser's local experiment library.

## Privacy

Image files are parsed in the browser and are not uploaded to the assistant endpoint. The assistant receives a question and compact metadata/flow summary. Avoid sending identifiable patient information in prompts. VASCULAB is not for clinical use.
