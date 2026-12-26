import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { SegmentationTable } from './SegmentationTable';

describe('SegmentationTable layout', () => {
  it('renders the five ordered column headers and each row with five matching cells', () => {
    const html = renderToStaticMarkup(<SegmentationTable stats={[
      { label: 0, voxelCount: 0, volumeMm3: 0, componentCount: 0, componentCount26: 0, componentSizes6: [], componentSizes26: [], largestComponentVoxels: 0 },
      { label: 2, voxelCount: 17, volumeMm3: null, componentCount: 3, componentCount26: 2, componentSizes6: [10, 5, 2], componentSizes26: [15, 2], largestComponentVoxels: 10 },
    ]} selectedLabel={2} labelNames={{ 2: 'False lumen' }} onSelect={vi.fn()} />);
    const headers = [...html.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g)].map((match) => match[1]);
    expect(headers).toEqual(['Label', 'Voxels', 'Physical volume', '6-connected components', 'Largest component']);
    const rows = [...html.matchAll(/<tr(?: [^>]*)?>(.*?)<\/tr>/g)].map((match) => match[1]);
    expect(rows).toHaveLength(3);
    for (const row of rows.slice(1)) expect([...row.matchAll(/<(?:th|td)\b/g)]).toHaveLength(5);
    expect(rows[1]).toContain('0.000 cm³');
    expect(rows[1]).toContain('>0<');
    expect(rows[2]).toContain('Unavailable');
    expect(rows[2]).toContain('False lumen');
  });
});
