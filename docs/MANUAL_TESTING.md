# VASCULAB manual runtime verification

## Legal test data

Use one paired CT and mask case from [AortaSeg-60 on Zenodo](https://zenodo.org/records/18147026). The record identifies CC0 licensing and describes 60 CT/CTA scans with corresponding TotalSegmentator-AI masks. Its six posted archives are each about 2.5–2.8 GB; do not download the whole dataset for a demo. If you choose to download, review the current record/readme, license, and archive contents first, then select one CT and its matching automated mask. Automated annotations are not ground truth. Do not add extracted data to this repository. The repository does not contain a bundled real scan.

## Setup

1. Install the project dependencies with `npm ci` using the committed lockfile.
2. Start the app with `npm run dev` and open `http://localhost:3000`.
3. Keep the test files in a private local folder outside the repository. Do not send scan files to the assistant.
4. Choose the image and matching mask from the same case. Avoid adding patient metadata to prompts.

## Imaging checks

1. Import the CT `.nii.gz`. Confirm dimensions, spacing, units, and transform are shown.
2. Move each axial, coronal, and sagittal slider. Verify the slice index and image update.
3. Change window width/level; drag to pan; use the wheel to zoom.
4. Import the matching mask. Confirm the geometry panel reports a verified pair and the overlay follows the selected label and opacity.
5. Import an intentionally mismatched mask copy. Confirm it is rejected with a specific dimensions, spacing, units, label, or affine message and is not drawn over the CT.
6. Reconstruct one label. Confirm a real surface appears, rotate and zoom it, review the mesh topology and physical area/volume, then export STL and open that file in an independent mesh viewer.
7. Click a voxel in a 2D slice and verify all slice indices and crosshairs identify the same voxel. Click a visible point on the 3D surface and verify the 2D views navigate to the affine-transformed nearest voxel. Repeat with anisotropic spacing and a rotated/reflected affine fixture.
8. Repeat with smoothing disabled and enabled. Confirm smoothing is disclosed and measurements change only when the computed mesh changes.

## Experiment and report checks

1. Open Experiment Lab and verify baseline and modified values are explicitly labeled as user-selected hypothetical inputs.
2. Run the experiment; compare resistance and flow, then change one parameter and run again.
3. Confirm the sensitivity graph updates from calculated values and the radius sweep reflects the fourth-power dependence.
4. If a mesh is present, review its measured area, volume (only when closed), and bounding dimensions. Use the longest bounding span only through the labeled approximation control; do not treat it as a centerline length or vessel diameter.
5. Save, refresh, rename, duplicate, reopen, compare two saved experiments, delete one, and exercise the delete-all control.
6. Export JSON, CSV, and PDF. Confirm the report values match the saved record, the PDF contains a chart and assumptions, and the educational/research-only disclaimer is visible.
7. Ask the assistant to explain the comparison. Check that its explanation uses the displayed result values and does not introduce new measurements or clinical claims.

## Anatomy, segmentation, and project checks

1. Select a segmentation label and reconstruct it. Confirm the app uses `Label n` unless the imported data provides a verified anatomical mapping.
2. Change orientation presets, rotate, pan, zoom, reset the view, toggle model visibility, and adjust opacity. Check that the adjacent CT slices remain available for comparison.
3. Run label analysis in the worker. Compare voxel counts and physical volumes with a small hand-calculated fixture. Check 6-neighbor component counts on a fixture with known separated regions. Confirm the imported mask file is unchanged.
4. Review mesh vertex/face counts, connected components, bounds, watertightness, orientation, and whether enclosed volume is withheld for an invalid topology. These checks are mathematical properties, not clinical quality assessments.
5. Create and export a project JSON, import it, open it from local storage, and confirm measurements/experiment history restore. Confirm CT and mask files are references and must be selected again; no volume data is bundled.
6. Exercise delete-one and delete-all local project/experiment actions. Confirm only browser-local records are removed.

## Centerline status

VASCULAB does not currently create centerlines. A reliable VMTK-style approach requires a prepared surface and explicit source/target endpoints, then computes paths constrained to a Voronoi diagram; that is materially different from connecting voxel or bounding-box centers. No centerline or radius estimate should be shown until a geometry-based implementation, endpoint workflow, and controlled synthetic validation are available.

## Record results

Record browser and OS versions, the dataset record and case label (do not include patient details), dimensions and geometry validation status, mesh triangle/topology status, measured values, export file checks, and any console errors. Runtime verification must be marked incomplete until these steps are actually run with the paired data.

## Release checklist (current)

- [x] Official npm lockfile created; clean `npm ci` completed when registry access was available.
- [x] ESLint passed with no warnings or errors (the Next.js wrapper reports that `next lint` is deprecated for a future major version).
- [x] TypeScript check passed.
- [x] Vitest passed: 9 files, 49 tests.
- [x] Production build passed.
- [ ] Production dependency audit: unresolved 9 advisories (4 moderate, 4 high, 1 critical); available npm fix path includes breaking major upgrades and needs a separately tested dependency migration.
- [ ] Browser end-to-end walkthrough: blocked because the available browser session timed out connecting to the local development server.
- [ ] Real paired NIfTI volume/mask workflow: not run; no real pair was available in the repository.
- [ ] WebGL, worker, memory, and export-download runtime checks: not verified in a browser.
