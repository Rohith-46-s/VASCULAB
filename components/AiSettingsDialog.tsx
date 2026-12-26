'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  getModelById,
  getModelsForTask,
  NVIDIA_API_KEYS_URL,
  type NimModelDefinition,
} from '@/lib/nvidia-models';
import type { AiTestSummary } from '@/lib/ai-settings-store';
import { useAiSettings } from '@/components/AiSettingsContext';

function unique3DModels(): NimModelDefinition[] {
  const map = new Map<string, NimModelDefinition>();
  for (const model of getModelsForTask('text-to-3d')) map.set(model.id, model);
  for (const model of getModelsForTask('image-to-3d')) map.set(model.id, model);
  return [...map.values()];
}

function verificationText(level?: AiTestSummary['verificationLevel']): string {
  if (level === 'live-chat') return 'Live inference verified';
  if (level === 'key-verified') return 'API key verified against catalog';
  if (level === 'self-hosted-health') return 'Self-hosted health endpoint ready';
  return '';
}

export default function AiSettingsDialog() {
  const {
    settings,
    storageError,
    dialogOpen,
    dialogMode,
    closeDialog,
    dismissFirstLaunch,
    saveKey,
    removeKey,
    savePreferences,
    resetAll,
    testConnection,
  } = useAiSettings();

  const [keyDraft, setKeyDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [languageModel, setLanguageModel] = useState(settings.languageModel);
  const [tutorModel, setTutorModel] = useState(settings.tutorModel);
  const [imageModel, setImageModel] = useState(settings.imageModel);
  const [model3d, setModel3d] = useState(settings.model3d);
  const [selfHosted3dUrl, setSelfHosted3dUrl] = useState(settings.selfHosted3dUrl);
  const [busy, setBusy] = useState<'idle' | 'saving' | 'testing' | 'removing' | 'resetting'>('idle');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [testResult, setTestResult] = useState<AiTestSummary | null>(settings.lastTest);

  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const chatModels = useMemo(() => getModelsForTask('chat'), []);
  const tutorModels = useMemo(() => getModelsForTask('tutor'), []);
  const imageModels = useMemo(() => getModelsForTask('image-generation'), []);
  const models3d = useMemo(() => unique3DModels(), []);
  const active3dModel = getModelById(model3d);
  const activeTutorModel = getModelById(tutorModel);
  const activeImageModel = getModelById(imageModel);

  useEffect(() => {
    if (!dialogOpen) return;
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setKeyDraft('');
    setShowKey(false);
    setLanguageModel(settings.languageModel);
    setTutorModel(settings.tutorModel);
    setImageModel(settings.imageModel);
    setModel3d(settings.model3d);
    setSelfHosted3dUrl(settings.selfHosted3dUrl);
    setTestResult(settings.lastTest);
    setNotice('');
    setError('');
    setTimeout(() => dialogRef.current?.focus(), 0);
    return () => {
      returnFocusRef.current?.focus?.();
    };
  }, [dialogOpen, settings]);

  useEffect(() => {
    if (!dialogOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (dialogMode === 'first-launch') void dismissFirstLaunch();
        else closeDialog();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialogOpen, dialogMode, closeDialog, dismissFirstLaunch]);

  if (!dialogOpen) return null;

  const isFirstLaunch = dialogMode === 'first-launch';

  async function handleSave() {
    setBusy('saving');
    setError('');
    setNotice('');
    try {
      const trimmedKey = keyDraft.trim();
      if (trimmedKey) {
        await saveKey(trimmedKey);
        setKeyDraft('');
        setShowKey(false);
      }
      await savePreferences({
        setupDismissed: true,
        languageModel,
        tutorModel,
        imageModel,
        model3d,
        selfHosted3dUrl: selfHosted3dUrl.trim(),
      });
      setNotice(
        trimmedKey
          ? 'NVIDIA NIM API key encrypted locally and model preferences saved.'
          : 'Model preferences saved in this browser.'
      );
      if (isFirstLaunch) {
        closeDialog();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save NVIDIA NIM settings.');
    } finally {
      setBusy('idle');
    }
  }

  async function handleTest(targetModelId: string) {
    setBusy('testing');
    setError('');
    setNotice('');
    try {
      const result = await testConnection(targetModelId, {
        apiKey: keyDraft.trim() || undefined,
        selfHostedUrl: selfHosted3dUrl.trim(),
        persistResult: true,
      });
      setTestResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection test failed.');
    } finally {
      setBusy('idle');
    }
  }

  async function handleRemoveKey() {
    setBusy('removing');
    setError('');
    setNotice('');
    try {
      await removeKey();
      setKeyDraft('');
      setTestResult(null);
      setNotice('Stored NVIDIA NIM API key removed from this browser.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove stored key.');
    } finally {
      setBusy('idle');
    }
  }

  async function handleReset() {
    setBusy('resetting');
    setError('');
    setNotice('');
    try {
      await resetAll();
      setKeyDraft('');
      setTestResult(null);
      setNotice('AI settings and encrypted key cleared. Defaults restored.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset AI settings.');
    } finally {
      setBusy('idle');
    }
  }

  function handleDismiss() {
    if (isFirstLaunch) void dismissFirstLaunch();
    else closeDialog();
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleDismiss();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-settings-title"
        aria-describedby="ai-settings-desc"
        tabIndex={-1}
      >
        <div className="modal-head">
          <div>
            <div className="eyebrow">NVIDIA NIM · Bring Your Own Key</div>
            <h2 id="ai-settings-title">
              {isFirstLaunch ? 'Configure NVIDIA NIM AI (optional)' : 'AI Settings & Model Registry'}
            </h2>
            <p id="ai-settings-desc" className="sub tiny">
              Every user supplies their own NVIDIA NIM API key. You can skip setup and use all imaging, anatomy,
              pharmacology, molecular, and flow labs without AI.
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Close AI settings"
            onClick={handleDismiss}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          {storageError && <div className="validation bad">{storageError}</div>}
          {!settings.cryptoAvailable && (
            <div className="validation bad">
              Web Crypto AES-GCM encryption is unavailable in this browser context. Open VASCULAB over HTTPS or
              localhost to store an API key securely.
            </div>
          )}

          <section className="settings-section">
            <div className="settings-section-head">
              <div>
                <h3>
                  <KeyRound size={15} aria-hidden="true" /> NVIDIA NIM API key
                </h3>
                <p className="sub tiny">
                  Status:{' '}
                  <strong>
                    {settings.isConfigured
                      ? `Configured (${settings.maskedHint})`
                      : 'Not configured'}
                  </strong>
                  {settings.keyUpdatedAt && (
                    <> · Updated {new Date(settings.keyUpdatedAt).toLocaleDateString()}</>
                  )}
                </p>
              </div>
              <a
                className="button secondary compact"
                href={NVIDIA_API_KEYS_URL}
                target="_blank"
                rel="noreferrer"
              >
                Get API key <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>

            <label className="expfield" htmlFor="nim-api-key-input">
              {settings.isConfigured ? 'Replace API key (leave blank to keep saved key)' : 'Enter NVIDIA NIM API key'}
              <div className="key-input-row">
                <input
                  id="nim-api-key-input"
                  type={showKey ? 'text' : 'password'}
                  className="input"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="nvapi-..."
                  value={keyDraft}
                  onChange={(event) => setKeyDraft(event.target.value)}
                />
                <button
                  type="button"
                  className="button secondary"
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  onClick={() => setShowKey((prev) => !prev)}
                >
                  {showKey ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                  {showKey ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <div className="settings-note">
              <ShieldCheck size={14} aria-hidden="true" />
              <div>
                <strong>Local-first encrypted storage:</strong> Saved keys are encrypted in this browser&apos;s IndexedDB
                using Web Crypto AES-GCM with a non-extractable device key and never stored in localStorage or server
                databases. Decrypted keys are sent only on demand for the specific NVIDIA NIM request. Browser-side
                storage does not protect against active XSS or a compromised device. NVIDIA applies its own rate limits,
                model availability, and terms of service.
              </div>
            </div>
          </section>

          <section className="settings-section">
            <h3>Model selection by task</h3>
            <p className="sub tiny">
              Models are grouped strictly by verified capabilities. A text model cannot perform image or 3D generation.
            </p>

            <div className="settings-grid">
              <label className="expfield">
                Language model
                <select value={languageModel} onChange={(event) => setLanguageModel(event.target.value)}>
                  {chatModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.displayName} ({model.availabilityLabel})
                    </option>
                  ))}
                </select>
              </label>

              <label className="expfield">
                Learning tutor model
                <select value={tutorModel} onChange={(event) => setTutorModel(event.target.value)}>
                  {tutorModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.displayName} ({model.availabilityLabel})
                    </option>
                  ))}
                </select>
              </label>

              <label className="expfield">
                Image generation model
                <select value={imageModel} onChange={(event) => setImageModel(event.target.value)}>
                  {imageModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.displayName} ({model.availabilityLabel})
                    </option>
                  ))}
                </select>
              </label>

              <label className="expfield">
                3D generation model
                <select value={model3d} onChange={(event) => setModel3d(event.target.value)}>
                  {models3d.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.displayName} ({model.availabilityLabel})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {active3dModel?.availability === 'self-hosted-nim' && (
              <label className="expfield">
                Self-hosted NIM endpoint URL (required for {active3dModel.displayName})
                <input
                  type="url"
                  className="input"
                  placeholder="https://your-nim-host.example.com or http://localhost:8000"
                  value={selfHosted3dUrl}
                  onChange={(event) => setSelfHosted3dUrl(event.target.value)}
                />
                <span className="sub tiny">
                  Use HTTPS for remote hosts. Plain HTTP is allowed only for loopback addresses (localhost / 127.0.0.1).
                </span>
              </label>
            )}

            <div className="model-card-grid">
              {[activeTutorModel, activeImageModel, active3dModel]
                .filter((m): m is NimModelDefinition => Boolean(m))
                .map((model) => (
                  <article className="model-card" key={model.id}>
                    <div className="model-card-head">
                      <b>{model.displayName}</b>
                      <span
                        className={`availability-badge ${
                          model.availability === 'hosted-api' ? 'hosted' : 'self-hosted'
                        }`}
                      >
                        {model.availabilityLabel}
                      </span>
                    </div>
                    <p className="sub tiny">{model.description}</p>
                    <div className="model-meta">
                      <span>Tasks: {model.tasks.join(', ')}</span>
                      <span>In: {model.inputModalities.join(', ')} → Out: {model.outputModalities.join(', ')}</span>
                      <span>Protocol: {model.protocol}</span>
                    </div>
                    <div className="model-card-actions">
                      <button
                        type="button"
                        className="button secondary compact"
                        disabled={busy !== 'idle'}
                        onClick={() => void handleTest(model.id)}
                      >
                        {busy === 'testing' ? <Loader2 size={12} className="spin" aria-hidden="true" /> : null}
                        Test connection
                      </button>
                      <a href={model.catalogUrl} target="_blank" rel="noreferrer" className="text-button">
                        NVIDIA catalog <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
            </div>
          </section>

          {testResult && (
            <div className={`validation ${testResult.ok ? 'ok' : 'bad'}`} role="status">
              <div className="test-result-head">
                {testResult.ok ? (
                  <CheckCircle2 size={15} aria-hidden="true" />
                ) : (
                  <XCircle size={15} aria-hidden="true" />
                )}
                <strong>{testResult.ok ? 'Connection check passed' : 'Connection check failed'}</strong>
                {typeof testResult.latencyMs === 'number' && (
                  <span className="mono-meta">{testResult.latencyMs} ms</span>
                )}
              </div>
              <p style={{ margin: '6px 0 0' }}>{testResult.message}</p>
              <div className="sub tiny" style={{ marginTop: 4 }}>
                Model: <code>{testResult.modelId}</code>
                {verificationText(testResult.verificationLevel) && (
                  <> · {verificationText(testResult.verificationLevel)}</>
                )}
                {testResult.code && !testResult.ok && <> · Code: {testResult.code}</>}
              </div>
            </div>
          )}

          {notice && (
            <div className="validation ok" role="status">
              {notice}
            </div>
          )}
          {error && (
            <div className="validation bad" role="alert">
              {error}
            </div>
          )}
        </div>

        <div className="modal-foot">
          <div className="modal-foot-left">
            {settings.isConfigured && (
              <button
                type="button"
                className="textdanger"
                disabled={busy !== 'idle'}
                onClick={() => void handleRemoveKey()}
              >
                <Trash2 size={14} aria-hidden="true" /> Remove stored key
              </button>
            )}
            {!isFirstLaunch && (
              <button
                type="button"
                className="textdanger"
                disabled={busy !== 'idle'}
                onClick={() => void handleReset()}
              >
                <RotateCcw size={14} aria-hidden="true" /> Reset AI configuration
              </button>
            )}
          </div>
          <div className="modal-foot-right">
            <button
              type="button"
              className="button secondary"
              disabled={busy !== 'idle'}
              onClick={handleDismiss}
            >
              {isFirstLaunch ? 'Skip for now' : 'Close'}
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={busy !== 'idle'}
              onClick={() => void handleTest(tutorModel)}
            >
              {busy === 'testing' ? 'Testing…' : 'Test connection'}
            </button>
            <button
              type="button"
              className="button"
              disabled={busy !== 'idle'}
              onClick={() => void handleSave()}
            >
              {busy === 'saving' ? 'Saving…' : 'Save configuration'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
