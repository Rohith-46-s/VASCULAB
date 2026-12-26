'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ANATOMY_ENTRIES } from '@/lib/anatomy';
import { deleteBioLabRun, listBioLabRuns, putAnatomyAsset, putBioLabRun, type AnatomyAssetRecord, type BioLabRun } from '@/lib/experiment-store';
import { validateGlbBuffer } from '@/lib/asset-validation';
import type { TutorContext } from '@/lib/tutor-context';
import AnatomyCreatePanel from '@/components/AnatomyCreatePanel';
import AnatomyAssetLibrary from '@/components/AnatomyAssetLibrary';
import BuiltInAnatomyLibrary from '@/components/BuiltInAnatomyLibrary';
import PharmacologyLabPanel from '@/components/PharmacologyLabPanel';
import MolecularLabPanel from '@/components/MolecularLabPanel';
import type { BuiltInAnatomyAsset } from '@/lib/anatomy-manifest';

const AnatomyModelViewer = dynamic(
  () => import('@/components/AnatomyModelViewer').then((module) => module.AnatomyModelViewer),
  { ssr: false, loading: () => <div className="biolab-canvas-error">Loading 3D model controls…</div> }
);

type LabMode = 'anatomy' | 'pharmacology' | 'molecular';
type LabContext = NonNullable<TutorContext['laboratory']>;

const toContext = (
  workspace: LabContext['workspace'],
  selected: string,
  facts: string[],
  results: string[],
  synthetic: boolean
): LabContext => ({
  workspace,
  selected: selected.slice(0, 120),
  facts: facts.slice(0, 10).map((value) => value.slice(0, 300)),
  results: results.slice(0, 10).map((value) => value.slice(0, 300)),
  synthetic,
});

const HEART_CONCEPTS = [
  ['Right atrium', 'Receives systemic venous return and passes blood toward the right ventricle.'],
  ['Left atrium', 'Receives pulmonary venous return and passes blood toward the left ventricle.'],
  ['Right ventricle', 'Pumps blood toward the pulmonary trunk and pulmonary arteries.'],
  ['Left ventricle', 'Pumps blood into the aorta and systemic arterial circulation.'],
  ['Aortic valve', 'Separates the left ventricle from the aorta.'],
  ['Pulmonary valve', 'Separates the right ventricle from the pulmonary trunk.'],
  ['Mitral valve', 'Separates the left atrium from the left ventricle.'],
  ['Tricuspid valve', 'Separates the right atrium from the right ventricle.'],
] as const;

