'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import * as THREE from 'three';
import type { Volume } from '@/lib/nifti';
import type { LabelStatistics } from '@/lib/segmentation';
import { compareComponentCounts } from '@/lib/component-diagnostic';
import { toggleLabelSelection, upsertLabelSurface, visibleSurfaceLabels } from '@/lib/label-selection';

export type MeshSummary = {
  surfaceAreaMm2: number;
  enclosedVolumeMm3: number | null;
  boundsMm: [number, number, number];
  vertexCount: number;
  faceCount: number;
  componentCount: number;
  componentCountBeforeSmoothing: number;
  smoothingChangedComponentCount: boolean;
  watertight: boolean;
  orientationConsistent: boolean;
};
type Surface = MeshSummary & { points: Float32Array; triangles: Uint32Array; areaMm2: number; volumeMm3: number; boundaryEdges: number; invalidEdges: number };
type WorkerHandle = { worker: Worker; finish: () => void };

function SurfaceMesh({ surface, color, opacity, centerOffset, onSelectWorld }: { surface: Surface; color: string; opacity: number; centerOffset: [number, number, number]; onSelectWorld: (point: [number, number, number]) => void }) {
  const geometry = useMemo(() => {
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.BufferAttribute(surface.points, 3));
    result.setIndex(new THREE.BufferAttribute(surface.triangles, 1));
    result.computeVertexNormals();
    result.computeBoundingSphere();
    return result;
  }, [surface]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} onClick={(event) => { event.stopPropagation(); onSelectWorld([event.point.x + centerOffset[0], event.point.y + centerOffset[1], event.point.z + centerOffset[2]]); }}><meshStandardMaterial color={color} roughness={0.44} metalness={0.08} transparent={opacity < 1} opacity={opacity} side={THREE.DoubleSide} /></mesh>;
}

function toSummary(surface: Surface): MeshSummary {
  return { surfaceAreaMm2: surface.areaMm2, enclosedVolumeMm3: surface.watertight && surface.orientationConsistent ? surface.volumeMm3 : null, boundsMm: surface.boundsMm, vertexCount: surface.vertexCount, faceCount: surface.faceCount, componentCount: surface.componentCount, componentCountBeforeSmoothing: surface.componentCountBeforeSmoothing, smoothingChangedComponentCount: surface.smoothingChangedComponentCount, watertight: surface.watertight, orientationConsistent: surface.orientationConsistent };
}

