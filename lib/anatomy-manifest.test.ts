import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ANATOMY_MANIFEST,
  BODY_SYSTEMS,
  BUILT_IN_ANATOMY_ASSETS,
  filterBuiltInAssets,
  formatComponentLabel,
  getBuiltInAssetById,
  isLocalAnatomyPath,
  validateAnatomyManifest,
} from './anatomy-manifest';

const PUBLIC_ROOT = path.join(process.cwd(), 'public');

function readGlbJsonChunk(buffer: Buffer): Record<string, unknown> {
  expect(buffer.readUInt32LE(0)).toBe(0x46546c67);
  expect(buffer.readUInt32LE(4)).toBe(2);
  expect(buffer.readUInt32LE(8)).toBeLessThanOrEqual(buffer.length);
  const jsonLen = buffer.readUInt32LE(12);
  expect(buffer.readUInt32LE(16)).toBe(0x4e4f534a);
  return JSON.parse(buffer.subarray(20, 20 + jsonLen).toString('utf8')) as Record<string, unknown>;
}

describe('curated built-in anatomy manifest and GLB integrity', () => {
  it('passes strict schema validation with zero duplicates and covers all six body systems', () => {
    const validated = validateAnatomyManifest(ANATOMY_MANIFEST);
    expect(validated.totalModels).toBeGreaterThanOrEqual(15);
    expect(validated.assets.length).toBe(validated.totalModels);

    for (const system of BODY_SYSTEMS) {
      expect(filterBuiltInAssets('', system.id).length).toBeGreaterThan(0);
    }

    // Cardiovascular must be the largest priority group.
    expect(filterBuiltInAssets('', 'cardiovascular').length).toBeGreaterThanOrEqual(5);
  });

  it('rejects duplicate IDs, non-redistributable assets, or invalid file paths', () => {
    const first = BUILT_IN_ANATOMY_ASSETS[0];
    expect(() =>
      validateAnatomyManifest({
        ...ANATOMY_MANIFEST,
        totalModels: 2,
        totalOptimizedBytes: first.optimizedFileSize * 2,
        assets: [first, first],
      })
    ).toThrow(/Duplicate/);

    expect(() =>
      validateAnatomyManifest({
        ...ANATOMY_MANIFEST,
        totalModels: 1,
        totalOptimizedBytes: first.optimizedFileSize,
        assets: [{ ...first, redistributionPermitted: false }],
      })
    ).toThrow(/redistribution/);

    expect(() =>
      validateAnatomyManifest({
        ...ANATOMY_MANIFEST,
        totalModels: 1,
        totalOptimizedBytes: first.optimizedFileSize,
        assets: [{ ...first, modelPath: 'https://example.com/heart.glb' }],
      })
    ).toThrow();
  });

  it('resolves every manifest entry to a real, self-contained local GLB v2 file matching size and sha256', () => {
    for (const asset of BUILT_IN_ANATOMY_ASSETS) {
      expect(isLocalAnatomyPath(asset.modelPath)).toBe(true);
      expect(asset.sourceUrl).toMatch(/^https:\/\//);
      expect(asset.license).toBe('CC BY 4.0');
      expect(asset.attributionText.length).toBeGreaterThan(20);
      expect(asset.medicallyValidated).toBe(false);

      const fullPath = path.join(PUBLIC_ROOT, asset.modelPath);
      expect(fs.existsSync(fullPath), `Missing bundled GLB: ${fullPath}`).toBe(true);

      const buffer = fs.readFileSync(fullPath);
      expect(buffer.length).toBe(asset.optimizedFileSize);

      const sha = crypto.createHash('sha256').update(buffer).digest('hex');
      expect(sha).toBe(asset.sha256);

      const gltf = readGlbJsonChunk(buffer);
      expect(gltf.extensionsUsed ?? []).toEqual([]);

      const buffers = (gltf.buffers as Array<{ uri?: string }>) ?? [];
      for (const b of buffers) {
        expect(b.uri && !b.uri.startsWith('data:')).toBeFalsy();
      }
      const images = (gltf.images as Array<{ uri?: string }>) ?? [];
      for (const img of images) {
        expect(img.uri && !img.uri.startsWith('data:')).toBeFalsy();
      }
    }
  });

  it('supports search by anatomical name, ontology ID, and component name', () => {
    expect(filterBuiltInAssets('aorta', 'all').map((a) => a.id)).toContain('aorta');
    expect(filterBuiltInAssets('mitral_valve', 'cardiovascular').map((a) => a.id)).toContain('heart-hra');
    expect(filterBuiltInAssets('UBERON:0003129', 'all').map((a) => a.id)).toEqual(['skull']);
    expect(filterBuiltInAssets('nonexistent-organ-xyz', 'all')).toEqual([]);
    expect(getBuiltInAssetById('heart-hra')?.availableComponents.length).toBe(14);
    expect(formatComponentLabel('VH_M_left_cardiac_atrium')).toBe('Left cardiac atrium');
    expect(formatComponentLabel('brachiocephalic_trunk')).toBe('Brachiocephalic trunk');
  });
});
