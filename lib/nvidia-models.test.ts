import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MODEL_SELECTIONS,
  getModelById,
  getModelsForTask,
  maskApiKey,
  NVIDIA_MODEL_REGISTRY,
  validateModelCapability,
} from './nvidia-models';

describe('NVIDIA NIM model registry', () => {
  it('registers only NVIDIA NIM models with explicit availability classifications', () => {
    expect(NVIDIA_MODEL_REGISTRY.length).toBeGreaterThanOrEqual(6);
    for (const model of NVIDIA_MODEL_REGISTRY) {
      expect(model.provider).toBe('nvidia-nim');
      expect(['hosted-api', 'self-hosted-nim', 'unavailable']).toContain(model.availability);
      expect(model.availabilityLabel.length).toBeGreaterThan(0);
    }
  });

  it('separates capabilities accurately and rejects unsupported tasks', () => {
    expect(validateModelCapability(DEFAULT_MODEL_SELECTIONS.tutorModel, 'tutor').ok).toBe(true);
    expect(validateModelCapability(DEFAULT_MODEL_SELECTIONS.tutorModel, 'text-to-3d')).toMatchObject({
      ok: false,
      code: 'unsupported_capability',
    });
    expect(validateModelCapability('black-forest-labs/flux.1-dev', 'image-generation').ok).toBe(true);
    expect(validateModelCapability('black-forest-labs/flux.1-dev', 'text-to-3d')).toMatchObject({
      ok: false,
      code: 'unsupported_capability',
    });
    expect(validateModelCapability('microsoft/trellis', 'text-to-3d').ok).toBe(true);
    expect(validateModelCapability('microsoft/trellis', 'image-to-3d').ok).toBe(true);
    expect(validateModelCapability('microsoft/trellis.2', 'text-to-3d')).toMatchObject({
      ok: false,
      code: 'unsupported_capability',
    });
    expect(validateModelCapability('microsoft/trellis.2', 'image-to-3d').ok).toBe(true);
  });

  it('marks microsoft/trellis.2 as requiring a self-hosted NIM container', () => {
    const model = getModelById('microsoft/trellis.2');
    expect(model?.availability).toBe('self-hosted-nim');
    expect(model?.availabilityLabel).toMatch(/self-hosted/i);
  });

  it('returns filtered models per task and rejects unknown model IDs', () => {
    const text3d = getModelsForTask('text-to-3d').map((m) => m.id);
    const image3d = getModelsForTask('image-to-3d').map((m) => m.id);
    expect(text3d).toContain('microsoft/trellis');
    expect(text3d).not.toContain('microsoft/trellis.2');
    expect(image3d).toContain('microsoft/trellis');
    expect(image3d).toContain('microsoft/trellis.2');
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
