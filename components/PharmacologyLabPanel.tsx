'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import {
  CATALOG_DRUGS,
  DEFAULT_PD_PARAMS,
  DEFAULT_PK_PARAMS,
  DRUG_CATEGORIES,
  PHARMACOLOGY_EXPERIMENTS,
  PHARMACOLOGY_QUIZ,
  buildDoseResponseCurves,
  equilibriumOccupancyPct,
  filterCatalogDrugs,
  runPkSimulation,
  therapeuticIndexConceptual,
  type CatalogDrug,
  type PdParams,
  type PkMode,
  type PkParams,
} from '@/lib/pharmacology';
import type { TutorContext } from '@/lib/tutor-context';

const MoleculeViewer = dynamic(
  () => import('@/components/MoleculeViewer').then((module) => module.MoleculeViewer),
  { ssr: false, loading: () => <div className="biolab-canvas-error">Loading molecular viewer…</div> }
);

type LabContext = NonNullable<TutorContext['laboratory']>;
type PharmaTab = 'library' | 'pk' | 'pd' | 'experiments' | 'quiz';

const fmt = (value: number | null | undefined, digits = 4) =>
  value !== null && value !== undefined && Number.isFinite(value) ? value.toPrecision(digits) : 'Unavailable';

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function PharmacologyLabPanel({
  onExplain,
  onContextChange,
  onSaveRun,
  onNotice,
}: {
  onExplain: (prompt: string, context: LabContext) => void;
  onContextChange: (context: LabContext) => void;
  onSaveRun: (title: string, inputs: Record<string, unknown>, outputs: Record<string, unknown>) => Promise<void>;
  onNotice: (message: string) => void;
}) {
  const [tab, setTab] = useState<PharmaTab>('library');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string>(CATALOG_DRUGS[0].id);

  const [pk, setPk] = useState<PkParams>({ ...DEFAULT_PK_PARAMS });
  const [pd, setPd] = useState<PdParams>({ ...DEFAULT_PD_PARAMS });
  const [activeExpId, setActiveExpId] = useState<string | null>(null);

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const visibleDrugs = useMemo(() => filterCatalogDrugs(query, category), [query, category]);
  const selectedDrug: CatalogDrug = useMemo(
    () => CATALOG_DRUGS.find((d) => d.id === selectedId) ?? CATALOG_DRUGS[0],
    [selectedId]
  );

  const pkResult = useMemo(() => {
    try {
      return { data: runPkSimulation(pk, 120), error: '' };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Invalid PK parameters.' };
    }
  }, [pk]);

  const pdResult = useMemo(() => {
    try {
      const occupancy = equilibriumOccupancyPct(pd.concentration, pd.kd);
      const curves = buildDoseResponseCurves(pd);
      const ti = therapeuticIndexConceptual(pd.td50, pd.ec50);
      return { occupancy, curves, ti, error: '' };
    } catch (err) {
      return { occupancy: 0, curves: null, ti: null, error: err instanceof Error ? err.message : 'Invalid PD parameters.' };
    }
  }, [pd]);

  const activeExperiment = PHARMACOLOGY_EXPERIMENTS.find((e) => e.id === activeExpId) ?? null;

  const learningContext = useMemo<LabContext>(
    () => ({
      workspace: 'pharmacology',
      selected: selectedDrug.name.slice(0, 120),
      facts: [
        `Category: ${selectedDrug.category}.`,
        `Class: ${selectedDrug.className}.`,
        `Formula: ${selectedDrug.formula}; PubChem MW: ${selectedDrug.molecularWeight} g/mol.`,
        `Target: ${selectedDrug.target}.`,
        selectedDrug.mechanism,
        '3D coordinates, if displayed, are PubChem computed conformers, not binding poses.',
      ].map((f) => f.slice(0, 300)),
      results: [
        pkResult.data
          ? `Illustrative PK (${pk.mode}): k=${fmt(pkResult.data.kPerHour)} /h, CL=${fmt(pkResult.data.clearanceLPerHour)} L/h, Cmax=${fmt(pkResult.data.cMaxMgL)} mg/L, AUC=${fmt(pkResult.data.aucMgHL)} mg·h/L.`
          : 'PK simulation unavailable.',
        pdResult.curves
          ? `Illustrative PD: occupancy=${fmt(pdResult.occupancy)}%, EC50,app=${fmt(pdResult.curves.ec50Apparent)} mg/L, conceptual TI=${fmt(pdResult.ti)}.`
          : 'PD simulation unavailable.',
      ],
      synthetic: false,
    }),
    [selectedDrug, pk.mode, pkResult.data, pdResult.curves, pdResult.occupancy, pdResult.ti]
  );

  useEffect(() => {
    onContextChange(learningContext);
  }, [learningContext, onContextChange]);

  const quizScore = PHARMACOLOGY_QUIZ.reduce(
    (sum, q) => sum + (quizAnswers[q.id] === q.correctIndex ? 1 : 0),
    0
  );
  const answeredCount = Object.keys(quizAnswers).length;

  function loadExperiment(expId: string) {
    const exp = PHARMACOLOGY_EXPERIMENTS.find((item) => item.id === expId);
    if (!exp) return;
    setActiveExpId(exp.id);
    if (exp.kind === 'pk' && exp.pkPreset) {
      setPk({ ...DEFAULT_PK_PARAMS, ...exp.pkPreset });
      setTab('pk');
      onNotice(`Loaded PK experiment: ${exp.title}`);
    } else if (exp.kind === 'pd' && exp.pdPreset) {
      setPd({ ...DEFAULT_PD_PARAMS, ...exp.pdPreset });
      setTab('pd');
      onNotice(`Loaded PD experiment: ${exp.title}`);
    }
  }

  function exportPkCsv() {
    if (!pkResult.data) return;
    const rows = ['time_hours,concentration_mg_per_L', ...pkResult.data.points.map((p) => `${p.time.toFixed(4)},${p.concentration.toFixed(6)}`)];
    downloadBlob(rows.join('\n'), `vasculab-pk-${pk.mode}.csv`, 'text/csv;charset=utf-8');
  }

  function exportPkJson() {
    if (!pkResult.data) return;
    downloadBlob(
      JSON.stringify({ schemaVersion: 1, model: 'illustrative-pk', drug: selectedDrug.name, params: pk, summary: { kPerHour: pkResult.data.kPerHour, clearanceLPerHour: pkResult.data.clearanceLPerHour, cMaxMgL: pkResult.data.cMaxMgL, tMaxHours: pkResult.data.tMaxHours, aucMgHL: pkResult.data.aucMgHL, accumulationRatio: pkResult.data.accumulationRatio, steadyStateAvgMgL: pkResult.data.steadyStateAvgMgL }, points: pkResult.data.points }, null, 2),
      `vasculab-pk-${pk.mode}.json`,
      'application/json'
    );
  }

  function exportPdCsv() {
    if (!pdResult.curves) return;
    const rows = ['log10_conc,conc,effect_alone,effect_with_competitive_antagonist', ...pdResult.curves.points.map((p) => `${p.logConc.toFixed(4)},${p.conc.toFixed(6)},${p.alone.toFixed(4)},${p.withAntagonist.toFixed(4)}`)];
    downloadBlob(rows.join('\n'), 'vasculab-pd-dose-response.csv', 'text/csv;charset=utf-8');
  }

  function exportPdJson() {
    if (!pdResult.curves) return;
    downloadBlob(
      JSON.stringify({ schemaVersion: 1, model: 'illustrative-pd', drug: selectedDrug.name, params: pd, occupancyPct: pdResult.occupancy, ec50Apparent: pdResult.curves.ec50Apparent, conceptualTI: pdResult.ti, points: pdResult.curves.points }, null, 2),
      'vasculab-pd-dose-response.json',
      'application/json'
    );
  }

  return (
    <div className="biolab-panel-stack">
      <div className="biolab-subtabs" role="tablist" aria-label="Pharmacology Lab sections">
        {([
          ['library', `Drug Library (${CATALOG_DRUGS.length})`],
          ['pk', 'PK Simulator'],
          ['pd', 'PD & Dose-Response'],
          ['experiments', '10 Experiments'],
          ['quiz', `Quiz (${quizScore}/${PHARMACOLOGY_QUIZ.length})`],
        ] as [PharmaTab, string][]).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={`biolab-subtab ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeExperiment && (tab === 'pk' || tab === 'pd') && (
        <div className="biolab-exp-banner" role="note">
          <div>
            <strong>{activeExperiment.title}</strong>
            <p>{activeExperiment.objective}</p>
            <p className="tiny-muted">{activeExperiment.explanation}</p>
          </div>
          <button className="text-button" onClick={() => setActiveExpId(null)}>Dismiss</button>
        </div>
      )}

      {tab === 'library' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">Verified PubChem drug reference library</div>
              <div className="sub tiny">
                {CATALOG_DRUGS.length} educational entries across {DRUG_CATEGORIES.length} pharmacological categories. Compound IDs, formulas, molecular weights, and SMILES come directly from PubChem PUG REST.
              </div>
            </div>
            <span className="tag ok-pill">{visibleDrugs.length} shown</span>
          </div>

          <div className="biolab-filter-bar">
            <input
              className="input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by drug name, class, target, formula, or PubChem CID…"
              aria-label="Search drugs"
            />
            <select
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All 10 categories</option>
              {DRUG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="pharma-catalog-layout">
            <div className="pharma-drug-list" aria-label="Drug reference entries">
              {visibleDrugs.length === 0 ? (
                <div className="emptylist">No compounds match this filter.</div>
              ) : (
                visibleDrugs.map((drug) => (
                  <button
                    key={drug.id}
                    className={`pharma-drug-item ${selectedDrug.id === drug.id ? 'selected' : ''}`}
                    onClick={() => setSelectedId(drug.id)}
                  >
                    <span className="pharma-drug-cat">{drug.category}</span>
                    <strong>{drug.name}</strong>
                    <small>{drug.className} · CID {drug.cid}</small>
                  </button>
                ))
              )}
            </div>

            <article className="pharma-detail">
              <div className="pharma-detail-head">
                <div>
                  <span className="eyebrow">{selectedDrug.category}</span>
                  <h3>{selectedDrug.name}{selectedDrug.altName ? ` (${selectedDrug.altName})` : ''}</h3>
                  <p className="sub tiny">{selectedDrug.className}</p>
                </div>
                <a className="button secondary compact" href={selectedDrug.source} target="_blank" rel="noreferrer">
                  PubChem CID {selectedDrug.cid}
                </a>
              </div>

              <div className="drug-facts">
                <div><span>MOLECULAR FORMULA</span><b>{selectedDrug.formula}</b></div>
                <div><span>MOLECULAR WEIGHT</span><b>{selectedDrug.molecularWeight.toFixed(2)} g/mol</b></div>
                <div><span>PUBCHEM TITLE</span><b>{selectedDrug.pubchemTitle}</b></div>
                <div><span>VERIFIED</span><b>{selectedDrug.verifiedAt}</b></div>
              </div>

              <div className="mechanism-chain">
                <div><small>COMPOUND</small><b>{selectedDrug.name}</b></div>
                <span>→</span>
                <div><small>TARGET</small><b>{selectedDrug.target}</b></div>
                <span>→</span>
                <div><small>MECHANISM</small><b>{selectedDrug.mechanism}</b></div>
              </div>

              <div className="pharma-qual-grid">
                <div>
                  <strong>Qualitative PK overview</strong>
                  <p>{selectedDrug.pkSummary}</p>
                </div>
                <div>
                  <strong>Qualitative PD overview</strong>
                  <p>{selectedDrug.pdSummary}</p>
                </div>
              </div>

              <div className="pharma-ref-pk">
                <span>Reference quantitative PK (t½ / F / Vd):</span>
                <b>
                  {selectedDrug.referenceHalfLifeHours !== null ? `${selectedDrug.referenceHalfLifeHours} h` : 'Unavailable in bundled reference'}
                  {' · '}
                  {selectedDrug.referenceBioavailabilityPct !== null ? `${selectedDrug.referenceBioavailabilityPct}%` : 'Unavailable'}
                  {' · '}
                  {selectedDrug.referenceVdL !== null ? `${selectedDrug.referenceVdL} L` : 'Unavailable'}
                </b>
              </div>

              {selectedDrug.smiles && (
                <div className="smiles-box">
                  <span>Canonical SMILES (PubChem)</span>
                  <code>{selectedDrug.smiles}</code>
                </div>
              )}

              <div className="pharma-viewer-wrap">
                <div className="cardtitle">3D molecular conformer</div>
                <div className="sub tiny">Fetched on demand from PubChem 3D SDF. Computed conformers illustrate geometry, not receptor binding poses.</div>
                <MoleculeViewer cid={selectedDrug.cid} name={selectedDrug.name} />
              </div>

              <p className="disclaimer">{selectedDrug.limitations} Source: {selectedDrug.licenseNote}. Educational reference only — not prescribing or dosing advice.</p>

              <div className="labactions">
                <button className="button secondary" onClick={() => setTab('pk')}>Open PK Simulator</button>
                <button
                  className="button secondary"
                  onClick={() =>
                    onExplain(
                      `Explain the pharmacology of ${selectedDrug.name} (${selectedDrug.className}, target: ${selectedDrug.target}). Focus on general mechanism and conceptual PK/PD without giving dosing advice.`,
                      learningContext
                    )
                  }
                >
                  Explain with NVIDIA NIM tutor
                </button>
              </div>
            </article>
          </div>
        </section>
      )}

      {tab === 'pk' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">Pharmacokinetics (PK) learning simulator</div>
              <div className="sub tiny">Deterministic single-compartment models using strictly illustrative teaching inputs (not drug-calibrated or patient-specific).</div>
            </div>
            <div className="labactions compact-row">
              <button className="button secondary compact" onClick={() => setPk({ ...DEFAULT_PK_PARAMS })}>Reset</button>
              <button className="button secondary compact" disabled={!pkResult.data} onClick={exportPkCsv}>Export CSV</button>
              <button className="button secondary compact" disabled={!pkResult.data} onClick={exportPkJson}>Export JSON</button>
            </div>
          </div>

          <div className="mode-toggle-row" role="group" aria-label="PK model mode">
            {([
              ['iv-single', 'Single IV bolus'],
              ['oral-first-order', 'Oral (Bateman 1st-order)'],
              ['repeated', 'Repeated exposure'],
            ] as [PkMode, string][]).map(([mode, label]) => (
              <button
                key={mode}
                className={`button compact ${pk.mode === mode ? '' : 'secondary'}`}
                onClick={() => setPk((prev) => ({ ...prev, mode }))}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="scenario-grid">
            <label className="expfield">
              Illustrative dose (mg)
              <input className="input" type="number" min="1" step="10" value={pk.doseMg} onChange={(e) => setPk((p) => ({ ...p, doseMg: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              Apparent volume Vd (L)
              <input className="input" type="number" min="0.5" step="1" value={pk.volumeL} onChange={(e) => setPk((p) => ({ ...p, volumeL: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              Half-life t½ (h)
              <input className="input" type="number" min="0.25" step="0.5" value={pk.halfLifeHours} onChange={(e) => setPk((p) => ({ ...p, halfLifeHours: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              Time horizon (h)
              <input className="input" type="number" min="4" max="240" step="4" value={pk.horizonHours} onChange={(e) => setPk((p) => ({ ...p, horizonHours: Number(e.target.value) }))} />
            </label>
            {pk.mode === 'oral-first-order' && (
              <label className="expfield">
                Absorption rate kₐ (1/h)
                <input className="input" type="number" min="0.05" step="0.1" value={pk.kaPerHour} onChange={(e) => setPk((p) => ({ ...p, kaPerHour: Number(e.target.value) }))} />
              </label>
            )}
            {(pk.mode === 'oral-first-order' || pk.mode === 'repeated') && (
              <label className="expfield">
                Bioavailability fraction F (0–1)
                <input className="input" type="number" min="0.05" max="1" step="0.05" value={pk.bioavailability} onChange={(e) => setPk((p) => ({ ...p, bioavailability: Number(e.target.value) }))} />
              </label>
            )}
            {pk.mode === 'repeated' && (
              <>
                <label className="expfield">
                  Interval τ (h)
                  <input className="input" type="number" min="1" step="1" value={pk.intervalHours} onChange={(e) => setPk((p) => ({ ...p, intervalHours: Number(e.target.value) }))} />
                </label>
                <label className="expfield">
                  Number of administrations
                  <input className="input" type="number" min="2" max="20" step="1" value={pk.doseCount} onChange={(e) => setPk((p) => ({ ...p, doseCount: Math.max(1, Math.round(Number(e.target.value))) }))} />
                </label>
              </>
            )}
          </div>

          {pkResult.error ? (
            <div className="validation bad">{pkResult.error}</div>
          ) : pkResult.data ? (
            <>
              <PkCurveSvg points={pkResult.data.points} horizon={pk.horizonHours} />
              <div className="stats biolab-stats-4">
                <div className="stat"><span>Elimination rate k</span><b>{fmt(pkResult.data.kPerHour)} /h</b></div>
                <div className="stat"><span>Clearance CL = k·Vd</span><b>{fmt(pkResult.data.clearanceLPerHour)} L/h</b></div>
                <div className="stat"><span>Simulated Cₘₐₓ</span><b>{fmt(pkResult.data.cMaxMgL)} mg/L</b></div>
                <div className="stat"><span>Simulated Tₘₐₓ</span><b>{fmt(pkResult.data.tMaxHours)} h</b></div>
                <div className="stat"><span>AUC (0 → {pk.horizonHours} h)</span><b>{fmt(pkResult.data.aucMgHL)} mg·h/L</b></div>
                <div className="stat"><span>Accumulation index R</span><b>{pkResult.data.accumulationRatio !== null ? fmt(pkResult.data.accumulationRatio) : 'Single dose'}</b></div>
                <div className="stat"><span>Theoretical Css,avg</span><b>{pkResult.data.steadyStateAvgMgL !== null ? `${fmt(pkResult.data.steadyStateAvgMgL)} mg/L` : 'Single dose'}</b></div>
                <div className="stat"><span>5 half-lives</span><b>{fmt(pk.halfLifeHours * 5)} h</b></div>
              </div>
              <div className="labactions">
                <button
                  className="button"
                  onClick={() =>
                    void onSaveRun(
                      `${selectedDrug.name} · PK (${pk.mode})`,
                      { drug: selectedDrug.name, ...pk },
                      {
                        kPerHour: pkResult.data!.kPerHour,
                        clearanceLPerHour: pkResult.data!.clearanceLPerHour,
                        cMaxMgL: pkResult.data!.cMaxMgL,
                        tMaxHours: pkResult.data!.tMaxHours,
                        aucMgHL: pkResult.data!.aucMgHL,
                        accumulationRatio: pkResult.data!.accumulationRatio,
                        illustrativeOnly: true,
                      }
                    )
                  }
                >
                  Save PK run locally
                </button>
                <button
                  className="button secondary"
                  onClick={() =>
                    onExplain(
                      `Explain this illustrative ${pk.mode} PK simulation: k=${fmt(pkResult.data!.kPerHour)}/h, CL=${fmt(pkResult.data!.clearanceLPerHour)} L/h, Cmax=${fmt(pkResult.data!.cMaxMgL)} mg/L, AUC=${fmt(pkResult.data!.aucMgHL)} mg·h/L. State key assumptions and remind that parameters are educational only.`,
                      learningContext
                    )
                  }
                >
                  Explain curve
                </button>
              </div>
            </>
          ) : null}

          <p className="disclaimer">
            Equations: IV bolus C(t) = (D/Vd)·e<sup>−kt</sup>; Oral Bateman C(t) = [F·D·kₐ/(Vd·(kₐ−k))]·(e<sup>−kt</sup>−e<sup>−kₐt</sup>); Repeated superposition sums independent IV terms. Strictly illustrative — not clinical dosing or patient prediction.
          </p>
        </section>
      )}

      {tab === 'pd' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">Pharmacodynamics (PD) &amp; dose-response simulator</div>
              <div className="sub tiny">Explore equilibrium receptor occupancy, Hill curves, competitive antagonist shift, and conceptual therapeutic index.</div>
            </div>
            <div className="labactions compact-row">
              <button className="button secondary compact" onClick={() => setPd({ ...DEFAULT_PD_PARAMS })}>Reset</button>
              <button className="button secondary compact" disabled={!pdResult.curves} onClick={exportPdCsv}>Export CSV</button>
              <button className="button secondary compact" disabled={!pdResult.curves} onClick={exportPdJson}>Export JSON</button>
            </div>
          </div>

          <div className="scenario-grid">
            <label className="expfield">
              Current [C] (arb. units)
              <input className="input" type="number" min="0" step="0.5" value={pd.concentration} onChange={(e) => setPd((p) => ({ ...p, concentration: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              Dissociation constant Kd
              <input className="input" type="number" min="0.1" step="0.5" value={pd.kd} onChange={(e) => setPd((p) => ({ ...p, kd: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              EC₅₀ (agonist potency)
              <input className="input" type="number" min="0.1" step="0.5" value={pd.ec50} onChange={(e) => setPd((p) => ({ ...p, ec50: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              Eₘₐₓ (% max response)
              <input className="input" type="number" min="1" max="100" step="5" value={pd.emax} onChange={(e) => setPd((p) => ({ ...p, emax: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              Hill slope (n)
              <input className="input" type="number" min="0.2" max="5" step="0.1" value={pd.hillSlope} onChange={(e) => setPd((p) => ({ ...p, hillSlope: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              Competitive antagonist [I]
              <input className="input" type="number" min="0" step="0.5" value={pd.antagonistConcentration} onChange={(e) => setPd((p) => ({ ...p, antagonistConcentration: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              Antagonist Kᵢ
              <input className="input" type="number" min="0.1" step="0.5" value={pd.antagonistKi} onChange={(e) => setPd((p) => ({ ...p, antagonistKi: Number(e.target.value) }))} />
            </label>
            <label className="expfield">
              Conceptual TD₅₀
              <input className="input" type="number" min="0.5" step="2" value={pd.td50} onChange={(e) => setPd((p) => ({ ...p, td50: Number(e.target.value) }))} />
            </label>
          </div>

          {pdResult.error ? (
            <div className="validation bad">{pdResult.error}</div>
          ) : pdResult.curves ? (
            <>
              <PdCurveSvg points={pdResult.curves.points} />
              <div className="stats biolab-stats-4">
                <div className="stat"><span>Occupancy [C]/([C]+Kd)</span><b>{fmt(pdResult.occupancy)}%</b></div>
                <div className="stat"><span>EC₅₀,apparent (shifted)</span><b>{fmt(pdResult.curves.ec50Apparent)} units</b></div>
                <div className="stat"><span>Dose ratio (1+[I]/Kᵢ)</span><b>{fmt(1 + pd.antagonistConcentration / pd.antagonistKi)}×</b></div>
                <div className="stat"><span>Conceptual TI (TD₅₀/EC₅₀)</span><b>{fmt(pdResult.ti)}</b></div>
              </div>
              <div className="labactions">
                <button
                  className="button"
                  onClick={() =>
                    void onSaveRun(
                      `${selectedDrug.name} · PD dose-response`,
                      { drug: selectedDrug.name, ...pd },
                      {
                        occupancyPct: pdResult.occupancy,
                        ec50Apparent: pdResult.curves!.ec50Apparent,
                        conceptualTI: pdResult.ti,
                        illustrativeOnly: true,
                      }
                    )
                  }
                >
                  Save PD run locally
                </button>
              </div>
            </>
          ) : null}

          <p className="disclaimer">
            Equilibrium 1:1 Langmuir occupancy and empirical Hill dose-response equations are classroom abstractions. Conceptual TI does not represent clinical safety margins or prescribing guidance.
          </p>
        </section>
      )}

      {tab === 'experiments' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">10 self-contained pharmacology experiments</div>
              <div className="sub tiny">Select any module to load its illustrative parameters directly into the PK or PD simulator.</div>
            </div>
          </div>
          <div className="biolab-exp-grid">
            {PHARMACOLOGY_EXPERIMENTS.map((exp) => (
              <article className="biolab-exp-card" key={exp.id}>
                <div className="biolab-exp-card-top">
                  <span className="status-pill neutral">{exp.kind.toUpperCase()}</span>
                </div>
                <h4>{exp.title}</h4>
                <p>{exp.objective}</p>
                <div className="biolab-formula">{exp.concept}</div>
                <p className="tiny-muted"><b>Assumptions:</b> {exp.assumptions}</p>
                <ul className="biolab-q-list">
                  {exp.questions.map((q) => <li key={q}>{q}</li>)}
                </ul>
                <button className="button secondary compact" onClick={() => loadExperiment(exp.id)}>
                  Load into {exp.kind.toUpperCase()} simulator
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === 'quiz' && (
        <section className="card">
          <div className="cardhead">
            <div>
              <div className="cardtitle">Pharmacology mastery quiz</div>
              <div className="sub tiny">10 self-check questions covering PK, PD, mechanisms, and therapeutic index concepts.</div>
            </div>
            <div className="labactions compact-row">
              <span className="tag ok-pill">Score: {quizScore}/{PHARMACOLOGY_QUIZ.length} ({answeredCount} answered)</span>
              <button className="button secondary compact" onClick={() => setQuizAnswers({})}>Reset quiz</button>
            </div>
          </div>

          <div className="biolab-quiz-list">
            {PHARMACOLOGY_QUIZ.map((q, idx) => {
              const chosen = quizAnswers[q.id];
              const isAnswered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;
              return (
                <article className="biolab-quiz-card" key={q.id}>
                  <div className="biolab-quiz-head">
                    <span className="status-pill neutral">{q.topic}</span>
                    {isAnswered && (
                      <span className={`status-pill ${isCorrect ? 'ok' : 'bad'}`}>
                        {isCorrect ? 'Correct' : 'Review'}
                      </span>
                    )}
                  </div>
                  <h4>{idx + 1}. {q.question}</h4>
                  <div className="biolab-quiz-options">
                    {q.options.map((opt, optIdx) => {
                      const cls = !isAnswered
                        ? ''
                        : optIdx === q.correctIndex
                          ? 'correct'
                          : optIdx === chosen
                            ? 'wrong'
                            : '';
                      return (
                        <button
                          key={opt}
                          className={`biolab-quiz-opt ${cls}`}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && <p className="biolab-quiz-exp">{q.explanation}</p>}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function PkCurveSvg({ points, horizon }: { points: { time: number; concentration: number }[]; horizon: number }) {
  if (!points.length) return null;
  const maxC = Math.max(...points.map((p) => p.concentration), 1e-6);
  const path = points
    .map((p, i) => {
      const x = 44 + (p.time / Math.max(horizon, 1)) * 540;
      const y = 148 - (p.concentration / maxC) * 124;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const fillPath = `${path} L 584,148 L 44,148 Z`;

  return (
    <div className="biolab-chart">
      <svg viewBox="0 0 600 176" role="img" aria-label="Illustrative concentration versus time curve">
        <line x1="44" y1="24" x2="44" y2="148" stroke="#c9d2cd" strokeWidth="1" />
        <line x1="44" y1="148" x2="584" y2="148" stroke="#c9d2cd" strokeWidth="1" />
        <path d={fillPath} fill="rgba(15,111,88,0.10)" />
        <path d={path} fill="none" stroke="#0f6f58" strokeWidth="2.5" />
        <text x="8" y="30" fontSize="10" fill="#56635d">{maxC.toPrecision(3)}</text>
        <text x="16" y="150" fontSize="10" fill="#56635d">0</text>
        <text x="44" y="166" fontSize="10" fill="#56635d">0 h</text>
        <text x="298" y="166" fontSize="10" fill="#56635d">{(horizon / 2).toFixed(0)} h</text>
        <text x="556" y="166" fontSize="10" fill="#56635d">{horizon} h</text>
      </svg>
      <div className="chart-legend">
        <span>Illustrative plasma concentration (mg/L) vs time (h)</span>
      </div>
    </div>
  );
}

function PdCurveSvg({ points }: { points: { logConc: number; alone: number; withAntagonist: number }[] }) {
  if (!points.length) return null;
  const minX = points[0].logConc;
  const maxX = points[points.length - 1].logConc;
  const span = Math.max(maxX - minX, 0.1);
  const toX = (lx: number) => 44 + ((lx - minX) / span) * 540;
  const toY = (eff: number) => 148 - (eff / 100) * 124;

  const alonePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.logConc).toFixed(1)},${toY(p.alone).toFixed(1)}`)
    .join(' ');
  const antPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.logConc).toFixed(1)},${toY(p.withAntagonist).toFixed(1)}`)
    .join(' ');

  return (
    <div className="biolab-chart">
      <svg viewBox="0 0 600 176" role="img" aria-label="Log concentration versus simulated pharmacodynamic effect">
        <line x1="44" y1="24" x2="44" y2="148" stroke="#c9d2cd" strokeWidth="1" />
        <line x1="44" y1="148" x2="584" y2="148" stroke="#c9d2cd" strokeWidth="1" />
        <line x1="44" y1="86" x2="584" y2="86" stroke="#e2e7e4" strokeDasharray="3 3" />
        <path d={alonePath} fill="none" stroke="#0f6f58" strokeWidth="2.5" />
        <path d={antPath} fill="none" stroke="#b55a34" strokeWidth="2.2" strokeDasharray="6 4" />
        <text x="10" y="30" fontSize="10" fill="#56635d">100%</text>
        <text x="15" y="90" fontSize="10" fill="#56635d">50%</text>
        <text x="20" y="150" fontSize="10" fill="#56635d">0%</text>
        <text x="44" y="166" fontSize="10" fill="#56635d">10^{minX.toFixed(1)}</text>
        <text x="538" y="166" fontSize="10" fill="#56635d">10^{maxX.toFixed(1)}</text>
      </svg>
      <div className="chart-legend">
        <span>Agonist alone</span>
        <span>With competitive antagonist (EC₅₀ shifted right)</span>
      </div>
    </div>
  );
}
