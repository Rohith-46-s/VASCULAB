import { describe,expect,it } from 'vitest';
import { analyzeSegmentation } from './segmentation';
describe('segmentation label analysis',()=>{
 it('counts voxels and converts to physical volume',()=>{const stats=analyzeSegmentation(new Float32Array([0,1,1,0,2,2,0,0]),[2,2,2],[.5,1,2]);expect(stats.find(s=>s.label===1)?.voxelCount).toBe(2);expect(stats.find(s=>s.label===1)?.volumeMm3).toBe(2);expect(stats.find(s=>s.label===0)?.voxelCount).toBe(4)});
 it('counts 6-connected components and largest component size',()=>{const stats=analyzeSegmentation(new Float32Array([1,1,1,0,1]),[5,1,1],[1,1,1]).find(s=>s.label===1);expect(stats?.componentCount).toBe(2);expect(stats?.largestComponentVoxels).toBe(3)});
 it('rejects geometry that disagrees with the supplied data',()=>expect(()=>analyzeSegmentation(new Float32Array([1]),[2,1,1],[1,1,1])).toThrow('dimensions'));
 it('rejects invalid spacing',()=>expect(()=>analyzeSegmentation(new Float32Array([1]),[1,1,1],[0,1,1])).toThrow('spacing'));
 it('withholds physical volume when spatial units are unknown',()=>expect(analyzeSegmentation(new Float32Array([1]),[1,1,1],null)[0].volumeMm3).toBeNull());
});
