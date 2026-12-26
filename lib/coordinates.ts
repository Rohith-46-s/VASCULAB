export type VoxelPoint=[number,number,number];
export type WorldPoint=[number,number,number];
type Affine=number[][];
function linearInverse(affine:Affine):number[][]|null{
 if(affine.length!==4||affine.some(row=>row.length!==4||row.some(v=>!Number.isFinite(v))))return null;
 const [[a,b,c],[d,e,f],[g,h,i]]=affine;const det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);const n0=Math.hypot(a,d,g),n1=Math.hypot(b,e,h),n2=Math.hypot(c,f,i);if(!Number.isFinite(det)||n0===0||n1===0||n2===0||Math.abs(det)/(n0*n1*n2)<1e-10)return null;
 return [[(e*i-f*h)/det,(c*h-b*i)/det,(b*f-c*e)/det],[(f*g-d*i)/det,(a*i-c*g)/det,(c*d-a*f)/det],[(d*h-e*g)/det,(b*g-a*h)/det,(a*e-b*d)/det]];
}
export function voxelToWorld(affine:Affine,voxel:VoxelPoint):WorldPoint|null{
 if(affine.length!==4||affine.some(row=>row.length!==4||row.some(v=>!Number.isFinite(v)))||voxel.some(v=>!Number.isFinite(v)))return null;
 const world=[0,1,2].map(r=>affine[r][0]*voxel[0]+affine[r][1]*voxel[1]+affine[r][2]*voxel[2]+affine[r][3]);return world.every(Number.isFinite)?world as WorldPoint:null;
}
export function worldToVoxel(affine:Affine,world:WorldPoint):VoxelPoint|null{
 if(world.some(v=>!Number.isFinite(v)))return null;const inverse=linearInverse(affine);if(!inverse)return null;const translated=[0,1,2].map(r=>world[r]-affine[r][3]);const voxel=inverse.map(row=>row[0]*translated[0]+row[1]*translated[1]+row[2]*translated[2]);return voxel.every(Number.isFinite)?voxel as VoxelPoint:null;
}
