# VASCULAB implementation plan

## Repository and environment findings
- The supplied working directory initially contained only `.env`; it was not a Git repository.
- `.env` contains `NVIDIA_API_KEY` (the value was not displayed). NVIDIA base URL and model use the brief's defaults in the server route.
- GitHub access failed because this environment cannot resolve `github.com`, so the existing remote repository could not be inspected or cloned.
- `.env` and NIfTI/DICOM/mesh files are excluded by `.gitignore`.

## Milestones
1. **Foundation and UI — started.** Next.js App Router project metadata, responsive scientific workspace, privacy and non-clinical disclaimers.
2. **NIfTI import — implemented, needs runtime verification.** Browser-side `.nii`/`.nii.gz` parsing, bounded gzip expansion, common scalar datatypes, scaling, dimensions, spacing, and qform/sform conversion. 4D and unusually large volumes are rejected.
3. **2D visualization and validation — implemented, needs runtime verification.** Axial/coronal/sagittal canvas slices, navigation, window/level, pan/zoom, mask overlay and opacity. Pair checks dimensions, spacing, known spatial units, finite/non-singular affine, origin, orientation and scale; unverifiable geometry is rejected.
4. **3D reconstruction — implemented, needs runtime verification.** VTK.js Marching Cubes runs in a browser worker, with optional conservative smoothing, interactive Three.js viewing, topology checks, mesh area/closed volume and STL export.
5. **Experiment engine — partial.** Deterministic SI Poiseuille calculation is present. Comparison, sensitivity plots, persistence and export remain to implement.
6. **NVIDIA assistant — started.** Server-only validated proxy with timeout, rate-limit messaging and local deterministic mock; provider integration needs runtime verification.
7. **Reports, tests and deployment — partial.** Added deterministic equation and geometry tests. PDF export, IndexedDB, full API tests, production build, and deployment verification remain.

## Next engineering steps
- Install dependencies and fix type/lint/build issues (currently blocked by npm registry DNS failure).
- Run tests for NIfTI geometry and equation conversions after dependencies are available.
- Verify all three slice planes, NIfTI transforms and mesh units on synthetic fixtures and anonymized suitable data.
- Add experiment save/compare/export and a reproducible PDF report.
- Verify secret handling, production build, and deployment after network access is available.
