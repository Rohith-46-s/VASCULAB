'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Download,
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
import { getModelsForTask } from '@/lib/nvidia-models';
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
  const [modelId, setModelId] = useState(settings.model3d);
  const [prompt, setPrompt] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [dragging, setDragging] = useState(false);

  const [outputFormat, setOutputFormat] = useState<'glb' | 'stl'>('glb');
  const [seed, setSeed] = useState('');
  const [ssSteps, setSsSteps] = useState(25);
  const [slatSteps, setSlatSteps] = useState(25);
  const [ssCfgScale, setSsCfgScale] = useState(7.5);
  const [slatCfgScale, setSlatCfgScale] = useState(3);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [generated, setGenerated] = useState<GeneratedAsset | null>(null);
  const [assetName, setAssetName] = useState('');
  const [assetNotes, setAssetNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [metadata, setMetadata] = useState<AnatomyModelMetadata | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const compatibleModels = useMemo(() => getModelsForTask(mode), [mode]);
  const selectedModel = compatibleModels.find((m) => m.id === modelId) ?? compatibleModels[0];

  useEffect(() => {
    if (!compatibleModels.some((m) => m.id === modelId) && compatibleModels[0]) {
      setModelId(compatibleModels[0].id);
    }
  }, [compatibleModels, modelId]);

  useEffect(() => {
    const allowedFormats = selectedModel?.limits?.outputFormats ?? ['glb'];
    if (!allowedFormats.includes(outputFormat)) {
      setOutputFormat(allowedFormats[0]);
    }
    if (selectedModel?.limits?.defaultSamplingSteps) {
      setSsSteps(selectedModel.limits.defaultSamplingSteps);
      setSlatSteps(selectedModel.limits.defaultSamplingSteps);
    }
  }, [selectedModel, outputFormat]);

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

  const maxPromptChars = selectedModel?.limits?.maxPromptChars ?? 77;
  const requiresSelfHostedUrl = selectedModel?.availability === 'self-hosted-nim';
  const missingHostedKey = !requiresSelfHostedUrl && !settings.isConfigured;
  const missingSelfHostedUrl = requiresSelfHostedUrl && !settings.selfHosted3dUrl.trim();

  async function generate() {
    if (!selectedModel || busy) return;
    setError('');
    setNotice('');

    if (mode === 'text-to-3d') {
      const trimmed = prompt.trim();
      if (!trimmed) {
        setError('Enter a short educational prompt or pick one of the suggestions below.');
        return;
      }
      if (trimmed.length > maxPromptChars) {
        setError(`Prompt exceeds the ${maxPromptChars}-character limit for ${selectedModel.displayName}.`);
        return;
      }
    } else if (!imageDataUrl) {
      setError('Select a PNG, JPEG, or WebP reference image first.');
      return;
    }

    if (missingSelfHostedUrl) {
      setError(`Configure the self-hosted NIM endpoint URL for ${selectedModel.displayName} in AI Settings.`);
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

      const optionsPayload: Record<string, unknown> = {
        outputFormat,
        ssSamplingSteps: ssSteps,
        slatSamplingSteps: slatSteps,
      };
      if (parsedSeed !== undefined) optionsPayload.seed = parsedSeed;
      if (selectedModel.id === 'microsoft/trellis') {
        optionsPayload.ssCfgScale = ssCfgScale;
        optionsPayload.slatCfgScale = slatCfgScale;
      }

      const payload: Record<string, unknown> = {
        modelId: selectedModel.id,
        mode,
        options: optionsPayload,
      };
      if (mode === 'text-to-3d') payload.prompt = prompt.trim();
      else payload.imageDataUrl = imageDataUrl;
      if (requiresSelfHostedUrl) {
        payload.selfHostedUrl = settings.selfHosted3dUrl.trim();
      }

      const response = await fetch('/api/nim/generate-3d', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify(payload),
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
      if (!check.ok) {
        throw new Error(check.error);
      }

      const mime = format === 'glb' ? 'model/gltf-binary' : 'model/stl';
      const slug = (mode === 'text-to-3d' ? prompt.trim() : imageFile?.name || 'anatomy-model')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 42) || 'anatomy-model';
      const file = new File([buffer], `${slug}.${format}`, { type: mime });
      const createdAt = new Date().toISOString();

      setGenerated({
        data: buffer,
        file,
        format,
        byteLength: buffer.byteLength,
        modelId: data.modelId || selectedModel.id,
        modelName: data.modelName || selectedModel.displayName,
        mode,
        prompt: mode === 'text-to-3d' ? prompt.trim() : null,
        disclaimer: data.disclaimer || AI_ANATOMY_DISCLAIMER,
        createdAt,
      });
      setAssetName(
        mode === 'text-to-3d'
          ? prompt.trim().slice(0, 64)
          : (imageFile?.name || 'Reference image model').replace(/\.[^.]+$/, '').slice(0, 64)
      );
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
      setNotice('Saved to your local Anatomy Lab asset library.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save asset to local IndexedDB.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card anatomy-create-card">
      <div className="cardhead">
        <div>
          <div className="cardtitle">
            <Sparkles size={15} aria-hidden="true" /> Create 3D Educational Model
          </div>
          <div className="sub tiny">
            Generate GLB or STL assets via NVIDIA NIM directly inside Anatomy Lab.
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

      {(missingHostedKey || missingSelfHostedUrl) && (
        <div className="disclaimer-banner info">
          <AlertTriangle size={15} aria-hidden="true" />
          <div>
            {missingSelfHostedUrl ? (
              <>
                <strong>Self-hosted NIM URL required:</strong> {selectedModel?.displayName} runs on a self-hosted
                GPU container. Enter its endpoint URL in AI Settings.
              </>
            ) : (
              <>
                <strong>NVIDIA NIM key not configured:</strong> Add your own API key in AI Settings to generate 3D
                models. If a server environment key is already configured, generation will still work.
              </>
            )}
          </div>
          <button type="button" className="button secondary compact" onClick={openSettings}>
            Open AI Settings
          </button>
        </div>
      )}

      <div className="create-form-grid">
        <label className="expfield">
          Compatible 3D model
          <select value={selectedModel?.id ?? ''} onChange={(event) => setModelId(event.target.value)}>
            {compatibleModels.map((model) => (
              <option key={model.id} value={model.id}>
                {model.displayName} · {model.availabilityLabel}
              </option>
            ))}
          </select>
        </label>

        <div className="create-model-meta">
          <span
            className={`availability-badge ${
              selectedModel?.availability === 'hosted-api' ? 'hosted' : 'self-hosted'
            }`}
          >
            {selectedModel?.availabilityLabel ?? 'Unavailable'}
          </span>
          <span className="sub tiny">{selectedModel?.description}</span>
        </div>
      </div>

      {mode === 'text-to-3d' ? (
        <div className="expfield">
          <div className="prompt-label-row">
            <label htmlFor="anatomy-3d-prompt">Educational model prompt</label>
            <span className={`mono-meta ${prompt.length > maxPromptChars ? 'over-limit' : ''}`}>
              {prompt.length} / {maxPromptChars}
            </span>
          </div>
          <textarea
            id="anatomy-3d-prompt"
            rows={2}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Describe an educational anatomical or cellular structure…"
          />
          <div className="prompt-chips">
            {EDUCATION_3D_PROMPTS.map((suggestion) => (
              <button
                type="button"
                className="tag"
                key={suggestion}
                onClick={() => setPrompt(suggestion.slice(0, maxPromptChars))}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="expfield">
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
              <strong>Drop a reference image or browse</strong>
              <small>Only this selected image is sent to NVIDIA NIM. CT volumes and masks are never uploaded.</small>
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
        </div>
      )}

      <details className="create-advanced">
        <summary>Supported generation options</summary>
        <div className="scenario-grid">
          <label className="expfield">
            Output format
            <select
              value={outputFormat}
              onChange={(event) => setOutputFormat(event.target.value as 'glb' | 'stl')}
            >
              {(selectedModel?.limits?.outputFormats ?? ['glb']).map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt.toUpperCase()}
                </option>
              ))}
            </select>
          </label>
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
              min="5"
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
              min="5"
              max="50"
              step="1"
              value={slatSteps}
              onChange={(event) => setSlatSteps(Number(event.target.value))}
            />
          </label>
          {selectedModel?.id === 'microsoft/trellis' && (
            <>
              <label className="expfield">
                Structure CFG scale ({ssCfgScale.toFixed(1)})
                <input
                  type="range"
                  min="1"
                  max="12"
                  step="0.5"
                  value={ssCfgScale}
                  onChange={(event) => setSsCfgScale(Number(event.target.value))}
                />
              </label>
              <label className="expfield">
                Latent CFG scale ({slatCfgScale.toFixed(1)})
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="0.5"
                  value={slatCfgScale}
                  onChange={(event) => setSlatCfgScale(Number(event.target.value))}
                />
              </label>
            </>
          )}
        </div>
      </details>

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
          <button type="button" className="button" onClick={() => void generate()}>
            <Sparkles size={14} aria-hidden="true" /> Generate 3D model
          </button>
        )}
        {busy && (
          <span className="busy-inline" role="status">
            <Loader2 size={14} className="spin" aria-hidden="true" />
            Waiting for NVIDIA NIM response (no progress percentage reported by API)…
          </span>
        )}
      </div>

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
                  : generated.format === 'stl'
                    ? 'STL download only'
                    : 'Reading…'}
              </b>
            </div>
          </div>

          {generated.format === 'glb' ? (
            <div style={{ marginTop: 12 }}>
              <AnatomyModelViewer file={generated.file} onMetadata={setMetadata} />
              {metadata && (
                <p className="sub tiny" style={{ marginTop: 8 }}>
                  Vertices: {metadata.vertexCount.toLocaleString()} · Bounds:{' '}
                  {metadata.bounds.map((v) => v.toFixed(2)).join(' × ')} model units
                </p>
              )}
            </div>
          ) : (
            <div className="response">
              STL binary/ASCII structure verified. The interactive viewer renders GLB files; download this STL or
              save it to your local library for use in external CAD/3D printing tools.
            </div>
          )}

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
              <Save size={14} aria-hidden="true" /> {saving ? 'Saving…' : 'Save to local library'}
            </button>
            <button type="button" className="button secondary" onClick={downloadGenerated}>
              <Download size={14} aria-hidden="true" /> Download {generated.format.toUpperCase()}
            </button>
          </div>
        </div>
      )}

      <p className="disclaimer">
        Privacy: Only the prompt text or explicitly selected reference image is sent to NVIDIA NIM for 3D
        generation. Local CT volumes, segmentation masks, and saved medical files are never transmitted.
      </p>
    </section>
  );
}
