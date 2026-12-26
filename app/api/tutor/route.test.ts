import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

const context = { datasetName: null, volume: null, selectedLabel: null, segmentation: null, mesh: null, experiment: null, laboratory: null };
const payload = { question: 'Explain Poiseuille radius sensitivity.', conversation: [], style: 'beginner', intent: 'question', context };
const request = (body: unknown) => new Request('http://localhost/api/tutor', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('grounded tutor API', () => {
  it('uses a deterministic local response when the server key is missing', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    const response = await POST(request(payload)); const data = await response.json();
    expect(response.status).toBe(200); expect(data.mode).toBe('local'); expect(data.error).toContain('missing'); expect(data.answer).toContain('Educational explanation only');
  });
  it('rejects scan-like fields and malformed context before provider access', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    const response = await POST(request({ ...payload, context: { ...context, imageBytes: 'not-accepted' } }));
    expect(response.status).toBe(400);
  });
  it('sends a server-side Bearer credential and only an allowlisted model', async () => {
    vi.stubEnv('NVIDIA_API_KEY', 'test-secret');
    const provider = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => { const body = JSON.parse(String(init?.body)); expect(body.model).toBe('thinkingmachines/inkling-2-mini'); expect(body.stream).toBe(false); expect(new Headers(init?.headers).get('authorization')).toBe('Bearer test-secret'); return new Response(JSON.stringify({ choices: [{ message: { content: 'Radius is raised to the fourth power in this idealized relation.' } }] }), { status: 200, headers: { 'content-type': 'application/json' } }); });
    vi.stubGlobal('fetch', provider);
    const response = await POST(request({ ...payload, model: 'thinkingmachines/inkling-2-mini' })); const data = await response.json();
    expect(response.status).toBe(200); expect(data.mode).toBe('nvidia'); expect(data.sources[0].url).toContain('openstax.org'); expect(provider).toHaveBeenCalledTimes(1);
  });
  it('maps invalid credentials to a safe actionable message and keeps local fallback', async () => {
    vi.stubEnv('NVIDIA_API_KEY', 'test-secret'); vi.stubGlobal('fetch', vi.fn(async () => new Response('credential rejected', { status: 401 })));
    const response = await POST(request(payload)); const data = await response.json();
    expect(data.error).toContain('active key in the server environment'); expect(data.answer).toContain('Educational explanation only'); expect(JSON.stringify(data)).not.toContain('test-secret');
  });
  it('distinguishes credits, model access, invalid requests and rate limits', async () => {
    vi.stubEnv('NVIDIA_API_KEY', 'test-secret');
    for (const [status, text] of [[402, 'credits'], [403, 'authorize'], [422, 'rejected the model request'], [429, 'rate limit']] as const) {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('provider error', { status })));
      const response = await POST(request(payload)); const data = await response.json(); expect(data.error).toContain(text);
      if (status === 429) expect(response.status).toBe(429);
    }
  });
  it('reports server network failure without exposing provider request details', async () => {
    vi.stubEnv('NVIDIA_API_KEY', 'test-secret'); vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('network failure'); }));
    const response = await POST(request(payload)); const data = await response.json();
    expect(data.error).toContain('could not be reached'); expect(JSON.stringify(data)).not.toContain('test-secret');
  });
  it('grounds local educational fallback in the current synthetic molecular run', async () => {
    vi.stubEnv('NVIDIA_API_KEY', '');
    const response = await POST(request({ ...payload, question: 'Explain this PCR result.', context: { ...context, laboratory: { workspace: 'molecular', selected: 'DNA and RNA sequence lab', facts: ['PCR, gel, and expression values are synthetic fixtures.'], results: ['Simulated product length 18 bases after 24 illustrative cycles.'], synthetic: true } } }));
    const data = await response.json(); expect(data.answer).toContain('18 bases'); expect(data.answer).toContain('synthetic educational simulations');
  });
  it('accepts per-request BYOK x-nvidia-api-key header without leaking it', async () => {
    vi.stubEnv('NVIDIA_API_KEY', 'server-fallback');
    const provider = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer nvapi-byok-secret');
      return new Response(JSON.stringify({ choices: [{ message: { content: 'BYOK reply.' } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    });
    vi.stubGlobal('fetch', provider);
    const req = new Request('http://localhost/api/tutor', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-nvidia-api-key': 'nvapi-byok-secret' },
      body: JSON.stringify(payload),
    });
    const response = await POST(req);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(data.mode).toBe('nvidia');
    expect(JSON.stringify(data)).not.toContain('nvapi-byok-secret');
  });
});
