import type { MeshSummary } from '@/components/SurfaceViewer';
import type { ExperimentRecord } from '@/lib/experiment';
import type { LabelStatistics } from '@/lib/segmentation';

export type TutorContext = {
  datasetName: string | null;
  volume: { dimensions: [number, number, number]; spacingMm: [number, number, number]; spatialUnit: 'mm' | 'm' | 'µm' | 'unknown'; affineSource: 'sform' | 'qform' | 'fallback' } | null;
  selectedLabel: { id: number; userConfirmedName: string | null } | null;
  segmentation: { voxelCount: number; physicalVolumeMm3: number | null; components6: number; componentSizes6: number[]; components26: number; componentSizes26: number[] } | null;
  mesh: { surfaceAreaMm2: number; enclosedVolumeMm3: number | null; boundsMm: [number, number, number]; vertices: number; faces: number; componentsBeforeSmoothing: number; componentsAfterSmoothing: number; componentCountChangedBySmoothing: boolean; watertight: boolean; orientationConsistent: boolean } | null;
  experiment: { baseline: ExperimentRecord['baseline']; modified: ExperimentRecord['modified']; baselineFlowMlS: number; modifiedFlowMlS: number; baselineResistancePaSM3: number; modifiedResistancePaSM3: number; assumptions: string[] } | null;
  laboratory: { workspace: 'anatomy' | 'pharmacology' | 'molecular'; selected: string; facts: string[]; results: string[]; synthetic: boolean } | null;
};

export const EMPTY_TUTOR_CONTEXT: TutorContext = { datasetName: null, volume: null, selectedLabel: null, segmentation: null, mesh: null, experiment: null, laboratory: null };
export function contextForLabel(input: { label: number; labelName?: string; datasetName?: string; volume: TutorContext['volume']; stats?: LabelStatistics; mesh?: MeshSummary | null }): TutorContext {
  const stats = input.stats, mesh = input.mesh;
  return {
    datasetName: input.datasetName?.trim().slice(0, 120) || null,
    volume: input.volume,
    selectedLabel: { id: input.label, userConfirmedName: input.labelName?.trim() || null },
    segmentation: stats ? { voxelCount: stats.voxelCount, physicalVolumeMm3: stats.volumeMm3, components6: stats.componentCount, componentSizes6: stats.componentSizes6.slice(0, 100), components26: stats.componentCount26, componentSizes26: stats.componentSizes26.slice(0, 100) } : null,
    mesh: mesh ? { surfaceAreaMm2: mesh.surfaceAreaMm2, enclosedVolumeMm3: mesh.enclosedVolumeMm3, boundsMm: mesh.boundsMm, vertices: mesh.vertexCount, faces: mesh.faceCount, componentsBeforeSmoothing: mesh.componentCountBeforeSmoothing, componentsAfterSmoothing: mesh.componentCount, componentCountChangedBySmoothing: mesh.smoothingChangedComponentCount, watertight: mesh.watertight, orientationConsistent: mesh.orientationConsistent } : null,
    experiment: null,
    laboratory: null,
  };
}
