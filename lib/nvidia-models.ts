import { TUTOR_MODELS } from './tutor-models';

export type AiTask = 'chat' | 'tutor' | 'image-generation' | 'text-to-3d' | 'image-to-3d';
export type AiProtocol = 'openai-chat-completions' | 'nvidia-visual-genai' | 'nvidia-self-hosted-infer';
export type ModelAvailability = 'free-hosted' | 'self-hosted-nim' | 'unavailable';
export type FreeEndpointStatus = 'verified-listed' | 'not-available' | 'deprecated';

export type NimModelDefinition = {
  provider: 'nvidia-nim';
  id: string;
  displayName: string;
  description: string;
  inputModalities: ('text' | 'image')[];
  outputModalities: ('text' | 'image' | '3d-glb' | '3d-stl')[];
  tasks: AiTask[];
  protocol: AiProtocol;
  endpoint: string;
  availability: ModelAvailability;
  availabilityLabel: string;
  freeEndpointStatus: FreeEndpointStatus;
  lastVerified: string;
  unavailableReason?: string;
  selfHostedOption?: boolean;
  requiresConfiguration: string;
  catalogUrl: string;
  limits?: {
    maxPromptChars?: number;
    maxImageBytes?: number;
    acceptedImageTypes?: string[];
    outputFormats?: ('glb' | 'stl')[];
    defaultSamplingSteps?: number;
  };
};

export const NVIDIA_API_KEYS_URL = 'https://build.nvidia.com/';
export const NVIDIA_CATALOG_URL = 'https://build.nvidia.com/models';
export const NVIDIA_CHAT_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions';
export const NVIDIA_MODELS_ENDPOINT = 'https://integrate.api.nvidia.com/v1/models';

const VERIFIED_DATE = '2026-12-26';

