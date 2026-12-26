export const TUTOR_MODELS = ['nvidia/nemotron-3.5-bolt-e4b', 'thinkingmachines/inkling-2-mini'] as const;
export type TutorModel = (typeof TUTOR_MODELS)[number];
