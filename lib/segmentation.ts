export type LabelStatistics={label:number;voxelCount:number;volumeMm3:number|null;componentCount:number;largestComponentVoxels:number};
export function analyzeSegmentation(values:ArrayLike<number>,dims:[number,number,number],spacingMm:[number,number,number]|null):LabelStatistics[]{
 const [nx,ny,nz]=dims,total=nx*ny*nz;if(![nx,ny,nz].every(n=>Number.isInteger(n)&&n>0)||total!==values.length)throw new Error('Segmentation dimensions do not match the voxel data.');
 if(spacingMm&&spacingMm.some(n=>!Number.isFinite(n)||n<=0))throw new Error('Physical voxel spacing must be positive and finite.');
 const counts=new Map<number,number>();for(let i=0;i<total;i++){const v=values[i];if(Number.isFinite(v)&&Number.isInteger(v)&&v>=0)counts.set(v,(counts.get(v)??0)+1)}
 const seen=new Uint8Array(total),components=new Map<number,{count:number;largest:number}>();let stack=new Int32Array(Math.min(total,4096));
 for(let start=0;start<total;start++){const label=values[start];if(!Number.isFinite(label)||!Number.isInteger(label)||label<0||label===0||seen[start])continue;let top=0,size=0;stack[top++]=start;seen[start]=1;
  while(top){const index=stack[--top];size++;const x=index%nx,y=Math.floor(index/nx)%ny,z=Math.floor(index/(nx*ny));const neighbors=[x>0?index-1:-1,x+1<nx?index+1:-1,y>0?index-nx:-1,y+1<ny?index+nx:-1,z>0?index-nx*ny:-1,z+1<nz?index+nx*ny:-1];for(const next of neighbors)if(next>=0&&!seen[next]&&values[next]===label){seen[next]=1;if(top===stack.length){const expanded=new Int32Array(Math.min(total,stack.length*2));expanded.set(stack);stack=expanded}stack[top++]=next}}
  const c=components.get(label)??{count:0,largest:0};c.count++;c.largest=Math.max(c.largest,size);components.set(label,c)
 }
 const voxelMm3=spacingMm?spacingMm[0]*spacingMm[1]*spacingMm[2]:null;return [...counts].sort((a,b)=>a[0]-b[0]).map(([label,voxelCount])=>{const c=components.get(label)??{count:0,largest:0};return {label,voxelCount,volumeMm3:voxelMm3!==null&&voxelMm3>0?voxelCount*voxelMm3:null,componentCount:label===0?0:c.count,largestComponentVoxels:c.largest}})
}
