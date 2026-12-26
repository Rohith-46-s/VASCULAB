import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  getDecryptedApiKey,
  loadAiSettings,
  removeAiKey,
  resetAiSettings,
  saveAiKey,
  saveAiPreferences,
} from './ai-settings-store';

function readRawSettingsRecord(): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('vasculab-ai-settings', 1);
    req.onsuccess = () => {
      const db = req.result;
      const getReq = db.transaction('settings', 'readonly').objectStore('settings').get('encrypted-nvidia-key');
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

describe('encrypted local AI settings store', () => {
  beforeEach(async () => {
    await resetAiSettings();
  });

  it('starts unconfigured on first launch with setupDismissed=false', async () => {
    const snap = await loadAiSettings();
    expect(snap.isConfigured).toBe(false);
    expect(snap.setupDismissed).toBe(false);
    expect(snap.maskedHint).toBe('');
    expect(await getDecryptedApiKey()).toBeNull();
  });

  it('encrypts the API key in IndexedDB with AES-GCM and never stores plaintext', async () => {
    const secret = 'nvapi-super-secret-value-9876';
    const saved = await saveAiKey(secret);
    expect(saved.maskedHint).toContain('nvapi-');
    expect(saved.maskedHint).not.toContain('super-secret');

    const raw = (await readRawSettingsRecord()) as Record<string, unknown>;
    expect(raw.ciphertext).toBeDefined();
    expect(raw.iv).toBeDefined();
    expect(JSON.stringify(raw)).not.toContain(secret);

    const decrypted = await getDecryptedApiKey();
    expect(decrypted).toBe(secret);

    const snap = await loadAiSettings();
    expect(snap.isConfigured).toBe(true);
    expect(snap.maskedHint).toBe(saved.maskedHint);
  });

  it('replaces, removes, and resets stored credentials and preferences cleanly', async () => {
    await saveAiKey('nvapi-first-key-1111');
    await saveAiPreferences({ setupDismissed: true, model3d: 'microsoft/trellis.2', selfHosted3dUrl: 'https://nim.example.org' });
    await saveAiKey('nvapi-second-key-2222');
    expect(await getDecryptedApiKey()).toBe('nvapi-second-key-2222');

    const afterRemove = await removeAiKey();
    expect(afterRemove.isConfigured).toBe(false);
    expect(afterRemove.setupDismissed).toBe(true);
    expect(await getDecryptedApiKey()).toBeNull();

    const afterReset = await resetAiSettings();
    expect(afterReset.isConfigured).toBe(false);
    expect(afterReset.setupDismissed).toBe(false);
    expect(afterReset.selfHosted3dUrl).toBe('');
  });
});
