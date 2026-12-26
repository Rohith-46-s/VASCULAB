import { DEFAULT_MODEL_SELECTIONS, getModelById, maskApiKey } from './nvidia-models';

const SETTINGS_DB_NAME = 'vasculab-ai-settings';
const SETTINGS_DB_VERSION = 1;
const KEYS_STORE = 'cryptoKeys';
const SETTINGS_STORE = 'settings';
const CRYPTO_KEY_ID = 'device-aes-gcm-key';
const CREDENTIAL_RECORD_ID = 'encrypted-nvidia-key';
const PREFERENCES_RECORD_ID = 'ai-preferences';

export type StoredEncryptedCredential = {
  id: string;
  ciphertext: Uint8Array | ArrayBuffer;
  iv: Uint8Array;
  maskedHint: string;
  updatedAt: string;
};

export type CredentialState =
  | 'not_configured'
  | 'saving'
  | 'configured_locally'
  | 'connection_verified'
  | 'connection_failed';

export type AiTestSummary = {
  ok: boolean;
  code?: string;
  httpStatus?: number;
  message: string;
  modelId: string;
  verificationLevel?: 'live-chat' | 'key-verified' | 'self-hosted-health' | 'none';
  latencyMs?: number;
  testedAt: string;
};

export type AiPreferences = {
  setupDismissed: boolean;
  languageModel: string;
  tutorModel: string;
  imageModel: string;
  model3d: string;
  selfHosted3dUrl: string;
  lastTest: AiTestSummary | null;
};

export type AiSettingsSnapshot = AiPreferences & {
  isConfigured: boolean;
  maskedHint: string;
  keyUpdatedAt: string | null;
  cryptoAvailable: boolean;
  credentialError: string;
};

export const DEFAULT_AI_PREFERENCES: AiPreferences = {
  setupDismissed: false,
  languageModel: DEFAULT_MODEL_SELECTIONS.languageModel,
  tutorModel: DEFAULT_MODEL_SELECTIONS.tutorModel,
  imageModel: DEFAULT_MODEL_SELECTIONS.imageModel,
  model3d: DEFAULT_MODEL_SELECTIONS.model3d,
  selfHosted3dUrl: '',
  lastTest: null,
};

function hasWebCrypto(): boolean {
  return typeof globalThis !== 'undefined' && !!globalThis.crypto?.subtle;
}

function toArrayBuffer(value: Uint8Array | ArrayBuffer): ArrayBuffer {
  if (value instanceof ArrayBuffer) return value;
  return value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength) as ArrayBuffer;
}

function toUint8Array(value: Uint8Array | ArrayBuffer | ArrayBufferView): Uint8Array {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
}

function openSettingsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = indexedDB.open(SETTINGS_DB_NAME, SETTINGS_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(KEYS_STORE)) db.createObjectStore(KEYS_STORE, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) db.createObjectStore(SETTINGS_STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local AI settings storage.'));
  });
}

function idbGet<T>(db: IDBDatabase, store: string, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const request = db.transaction(store, 'readonly').objectStore(store).get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
}

function idbPut(db: IDBDatabase, store: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Could not save local AI settings.'));
  });
}

function idbDelete(db: IDBDatabase, store: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getOrCreateDeviceKey(db: IDBDatabase): Promise<CryptoKey> {
  const existing = await idbGet<{ id: string; key: CryptoKey }>(db, KEYS_STORE, CRYPTO_KEY_ID);
  if (existing?.key) return existing.key;
  const key = await globalThis.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
  await idbPut(db, KEYS_STORE, { id: CRYPTO_KEY_ID, key });
  const verified = await idbGet<{ id: string; key: CryptoKey }>(db, KEYS_STORE, CRYPTO_KEY_ID);
  if (!verified?.key) {
    throw new Error('This browser could not persist the local encryption key in IndexedDB.');
  }
  return verified.key;
}

async function decryptRecord(
  credRecord: StoredEncryptedCredential,
  keyRecord: { id: string; key: CryptoKey }
): Promise<string> {
  const iv = toUint8Array(credRecord.iv);
  const cipher = toArrayBuffer(credRecord.ciphertext);
  const decrypted = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    keyRecord.key,
    cipher
  );
  const bytes = new Uint8Array(decrypted);
  const text = new TextDecoder().decode(bytes);
  bytes.fill(0);
  return text;
}

