# VASCULAB

VASCULAB is an educational and research prototype for exploring biomedical imaging metadata and simplified hemodynamics. It is not a clinical diagnostic system and does not provide treatment recommendations or patient-specific CFD.

## Local development

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Keep your local `.env` file in the project root. The server route reads `NVIDIA_API_KEY`; `NVIDIA_BASE_URL` and `NVIDIA_MODEL` have the values specified in `.env.example` as defaults.
4. Run `npm run dev` and open `http://localhost:3000`.

If no NVIDIA key is configured, the research assistant uses a deterministic local educational response. Do not put the NVIDIA key in a `NEXT_PUBLIC_` variable or browser code.

## Current MVP scope

- Browser-side NIfTI `.nii` and `.nii.gz` import and basic header display.
- Mask dimension and spacing checks (full affine/orientation validation is not implemented yet).
- Deterministic rigid-cylinder Poiseuille calculator.
- Secure server-side NVIDIA NIM assistant endpoint with a local fallback.

3D reconstruction, slice rendering, persistent project storage, experiment comparison, and PDF reports are not implemented yet.

## Privacy

Image files are parsed in the browser and are not uploaded to the assistant endpoint. The assistant receives a question and compact metadata/flow summary. Avoid sending identifiable patient information in prompts. VASCULAB is not for clinical use.
