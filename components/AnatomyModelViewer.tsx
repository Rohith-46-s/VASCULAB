'use client';

import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { formatComponentLabel } from '@/lib/anatomy-manifest';

export type AnatomyViewMode = 'solid' | 'wireframe' | 'xray';

export type AnatomyModelMetadata = {
  meshCount: number;
  vertexCount: number;
  triangleCount: number;
  bounds: [number, number, number];
};

function normalizeSceneClone(scene: THREE.Group): {
  clone: THREE.Group;
  sphereRadius: number;
} {
  const clone = scene.clone(true);
  clone.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry = mesh.geometry.clone();
    if (!mesh.geometry.attributes.normal) {
      mesh.geometry.computeVertexNormals();
    }
    if (mesh.material) {
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map((material) => material.clone())
        : mesh.material.clone();
    } else {
      mesh.material = new THREE.MeshStandardMaterial({
        color: '#c9887a',
        roughness: 0.55,
        metalness: 0.05,
      });
    }
  });

  clone.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(clone);
  let sphereRadius = 1.25;
  if (!bounds.isEmpty()) {
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const extent = Math.max(size.x, size.y, size.z);
    if (extent > 0) {
      const scaleFactor = 2.6 / extent;
      clone.scale.multiplyScalar(scaleFactor);
      clone.position.sub(center.multiplyScalar(scaleFactor));
    }
    clone.updateMatrixWorld(true);
    const scaledBounds = new THREE.Box3().setFromObject(clone);
    const sphere = scaledBounds.getBoundingSphere(new THREE.Sphere());
    if (sphere.radius > 0 && Number.isFinite(sphere.radius)) {
      sphereRadius = sphere.radius;
    }
  }
  return { clone, sphereRadius };
}

function CameraController({
  radius,
  resetSignal,
  controlsRef,
}: {
  radius: number;
  resetSignal: number;
  controlsRef: React.MutableRefObject<ComponentRef<typeof OrbitControls> | null>;
}) {
  const { camera } = useThree();

  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    const fovRad = THREE.MathUtils.degToRad(perspective.fov || 42);
    const fitDistance = Math.max(2.6, (radius / Math.sin(fovRad / 2)) * 1.18);
    // Slight three-quarter front angle so depth and curves read clearly.
    perspective.position.set(fitDistance * 0.48, fitDistance * 0.24, fitDistance * 0.92);
    perspective.near = Math.max(0.01, radius * 0.02);
    perspective.far = Math.max(50, fitDistance * 12);
    perspective.updateProjectionMatrix();
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.minDistance = Math.max(0.6, radius * 0.65);
      controlsRef.current.maxDistance = Math.max(8, fitDistance * 3.5);
      controlsRef.current.update();
    }
  }, [camera, radius, resetSignal, controlsRef]);

  return null;
}

function ModelScene({
  url,
  selected,
  isolate,
  opacities,
  color,
  highlightSelected,
  visible,
  viewMode,
  onRadius,
}: {
  url: string;
  selected: string;
  isolate: boolean;
  opacities: Record<string, number>;
  color: string;
  highlightSelected: boolean;
  visible: Record<string, boolean>;
  viewMode: AnatomyViewMode;
  onRadius: (radius: number) => void;
}) {
  const { scene } = useGLTF(url);
  const { clone: model, sphereRadius } = useMemo(() => normalizeSceneClone(scene), [scene]);

  useEffect(() => {
    onRadius(sphereRadius);
  }, [sphereRadius, onRadius]);

  useEffect(() => {
    return () => {
      model.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((material) => material.dispose());
      });
    };
  }, [model]);

  useEffect(() => {
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const name = mesh.name || 'Unnamed mesh';
      const isSelected = name === selected;
      const baseOpacity = opacities[name] ?? 1;
      const effectiveOpacity =
        viewMode === 'xray' ? Math.min(baseOpacity, isSelected ? 0.92 : 0.24) : baseOpacity;

      mesh.visible = visible[name] !== false && (!isolate || isSelected);
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => {
        material.transparent = effectiveOpacity < 0.999;
        material.opacity = effectiveOpacity;
        material.depthWrite = effectiveOpacity > 0.65;
        if ('wireframe' in material) {
          (material as THREE.MeshStandardMaterial).wireframe = viewMode === 'wireframe';
        }
        if ('side' in material) {
          material.side = THREE.DoubleSide;
        }
        if ('color' in material) {
          const standard = material as THREE.MeshStandardMaterial;
          if (material.userData.vasculabBaseColor === undefined) {
            material.userData.vasculabBaseColor = standard.color.getHex();
          }
          if (highlightSelected && isSelected) {
            standard.color.set(color);
          } else {
            standard.color.setHex(material.userData.vasculabBaseColor as number);
          }
        }
        material.needsUpdate = true;
      });
    });
  }, [model, selected, isolate, opacities, color, highlightSelected, visible, viewMode]);

  return <primitive object={model} />;
}

