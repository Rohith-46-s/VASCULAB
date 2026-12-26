import { describe, expect, it } from 'vitest';
import { parseSdf3d } from './sdf';

const sdf = `Example\n  PubChem\n\n  2  1  0  0  0  0            999 V2000\n    0.0000    0.0000    0.0000 C   0  0  0  0  0  0  0  0  0  0  0  0\n    1.2500    0.0000    0.0000 O   0  0  0  0  0  0  0  0  0  0  0  0\n  1  2  2  0  0  0  0\nM  END\n`;
describe('PubChem SDF parsing', () => {
  it('parses 3D coordinates, elements, and bond order', () => { expect(parseSdf3d(sdf)).toEqual({ atoms: [{ x: 0, y: 0, z: 0, element: 'C' }, { x: 1.25, y: 0, z: 0, element: 'O' }], bonds: [{ a: 0, b: 1, order: 2 }] }); });
  it('rejects malformed, oversized, and invalid bond data', () => { expect(() => parseSdf3d('not an SDF')).toThrow(); expect(() => parseSdf3d('x'.repeat(2_000_001))).toThrow(); expect(() => parseSdf3d(sdf.replace('  1  2  2', '  1  9  2'))).toThrow(); });
});
