import { afterEach, describe, expect, it, vi } from 'vitest';
import { AI_ANATOMY_DISCLAIMER } from '@/lib/asset-validation';
import { POST } from './route';

function syntheticGlbBase64(): string {
  const raw = new TextEncoder().encode('{"asset":{"version":"2.0"}}');
  const pad = (4 - (raw.byteLength % 4)) % 4;
  const chunkLen = raw.byteLength + pad;
  const totalLen = 12 + 8 + chunkLen;
  const buf = new ArrayBuffer(totalLen);
  const view = new DataView(buf);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, totalLen, true);
  view.setUint32(12, chunkLen, true);
  view.setUint32(16, 0x4e4f534a, true);
  const bytes = new Uint8Array(buf);
  bytes.set(raw, 20);
  for (let i = 0; i < pad; i++) bytes[20 + raw.byteLength + i] = 0x20;
  return Buffer.from(buf).toString('base64');
}

const samplePngDataUrl =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function makeReq(body: unknown, apiKey?: string) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (apiKey) headers['x-nvidia-api-key'] = apiKey;
  return new Request('http://localhost/api/nim/generate-3d', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('/api/nim/generate-3d', () => {
  it('returns 503 model_unavailable for hosted microsoft/trellis without calling upstream fetch', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const res = await POST(
      makeReq({ mode: 'text-to-3d', modelId: 'microsoft/trellis', prompt: 'Human heart' }, 'nvapi-secret')
    );
    const data = await res.json();
    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(data.errorCode).toBe('model_unavailable');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects unsupported capabilities and malformed payloads', async () => {
    const unsupported = await POST(
      makeReq({ mode: 'text-to-3d', modelId: 'nvidia/nemotron-3.5-bolt-e4b', prompt: 'Heart' }, 'nvapi-key')
    );
    expect(unsupported.status).toBe(400);

    const invalid = await POST(makeReq({ unexpected: true }, 'nvapi-key'));
    expect(invalid.status).toBe(400);
  });

  it('forwards valid self-hosted TRELLIS.2 image-to-3D request, validates GLB, attaches disclaimer, and never leaks key', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    const glbB64 = syntheticGlbBase64();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        expect(String(url)).toBe('https://nim.example.org/v1/infer');
        expect(new Headers(init?.headers).get('authorization')).toBe('Bearer nvapi-secret-3d');
        return new Response(JSON.stringify({ artifacts: [{ base64: glbB64 }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      })
    );

    const res = await POST(
      makeReq(
        {
          mode: 'image-to-3d',
          modelId: 'microsoft/trellis.2',
          imageDataUrl: samplePngDataUrl,
          selfHostedUrl: 'https://nim.example.org',
          options: { outputFormat: 'glb' },
        },
        'nvapi-secret-3d'
      )
    );
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(data.ok).toBe(true);
    expect(data.format).toBe('glb');
    expect(data.disclaimer).toBe(AI_ANATOMY_DISCLAIMER);
    expect(JSON.stringify(data)).not.toContain('nvapi-secret-3d');
  });

  it('rejects malformed GLB data returned by the self-hosted endpoint', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ artifacts: [{ base64: Buffer.from('not-a-glb-file-at-all-1234').toString('base64') }] }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }
        )
      )
    );

    const res = await POST(
      makeReq(
        {
          mode: 'image-to-3d',
          modelId: 'microsoft/trellis.2',
          imageDataUrl: samplePngDataUrl,
          selfHostedUrl: 'https://nim.example.org',
        },
        'nvapi-secret-3d'
      )
    );
    expect(res.status).toBe(502);
  });
});
