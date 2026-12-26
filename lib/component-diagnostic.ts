export type ComponentComparison = {
  voxelComponents6: number | null;
  voxelComponents26: number | null;
  meshComponentsBeforeSmoothing: number | null;
  meshComponentsAfterSmoothing: number | null;
  smoothingChangedComponentCount: boolean | null;
  possibleSmallIslands: number[];
  explanations: string[];
};

export function compareComponentCounts(
  componentSizes6: number[] | null,
  voxelComponents26: number | null,
  meshBefore: number | null,
  meshAfter: number | null,
  smallIslandVoxelThreshold = 10,
): ComponentComparison {
  const voxelComponents6 = componentSizes6?.length ?? null;
  const smoothingChangedComponentCount = meshBefore === null || meshAfter === null ? null : meshBefore !== meshAfter;
  const explanations: string[] = [];
  if (voxelComponents6 !== null && voxelComponents26 !== null && voxelComponents6 !== voxelComponents26) explanations.push('6- and 26-neighbor voxel connectivity group diagonal contacts differently.');
  if (meshAfter !== null && voxelComponents6 !== null && meshAfter !== voxelComponents6) explanations.push('Marching Cubes surface connectivity differs from 6-neighbor voxel connectivity; inspect the component sizes and mesh before treating this as an error.');
  if (smoothingChangedComponentCount) explanations.push('The extracted mesh component count changed after smoothing. Compare the unsmoothed mesh before relying on the smoothed surface.');
  const possibleSmallIslands = (componentSizes6 ?? []).filter((size) => size < smallIslandVoxelThreshold);
  if (possibleSmallIslands.length) explanations.push(`Small 6-connected voxel components (<${smallIslandVoxelThreshold} voxels) are present. They are reported for review and are not removed.`);
  if (!explanations.length) explanations.push('The reported connectivity counts agree for this label. These mathematical checks do not assess segmentation quality.');
  return { voxelComponents6, voxelComponents26, meshComponentsBeforeSmoothing: meshBefore, meshComponentsAfterSmoothing: meshAfter, smoothingChangedComponentCount, possibleSmallIslands, explanations };
}
