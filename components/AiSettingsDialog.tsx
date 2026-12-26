'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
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
  getFreeHostedModels,
  getSelfHostedModels,
  getUnavailableModels,
  NVIDIA_API_KEYS_URL,
  NVIDIA_CATALOG_URL,
} from '@/lib/nvidia-models';
import type { AiTestSummary, CredentialState } from '@/lib/ai-settings-store';
import { useAiSettings } from '@/components/AiSettingsContext';

function stateLabel(state: CredentialState): { text: string; tone: 'ok' | 'warn' | 'bad' | 'neutral' } {
  switch (state) {
    case 'saving':
      return { text: 'Saving…', tone: 'neutral' };
    case 'configured_locally':
      return { text: 'Configured locally', tone: 'warn' };
    case 'connection_verified':
      return { text: 'Connection verified', tone: 'ok' };
    case 'connection_failed':
      return { text: 'Connection failed', tone: 'bad' };
    default:
      return { text: 'Not configured', tone: 'neutral' };
  }
}

function verificationText(level?: AiTestSummary['verificationLevel']): string {
  if (level === 'live-chat') return 'Live chat completion verified';
  if (level === 'key-verified') return 'API key verified against catalog';
  if (level === 'self-hosted-health') return 'Self-hosted health endpoint ready';
  return '';
}

