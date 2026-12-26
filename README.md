# VASCULAB

VASCULAB is an educational and research prototype for exploring biomedical imaging metadata and simplified hemodynamics. It is not a clinical diagnostic system and does not provide treatment recommendations or patient-specific CFD.

## Local development

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Keep your local `.env` file in the project root. The server route reads `NVIDIA_API_KEY`; `NVIDIA_BASE_URL` and `NVIDIA_MODEL` have the values specified in `.env.example` as defaults.
4. Run `npm run dev` and open `http://localhost:3000`.
5. Run `npm run lint`, `npm run typecheck`, and `npm test` before `npm run build`.

If no NVIDIA key is configured, the research assistant uses a deterministic local educational response. Do not put the NVIDIA key in a `NEXT_PUBLIC_` variable or browser code.

## Current MVP scope

- Browser-side NIfTI `.nii` and `.nii.gz` parsing, with bounded streaming gzip decompression and a 3D volume memory limit.
- Axial, coronal, and sagittal slice views with navigation, window/level, pan/zoom, and adjustable segmentation overlay.
- Mask validation for dimensions, spacing, coded qform/sform transforms, physical origin, orientation, and known spatial units. The app rejects overlay when alignment cannot be established.
- Browser-worker Marching Cubes reconstruction using VTK.js, optional conservative smoothing, interactive rotation/zoom, topology checks, mesh area/volume, and STL export.
- Anatomy explorer controls for model visibility/opacity, orientation presets, reset, selected-label color, and measured mesh vertices/faces, components, bounds, orientation, and watertight status.
- Optional worker-based label statistics: voxel counts, physical volume, and 6-connected component sizes. Analysis never edits the input mask; topology statistics are not medical quality scores.
- Guided anatomy cards and an assistant prompt grounded in the selected label ID and available project measurements. Unmapped labels stay neutral (`Label n`); no anatomy is inferred from color or geometry.
- Deterministic SI Poiseuille experiment workspace with baseline/modified scenarios, controlled sensitivity graph, comparison, and input validation.
- Browser IndexedDB experiment save, rename, duplicate, reopen, compare, delete, and delete-all controls.
- JSON, CSV, and PDF exports with stored calculation values, assumptions, mesh summary when attached, chart, and visible disclaimer.
- Secure server-side NVIDIA NIM assistant endpoint with a local fallback.
- Version 1 `.vasculab.json` project snapshots with image/mask file references, segmentation and mesh measurement metadata, report metadata, and experiment history. Imports are schema-validated and capped at 25 MB. Projects are saved in IndexedDB; image volumes are not embedded and must be selected again when opening on another browser/device.

Projects and experiments are stored locally; CT volumes are not copied into experiment records. Browser rendering and reconstruction still need verification on representative anonymized NIfTI files.

NIfTI masks do not carry a standard expected-label inventory, so VASCULAB reports labels observed in voxel data and cannot declare unobserved label IDs empty without an explicit external mapping.

## Experiment model

The calculator uses `R = 8 μ L / (π r⁴)` and `Q = ΔP / R`. Radius and length are entered in millimeters and converted to SI; viscosity is entered in Pa·s and pressure difference in Pa. The model assumes steady laminar flow in a rigid cylinder. It is not CFD and does not predict patient physiology. Mesh area, closed volume, and bounding spans are geometric descriptors. The user must explicitly select any approximation for experiment length; radius remains user specified.

See [docs/MANUAL_TESTING.md](docs/MANUAL_TESTING.md) for paired NIfTI, experiment, storage, and report checks. Runtime verification with a real scan has not yet been performed in this environment.

## Demo data and project files

The manual guide references [AortaSeg-60](https://zenodo.org/records/18147026), whose Zenodo record states CC0 and describes 60 CT/CTA scans with corresponding automated segmentations. The available archives are multi-gigabyte, so VASCULAB does not download or bundle them. Choose a single matching case locally, verify the record/readme and keep the data outside Git. Segmentation IDs remain unnamed unless a supplied mapping supports a label.

Use **Projects → Export and save project** to create a versioned JSON snapshot. It includes references and metadata, not CT or mask arrays. On another browser, import the JSON and select its referenced `.nii` files again. Imported experiment history is restored to the browser's local experiment library.

## Privacy

Image files are parsed in the browser and are not uploaded to the assistant endpoint. The assistant receives a question and compact metadata/flow summary. Avoid sending identifiable patient information in prompts. VASCULAB is not for clinical use.
