'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { parseSdf3d, type SdfMolecule } from '@/lib/sdf';

const ELEMENT_COLORS: Record<string, string> = { C: '#40494d', H: '#e9edf0', N: '#4b79d1', O: '#e5564d', S: '#e5c54d', P: '#e38c45', F: '#68b982', Cl: '#68b982', Br: '#9e6656', I: '#8068b1' };
function MolecularScene({ molecule, style, selected, selectedBond, onSelect, onSelectBond }: { molecule: SdfMolecule; style: 'ball-stick' | 'space-fill'; selected: number | null; selectedBond: number | null; onSelect: (index: number) => void; onSelectBond: (index: number) => void }) {
  const center = useMemo(() => { const xs = molecule.atoms.map((atom) => atom.x), ys = molecule.atoms.map((atom) => atom.y), zs = molecule.atoms.map((atom) => atom.z); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2] as const; }, [molecule]);
  return <group position={center.map((value) => -value) as [number, number, number]}>
    {molecule.bonds.map((bond, index) => { const a = molecule.atoms[bond.a], b = molecule.atoms[bond.b], start = new THREE.Vector3(a.x, a.y, a.z), end = new THREE.Vector3(b.x, b.y, b.z), delta = end.clone().sub(start), middle = start.clone().add(end).multiplyScalar(.5); const radius = style === 'ball-stick' ? .07 : .035; return <mesh key={`bond-${index}`} position={middle} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize())} onClick={(event) => { event.stopPropagation(); onSelectBond(index); }}><cylinderGeometry args={[radius, radius, delta.length(), 8]} /><meshStandardMaterial color={selectedBond === index ? '#f2c94c' : '#a9b3b7'} /></mesh>; })}
    {molecule.atoms.map((atom, index) => <mesh key={`atom-${index}`} position={[atom.x, atom.y, atom.z]} onClick={(event) => { event.stopPropagation(); onSelect(index); }}><sphereGeometry args={[style === 'space-fill' ? .33 : atom.element === 'H' ? .12 : .2, 16, 12]} /><meshStandardMaterial color={selected === index ? '#f2c94c' : ELEMENT_COLORS[atom.element] ?? '#997eaf'} roughness={.45} /></mesh>)}
  </group>;
}

export function MoleculeViewer({ cid, name }: { cid: number; name: string }) {
  const [molecule, setMolecule] = useState<SdfMolecule | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [style, setStyle] = useState<'ball-stick' | 'space-fill'>('ball-stick');
  const [selected, setSelected] = useState<number | null>(null);
  const [selectedBond, setSelectedBond] = useState<number | null>(null);
  useEffect(() => { const controller = new AbortController(); setBusy(true); setError(''); setMolecule(null); setSelected(null); setSelectedBond(null); fetch(`/api/compound/${cid}`, { signal: controller.signal }).then(async (response) => { if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error ?? '3D conformer unavailable.'); } return response.text(); }).then((sdf) => setMolecule(parseSdf3d(sdf))).catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load molecular structure.'); }).finally(() => { if (!controller.signal.aborted) setBusy(false); }); return () => controller.abort(); }, [cid]);
  return <div className="molecule-viewer"><div className="molecule-canvas">{molecule ? <Canvas camera={{ position: [0, 0, 7], fov: 42 }}><color attach="background" args={['#14201d']} /><ambientLight intensity={1.4} /><directionalLight position={[3, 4, 5]} intensity={2} /><MolecularScene molecule={molecule} style={style} selected={selected} selectedBond={selectedBond} onSelect={(index) => { setSelected(index); setSelectedBond(null); }} onSelectBond={(index) => { setSelectedBond(index); setSelected(null); }} /><OrbitControls makeDefault enableDamping /></Canvas> : <div className="biolab-canvas-error" role="status">{busy ? `Loading PubChem 3D conformer for ${name}…` : error || '3D conformer unavailable.'}</div>}</div><div className="molecule-tools"><label>Display style<select className="input" value={style} onChange={(event) => setStyle(event.target.value as typeof style)}><option value="ball-stick">Ball and stick</option><option value="space-fill">Space filling (illustrative spheres)</option></select></label><button className="button secondary" onClick={() => { setSelected(null); setSelectedBond(null); }}>Clear atom/bond selection</button>{selected !== null && molecule && <div className="response">Atom {selected + 1}: {molecule.atoms[selected].element} · coordinates from PubChem computed conformer (Å).</div>}{selectedBond !== null && molecule && <div className="response">Bond {selectedBond + 1}: atom {molecule.bonds[selectedBond].a + 1} ({molecule.atoms[molecule.bonds[selectedBond].a].element}) to atom {molecule.bonds[selectedBond].b + 1} ({molecule.atoms[molecule.bonds[selectedBond].b].element}); bond order {molecule.bonds[selectedBond].order}.</div>}<p className="disclaimer">This is a PubChem-computed 3D conformer where available, not an experimentally measured binding pose. Atom/bond geometry is displayed from the retrieved SDF; sphere sizes are illustrative.</p></div></div>;
}