export default function SurfaceViewer({ mask, label, labelColor, labelNames, labelStats, selectedWorld, onMetrics, onSelectWorld, onExplainLabel }: { mask: Volume; label: number; labelColor: (id: number) => string; labelNames: Record<number, string>; labelStats: LabelStatistics[]; selectedWorld: [number, number, number] | null; onMetrics: (m: MeshSummary | null) => void; onSelectWorld: (point: [number, number, number]) => void; onExplainLabel: (id: number) => void }) {
  const workers = useRef(new Map<number, WorkerHandle>());
  const controls = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const [selectedLabels, setSelectedLabels] = useState<number[]>([label]);
  const [surfaces, setSurfaces] = useState<Record<number, Surface>>({});
  const [visibility, setVisibility] = useState<Record<number, boolean>>({});
  const [opacities, setOpacities] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [globalVisible, setGlobalVisible] = useState(true);
  const [smooth, setSmooth] = useState(true);
  const cancelled = useRef(false);
  const availableLabels = useMemo(() => { const found = new Set<number>(); for (const value of mask.data) if (Number.isInteger(value) && value > 0) found.add(value); return [...found].sort((a, b) => a - b); }, [mask]);

  useEffect(() => {
    const registry = workers.current;
    registry.forEach(({ worker, finish }) => { worker.terminate(); finish(); });
    registry.clear();
    setSurfaces({});
    setErrors({});
    setBusy(false);
    setSelectedLabels([]);
    setVisibility({});
    setOpacities({});
    return () => { registry.forEach(({ worker, finish }) => { worker.terminate(); finish(); }); registry.clear(); };
  }, [mask]);
  useEffect(() => { setSelectedLabels((old) => old.includes(label) ? old : [...old, label]); }, [label, mask]);
  const active = surfaces[label];
  useEffect(() => { onMetrics(active ? toSummary(active) : null); }, [active, onMetrics]);

  function extractOne(targetLabel: number): Promise<void> {
    setErrors((old) => { const next = { ...old }; delete next[targetLabel]; return next; });
    const binary = new Uint8Array(mask.data.length);
    for (let i = 0; i < binary.length; i++) binary[i] = mask.data[i] === targetLabel ? 1 : 0;
    const worker = new Worker(new URL('../lib/mesh.worker.ts', import.meta.url));
    return new Promise((resolve) => {
      let done = false;
      const finish = () => { if (done) return; done = true; worker.terminate(); workers.current.delete(targetLabel); resolve(); };
      workers.current.set(targetLabel, { worker, finish });
      worker.onmessage = (event: MessageEvent) => {
        if (!event.data.ok) setErrors((old) => ({ ...old, [targetLabel]: event.data.error || 'Surface extraction failed.' }));
        else {
          const result = event.data.result as Surface;
          if (!result.triangles.length) setErrors((old) => ({ ...old, [targetLabel]: 'No voxels were found for this segmentation label.' }));
          else { setSurfaces((old) => upsertLabelSurface<Surface>(old, targetLabel, { ...result, points: new Float32Array(result.points), triangles: new Uint32Array(result.triangles) })); setVisibility((old) => ({ ...old, [targetLabel]: old[targetLabel] ?? true })); setOpacities((old) => ({ ...old, [targetLabel]: old[targetLabel] ?? 0.9 })); }
        }
        finish();
      };
      worker.onerror = () => { setErrors((old) => ({ ...old, [targetLabel]: 'Surface worker failed. Check browser support and try again.' })); finish(); };
      worker.postMessage({ dims: mask.dims, values: binary.buffer, affine: mask.affine, smooth }, [binary.buffer]);
    });
  }
  async function reconstruct(targetLabels: number[]) {
    if (busy || !targetLabels.length) return;
    cancelled.current = false;
    setBusy(true);
    try { for (const targetLabel of targetLabels) { if (cancelled.current) break; await extractOne(targetLabel); } }
    finally { setBusy(false); }
  }
  function cancel() { cancelled.current = true; workers.current.forEach(({ worker, finish }) => { worker.terminate(); finish(); }); workers.current.clear(); setBusy(false); }
  function resetCamera() { const camera = controls.current; if (!camera) return; camera.object.position.set(distance * 0.72, distance * 0.6, distance * 0.9); camera.target.set(0, 0, 0); camera.update(); }
  function exportStl(targetLabel: number) {
    const surface = surfaces[targetLabel]; if (!surface) return;
    let body = 'solid vasculab\n';
    for (let i = 0; i < surface.triangles.length; i += 3) { const a = surface.triangles[i] * 3, b = surface.triangles[i + 1] * 3, c = surface.triangles[i + 2] * 3; const p = surface.points; const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, length = Math.hypot(nx, ny, nz) || 1; body += ` facet normal ${nx / length} ${ny / length} ${nz / length}\n  outer loop\n`; for (const k of [a, b, c]) body += `   vertex ${p[k]} ${p[k + 1]} ${p[k + 2]}\n`; body += '  endloop\n endfacet\n'; }
    body += 'endsolid vasculab'; const url = URL.createObjectURL(new Blob([body], { type: 'model/stl' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `vasculab-label-${targetLabel}.stl`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const center = useMemo<[number, number, number]>(() => {
    const values = Object.values(surfaces); if (!values.length) return [0, 0, 0];
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const surface of values) for (let i = 0; i < surface.points.length; i += 3) for (let axis = 0; axis < 3; axis++) { min[axis] = Math.min(min[axis], surface.points[i + axis]); max[axis] = Math.max(max[axis], surface.points[i + axis]); }
    return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  }, [surfaces]);
  const distance = useMemo(() => Math.max(20, ...Object.values(surfaces).flatMap((surface) => surface.boundsMm)) * 2.5, [surfaces]);
  const displayedLabels = visibleSurfaceLabels(surfaces, selectedLabels, visibility, globalVisible);

  return <div>
    <div className="surfacebar surface-actions"><button className="button" onClick={() => void reconstruct(selectedLabels)} disabled={busy || selectedLabels.length === 0}>{busy ? 'Reconstructing selected labels…' : `Reconstruct selected (${selectedLabels.length})`}</button>{busy && <button className="button secondary" onClick={cancel}>Cancel</button>}<label className="smooth"><input type="checkbox" checked={smooth} disabled={busy} onChange={(event) => setSmooth(event.target.checked)} /> Conservative smoothing on next reconstruction</label><button className="button secondary" onClick={() => setGlobalVisible((value) => !value)}>{globalVisible ? 'Hide all surfaces' : 'Show all surfaces'}</button><button className="button secondary" onClick={resetCamera}>Reset camera</button></div>
    <section className="surface-legend" aria-label="Multi-label model controls"><div className="surface-legend-title">Structure legend and visibility</div>{availableLabels.map((id) => <div className="surface-label-control" key={id}>
      <label className="surface-label-select"><input type="checkbox" checked={selectedLabels.includes(id)} onChange={() => setSelectedLabels((old) => toggleLabelSelection(old, id))} /><i style={{ background: labelColor(id) }} /><span>Label {id}{labelNames[id]?.trim() ? ` · ${labelNames[id].trim()}` : ''}</span></label>
      <span className="surface-label-summary">{labelStats.find((item) => item.label === id)?.voxelCount.toLocaleString() ?? '—'} voxels</span>
      {surfaces[id] ? <><label className="surface-label-select"><input type="checkbox" checked={visibility[id] !== false} onChange={(event) => setVisibility((old) => ({ ...old, [id]: event.target.checked }))} /> Visible</label><label className="surface-opacity">Opacity <input aria-label={`Label ${id} surface opacity`} type="range" min="0.1" max="1" step="0.05" value={opacities[id] ?? 0.9} onChange={(event) => setOpacities((old) => ({ ...old, [id]: Number(event.target.value) }))} /></label><button className="button secondary compact" onClick={() => void reconstruct([id])} disabled={busy}>Reconstruct</button><button className="button secondary compact" onClick={() => exportStl(id)}>Export STL</button></> : <button className="button secondary compact" onClick={() => void reconstruct([id])} disabled={busy}>Reconstruct</button>}
      {errors[id] && <div className="validation bad surface-label-error">{errors[id]}</div>}
    </div>)}</section>
    {busy && <div className="response" role="status">Extracting and checking each selected label independently in browser workers. Source segmentation remains unchanged.</div>}
    {displayedLabels.length ? <div className="surfacecanvas"><Canvas camera={{ position: [distance * 0.72, distance * 0.6, distance * 0.9], fov: 42 }}><color attach="background" args={['#14201d']} /><ambientLight intensity={1.25} /><directionalLight position={[1, 2, 3]} intensity={2} /><group position={center.map((value) => -value) as [number, number, number]}>{displayedLabels.map((id) => <SurfaceMesh key={id} surface={surfaces[id]} color={labelColor(id)} opacity={opacities[id] ?? 0.9} centerOffset={center} onSelectWorld={onSelectWorld} />)}{selectedWorld && <mesh position={selectedWorld}><sphereGeometry args={[Math.max(0.5, distance * 0.008), 16, 16]} /><meshBasicMaterial color="#fff4a3" /></mesh>}<OrbitControls ref={controls} makeDefault enableDamping /></group></Canvas></div> : <div className="empty3d"><div className="wire" /><div className="emptylabel">Select one or more labels, then reconstruct their surfaces</div></div>}
    {Object.keys(surfaces).length > 0 && <div className="mesh-inspections">{Object.entries(surfaces).map(([key, surface]) => { const id = Number(key); const stats = labelStats.find((item) => item.label === id); const diagnostic = compareComponentCounts(stats?.componentSizes6 ?? null, stats?.componentCount26 ?? null, surface.componentCountBeforeSmoothing, surface.componentCount); return <details className="mesh-inspection" key={id}><summary><i style={{ background: labelColor(id) }} />Label {id}{labelNames[id]?.trim() ? ` · ${labelNames[id].trim()}` : ''} — {surface.componentCount} mesh components</summary><div className="stats"><div className="stat"><span>SURFACE AREA</span><b>{(surface.areaMm2 / 100).toFixed(2)} cm²</b></div><div className="stat"><span>ENCLOSED VOLUME</span><b>{surface.watertight && surface.orientationConsistent ? `${(surface.volumeMm3 / 1000).toFixed(2)} cm³` : 'Unavailable'}</b></div><div className="stat"><span>6- / 26-NEIGHBOR VOXEL COMPONENTS</span><b>{stats ? `${stats.componentCount} / ${stats.componentCount26}` : 'Unavailable'}</b></div><div className="stat"><span>MESH COMPONENTS BEFORE / AFTER SMOOTHING</span><b>{surface.componentCountBeforeSmoothing} / {surface.componentCount}{surface.smoothingChangedComponentCount ? ' · count changed' : ' · count unchanged'}</b></div><div className="stat"><span>VERTICES / FACES</span><b>{surface.vertexCount.toLocaleString()} / {surface.faceCount.toLocaleString()}</b></div><div className="stat"><span>BOUNDS · mm</span><b>{surface.boundsMm.map((value) => value.toFixed(1)).join(' × ')}</b></div></div><p className="disclaimer">6-connected voxel sizes: {stats?.componentSizes6.join(', ') ?? 'Unavailable'} voxels. 26-connected sizes: {stats?.componentSizes26.join(', ') ?? 'Unavailable'} voxels. {diagnostic.explanations.join(' ')}</p><p className="disclaimer">Topology and surface measurements are mathematical properties, not medical quality assessments. Physical coordinates use the validated NIfTI affine. No mask components are deleted.</p><button className="button secondary compact" onClick={() => onExplainLabel(id)}>Explain this result</button></details>; })}</div>}
  </div>;
}