function sanitizeStoredModel(modelId: string | undefined, fallback: string, allowEmpty: boolean): string {
  if (!modelId) return allowEmpty ? '' : fallback;
  const entry = getModelById(modelId);
  if (!entry || entry.availability === 'unavailable') return allowEmpty ? '' : fallback;
  return modelId;
}

export function deriveCredentialState(
  settings: AiSettingsSnapshot,
  saving = false
): CredentialState {
  if (saving) return 'saving';
  if (!settings.isConfigured) return 'not_configured';
  if (settings.lastTest?.ok) return 'connection_verified';
  if (settings.lastTest && !settings.lastTest.ok) return 'connection_failed';
  return 'configured_locally';
}

export async function loadAiSettings(): Promise<AiSettingsSnapshot> {
  const cryptoAvailable = hasWebCrypto();
  if (typeof indexedDB === 'undefined') {
    return {
      ...DEFAULT_AI_PREFERENCES,
      isConfigured: false,
      maskedHint: '',
      keyUpdatedAt: null,
      cryptoAvailable,
      credentialError: 'IndexedDB is unavailable in this browser.',
    };
  }
  const db = await openSettingsDb();
  try {
    const prefsRecord = await idbGet<{ id: string } & Partial<AiPreferences>>(db, SETTINGS_STORE, PREFERENCES_RECORD_ID);
    const credRecord = await idbGet<StoredEncryptedCredential>(db, SETTINGS_STORE, CREDENTIAL_RECORD_ID);
    const keyRecord = credRecord
      ? await idbGet<{ id: string; key: CryptoKey }>(db, KEYS_STORE, CRYPTO_KEY_ID)
      : undefined;

    let isConfigured = false;
    let credentialError = '';
    if (credRecord?.ciphertext && credRecord?.iv) {
      if (!cryptoAvailable) {
        credentialError = 'Web Crypto decryption is unavailable in this browser context. Use HTTPS or localhost.';
      } else if (!keyRecord?.key) {
        credentialError = 'The local encryption key is missing. Re-enter and save your NVIDIA NIM API key.';
      } else {
        try {
          const recovered = await decryptRecord(credRecord, keyRecord);
          isConfigured = Boolean(recovered.trim());
          if (!isConfigured) {
            credentialError = 'The stored credential record was empty. Please save your API key again.';
          }
        } catch {
          credentialError = 'The saved encrypted key could not be decrypted. Remove it and enter your API key again.';
        }
      }
    }

    return {
      setupDismissed: Boolean(prefsRecord?.setupDismissed),
      languageModel: sanitizeStoredModel(prefsRecord?.languageModel, DEFAULT_AI_PREFERENCES.languageModel, false),
      tutorModel: sanitizeStoredModel(prefsRecord?.tutorModel, DEFAULT_AI_PREFERENCES.tutorModel, false),
      imageModel: sanitizeStoredModel(prefsRecord?.imageModel, DEFAULT_AI_PREFERENCES.imageModel, true),
      model3d: sanitizeStoredModel(prefsRecord?.model3d, DEFAULT_AI_PREFERENCES.model3d, true),
      selfHosted3dUrl: prefsRecord?.selfHosted3dUrl || '',
      lastTest: prefsRecord?.lastTest ?? null,
      isConfigured,
      maskedHint: isConfigured ? credRecord?.maskedHint ?? '' : '',
      keyUpdatedAt: isConfigured ? credRecord?.updatedAt ?? null : null,
      cryptoAvailable,
      credentialError,
    };
  } finally {
    db.close();
  }
}

export async function saveAiKey(apiKey: string): Promise<AiSettingsSnapshot> {
  const trimmed = apiKey.trim();
  if (!trimmed) throw new Error('Enter an NVIDIA NIM API key before saving.');
  if (!hasWebCrypto()) {
    throw new Error('Web Crypto encryption is unavailable in this browser context. Use HTTPS or localhost.');
  }
  const db = await openSettingsDb();
  try {
    const key = await getOrCreateDeviceKey(db);
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(trimmed);
    const cipherBuffer = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    encoded.fill(0);
    const maskedHint = maskApiKey(trimmed);
    const updatedAt = new Date().toISOString();
    const record: StoredEncryptedCredential = {
      id: CREDENTIAL_RECORD_ID,
      ciphertext: new Uint8Array(cipherBuffer),
      iv,
      maskedHint,
      updatedAt,
    };
    await idbPut(db, SETTINGS_STORE, record);

    // Immediately verify persisted record + non-extractable device key round-trip cleanly.
    const checkCred = await idbGet<StoredEncryptedCredential>(db, SETTINGS_STORE, CREDENTIAL_RECORD_ID);
    const checkKey = await idbGet<{ id: string; key: CryptoKey }>(db, KEYS_STORE, CRYPTO_KEY_ID);
    if (!checkCred || !checkKey?.key) {
      throw new Error('Browser storage did not retain the encrypted API key.');
    }
    const recovered = await decryptRecord(checkCred, checkKey);
    if (recovered !== trimmed) {
      throw new Error('Encrypted key verification failed after saving.');
    }
  } finally {
    db.close();
  }
  return loadAiSettings();
}

