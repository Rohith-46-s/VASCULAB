# VASCULAB implementation plan

## Repository and environment findings
- Current working directory is the existing VASCULAB project, on `main`, at the imaging/reconstruction commit. `origin` is the requested GitHub repository.
- `.env` contains the NVIDIA key variable (its value was not displayed); `.env` is ignored. `.env.example` uses an empty key placeholder.
- Node is v24.19.0 and npm is v11.17.0. npm is configured for `https://registry.npmjs.org/`, with no npm proxy configured. DNS resolution for the registry fails and HTTPS connectivity is unavailable.
- No npm lockfile exists in the checkout, so no lockfile was removed or regenerated.
- `.env` and NIfTI/DICOM/mesh files are excluded by `.gitignore`.

## Milestones
1. **Foundation and UI — started.** Next.js App Router project metadata, responsive scientific workspace, privacy and non-clinical disclaimers.
2. **NIfTI import — implemented, needs runtime verification.** Browser-side `.nii`/`.nii.gz` parsing, bounded gzip expansion, common scalar datatypes, scaling, dimensions, spacing, and qform/sform conversion. 4D and unusually large volumes are rejected.
3. **2D visualization and validation — implemented, needs runtime verification.** Axial/coronal/sagittal canvas slices, navigation, window/level, pan/zoom, mask overlay and opacity. Pair checks dimensions, spacing, known spatial units, finite/non-singular affine, origin, orientation and scale; unverifiable geometry is rejected.
4. **3D reconstruction — implemented, needs runtime verification.** VTK.js Marching Cubes runs in a browser worker, with optional conservative smoothing, interactive Three.js viewing, topology checks, mesh area/closed volume and STL export.
5. **Experiment engine — implemented, unverified.** SI conversion from mm inputs, numerical validation, baseline/modified scenarios, safe percentage changes, one-variable sensitivity graph, and selected mesh summary.
6. **NVIDIA assistant — implemented, unverified.** Server-only schema-validated proxy, grounded experiment result objects, timeout/rate-limit handling, and local result-aware fallback. NVIDIA success/failure has not been tested against the provider.
7. **Persistence and reports — implemented, unverified.** IndexedDB save/rename/duplicate/reopen/compare/delete/delete-all; JSON/CSV/jsPDF exports. Tests added, but not executed because dependencies are not installed.
8. **Runtime verification — not completed.** See `docs/MANUAL_TESTING.md`; no paired anonymized scan has been run through this app in this environment.
9. **Anatomy and segmentation analysis — implemented, needs browser verification.** Neutral label IDs, per-label voxel/physical volume totals, optional worker-based 6-connected component analysis, colored visibility controls, guided explanations, and extended mesh topology/measurement outputs.
10. **Portable project snapshots — implemented, needs browser verification.** Strict version 1 JSON includes file references, segmentation stats, mesh/measurement metadata, and experiment history. Local IndexedDB snapshots can be opened, exported, imported and deleted. CT/mask bytes are intentionally not bundled; reopening requires selecting the referenced files again.

## Next engineering steps
- Retry `npm install` when `registry.npmjs.org` resolves; this checkout has no npm lockfile.
- Run lint, TypeScript, tests and production build, then fix any reported issues.
- Execute `docs/MANUAL_TESTING.md` and record actual browser, worker, WebGL, and console results.
- Verify VTK.js mesh output, STL export and IndexedDB behavior in supported browsers.
- Verify secret handling, provider responses, and deployment after network access is available.
- Consider optional centerline analysis only after a reliable geometry-derived method and tests are available; no centerline is currently generated.
- Evaluate a small legal sample workflow manually. AortaSeg-60 is CC0 per its Zenodo record but its posted archives are multi-gigabyte, so no archive is fetched or stored in this repository.
