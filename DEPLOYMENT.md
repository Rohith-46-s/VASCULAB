# Deployment

## Vercel Hobby

1. Push the project to a Git repository and import it into Vercel.
2. Set `NVIDIA_API_KEY` in the Vercel project's server environment variables. Optionally set `NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1` and `NVIDIA_MODEL` to `nvidia/nemotron-3.5-bolt-e4b` or `thinkingmachines/inkling-2-mini`. The tutor also allows a per-request choice between these two IDs.
3. Deploy with the default Next.js build settings.

Never add the key to client-visible `NEXT_PUBLIC_*` settings. Hosted NVIDIA inference may be rate-limited and is not guaranteed to be continuously available. The local educational fallback remains available when no key is configured or the provider is unavailable.

For HTTP 401, verify the active server-side key and restart the process after updating `.env` or deployment settings. HTTP 403 means the credential is not allowed to use that model; HTTP 402 indicates credits/account entitlement, 429 indicates rate limiting, and 400/422 indicates an invalid request. Error responses never include the key. Both model quality and access require an authenticated live check; mocked route tests do not establish provider availability.

## Data and hosting limits

BioLab's compound viewer makes bounded server-side requests to PubChem PUG REST for 3D SDF data for five allowlisted compounds; a computed conformer may be unavailable. No external anatomy model is bundled. User-provided GLB files are loaded locally after the user records source/license information. Lab runs stay in browser IndexedDB. Sequence data is not sent to the tutor unless the user explicitly opts in to include a short DNA sequence; CT and segmentation files are never sent. See [BIOLAB.md](BIOLAB.md) for scientific assumptions and provenance.

The app does not require a hosted database or GPU server. Projects and experiments are stored in browser IndexedDB. Version 1 `.vasculab.json` files include file references, dimensions, segmentation and mesh measurements, report metadata, and experiment history; they do not embed image arrays. Re-import the referenced CT/mask files when opening a snapshot on a different browser/device. Project JSON imports are schema-validated and limited to 25 MB. Use **Projects → Delete all local projects and experiments** to clear local records. CT and segmentation volumes remain in browser memory and are not sent to NVIDIA. Reports export as JSON, CSV, or PDF in the browser. Input files are limited to 512 MB, gzip-expanded data to 256 MB, and volumes to 50 million voxels. Processing and rendering depend on browser memory and WebGL support. Do not upload identifiable data to hosted services. Vercel Hobby and NVIDIA service quotas can change; check current provider terms before relying on hosted use.

Multi-label surfaces are independent: selecting or hiding one structure does not delete another reconstructed label. Names are user entered and should contain no patient identifiers. Tutor requests contain a student question plus compact measurements and metadata only. Dataset descriptions are opt-in. Do not enter identifiers in questions or label names; the client never sends CT or mask arrays.

Segmentation label analysis runs in a browser worker and reports voxel counts, spacing-derived physical volumes, and 6-connected component sizes. It does not alter the source mask or rate clinical segmentation quality. Mesh measures are calculated from the extracted physical-coordinate surface. Enclosed volume is withheld if the surface is open, non-manifold, or inconsistently oriented.

The 2D/3D coordinate link uses the coded NIfTI affine to map world points back to voxel indices, then moves the three native-axis slices and crosshairs. It requires a valid, geometry-matched volume/mask pair. Verify this interaction in a browser before relying on it; no patient-navigation use is intended. Large label analysis and mesh extraction are worker tasks and may still require substantial browser memory.

No centerline is generated. Centerline work is deferred until endpoint selection, a suitable surface/Voronoi method, and synthetic geometry validation can be provided without a misleading approximation.

## Manual validation

See [MANUAL_TESTING.md](docs/MANUAL_TESTING.md) for local test data guidance, imaging checks, experiment persistence checks, and report checks. Do not treat a manual verification step as complete until it has actually been performed.

## Release verification status

The lockfile-based install and automated lint, typecheck, tests (68), and production build passed on Node v24.19.0/npm v11.17.0. Browser end-to-end verification remains incomplete because the available browser session could not connect to the local server. The developer reported manual testing with the real CTA11 paired volume and mask in an earlier run, but this milestone did not independently repeat that workflow. Repeat the manual checklist in an environment with browser access and the legally usable paired scan before treating this milestone as runtime-verified.
