import { describe, expect, it } from 'vitest';
import { readNifti, validatePair, type Volume } from './nifti';

function volume(overrides:Partial<Volume>={}):Volume{return {name:'fixture.nii',dims:[3,4,5],spacing:[1,1.2,2],spatialUnit:'mm',data:new Float32Array(60),affine:[[1,0,0,10],[0,1.2,0,-4],[0,0,2,7],[0,0,0,1]],affineSource:'sform',header:{},...overrides}}
describe('NIfTI mask geometry validation',()=>{
 it('accepts dimensions, spacing and affine that match',()=>expect(validatePair(volume(),volume())).toEqual([]));
 it('rejects dimension mismatches',()=>expect(validatePair(volume(),volume({dims:[3,4,6]})).join(' ')).toContain('Dimensions differ'));
 it('rejects voxel spacing mismatches',()=>expect(validatePair(volume(),volume({spacing:[1,1.2,2.1]})).join(' ')).toContain('Voxel spacing differs'));
 it('rejects a different physical origin',()=>expect(validatePair(volume(),volume({affine:[[1,0,0,11],[0,1.2,0,-4],[0,0,2,7],[0,0,0,1]]})).join(' ')).toContain('origins differ'));
 it('rejects missing coded origin or orientation',()=>expect(validatePair(volume(),volume({affineSource:'fallback'})).join(' ')).toContain('cannot be verified'));
});
function syntheticNifti(){const buffer=new ArrayBuffer(356);const v=new DataView(buffer);v.setInt32(0,348,true);v.setInt16(40,3,true);v.setInt16(42,2,true);v.setInt16(44,2,true);v.setInt16(46,1,true);v.setInt16(48,1,true);v.setInt16(70,2,true);v.setInt16(72,8,true);v.setFloat32(80,1,true);v.setFloat32(84,1.5,true);v.setFloat32(88,2,true);v.setFloat32(108,352,true);v.setFloat32(112,2,true);v.setFloat32(116,-1,true);v.setUint8(123,2);v.setInt16(252,0,true);v.setInt16(254,1,true);[1,0,0,10].forEach((n,i)=>v.setFloat32(280+i*4,n,true));[0,1.5,0,-4].forEach((n,i)=>v.setFloat32(296+i*4,n,true));[0,0,2,7].forEach((n,i)=>v.setFloat32(312+i*4,n,true));v.setUint8(344,110);v.setUint8(345,43);v.setUint8(346,49);new Uint8Array(buffer,352,4).set([1,2,3,4]);return new File([buffer],'synthetic.nii')}
describe('NIfTI import parsing',()=>{
 it('reads a small synthetic NIfTI header, applies scaling, and preserves mm affine geometry',async()=>{const volume=await readNifti(syntheticNifti());expect(volume.dims).toEqual([2,2,1]);expect(volume.spacing).toEqual([1,1.5,2]);expect(volume.spatialUnit).toBe('mm');expect(Array.from(volume.data)).toEqual([1,3,5,7]);expect(volume.affine[0][3]).toBe(10);expect(volume.affine[1][3]).toBe(-4);expect(volume.affineSource).toBe('sform')});
});
