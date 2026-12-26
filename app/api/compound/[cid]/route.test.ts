import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

afterEach(() => { vi.unstubAllGlobals(); });
describe('curated PubChem conformer route', () => {
  it('rejects compound identifiers outside the curated allowlist', async () => {
    const response = await GET(new Request('http://localhost/api/compound/999'), { params: Promise.resolve({ cid: '999' }) });
    expect(response.status).toBe(404);
  });
  it('returns allowlisted PubChem SDF without requiring a credential', async () => {
    const mock = vi.fn(async (input: RequestInfo | URL) => { expect(String(input)).toContain('/compound/cid/2244/SDF?record_type=3d'); return new Response('MOCK V2000 SDF', { status: 200 }); });
    vi.stubGlobal('fetch', mock);
    const response = await GET(new Request('http://localhost/api/compound/2244'), { params: Promise.resolve({ cid: '2244' }) });
    expect(response.status).toBe(200); expect(response.headers.get('content-type')).toContain('chemical/x-mdl-sdfile'); expect(await response.text()).toBe('MOCK V2000 SDF');
  });
  it('reports unavailable computed conformers safely', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('not found', { status: 404 })));
    const response = await GET(new Request('http://localhost/api/compound/4091'), { params: Promise.resolve({ cid: '4091' }) });
    expect(response.status).toBe(404); expect((await response.json()).error).toContain('no 3D conformer');
  });
});
