'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_AI_PREFERENCES,
  getDecryptedApiKey,
  loadAiSettings,
  removeAiKey,
  resetAiSettings,
  saveAiKey,
  saveAiPreferences,
  type AiPreferences,
  type AiSettingsSnapshot,
  type AiTestSummary,
} from '@/lib/ai-settings-store';

export type DialogMode = 'first-launch' | 'settings';

export type ConnectionTestOptions = {
  apiKey?: string;
  selfHostedUrl?: string;
  persistResult?: boolean;
};

type AiSettingsContextValue = {
  settings: AiSettingsSnapshot;
  loading: boolean;
  storageError: string;
  dialogOpen: boolean;
  dialogMode: DialogMode;
  openSettings: () => void;
  closeDialog: () => void;
  dismissFirstLaunch: () => Promise<void>;
  saveKey: (apiKey: string) => Promise<void>;
  removeKey: () => Promise<void>;
  savePreferences: (patch: Partial<AiPreferences>) => Promise<void>;
  resetAll: () => Promise<void>;
  getApiKey: () => Promise<string | null>;
  testConnection: (modelId: string, options?: ConnectionTestOptions) => Promise<AiTestSummary>;
};

const INITIAL_SNAPSHOT: AiSettingsSnapshot = {
  ...DEFAULT_AI_PREFERENCES,
  isConfigured: false,
  maskedHint: '',
  keyUpdatedAt: null,
  cryptoAvailable: true,
};

const AiSettingsContext = createContext<AiSettingsContextValue | null>(null);

export function AiSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AiSettingsSnapshot>(INITIAL_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<DialogMode>('settings');

  useEffect(() => {
    let active = true;
    loadAiSettings()
      .then((snapshot) => {
        if (!active) return;
        setSettings(snapshot);
        setStorageError('');
        if (!snapshot.isConfigured && !snapshot.setupDismissed) {
          setDialogMode('first-launch');
          setDialogOpen(true);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setStorageError(
          error instanceof Error ? error.message : 'Local AI settings storage is unavailable in this browser.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openSettings = useCallback(() => {
    setDialogMode('settings');
    setDialogOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setDialogOpen(false);
  }, []);

  const dismissFirstLaunch = useCallback(async () => {
    setDialogOpen(false);
    try {
      const updated = await saveAiPreferences({ setupDismissed: true });
      setSettings(updated);
      setStorageError('');
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'Could not save setup preference.');
    }
  }, []);

  const saveKey = useCallback(async (apiKey: string) => {
    await saveAiKey(apiKey);
    const updated = await saveAiPreferences({ setupDismissed: true });
    setSettings(updated);
    setStorageError('');
  }, []);

  const removeKey = useCallback(async () => {
    const updated = await removeAiKey();
    setSettings(updated);
    setStorageError('');
  }, []);

  const savePreferences = useCallback(async (patch: Partial<AiPreferences>) => {
    const updated = await saveAiPreferences(patch);
    setSettings(updated);
    setStorageError('');
  }, []);

  const resetAll = useCallback(async () => {
    const updated = await resetAiSettings();
    setSettings(updated);
    setStorageError('');
  }, []);

  const getApiKey = useCallback(async () => {
    return getDecryptedApiKey();
  }, []);

  const testConnection = useCallback(
    async (modelId: string, options?: ConnectionTestOptions): Promise<AiTestSummary> => {
      const candidateKey = options?.apiKey?.trim() || (await getDecryptedApiKey()) || '';
      const selfHostedUrl =
        options?.selfHostedUrl !== undefined ? options.selfHostedUrl.trim() : settings.selfHosted3dUrl.trim();
      const headers: Record<string, string> = { 'content-type': 'application/json' };
      if (candidateKey) {
        headers['x-nvidia-api-key'] = candidateKey;
      }

      const testedAt = new Date().toISOString();
      let summary: AiTestSummary;

      try {
        const response = await fetch('/api/nim/test', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            modelId,
            ...(selfHostedUrl ? { selfHostedUrl } : {}),
          }),
        });
        const data = (await response.json()) as {
          ok?: boolean;
          code?: string;
          errorCode?: string;
          message?: string;
          error?: string;
          verificationLevel?: AiTestSummary['verificationLevel'];
          latencyMs?: number;
        };

        summary = {
          ok: Boolean(response.ok && data.ok),
          code: data.errorCode ?? data.code,
          message:
            data.message ||
            data.error ||
            (response.ok ? 'Connection test succeeded.' : `Connection test failed (HTTP ${response.status}).`),
          modelId,
          verificationLevel: data.verificationLevel ?? 'none',
          latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : undefined,
          testedAt,
        };
      } catch (error) {
        summary = {
          ok: false,
          code: 'network_error',
          message: error instanceof Error ? error.message : 'Network error while testing NVIDIA NIM connection.',
          modelId,
          verificationLevel: 'none',
          testedAt,
        };
      }

      if (options?.persistResult !== false) {
        try {
          const updated = await saveAiPreferences({ lastTest: summary });
          setSettings(updated);
        } catch {
          // Non-fatal: still return the live test result to the caller.
        }
      }

      return summary;
    },
    [settings.selfHosted3dUrl]
  );

  const value = useMemo<AiSettingsContextValue>(
    () => ({
      settings,
      loading,
      storageError,
      dialogOpen,
      dialogMode,
      openSettings,
      closeDialog,
      dismissFirstLaunch,
      saveKey,
      removeKey,
      savePreferences,
      resetAll,
      getApiKey,
      testConnection,
    }),
    [
      settings,
      loading,
      storageError,
      dialogOpen,
      dialogMode,
      openSettings,
      closeDialog,
      dismissFirstLaunch,
      saveKey,
      removeKey,
      savePreferences,
      resetAll,
      getApiKey,
      testConnection,
    ]
  );

  return <AiSettingsContext.Provider value={value}>{children}</AiSettingsContext.Provider>;
}

export function useAiSettings(): AiSettingsContextValue {
  const ctx = useContext(AiSettingsContext);
  if (!ctx) {
    throw new Error('useAiSettings must be used inside AiSettingsProvider.');
  }
  return ctx;
}