class ModelErrorBoundary extends Component<
  { children: ReactNode; resetKey: string },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="biolab-canvas-error" role="alert">
          This GLB could not be loaded in the 3D viewer. Try another model or verify that the file is a valid, self-contained GLB.
        </div>
      );
    }
    return this.props.children;
  }
}

function LoadedModel({
  url,
  selected,
  isolate,
  opacities,
  color,
  highlightSelected,
  visible,
  viewMode,
  onNames,
  onMetadata,
  onRadius,
}: {
  url: string;
  selected: string;
  isolate: boolean;
  opacities: Record<string, number>;
  color: string;
  highlightSelected: boolean;
  visible: Record<string, boolean>;
  viewMode: AnatomyViewMode;
  onNames: (names: string[]) => void;
  onMetadata?: (meta: AnatomyModelMetadata) => void;
  onRadius: (radius: number) => void;
}) {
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

  return (
    <ModelScene
      url={url}
      selected={selected}
      isolate={isolate}
      opacities={opacities}
      color={color}
      highlightSelected={highlightSelected}
      visible={visible}
      viewMode={viewMode}
      onRadius={onRadius}
    />
  );
}

export function AnatomyModelViewer({
  file,
  modelUrl,
  provenanceNote,
  onMetadata,
}: {
  file?: File;
  modelUrl?: string;
  provenanceNote?: string;
  onMetadata?: (meta: AnatomyModelMetadata) => void;
}) {
  const [url, setUrl] = useState('');
  const [names, setNames] = useState<string[]>([]);
  const [selected, setSelected] = useState('');
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [isolate, setIsolate] = useState(false);
  const [opacities, setOpacities] = useState<Record<string, number>>({});
  const [color, setColor] = useState('#d77868');
  const [highlightSelected, setHighlightSelected] = useState(false);
  const [viewMode, setViewMode] = useState<AnatomyViewMode>('solid');
  const [search, setSearch] = useState('');
  const [radius, setRadius] = useState(1.3);
  const [resetSignal, setResetSignal] = useState(0);
  const controls = useRef<ComponentRef<typeof OrbitControls> | null>(null);

  useEffect(() => {
    setNames([]);
    setSelected('');
    setVisible({});
    setIsolate(false);
    setOpacities({});
    setHighlightSelected(false);
    setViewMode('solid');
    setSearch('');
    setResetSignal((old) => old + 1);

    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setUrl(objectUrl);
      return () => {
        useGLTF.clear(objectUrl);
        URL.revokeObjectURL(objectUrl);
      };
    }

    if (modelUrl) {
      setUrl(modelUrl);
      return () => {
        useGLTF.clear(modelUrl);
      };
    }

    setUrl('');
    return undefined;
  }, [file, modelUrl]);

  useEffect(() => {
    if (!selected && names.length) setSelected(names[0]);
  }, [names, selected]);

  const handleRadius = useCallback((nextRadius: number) => {
    setRadius(nextRadius);
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return names;
    return names.filter(
      (name) =>
        name.toLowerCase().includes(query) ||
        formatComponentLabel(name).toLowerCase().includes(query)
    );
  }, [names, search]);

  const hiddenCount = names.filter((name) => visible[name] === false).length;

  return (
    <div className="anatomy-model-layout">
      <div className="anatomy-model-controls">
        <div className="view-mode-bar" role="group" aria-label="3D view mode">
          {(
            [
              ['solid', 'Solid'],
              ['xray', 'X-Ray'],
              ['wireframe', 'Wireframe'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`tag ${viewMode === key ? 'active-filter' : ''}`}
              aria-pressed={viewMode === key}
              onClick={() => setViewMode(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="expfield">
          Search structures ({names.length})
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search named structures"
          />
        </label>

        <div className="anatomy-part-list">
          {names.length ? (
            filtered.length ? (
              filtered.map((name) => (
                <label className="anatomy-part" key={name}>
                  <input
                    type="checkbox"
                    checked={visible[name] !== false}
                    onChange={(event) =>
                      setVisible((old) => ({ ...old, [name]: event.target.checked }))
                    }
                  />
                  <button
                    type="button"
                    className={selected === name ? 'selected' : ''}
                    title={name}
                    onClick={() => {
                      setSelected(name);
                      setHighlightSelected(true);
                    }}
                  >
                    {formatComponentLabel(name)}
                  </button>
                  <button
                    type="button"
                    aria-label={`Isolate ${formatComponentLabel(name)}`}
                    onClick={() => {
                      setSelected(name);
                      setHighlightSelected(true);
                      setIsolate(true);
                    }}
                  >
                    Isolate
                  </button>
                </label>
              ))
            ) : (
              <div className="emptylist">No structures match &ldquo;{search}&rdquo;.</div>
            )
          ) : (
            <div className="emptylist">Reading structure names from GLB…</div>
          )}
        </div>

        <label className="license-check">
          <input
            type="checkbox"
            checked={highlightSelected}
            onChange={(event) => setHighlightSelected(event.target.checked)}
          />
          Highlight selected structure
        </label>

        {highlightSelected && (
          <label className="expfield">
            Highlight color
            <input type="color" value={color} onChange={(event) => setColor(event.target.value)} />
          </label>
        )}

        <label className="expfield">
          Selected opacity ({Math.round((opacities[selected] ?? 1) * 100)}%)
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={opacities[selected] ?? 1}
            onChange={(event) =>
              setOpacities((old) => ({ ...old, [selected]: Number(event.target.value) }))
            }
          />
        </label>

        <div className="labactions">
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setIsolate(false);
              setVisible({});
              setOpacities({});
              setHighlightSelected(false);
              setViewMode('solid');
            }}
          >
            {hiddenCount > 0 || isolate ? 'Restore all parts' : 'Reset appearance'}
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => setResetSignal((old) => old + 1)}
          >
            Reset camera
          </button>
        </div>

        <p className="disclaimer">
          {provenanceNote ||
            'Mesh names come from this user-provided file. VASCULAB does not verify that a named mesh is anatomically correct.'}
        </p>
      </div>

      <div className="anatomy-canvas">
        <ModelErrorBoundary resetKey={url}>
          <Canvas dpr={[1, 2]} camera={{ position: [0, 0.8, 4.4], fov: 42 }}>
            <color attach="background" args={['#101917']} />
            <hemisphereLight args={['#f4f7f5', '#2a3632', 1.1]} />
            <directionalLight position={[4, 6, 5]} intensity={1.75} color="#fffaf5" />
            <directionalLight position={[-4, 2, -3]} intensity={0.85} color="#cfe0db" />
            <directionalLight position={[0, -5, 2]} intensity={0.45} color="#b8c9c4" />
            <CameraController radius={radius} resetSignal={resetSignal} controlsRef={controls} />
            <Suspense fallback={null}>
              {url && (
                <LoadedModel
                  url={url}
                  selected={selected}
                  isolate={isolate}
                  opacities={opacities}
                  color={color}
                  highlightSelected={highlightSelected}
                  visible={visible}
                  viewMode={viewMode}
                  onNames={setNames}
                  onMetadata={onMetadata}
                  onRadius={handleRadius}
                />
              )}
            </Suspense>
            <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.08} />
          </Canvas>
        </ModelErrorBoundary>
        {!names.length && (
          <div className="anatomy-loading" role="status">
            Loading 3D anatomy model…
          </div>
        )}
      </div>
    </div>
  );
}
