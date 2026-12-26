# Pharmacology Lab

The VASCULAB Pharmacology Lab is an offline-capable, browser-first educational workspace combining a verified PubChem reference catalog with deterministic pharmacokinetic (PK) and pharmacodynamic (PD) teaching simulators.

> **Educational disclaimer:** All simulators use strictly illustrative classroom parameters. Nothing in this module provides clinical dosing guidance, therapeutic drug monitoring, prescribing advice, or patient-specific predictions.

## Features

1. **41 Verified PubChem Reference Compounds (10 Categories)**
   - Analgesics & antipyretics, Antibiotics, Cardiovascular medicines, Respiratory medicines, Gastrointestinal medicines, Endocrine medicines, Neurological medicines, Anti-inflammatory medicines, Antihistamines, and Antiviral medicines.
   - PubChem CIDs, official titles, molecular formulas, molecular weights, and canonical SMILES were retrieved live from PubChem PUG REST (`lib/pharmacology-catalog.json`).
   - Missing quantitative clinical PK parameters (`t½`, oral bioavailability, `Vd`) are explicitly shown as *Unavailable in bundled reference* rather than estimated or fabricated.
   - **3D Molecular Conformer Viewer:** On-demand PubChem 3D SDF rendering via the existing `MoleculeViewer` component (computed conformers, not experimental binding poses).

2. **Pharmacokinetics (PK) Simulator**
   - **Single IV bolus:** $C(t) = (D / V_d) e^{-kt}$
   - **Oral first-order absorption (Bateman equation):** $C(t) = \frac{F \cdot D \cdot k_a}{V_d (k_a - k)}(e^{-kt} - e^{-k_a t})$ with exact analytical limit at $k_a = k$.
   - **Repeated exposure:** Linear superposition showing accumulation toward steady state, accumulation index $R = 1 / (1 - e^{-k\tau})$, and average steady-state concentration $C_{ss,\text{avg}}$.
   - Outputs: $k$, $CL = k \cdot V_d$, simulated $C_{\max}$, $T_{\max}$, trapezoidal AUC, and 5 half-lives reference.
   - Export curves as **CSV** or **JSON**, or save runs locally to IndexedDB.

3. **Pharmacodynamics (PD) & Dose-Response Simulator**
   - Equilibrium 1:1 Langmuir receptor occupancy: $\text{Occupancy} = \frac{[C]}{[C] + K_d}$.
   - Hill dose-response equation: $E = \frac{E_{\max} C^n}{C^n + EC_{50}^n}$.
   - Competitive antagonism shift: $EC_{50,\text{app}} = EC_{50}(1 + [I]/K_i)$.
   - Conceptual Therapeutic Index: $TI = TD_{50} / EC_{50}$.

4. **10 Guided Experiments & 10-Question Mastery Quiz**
   - One-click experiment presets covering half-life, accumulation, volume of distribution, clearance, bioavailability, occupancy, efficacy, competitive antagonism, Hill slope, and therapeutic index.
   - Interactive self-check quiz with instant feedback and concise explanations.

5. **Optional AI Tutor Integration**
   - Uses NVIDIA NIM only (BYOK) when configured by the user. All reference lookups, PK/PD calculators, experiments, quizzes, exports, and local history work without any API key.

## Authoritative Learning Sources

- [PubChem PUG REST API](https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest)
- [OpenStax Anatomy & Physiology 2e](https://openstax.org/details/books/anatomy-and-physiology-2e)
- [NCBI Bookshelf — Pharmacology](https://www.ncbi.nlm.nih.gov/books/)
