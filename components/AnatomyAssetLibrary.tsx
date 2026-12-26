'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Download,
  FolderOpen,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { formatBytes } from '@/lib/asset-validation';
import {
  deleteAnatomyAsset,
  listAnatomyAssets,
  updateAnatomyAsset,
  type AnatomyAssetOrigin,
  type AnatomyAssetRecord,
} from '@/lib/experiment-store';

type FilterOrigin = 'all' | AnatomyAssetOrigin;

export default function AnatomyAssetLibrary({
  refreshKey,
  onOpenAsset,
}: {
  refreshKey: number;
  onOpenAsset: (asset: AnatomyAssetRecord) => void;
}) {
  const [assets, setAssets] = useState<AnatomyAssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterOrigin>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNotes, setEditNotes] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    listAnatomyAssets()
      .then((rows) => {
        if (!active) return;
        setAssets(rows);
        setError('');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Local anatomy asset storage is unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return assets.filter((asset) => {
      if (filter !== 'all' && asset.origin !== filter) return false;
      if (!query) return true;
      return `${asset.name} ${asset.notes} ${asset.modelName ?? ''} ${asset.prompt ?? ''}`
        .toLowerCase()
        .includes(query);
    });
  }, [assets, search, filter]);

  function startEdit(asset: AnatomyAssetRecord) {
    setEditingId(asset.id);
    setEditName(asset.name);
    setEditNotes(asset.notes);
  }

  async function saveEdit(id: string) {
    try {
      const updated = await updateAnatomyAsset(id, { name: editName, notes: editNotes });
      setAssets((old) => old.map((item) => (item.id === id ? updated : item)));
      setEditingId(null);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update asset metadata.');
    }
  }

  async function removeAsset(id: string) {
    try {
      await deleteAnatomyAsset(id);
      setAssets((old) => old.filter((item) => item.id !== id));
      if (editingId === id) setEditingId(null);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete local asset.');
    }
  }

  function downloadAsset(asset: AnatomyAssetRecord) {
    const blob = new Blob([asset.data], {
      type: asset.format === 'glb' ? 'model/gltf-binary' : 'model/stl',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = asset.name
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-|-$/g, '') || 'vasculab-asset';
    link.download = `${slug}.${asset.format}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="card">
      <div className="cardhead">
        <div>
          <div className="cardtitle">
            <FolderOpen size={15} aria-hidden="true" /> Local Anatomy Asset Library
          </div>
          <div className="sub tiny">
            AI-generated and imported 3D assets saved locally in this browser&apos;s IndexedDB.
          </div>
        </div>
        <span className="tag">{assets.length} saved</span>
      </div>

      <div className="asset-toolbar">
        <div className="asset-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            className="input"
            aria-label="Search anatomy assets"
            placeholder="Search assets by name, notes, prompt, or model"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="asset-filters" role="group" aria-label="Filter assets by origin">
          {(['all', 'generated', 'imported', 'reference'] as const).map((key) => (
            <button
              key={key}
              type="button"
              className={`tag ${filter === key ? 'active-filter' : ''}`}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {key === 'all' ? 'All' : key[0].toUpperCase() + key.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="validation bad" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="emptylist" role="status">Loading saved 3D assets…</div>
      ) : filtered.length === 0 ? (
        <div className="emptylist">
          <Box size={16} aria-hidden="true" />
          <span>
            {assets.length === 0
              ? 'No 3D assets saved yet. Generate a model above or save an imported GLB file to keep it here.'
              : 'No saved assets match your search or filter.'}
          </span>
        </div>
      ) : (
        <div className="asset-grid">
          {filtered.map((asset) => (
            <article className="asset-card" key={asset.id}>
              <div className="asset-thumb">
                {asset.thumbnailDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={asset.thumbnailDataUrl} alt={`Reference for ${asset.name}`} />
                ) : (
                  <Box size={26} aria-hidden="true" />
                )}
                <span className={`origin-badge ${asset.origin}`}>{asset.origin}</span>
              </div>

              <div className="asset-body">
                {editingId === asset.id ? (
                  <div className="asset-edit-form">
                    <label className="expfield">
                      Name
                      <input
                        value={editName}
                        maxLength={120}
                        onChange={(event) => setEditName(event.target.value)}
                      />
                    </label>
                    <label className="expfield">
                      Notes
                      <textarea
                        rows={2}
                        value={editNotes}
                        maxLength={2000}
                        onChange={(event) => setEditNotes(event.target.value)}
                      />
                    </label>
                    <div className="labactions">
                      <button
                        type="button"
                        className="button compact"
                        onClick={() => void saveEdit(asset.id)}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="button secondary compact"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="asset-title-row">
                      <b>{asset.name}</b>
                      <span className="mono-meta">
                        {asset.format.toUpperCase()} · {formatBytes(asset.byteLength)}
                      </span>
                    </div>
                    <div className="sub tiny">
                      Saved {new Date(asset.createdAt).toLocaleString()}
                      {asset.modelName && <> · {asset.modelName}</>}
                    </div>
                    {asset.prompt && <p className="asset-prompt">&ldquo;{asset.prompt}&rdquo;</p>}
                    {asset.notes && <p className="asset-notes">{asset.notes}</p>}
                    {asset.sourceCitation && (
                      <div className="sub tiny">Source: {asset.sourceCitation}</div>
                    )}
                    {asset.license && <div className="sub tiny">License: {asset.license}</div>}
                    {asset.origin === 'generated' && asset.disclaimer && (
                      <div className="asset-disclaimer">
                        <AlertTriangle size={12} aria-hidden="true" />
                        <span>{asset.disclaimer}</span>
                      </div>
                    )}
                  </>
                )}

                {editingId !== asset.id && (
                  <div className="asset-actions">
                    {asset.format === 'glb' && (
                      <button
                        type="button"
                        className="button secondary compact"
                        onClick={() => onOpenAsset(asset)}
                      >
                        Open in viewer
                      </button>
                    )}
                    <button
                      type="button"
                      className="button secondary compact"
                      onClick={() => downloadAsset(asset)}
                    >
                      <Download size={12} aria-hidden="true" /> Download
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      aria-label={`Edit ${asset.name}`}
                      onClick={() => startEdit(asset)}
                    >
                      <Pencil size={12} aria-hidden="true" /> Rename / Notes
                    </button>
                    <button
                      type="button"
                      className="textdanger"
                      aria-label={`Delete ${asset.name}`}
                      onClick={() => void removeAsset(asset.id)}
                    >
                      <Trash2 size={12} aria-hidden="true" /> Delete
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
