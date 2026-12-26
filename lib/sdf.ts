export type SdfAtom = { x: number; y: number; z: number; element: string };
export type SdfBond = { a: number; b: number; order: number };
export type SdfMolecule = { atoms: SdfAtom[]; bonds: SdfBond[] };

export function parseSdf3d(text: string): SdfMolecule {
  if (typeof text !== 'string' || text.length > 2_000_000) throw new Error('Structure data is missing or exceeds the size limit.');
  const lines = text.replace(/\r/g, '').split('\n');
  const countsLine = lines.findIndex((line) => line.includes('V2000'));
  if (countsLine < 0) throw new Error('PubChem did not provide a supported V2000 3D structure.');
  const counts = lines[countsLine];
  const atomCount = Number.parseInt(counts.slice(0, 3).trim(), 10), bondCount = Number.parseInt(counts.slice(3, 6).trim(), 10);
  if (!Number.isInteger(atomCount) || atomCount < 1 || atomCount > 2000 || !Number.isInteger(bondCount) || bondCount < 0 || bondCount > 4000) throw new Error('Structure atom or bond count is outside supported limits.');
  const atoms: SdfAtom[] = [];
  for (let index = 0; index < atomCount; index++) {
    const line = lines[countsLine + 1 + index]; if (!line) throw new Error('Structure atom data is incomplete.');
    const x = Number(line.slice(0, 10)), y = Number(line.slice(10, 20)), z = Number(line.slice(20, 30)), element = line.slice(31, 34).trim();
    if (![x, y, z].every(Number.isFinite) || !/^[A-Z][a-z]?$/.test(element)) throw new Error('Structure contains an invalid atom or coordinate.');
    atoms.push({ x, y, z, element });
  }
  const bonds: SdfBond[] = [];
  for (let index = 0; index < bondCount; index++) {
    const line = lines[countsLine + 1 + atomCount + index]; if (!line) throw new Error('Structure bond data is incomplete.');
    const a = Number.parseInt(line.slice(0, 3), 10) - 1, b = Number.parseInt(line.slice(3, 6), 10) - 1, order = Number.parseInt(line.slice(6, 9), 10);
    if (![a, b].every(Number.isInteger) || a < 0 || b < 0 || a >= atomCount || b >= atomCount || ![1, 2, 3, 4].includes(order)) throw new Error('Structure contains an invalid bond.');
    bonds.push({ a, b, order });
  }
  return { atoms, bonds };
}
