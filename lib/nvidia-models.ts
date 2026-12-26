import { TUTOR_MODELS } from './tutor-models';

export type AiTask = 'chat' | 'tutor' | 'image-generation' | 'text-to-3d' | 'image-to-3d';
export type AiProtocol = 'openai-chat-completions' | 'nvidia-visual-genai' | 'nvidia-self-hosted-infer';
export type ModelAvailability = 'hosted-api' | 'self-hosted-nim' | 'unavailable';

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
export const NVIDIA_CHAT_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions';
export const NVIDIA_MODELS_ENDPOINT = 'https://integrate.api.nvidia.com/v1/models';

export const NVIDIA_MODEL_REGISTRY: readonly NimModelDefinition[] = [
  {
    provider: 'nvidia-nim',
    id: TUTOR_MODELS[0],
    displayName: 'Nemotron 3.5 Bolt E4B',
    description: 'Fast NVIDIA language model suited for educational tutoring, explanations, and grounded Q&A.',
    inputModalities: ['text'],
    outputModalities: ['text'],
    tasks: ['chat', 'tutor'],
    protocol: 'openai-chat-completions',
    endpoint: NVIDIA_CHAT_ENDPOINT,
    availability: 'hosted-api',
    availabilityLabel: 'Hosted API',
    requiresConfiguration: 'NVIDIA NIM API key',
    catalogUrl: 'https://build.nvidia.com/models',
  },
  {
    provider: 'nvidia-nim',
    id: TUTOR_MODELS[1],
    displayName: 'Inkling 2 Mini',
    description: 'Compact NVIDIA-hosted reasoning model for concise biomedical explanations and study prompts.',
    inputModalities: ['text'],
    outputModalities: ['text'],
    tasks: ['chat', 'tutor'],
    protocol: 'openai-chat-completions',
    endpoint: NVIDIA_CHAT_ENDPOINT,
    availability: 'hosted-api',
    availabilityLabel: 'Hosted API',
    requiresConfiguration: 'NVIDIA NIM API key',
    catalogUrl: 'https://build.nvidia.com/models',
  },
  {
    provider: 'nvidia-nim',
    id: 'black-forest-labs/flux.1-dev',
    displayName: 'FLUX.1 [dev]',
    description: 'Visual generation model for educational reference illustrations via NVIDIA Visual GenAI API.',
    inputModalities: ['text'],
    outputModalities: ['image'],
    tasks: ['image-generation'],
    protocol: 'nvidia-visual-genai',
    endpoint: 'https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-dev',
    availability: 'hosted-api',
    availabilityLabel: 'Hosted API',
    requiresConfiguration: 'NVIDIA NIM API key with Visual GenAI access',
    catalogUrl: 'https://build.nvidia.com/black-forest-labs/flux.1-dev',
    limits: { maxPromptChars: 500 },
  },
  {
    provider: 'nvidia-nim',
    id: 'stabilityai/stable-diffusion-xl',
    displayName: 'Stable Diffusion XL',
    description: 'Text-to-image model accessible via the NVIDIA Visual GenAI endpoint.',
    inputModalities: ['text'],
    outputModalities: ['image'],
    tasks: ['image-generation'],
    protocol: 'nvidia-visual-genai',
    endpoint: 'https://ai.api.nvidia.com/v1/genai/stabilityai/stable-diffusion-xl',
    availability: 'hosted-api',
    availabilityLabel: 'Hosted API',
    requiresConfiguration: 'NVIDIA NIM API key with Visual GenAI access',
    catalogUrl: 'https://build.nvidia.com/stabilityai/stable-diffusion-xl',
    limits: { maxPromptChars: 500 },
  },
  {
    provider: 'nvidia-nim',
    id: 'microsoft/trellis',
    displayName: 'Microsoft TRELLIS',
    description: 'Sparse flow-transformer 3D asset generator returning GLB or STL meshes from short text prompts or reference images.',
    inputModalities: ['text', 'image'],
    outputModalities: ['3d-glb', '3d-stl'],
    tasks: ['text-to-3d', 'image-to-3d'],
    protocol: 'nvidia-visual-genai',
    endpoint: 'https://ai.api.nvidia.com/v1/genai/microsoft/trellis',
    availability: 'hosted-api',
    availabilityLabel: 'Hosted API',
    requiresConfiguration: 'NVIDIA NIM API key with Visual GenAI / TRELLIS access',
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
    id: 'microsoft/trellis.2',
    displayName: 'Microsoft TRELLIS.2',
    description: '4B-parameter O-Voxel image-to-3D model with PBR texturing. Distributed as a downloadable NIM container (nvcr.io/nim/microsoft/trellis.2:latest) requiring a self-hosted GPU service.',
    inputModalities: ['image'],
    outputModalities: ['3d-glb'],
    tasks: ['image-to-3d'],
    protocol: 'nvidia-self-hosted-infer',
    endpoint: '/v1/infer',
    availability: 'self-hosted-nim',
    availabilityLabel: 'Self-hosted NIM required',
    requiresConfiguration: 'Self-hosted NIM endpoint URL (nvcr.io/nim/microsoft/trellis.2:latest) with GPU and Hugging Face license token',
    catalogUrl: 'https://build.nvidia.com/microsoft/trellis.2',
    limits: {
      maxImageBytes: 10 * 1024 * 1024,
      acceptedImageTypes: ['image/png', 'image/jpeg', 'image/webp'],
      outputFormats: ['glb'],
      defaultSamplingSteps: 12,
    },
  },
] as const;

export const DEFAULT_MODEL_SELECTIONS = {
  languageModel: TUTOR_MODELS[0],
  tutorModel: TUTOR_MODELS[0],
  imageModel: 'black-forest-labs/flux.1-dev',
  model3d: 'microsoft/trellis',
} as const;

export function getModelById(id: string): NimModelDefinition | undefined {
  return NVIDIA_MODEL_REGISTRY.find((entry) => entry.id === id);
}

export function getModelsForTask(task: AiTask): NimModelDefinition[] {
  return NVIDIA_MODEL_REGISTRY.filter((entry) => entry.tasks.includes(task));
}

export type CapabilityCheck =
  | { ok: true; model: NimModelDefinition }
  | { ok: false; code: 'unknown_model' | 'unsupported_capability' | 'model_unavailable'; message: string };

export function validateModelCapability(modelId: string, task: AiTask): CapabilityCheck {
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
      message: `${model.displayName} is currently marked unavailable in VASCULAB.`,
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
