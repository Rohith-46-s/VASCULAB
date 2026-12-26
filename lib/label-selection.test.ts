import { describe, expect, it } from 'vitest';
import { toggleLabelSelection, upsertLabelSurface, visibleSurfaceLabels } from './label-selection';

describe('independent multi-label surface selection', () => {
  it('selects labels independently and retains an existing surface when another is reconstructed', () => {
    const selected = toggleLabelSelection(toggleLabelSelection([], 1), 2);
    const first = upsertLabelSurface({}, 1, { vertices: 100 });
    const both = upsertLabelSurface(first, 2, { vertices: 200 });
    expect(selected).toEqual([1, 2]);
    expect(both).toEqual({ 1: { vertices: 100 }, 2: { vertices: 200 } });
    expect(visibleSurfaceLabels(both, selected, {}, true)).toEqual([1, 2]);
  });
  it('hides one selected surface without changing the other or deleting its reconstruction', () => {
    const surfaces = { 1: { vertices: 100 }, 2: { vertices: 200 } };
    expect(visibleSurfaceLabels(surfaces, [1, 2], { 1: false }, true)).toEqual([2]);
    expect(surfaces[1].vertices).toBe(100);
    expect(visibleSurfaceLabels(surfaces, [1, 2], {}, false)).toEqual([]);
  });
});
