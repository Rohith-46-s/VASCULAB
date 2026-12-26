import { describe, expect, it } from 'vitest';
import { measureTriangleMesh } from './mesh-metrics';
describe('triangle mesh measurements',()=>{
 const pts=new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1]);
 it('calculates measurements, face and vertex counts, connected components and watertight orientation',()=>{const m=measureTriangleMesh(pts,new Uint32Array([0,2,1,0,1,3,0,3,2,1,2,3]));expect(m.areaMm2).toBeCloseTo(0.5*3+Math.sqrt(3)/2,6);expect(m.volumeMm3).toBeCloseTo(1/6,6);expect(m.boundsMm).toEqual([1,1,1]);expect(m.boundaryEdges).toBe(0);expect(m.invalidEdges).toBe(0);expect(m.faceCount).toBe(4);expect(m.vertexCount).toBe(4);expect(m.componentCount).toBe(1);expect(m.watertight).toBe(true);expect(m.orientationConsistent).toBe(true)});
 it('counts disconnected triangle components and withholds volume for open surfaces',()=>{const m=measureTriangleMesh(new Float32Array([...pts,3,0,0,4,0,0,3,1,0]),new Uint32Array([0,1,2,4,5,6]));expect(m.componentCount).toBe(2);expect(m.watertight).toBe(false);expect(Number.isNaN(m.volumeMm3)).toBe(true)});
 it('reports open edges when a triangle is missing',()=>{const m=measureTriangleMesh(pts,new Uint32Array([0,2,1,0,1,3,0,3,2]));expect(m.boundaryEdges).toBe(3)});
 it('rejects invalid triangle indices',()=>expect(()=>measureTriangleMesh(pts,new Uint32Array([0,1,99]))).toThrow('out-of-range'));
});
