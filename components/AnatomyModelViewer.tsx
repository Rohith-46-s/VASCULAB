'use client';

import { Component, Suspense, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

function ModelScene({ url, selected, isolate, opacities, color, visible }: { url: string; selected: string; isolate: boolean; opacities: Record<string, number>; color: string; visible: Record<string, boolean> }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => { const clone = scene.clone(true); clone.traverse((object) => { const mesh = object as THREE.Mesh; if (mesh.isMesh) { mesh.geometry = mesh.geometry.clone(); if (mesh.material) mesh.material = Array.isArray(mesh.material) ? mesh.material.map((material) => material.clone()) : mesh.material.clone(); } }); const bounds = new THREE.Box3().setFromObject(clone); if (!bounds.isEmpty()) { const size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3()), extent = Math.max(size.x, size.y, size.z); if (extent > 0) clone.scale.multiplyScalar(2.5 / extent); clone.position.sub(center.multiplyScalar(clone.scale.x)); } return clone; }, [scene]);
  useEffect(() => () => { model.traverse((object) => { const mesh = object as THREE.Mesh; if (mesh.isMesh) { mesh.geometry.dispose(); const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]; materials.forEach((material) => material.dispose()); } }); }, [model]);
  useEffect(() => { model.traverse((object) => { const mesh = object as THREE.Mesh; if (!mesh.isMesh) return; const name = mesh.name || 'Unnamed mesh', opacity = opacities[name] ?? 1; mesh.visible = visible[name] !== false && (!isolate || name === selected); const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]; materials.forEach((material) => { material.transparent = opacity < 1; material.opacity = opacity; if ('color' in material) { const standard = material as THREE.MeshStandardMaterial; if (material.userData.vasculabBaseColor === undefined) material.userData.vasculabBaseColor = standard.color.getHex(); standard.color.set(name === selected ? color : material.userData.vasculabBaseColor); } material.needsUpdate = true; }); }); }, [model, selected, isolate, opacities, color, visible]);
  return <primitive object={model} />;
}

class ModelErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="biolab-canvas-error">This GLB could not be loaded. Choose a valid self-contained GLB file and try again.</div> : this.props.children; }
}

export type AnatomyModelMetadata = {
  meshCount: number;
  vertexCount: number;
  triangleCount: number;
  bounds: [number, number, number];
};

export function AnatomyModelViewer({ file, onMetadata }: { file: File; onMetadata?: (meta: AnatomyModelMetadata) => void }) {
  const [url, setUrl] = useState('');
  const [names, setNames] = useState<string[]>([]);
  const [selected, setSelected] = useState('');
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [isolate, setIsolate] = useState(false);
  const [opacities, setOpacities] = useState<Record<string, number>>({});
  const [color, setColor] = useState('#d77868');
  const [search, setSearch] = useState('');
  const controls = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  useEffect(() => { const objectUrl = URL.createObjectURL(file); setUrl(objectUrl); setNames([]); setSelected(''); return () => { useGLTF.clear(objectUrl); URL.revokeObjectURL(objectUrl); }; }, [file]);
  useEffect(() => { if (!selected && names.length) setSelected(names[0]); }, [names, selected]);
  const filtered = names.filter((name) => name.toLowerCase().includes(search.toLowerCase()));
  return <div className="anatomy-model-layout"><div className="anatomy-model-controls"><label className="expfield">Search model parts<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search named meshes" /></label><div className="anatomy-part-list">{names.length ? filtered.map((name) => <label className="anatomy-part" key={name}><input type="checkbox" checked={visible[name] !== false} onChange={(event) => setVisible((old) => ({ ...old, [name]: event.target.checked }))} /><button type="button" className={selected === name ? 'selected' : ''} onClick={() => setSelected(name)}>{name}</button><button type="button" aria-label={`Isolate ${name}`} onClick={() => { setSelected(name); setIsolate(true); }}>Isolate</button></label>) : <div className="emptylist">Reading structure names from GLB…</div>}</div><label className="expfield">Selected structure color<input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label><label className="expfield">Selected structure opacity <input type="range" min="0.15" max="1" step="0.05" value={opacities[selected] ?? 1} onChange={(event) => setOpacities((old) => ({ ...old, [selected]: Number(event.target.value) }))} /></label><div className="labactions"><button className="button secondary" onClick={() => { setIsolate(false); setVisible({}); setOpacities({}); }}>Restore complete model</button><button className="button secondary" onClick={() => controls.current?.reset()}>Reset camera</button></div><p className="disclaimer">Mesh names come from this user-provided file. VASCULAB does not verify that a named mesh is anatomically correct.</p></div><div className="anatomy-canvas"><ModelErrorBoundary><Canvas camera={{ position: [0, 0, 5], fov: 42 }}><color attach="background" args={['#14201d']} /><ambientLight intensity={1.35} /><directionalLight position={[3, 4, 5]} intensity={2} /><Suspense fallback={null}>{url && <LoadedModel url={url} selected={selected} isolate={isolate} opacities={opacities} color={color} visible={visible} onNames={setNames} onMetadata={onMetadata} />}</Suspense><OrbitControls ref={controls} makeDefault enableDamping /></Canvas></ModelErrorBoundary>{!names.length && <div className="anatomy-loading" role="status">Loading local GLB…</div>}</div></div>;
}

function LoadedModel({ url, selected, isolate, opacities, color, visible, onNames, onMetadata }: { url: string; selected: string; isolate: boolean; opacities: Record<string, number>; color: string; visible: Record<string, boolean>; onNames: (names: string[]) => void; onMetadata?: (meta: AnatomyModelMetadata) => void }) {
  const { scene } = useGLTF(url);
  useEffect(() => {
    const found = new Set<string>();
    let meshCount = 0;
    let vertexCount = 0;
    let triangleCount = 0;
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      meshCount += 1;
      found.add(mesh.name || 'Unnamed mesh');
      const pos = mesh.geometry?.attributes?.position;
      if (pos) vertexCount += pos.count;
      if (mesh.geometry?.index) triangleCount += Math.floor(mesh.geometry.index.count / 3);
      else if (pos) triangleCount += Math.floor(pos.count / 3);
    });
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.isEmpty() ? new THREE.Vector3(0, 0, 0) : box.getSize(new THREE.Vector3());
    onNames([...found].sort());
    onMetadata?.({ meshCount, vertexCount, triangleCount, bounds: [size.x, size.y, size.z] });
  }, [scene, onNames, onMetadata]);
  return <ModelScene url={url} selected={selected} isolate={isolate} opacities={opacities} color={color} visible={visible} />;
}