export const NVIDIA_MODEL_REGISTRY: readonly NimModelDefinition[] = [
  {
    provider: 'nvidia-nim',
    id: TUTOR_MODELS[0],
    displayName: 'Nemotron 3.5 Bolt E4B',
    description:
      'Compact NVIDIA language model listed in the live free hosted catalog for fast educational tutoring, explanations, and grounded Q&A.',
    inputModalities: ['text'],
    outputModalities: ['text'],
    tasks: ['chat', 'tutor'],
    protocol: 'openai-chat-completions',
    endpoint: NVIDIA_CHAT_ENDPOINT,
    availability: 'free-hosted',
    availabilityLabel: 'Free NVIDIA hosted endpoint',
    freeEndpointStatus: 'verified-listed',
    lastVerified: VERIFIED_DATE,
    requiresConfiguration: 'Personal NVIDIA NIM API key (free trial tier; rate limits apply)',
    catalogUrl: 'https://build.nvidia.com/nvidia/nemotron-3.5-bolt-e4b',
  },
  {
    provider: 'nvidia-nim',
    id: TUTOR_MODELS[1],
    displayName: 'Inkling 2 Mini',
    description:
      'Compact Thinking Machines Lab reasoning model listed in the live free hosted NVIDIA catalog for concise biomedical explanations.',
    inputModalities: ['text'],
    outputModalities: ['text'],
    tasks: ['chat', 'tutor'],
    protocol: 'openai-chat-completions',
    endpoint: NVIDIA_CHAT_ENDPOINT,
    availability: 'free-hosted',
    availabilityLabel: 'Free NVIDIA hosted endpoint',
    freeEndpointStatus: 'verified-listed',
    lastVerified: VERIFIED_DATE,
    requiresConfiguration: 'Personal NVIDIA NIM API key (free trial tier; rate limits apply)',
    catalogUrl: 'https://build.nvidia.com/thinkingmachines/inkling-2-mini',
  },
  {
    provider: 'nvidia-nim',
    id: 'microsoft/trellis.2',
    displayName: 'Microsoft TRELLIS.2',
    description:
      '4B-parameter O-Voxel image-to-3D model distributed only as a downloadable NIM container (nvcr.io/nim/microsoft/trellis.2:latest). Requires a self-hosted GPU service.',
    inputModalities: ['image'],
    outputModalities: ['3d-glb'],
    tasks: ['image-to-3d'],
    protocol: 'nvidia-self-hosted-infer',
    endpoint: '/v1/infer',
    availability: 'self-hosted-nim',
    availabilityLabel: 'Downloadable / self-hosted NIM only',
    freeEndpointStatus: 'not-available',
    lastVerified: VERIFIED_DATE,
    unavailableReason:
      'No free NVIDIA-hosted endpoint. Requires deploying nvcr.io/nim/microsoft/trellis.2:latest on your own GPU with a Hugging Face license token.',
    selfHostedOption: true,
    requiresConfiguration: 'Self-hosted NIM endpoint URL (not part of the free hosted workflow)',
    catalogUrl: 'https://build.nvidia.com/microsoft/trellis.2',
    limits: {
      maxImageBytes: 10 * 1024 * 1024,
      acceptedImageTypes: ['image/png', 'image/jpeg', 'image/webp'],
      outputFormats: ['glb'],
      defaultSamplingSteps: 12,
    },
  },
  {
    provider: 'nvidia-nim',
    id: 'microsoft/trellis',
    displayName: 'Microsoft TRELLIS',
    description:
      'Sparse flow-transformer 3D model documented at ai.api.nvidia.com/v1/genai/microsoft/trellis (max 77-char prompt), currently listed without a free hosted endpoint.',
    inputModalities: ['text', 'image'],
    outputModalities: ['3d-glb', '3d-stl'],
    tasks: ['text-to-3d', 'image-to-3d'],
    protocol: 'nvidia-visual-genai',
    endpoint: 'https://ai.api.nvidia.com/v1/genai/microsoft/trellis',
    availability: 'unavailable',
    availabilityLabel: 'Unavailable (no free endpoint)',
    freeEndpointStatus: 'not-available',
    lastVerified: VERIFIED_DATE,
    unavailableReason:
      'NVIDIA Build lists Free Endpoint: Not available (Download Available: nvcr.io/nim/microsoft/trellis:latest). Disabled in the free hosted workflow.',
    selfHostedOption: true,
    requiresConfiguration: 'Downloadable NIM container only — free hosted endpoint not available',
    catalogUrl: 'https://build.nvidia.com/microsoft/trellis',
    limits: {
      maxPromptChars: 77,
      maxImageBytes: 10 * 1024 * 1024,
      acceptedImageTypes: ['image/png', 'image/jpeg', 'image/webp'],
      outputFormats: ['glb', 'stl'],
      defaultSamplingSteps: 25,
    },
  },
  {
    provider: 'nvidia-nim',
    id: 'black-forest-labs/flux.1-dev',
    displayName: 'FLUX.1 [dev]',
    description:
      'Image generation model previously hosted at ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-dev; endpoint reached end of life.',
    inputModalities: ['text'],
    outputModalities: ['image'],
    tasks: ['image-generation'],
    protocol: 'nvidia-visual-genai',
    endpoint: 'https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-dev',
    availability: 'unavailable',
    availabilityLabel: 'Unavailable (endpoint EOL)',
    freeEndpointStatus: 'deprecated',
    lastVerified: VERIFIED_DATE,
    unavailableReason:
      'Live endpoint probe returned HTTP 410 Gone: reached end of life on 2026-12-06. Self-hosted NIM container requires gated Hugging Face weights and GPU infrastructure.',
    selfHostedOption: true,
    requiresConfiguration: 'Unavailable as a free hosted endpoint',
    catalogUrl: 'https://build.nvidia.com/black-forest-labs/flux_1-dev',
    limits: { maxPromptChars: 500 },
  },
  {
    provider: 'nvidia-nim',
    id: 'stabilityai/stable-diffusion-xl',
    displayName: 'Stable Diffusion XL',
    description:
      'Text-to-image model whose free NVIDIA NIM API endpoint has been deprecated.',
    inputModalities: ['text'],
    outputModalities: ['image'],
    tasks: ['image-generation'],
    protocol: 'nvidia-visual-genai',
    endpoint: 'https://ai.api.nvidia.com/v1/genai/stabilityai/stable-diffusion-xl',
    availability: 'unavailable',
    availabilityLabel: 'Unavailable (deprecated)',
    freeEndpointStatus: 'deprecated',
    lastVerified: VERIFIED_DATE,
    unavailableReason:
      'Marked as a Deprecated Free Endpoint on build.nvidia.com. Removed from selectable free hosted models.',
    requiresConfiguration: 'Unavailable as a free hosted endpoint',
    catalogUrl: 'https://build.nvidia.com/stabilityai/stable-diffusion-xl',
    limits: { maxPromptChars: 500 },
  },
] as const;

