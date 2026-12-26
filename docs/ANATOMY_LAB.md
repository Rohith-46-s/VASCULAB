# VASCULAB Anatomy Lab Guide

The **Anatomy Lab** is a browser-first, offline-capable 3D biomedical education workspace inside VASCULAB BioLab. It requires **no NVIDIA API key**, **no internet connection** for built-in models, and **no manual model uploads**.

## Three Workspace Sections

1. **Built-in Anatomy Library (Primary):**
   - Browse **19 curated CC BY 4.0 GLB models** across Cardiovascular (6), Nervous (2), Respiratory (2), Urinary (3), Digestive (4), and Skeletal (2) systems.
   - Search by anatomical name, body system, source name, UBERON ontology ID, or internal selectable structure name (e.g., `mitral_valve`, `brachiocephalic_trunk`).
   - Only the **currently selected model** loads into browser memory via lazy local fetch (`/anatomy/<system>/<id>.glb`). Switching models disposes cloned Three.js geometries/materials and clears the `useGLTF` cache.
   - Interactive controls: orbit/pan/zoom, dynamic bounds-based **Reset camera**, **Solid / X-Ray / Wireframe** view modes, per-structure visibility checkboxes, **Isolate**, optional highlight color, opacity slider, and **Source & license** provenance panel.

2. **My Anatomy Models & Optional GLB Import:**
   - Upload your own self-contained `.glb` files (under 50 MB) after entering source citation and license terms.
   - Persist, rename, add notes, reopen, download, and delete personal assets in browser-local IndexedDB.
   - Bundled library assets are strictly separated from personal user records and never overwrite user storage.

3. **Create a 3D Model (Optional NVIDIA NIM):**
   - Preserves VASCULAB's NVIDIA NIM-only integration and honest availability policy.
   - As of `2026-12-26`, **no free NVIDIA-hosted 3D generation endpoint is available** (`microsoft/trellis` lists *Free Endpoint: Not available*). Text-to-3D is honestly disabled without fake progress or placeholder meshes.
   - Optional self-hosted `microsoft/trellis.2` image-to-3D works only if you deploy and configure your own GPU NIM endpoint URL in **AI Settings**.

## Architecture & Offline Behaviour

- **Single source of truth:** `public/anatomy/manifest.json`
- **Typed loader & Zod validation:** `lib/anatomy-manifest.ts`
- **Integrity tests:** `lib/anatomy-manifest.test.ts` (verifies existence, GLB v2 header, exact file size, SHA-256 hash, zero external URIs, zero required extensions, CC BY 4.0 attribution, no duplicate IDs/paths, and search/filtering).
- **Reproducible asset builder:** `scripts/build-anatomy-assets.mjs`

All built-in assets are served locally from `public/anatomy/`. Nothing is fetched from third-party CDNs at runtime. Patient imaging (NIfTI/CT/MRI/masks) and personal GLB files remain strictly in the browser and are never uploaded to external services.

## Adding a New Built-in Model

1. Verify the model permits **redistribution and modification** under an open license (e.g., CC BY 4.0 or CC0) and record creator, source URL, license URL, and exact attribution text.
2. Convert to a **self-contained GLB v2** with zero external URIs and zero required compression extensions (unless you also ship an offline WASM decoder). Keep individual models compact (ideally under 4 MB).
3. Place the GLB under `public/anatomy/<body-system>/<id>.glb`.
4. Add its complete metadata record (including exact `optimizedFileSize`, `originalFileSize`, `sha256`, `availableComponents`, `ontologyId`, `limitations`) to `public/anatomy/manifest.json`, and increment `totalModels` and `totalOptimizedBytes`.
5. Update `public/anatomy/ATTRIBUTION.md` and `docs/ANATOMY_ASSETS.md`.
6. Run `npm test` — `lib/anatomy-manifest.test.ts` will fail automatically if any file is missing, corrupted, duplicated, mis-sized, or missing attribution/license metadata.

## Scientific Limitations

VASCULAB is an educational and research prototype, **not a diagnostic medical device**. Bundled 3D models represent reference adult anatomy (HRA Visible Human male) or smoothed de-identified CT segmentations (TotalSegmentator `s1045`). They are not patient-specific, not independently clinically validated, and must not be used for diagnosis, dosing, or surgical planning.
