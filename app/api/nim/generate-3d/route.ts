import { NextResponse } from 'next/server';
import { z } from 'zod';
import { AI_ANATOMY_DISCLAIMER, base64ToArrayBuffer, validateGlbBuffer, validateStlBuffer } from '@/lib/asset-validation';
import { buildNim3DRequest, extractBase64Artifact } from '@/lib/nim-3d-adapter';
import {
  classifyNimException,
  classifyNimStatus,
  extractSafeProviderDetail,
  NIM_TIMEOUTS,
} from '@/lib/nvidia-errors';

export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

const requestSchema = z.object({
  mode: z.enum(['text-to-3d', 'image-to-3d']),
  modelId: z.string().trim().min(1).max(160),
  prompt: z.string().max(1000).optional(),
  imageDataUrl: z.string().max(15_000_000).optional(),
  selfHostedUrl: z.string().trim().max(500).optional(),
  options: z
    .object({
      seed: z.number().int().min(0).max(2_147_483_647).optional(),
      ssSamplingSteps: z.number().int().min(4).max(50).optional(),
      slatSamplingSteps: z.number().int().min(4).max(50).optional(),
      ssCfgScale: z.number().min(1).max(15).optional(),
      slatCfgScale: z.number().min(1).max(15).optional(),
      outputFormat: z.enum(['glb', 'stl']).optional(),
    })
    .strict()
    .optional(),
}).strict();

export async function POST(req: Request) {
  let input: z.infer<typeof requestSchema>;
  try {
    input = requestSchema.parse(await req.json());
  } catch {
    return NextResponse.json(
      { ok: false, errorCode: 'invalid_request', error: 'Invalid 3D generation request payload.' },
      { status: 400, headers: NO_STORE }
    );
  }

  const built = buildNim3DRequest(input);
  if (!built.ok) {
    return NextResponse.json(
      { ok: false, errorCode: built.code, error: built.error },
      { status: built.code === 'model_unavailable' ? 503 : 400, headers: NO_STORE }
    );
  }

  const { url, model, body, outputFormat } = built.request;
  const userKey = req.headers.get('x-nvidia-api-key')?.trim() || '';
  const serverKey = process.env.NVIDIA_API_KEY?.trim() || '';
  const key = userKey || serverKey;
  const keySource: 'user' | 'server' = userKey ? 'user' : 'server';

  if (model.availability === 'free-hosted' && !key) {
    return NextResponse.json(
      {
        ok: false,
        errorCode: 'missing_key',
        error: 'Configure your NVIDIA NIM API key in AI Settings before generating a 3D model.',
      },
      { status: 401, headers: NO_STORE }
    );
  }

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (req.signal.aborted) controller.abort();
  else req.signal.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), NIM_TIMEOUTS.generation3dMs);

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (key) headers.Authorization = `Bearer ${key}`;

    const response = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const detail = extractSafeProviderDetail(await response.text().catch(() => ''));
      const classified = classifyNimStatus(response.status, keySource, detail);
      return NextResponse.json(
        { ok: false, errorCode: classified.code, httpStatus: response.status, error: classified.message },
        { status: response.status === 429 ? 429 : response.status >= 400 ? response.status : 502, headers: NO_STORE }
      );
    }

    const payload = await response.json().catch(() => null);
    const base64 = extractBase64Artifact(payload);
    if (!base64) {
      return NextResponse.json(
        {
          ok: false,
          errorCode: 'provider_unavailable',
          error: 'The NVIDIA NIM endpoint did not return a 3D artifact payload.',
        },
        { status: 502, headers: NO_STORE }
      );
    }

    let buffer: ArrayBuffer;
    try {
      buffer = base64ToArrayBuffer(base64);
    } catch {
      return NextResponse.json(
        { ok: false, errorCode: 'provider_unavailable', error: 'The returned 3D artifact could not be decoded as valid Base64.' },
        { status: 502, headers: NO_STORE }
      );
    }

    const validation = outputFormat === 'glb' ? validateGlbBuffer(buffer) : validateStlBuffer(buffer);
    if (!validation.ok) {
      return NextResponse.json(
        { ok: false, errorCode: 'provider_unavailable', error: validation.error },
        { status: 502, headers: NO_STORE }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        modelId: model.id,
        modelName: model.displayName,
        mode: input.mode,
        format: outputFormat,
        byteLength: validation.byteLength,
        base64: base64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, ''),
        disclaimer: AI_ANATOMY_DISCLAIMER,
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    if (req.signal.aborted) {
      return NextResponse.json(
        { ok: false, errorCode: 'invalid_request', error: '3D generation request cancelled.' },
        { status: 499, headers: NO_STORE }
      );
    }
    const classified = classifyNimException(
      error,
      error instanceof Error && error.name === 'AbortError',
      NIM_TIMEOUTS.generation3dMs
    );
    return NextResponse.json(
      { ok: false, errorCode: classified.code, error: classified.message },
      { status: classified.code === 'timeout' ? 504 : 502, headers: NO_STORE }
    );
  } finally {
    clearTimeout(timer);
    req.signal.removeEventListener('abort', onAbort);
  }
}