export async function getDecryptedApiKey(): Promise<string | null> {
  if (!hasWebCrypto() || typeof indexedDB === 'undefined') return null;
  const db = await openSettingsDb();
  try {
    const credRecord = await idbGet<StoredEncryptedCredential>(db, SETTINGS_STORE, CREDENTIAL_RECORD_ID);
    if (!credRecord?.ciphertext || !credRecord?.iv) return null;
    const keyRecord = await idbGet<{ id: string; key: CryptoKey }>(db, KEYS_STORE, CRYPTO_KEY_ID);
    if (!keyRecord?.key) return null;
    const text = await decryptRecord(credRecord, keyRecord);
    return text.trim() || null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export async function saveAiPreferences(patch: Partial<AiPreferences>): Promise<AiSettingsSnapshot> {
  const db = await openSettingsDb();
  try {
    const existing = await idbGet<{ id: string } & Partial<AiPreferences>>(db, SETTINGS_STORE, PREFERENCES_RECORD_ID);
    const next = {
      id: PREFERENCES_RECORD_ID,
      setupDismissed: patch.setupDismissed ?? existing?.setupDismissed ?? false,
      languageModel: patch.languageModel ?? existing?.languageModel ?? DEFAULT_AI_PREFERENCES.languageModel,
      tutorModel: patch.tutorModel ?? existing?.tutorModel ?? DEFAULT_AI_PREFERENCES.tutorModel,
      imageModel: patch.imageModel !== undefined ? patch.imageModel : existing?.imageModel ?? DEFAULT_AI_PREFERENCES.imageModel,
      model3d: patch.model3d !== undefined ? patch.model3d : existing?.model3d ?? DEFAULT_AI_PREFERENCES.model3d,
      selfHosted3dUrl: patch.selfHosted3dUrl !== undefined ? patch.selfHosted3dUrl : existing?.selfHosted3dUrl ?? '',
      lastTest: patch.lastTest !== undefined ? patch.lastTest : existing?.lastTest ?? null,
    };
    await idbPut(db, SETTINGS_STORE, next);
  } finally {
    db.close();
  }
  return loadAiSettings();
}

export async function removeAiKey(): Promise<AiSettingsSnapshot> {
  const db = await openSettingsDb();
  try {
    await idbDelete(db, SETTINGS_STORE, CREDENTIAL_RECORD_ID);
    await idbDelete(db, KEYS_STORE, CRYPTO_KEY_ID);
    const existing = await idbGet<{ id: string } & Partial<AiPreferences>>(db, SETTINGS_STORE, PREFERENCES_RECORD_ID);
    await idbPut(db, SETTINGS_STORE, {
      id: PREFERENCES_RECORD_ID,
      setupDismissed: existing?.setupDismissed ?? true,
      languageModel: existing?.languageModel ?? DEFAULT_AI_PREFERENCES.languageModel,
      tutorModel: existing?.tutorModel ?? DEFAULT_AI_PREFERENCES.tutorModel,
      imageModel: existing?.imageModel ?? DEFAULT_AI_PREFERENCES.imageModel,
      model3d: existing?.model3d ?? DEFAULT_AI_PREFERENCES.model3d,
      selfHosted3dUrl: existing?.selfHosted3dUrl ?? '',
      lastTest: null,
    });
  } finally {
    db.close();
  }
  return loadAiSettings();
}

export async function resetAiSettings(): Promise<AiSettingsSnapshot> {
  const db = await openSettingsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([KEYS_STORE, SETTINGS_STORE], 'readwrite');
      tx.objectStore(KEYS_STORE).clear();
      tx.objectStore(SETTINGS_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
  return loadAiSettings();
}
