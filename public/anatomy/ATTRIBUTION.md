# Bundled 3D Anatomy Asset Attribution

All 19 built-in 3D anatomical models distributed under `public/anatomy/` are **third-party educational assets licensed under Creative Commons Attribution 4.0 International (CC BY 4.0)**. They are **not** clinical diagnostic references and have not been independently clinically validated by VASCULAB.

License text: <https://creativecommons.org/licenses/by/4.0/>

---

## Primary Upstream Sources

### 1. Human Reference Atlas (HRA) 3D Reference Object Library (8 models)

- **Publisher:** HuBMAP Consortium / National Institutes of Health (Grant OT2OD026671)
- **Derived from:** National Library of Medicine (NLM) Visible Human Project
- **Portal:** <https://humanatlas.io/3d-reference-library>
- **License:** Creative Commons Attribution 4.0 International (CC BY 4.0)
- **Required Attribution:**
  > Human Reference Atlas (HRA) 3D Reference Object Library, HuBMAP Consortium / National Institutes of Health (Grant OT2OD026671), derived from the NLM Visible Human Project. Licensed under CC BY 4.0.
- **Included models:**
  - `cardiovascular/heart-hra.glb` — `heart-male/v1.3` — Creator: Kristen Browne (ORCID `0000-0003-4066-7531`)
  - `nervous/spinal-cord.glb` — `spinal-cord-male/v1.1` — Creators: Kristen Browne, Heidi Schlehlein
  - `respiratory/trachea.glb` — `trachea-male/v1.1` — Creators: Kristen Browne, Heidi Schlehlein
  - `urinary/right-kidney.glb` — `kidney-male-right/v1.3` — Creators: Kristen Browne, Heidi Schlehlein
  - `urinary/left-kidney.glb` — `kidney-male-left/v1.3` — Creators: Kristen Browne, Heidi Schlehlein
  - `urinary/urinary-bladder.glb` — `urinary-bladder-male/v1.2` — Creators: Kristen Browne, Heidi Schlehlein
  - `digestive/liver.glb` — `liver-male/v1.2` — Creators: Kristen Browne, Heidi Schlehlein
  - `digestive/pancreas.glb` — `pancreas-male/v1.3` — Creators: Kristen Browne, Heidi Schlehlein

All eight HRA GLB files are bundled without geometry modification.

---

### 2. TotalSegmentator v2.0.1 / CodePawl CT Anatomy GLB (11 models)

- **Original Segmentation Dataset:** TotalSegmentator dataset v2.0.1, Jakob Wasserthal et al., Department of Research and Analysis, University Hospital Basel (<https://doi.org/10.5281/zenodo.10047292>)
  - Citation: Wasserthal J. et al., *"TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images"*, Radiology: Artificial Intelligence, 2023, `doi:10.1148/ryai.230024`.
- **3D Mesh Reconstruction & GLB Packaging:** CodePawl (`codepawl/ct-anatomy-glb`, <https://huggingface.co/datasets/codepawl/ct-anatomy-glb>)
- **Source Scan Used:** `s1045` (de-identified adult male CT segmentation, 62 years) — uncompressed `engine/` GLB files (no external decoder required)
- **License:** Creative Commons Attribution 4.0 International (CC BY 4.0)
- **Required Attribution:**
  > TotalSegmentator dataset v2.0.1, Jakob Wasserthal et al., Department of Research and Analysis, University Hospital Basel (doi:10.5281/zenodo.10047292). 3D GLB mesh reconstruction and packaging by CodePawl (codepawl/ct-anatomy-glb). Licensed under CC BY 4.0.
- **Included models (bundled unchanged):**
  - `cardiovascular/heart-ct.glb` (`engine/s1045_heart.glb`)
  - `cardiovascular/aorta-and-great-vessels.glb` (`engine/s1045_aorta_and_veins.glb`)
  - `nervous/brain.glb` (`engine/s1045_brain.glb`)
  - `respiratory/lungs.glb` (`engine/s1045_lungs.glb`)
  - `digestive/digestive-tract.glb` (`engine/s1045_digestive_tract.glb`)
  - `skeletal/vertebral-column.glb` (`engine/s1045_spine.glb`)
- **Included models (lossless node extraction + tight GLB buffer slicing via `scripts/build-anatomy-assets.mjs`):**
  - `cardiovascular/aorta.glb` — isolated node `aorta` from `engine/s1045_aorta_and_veins.glb`
  - `cardiovascular/major-arterial-branches.glb` — 8 arterial nodes from `engine/s1045_aorta_and_veins.glb`
  - `cardiovascular/major-venous-structures.glb` — 6 venous nodes from `engine/s1045_aorta_and_veins.glb`
  - `digestive/stomach.glb` — isolated node `stomach` from `engine/s1045_digestive_tract.glb`
  - `skeletal/skull.glb` — isolated node `skull` from `engine/s1045.glb`

---

## Notice of Redistribution & Modification

All 19 assets allow redistribution, modification, and commercial use under **CC BY 4.0**, with zero share-alike (SA) restriction, provided the attributions above and links to CC BY 4.0 are preserved.
