# VASCULAB BioLab

BioLab is an educational workspace with separate Anatomy, Pharmacology, and Molecular Biology sections. It is a learning simulator, not accredited laboratory training, clinical testing, diagnosis, treatment advice, or a predictor of patient response.

## Anatomy

The anatomy index contains short original learning summaries for selected cardiovascular, respiratory, digestive, skeletal, and urinary structures. Their names and relationships are educational references, not labels attached to a verified 3D model. The heart chamber and valve cards are concepts only. No human anatomy asset is bundled in this release. A student may load a self-contained GLB they are authorized to use, must enter its source and license, and can explore named meshes with rotation, pan, zoom, visibility, isolation, color, and opacity. Mesh geometry and anatomical identity remain unverified by VASCULAB.

Open asset sources have different terms per asset. NIH 3D says license terms vary by item; inspect the individual record and attribution requirements before use: [NIH 3D terms](https://3d.nih.gov/terms). BodyParts3D's official documentation identifies CC BY 4.0, but its current archives are large and are not bundled or automatically downloaded: [BodyParts3D documentation](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html). OpenStax provides the cited general anatomy learning material: [Anatomy and Physiology 2e](https://openstax.org/details/books/anatomy-and-physiology-2e).

## Pharmacology

The curated reference list contains aspirin, ibuprofen, metformin, atorvastatin, and salbutamol/albuterol. Formula, molecular weight, and compound record links point to PubChem. A 3D SDF conformer is requested on demand from PubChem's PUG REST service when available. It is a computed conformer, not an experimental structure or validated drug-target binding pose. Atom sphere sizes are illustrative. The molecular API route only allows the five listed PubChem compound identifiers and bounds response time and size.

The concentration curve is the illustrative one-compartment first-order model `C(t) = (dose / volume) × exp(−ln(2) × t / half-life)`. Occupancy is the simplified `100 × C / (C + EC50)` relationship. All controls, including dose, volume, half-life, and EC50, are example parameters; they are not drug-specific sourced values or dosing guidance. The model omits absorption, multi-compartment distribution, active metabolites, nonlinear kinetics, and patient variability. It cannot screen interactions or predict an individual's response. Reference links: [PubChem PUG REST](https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest), [DailyMed](https://dailymed.nlm.nih.gov/dailymed/), [FDA drug labels](https://www.accessdata.fda.gov/scripts/cder/daf/).

## Molecular Biology

The sequence tools support IUPAC nucleotide symbols for complementary strands and transcription; GC percentage excludes ambiguous bases from its denominator. Translation requires unambiguous A/C/G/U and reads frame 0 until the first stop codon. Mutation labels compare this simple frame-0 translation only; they do not predict biological or clinical effects. PCR uses predefined synthetic templates and deterministic relative-copy arithmetic. The gel uses an illustrative logarithmic fragment-size migration rule. Expression values are explicitly synthetic arbitrary units. None of these represents a wet-lab experiment, real specimen, diagnostic assay, or patient measurement.

The app does not provide wet-lab protocols. It provides conceptual stages and synthetic educational examples only. Suggested foundations: [OpenStax Biology 2e: DNA and RNA](https://openstax.org/books/biology-2e/pages/15-1-the-genetic-code), [OpenStax Biology 2e: DNA replication and PCR context](https://openstax.org/books/biology-2e/pages/14-4-dna-replication-in-prokaryotes), and [OpenStax Biology 2e: gene expression](https://openstax.org/books/biology-2e/pages/15-introduction).

## Tutor privacy and persistence

Tutor requests contain a short question and bounded selected-lab metadata/results. CT volumes, masks, and images are never included. Molecular sequence text is excluded by default; an explicit opt-in can include at most 200 DNA bases. RNA text is not forwarded. Do not enter patient identifiers, private sequence data, or other sensitive information. The hosted tutor is optional and uses the existing server-side NVIDIA integration; deterministic local fallback remains available.

BioLab run history is stored in the existing browser IndexedDB and can be deleted from VASCULAB's local-data controls. Individual saved runs can be exported as JSON. It is local to that browser and does not synchronize between devices.

## Adding assets

Before adding an anatomy or molecular asset to the repository, record the exact source URL, asset/version identifier, license, required attribution, and validation method. Confirm that the actual file matches its description. Do not infer scientific validity from a filename, general repository license, or self-entered metadata. Keep large assets out of Git unless separately reviewed and necessary.

## Current limitations

- No verified human 3D anatomy model ships with BioLab; user-supplied GLB anatomy may have unknown quality and labels.
- The drug collection is a small teaching set, not a formulary or interaction checker.
- PubChem conformers may be unavailable and are computed structures, not binding simulations.
- PK/PD, PCR, gel, sequence mutation, and expression outputs are simplified or synthetic.
- Browser runtime behavior with real external assets and a real laboratory workflow has not been established by automated tests.