export default function AiSettingsDialog() {
  const {
    settings,
    credentialState,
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
  const [selfHosted3dUrl, setSelfHosted3dUrl] = useState(settings.selfHosted3dUrl);
  const [busy, setBusy] = useState<'idle' | 'saving' | 'testing' | 'removing' | 'resetting'>('idle');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [testResult, setTestResult] = useState<AiTestSummary | null>(settings.lastTest);

  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  const freeChatModels = useMemo(() => getFreeHostedModels('chat'), []);
  const freeTutorModels = useMemo(() => getFreeHostedModels('tutor'), []);
  const selfHostedModels = useMemo(() => getSelfHostedModels(), []);
  const unavailableModels = useMemo(() => getUnavailableModels(), []);

  // Only initialize draft fields when transitioning from closed -> open so background
  // settings updates (e.g. persisting a test result) never wipe the user's unsaved key input.
  useEffect(() => {
    if (dialogOpen && !wasOpenRef.current) {
      returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setKeyDraft('');
      setShowKey(false);
      setLanguageModel(settings.languageModel);
      setTutorModel(settings.tutorModel);
      setSelfHosted3dUrl(settings.selfHosted3dUrl);
      setTestResult(settings.lastTest);
      setNotice('');
      setError('');
      setTimeout(() => dialogRef.current?.focus(), 0);
    }
    if (!dialogOpen && wasOpenRef.current) {
      returnFocusRef.current?.focus?.();
    }
    wasOpenRef.current = dialogOpen;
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
  const badge = stateLabel(credentialState);

  async function handleSave() {
    setBusy('saving');
    setError('');
    setNotice('');
    try {
      const trimmedKey = keyDraft.trim();
      let savedNewKey = false;
      if (trimmedKey) {
        await saveKey(trimmedKey);
        setKeyDraft('');
        setShowKey(false);
        setTestResult(null);
        savedNewKey = true;
      }
      await savePreferences({
        setupDismissed: true,
        languageModel,
        tutorModel,
        imageModel: '',
        model3d: selfHosted3dUrl.trim() ? 'microsoft/trellis.2' : '',
        selfHosted3dUrl: selfHosted3dUrl.trim(),
      });
      setNotice(
        savedNewKey
          ? 'API key encrypted locally and verified in IndexedDB. Click "Test connection" to verify live access.'
          : 'Model preferences saved locally in this browser.'
      );
      if (isFirstLaunch && savedNewKey) {
        setTimeout(() => closeDialog(), 600);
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
      setSelfHosted3dUrl('');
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
            <div className="eyebrow">NVIDIA NIM · Free Hosted Endpoints Only</div>
            <h2 id="ai-settings-title">
              {isFirstLaunch ? 'Configure NVIDIA NIM AI (optional)' : 'AI Settings & Verified Models'}
            </h2>
            <p id="ai-settings-desc" className="sub tiny">
              Every user supplies their own NVIDIA NIM key. You can skip AI setup and use every imaging, anatomy,
              pharmacology, molecular, and flow workspace locally.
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
          {(storageError || settings.credentialError) && (
            <div className="validation bad">{storageError || settings.credentialError}</div>
          )}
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
                <div className="status-row">
                  <span className={`status-pill ${badge.tone}`}>{badge.text}</span>
                  {settings.isConfigured && settings.maskedHint && (
                    <span className="mono-meta">Saved: {settings.maskedHint}</span>
                  )}
                  {settings.keyUpdatedAt && (
                    <span className="sub tiny">
                      Updated {new Date(settings.keyUpdatedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <a
                className="button secondary compact"
                href={NVIDIA_API_KEYS_URL}
                target="_blank"
                rel="noreferrer"
              >
                Get free API key <ExternalLink size={12} aria-hidden="true" />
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
                with Web Crypto AES-GCM and a non-extractable device key, and verified immediately after saving. Never
                stored in localStorage or server databases. Browser-side storage cannot protect against active XSS or a
                compromised device. Free trial endpoints enforce rate limits and may log prompts under NVIDIA trial terms.
              </div>
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-head">
              <div>
                <h3>1. Free NVIDIA hosted endpoints (selectable)</h3>
                <p className="sub tiny">
                  Verified present in NVIDIA&apos;s live <code>/v1/models</code> catalog on 2026-12-26. Saving a key does
                  not guarantee live access until tested.
                </p>
              </div>
              <a
                className="text-button"
                href={NVIDIA_CATALOG_URL}
                target="_blank"
                rel="noreferrer"
              >
                NVIDIA model catalog <ExternalLink size={11} aria-hidden="true" />
              </a>
            </div>

            <div className="settings-grid">
              <label className="expfield">
                Language model
                <select value={languageModel} onChange={(event) => setLanguageModel(event.target.value)}>
                  {freeChatModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.displayName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="expfield">
                Learning tutor model
                <select value={tutorModel} onChange={(event) => setTutorModel(event.target.value)}>
                  {freeTutorModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.displayName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="model-card-grid two-col">
              {freeTutorModels.map((model) => (
                <article className="model-card" key={model.id}>
                  <div className="model-card-head">
                    <b>{model.displayName}</b>
                    <span className="availability-badge hosted">{model.availabilityLabel}</span>
                  </div>
                  <p className="sub tiny">{model.description}</p>
                  <div className="model-meta">
                    <span>ID: {model.id}</span>
                    <span>Tasks: {model.tasks.join(', ')}</span>
                    <span>Verified in live catalog: {model.lastVerified}</span>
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
                      Model page <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="settings-section">
            <h3>2. Downloadable / self-hosted NIM models (optional)</h3>
            <p className="sub tiny">
              These models do not have free NVIDIA-hosted serverless endpoints. They are only usable if you run the
              container on your own GPU.
            </p>
            {selfHostedModels.map((model) => (
              <article className="model-card" key={model.id}>
                <div className="model-card-head">
                  <b>{model.displayName}</b>
                  <span className="availability-badge self-hosted">{model.availabilityLabel}</span>
                </div>
                <p className="sub tiny">{model.unavailableReason || model.description}</p>
                <label className="expfield" style={{ marginTop: 4 }}>
                  Optional self-hosted endpoint URL
                  <input
                    type="url"
                    className="input"
                    placeholder="https://your-nim-host.example.com or http://localhost:8000"
                    value={selfHosted3dUrl}
                    onChange={(event) => setSelfHosted3dUrl(event.target.value)}
                  />
                </label>
                <div className="model-card-actions">
                  <button
                    type="button"
                    className="button secondary compact"
                    disabled={busy !== 'idle' || !selfHosted3dUrl.trim()}
                    onClick={() => void handleTest(model.id)}
                  >
                    Test self-hosted health
                  </button>
                  <a href={model.catalogUrl} target="_blank" rel="noreferrer" className="text-button">
                    Deployment docs <ExternalLink size={11} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </section>

          <section className="settings-section">
            <h3>3. Unavailable / disabled models</h3>
            <p className="sub tiny">
              Disabled in VASCULAB because they are not currently available as free NVIDIA-hosted endpoints.
            </p>
            <div className="model-card-grid">
              {unavailableModels.map((model) => (
                <article className="model-card unavailable" key={model.id}>
                  <div className="model-card-head">
                    <b>{model.displayName}</b>
                    <span className="availability-badge unavailable-badge">{model.availabilityLabel}</span>
                  </div>
                  <p className="sub tiny">{model.unavailableReason}</p>
                  <div className="model-meta">
                    <span>ID: {model.id}</span>
                    <span>Checked: {model.lastVerified}</span>
                  </div>
                  <a href={model.catalogUrl} target="_blank" rel="noreferrer" className="text-button">
                    Official page <ExternalLink size={11} aria-hidden="true" />
                  </a>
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
                <strong>{testResult.ok ? 'Connection verified' : 'Connection test failed'}</strong>
                {typeof testResult.httpStatus === 'number' && (
                  <span className="mono-meta">HTTP {testResult.httpStatus}</span>
                )}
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
              <AlertTriangle size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 6 }} />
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
                <Trash2 size={14} aria-hidden="true" /> Remove key
              </button>
            )}
            {!isFirstLaunch && (
              <button
                type="button"
                className="textdanger"
                disabled={busy !== 'idle'}
                onClick={() => void handleReset()}
              >
                <RotateCcw size={14} aria-hidden="true" /> Reset AI settings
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
