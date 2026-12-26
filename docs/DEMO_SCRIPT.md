# VASCULAB demo script (about 3 minutes)

## Before the demo

- Install dependencies with `npm ci` and run the app locally. The current automated checks pass; browser end-to-end QA remains pending.
- If using real imaging, obtain one anonymized CT and its matching mask through a permitted local source. Keep both outside the repository. AortaSeg-60 is CC0 on its [Zenodo record](https://zenodo.org/records/18147026), but the posted archives are multi-gigabyte; choose one case only after checking the included README and pairing information.
- If no real pair is available, say so. Use software fixtures only for code tests; do not describe them as medical scans.

## Talk track

1. “VASCULAB is an educational research prototype. It parses a NIfTI volume in this browser and refuses an overlay when dimensions, units, spacing, or affine geometry cannot be verified.” Import the selected CT and matching segmentation. Point out the displayed native-axis dimensions, spacing, and transform source.
2. Navigate axial, coronal, and sagittal views. Click a slice location or the 3D surface: all three slice indices and crosshairs follow the same voxel position through the image affine. Explain that the views use native file axes rather than a patient-direction reorientation.
3. Show the mask labels. This build has no anatomical mapping import, so keep the names neutral as `Label n`. Run label statistics and explain that voxel counts, spacing-derived volume, and 6-connected components are mathematical summaries, not medical quality scores.
4. Reconstruct a label and inspect its orientation presets, opacity, bounds, area, mesh component count, orientation, and watertight status. Explain that mesh measurements describe the generated surface; they do not infer a vessel diameter.
5. In Experiment Lab, compare the displayed baseline and modified rigid-cylinder inputs. State which values are user specified and show the deterministic resistance and flow outputs. The Poiseuille model is not CFD and does not model a patient’s physiology.
6. Save a project snapshot and export JSON, CSV, and PDF. Explain that the project JSON preserves metadata and experiment history, while image files remain separate and must be selected again on another browser/device.

## Closing limitations

VASCULAB does not diagnose, assess disease severity, or recommend treatment. It does not provide clinical validation. An assistant explanation uses only supplied summaries and can be unavailable; measurements and experiment calculations come from the local deterministic code. Crosshair synchronization is a coordinate link, not anatomical registration or a clinical navigation system.
