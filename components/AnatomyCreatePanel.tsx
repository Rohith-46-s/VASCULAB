'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Download,
  ExternalLink,
  ImagePlus,
  Loader2,
  Save,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AI_ANATOMY_DISCLAIMER,
  base64ToArrayBuffer,
  EDUCATION_3D_PROMPTS,
  formatBytes,
  validateGlbBuffer,
  validateReferenceImageMeta,
  validateStlBuffer,
} from '@/lib/asset-validation';
import { putAnatomyAsset, type AnatomyAssetRecord } from '@/lib/experiment-store';
import { getModelById } from '@/lib/nvidia-models';
import { useAiSettings } from '@/components/AiSettingsContext';
import type { AnatomyModelMetadata } from '@/components/AnatomyModelViewer';

const AnatomyModelViewer = dynamic(
  () => import('@/components/AnatomyModelViewer').then((module) => module.AnatomyModelViewer),
  { ssr: false, loading: () => <div className="biolab-canvas-error">Loading 3D preview…</div> }
);

type CreateMode = 'text-to-3d' | 'image-to-3d';

type GeneratedAsset = {
  data: ArrayBuffer;
  file: File;
  format: 'glb' | 'stl';
  byteLength: number;
  modelId: string;
  modelName: string;
  mode: CreateMode;
  prompt: string | null;
  disclaimer: string;
  createdAt: string;
};

