import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { AI_ANATOMY_DISCLAIMER } from './asset-validation';
import {
  deleteAllLocalData,
  deleteAnatomyAsset,
  getAnatomyAsset,
  listAnatomyAssets,
  putAnatomyAsset,
  updateAnatomyAsset,
  type AnatomyAssetRecord,
} from './experiment-store';

function makeAsset(overrides: Partial<AnatomyAssetRecord> = {}): AnatomyAssetRecord {
  const now = new Date().toISOString();
  const data = new Uint8Array([0x67, 0x6c, 0x54, 0x46]).buffer;
  return {
    id: crypto.randomUUID(),
    name: 'Heart visualization',
    notes: 'Initial note',
    origin: 'generated',
    format: 'glb',
    byteLength: data.byteLength,
    data,
    thumbnailDataUrl: null,
    modelId: 'microsoft/trellis',
    modelName: 'Microsoft TRELLIS',
    inputMode: 'text-to-3d',
    prompt: 'Human heart with clearly separated chambers',
    sourceCitation: null,
    license: null,
    disclaimer: AI_ANATOMY_DISCLAIMER,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('local Anatomy Lab asset storage', () => {
  beforeEach(async () => {
    await deleteAllLocalData();
  });

  it('saves, lists, reopens, updates name/notes, and deletes anatomy assets', async () => {
    const first = makeAsset({ name: 'Aorta arch' });
    await putAnatomyAsset(first);

    const list = await listAnatomyAssets();
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Aorta arch');
    expect(list[0].disclaimer).toBe(AI_ANATOMY_DISCLAIMER);

    const reopened = await getAnatomyAsset(first.id);
    expect(reopened?.byteLength).toBe(4);

    const updated = await updateAnatomyAsset(first.id, { name: 'Aorta arch v2', notes: 'Updated note' });
    expect(updated.name).toBe('Aorta arch v2');
    expect(updated.notes).toBe('Updated note');

    await deleteAnatomyAsset(first.id);
    expect(await listAnatomyAssets()).toHaveLength(0);
  });
});
