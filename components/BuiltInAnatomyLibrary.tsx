'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { Box, CheckCircle2, ExternalLink, Layers, Search, ShieldCheck } from 'lucide-react';
import {
  ANATOMY_MANIFEST,
  BODY_SYSTEMS,
  BUILT_IN_ANATOMY_ASSETS,
  filterBuiltInAssets,
  formatComponentLabel,
  type BodySystemId,
  type BuiltInAnatomyAsset,
} from '@/lib/anatomy-manifest';
import { formatBytes } from '@/lib/asset-validation';
import type { AnatomyModelMetadata } from '@/components/AnatomyModelViewer';

const AnatomyModelViewer = dynamic(
  () => import('@/components/AnatomyModelViewer').then((module) => module.AnatomyModelViewer),
  {
    ssr: false,
    loading: () => <div className="biolab-canvas-error">Loading 3D anatomy viewer…</div>,
  }
);

export default function BuiltInAnatomyLibrary({
  onExplainAsset,
}: {
  onExplainAsset: (asset: BuiltInAnatomyAsset) => void;
}) {
  const [systemFilter, setSystemFilter] = useState<BodySystemId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(BUILT_IN_ANATOMY_ASSETS[0]?.id ?? 'heart-hra');
  const [showAttribution, setShowAttribution] = useState(false);
  const [liveMeta, setLiveMeta] = useState<AnatomyModelMetadata | null>(null);

  const visibleAssets = useMemo(
    () => filterBuiltInAssets(search, systemFilter),
    [search, systemFilter]
  );

  const selectedAsset = useMemo(
    () =>
      BUILT_IN_ANATOMY_ASSETS.find((asset) => asset.id === selectedId) ??
      visibleAssets[0] ??
      BUILT_IN_ANATOMY_ASSETS[0],
    [selectedId, visibleAssets]
  );

  const systemCounts = useMemo(() => {
    const counts: Record<string, number> = { all: BUILT_IN_ANATOMY_ASSETS.length };
    for (const sys of BODY_SYSTEMS) {
      counts[sys.id] = BUILT_IN_ANATOMY_ASSETS.filter((a) => a.bodySystem === sys.id).length;
    }
    return counts;
  }, []);

  const handleSelectAsset = (id: string) => {
    setSelectedId(id);
    setLiveMeta(null);
  };

  return (
    <section className="card builtin-anatomy-section" id="builtin-anatomy-library">
      <div className="cardhead">
        <div>
          <div className="cardtitle">
            <Layers size={15} aria-hidden="true" /> Built-in Anatomy Library
          </div>
          <div className="sub tiny">
            {ANATOMY_MANIFEST.totalModels} verified CC BY 4.0 anatomical GLB models packaged locally for offline study ({formatBytes(ANATOMY_MANIFEST.totalOptimizedBytes)} total — only the selected model loads into memory).
          </div>
        </div>
        <span className="tag ok-pill">
          <CheckCircle2 size={12} aria-hidden="true" /> Works offline · No API key required
        </span>
      </div>

      <div className="builtin-toolbar">
        <div className="asset-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            className="input"
            aria-label="Search built-in anatomy models"
            placeholder="Search by organ, vessel, system, component, or UBERON ID"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="asset-filters" role="group" aria-label="Filter built-in models by body system">
          <button
            type="button"
            className={`tag ${systemFilter === 'all' ? 'active-filter' : ''}`}
            aria-pressed={systemFilter === 'all'}
            onClick={() => setSystemFilter('all')}
          >
            All ({systemCounts.all})
          </button>
          {BODY_SYSTEMS.map((sys) => (
            <button
              key={sys.id}
              type="button"
              className={`tag ${systemFilter === sys.id ? 'active-filter' : ''}`}
              aria-pressed={systemFilter === sys.id}
              onClick={() => setSystemFilter(sys.id)}
            >
              {sys.label} ({systemCounts[sys.id]})
            </button>
          ))}
        </div>
      </div>

      <div className="builtin-catalog-grid" aria-label="Curated 3D anatomy models">
        {visibleAssets.length === 0 ? (
          <div className="emptylist" style={{ gridColumn: '1 / -1' }}>
            <Box size={16} aria-hidden="true" />
            <span>No built-in models match &ldquo;{search}&rdquo;. Try another anatomical name or system.</span>
          </div>
        ) : (
          visibleAssets.map((asset) => {
            const isSelected = selectedAsset?.id === asset.id;
            return (
              <button
                key={asset.id}
                type="button"
                className={`builtin-model-card ${isSelected ? 'selected' : ''}`}
                aria-pressed={isSelected}
                onClick={() => handleSelectAsset(asset.id)}
              >
                <div className="builtin-card-top">
                  <span className="builtin-system-label">{asset.bodySystem}</span>
                  <span className="mono-meta">{formatBytes(asset.optimizedFileSize)}</span>
                </div>
                <strong>{asset.name}</strong>
                <span className="builtin-card-meta">
                  {asset.availableComponents.length === 1
                    ? 'Single mesh'
                    : `${asset.availableComponents.length} selectable parts`}{' '}
                  · {asset.license}
                </span>
              </button>
            );
          })
        )}
      </div>

      {selectedAsset && (
        <div className="builtin-viewer-panel">
          <div className="builtin-viewer-head">
            <div>
              <div className="eyebrow">{selectedAsset.category} · {selectedAsset.ontologyId}</div>
              <h3>{selectedAsset.name}</h3>
              <p className="sub">{selectedAsset.description}</p>
            </div>
            <div className="labactions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setShowAttribution((old) => !old)}
                aria-expanded={showAttribution}
              >
                <ShieldCheck size={14} aria-hidden="true" />{' '}
                {showAttribution ? 'Hide license & details' : 'Source & license'}
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={() => onExplainAsset(selectedAsset)}
              >
                Explain this model
              </button>
            </div>
          </div>

          <AnatomyModelViewer
            modelUrl={selectedAsset.modelPath}
            provenanceNote={`Bundled CC BY 4.0 educational asset from ${selectedAsset.sourceName}. Structure names come from the source dataset; not independently clinically validated.`}
            onMetadata={setLiveMeta}
          />

          <div className="builtin-meta-strip">
            <div>
              <span>LICENSE</span>
              <b>{selectedAsset.license}</b>
            </div>
            <div>
              <span>FILE SIZE</span>
              <b>{formatBytes(selectedAsset.optimizedFileSize)}</b>
            </div>
            <div>
              <span>COMPONENTS</span>
              <b>{selectedAsset.availableComponents.length}</b>
            </div>
            <div>
              <span>TRIANGLES</span>
              <b>{(liveMeta?.triangleCount ?? selectedAsset.triangleCount).toLocaleString()}</b>
            </div>
            <div>
              <span>UNITS</span>
              <b>{selectedAsset.units.split('(')[0].trim()}</b>
            </div>
          </div>

          {showAttribution && (
            <div className="builtin-attribution-box" role="region" aria-label="Model provenance and licensing">
              <p>
                <b>Source:</b> {selectedAsset.sourceName}{' '}
                <a href={selectedAsset.sourceUrl} target="_blank" rel="noreferrer">
                  View original record <ExternalLink size={11} aria-hidden="true" />
                </a>
              </p>
              <p>
                <b>Creator(s):</b> {selectedAsset.author}
              </p>
              <p>
                <b>License:</b>{' '}
                <a href={selectedAsset.licenseUrl} target="_blank" rel="noreferrer">
                  {selectedAsset.license}
                </a>{' '}
                (redistribution &amp; modification permitted; attribution required; no share-alike restriction)
              </p>
              <p>
                <b>Attribution:</b> {selectedAsset.attributionText}
              </p>
              <p>
                <b>Modifications:</b> {selectedAsset.modifications}
              </p>
              <p>
                <b>Coordinate system:</b> {selectedAsset.coordinateSystem} · <b>Original size:</b>{' '}
                {formatBytes(selectedAsset.originalFileSize)} · <b>Bundled size:</b>{' '}
                {formatBytes(selectedAsset.optimizedFileSize)}
              </p>
              <p>
                <b>Educational limitations:</b> {selectedAsset.limitations}
              </p>
              {selectedAsset.availableComponents.length > 1 && (
                <p>
                  <b>Included selectable structures:</b>{' '}
                  {selectedAsset.availableComponents.map(formatComponentLabel).join(', ')}.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
