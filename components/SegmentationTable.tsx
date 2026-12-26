'use client';

import React from 'react';
import { labelColor } from '@/lib/label-color';
import type { LabelStatistics } from '@/lib/segmentation';

export function SegmentationTable({
  stats,
  selectedLabel,
  labelNames,
  onSelect,
}: {
  stats: LabelStatistics[];
  selectedLabel: number;
  labelNames: Record<number, string>;
  onSelect: (label: number) => void;
}) {
  return (
    <div className="label-table-scroll" role="region" aria-label="Segmentation label statistics" tabIndex={0}>
      <table className="segmentation-table">
        <caption className="sr-only">Voxel and component measurements for every label in the imported segmentation.</caption>
        <thead>
          <tr>
            <th scope="col">Label</th>
            <th scope="col" className="numeric">Voxels</th>
            <th scope="col" className="numeric">Physical volume</th>
            <th scope="col" className="numeric">6-connected components</th>
            <th scope="col" className="numeric">Largest component</th>
          </tr>
        </thead>
        <tbody>
          {stats.map((stat) => (
            <tr key={stat.label} aria-current={selectedLabel === stat.label ? 'true' : undefined}>
              <th scope="row">
                <button className="label-select" type="button" aria-pressed={selectedLabel === stat.label} onClick={() => onSelect(stat.label)}>
                  <i aria-hidden="true" style={{ background: labelColor(stat.label) }} />
                  <span>Label {stat.label}</span>
                  {labelNames[stat.label]?.trim() && <small>{labelNames[stat.label].trim()}</small>}
                </button>
              </th>
              <td className="numeric">{stat.voxelCount.toLocaleString()}</td>
              <td className="numeric">{stat.volumeMm3 === null ? 'Unavailable' : `${(stat.volumeMm3 / 1000).toFixed(3)} cm³`}</td>
              <td className="numeric">{stat.componentCount.toLocaleString()}</td>
              <td className="numeric">{stat.largestComponentVoxels.toLocaleString()} voxels</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