export default function BioLabWorkspace({
  mode,
  onExplain,
  onContextChange,
}: {
  mode: LabMode;
  onExplain: (prompt: string, context: LabContext) => void;
  onContextChange: (context: LabContext) => void;
}) {
  const [anatomyQuery, setAnatomyQuery] = useState('');
  const [anatomyId, setAnatomyId] = useState('heart');
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [modelSource, setModelSource] = useState('');
  const [modelLicense, setModelLicense] = useState('');
  const [licenseConfirmed, setLicenseConfirmed] = useState(false);
  const [assetRefreshKey, setAssetRefreshKey] = useState(0);
  const [activeAsset, setActiveAsset] = useState<{
    origin: AnatomyAssetRecord['origin'];
    modelName: string | null;
    disclaimer: string | null;
  } | null>(null);

  const [runs, setRuns] = useState<BioLabRun[]>([]);
  const [historyError, setHistoryError] = useState('');
  const [historyBusy, setHistoryBusy] = useState(false);
  const [selectedRun, setSelectedRun] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const selectedAnatomy = ANATOMY_ENTRIES.find((entry) => entry.id === anatomyId) ?? ANATOMY_ENTRIES[0];
  const visibleAnatomy = ANATOMY_ENTRIES.filter((entry) =>
    `${entry.system} ${entry.name}`.toLowerCase().includes(anatomyQuery.toLowerCase())
  );

  const anatomyContext = useMemo<LabContext>(
    () =>
      toContext(
        'anatomy',
        selectedAnatomy.name,
        [selectedAnatomy.function, selectedAnatomy.location, selectedAnatomy.relationships, ...selectedAnatomy.facts],
        modelFile
          ? [
              `User supplied GLB: ${modelFile.name}`,
              `Entered provenance: ${modelSource || 'not supplied'}`,
              `Entered license: ${modelLicense || 'not supplied'}`,
            ]
          : ['No model asset loaded; structure detail is educational text only.'],
        false
      ),
    [selectedAnatomy, modelFile, modelSource, modelLicense]
  );

  useEffect(() => {
    setHistoryBusy(true);
    listBioLabRuns()
      .then(setRuns)
      .catch((error: unknown) =>
        setHistoryError(error instanceof Error ? error.message : 'Local experiment history is unavailable.')
      )
      .finally(() => setHistoryBusy(false));
  }, []);

  useEffect(() => {
    if (mode === 'anatomy') {
      onContextChange(anatomyContext);
    }
  }, [mode, anatomyContext, onContextChange]);

  const saveRun = useCallback(
    async (
      workspace: 'pharmacology' | 'molecular',
      title: string,
      inputs: Record<string, unknown>,
      outputs: Record<string, unknown>
    ) => {
      const run: BioLabRun = {
        id: crypto.randomUUID(),
        workspace,
        title,
        createdAt: new Date().toISOString(),
        inputs,
        outputs,
      };
      try {
        await putBioLabRun(run);
        setRuns((old) => [run, ...old]);
        setNotice('Saved in this browser’s local BioLab history.');
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'This browser could not save the BioLab run.');
      }
    },
    []
  );

  async function removeRun(id: string) {
    try {
      await deleteBioLabRun(id);
      setRuns((old) => old.filter((run) => run.id !== id));
      setSelectedRun((old) => (old === id ? null : old));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not delete the saved run.');
    }
  }

  function exportRun(run: BioLabRun) {
    const blob = new Blob([JSON.stringify({ schemaVersion: 1, ...run }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vasculab-${run.workspace}-${run.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function saveImportedModel() {
    if (!modelFile || !licenseConfirmed || !modelSource.trim() || !modelLicense.trim()) {
      setNotice('Confirm the source and license terms before saving this imported GLB.');
      return;
    }
    try {
      const buffer = await modelFile.arrayBuffer();
      const check = validateGlbBuffer(buffer);
      if (!check.ok) {
        setNotice(check.error);
        return;
      }
      const now = new Date().toISOString();
      await putAnatomyAsset({
        id: crypto.randomUUID(),
        name: modelFile.name.replace(/\.glb$/i, ''),
        notes: '',
        origin: 'imported',
        format: 'glb',
        byteLength: buffer.byteLength,
        data: buffer,
        thumbnailDataUrl: null,
        modelId: null,
        modelName: null,
        inputMode: null,
        prompt: null,
        sourceCitation: modelSource.trim(),
        license: modelLicense.trim(),
        disclaimer: null,
        createdAt: now,
        updatedAt: now,
      });
      setAssetRefreshKey((old) => old + 1);
      setNotice('Saved imported GLB to your local Anatomy Lab asset library.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not save this GLB locally.');
    }
  }

  function openSavedAsset(asset: AnatomyAssetRecord) {
    if (asset.format !== 'glb') return;
    const file = new File([asset.data], `${asset.name.replace(/[^a-z0-9-_]+/gi, '-') || 'asset'}.glb`, {
      type: 'model/gltf-binary',
    });
    setModelFile(file);
    setModelSource(
      asset.sourceCitation ||
        (asset.origin === 'generated' ? `Generated with ${asset.modelName || asset.modelId || 'NVIDIA NIM'}` : 'Local asset library')
    );
    setModelLicense(
      asset.license || (asset.origin === 'generated' ? 'AI-generated asset · user session' : 'See saved asset metadata')
    );
    setLicenseConfirmed(true);
    setActiveAsset({ origin: asset.origin, modelName: asset.modelName, disclaimer: asset.disclaimer });
    setNotice(`Opened "${asset.name}" from local Anatomy Lab asset library.`);
    document.getElementById('anatomy-model-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function explainBuiltInAsset(asset: BuiltInAnatomyAsset) {
    onExplain(
      `Explain the ${asset.name} (${asset.bodySystem} system, ${asset.ontologyId}) for biomedical learning. Distinguish general anatomy from any unverified clinical interpretation.`,
      toContext(
        'anatomy',
        asset.name,
        [
          asset.description,
          `Source: ${asset.sourceName} (${asset.license}).`,
          `Selectable structures: ${asset.availableComponents.length}.`,
          asset.limitations,
        ],
        ['Bundled offline CC BY 4.0 reference asset; not patient-specific or clinically validated.'],
        false
      )
    );
  }

  const handleSavePharma = useCallback(
    (title: string, inputs: Record<string, unknown>, outputs: Record<string, unknown>) =>
      saveRun('pharmacology', title, inputs, outputs),
    [saveRun]
  );

  const handleSaveMolecular = useCallback(
    (title: string, inputs: Record<string, unknown>, outputs: Record<string, unknown>) =>
      saveRun('molecular', title, inputs, outputs),
    [saveRun]
  );

  return (
    <div className="biolab-page">
      <section className="card biolab-hero">
        <div>
          <div className="eyebrow">VASCULAB BioLab</div>
          <h2>
            {mode === 'anatomy'
              ? 'Anatomy Lab'
              : mode === 'pharmacology'
                ? 'Pharmacology Lab'
                : 'Molecular Biology Lab'}
          </h2>
          <p>
            {mode === 'anatomy'
              ? 'Explore 19 curated, CC BY 4.0 3D anatomy models offline — no API key or file upload required. Manage personal models or check optional NVIDIA NIM availability below.'
              : mode === 'pharmacology'
                ? 'Explore 41 PubChem-verified compounds, interactive PK/PD simulators, 10 guided experiments, and a 10-question mastery quiz. Zero API key required.'
                : 'Analyze DNA/RNA sequences, 6 reading frames, FASTA files, mutations, primer-matching PCR, multi-sample agarose gels, and synthetic gene expression locally.'}
          </p>
        </div>
        <span className="tag">
          {mode === 'anatomy'
            ? 'Offline-ready · CC BY 4.0 assets'
            : mode === 'pharmacology'
              ? '41 verified PubChem entries · illustrative models'
              : 'Local computation · synthetic teaching fixtures'}
        </span>
      </section>

      {mode === 'anatomy' && (
        <>
          <BuiltInAnatomyLibrary onExplainAsset={explainBuiltInAsset} />
          <AnatomyAssetLibrary refreshKey={assetRefreshKey} onOpenAsset={openSavedAsset} />
          <section className="biolab-columns">
            <div className="card">
              <div className="cardhead">
                <div>
                  <div className="cardtitle">Anatomy structure explorer</div>
                  <div className="sub tiny">Curated OpenStax educational notes paired with our built-in library.</div>
                </div>
              </div>
              <input
                className="input"
                value={anatomyQuery}
                onChange={(event) => setAnatomyQuery(event.target.value)}
                placeholder="Search anatomy structures"
              />
              <div className="anatomy-catalog">
                {visibleAnatomy.map((entry) => (
                  <button
                    key={entry.id}
                    className={`anatomy-catalog-item ${anatomyId === entry.id ? 'selected' : ''}`}
                    onClick={() => setAnatomyId(entry.id)}
                  >
                    <span>{entry.system}</span>
                    <b>{entry.name}</b>
                  </button>
                ))}
              </div>
              <article className="anatomy-facts">
                <div className="cardtitle">{selectedAnatomy.name}</div>
                <p><b>Function:</b> {selectedAnatomy.function}</p>
                <p><b>Location:</b> {selectedAnatomy.location}</p>
                <p><b>Relationships:</b> {selectedAnatomy.relationships}</p>
                <ul>{selectedAnatomy.facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
                <a href={selectedAnatomy.source} target="_blank" rel="noreferrer">
                  OpenStax Anatomy &amp; Physiology 2e · educational reference
                </a>
                {selectedAnatomy.id === 'heart' && (
                  <>
                    <h4>Guided heart concepts</h4>
                    <div className="heart-concepts">
                      {HEART_CONCEPTS.map(([name, fact]) => (
                        <button
                          className="concept-card"
                          key={name}
                          onClick={() =>
                            onExplain(
                              `Explain ${name} in relation to the heart. General anatomy text only; do not claim that a user model's geometry or labels have been verified.`,
                              toContext(
                                'anatomy',
                                name,
                                [fact, 'This is a general learning concept; no mesh-to-structure mapping has been verified.'],
                                [],
                                false
                              )
                            )
                          }
                        >
                          <b>{name}</b>
                          <span>{fact}</span>
                        </button>
                      ))}
                    </div>
                    <p className="disclaimer">
                      These eight cards are general learning concepts. They are not selected or highlighted in a 3D model unless its own verified mesh naming supports that mapping.
                    </p>
                  </>
                )}
                <p className="disclaimer">
                  Descriptions are concise paraphrases for learning. They do not identify a structure in a user-supplied model.
                </p>
              </article>
            </div>

            <div className="card" id="anatomy-model-card">
              <div className="cardhead">
                <div>
                  <div className="cardtitle">
                    Import an existing model <span className="tag" style={{ marginLeft: 4 }}>Optional</span>
                  </div>
                  <div className="sub tiny">
                    Load a personal .glb file you already own, or reopen a saved model from My anatomy models above.
                  </div>
                </div>
                {activeAsset && <span className={`origin-badge inline ${activeAsset.origin}`}>{activeAsset.origin}</span>}
              </div>
              {activeAsset?.origin === 'generated' && activeAsset.disclaimer && (
                <div className="disclaimer-banner warn" role="note">
                  {activeAsset.disclaimer}
                  {activeAsset.modelName ? ` (${activeAsset.modelName})` : ''}
                </div>
              )}
              {!modelFile ? (
                <div className="dropzone compact">
                  <strong>Optional GLB viewer</strong>
                  <small>
                    The built-in anatomy library above works without uploading anything. Choose a local .glb (under 50 MB) only to inspect your own model.
                  </small>
                  <label className="button secondary upload-btn" style={{ marginTop: 12 }}>
                    Import GLB (optional)
                    <input
                      type="file"
                      className="sr-only"
                      accept=".glb,model/gltf-binary"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file && file.size <= 50 * 1024 * 1024) {
                          setModelFile(file);
                          setActiveAsset(null);
                        } else if (file) setNotice('Choose a GLB under 50 MB.');
                        event.currentTarget.value = '';
                      }}
                    />
                  </label>
                </div>
              ) : (
                <>
                  <div className="fileline">
                    <span>{modelFile.name}</span>
                    <button
                      className="text-button"
                      onClick={() => {
                        setModelFile(null);
                        setLicenseConfirmed(false);
                        setActiveAsset(null);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                  {licenseConfirmed && modelSource.trim() && modelLicense.trim() ? (
                    <AnatomyModelViewer file={modelFile} />
                  ) : (
                    <div className="response">Enter the source and license, then confirm the terms to load this local model.</div>
                  )}
                </>
              )}
              {modelFile && (
                <>
                  <label className="expfield">
                    Model source URL or citation
                    <input value={modelSource} onChange={(event) => setModelSource(event.target.value)} placeholder="Required before loading a model" />
                  </label>
                  <label className="expfield">
                    License and attribution text
                    <input value={modelLicense} onChange={(event) => setModelLicense(event.target.value)} placeholder="e.g., CC BY 4.0 · attribution details" />
                  </label>
                  <label className="license-check">
                    <input type="checkbox" checked={licenseConfirmed} onChange={(event) => setLicenseConfirmed(event.target.checked)} />
                    I checked the model’s license and attribution terms.
                  </label>
                </>
              )}
              <div className="labactions">
                {modelFile && !activeAsset && (
                  <button
                    className="button secondary"
                    disabled={!licenseConfirmed || !modelSource.trim() || !modelLicense.trim()}
                    onClick={() => void saveImportedModel()}
                  >
                    Save GLB to My anatomy models
                  </button>
                )}
                <button
                  className="button secondary"
                  onClick={() =>
                    onExplain(
                      `Explain the function, location, and neighboring relationships of ${selectedAnatomy.name}. Distinguish general anatomy from any user-supplied model label.`,
                      anatomyContext
                    )
                  }
                >
                  Explain this anatomy
                </button>
              </div>
            </div>
          </section>
          <AnatomyCreatePanel onAssetSaved={() => setAssetRefreshKey((old) => old + 1)} />
        </>
      )}

      {mode === 'pharmacology' && (
        <PharmacologyLabPanel
          onExplain={onExplain}
          onContextChange={onContextChange}
          onSaveRun={handleSavePharma}
          onNotice={setNotice}
        />
      )}

      {mode === 'molecular' && (
        <MolecularLabPanel
          onExplain={onExplain}
          onContextChange={onContextChange}
          onSaveRun={handleSaveMolecular}
          onNotice={setNotice}
        />
      )}

      {mode !== 'anatomy' && (
        <section className="card biolab-history">
          <div className="cardhead">
            <div>
              <div className="cardtitle">Local experiment history</div>
              <div className="sub tiny">BioLab runs are stored locally in this browser’s IndexedDB. They are never uploaded.</div>
            </div>
            <span className="tag">{runs.filter((r) => r.workspace === mode).length} saved</span>
          </div>
          {historyBusy ? (
            <div role="status">Loading saved runs…</div>
          ) : historyError ? (
            <div className="validation bad">{historyError}</div>
          ) : runs.filter((run) => run.workspace === mode).length ? (
            runs
              .filter((run) => run.workspace === mode)
              .map((run) => (
                <article className={`biolab-run ${selectedRun === run.id ? 'selected' : ''}`} key={run.id}>
                  <button className="savedopen" onClick={() => setSelectedRun((old) => (old === run.id ? null : run.id))}>
                    <b>{run.title}</b>
                    <small>{new Date(run.createdAt).toLocaleString()}</small>
                  </button>
                  <div className="labactions">
                    <button className="text-button" onClick={() => exportRun(run)}>Export JSON</button>
                    <button className="text-button" onClick={() => void removeRun(run.id)}>Delete</button>
                  </div>
                  {selectedRun === run.id && (
                    <pre className="biolab-run-output">{JSON.stringify({ inputs: run.inputs, outputs: run.outputs }, null, 2)}</pre>
                  )}
                </article>
              ))
          ) : (
            <div className="emptylist">No saved runs for this lab yet. Run a simulation, then save its inputs and computed outputs.</div>
          )}
        </section>
      )}

      {notice && <div className="response" role="status">{notice}</div>}
      <div className="biolab-actions">
        <p>Educational use only. These tools do not replace accredited training, laboratory work, clinical testing, diagnosis, or treatment advice.</p>
      </div>
    </div>
  );
}
