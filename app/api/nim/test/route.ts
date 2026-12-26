import { NextResponse } from 'next/server';
import { z } from 'zod';
import { classifyNimException, classifyNimStatus } from '@/lib/nvidia-errors';
import { getModelById, NVIDIA_CHAT_ENDPOINT, NVIDIA_MODELS_ENDPOINT } from '@/lib/nvidia-models';
import { validateSelfHostedNimUrl } from '@/lib/nim-3d-adapter';

export const runtime = 'nodejs';

const requestSchema = z.object({
  modelId: z.string().trim().min(1).max(160),
  selfHostedUrl: z.string().trim().max(500).optional(),
}).strict();

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(req: Request) {
  let input: z.infer<typeof requestSchema>;
  try {
    input = requestSchema.parse(await req.json());
  } catch {
    return NextResponse.json(
      { ok: false, errorCode: 'invalid_request', message: 'Provide a valid NVIDIA NIM model identifier to test.', verificationLevel: 'none' },
      { status: 400, headers: NO_STORE }
    );
  }

  const model = getModelById(input.modelId);
  if (!model) {
    return NextResponse.json(
      { ok: false, errorCode: 'unsupported_capability', message: `Model "${input.modelId}" is not in the NVIDIA NIM model registry.`, verificationLevel: 'none' },
      { status: 400, headers: NO_STORE }
    );
  }

  if (model.availability === 'unavailable') {
    return NextResponse.json(
      { ok: false, errorCode: 'model_unavailable', message: `${model.displayName} is currently unavailable.`, modelId: model.id, availability: model.availability, verificationLevel: 'none' },
      { status: 503, headers: NO_STORE }
    );
  }

  const userKey = req.headers.get('x-nvidia-api-key')?.trim() || '';
  const serverKey = process.env.NVIDIA_API_KEY?.trim() || '';
  const key = userKey || serverKey;
  const keySource: 'user' | 'server' = userKey ? 'user' : 'server';

  if (model.availability === 'self-hosted-nim') {
    const check = validateSelfHostedNimUrl(input.selfHostedUrl ?? '');
    if (!check.ok) {
      return NextResponse.json(
        { ok: false, errorCode: 'model_unavailable', message: check.error, modelId: model.id, availability: model.availability, verificationLevel: 'none' },
        { status: 400, headers: NO_STORE }
      );
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const started = Date.now();
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (key) headers.Authorization = `Bearer ${key}`;
      const res = await fetch(`${check.baseUrl}/v1/health/ready`, { method: 'GET', headers, signal: controller.signal });
      const latencyMs = Date.now() - started;
      if (!res.ok) {
        const classified = classifyNimStatus(res.status, keySource);
        return NextResponse.json(
          { ok: false, errorCode: classified.code, status: res.status, message: classified.message, modelId: model.id, availability: model.availability, verificationLevel: 'self-hosted-health', latencyMs },
          { status: res.status === 429 ? 429 : 200, headers: NO_STORE }
        );
      }
      return NextResponse.json(
        { ok: true, modelId: model.id, availability: model.availability, verificationLevel: 'self-hosted-health', latencyMs, message: `Self-hosted ${model.displayName} health check responded in ${latencyMs} ms.` },
        { headers: NO_STORE }
      );
    } catch (error) {
      const classified = classifyNimException(error, error instanceof Error && error.name === 'AbortError');
      return NextResponse.json(
        { ok: false, errorCode: classified.code, message: classified.message, modelId: model.id, availability: model.availability, verificationLevel: 'none', latencyMs: Date.now() - started },
        { status: 200, headers: NO_STORE }
      );
    } finally {
      clearTimeout(timer);
    }
  }

  if (!key) {
    return NextResponse.json(
      { ok: false, errorCode: 'missing_key', message: 'Enter an NVIDIA NIM API key in AI Settings before testing the connection.', modelId: model.id, availability: model.availability, verificationLevel: 'none' },
      { status: 200, headers: NO_STORE }
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  const started = Date.now();
  try {
    if (model.protocol === 'openai-chat-completions') {
      const chatUrl = process.env.NVIDIA_BASE_URL
        ? `${process.env.NVIDIA_BASE_URL.replace(/\/$/, '')}/chat/completions`
        : NVIDIA_CHAT_ENDPOINT;
      const res = await fetch(chatUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: model.id,
          temperature: 0,
          max_tokens: 8,
          stream: false,
          messages: [{ role: 'user', content: 'Reply only with: OK' }],
        }),
      });
      const latencyMs = Date.now() - started;
      if (!res.ok) {
        const classified = classifyNimStatus(res.status, keySource);
        return NextResponse.json(
          { ok: false, errorCode: classified.code, status: res.status, message: classified.message, modelId: model.id, availability: model.availability, verificationLevel: 'live-chat', latencyMs },
          { status: res.status === 429 ? 429 : 200, headers: NO_STORE }
        );
      }
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) {
        return NextResponse.json(
          { ok: false, errorCode: 'provider_unavailable', message: 'NVIDIA returned an empty completion response.', modelId: model.id, availability: model.availability, verificationLevel: 'live-chat', latencyMs },
          { status: 200, headers: NO_STORE }
        );
      }
      return NextResponse.json(
        { ok: true, modelId: model.id, availability: model.availability, verificationLevel: 'live-chat', latencyMs, message: `Connected to ${model.displayName} in ${latencyMs} ms.` },
        { headers: NO_STORE }
      );
    }

    // Visual GenAI models: validate key against NVIDIA models endpoint without triggering costly generation.
    const res = await fetch(NVIDIA_MODELS_ENDPOINT, {
      method: 'GET',
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      const classified = classifyNimStatus(res.status, keySource);
      return NextResponse.json(
        { ok: false, errorCode: classified.code, status: res.status, message: classified.message, modelId: model.id, availability: model.availability, verificationLevel: 'key-verified', latencyMs },
        { status: res.status === 429 ? 429 : 200, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      {
        ok: true,
        modelId: model.id,
        availability: model.availability,
        verificationLevel: 'key-verified',
        latencyMs,
        message: `NVIDIA API key accepted (${latencyMs} ms). Note: live ${model.displayName} generation was not triggered during this lightweight test; endpoint entitlement is verified when generating.`,
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    const classified = classifyNimException(error, error instanceof Error && error.name === 'AbortError');
    return NextResponse.json(
      { ok: false, errorCode: classified.code, message: classified.message, modelId: model.id, availability: model.availability, verificationLevel: 'none', latencyMs: Date.now() - started },
      { status: 200, headers: NO_STORE }
    );
  } finally {
    clearTimeout(timer);
  }
}
