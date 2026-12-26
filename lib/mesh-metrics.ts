export type MeshMetrics={areaMm2:number;volumeMm3:number;boundaryEdges:number;invalidEdges:number;boundsMm:[number,number,number]};
export function measureTriangleMesh(points:ArrayLike<number>,triangles:ArrayLike<number>):MeshMetrics{
 if(points.length%3!==0||triangles.length%3!==0)throw new Error('Mesh arrays must contain XYZ points and triangle indices.');
 const count=points.length/3;if(!count||!triangles.length)throw new Error('Mesh contains no triangle surface.');
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<points.length;i+=3)for(let k=0;k<3;k++){const value=points[i+k];if(!Number.isFinite(value))throw new Error('Mesh contains non-finite coordinates.');min[k]=Math.min(min[k],value);max[k]=Math.max(max[k],value)}
 const edges=new Map<string,number>();let area=0,signedVolume=0;
 for(let i=0;i<triangles.length;i+=3){const ia=triangles[i],ib=triangles[i+1],ic=triangles[i+2];if(ia>=count||ib>=count||ic>=count||ia<0||ib<0||ic<0)throw new Error('Mesh contains an out-of-range triangle index.');const a=ia*3,b=ib*3,c=ic*3;const ax=points[a],ay=points[a+1],az=points[a+2],bx=points[b],by=points[b+1],bz=points[b+2],cx=points[c],cy=points[c+1],cz=points[c+2];const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;area+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;signedVolume+=(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6;for(const [u,v] of [[ia,ib],[ib,ic],[ic,ia]]){const key=u<v?`${u}:${v}`:`${v}:${u}`;edges.set(key,(edges.get(key)||0)+1)}}
 return {areaMm2:area,volumeMm3:Math.abs(signedVolume),boundaryEdges:[...edges.values()].filter(n=>n===1).length,invalidEdges:[...edges.values()].filter(n=>n>2).length,boundsMm:max.map((v,i)=>v-min[i]) as [number,number,number]};
}
