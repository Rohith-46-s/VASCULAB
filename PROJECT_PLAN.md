# VASCULAB implementation plan

## Repository and environment findings
- The supplied working directory initially contained only `.env`; it was not a Git repository.
- `.env` contains `NVIDIA_API_KEY` (the value was not displayed). NVIDIA base URL and model use the brief's defaults in the server route.
- GitHub access failed because this environment cannot resolve `github.com`, so the existing remote repository could not be inspected or cloned.
- `.env` and NIfTI/DICOM/mesh files are excluded by `.gitignore`.

## Milestones
1. **Foundation and UI — started.** Next.js App Router project metadata, responsive scientific workspace, privacy and non-clinical disclaimers.
2. **NIfTI import — partial.** Browser-side `.nii`/`.nii.gz` parsing, size limit, header dimensions and voxel spacing. Additional datatype and affine validation coverage is needed.
3. **2D visualization and validation — partial.** Pair validation currently checks dimensions and voxel spacing; slice navigation and actual 2D rendering, origin and orientation comparison remain to implement.
4. **3D reconstruction — pending.** Marching Cubes, spacing-aware mesh, validation, measures, controls and export remain to implement.
5. **Experiment engine — partial.** Deterministic SI Poiseuille calculation is present. Comparison, sensitivity plots, persistence and export remain to implement.
6. **NVIDIA assistant — started.** Server-only validated proxy with timeout, rate-limit messaging and local deterministic mock; provider integration needs runtime verification.
7. **Reports, tests and deployment — pending.** Documentation is present; automated tests, PDF export, IndexedDB, production build, and deployment verification remain.

## Next engineering steps
- Install dependencies and fix type/lint/build issues.
- Add tests for NIfTI geometry and equation conversions.
- Implement 2D slice rendering and complete affine/orientation checks.
- Implement mask-to-mesh processing in a worker and calculate physical geometry.
- Add experiment save/compare/export and a reproducible PDF report.
- Verify secret handling, production build, and deployment after network access is available.
