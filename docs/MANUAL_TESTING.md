# VASCULAB manual runtime verification

## Legal test data

Use one paired CT and mask case from [AortaSeg-60 on Zenodo](https://zenodo.org/records/18147026). The dataset record identifies a CC0 license and distributes NIfTI CT volumes with corresponding automated aortic masks. The annotations are automated and are not ground truth; use them only to test loading, alignment, reconstruction, and export. Review the record's current license and data description before downloading. Do not add extracted data to this repository.

## Setup

1. Install the project dependencies with `npm install`.
2. Start the app with `npm run dev` and open `http://localhost:3000`.
3. Keep the test files in a private local folder outside the repository. Do not send scan files to the assistant.
4. Choose the image and matching mask from the same case. Avoid adding patient metadata to prompts.

## Imaging checks

1. Import the CT `.nii.gz`. Confirm dimensions, spacing, units, and transform are shown.
2. Move each axial, coronal, and sagittal slider. Verify the slice index and image update.
3. Change window width/level; drag to pan; use the wheel to zoom.
4. Import the matching mask. Confirm the geometry panel reports a verified pair and the overlay follows the selected label and opacity.
5. Import an intentionally mismatched mask copy. Confirm it is rejected with a specific dimensions, spacing, units, or affine message and is not drawn over the CT.
6. Reconstruct one label. Confirm a real surface appears, rotate and zoom it, review the mesh topology and physical area/volume, then export STL and open that file in an independent mesh viewer.
7. Repeat with smoothing disabled and enabled. Confirm smoothing is disclosed and measurements change only when the computed mesh changes.

## Experiment and report checks

1. Open Experiment Lab and verify baseline and modified values are explicitly labeled as user-selected hypothetical inputs.
2. Run the experiment; compare resistance and flow, then change one parameter and run again.
3. Confirm the sensitivity graph updates from calculated values and the radius sweep reflects the fourth-power dependence.
4. If a mesh is present, review its measured area, volume (only when closed), and bounding dimensions. Use the longest bounding span only through the labeled approximation control; do not treat it as a centerline length or vessel diameter.
5. Save, refresh, rename, duplicate, reopen, compare two saved experiments, delete one, and exercise the delete-all control.
6. Export JSON, CSV, and PDF. Confirm the report values match the saved record, the PDF contains a chart and assumptions, and the educational/research-only disclaimer is visible.
7. Ask the assistant to explain the comparison. Check that its explanation uses the displayed result values and does not introduce new measurements or clinical claims.

## Record results

Record browser and OS versions, the dataset record and case label (do not include patient details), dimensions and geometry validation status, mesh triangle/topology status, measured values, export file checks, and any console errors. Runtime verification must be marked incomplete until these steps are actually run with the paired data.
