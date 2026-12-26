import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MODEL_SELECTIONS,
  getFreeHostedModels,
  getModelById,
  getModelsForTask,
  getSelfHostedModels,
  getUnavailableModels,
  isFreeHostedModel,
  maskApiKey,
  NVIDIA_MODEL_REGISTRY,
  validateModelCapability,
} from './nvidia-models';

describe('NVIDIA NIM model registry (free-hosted-only policy)', () => {
  it('registers only NVIDIA NIM models with explicit availability and verification metadata', () => {
    expect(NVIDIA_MODEL_REGISTRY.length).toBeGreaterThanOrEqual(6);
    for (const model of NVIDIA_MODEL_REGISTRY) {
      expect(model.provider).toBe('nvidia-nim');
      expect(['free-hosted', 'self-hosted-nim', 'unavailable']).toContain(model.availability);
      expect(['verified-listed', 'not-available', 'deprecated']).toContain(model.freeEndpointStatus);
      expect(model.availabilityLabel.length).toBeGreaterThan(0);
      expect(model.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('exposes only verified free hosted LLM models as selectable default options', () => {
    const freeModels = getFreeHostedModels();
    expect(freeModels.map((m) => m.id)).toEqual([
      'nvidia/nemotron-3.5-bolt-e4b',
      'thinkingmachines/inkling-2-mini',
    ]);
    expect(isFreeHostedModel('nvidia/nemotron-3.5-bolt-e4b')).toBe(true);
    expect(isFreeHostedModel('thinkingmachines/inkling-2-mini')).toBe(true);
    expect(isFreeHostedModel('microsoft/trellis')).toBe(false);
    expect(isFreeHostedModel('microsoft/trellis.2')).toBe(false);
    expect(isFreeHostedModel('black-forest-labs/flux.1-dev')).toBe(false);
    expect(isFreeHostedModel('stabilityai/stable-diffusion-xl')).toBe(false);

    expect(DEFAULT_MODEL_SELECTIONS.imageModel).toBe('');
    expect(DEFAULT_MODEL_SELECTIONS.model3d).toBe('');
    expect(getFreeHostedModels('image-generation')).toHaveLength(0);
    expect(getFreeHostedModels('text-to-3d')).toHaveLength(0);
    expect(getFreeHostedModels('image-to-3d')).toHaveLength(0);
  });

  it('marks TRELLIS, FLUX.1 [dev], and SDXL unavailable with reasons and rejects them', () => {
    const unavailableIds = getUnavailableModels().map((m) => m.id);
    expect(unavailableIds).toContain('microsoft/trellis');
    expect(unavailableIds).toContain('black-forest-labs/flux.1-dev');
    expect(unavailableIds).toContain('stabilityai/stable-diffusion-xl');

    expect(getModelById('microsoft/trellis')?.unavailableReason).toMatch(/Free Endpoint: Not available/i);
    expect(getModelById('black-forest-labs/flux.1-dev')?.unavailableReason).toMatch(/410/);
    expect(getModelById('stabilityai/stable-diffusion-xl')?.unavailableReason).toMatch(/Deprecated/i);

    expect(validateModelCapability('microsoft/trellis', 'text-to-3d')).toMatchObject({
      ok: false,
      code: 'model_unavailable',
    });
    expect(validateModelCapability('microsoft/trellis', 'image-to-3d')).toMatchObject({
      ok: false,
      code: 'model_unavailable',
    });
    expect(validateModelCapability('black-forest-labs/flux.1-dev', 'image-generation')).toMatchObject({
      ok: false,
      code: 'model_unavailable',
    });
    expect(validateModelCapability('stabilityai/stable-diffusion-xl', 'image-generation')).toMatchObject({
      ok: false,
      code: 'model_unavailable',
    });
  });

  it('separates self-hosted TRELLIS.2 and requires allowSelfHosted opt-in', () => {
    const selfHosted = getSelfHostedModels();
    expect(selfHosted.map((m) => m.id)).toEqual(['microsoft/trellis.2']);
    expect(getModelById('microsoft/trellis.2')?.availabilityLabel).toMatch(/self-hosted/i);

    expect(validateModelCapability('microsoft/trellis.2', 'image-to-3d')).toMatchObject({
      ok: false,
      code: 'model_unavailable',
    });
    expect(validateModelCapability('microsoft/trellis.2', 'image-to-3d', { allowSelfHosted: true }).ok).toBe(true);
    expect(
      validateModelCapability('microsoft/trellis.2', 'text-to-3d', { allowSelfHosted: true })
    ).toMatchObject({
      ok: false,
      code: 'unsupported_capability',
    });
  });

  it('validates tutor capabilities and rejects unknown models', () => {
    expect(validateModelCapability(DEFAULT_MODEL_SELECTIONS.tutorModel, 'tutor').ok).toBe(true);
    expect(validateModelCapability(DEFAULT_MODEL_SELECTIONS.tutorModel, 'text-to-3d')).toMatchObject({
      ok: false,
      code: 'unsupported_capability',
    });
    expect(getModelsForTask('tutor').map((m) => m.id)).toContain('nvidia/nemotron-3.5-bolt-e4b');
    expect(validateModelCapability('unknown/model', 'chat')).toMatchObject({
      ok: false,
      code: 'unknown_model',
    });
  });

  it('masks API keys without exposing secrets', () => {
    expect(maskApiKey('')).toBe('');
    expect(maskApiKey('short')).toBe('••••••••');
    const masked = maskApiKey('nvapi-1234567890abcdefWXYZ');
    expect(masked).toContain('nvapi-');
    expect(masked).toContain('WXYZ');
    expect(masked).not.toContain('1234567890abcdef');
  });
});
