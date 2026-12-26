import { describe, expect, it } from 'vitest';
import { measureTriangleMesh } from './mesh-metrics';
describe('triangle mesh measurements',()=>{
 const pts=new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1]);
 it('calculates tetrahedron surface area, enclosed volume, bounds, and closed topology',()=>{const m=measureTriangleMesh(pts,new Uint32Array([0,2,1,0,1,3,0,3,2,1,2,3]));expect(m.areaMm2).toBeCloseTo(0.5*3+Math.sqrt(3)/2,6);expect(m.volumeMm3).toBeCloseTo(1/6,6);expect(m.boundsMm).toEqual([1,1,1]);expect(m.boundaryEdges).toBe(0);expect(m.invalidEdges).toBe(0)});
 it('reports open edges when a triangle is missing',()=>{const m=measureTriangleMesh(pts,new Uint32Array([0,2,1,0,1,3,0,3,2]));expect(m.boundaryEdges).toBe(3)});
 it('rejects invalid triangle indices',()=>expect(()=>measureTriangleMesh(pts,new Uint32Array([0,1,99]))).toThrow('out-of-range'));
});
