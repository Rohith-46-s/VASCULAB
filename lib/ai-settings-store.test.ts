import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  deriveCredentialState,
  getDecryptedApiKey,
  loadAiSettings,
  removeAiKey,
  resetAiSettings,
  saveAiKey,
  saveAiPreferences,
} from './ai-settings-store';

function readRawRecord(store: string, key: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('vasculab-ai-settings', 1);
    req.onsuccess = () => {
      const db = req.result;
      const getReq = db.transaction(store, 'readonly').objectStore(store).get(key);
      getReq.onsuccess = () => {
        db.close();
        resolve(getReq.result);
      };
      getReq.onerror = () => {
        db.close();
        reject(getReq.error);
      };
    };
    req.onerror = () => reject(req.error);
  });
}

function deleteRawRecord(store: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('vasculab-ai-settings', 1);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
    req.onerror = () => reject(req.error);
  });
}

describe('encrypted local AI settings store', () => {
  beforeEach(async () => {
    await resetAiSettings();
  });

  it('starts unconfigured on first launch with setupDismissed=false', async () => {
    const snap = await loadAiSettings();
    expect(snap.isConfigured).toBe(false);
    expect(snap.setupDismissed).toBe(false);
    expect(snap.maskedHint).toBe('');
    expect(snap.credentialError).toBe('');
    expect(deriveCredentialState(snap)).toBe('not_configured');
    expect(await getDecryptedApiKey()).toBeNull();
  });

  it('encrypts the API key in IndexedDB, round-trip verifies saveAiKey snapshot, and never stores plaintext', async () => {
    const secret = 'nvapi-super-secret-value-9876';
    const saved = await saveAiKey(secret);
    expect(saved.isConfigured).toBe(true);
    expect(saved.credentialError).toBe('');
    expect(saved.maskedHint).toContain('nvapi-');
    expect(saved.maskedHint).not.toContain('super-secret');
    expect(deriveCredentialState(saved)).toBe('configured_locally');
    expect(deriveCredentialState(saved, true)).toBe('saving');

    const raw = (await readRawRecord('settings', 'encrypted-nvidia-key')) as Record<string, unknown>;
    expect(raw.ciphertext).toBeDefined();
    expect(raw.iv).toBeDefined();
    expect(JSON.stringify(raw)).not.toContain(secret);

    const decrypted = await getDecryptedApiKey();
    expect(decrypted).toBe(secret);

    const snap = await loadAiSettings();
    expect(snap.isConfigured).toBe(true);
    expect(snap.maskedHint).toBe(saved.maskedHint);
  });

  it('derives all five credential states accurately from persisted snapshots', async () => {
    const empty = await loadAiSettings();
    expect(deriveCredentialState(empty, false)).toBe('not_configured');
    expect(deriveCredentialState(empty, true)).toBe('saving');

    const saved = await saveAiKey('nvapi-state-check-4321');
    expect(deriveCredentialState(saved)).toBe('configured_locally');

    const verified = await saveAiPreferences({
      lastTest: {
        ok: true,
        httpStatus: 200,
        message: 'Connected',
        modelId: 'nvidia/nemotron-3.5-bolt-e4b',
        verificationLevel: 'live-chat',
        testedAt: new Date().toISOString(),
      },
    });
    expect(deriveCredentialState(verified)).toBe('connection_verified');

    const failed = await saveAiPreferences({
      lastTest: {
        ok: false,
        code: 'invalid_key',
        httpStatus: 401,
        message: 'Unauthorized',
        modelId: 'nvidia/nemotron-3.5-bolt-e4b',
        verificationLevel: 'live-chat',
        testedAt: new Date().toISOString(),
      },
    });
    expect(deriveCredentialState(failed)).toBe('connection_failed');
  });

  it('surfaces credentialError when ciphertext exists but device CryptoKey is missing', async () => {
    await saveAiKey('nvapi-corrupt-test-1234');
    await deleteRawRecord('cryptoKeys', 'device-aes-gcm-key');

    const snap = await loadAiSettings();
    expect(snap.isConfigured).toBe(false);
    expect(snap.maskedHint).toBe('');
    expect(snap.credentialError).toMatch(/encryption key is missing/i);
    expect(deriveCredentialState(snap)).toBe('not_configured');
    expect(await getDecryptedApiKey()).toBeNull();
  });

  it('drops unavailable legacy model selections during loadAiSettings', async () => {
    await saveAiPreferences({
      languageModel: 'black-forest-labs/flux.1-dev',
      tutorModel: 'microsoft/trellis',
      imageModel: 'stabilityai/stable-diffusion-xl',
      model3d: 'microsoft/trellis',
    });

    const snap = await loadAiSettings();
    expect(snap.languageModel).toBe('nvidia/nemotron-3.5-bolt-e4b');
    expect(snap.tutorModel).toBe('nvidia/nemotron-3.5-bolt-e4b');
    expect(snap.imageModel).toBe('');
    expect(snap.model3d).toBe('');
  });

  it('replaces, removes, and resets stored credentials and preferences cleanly', async () => {
    await saveAiKey('nvapi-first-key-1111');
    await saveAiPreferences({
      setupDismissed: true,
      model3d: 'microsoft/trellis.2',
      selfHosted3dUrl: 'https://nim.example.org',
    });
    await saveAiKey('nvapi-second-key-2222');
    expect(await getDecryptedApiKey()).toBe('nvapi-second-key-2222');

    const afterRemove = await removeAiKey();
    expect(afterRemove.isConfigured).toBe(false);
    expect(afterRemove.setupDismissed).toBe(true);
    expect(afterRemove.selfHosted3dUrl).toBe('https://nim.example.org');
    expect(await getDecryptedApiKey()).toBeNull();

    const afterReset = await resetAiSettings();
    expect(afterReset.isConfigured).toBe(false);
    expect(afterReset.setupDismissed).toBe(false);
    expect(afterReset.selfHosted3dUrl).toBe('');
  });
});