export default function AnatomyCreatePanel({
  onAssetSaved,
}: {
  onAssetSaved: (asset: AnatomyAssetRecord) => void;
}) {
  const { settings, openSettings, getApiKey } = useAiSettings();
  const [mode, setMode] = useState<CreateMode>('text-to-3d');
  const [prompt, setPrompt] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [dragging, setDragging] = useState(false);

  const [seed, setSeed] = useState('');
  const [ssSteps, setSsSteps] = useState(12);
  const [slatSteps, setSlatSteps] = useState(12);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [generated, setGenerated] = useState<GeneratedAsset | null>(null);
  const [assetName, setAssetName] = useState('');
  const [assetNotes, setAssetNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [metadata, setMetadata] = useState<AnatomyModelMetadata | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const trellis = getModelById('microsoft/trellis');
  const trellis2 = getModelById('microsoft/trellis.2');
  const hasSelfHostedUrl = Boolean(settings.selfHosted3dUrl.trim());
  const canGenerateSelfHosted = mode === 'image-to-3d' && hasSelfHostedUrl;

  useEffect(() => () => abortRef.current?.abort(), []);

  function acceptImageFile(file: File | undefined) {
    if (!file) return;
    setError('');
    const check = validateReferenceImageMeta({ type: file.type, size: file.size, name: file.name });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageFile(file);
        setImageDataUrl(reader.result);
      } else {
        setError('Could not read the selected image.');
      }
    };
    reader.onerror = () => setError('Could not read the selected image.');
    reader.readAsDataURL(file);
  }

  function clearImage() {
    setImageFile(null);
    setImageDataUrl('');
  }

  async function generateSelfHosted() {
    if (!canGenerateSelfHosted || busy) return;
    setError('');
    setNotice('');
    if (!imageDataUrl) {
      setError('Select a PNG, JPEG, or WebP reference image first.');
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setMetadata(null);

    try {
      const apiKey = await getApiKey();
      const headers: Record<string, string> = { 'content-type': 'application/json' };
      if (apiKey) headers['x-nvidia-api-key'] = apiKey;

      const parsedSeed = seed.trim() ? Number(seed.trim()) : undefined;
      if (parsedSeed !== undefined && (!Number.isInteger(parsedSeed) || parsedSeed < 0)) {
        throw new Error('Seed must be a non-negative whole number.');
      }

      const response = await fetch('/api/nim/generate-3d', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          modelId: 'microsoft/trellis.2',
          mode: 'image-to-3d',
          imageDataUrl,
          selfHostedUrl: settings.selfHosted3dUrl.trim(),
          options: {
            outputFormat: 'glb',
            ssSamplingSteps: ssSteps,
            slatSamplingSteps: slatSteps,
            ...(parsedSeed !== undefined ? { seed: parsedSeed } : {}),
          },
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        modelId?: string;
        modelName?: string;
        format?: 'glb' | 'stl';
        byteLength?: number;
        base64?: string;
        disclaimer?: string;
      };

      if (!response.ok || !data.ok || !data.base64) {
        throw new Error(data.error || `3D generation failed (HTTP ${response.status}).`);
      }

      const buffer = base64ToArrayBuffer(data.base64);
      const format = data.format === 'stl' ? 'stl' : 'glb';
      const check = format === 'glb' ? validateGlbBuffer(buffer) : validateStlBuffer(buffer);
      if (!check.ok) throw new Error(check.error);

      const slug =
        (imageFile?.name || 'anatomy-model')
          .toLowerCase()
          .replace(/\.[^.]+$/, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 42) || 'anatomy-model';
      const file = new File([buffer], `${slug}.${format}`, {
        type: format === 'glb' ? 'model/gltf-binary' : 'model/stl',
      });

      setGenerated({
        data: buffer,
        file,
        format,
        byteLength: buffer.byteLength,
        modelId: data.modelId || 'microsoft/trellis.2',
        modelName: data.modelName || 'Microsoft TRELLIS.2',
        mode: 'image-to-3d',
        prompt: null,
        disclaimer: data.disclaimer || AI_ANATOMY_DISCLAIMER,
        createdAt: new Date().toISOString(),
      });
      setAssetName(slug);
      setAssetNotes('');
      setNotice(`Validated ${format.toUpperCase()} asset received (${formatBytes(buffer.byteLength)}).`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setNotice('3D generation request cancelled.');
      } else {
        setError(err instanceof Error ? err.message : '3D generation failed.');
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  function downloadGenerated() {
    if (!generated) return;
    const blob = new Blob([generated.data], {
      type: generated.format === 'glb' ? 'model/gltf-binary' : 'model/stl',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanName = (assetName.trim() || 'vasculab-3d-asset')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-|-$/g, '');
    link.download = `${cleanName || 'vasculab-3d-asset'}.${generated.format}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function saveToLibrary() {
    if (!generated || saving) return;
    setSaving(true);
    setError('');
    try {
      const now = new Date().toISOString();
      const record: AnatomyAssetRecord = {
        id: crypto.randomUUID(),
        name: assetName.trim() || `${generated.modelName} asset`,
        notes: assetNotes.trim(),
        origin: 'generated',
        format: generated.format,
        byteLength: generated.byteLength,
        data: generated.data,
        thumbnailDataUrl: generated.mode === 'image-to-3d' && imageDataUrl ? imageDataUrl : null,
        modelId: generated.modelId,
        modelName: generated.modelName,
        inputMode: generated.mode,
        prompt: generated.prompt,
        sourceCitation: null,
        license: null,
        disclaimer: generated.disclaimer,
        createdAt: generated.createdAt,
        updatedAt: now,
      };
      await putAnatomyAsset(record);
      onAssetSaved(record);
      setNotice('Saved to My anatomy models in this browser.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save asset to local IndexedDB.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card anatomy-create-card" id="create-3d-model">
      <div className="cardhead">
        <div>
          <div className="cardtitle">
            <Sparkles size={15} aria-hidden="true" /> Create a 3D model
          </div>
          <div className="sub tiny">
            Generate educational 3D anatomy models with NVIDIA NIM when a free hosted or self-hosted endpoint is available.
          </div>
        </div>
        <button type="button" className="button secondary compact" onClick={openSettings}>
          <Settings2 size={13} aria-hidden="true" /> AI Settings
        </button>
      </div>

      <div className="create-tabs" role="tablist" aria-label="3D creation mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'text-to-3d'}
          className={mode === 'text-to-3d' ? 'active' : ''}
          onClick={() => {
            setMode('text-to-3d');
            setError('');
          }}
        >
          <Box size={14} aria-hidden="true" /> Text-to-3D
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'image-to-3d'}
          className={mode === 'image-to-3d' ? 'active' : ''}
          onClick={() => {
            setMode('image-to-3d');
            setError('');
          }}
        >
          <ImagePlus size={14} aria-hidden="true" /> Image-to-3D
        </button>
      </div>

      <div className="disclaimer-banner warn" role="note">
        <AlertTriangle size={16} aria-hidden="true" />
        <div style={{ flex: 1, minWidth: 220 }}>
          <strong>No free NVIDIA-hosted 3D generation endpoint is currently available.</strong>
          <div className="sub tiny" style={{ color: 'inherit', marginTop: 3 }}>
            {trellis?.unavailableReason}{' '}
            {hasSelfHostedUrl
              ? 'Your configured self-hosted Microsoft TRELLIS.2 URL can be used in the Image-to-3D tab.'
              : 'To generate models today, configure your own self-hosted Microsoft TRELLIS.2 GPU container in AI Settings, or use the optional GLB import below.'}
          </div>
        </div>
        <a
          href={trellis?.catalogUrl || 'https://build.nvidia.com/microsoft/trellis'}
          target="_blank"
          rel="noreferrer"
          className="button secondary compact"
        >
          Verify on NVIDIA Build <ExternalLink size={12} aria-hidden="true" />
        </a>
      </div>

      {mode === 'text-to-3d' ? (
        <div className="expfield" style={{ marginTop: 0 }}>
          <div className="prompt-label-row">
            <label htmlFor="anatomy-3d-prompt">Draft educational prompt (saved for when a free 3D endpoint becomes available)</label>
            <span className={`mono-meta ${prompt.length > 77 ? 'over-limit' : ''}`}>
              {prompt.length} / 77
            </span>
          </div>
          <textarea
            id="anatomy-3d-prompt"
            rows={2}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Describe an educational anatomical structure (max 77 characters for TRELLIS)…"
          />
          <div className="prompt-chips">
            {EDUCATION_3D_PROMPTS.map((suggestion) => (
              <button
                type="button"
                className="tag"
                key={suggestion}
                onClick={() => setPrompt(suggestion.slice(0, 77))}
              >
                {suggestion}
              </button>
            ))}
          </div>
          <div className="labactions">
            <button type="button" className="button" disabled>
              <Sparkles size={14} aria-hidden="true" /> Generate unavailable (no free 3D endpoint)
            </button>
            <span className="sub tiny">
              Text-to-3D is disabled rather than sending requests to an unavailable endpoint.
            </span>
          </div>
        </div>
      ) : (
        <div className="expfield" style={{ marginTop: 0 }}>
          <span>Reference image (PNG, JPEG, or WebP · max 10 MB)</span>
          {!imageDataUrl ? (
            <div
              className={`dropzone compact image-drop ${dragging ? 'dragging' : ''}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                acceptImageFile(event.dataTransfer.files?.[0]);
              }}
            >
              <ImagePlus size={22} aria-hidden="true" />
              <strong>Select a reference image for Image-to-3D</strong>
              <small>Only this chosen image would be sent to your self-hosted NIM. CT volumes and masks are never uploaded.</small>
              <label className="button secondary upload-btn" style={{ marginTop: 12 }}>
                Select reference image
                <input
                  type="file"
                  className="sr-only"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => {
                    acceptImageFile(event.target.files?.[0]);
                    event.currentTarget.value = '';
                  }}
                />
              </label>
            </div>
          ) : (
            <div className="image-preview-box">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageDataUrl} alt="Selected 3D reference" />
              <div className="image-preview-meta">
                <b>{imageFile?.name}</b>
                <span className="sub tiny">
                  {imageFile?.type} · {formatBytes(imageFile?.size ?? 0)}
                </span>
                <button type="button" className="textdanger" onClick={clearImage}>
                  <Trash2 size={13} aria-hidden="true" /> Remove image
                </button>
              </div>
            </div>
          )}

          {hasSelfHostedUrl && (
            <details className="create-advanced">
              <summary>Self-hosted TRELLIS.2 options</summary>
              <div className="scenario-grid">
                <label className="expfield">
                  Seed (optional)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Random"
                    value={seed}
                    onChange={(event) => setSeed(event.target.value)}
                  />
                </label>
                <label className="expfield">
                  Structure sampling steps ({ssSteps})
                  <input
                    type="range"
                    min="4"
                    max="50"
                    step="1"
                    value={ssSteps}
                    onChange={(event) => setSsSteps(Number(event.target.value))}
                  />
                </label>
                <label className="expfield">
                  Latent sampling steps ({slatSteps})
                  <input
                    type="range"
                    min="4"
                    max="50"
                    step="1"
                    value={slatSteps}
                    onChange={(event) => setSlatSteps(Number(event.target.value))}
                  />
                </label>
              </div>
            </details>
          )}

          <div className="labactions">
            {busy ? (
              <button
                type="button"
                className="button secondary"
                onClick={() => abortRef.current?.abort()}
              >
                <X size={14} aria-hidden="true" /> Cancel generation
              </button>
            ) : (
              <button
                type="button"
                className="button"
                disabled={!canGenerateSelfHosted}
                onClick={() => void generateSelfHosted()}
              >
                <Sparkles size={14} aria-hidden="true" />
                {canGenerateSelfHosted
                  ? `Generate via self-hosted ${trellis2?.displayName || 'TRELLIS.2'}`
                  : 'Generate unavailable (configure self-hosted NIM)'}
              </button>
            )}
            {!hasSelfHostedUrl && (
              <button type="button" className="button secondary compact" onClick={openSettings}>
                Configure self-hosted URL
              </button>
            )}
            {busy && (
              <span className="busy-inline" role="status">
                <Loader2 size={14} className="spin" aria-hidden="true" />
                Waiting for self-hosted NIM response…
              </span>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="validation bad" role="alert">
          <strong>Generation error:</strong> {error}
        </div>
      )}
      {notice && !error && (
        <div className="validation ok" role="status">
          {notice}
        </div>
      )}

      {generated && (
        <div className="generated-preview">
          <div className="disclaimer-banner warn" role="note">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>{generated.disclaimer}</span>
          </div>

          <div className="meta">
            <div className="metaitem">
              <span>MODEL</span>
              <b>{generated.modelName}</b>
            </div>
            <div className="metaitem">
              <span>FORMAT · SIZE</span>
              <b>
                {generated.format.toUpperCase()} · {formatBytes(generated.byteLength)}
              </b>
            </div>
            <div className="metaitem">
              <span>MESH METRICS</span>
              <b>
                {metadata
                  ? `${metadata.meshCount} mesh · ${metadata.triangleCount.toLocaleString()} tris`
                  : 'Reading…'}
              </b>
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <AnatomyModelViewer file={generated.file} onMetadata={setMetadata} />
            {metadata && (
              <p className="sub tiny" style={{ marginTop: 8 }}>
                Vertices: {metadata.vertexCount.toLocaleString()} · Bounds:{' '}
                {metadata.bounds.map((v) => v.toFixed(2)).join(' × ')} model units
              </p>
            )}
          </div>

          <div className="create-save-grid">
            <label className="expfield">
              Asset name
              <input
                value={assetName}
                maxLength={120}
                onChange={(event) => setAssetName(event.target.value)}
                placeholder="Name for local library"
              />
            </label>
            <label className="expfield">
              Educational notes (optional)
              <input
                value={assetNotes}
                maxLength={500}
                onChange={(event) => setAssetNotes(event.target.value)}
                placeholder="e.g., Used for chamber orientation practice"
              />
            </label>
          </div>

          <div className="labactions">
            <button type="button" className="button" disabled={saving} onClick={() => void saveToLibrary()}>
              <Save size={14} aria-hidden="true" /> {saving ? 'Saving…' : 'Save to My anatomy models'}
            </button>
            <button type="button" className="button secondary" onClick={downloadGenerated}>
              <Download size={14} aria-hidden="true" /> Download {generated.format.toUpperCase()}
            </button>
          </div>
        </div>
      )}

      <p className="disclaimer">
        Privacy: Local CT volumes, segmentation masks, and saved medical files are never sent to NVIDIA. Only an
        explicitly chosen prompt or reference image would be sent when a supported endpoint is configured.
      </p>
    </section>
  );
}
