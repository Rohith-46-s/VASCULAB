import { describe, expect, it } from 'vitest';
import { compareComponentCounts } from './component-diagnostic';

describe('component count diagnostics', () => {
  it('explains different voxel connectivities and preserves small island sizes', () => {
    const result = compareComponentCounts([12, 4, 1], 2, 3, 3);
    expect(result.voxelComponents6).toBe(3);
    expect(result.voxelComponents26).toBe(2);
    expect(result.possibleSmallIslands).toEqual([4, 1]);
    expect(result.explanations.join(' ')).toContain('diagonal contacts');
  });
  it('reports a smoothing component-count change rather than forcing counts to match', () => {
    const result = compareComponentCounts([20, 2], 2, 3, 1);
    expect(result.smoothingChangedComponentCount).toBe(true);
    expect(result.meshComponentsBeforeSmoothing).toBe(3);
    expect(result.meshComponentsAfterSmoothing).toBe(1);
    expect(result.explanations.join(' ')).toContain('changed after smoothing');
  });
  it('does not infer smoothing effects when no smoothed surface exists', () => {
    expect(compareComponentCounts([3], 1, 1, null).smoothingChangedComponentCount).toBeNull();
  });
  it('does not claim a voxel-to-mesh discrepancy before voxel analysis is available', () => {
    const result = compareComponentCounts(null, null, 2, 2);
    expect(result.voxelComponents6).toBeNull();
    expect(result.explanations.join(' ')).not.toContain('Marching Cubes');
  });
});
