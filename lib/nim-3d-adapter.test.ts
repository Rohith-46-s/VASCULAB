import { describe, expect, it } from 'vitest';
import {
  AI_ANATOMY_DISCLAIMER,
  validateGlbBuffer,
  validateReferenceImageMeta,
  validateStlBuffer,
} from './asset-validation';
import { buildNim3DRequest, extractBase64Artifact, validateSelfHostedNimUrl } from './nim-3d-adapter';

function createSyntheticGlb(jsonText = '{"asset":{"version":"2.0"}}'): ArrayBuffer {
  const encoder = new TextEncoder();
  const raw = encoder.encode(jsonText);
  const pad = (4 - (raw.byteLength % 4)) % 4;
  const chunkLen = raw.byteLength + pad;
  const totalLen = 12 + 8 + chunkLen;
  const buffer = new ArrayBuffer(totalLen);
  const view = new DataView(buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, totalLen, true);
  view.setUint32(12, chunkLen, true);
  view.setUint32(16, 0x4e4f534a, true);
  const bytes = new Uint8Array(buffer);
  bytes.set(raw, 20);
  for (let i = 0; i < pad; i++) bytes[20 + raw.byteLength + i] = 0x20;
  return buffer;
}

describe('NIM 3D adapter and asset validation', () => {
  const samplePngDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  it('rejects hosted microsoft/trellis requests because no free hosted endpoint is available', () => {
    const textReq = buildNim3DRequest({
      mode: 'text-to-3d',
      modelId: 'microsoft/trellis',
      prompt: 'Human heart with clearly separated chambers',
      options: { outputFormat: 'glb', seed: 42, ssSamplingSteps: 20 },
    });
    expect(textReq).toMatchObject({ ok: false, code: 'model_unavailable' });

    const imgReq = buildNim3DRequest({
      mode: 'image-to-3d',
      modelId: 'microsoft/trellis',
      imageDataUrl: samplePngDataUrl,
    });
    expect(imgReq).toMatchObject({ ok: false, code: 'model_unavailable' });
  });

  it('builds self-hosted TRELLIS.2 image-to-3D requests and rejects text-to-3D', () => {
    const trellis2Text = buildNim3DRequest({
      mode: 'text-to-3d',
      modelId: 'microsoft/trellis.2',
      prompt: 'Aorta',
      selfHostedUrl: 'https://nim.example.org',
    });
    expect(trellis2Text).toMatchObject({ ok: false, code: 'unsupported_capability' });

    const trellis2Img = buildNim3DRequest({
      mode: 'image-to-3d',
      modelId: 'microsoft/trellis.2',
      imageDataUrl: samplePngDataUrl,
      selfHostedUrl: 'https://nim.example.org/',
    });
    expect(trellis2Img.ok).toBe(true);
    if (trellis2Img.ok) {
      expect(trellis2Img.request.url).toBe('https://nim.example.org/v1/infer');
      expect(trellis2Img.request.outputFormat).toBe('glb');
    }

    const badUrl = buildNim3DRequest({
      mode: 'image-to-3d',
      modelId: 'microsoft/trellis.2',
      imageDataUrl: samplePngDataUrl,
      selfHostedUrl: 'http://169.254.169.254/latest',
    });
    expect(badUrl).toMatchObject({ ok: false, code: 'model_unavailable' });
  });

  it('blocks unsafe or non-HTTPS remote self-hosted NIM URLs while allowing loopback HTTP', () => {
    expect(validateSelfHostedNimUrl('https://nim.example.org').ok).toBe(true);
    expect(validateSelfHostedNimUrl('http://localhost:8000').ok).toBe(true);
    expect(validateSelfHostedNimUrl('http://127.0.0.1:8000').ok).toBe(true);
    expect(validateSelfHostedNimUrl('http://nim.example.org').ok).toBe(false);
    expect(validateSelfHostedNimUrl('http://169.254.169.254/latest').ok).toBe(false);
    expect(validateSelfHostedNimUrl('https://user:pass@nim.example.org').ok).toBe(false);
  });

  it('validates GLB, STL, reference images, and extracts Base64 artifacts', () => {
    const validGlb = createSyntheticGlb();
    expect(validateGlbBuffer(validGlb).ok).toBe(true);
    expect(validateGlbBuffer(validGlb.slice(0, 16)).ok).toBe(false);

    const badGlb = createSyntheticGlb();
    new DataView(badGlb).setUint32(0, 0xdeadbeef, true);
    expect(validateGlbBuffer(badGlb).ok).toBe(false);

    const asciiStl = new TextEncoder().encode('solid test\nendsolid test\n').buffer;
    expect(validateStlBuffer(asciiStl)).toMatchObject({ ok: true, format: 'ascii' });

    const binaryStl = new ArrayBuffer(84 + 50);
    new DataView(binaryStl).setUint32(80, 1, true);
    expect(validateStlBuffer(binaryStl)).toMatchObject({ ok: true, format: 'binary' });

    expect(validateReferenceImageMeta({ type: 'image/png', size: 1024 }).ok).toBe(true);
    expect(validateReferenceImageMeta({ type: 'image/svg+xml', size: 1024 }).ok).toBe(false);
    expect(validateReferenceImageMeta({ type: 'image/png', size: 12 * 1024 * 1024 }).ok).toBe(false);

    expect(extractBase64Artifact({ artifacts: [{ base64: 'AAAA' }] })).toBe('AAAA');
    expect(extractBase64Artifact({})).toBeNull();
    expect(AI_ANATOMY_DISCLAIMER).toContain('AI-generated educational visualization');
  });
});
