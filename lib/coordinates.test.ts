import { describe,expect,it } from 'vitest';
import { voxelToWorld,worldToVoxel } from './coordinates';
describe('NIfTI voxel/world transforms',()=>{
 it('round trips an anisotropic axis-aligned transform with origin',()=>{const affine=[[2,0,0,10],[0,3,0,-5],[0,0,4,7],[0,0,0,1]],voxel:[number,number,number]=[4,2,1],world=voxelToWorld(affine,voxel);expect(world).toEqual([18,1,11]);expect(worldToVoxel(affine,world!)).toEqual(voxel)});
 it('round trips a rotated and reflected transform without swapping world and voxel axes',()=>{const affine=[[0,-2,0,20],[3,0,0,4],[0,0,-5,11],[0,0,0,1]],voxel:[number,number,number]=[4,2,1],world=voxelToWorld(affine,voxel);expect(world).toEqual([16,16,6]);expect(worldToVoxel(affine,world!)).toEqual(voxel)});
 it('returns unavailable for singular, malformed, or non-finite transforms',()=>{expect(worldToVoxel([[1,0,0,0],[2,0,0,0],[0,0,1,0],[0,0,0,1]],[0,0,0])).toBeNull();expect(voxelToWorld([[1,0],[0,1]],[1,1,1])).toBeNull();expect(worldToVoxel([[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1],[0,0,0,0]],[NaN,0,0])).toBeNull()});
});
