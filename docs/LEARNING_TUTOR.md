# VASCULAB learning tutor

## Use

The tutor is an educational explainer for vascular anatomy concepts, NIfTI geometry, segmentation labels, mesh measurements, component counts, and simplified hemodynamics. Choose an explanation level, ask a question, and use the follow-up box for a conversation. The action selector provides explain, hint, knowledge-check, and feedback modes. Responses can be copied, retried, cancelled, or cleared.

Label names are user-entered. A label ID alone never identifies an anatomical structure. If mesh volume is unavailable, context marks it unavailable. The tutor must not turn an unavailable measurement into a value.

## Local educational references

The tutor uses a small local lexical retrieval collection. Stored summaries are original paraphrases with source metadata, not copied textbook passages:

- [NCBI Bookshelf: Pathophysiology of Aortic Dissection and Connective Tissue Disorders](https://www.ncbi.nlm.nih.gov/books/NBK534274/), section on classical thoracic aortic dissection.
- [European Heart Journal – Imaging Methods and Practice: Aorta unveiled](https://academic.oup.com/ehjimp/article/3/2/qyaf108/8233988), section on CTA for aortic dissection.
- [NIfTI: qform and sform documentation](https://nifti.nimh.nih.gov/nifti-1/documentation/nifti1fields/nifti1fields_pages/qsform.html/document_view.html), voxel-to-spatial transforms.
- [OpenStax College Physics: Poiseuille’s Law](https://openstax.org/books/college-physics/pages/12-4-viscosity-and-laminar-flow-poiseuilles-law), ideal laminar cylindrical-flow assumptions.
- [PubMed Central: Hemodynamics](https://pmc.ncbi.nlm.nih.gov/articles/PMC4958049/), ideal-model assumptions and vascular-flow context.
- [VTK PolyData Connectivity Filter](https://vtk.org/doc/nightly/html/classvtkPolyDataConnectivityFilter.html), connected polygonal mesh regions.
- [NIfTI-1 data format](https://nifti.nimh.nih.gov/nifti-1/index_html.html), dimensions and image-data basics.

Retrieval uses keyword overlap and returns a relevance value. It does not rank evidence quality or guarantee that a source supports every part of a generated answer. The tutor should say when no source was retrieved. The small collection is educational support, not comprehensive medical reference material.

## Hosted models and privacy

The server accepts only `nvidia/nemotron-3.5-bolt-e4b` and `thinkingmachines/inkling-2-mini`. Nemotron remains the configured default unless `NVIDIA_MODEL` is changed. The tutor can select a model for one request and run the same four generic learning prompts against both. It records observed latency, fallback/error state, and answers for manual review; this small test cannot establish a population-level hallucination rate or service-congestion trend.

The NVIDIA API key is read only by the server from `NVIDIA_API_KEY`. The API endpoint receives the question, short conversation history, and compact selected-label / geometry / experiment context. It never receives CT or segmentation arrays. Do not put identifiers in prompts or label names. Dataset descriptions are not sent unless the user explicitly checks the opt-in in the tutor. NVIDIA’s free/trial endpoint may retain prompt data according to its current terms, so use only non-identifying educational context.

Known credential status during Milestone 7: a request to the specified official endpoint using the configured server-side value and Bearer format returned HTTP 401. The tutor displays a safe key-rejected message and local deterministic fallback. No credential was printed, changed, or committed. Verify a newly updated active server key and restart the app before expecting hosted model evaluation to run.

## Scientific limits

The tutor is not a diagnostic tool and does not provide treatment advice. It must distinguish computed facts, user-provided names, general educational explanations, approximations, and unknown values. Poiseuille’s law in VASCULAB is a rigid-cylinder educational calculation, not CFD. Component count differences can result from distinct voxel and mesh connectivity definitions; no segmentation components are automatically removed.
