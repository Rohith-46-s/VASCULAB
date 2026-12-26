import { describe, expect, it } from 'vitest';
import { validatePair, type Volume } from './nifti';

function volume(overrides:Partial<Volume>={}):Volume{return {name:'fixture.nii',dims:[3,4,5],spacing:[1,1.2,2],spatialUnit:'mm',data:new Float32Array(60),affine:[[1,0,0,10],[0,1.2,0,-4],[0,0,2,7],[0,0,0,1]],affineSource:'sform',header:{},...overrides}}
describe('NIfTI mask geometry validation',()=>{
 it('accepts dimensions, spacing and affine that match',()=>expect(validatePair(volume(),volume())).toEqual([]));
 it('rejects dimension mismatches',()=>expect(validatePair(volume(),volume({dims:[3,4,6]})).join(' ')).toContain('Dimensions differ'));
 it('rejects voxel spacing mismatches',()=>expect(validatePair(volume(),volume({spacing:[1,1.2,2.1]})).join(' ')).toContain('Voxel spacing differs'));
 it('rejects a different physical origin',()=>expect(validatePair(volume(),volume({affine:[[1,0,0,11],[0,1.2,0,-4],[0,0,2,7],[0,0,0,1]]})).join(' ')).toContain('origins differ'));
 it('rejects missing coded origin or orientation',()=>expect(validatePair(volume(),volume({affineSource:'fallback'})).join(' ')).toContain('cannot be verified'));
});
