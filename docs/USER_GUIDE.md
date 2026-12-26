# VASCULAB User Guide

Welcome to **VASCULAB**, an open-source biomedical education, vascular imaging, and interactive BioLab application designed for students, educators, and researchers.

## Workspaces Overview

1. **Imaging & Segmentation**
   - Load local NIfTI (`.nii`, `.nii.gz`) volumes directly in your browser or desktop app.
   - Inspect axial, coronal, and sagittal slices, tune window/level, manage label masks, and review volumetric measurements.
2. **3D Reconstruction & Vascular Experiment Lab**
   - Build interactive 3D surface meshes from segmented labels.
   - Run conceptual hemodynamic calculations and compare scenarios.
   - Save experiments locally to IndexedDB and export structured JSON/PDF reports.
3. **BioLab — Anatomy Lab**
   - Browse **19 curated CC BY 4.0 3D anatomy models** bundled locally (offline-ready, no upload or API key required).
   - Switch view modes, inspect labeled structures where supported, read OpenStax notes, and review complete attribution metadata.
   - Optionally import your own `.glb` models (under 50 MB).
4. **BioLab — Pharmacology Lab**
   - Search and filter **41 PubChem-verified compounds** across 10 therapeutic categories.
   - Inspect 3D computed molecular conformers on demand.
   - Run deterministic **PK** (IV bolus, oral Bateman first-order absorption, repeated exposure) and **PD** (receptor occupancy, Hill curves, competitive antagonism, conceptual TI) simulations.
   - Work through **10 guided experiments** and a **10-question mastery quiz**.
5. **BioLab — Molecular Biology Lab**
   - Validate DNA/RNA sequences, compute complement/reverse complement/GC%/transcription/reverse transcription, and import/export multi-record **FASTA** files.
   - Inspect all **6 reading frames**, amino-acid composition, codon usage, and the 64-codon genetic code table.
   - Simulate **mutations**, run **real primer-matching PCR**, visualize **multi-sample agarose gels**, and compare **synthetic gene expression** with optional normalization.
   - Work through **10 guided experiments** and a **10-question mastery quiz**.
6. **AI Learning Tutor (Optional — NVIDIA NIM BYOK)**
   - Enter your own NVIDIA NIM API key in **AI Settings** to ask contextual questions about any workspace.
   - VASCULAB works fully without an API key.

## Saving & Exporting Work

- Every BioLab simulation run and vascular experiment can be saved locally in IndexedDB and never leaves your device.
- Export results as **JSON** or **CSV** (and **FASTA** for sequences) to submit assignments, back up work, or analyze externally.

## Educational & Safety Notice

VASCULAB is intended exclusively for **education and conceptual visualization**. It is not a medical device, diagnostic platform, prescribing guide, or clinical simulation tool.
