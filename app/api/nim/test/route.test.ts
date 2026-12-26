import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

function makeReq(body: unknown, apiKey?: string) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (apiKey) headers['x-nvidia-api-key'] = apiKey;
  return new Request('http://localhost/api/nim/test', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('/api/nim/test', () => {
  it('returns missing_key when no user or server key is provided', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    const res = await POST(makeReq({ modelId: 'nvidia/nemotron-3.5-bolt-e4b' }));
    const data = await res.json();
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(data.ok).toBe(false);
    expect(data.errorCode).toBe('missing_key');
  });

  it('performs live chat completion check without echoing secrets', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url, init) => {
        expect(new Headers(init?.headers).get('authorization')).toBe('Bearer nvapi-secret-xyz');
        return new Response(JSON.stringify({ choices: [{ message: { content: 'OK' } }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      })
    );
    const res = await POST(makeReq({ modelId: 'nvidia/nemotron-3.5-bolt-e4b' }, 'nvapi-secret-xyz'));
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.verificationLevel).toBe('live-chat');
    expect(JSON.stringify(data)).not.toContain('nvapi-secret-xyz');
  });

  it('distinguishes 401, 403, 404, 429, 503, and timeout error categories', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    const expected = [
      [401, 'invalid_key'],
      [403, 'insufficient_permissions'],
      [404, 'model_unavailable'],
      [429, 'rate_limit'],
      [503, 'provider_unavailable'],
    ] as const;

    for (const [status, code] of expected) {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('err', { status })));
      const res = await POST(makeReq({ modelId: 'nvidia/nemotron-3.5-bolt-e4b' }, 'nvapi-test-key'));
      const data = await res.json();
      expect(data.ok).toBe(false);
      expect(data.errorCode).toBe(code);
    }

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        const err = new Error('timed out');
        err.name = 'AbortError';
        throw err;
      })
    );
    const timeoutRes = await POST(makeReq({ modelId: 'nvidia/nemotron-3.5-bolt-e4b' }, 'nvapi-test-key'));
    const timeoutData = await timeoutRes.json();
    expect(timeoutData.errorCode).toBe('timeout');
  });

  it('reports key-verified level for hosted visual GenAI models and rejects unknown models', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200 })));
    const visualRes = await POST(makeReq({ modelId: 'microsoft/trellis' }, 'nvapi-test-key'));
    const visualData = await visualRes.json();
    expect(visualData.ok).toBe(true);
    expect(visualData.verificationLevel).toBe('key-verified');

    const unknownRes = await POST(makeReq({ modelId: 'fake/model' }, 'nvapi-test-key'));
    expect(unknownRes.status).toBe(400);
  });

  it('checks self-hosted health endpoint and rejects invalid self-hosted URLs', async () => {
    const badRes = await POST(makeReq({ modelId: 'microsoft/trellis.2', selfHostedUrl: 'http://169.254.169.254' }));
    expect(badRes.status).toBe(400);

    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })));
    const okRes = await POST(makeReq({ modelId: 'microsoft/trellis.2', selfHostedUrl: 'https://nim.example.org' }));
    const okData = await okRes.json();
    expect(okData.ok).toBe(true);
    expect(okData.verificationLevel).toBe('self-hosted-health');
  });
});
