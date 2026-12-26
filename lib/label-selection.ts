export function toggleLabelSelection(selected: readonly number[], label: number): number[] {
  return selected.includes(label) ? selected.filter((value) => value !== label) : [...selected, label].sort((a, b) => a - b);
}

export function visibleSurfaceLabels<T>(surfaces: Readonly<Record<number, T>>, selected: readonly number[], visibility: Readonly<Record<number, boolean>>, globalVisible: boolean): number[] {
  if (!globalVisible) return [];
  return Object.keys(surfaces).map(Number).filter((label) => selected.includes(label) && visibility[label] !== false).sort((a, b) => a - b);
}

export function upsertLabelSurface<T>(surfaces: Readonly<Record<number, T>>, label: number, surface: T): Record<number, T> {
  return { ...surfaces, [label]: surface };
}
