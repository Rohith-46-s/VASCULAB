export const AI_ANATOMY_DISCLAIMER =
  'AI-generated educational visualization — anatomical accuracy has not been independently validated.';

export const ALLOWED_REFERENCE_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const MAX_REFERENCE_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_GENERATED_MODEL_BYTES = 60 * 1024 * 1024;

export const EDUCATION_3D_PROMPTS = [
  'Human heart with clearly separated chambers',
  'Aorta with ascending, arch and descending portions',
  'Human kidney showing cortex and medulla',
  'Neuron with dendrites, cell body and axon',
  'DNA double helix',
  'Human vertebra',
] as const;

export type ValidationResult = { ok: true } | { ok: false; error: string };

export function validateReferenceImageMeta(meta: { type: string; size: number; name?: string }): ValidationResult {
  if (!meta.type || !(ALLOWED_REFERENCE_IMAGE_TYPES as readonly string[]).includes(meta.type)) {
    return {
      ok: false,
      error: 'Unsupported image format. Choose a PNG, JPEG, or WebP reference image.',
    };
  }
  if (!Number.isFinite(meta.size) || meta.size <= 0) {
    return { ok: false, error: 'The selected image file is empty.' };
  }
  if (meta.size > MAX_REFERENCE_IMAGE_BYTES) {
    return {
      ok: false,
      error: `Image exceeds the ${Math.round(MAX_REFERENCE_IMAGE_BYTES / (1024 * 1024))} MB upload limit.`,
    };
  }
  return { ok: true };
}

export function validateImageDataUrl(dataUrl: string): { ok: true; mimeType: string; approxBytes: number } | { ok: false; error: string } {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\r\n]+)$/.exec(dataUrl.trim());
  if (!match) {
    return {
      ok: false,
      error: 'Reference image must be a base64-encoded PNG, JPEG, or WebP data URI.',
    };
  }
  const mimeType = match[1];
  const base64Clean = match[2].replace(/\s+/g, '');
  if (!base64Clean.length) {
    return { ok: false, error: 'Reference image payload is empty.' };
  }
  const padding = base64Clean.endsWith('==') ? 2 : base64Clean.endsWith('=') ? 1 : 0;
  const approxBytes = Math.floor((base64Clean.length * 3) / 4) - padding;
  if (approxBytes <= 0 || approxBytes > MAX_REFERENCE_IMAGE_BYTES) {
    return {
      ok: false,
      error: `Reference image exceeds the ${Math.round(MAX_REFERENCE_IMAGE_BYTES / (1024 * 1024))} MB size limit.`,
    };
  }
  return { ok: true, mimeType, approxBytes };
}

export function validateGlbBuffer(buffer: ArrayBuffer): { ok: true; byteLength: number; version: number } | { ok: false; error: string } {
  if (buffer.byteLength < 20) {
    return { ok: false, error: 'Generated asset is too small to be a valid GLB 2.0 file.' };
  }
  if (buffer.byteLength > MAX_GENERATED_MODEL_BYTES) {
    return {
      ok: false,
      error: `Generated asset exceeds the ${Math.round(MAX_GENERATED_MODEL_BYTES / (1024 * 1024))} MB browser safety limit.`,
    };
  }
  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  if (magic !== 0x46546c67) {
    return { ok: false, error: 'Generated asset does not have a valid binary glTF (GLB) header.' };
  }
  const version = view.getUint32(4, true);
  if (version !== 2) {
    return { ok: false, error: `Unsupported GLB version (${version}). Only glTF 2.0 binary assets are supported.` };
  }
  const declaredLength = view.getUint32(8, true);
  if (declaredLength !== buffer.byteLength) {
    return {
      ok: false,
      error: `Generated GLB file is truncated or malformed (header declares ${declaredLength} bytes, received ${buffer.byteLength}).`,
    };
  }
  const firstChunkLength = view.getUint32(12, true);
  const firstChunkType = view.getUint32(16, true);
  if (firstChunkType !== 0x4e4f534a || firstChunkLength <= 0 || 20 + firstChunkLength > buffer.byteLength) {
    return { ok: false, error: 'Generated GLB file is missing a valid JSON scene chunk.' };
  }
  return { ok: true, byteLength: buffer.byteLength, version };
}

export function validateStlBuffer(buffer: ArrayBuffer): { ok: true; byteLength: number; format: 'binary' | 'ascii' } | { ok: false; error: string } {
  if (buffer.byteLength < 15) {
    return { ok: false, error: 'Generated asset is too small to be a valid STL file.' };
  }
  if (buffer.byteLength > MAX_GENERATED_MODEL_BYTES) {
    return {
      ok: false,
      error: `Generated asset exceeds the ${Math.round(MAX_GENERATED_MODEL_BYTES / (1024 * 1024))} MB browser safety limit.`,
    };
  }
  if (buffer.byteLength >= 84) {
    const view = new DataView(buffer);
    const triCount = view.getUint32(80, true);
    if (84 + triCount * 50 === buffer.byteLength && triCount > 0) {
      return { ok: true, byteLength: buffer.byteLength, format: 'binary' };
    }
  }
  const head = new TextDecoder().decode(buffer.slice(0, Math.min(256, buffer.byteLength))).trimStart().toLowerCase();
  if (head.startsWith('solid')) {
    return { ok: true, byteLength: buffer.byteLength, format: 'ascii' };
  }
  return { ok: false, error: 'Generated asset is not a valid binary or ASCII STL file.' };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
  if (!clean || !/^[A-Za-z0-9+/=]+$/.test(clean)) {
    throw new Error('Asset response contains invalid Base64 data.');
  }
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
