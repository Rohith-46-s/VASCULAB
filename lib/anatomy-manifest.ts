import { z } from 'zod';
import rawManifest from '@/public/anatomy/manifest.json';

export type BodySystemId =
  | 'cardiovascular'
  | 'nervous'
  | 'respiratory'
  | 'urinary'
  | 'digestive'
  | 'skeletal';

export const BODY_SYSTEMS: readonly { id: BodySystemId; label: string; description: string }[] = [
  { id: 'cardiovascular', label: 'Cardiovascular', description: 'Heart assemblies, aorta, arterial branches, and central veins' },
  { id: 'nervous', label: 'Nervous', description: 'Brain and segmented spinal cord' },
  { id: 'respiratory', label: 'Respiratory', description: 'Lobed lungs and trachea with cartilage rings' },
  { id: 'urinary', label: 'Urinary', description: 'Right and left kidneys and urinary bladder' },
  { id: 'digestive', label: 'Digestive', description: 'Liver, stomach, pancreas, and GI assembly' },
  { id: 'skeletal', label: 'Skeletal', description: 'Skull and segmented vertebral column' },
] as const;

export const anatomyAssetManifestEntrySchema = z.object({
  id: z.string().min(1).regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  category: z.string().min(1),
  bodySystem: z.enum(['cardiovascular', 'nervous', 'respiratory', 'urinary', 'digestive', 'skeletal']),
  description: z.string().min(1),
  modelPath: z.string().regex(/^\/anatomy\/[a-z0-9-]+\/[a-z0-9-]+\.glb$/),
  format: z.literal('glb'),
  sourceName: z.string().min(1),
  sourceUrl: z.string().url(),
  author: z.string().min(1),
  license: z.string().min(1),
  licenseUrl: z.string().url(),
  attributionText: z.string().min(1),
  redistributionPermitted: z.boolean(),
  modificationPermitted: z.boolean(),
  shareAlikeRequired: z.boolean(),
  units: z.string().min(1),
  coordinateSystem: z.string().min(1),
  ontologyId: z.string().min(1),
  modifications: z.string().min(1),
  originalFileSize: z.number().int().positive(),
  optimizedFileSize: z.number().int().positive(),
  meshCount: z.number().int().positive(),
  vertexCount: z.number().int().positive(),
  triangleCount: z.number().int().positive(),
  bounds: z.tuple([z.number().nonnegative(), z.number().nonnegative(), z.number().nonnegative()]),
  hasNormals: z.boolean(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  availableComponents: z.array(z.string().min(1)).min(1),
  verificationStatus: z.enum(['verified-license-and-geometry']),
  medicallyValidated: z.boolean(),
  limitations: z.string().min(1),
  anatomyEntryId: z.string().min(1).optional(),
}).strict();

export const anatomyManifestSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  totalModels: z.number().int().positive(),
  totalOptimizedBytes: z.number().int().positive(),
  note: z.string().min(1),
  assets: z.array(anatomyAssetManifestEntrySchema).min(1),
}).strict();

export type BuiltInAnatomyAsset = z.infer<typeof anatomyAssetManifestEntrySchema>;
export type AnatomyManifest = z.infer<typeof anatomyManifestSchema>;

export function validateAnatomyManifest(input: unknown): AnatomyManifest {
  const parsed = anatomyManifestSchema.parse(input);
  const ids = new Set<string>();
  const paths = new Set<string>();
  let totalBytes = 0;

  for (const asset of parsed.assets) {
    if (ids.has(asset.id)) {
      throw new Error(`Duplicate anatomy asset id: ${asset.id}`);
    }
    if (paths.has(asset.modelPath)) {
      throw new Error(`Duplicate anatomy model path: ${asset.modelPath}`);
    }
    if (!asset.redistributionPermitted) {
      throw new Error(`Bundled asset ${asset.id} does not permit redistribution.`);
    }
    ids.add(asset.id);
    paths.add(asset.modelPath);
    totalBytes += asset.optimizedFileSize;
  }

  if (parsed.totalModels !== parsed.assets.length) {
    throw new Error(`Manifest totalModels (${parsed.totalModels}) does not match assets.length (${parsed.assets.length}).`);
  }
  if (parsed.totalOptimizedBytes !== totalBytes) {
    throw new Error(`Manifest totalOptimizedBytes (${parsed.totalOptimizedBytes}) does not match summed bytes (${totalBytes}).`);
  }

  return parsed;
}

export const ANATOMY_MANIFEST: AnatomyManifest = validateAnatomyManifest(rawManifest);
export const BUILT_IN_ANATOMY_ASSETS: readonly BuiltInAnatomyAsset[] = ANATOMY_MANIFEST.assets;

export function getBuiltInAssetById(id: string): BuiltInAnatomyAsset | undefined {
  return BUILT_IN_ANATOMY_ASSETS.find((asset) => asset.id === id);
}

export function filterBuiltInAssets(
  query: string,
  bodySystem: BodySystemId | 'all' = 'all'
): BuiltInAnatomyAsset[] {
  const needle = query.trim().toLowerCase();
  return BUILT_IN_ANATOMY_ASSETS.filter((asset) => {
    if (bodySystem !== 'all' && asset.bodySystem !== bodySystem) return false;
    if (!needle) return true;
    const haystack = [
      asset.name,
      asset.category,
      asset.bodySystem,
      asset.description,
      asset.sourceName,
      asset.ontologyId,
      ...asset.availableComponents,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function formatComponentLabel(rawName: string): string {
  return rawName
    .replace(/^VH_[MF]_/, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (ch) => ch.toUpperCase());
}

export function isLocalAnatomyPath(modelPath: string): boolean {
  return modelPath.startsWith('/anatomy/') && !modelPath.includes('..') && !/^https?:/i.test(modelPath);
}
