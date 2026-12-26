# VASCULAB Built-in 3D Anatomy Assets

VASCULAB bundles **19 curated, self-contained GLB v2 anatomical models** (**23.73 MB total**) under `public/anatomy/`. Every model is **CC BY 4.0**, works **100% offline** with zero third-party network requests or external WASM decoders, and is indexed by the single source of truth at `public/anatomy/manifest.json`.

> **Scientific disclaimer:** All bundled models are educational and research reference geometries. None are intended for clinical diagnosis, treatment planning, or surgical navigation, and VASCULAB has not independently clinically validated their anatomical accuracy.

## Complete Asset Inventory

| ID | Model | System | Source File Size | Bundled Size | Selectable Parts | Triangles | License |
|---|---|---|---|---|---|---|---|
| `heart-hra` | Anatomical Heart (Multi-Part Assembly) | cardiovascular | 3976 KB | 3976 KB | 14 | 164,119 | CC BY 4.0 |
| `heart-ct` | Heart & Pulmonary Root (CT Segmentation) | cardiovascular | 1498 KB | 1498 KB | 3 | 85,042 | CC BY 4.0 |
| `aorta-and-great-vessels` | Aorta & Major Great Vessels (Assembly) | cardiovascular | 1669 KB | 1669 KB | 14 | 94,236 | CC BY 4.0 |
| `aorta` | Aorta (Isolated Main Artery) | cardiovascular | 1669 KB | 627 KB | 1 | 35,600 | CC BY 4.0 |
| `major-arterial-branches` | Major Arterial Branches | cardiovascular | 1669 KB | 1073 KB | 8 | 60,580 | CC BY 4.0 |
| `major-venous-structures` | Major Venous Structures | cardiovascular | 1669 KB | 598 KB | 6 | 33,656 | CC BY 4.0 |
| `brain` | Brain | nervous | 1486 KB | 1486 KB | 1 | 84,476 | CC BY 4.0 |
| `spinal-cord` | Spinal Cord (30 Segments) | nervous | 479 KB | 479 KB | 30 | 16,358 | CC BY 4.0 |
| `lungs` | Lungs & Trachea (Lobed Assembly) | respiratory | 1594 KB | 1594 KB | 6 | 90,350 | CC BY 4.0 |
| `trachea` | Trachea, Cartilage & Carina | respiratory | 1157 KB | 1157 KB | 3 | 44,042 | CC BY 4.0 |
| `right-kidney` | Right Kidney | urinary | 1511 KB | 1511 KB | 24 | 84,088 | CC BY 4.0 |
| `left-kidney` | Left Kidney | urinary | 1501 KB | 1501 KB | 22 | 83,692 | CC BY 4.0 |
| `urinary-bladder` | Urinary Bladder | urinary | 194 KB | 194 KB | 6 | 10,073 | CC BY 4.0 |
| `liver` | Liver (26 Segments & Impressions) | digestive | 1110 KB | 1110 KB | 26 | 60,369 | CC BY 4.0 |
| `stomach` | Stomach | digestive | 1588 KB | 139 KB | 1 | 7,836 | CC BY 4.0 |
| `pancreas` | Pancreas | digestive | 2061 KB | 2061 KB | 5 | 38,930 | CC BY 4.0 |
| `digestive-tract` | Digestive Tract (Assembly) | digestive | 1588 KB | 1588 KB | 6 | 89,992 | CC BY 4.0 |
| `skull` | Skull | skeletal | 8549 KB | 435 KB | 1 | 18,540 | CC BY 4.0 |
| `vertebral-column` | Vertebral Column & Sacrum | skeletal | 1603 KB | 1603 KB | 27 | 89,964 | CC BY 4.0 |

Full source URLs, creator ORCIDs, UBERON ontology IDs, coordinate systems, units, SHA-256 checksums, and component lists are stored in `public/anatomy/manifest.json` and credited in `public/anatomy/ATTRIBUTION.md`.

## Conversion & Optimisation Details

All assets were fetched and processed reproducibly via `scripts/build-anatomy-assets.mjs`:

1. **Uncompressed standard GLB v2 only:** Zero `extensionsUsed` (no Draco or Meshopt WASM decoder needed at runtime), guaranteeing offline rendering in all browsers.
2. **Lossless node extraction & tight buffer slicing:** Multi-part GLBs sharing large `bufferView` arrays were sliced per accessor (`componentSize × typeComponents × count`) to eliminate unused binary bytes without dropping any vertex, normal, or material:
   - `skull.glb`: `8,549 KB` full body → `435 KB` (**−94.9%**)
   - `stomach.glb`: `1,588 KB` assembly → `139 KB` (**−91.2%**)
   - `aorta.glb`: `1,669 KB` assembly → `627 KB` (**−62.4%**)
   - `major-venous-structures.glb`: `1,669 KB` assembly → `598 KB` (**−64.2%**)
   - `major-arterial-branches.glb`: `1,669 KB` assembly → `1,073 KB` (**−35.7%**)
3. **Integrity checks verified for every GLB:** valid `glTF` v2 magic/chunk headers, finite bounding box coordinates, vertex normals present (`hasNormals: true`), zero external buffer/image URIs, and SHA-256 checksums verified by `lib/anatomy-manifest.test.ts`.

## Excluded Assets & Known Limitations

- **HRA `blood-vasculature-male/v1.3` (`17.21 MB`), `brain-male/v1.4` (`11.43 MB`), `lung-male/v1.4` (`10.44 MB`), `intervertebral-disk-male/v1.0` (`18.66 MB`):** Excluded to keep the bundled offline repository lean. Lighter CC BY 4.0 equivalents from `codepawl/ct-anatomy-glb` (`s1045`, `1.48–1.67 MB` each) are bundled instead.
- **Z-Anatomy & BodyParts3D (CC BY-SA 4.0 / CC BY-SA 2.1 JP):** Evaluated during research but **excluded** from this initial bundle in favor of **CC BY 4.0** assets from NIH/HuBMAP HRA and TotalSegmentator/CodePawl, avoiding share-alike licensing obligations on derivative asset packages and providing ready-to-use GLB v2 geometry without Blender conversion.
- **Aortic sub-segments (ascending aorta, aortic arch, descending thoracic aorta, abdominal aorta):** Neither HRA nor TotalSegmentator v2.0.1 segments these regions as separate named meshes. The continuous segmented `aorta` mesh is provided as-is; VASCULAB intentionally does not artificially slice or fabricate unverified anatomical sub-segments.
- **Individual cranial bones, coronary arteries, bronchial tree, and valves inside the CT aorta:** Not separately segmented in the source datasets.
