import { validateModelCapability, type AiTask, type NimModelDefinition } from './nvidia-models';
import { validateImageDataUrl } from './asset-validation';

export type Generation3DOptions = {
  seed?: number;
  ssSamplingSteps?: number;
  slatSamplingSteps?: number;
  ssCfgScale?: number;
  slatCfgScale?: number;
  outputFormat?: 'glb' | 'stl';
};

export type Generation3DRequestInput = {
  mode: Extract<AiTask, 'text-to-3d' | 'image-to-3d'>;
  modelId: string;
  prompt?: string;
  imageDataUrl?: string;
  options?: Generation3DOptions;
  selfHostedUrl?: string;
};

export type BuiltNimRequest = {
  url: string;
  model: NimModelDefinition;
  body: Record<string, unknown>;
  outputFormat: 'glb' | 'stl';
};

const BLOCKED_METADATA_HOSTS = new Set(['169.254.169.254', 'metadata.google.internal']);

export function validateSelfHostedNimUrl(raw: string): { ok: true; baseUrl: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter the URL of your self-hosted NVIDIA NIM service (for example, https://nim.example.org or http://localhost:8000).' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Self-hosted NIM URL is not a valid URL.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Do not embed credentials inside the self-hosted NIM URL.' };
  }
  const hostname = parsed.hostname.toLowerCase();
  if (BLOCKED_METADATA_HOSTS.has(hostname)) {
    return { ok: false, error: 'That endpoint host is not permitted.' };
  }
  const isLoopback = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLoopback)) {
    return { ok: false, error: 'Use HTTPS for remote self-hosted NIM endpoints (HTTP is permitted only for localhost).' };
  }
  return { ok: true, baseUrl: parsed.origin + parsed.pathname.replace(/\/+$/, '').replace(/\/v1\/infer$/, '') };
}

export function buildNim3DRequest(
  input: Generation3DRequestInput
): { ok: true; request: BuiltNimRequest } | { ok: false; code: string; error: string } {
  const allowSelfHosted = input.modelId === 'microsoft/trellis.2';
  const capability = validateModelCapability(input.modelId, input.mode, { allowSelfHosted });
  if (!capability.ok) {
    return { ok: false, code: capability.code, error: capability.message };
  }
  const model = capability.model;
  const options = input.options ?? {};
  const allowedFormats = model.limits?.outputFormats ?? ['glb'];
  const requestedFormat = options.outputFormat ?? 'glb';
  if (!allowedFormats.includes(requestedFormat)) {
    return {
      ok: false,
      code: 'unsupported_capability',
      error: `${model.displayName} supports ${allowedFormats.join(', ').toUpperCase()} output, not ${requestedFormat.toUpperCase()}.`,
    };
  }

  const seed = Number.isInteger(options.seed) && (options.seed as number) >= 0 ? (options.seed as number) : 0;

  if (model.protocol === 'nvidia-visual-genai' && model.id === 'microsoft/trellis') {
    const body: Record<string, unknown> = {
      output_format: requestedFormat,
      seed,
      ss_sampling_steps: clampInt(options.ssSamplingSteps, 5, 50, 25),
      slat_sampling_steps: clampInt(options.slatSamplingSteps, 5, 50, 25),
      ss_cfg_scale: clampNumber(options.ssCfgScale, 1, 15, 7.5),
      slat_cfg_scale: clampNumber(options.slatCfgScale, 1, 15, 3),
    };
    if (input.mode === 'text-to-3d') {
      const prompt = (input.prompt ?? '').trim();
      if (!prompt) return { ok: false, code: 'invalid_request', error: 'Enter a description for the 3D educational model.' };
      if (prompt.length > (model.limits?.maxPromptChars ?? 77)) {
        return {
          ok: false,
          code: 'invalid_request',
          error: `Microsoft TRELLIS accepts text prompts up to ${model.limits?.maxPromptChars ?? 77} characters (entered ${prompt.length}). Shorten the description or use a reference image.`,
        };
      }
      body.prompt = prompt;
      body.samples = 1;
    } else {
      const imageCheck = validateImageDataUrl(input.imageDataUrl ?? '');
      if (!imageCheck.ok) return { ok: false, code: 'invalid_request', error: imageCheck.error };
      body.image = input.imageDataUrl!.trim();
      const prompt = (input.prompt ?? '').trim();
      if (prompt) {
        if (prompt.length > (model.limits?.maxPromptChars ?? 77)) {
          return {
            ok: false,
            code: 'invalid_request',
            error: `Optional prompt guidance for TRELLIS must be ${model.limits?.maxPromptChars ?? 77} characters or fewer.`,
          };
        }
        body.prompt = prompt;
      }
    }
    return { ok: true, request: { url: model.endpoint, model, body, outputFormat: requestedFormat } };
  }

  if (model.protocol === 'nvidia-self-hosted-infer' && model.id === 'microsoft/trellis.2') {
    const endpointCheck = validateSelfHostedNimUrl(input.selfHostedUrl ?? '');
    if (!endpointCheck.ok) {
      return { ok: false, code: 'model_unavailable', error: endpointCheck.error };
    }
    if (input.mode !== 'image-to-3d') {
      return { ok: false, code: 'unsupported_capability', error: 'Microsoft TRELLIS.2 only supports image-to-3D generation.' };
    }
    const imageCheck = validateImageDataUrl(input.imageDataUrl ?? '');
    if (!imageCheck.ok) return { ok: false, code: 'invalid_request', error: imageCheck.error };
    const body: Record<string, unknown> = {
      image: input.imageDataUrl!.trim(),
      seed,
      ss_sampling_steps: clampInt(options.ssSamplingSteps, 4, 50, 12),
      slat_sampling_steps: clampInt(options.slatSamplingSteps, 4, 50, 12),
    };
    return {
      ok: true,
      request: {
        url: `${endpointCheck.baseUrl}/v1/infer`,
        model,
        body,
        outputFormat: 'glb',
      },
    };
  }

  return {
    ok: false,
    code: 'unsupported_capability',
    error: `No 3D generation adapter is implemented for ${model.displayName}.`,
  };
}

export function extractBase64Artifact(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  if (Array.isArray(record.artifacts) && record.artifacts.length > 0) {
    const first = record.artifacts[0];
    if (first && typeof first === 'object' && typeof (first as Record<string, unknown>).base64 === 'string') {
      const value = ((first as Record<string, unknown>).base64 as string).trim();
      return value || null;
    }
  }
  if (typeof record.glb === 'string' && record.glb.trim()) return record.glb.trim();
  if (typeof record.asset === 'string' && record.asset.trim()) return record.asset.trim();
  return null;
}

function clampInt(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function clampNumber(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}