export const DEFAULT_MODEL_SELECTIONS = {
  languageModel: TUTOR_MODELS[0],
  tutorModel: TUTOR_MODELS[0],
  imageModel: '',
  model3d: '',
} as const;

export function getModelById(id: string): NimModelDefinition | undefined {
  return NVIDIA_MODEL_REGISTRY.find((entry) => entry.id === id);
}

export function getModelsForTask(task: AiTask): NimModelDefinition[] {
  return NVIDIA_MODEL_REGISTRY.filter((entry) => entry.tasks.includes(task));
}

export function getFreeHostedModels(task?: AiTask): NimModelDefinition[] {
  return NVIDIA_MODEL_REGISTRY.filter(
    (entry) => entry.availability === 'free-hosted' && (!task || entry.tasks.includes(task))
  );
}

export function getSelfHostedModels(): NimModelDefinition[] {
  return NVIDIA_MODEL_REGISTRY.filter((entry) => entry.availability === 'self-hosted-nim');
}

export function getUnavailableModels(): NimModelDefinition[] {
  return NVIDIA_MODEL_REGISTRY.filter((entry) => entry.availability === 'unavailable');
}

export function isFreeHostedModel(id: string): boolean {
  return getModelById(id)?.availability === 'free-hosted';
}

export type CapabilityCheck =
  | { ok: true; model: NimModelDefinition }
  | { ok: false; code: 'unknown_model' | 'unsupported_capability' | 'model_unavailable'; message: string };

export function validateModelCapability(
  modelId: string,
  task: AiTask,
  options?: { allowSelfHosted?: boolean }
): CapabilityCheck {
  const model = getModelById(modelId);
  if (!model) {
    return {
      ok: false,
      code: 'unknown_model',
      message: `Model "${modelId}" is not in the NVIDIA NIM model registry.`,
    };
  }
  if (model.availability === 'unavailable') {
    return {
      ok: false,
      code: 'model_unavailable',
      message: model.unavailableReason
        ? `${model.displayName} is unavailable for free hosted inference. ${model.unavailableReason}`
        : `${model.displayName} is currently marked unavailable in VASCULAB.`,
    };
  }
  if (model.availability === 'self-hosted-nim' && !options?.allowSelfHosted) {
    return {
      ok: false,
      code: 'model_unavailable',
      message: `${model.displayName} requires a self-hosted NVIDIA NIM endpoint and is not available as a free hosted API.`,
    };
  }
  if (!model.tasks.includes(task)) {
    return {
      ok: false,
      code: 'unsupported_capability',
      message: `${model.displayName} does not support ${task}. Supported tasks: ${model.tasks.join(', ')}.`,
    };
  }
  return { ok: true, model };
}

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 8) return '••••••••';
  const prefix = trimmed.startsWith('nvapi-') ? 'nvapi-' : trimmed.slice(0, 4);
  const suffix = trimmed.slice(-4);
  return `${prefix}••••••${suffix}`;
}
